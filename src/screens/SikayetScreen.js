import React, { useState, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, Pressable, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';
import { useTheme } from '../context/ThemeContext';

// Responsive fontSize helper if not imported
const getFontSize = (size) => size;

import { Calendar, LocaleConfig } from 'react-native-calendars';

LocaleConfig.locales['tr'] = {
  monthNames: ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
  monthNamesShort: ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'],
  dayNames: ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],
  dayNamesShort: ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'],
  today: 'Bugün'
};
LocaleConfig.defaultLocale = 'tr';
export default function SikayetScreen({ navigation, route, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const currentUser = user || route.params?.user;
  const [sikayetler, setSikayetler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('Hepsi');

  // Takvim state'leri
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [selectedDate, setSelectedDate] = useState('');

  // Tarihçe Modalı
  const [tarihceModalVisible, setTarihceModalVisible] = useState(false);
  const [selectedTarihceRecord, setSelectedTarihceRecord] = useState(null);

  useFocusEffect(
    useCallback(() => {
      fetchSikayetler();
    }, [])
  );

  const fetchSikayetler = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Şikayet')
        .order('eklenme_tarihi', { ascending: false });

      if (error) throw error;

      const filtered = data.filter(d => 
        currentUser?.admin || 
        d.detaylar?.assigned_to === currentUser?.username || 
        d.yazan_kullanici === currentUser?.username
      );
      setSikayetler(filtered);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (s) => {
    if (s === 'Tamamlandı') return '#16a34a';
    if (s === 'Bakılıyor') return '#eab308';
    return '#ef4444';
  };

  const getStats = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let aylikTamamlanan = 0;
    let yillikTamamlanan = 0;
    let bekleyen = 0;
    let bakilmayan = 0;
    let iade = 0;
    let tumTamamlanan = 0;
    let hepsi = sikayetler.length;

    sikayetler.forEach(s => {
      const date = new Date(s.eklenme_tarihi);
      const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      const isThisYear = date.getFullYear() === currentYear;
      const status = s.detaylar?.status;
      const isUnassigned = !s.detaylar?.assigned_to || s.detaylar?.assigned_to === '' || s.detaylar?.bekleyen_atama === true;
      const isIade = s.detaylar?.iade_istendi === true;

      if (status === 'Tamamlandı') {
        tumTamamlanan++;
        if (isThisMonth) aylikTamamlanan++;
        if (isThisYear) yillikTamamlanan++;
      } else {
        if (isIade) {
          iade++;
        } else if (isUnassigned || status === 'Bakılmadı' || !status) {
          bakilmayan++;
        } else {
          bekleyen++;
        }
      }
    });

    return { aylikTamamlanan, yillikTamamlanan, bekleyen, bakilmayan, iade, tumTamamlanan, hepsi };
  };

  const stats = getStats();

  const filteredList = sikayetler.filter(s => {
    if (activeFilter === 'Hepsi') return true;
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const date = new Date(s.eklenme_tarihi);
    const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    const isThisYear = date.getFullYear() === currentYear;
    
    const status = s.detaylar?.status;
    const isUnassigned = !s.detaylar?.assigned_to || s.detaylar?.assigned_to === '' || s.detaylar?.bekleyen_atama === true;
    const isIade = s.detaylar?.iade_istendi === true;
    
    if (activeFilter === 'Tamamlananlar') return status === 'Tamamlandı';
    if (activeFilter === 'Aylik') return status === 'Tamamlandı' && isThisMonth;
    if (activeFilter === 'Yillik') return status === 'Tamamlandı' && isThisYear;
    if (activeFilter === 'Bakilmayan') return status !== 'Tamamlandı' && !isIade && (isUnassigned || status === 'Bakılmadı' || !status);
    if (activeFilter === 'Bekleyen') return status !== 'Tamamlandı' && !isIade && !isUnassigned && status !== 'Bakılmadı' && !!status;
    if (activeFilter === 'Iade') return status !== 'Tamamlandı' && isIade;
    
    return true;
  });

  const markedDates = React.useMemo(() => {
    let marks = {};
    filteredList.forEach(s => {
      const d = new Date(s.eklenme_tarihi);
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      const dateStr = d.toISOString().split('T')[0];
      
      if (!marks[dateStr]) {
        marks[dateStr] = { dots: [] };
      }
      
      let color = getStatusColor(s.detaylar?.status);
      if (s.detaylar?.bekleyen_atama) color = '#ef4444';
      else if (s.detaylar?.iade_istendi) color = '#f59e0b';
      
      if (!marks[dateStr].dots.some(dot => dot.color === color)) {
        marks[dateStr].dots.push({ key: `${dateStr}-${color}`, color });
      }
    });

    if (selectedDate) {
      if (marks[selectedDate]) {
        marks[selectedDate] = { ...marks[selectedDate], selected: true, selectedColor: theme.primary };
      } else {
        marks[selectedDate] = { selected: true, selectedColor: theme.primary };
      }
    }
    return marks;
  }, [filteredList, selectedDate, theme.primary]);

  const displayedList = React.useMemo(() => {
    if (viewMode === 'calendar' && selectedDate) {
      return filteredList.filter(s => {
        const d = new Date(s.eklenme_tarihi);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        const dateStr = d.toISOString().split('T')[0];
        return dateStr === selectedDate;
      });
    }
    return filteredList;
  }, [filteredList, viewMode, selectedDate]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBackground }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.headerText }]}>Şikayetler / Talepler</Text>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color="#103d7d" style={{ marginTop: 50 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.subtitle}>
              Şikayetleri görüntüleyin, filtreleyin ve durumlarını takip edin.
            </Text>
          </View>

          {sikayetler.length > 0 && (currentUser?.admin || currentUser?.permissions?.viewSikayetDurum) && (
            <View style={styles.statsContainer}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <TouchableOpacity onPress={() => setActiveFilter('Hepsi')} style={[styles.statBox, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderWidth: 1 }, activeFilter === 'Hepsi' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e2e8f0' }]}>
                    <MaterialCommunityIcons name="format-list-bulleted" size={24} color="#475569" />
                  </View>
                  <Text style={[styles.statValue, { color: '#475569' }]}>{stats.hepsi}</Text>
                  <Text style={styles.statLabel}>Tümü</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveFilter('Bakilmayan')} style={[styles.statBox, { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }, activeFilter === 'Bakilmayan' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#fee2e2' }]}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={24} color="#dc2626" />
                  </View>
                  <Text style={[styles.statValue, { color: '#dc2626' }]}>{stats.bakilmayan}</Text>
                  <Text style={styles.statLabel}>Bakılmayan</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveFilter('Bekleyen')} style={[styles.statBox, { backgroundColor: '#fefce8', borderColor: '#fef08a', borderWidth: 1 }, activeFilter === 'Bekleyen' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#fef9c3' }]}>
                    <MaterialCommunityIcons name="clock-outline" size={24} color="#ca8a04" />
                  </View>
                  <Text style={[styles.statValue, { color: '#ca8a04' }]}>{stats.bekleyen}</Text>
                  <Text style={styles.statLabel}>Bekleyen</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveFilter('Iade')} style={[styles.statBox, { backgroundColor: '#fff7ed', borderColor: '#fed7aa', borderWidth: 1 }, activeFilter === 'Iade' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#ffedd5' }]}>
                    <MaterialCommunityIcons name="keyboard-return" size={24} color="#ea580c" />
                  </View>
                  <Text style={[styles.statValue, { color: '#ea580c' }]}>{stats.iade}</Text>
                  <Text style={styles.statLabel}>İade Edilen</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveFilter('Aylik')} style={[styles.statBox, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1 }, activeFilter === 'Aylik' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#dcfce7' }]}>
                    <MaterialCommunityIcons name="calendar-check" size={24} color="#16a34a" />
                  </View>
                  <Text style={[styles.statValue, { color: '#16a34a' }]}>{stats.aylikTamamlanan}</Text>
                  <Text style={styles.statLabel}>Aylık Biten</Text>
                </TouchableOpacity>
                
                <TouchableOpacity onPress={() => setActiveFilter('Tamamlananlar')} style={[styles.statBox, { backgroundColor: '#f3f4f6', borderColor: '#d1d5db', borderWidth: 1 }, activeFilter === 'Tamamlananlar' && styles.activeStat]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e5e7eb' }]}>
                    <MaterialCommunityIcons name="check-all" size={24} color="#1f2937" />
                  </View>
                  <Text style={[styles.statValue, { color: '#1f2937' }]}>{stats.tumTamamlanan}</Text>
                  <Text style={styles.statLabel}>Tüm Bitenler</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {sikayetler.length > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 8, padding: 4 }}>
                <TouchableOpacity style={[{ padding: 6, borderRadius: 6 }, viewMode === 'list' && {backgroundColor: theme.primary}]} onPress={() => setViewMode('list')}>
                  <MaterialCommunityIcons name="format-list-bulleted" size={20} color={viewMode === 'list' ? '#fff' : '#64748b'} />
                </TouchableOpacity>
                <TouchableOpacity style={[{ padding: 6, borderRadius: 6 }, viewMode === 'calendar' && {backgroundColor: theme.primary}]} onPress={() => setViewMode('calendar')}>
                  <MaterialCommunityIcons name="calendar-month-outline" size={20} color={viewMode === 'calendar' ? '#fff' : '#64748b'} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {viewMode === 'calendar' && (
            <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
              <Calendar
                markedDates={markedDates}
                markingType={'multi-dot'}
                onDayPress={(day) => setSelectedDate(day.dateString)}
                theme={{
                  backgroundColor: theme.surface,
                  calendarBackground: theme.surface,
                  textSectionTitleColor: '#64748b',
                  selectedDayBackgroundColor: theme.primary,
                  selectedDayTextColor: '#ffffff',
                  todayTextColor: theme.primary,
                  dayTextColor: theme.text,
                  textDisabledColor: '#cbd5e1',
                  monthTextColor: theme.text,
                  indicatorColor: theme.primary,
                }}
              />
            </View>
          )}

          {displayedList.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="clipboard-check-outline" size={64} color={theme.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Kayıt bulunamadı</Text>
            </View>
          ) : (
            displayedList.map(s => {
              const isIade = s.detaylar?.iade_istendi;
              const isBekleyen = s.detaylar?.bekleyen_atama;
              
              let cardStyle = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
              if (isBekleyen) cardStyle.push({ borderColor: '#ef4444', borderWidth: 2 });
              else if (isIade) cardStyle.push({ borderColor: '#f59e0b', borderWidth: 2 });

              return (
                <View key={s.id} style={cardStyle}>
                  <Pressable onPress={() => navigation.navigate('SikayetDetay', { sikayet: s, currentUser: currentUser })}>
                    <View style={styles.cardHeader}>
                      <Text style={[styles.cardDate, { color: theme.textSecondary }]}>{new Date(s.eklenme_tarihi).toLocaleDateString('tr-TR')}</Text>
                      <View style={{ flexDirection: 'row', gap: 5 }}>
                        {isBekleyen && (
                          <View style={[styles.badge, { backgroundColor: '#ef4444' }]}>
                            <Text style={styles.badgeText}>YENİ ATAMA BEKLİYOR</Text>
                          </View>
                        )}
                        {isIade && !isBekleyen && (
                          <View style={[styles.badge, { backgroundColor: '#f59e0b' }]}>
                            <Text style={styles.badgeText}>İADE TALEP EDİLDİ</Text>
                          </View>
                        )}
                        {!isBekleyen && !isIade && (
                          <View style={[styles.badge, { backgroundColor: getStatusColor(s.detaylar?.status) }]}>
                            <Text style={styles.badgeText}>{s.detaylar?.status || 'Bilinmiyor'}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>{s.detaylar?.konu || 'Konu Belirtilmemiş'}</Text>
                    <Text style={[styles.cardDesc, { color: theme.textSecondary }]} numberOfLines={2}>{s.detaylar?.aciklama}</Text>
                    <View style={styles.adminFooter}>
                      <MaterialCommunityIcons name="account-arrow-right" size={16} color={theme.textSecondary} />
                      <Text style={[styles.adminFooterText, { color: theme.textSecondary }]}>
                        Atayan: <Text style={{fontWeight: 'bold', color: theme.text}}>{s.detaylar?.atayan_kullanici || s.yazan_kullanici || 'Sistem'}</Text> • Atanan: <Text style={{fontWeight: 'bold', color: theme.text}}>{s.detaylar?.assigned_to || 'Yok'}</Text>
                      </Text>
                    </View>
                  </Pressable>
                  
                  <View style={[styles.cardActions, { borderTopColor: theme.border }]}>
                    <TouchableOpacity style={styles.historyBtn} onPress={() => { setSelectedTarihceRecord(s); setTarihceModalVisible(true); }}>
                      <MaterialCommunityIcons name="history" size={20} color={theme.primary} />
                      <Text style={[styles.historyBtnText, { color: theme.primary }]}>Tarihçe</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Tarihçe Modalı */}
      <Modal visible={tarihceModalVisible} animationType="slide" transparent={true} onRequestClose={() => setTarihceModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPressOut={() => setTarihceModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>İşlem Tarihçesi</Text>
            
            <ScrollView style={{maxHeight: 400, marginVertical: 10}}>
               {/* Hazırlayan */}
               <View style={styles.timelineItem}>
                 <MaterialCommunityIcons name="pencil-circle" size={24} color="#3b82f6" style={styles.timelineIcon} />
                 <View style={styles.timelineContent}>
                   <Text style={styles.timelineTitle}>Oluşturuldu</Text>
                   <Text style={styles.timelineDesc}>{selectedTarihceRecord?.yazan_kullanici || 'Sistem'} tarafından eklendi</Text>
                   <Text style={styles.timelineTime}>{new Date(selectedTarihceRecord?.eklenme_tarihi).toLocaleString('tr-TR')}</Text>
                 </View>
               </View>

               {/* Görevlendirme */}
               {selectedTarihceRecord?.detaylar?.assigned_to && selectedTarihceRecord.detaylar.assigned_to !== '' && (
                 <View style={styles.timelineItem}>
                   <MaterialCommunityIcons name="account-arrow-right" size={24} color="#8b5cf6" style={styles.timelineIcon} />
                   <View style={styles.timelineContent}>
                     <Text style={styles.timelineTitle}>Görevlendirildi</Text>
                     <Text style={styles.timelineDesc}>{selectedTarihceRecord.detaylar.atayan_kullanici || 'Yönetici'} tarafından {selectedTarihceRecord.detaylar.assigned_to} kişisine atandı</Text>
                     {selectedTarihceRecord.detaylar.atama_tarihi && (
                       <Text style={styles.timelineTime}>{new Date(selectedTarihceRecord.detaylar.atama_tarihi).toLocaleString('tr-TR')}</Text>
                     )}
                   </View>
                 </View>
               )}

               {/* Görüldü */}
               {selectedTarihceRecord?.detaylar?.goruldu && (
                 <View style={styles.timelineItem}>
                   <MaterialCommunityIcons name="eye-check" size={24} color="#10b981" style={styles.timelineIcon} />
                   <View style={styles.timelineContent}>
                     <Text style={styles.timelineTitle}>Görüldü</Text>
                     <Text style={styles.timelineDesc}>{selectedTarihceRecord.detaylar.assigned_to} tarafından açıldı</Text>
                     {selectedTarihceRecord.detaylar.gorulme_tarihi && (
                       <Text style={styles.timelineTime}>{new Date(selectedTarihceRecord.detaylar.gorulme_tarihi).toLocaleString('tr-TR')}</Text>
                     )}
                   </View>
                 </View>
               )}

               {/* Tamamlandı */}
               {selectedTarihceRecord?.detaylar?.status === 'Tamamlandı' && (
                 <View style={styles.timelineItem}>
                   <MaterialCommunityIcons name="check-circle" size={24} color="#1f2937" style={styles.timelineIcon} />
                   <View style={styles.timelineContent}>
                     <Text style={styles.timelineTitle}>Tamamlandı</Text>
                     <Text style={styles.timelineDesc}>{selectedTarihceRecord.detaylar.kapatan_kullanici || 'Bilinmiyor'} tarafından işlem bitirildi</Text>
                     {selectedTarihceRecord.detaylar.tamamlanmaTarihi && (
                       <Text style={styles.timelineTime}>{new Date(selectedTarihceRecord.detaylar.tamamlanmaTarihi).toLocaleString('tr-TR')}</Text>
                     )}
                   </View>
                 </View>
               )}
            </ScrollView>

            <TouchableOpacity style={{alignItems:'center', marginTop: 15}} onPress={() => setTarihceModalVisible(false)}>
              <Text style={{color: '#64748b', fontWeight: 'bold', fontSize: getFontSize(15)}}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {(currentUser?.admin || currentUser?.permissions?.canCreateSikayet) && (
        <Pressable 
          style={styles.fab} 
          onPress={() => navigation.navigate('SikayetOlustur', { user: currentUser })}
        >
          <MaterialCommunityIcons name="plus" size={30} color="#fff" />
        </Pressable>
      )}

      {(currentUser?.admin || currentUser?.permissions?.viewSikayetHarita) && (
        <Pressable 
          style={[styles.fab, { bottom: (currentUser?.admin || currentUser?.permissions?.canCreateSikayet) ? 90 : 24, backgroundColor: '#0ea5e9' }]} 
          onPress={() => navigation.navigate('SikayetHarita')}
        >
          <MaterialCommunityIcons name="map-marker-radius" size={26} color="#fff" />
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContainer: { padding: 16, paddingBottom: 100 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  statsContainer: { marginBottom: 20 },
  statBox: { 
    width: '31%', 
    height: 100, 
    padding: 8, 
    borderRadius: 12, 
    marginBottom: 10, 
    justifyContent: 'space-between',
    elevation: 2, 
    shadowColor: '#000', 
    shadowOpacity: 0.05, 
    shadowRadius: 5 
  },
  activeStat: {
    borderWidth: 2,
    shadowOpacity: 0.2,
    transform: [{ scale: 0.98 }]
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },
  statLabel: { fontSize: 10, color: '#64748b', fontWeight: 'bold' },
  statValue: { fontSize: 18, fontWeight: '900' },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, color: '#64748b', marginTop: 16, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, paddingBottom: 10, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardDate: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#64748b', marginBottom: 12, lineHeight: 18 },
  adminFooter: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', padding: 8, borderRadius: 8, marginBottom: 8 },
  adminFooterText: { fontSize: 12, color: '#475569', marginLeft: 4 },
  cardActions: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8, marginTop: 4, alignItems: 'center' },
  historyBtn: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  historyBtnText: { marginLeft: 6, fontSize: 13, fontWeight: '600', color: '#103d7d' },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: '#103d7d', alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  modalTitle: { fontSize: getFontSize(18), fontWeight: 'bold', color: '#0f172a', marginBottom: 5 },
  timelineItem: { flexDirection: 'row', marginBottom: 15 },
  timelineIcon: { marginRight: 10, marginTop: 2 },
  timelineContent: { flex: 1, borderLeftWidth: 2, borderLeftColor: '#e2e8f0', paddingLeft: 10 },
  timelineTitle: { fontSize: getFontSize(14), fontWeight: 'bold', color: '#1e293b' },
  timelineDesc: { fontSize: getFontSize(13), color: '#475569', marginTop: 2 },
  timelineTime: { fontSize: getFontSize(11), color: '#94a3b8', marginTop: 4 }
});