import React, { useState, useEffect, useMemo } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, Modal, FlatList } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';

export default function PersonelIzinScreen({ navigation, route, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const currentUser = user || route.params?.user;
  
  const [activeTab, setActiveTab] = useState('taleplerim'); // 'taleplerim' | 'onay_bekleyen'
  const [izinler, setIzinler] = useState([]);
  const [loading, setLoading] = useState(false);
  const [freshUser, setFreshUser] = useState(currentUser);

  const [modalVisible, setModalVisible] = useState(false);
  const [showCalendar, setShowCalendar] = useState(null);
  const [form, setForm] = useState({ baslangic: '', bitis: '', donus: '', gun: '', aciklama: '' });
  const [izinTuru, setIzinTuru] = useState('Yıllık İzin');
  const [submitLoading, setSubmitLoading] = useState(false);

  const isManager = currentUser?.admin || currentUser?.permissions?.canManageIzin;
  const buYil = parseInt(freshUser?.izin_hakki_bu_yil) || 0;
  const devreden = parseInt(freshUser?.izin_hakki_devreden) || 0;
  const toplamIzinHakki = buYil + devreden;

  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetchUserData();
    fetchIzinler();
    if (isManager) {
      fetchPendingCount();
    }
  }, [activeTab]);

  const fetchPendingCount = async () => {
    try {
      const { count } = await supabase
        .from('personel_izinleri')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Onay Bekliyor');
      setPendingCount(count || 0);
    } catch (e) {}
  };

  useEffect(() => {
    if (form.baslangic) {
      if (izinTuru === 'Doğum İzni' || izinTuru === 'Ölüm İzni') {
        const basParts = form.baslangic.split('.');
        if (basParts.length === 3) {
          const basDate = new Date(basParts[2], basParts[1] - 1, basParts[0]);
          
          const bitDate = new Date(basDate);
          bitDate.setDate(bitDate.getDate() + 9);
          
          const donusDate = new Date(bitDate);
          donusDate.setDate(donusDate.getDate() + 1);
          
          const fmt = (d) => `${d.getDate().toString().padStart(2,'0')}.${(d.getMonth()+1).toString().padStart(2,'0')}.${d.getFullYear()}`;
          
          const bFormatted = fmt(bitDate);
          const dFormatted = fmt(donusDate);
          
          if (form.bitis !== bFormatted || form.donus !== dFormatted || form.gun !== '10') {
            setForm(prev => ({...prev, bitis: bFormatted, donus: dFormatted, gun: '10'}));
          }
        }
        return;
      }
    }

    if (form.baslangic && form.bitis && izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni') {
      const basParts = form.baslangic.split('.');
      const bitParts = form.bitis.split('.');
      if (basParts.length === 3 && bitParts.length === 3) {
        const basDate = new Date(basParts[2], basParts[1] - 1, basParts[0]);
        const bitDate = new Date(bitParts[2], bitParts[1] - 1, bitParts[0]);
        
        if (bitDate >= basDate) {
          const diffTime = Math.abs(bitDate - basDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
          
          const donusDate = new Date(bitDate);
          donusDate.setDate(donusDate.getDate() + 1);
          const dStr = donusDate.getDate().toString().padStart(2, '0');
          const mStr = (donusDate.getMonth() + 1).toString().padStart(2, '0');
          const yStr = donusDate.getFullYear();
          const donusFormatted = `${dStr}.${mStr}.${yStr}`;

          setForm(prev => {
            if (prev.gun !== diffDays.toString() || prev.donus !== donusFormatted) {
              return { ...prev, gun: diffDays.toString(), donus: donusFormatted };
            }
            return prev;
          });
        }
      }
    }
  }, [form.baslangic, form.bitis, izinTuru]);

  const fetchUserData = async () => {
    try {
      const { data, error } = await supabase.from('users').select('*').eq('username', currentUser.username).single();
      if (!error && data) {
        setFreshUser(data);
      }
    } catch (e) {}
  };

  const fetchIzinler = async () => {
    setLoading(true);
    try {
      let query = supabase.from('personel_izinleri').select('*').order('olusturma_tarihi', { ascending: false });
      
      if (activeTab === 'taleplerim') {
        query = query.eq('username', currentUser?.username);
      } else if (activeTab === 'onay_bekleyen' && isManager) {
        query = query.eq('status', 'Onay Bekliyor');
      } else if (activeTab === 'onayladiklarim' && isManager) {
        query = query.eq('status', 'Onaylandı').eq('onaylayan_kullanici', currentUser?.username);
      }

      const { data, error } = await query;
      if (error) throw error;
      setIzinler(data || []);
    } catch (e) {
      Alert.alert('Hata', 'İzinler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTalep = async () => {
    if (!form.baslangic || !form.bitis || !form.donus || !form.gun) {
      Alert.alert('Hata', 'Lütfen tarih ve gün bilgilerini eksiksiz doldurun.');
      return;
    }
    const gunSayisi = parseInt(form.gun);
    if (isNaN(gunSayisi) || gunSayisi <= 0) {
      Alert.alert('Hata', 'Geçerli bir gün sayısı girin.');
      return;
    }
    if (izinTuru === 'Yıllık İzin' && gunSayisi > toplamIzinHakki) {
      Alert.alert('Hata', `Talep ettiğiniz gün sayısı (${gunSayisi}), toplam yıllık izin hakkınızdan (${toplamIzinHakki}) fazla olamaz.`);
      return;
    }

    setSubmitLoading(true);

    if (izinTuru === 'Mazeret İzni') {
      try {
        const currentYear = new Date().getFullYear().toString();
        const { data: pastMazeret, error: errMazeret } = await supabase
          .from('personel_izinleri')
          .select('kullanilan_gun_sayisi, baslangic_tarihi')
          .eq('username', currentUser.username)
          .eq('status', 'Onaylandı')
          .ilike('aciklama', '[Mazeret İzni]%');
        
        if (!errMazeret && pastMazeret) {
          let sum = 0;
          pastMazeret.forEach(m => {
            if (m.baslangic_tarihi && (m.baslangic_tarihi.startsWith(currentYear) || m.baslangic_tarihi.includes(`.${currentYear}`))) {
              sum += m.kullanilan_gun_sayisi || 0;
            }
          });
          if (sum + gunSayisi > 15) {
            Alert.alert('Limit Aşıldı', `Bir yılda en fazla 15 gün Mazeret İzni alabilirsiniz. (Bu yıl kullanılan: ${sum} Gün)`);
            setSubmitLoading(false);
            return;
          }
        }
      } catch (e) {}
    }

    const parseDateForDB = (dateStr) => {
      if (!dateStr) return null;
      const parts = dateStr.split('.');
      if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
      return dateStr;
    };

    const finalAciklama = `[${izinTuru}] ${form.aciklama}`.trim();

    try {
      const { error } = await supabase.from('personel_izinleri').insert([{
        username: currentUser.username,
        baslangic_tarihi: parseDateForDB(form.baslangic),
        bitis_tarihi: parseDateForDB(form.bitis),
        donus_tarihi: parseDateForDB(form.donus),
        kullanilan_gun_sayisi: gunSayisi,
        aciklama: finalAciklama,
        status: 'Onay Bekliyor'
      }]);

      if (error) throw error;

      // Müdüre bildirim gönder
      try {
        await supabase.from('tutanaklar').insert([{
          turu: 'Bildirim',
          seri_no: `BLD-${Date.now()}`,
          tarih: new Date().toLocaleDateString('tr-TR'),
          detaylar: {
            baslik: 'Yeni İzin Talebi',
            mesaj: `${currentUser.firstName} ${currentUser.lastName}, ${gunSayisi} günlük izin talebinde bulundu.`,
            saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            gonderen: currentUser.username,
            gonderen_adi: `${currentUser.firstName} ${currentUser.lastName}`,
            alici_kullanici: 'mudur' // Gerçekte müdürün username'i bulunmalı veya rolü admin olanlara gönderilebilir.
          }
        }]);
      } catch (e) {}

      Alert.alert('Başarılı', 'İzin talebiniz onaya gönderildi.');
      setModalVisible(false);
      setForm({ baslangic: '', bitis: '', donus: '', gun: '', aciklama: '' });
      fetchIzinler();
      if (isManager) fetchPendingCount();
    } catch (e) {
      Alert.alert('Hata', 'Talep oluşturulamadı: ' + e.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleOnayRed = async (izin, isApproved) => {
    const newStatus = isApproved ? 'Onaylandı' : 'Reddedildi';
    
    Alert.alert(
      isApproved ? 'İzni Onayla' : 'İzni Reddet',
      `Bu izin talebini ${newStatus.toLowerCase()} olarak işaretlemek istediğinize emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Evet', 
          onPress: async () => {
            try {
              let izinTipi = 'Yıllık İzin';
              if (izin.aciklama && izin.aciklama.startsWith('[')) {
                const match = izin.aciklama.match(/^\[(.*?)\]/);
                if (match) izinTipi = match[1];
              }
              const isYillikIzin = izinTipi === 'Yıllık İzin';

              if (isApproved) {
                const { data: uData, error: uError } = await supabase.from('users').select('*').eq('username', izin.username).single();
                if (uError) throw uError;
                
                let devreden = uData.izin_hakki_devreden || 0;
                let buyil = uData.izin_hakki_bu_yil || 0;
                
                if (isYillikIzin) {
                  let dusulecekGun = izin.kullanilan_gun_sayisi;
                  if (devreden >= dusulecekGun) {
                    devreden -= dusulecekGun;
                  } else {
                    dusulecekGun -= devreden;
                    devreden = 0;
                    buyil -= dusulecekGun;
                  }

                  if (buyil < 0) {
                    Alert.alert('Hata', 'Kullanıcının yeterli yıllık izin hakkı bulunmuyor.');
                    return;
                  }
                }

                const { error: updateError } = await supabase.from('users').update({
                  izin_hakki_devreden: devreden,
                  izin_hakki_bu_yil: buyil,
                  izinde_mi: true
                }).eq('username', izin.username);

                if (updateError) throw updateError;
              }

              const { error } = await supabase.from('personel_izinleri').update({
                status: newStatus,
                onaylayan_kullanici: currentUser.username
              }).eq('id', izin.id);

              if (error) throw error;

              // Bildirim Gönder
              try {
                await supabase.from('tutanaklar').insert([{
                  turu: 'Bildirim',
                  seri_no: `BLD-${Date.now()}`,
                  tarih: new Date().toLocaleDateString('tr-TR'),
                  detaylar: {
                    baslik: 'İzin Talebi Sonucu',
                    mesaj: `İzin talebiniz ${newStatus}.`,
                    saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                    gonderen: currentUser.username,
                    gonderen_adi: `${currentUser.firstName} ${currentUser.lastName}`,
                    alici_kullanici: izin.username
                  }
                }]);
              } catch (e) {}

              Alert.alert('Başarılı', `İzin durumu ${newStatus} yapıldı.`);
              fetchIzinler();
              if (isManager) fetchPendingCount();
            } catch(e) {
              Alert.alert('Hata', 'İşlem başarısız: ' + e.message);
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }) => {
    const isPending = item.status === 'Onay Bekliyor';
    const isApproved = item.status === 'Onaylandı';
    
    let izinTipi = 'Yıllık İzin';
    let gosterilecekAciklama = item.aciklama;
    
    if (item.aciklama && item.aciklama.startsWith('[')) {
      const match = item.aciklama.match(/^\[(.*?)\](.*)/);
      if (match) {
        izinTipi = match[1];
        gosterilecekAciklama = match[2].trim();
      }
    }

    const isOzelIzin = izinTipi !== 'Yıllık İzin';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.username} - {item.kullanilan_gun_sayisi} Gün</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <View style={[styles.typeBadge, { backgroundColor: isOzelIzin ? '#8b5cf6' : '#3b82f6' }]}>
                <Text style={styles.typeBadgeText}>{izinTipi}</Text>
              </View>
            </View>
          </View>
          <View style={[styles.statusBadge, isPending ? styles.statusWarning : isApproved ? styles.statusSuccess : styles.statusError, { height: 26 }]}>
            <Text style={[styles.statusText, isPending ? styles.statusTextWarning : isApproved ? styles.statusTextSuccess : styles.statusTextError]}>{item.status}</Text>
          </View>
        </View>
        
        {isManager && activeTab === 'onay_bekleyen' && isOzelIzin && (
          <View style={styles.warningBanner}>
            <MaterialCommunityIcons name="alert" size={16} color="#c2410c" />
            <Text style={styles.warningBannerText}>Dikkat: Bu izin "{izinTipi}" olduğu için personelin yıllık izninden düşülmeyecektir!</Text>
          </View>
        )}

        <Text style={styles.cardDetail}>Başlangıç: {item.baslangic_tarihi}</Text>
        <Text style={styles.cardDetail}>Bitiş: {item.bitis_tarihi} | Dönüş: {item.donus_tarihi}</Text>
        {gosterilecekAciklama ? <Text style={styles.cardDesc}>Mazeret: {gosterilecekAciklama}</Text> : null}
        
        {isManager && activeTab === 'onay_bekleyen' && isPending && (
          <View style={styles.actionRow}>
            <Pressable style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]} onPress={() => handleOnayRed(item, false)}>
              <Text style={{ color: '#dc2626', fontWeight: 'bold' }}>Reddet</Text>
            </Pressable>
            <Pressable style={[styles.actionBtn, { backgroundColor: '#d1fae5' }]} onPress={() => handleOnayRed(item, true)}>
              <Text style={{ color: '#059669', fontWeight: 'bold' }}>Onayla</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Personel İzin İşlemleri</Text>
        <Pressable onPress={() => setModalVisible(true)} style={styles.addButton}>
          <MaterialCommunityIcons name="plus" size={24} color={theme.headerText} />
        </Pressable>
      </View>

      <View style={styles.balanceContainer}>
        <Text style={styles.balanceTitle}>Kalan İzin Hakkınız</Text>
        <Text style={styles.balanceText}>{toplamIzinHakki} Gün</Text>
        <Text style={styles.balanceSub}>(Bu Yıl: {buYil} | Devreden: {devreden})</Text>
      </View>

      <View style={styles.tabContainer}>
        <Pressable style={[styles.tab, activeTab === 'taleplerim' && styles.activeTab]} onPress={() => setActiveTab('taleplerim')}>
          <Text style={[styles.tabText, activeTab === 'taleplerim' && styles.activeTabText]}>Taleplerim</Text>
        </Pressable>
        {isManager && (
          <>
            <Pressable style={[styles.tab, activeTab === 'onay_bekleyen' && styles.activeTab, { flexDirection: 'row', justifyContent: 'center' }]} onPress={() => setActiveTab('onay_bekleyen')}>
              <Text style={[styles.tabText, activeTab === 'onay_bekleyen' && styles.activeTabText]}>Bekleyenler</Text>
              {pendingCount > 0 && (
                <View style={styles.badgeSmall}>
                  <Text style={styles.badgeTextSmall}>{pendingCount}</Text>
                </View>
              )}
            </Pressable>
            <Pressable style={[styles.tab, activeTab === 'onayladiklarim' && styles.activeTab]} onPress={() => setActiveTab('onayladiklarim')}>
              <Text style={[styles.tabText, activeTab === 'onayladiklarim' && styles.activeTabText]}>Onayladıklarım</Text>
            </Pressable>
          </>
        )}
      </View>

      <FlatList
        data={izinler}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={fetchIzinler}
        ListEmptyComponent={<Text style={styles.emptyText}>Kayıt bulunamadı.</Text>}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni İzin Talebi</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={{ marginTop: 10 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>İzin Türü</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {['Yıllık İzin', 'Mazeret İzni', 'Doğum İzni', 'Ölüm İzni', 'Saatlik İzin'].map(turu => (
                    <Pressable 
                      key={turu}
                      style={[styles.chip, izinTuru === turu && styles.chipActive]}
                      onPress={() => setIzinTuru(turu)}
                    >
                      <Text style={[styles.chipText, izinTuru === turu && styles.chipTextActive]}>{turu}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Başlangıç Tarihi (Örn: 10.07.2026)</Text>
                <View style={styles.dateInputRow}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={form.baslangic} onChangeText={t => setForm({...form, baslangic: t})} />
                  <Pressable style={styles.calendarIcon} onPress={() => setShowCalendar('baslangic')}>
                    <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                  </Pressable>
                </View>
              </View>
              <View style={[styles.inputGroup, (izinTuru === 'Doğum İzni' || izinTuru === 'Ölüm İzni') && { opacity: 0.5 }]}>
                <Text style={styles.inputLabel}>Bitiş Tarihi (Örn: 15.07.2026)</Text>
                <View style={styles.dateInputRow}>
                  <TextInput 
                    style={[styles.input, { flex: 1 }]} 
                    value={form.bitis} 
                    onChangeText={t => setForm({...form, bitis: t})} 
                    editable={izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni'}
                  />
                  <Pressable style={styles.calendarIcon} onPress={() => (izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni') && setShowCalendar('bitis')}>
                    <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                  </Pressable>
                </View>
              </View>
              <View style={[styles.inputGroup, (izinTuru === 'Doğum İzni' || izinTuru === 'Ölüm İzni') && { opacity: 0.5 }]}>
                <Text style={styles.inputLabel}>İşe Dönüş Tarihi (Örn: 16.07.2026)</Text>
                <View style={styles.dateInputRow}>
                  <TextInput 
                    style={[styles.input, { flex: 1 }]} 
                    value={form.donus} 
                    onChangeText={t => setForm({...form, donus: t})} 
                    editable={izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni'}
                  />
                  <Pressable style={styles.calendarIcon} onPress={() => (izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni') && setShowCalendar('donus')}>
                    <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                  </Pressable>
                </View>
              </View>
              <View style={[styles.inputGroup, (izinTuru === 'Doğum İzni' || izinTuru === 'Ölüm İzni') && { opacity: 0.5 }]}>
                <Text style={styles.inputLabel}>Kullanılacak Gün Sayısı</Text>
                <TextInput 
                  style={styles.input} 
                  value={form.gun} 
                  onChangeText={t => setForm({...form, gun: t})} 
                  keyboardType="numeric" 
                  editable={izinTuru !== 'Doğum İzni' && izinTuru !== 'Ölüm İzni'}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Mazeret / Açıklama (İsteğe Bağlı)</Text>
                <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} multiline value={form.aciklama} onChangeText={t => setForm({...form, aciklama: t})} />
              </View>
            </ScrollView>

            <Pressable style={styles.saveBtn} onPress={handleCreateTalep} disabled={submitLoading}>
              <Text style={styles.saveBtnText}>{submitLoading ? 'Gönderiliyor...' : 'Onaya Gönder'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* TAKVİM MODALI */}
      <Modal visible={!!showCalendar} animationType="fade" transparent onRequestClose={() => setShowCalendar(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowCalendar(null)}>
          <View style={[styles.modalBox, { padding: 0, overflow: 'hidden' }]}>
            <Calendar
              minDate={new Date().toISOString().split('T')[0]}
              onDayPress={(day) => {
                const [year, month, d] = day.dateString.split('-');
                const formatted = `${d}.${month}.${year}`;
                setForm(prev => ({ ...prev, [showCalendar]: formatted }));
                setShowCalendar(null);
              }}
              theme={{
                todayTextColor: theme.primary,
                arrowColor: theme.primary,
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.headerBackground, paddingVertical: 16, paddingHorizontal: 20, paddingTop: 40 },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: theme.headerText },
  addButton: { padding: 4 },
  balanceContainer: { backgroundColor: theme.surface, margin: 16, padding: 16, borderRadius: 12, alignItems: 'center', elevation: 2 },
  balanceTitle: { fontSize: 14, color: theme.textSecondary, marginBottom: 4 },
  balanceText: { fontSize: 28, fontWeight: 'bold', color: '#059669' },
  balanceSub: { fontSize: 12, color: theme.textSecondary, marginTop: 4 },
  tabContainer: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: theme.border, borderRadius: 8, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  activeTab: { backgroundColor: theme.surface, elevation: 1 },
  tabText: { fontSize: 12, fontWeight: 'bold', color: theme.textSecondary, textAlign: 'center' },
  activeTabText: { color: theme.primary },
  badgeSmall: {
    backgroundColor: '#ef4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginLeft: 6
  },
  badgeTextSmall: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  listContent: { padding: 16 },
  emptyText: { textAlign: 'center', color: theme.textSecondary, marginTop: 20 },
  card: { backgroundColor: theme.surface, borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: theme.text },
  cardDetail: { fontSize: 14, color: theme.textSecondary, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: theme.textSecondary, fontStyle: 'italic', marginTop: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: 'bold' },
  statusWarning: { backgroundColor: '#fef3c7' },
  statusTextWarning: { color: '#d97706' },
  statusSuccess: { backgroundColor: '#d1fae5' },
  statusTextSuccess: { color: '#059669' },
  statusError: { backgroundColor: '#fee2e2' },
  statusTextError: { color: '#dc2626' },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 8 },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: theme.surface, borderRadius: 16, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, color: theme.textSecondary, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 12, color: theme.text, backgroundColor: theme.background },
  dateInputRow: { flexDirection: 'row', alignItems: 'center' },
  calendarIcon: { padding: 12, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, marginLeft: 8 },
  saveBtn: { backgroundColor: theme.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  chipRow: { gap: 8, paddingBottom: 4 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textSecondary, fontWeight: 'bold' },
  chipTextActive: { color: '#fff' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  typeBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  warningBanner: { backgroundColor: '#ffedd5', padding: 8, borderRadius: 8, flexDirection: 'row', alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#fdba74' },
  warningBannerText: { color: '#c2410c', fontSize: 12, fontWeight: 'bold', marginLeft: 6, flex: 1 }
});
