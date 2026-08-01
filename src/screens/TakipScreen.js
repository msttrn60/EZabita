import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Modal, TextInput, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getFontSize } from '../utils/responsive';
import { supabase } from '../config/supabase';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { Calendar, LocaleConfig } from 'react-native-calendars';

LocaleConfig.locales['tr'] = {
  monthNames: ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
  monthNamesShort: ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'],
  dayNames: ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],
  dayNamesShort: ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'],
  today: 'Bugün'
};
LocaleConfig.defaultLocale = 'tr';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
// Yardımcı Tarih Fonksiyonları
const parseTarih = (tarihStr) => {
  if (!tarihStr) return new Date();
  const parts = tarihStr.split('.');
  if (parts.length === 3) {
    return new Date(parts[2], parts[1] - 1, parts[0]);
  }
  return new Date(tarihStr);
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + parseInt(days || 0));
  return result;
};

const formatDate = (date) => {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  return `${d}.${m}.${y}`;
};

export default function TakipScreen({ navigation, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [kayitlar, setKayitlar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtre, setFiltre] = useState('Hepsi'); 
  const [kullanicilar, setKullanicilar] = useState([]);

  // Takvim state'leri
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [selectedDate, setSelectedDate] = useState('');

  // Ek Süre Modalı
  const [ekSureModalVisible, setEkSureModalVisible] = useState(false);
  const [selectedEkSureRecord, setSelectedEkSureRecord] = useState(null);
  const [ekSureGun, setEkSureGun] = useState('');
  const [ekSureNeden, setEkSureNeden] = useState('');
  const [ekSureYukleniyor, setEkSureYukleniyor] = useState(false);

  // Kapanış Modalı
  const [kapanisModalVisible, setKapanisModalVisible] = useState(false);
  const [selectedKapanisRecord, setSelectedKapanisRecord] = useState(null);
  const [kapanisAciklama, setKapanisAciklama] = useState('');
  const [kapanisGorsel, setKapanisGorsel] = useState(null);
  const [kapanisYukleniyor, setKapanisYukleniyor] = useState(false);

  // Atama Modalı
  const [atamaModalVisible, setAtamaModalVisible] = useState(false);
  const [selectedAtamaRecord, setSelectedAtamaRecord] = useState(null);

  // Tarih Filtresi Modalı
  const [tarihFiltresiModal, setTarihFiltresiModal] = useState(false);
  const [baslangicTarihi, setBaslangicTarihi] = useState('');
  const [bitisTarihi, setBitisTarihi] = useState('');
  const [aktifTarihFiltresi, setAktifTarihFiltresi] = useState(null);

  // Tarihçe Modalı
  const [tarihceModalVisible, setTarihceModalVisible] = useState(false);
  const [selectedTarihceRecord, setSelectedTarihceRecord] = useState(null);

  const isAdmin = user?.admin || user?.permissions?.canAssignTakip;
  const userFullName = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();

  const fetchUsers = async () => {
    try {
      const { data } = await supabase.from('users').select('*');
      if (data) setKullanicilar(data);
    } catch (err) {}
  };

  const fetchTakipKayitlari = async () => {
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .in('turu', ['İhtarname', 'Mühürleme Tebligatı'])
        .order('eklenme_tarihi', { ascending: false });

      if (error) throw error;
      
      const filtered = data
          .filter(d => {
            const det = d.detaylar || {};
            if (user?.admin || user?.rank?.toLowerCase().includes('müdür') || user?.rank?.toLowerCase().includes('mudur')) {
              return true;
            }
            const f = user?.username;
            return det.tebligEden === f || 
                   det.tebligEden2 === f ||
                   det.atanan_kullanici === f;
          });
          
      setKayitlar(filtered || []);
    } catch (err) {
      console.warn("Takip listesi alınırken hata:", err);
    } finally {
      setYukleniyor(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTakipKayitlari();
      fetchUsers();
      
      const subscription = supabase
        .channel('takip_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar' }, () => {
          fetchTakipKayitlari();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(subscription);
      };
    }, [user])
  );

  useEffect(() => {
    const syncReminders = async () => {
      try {
        const { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') return;

        for (const record of kayitlar) {
          const info = getStatusInfo(record);
          const identifier = `reminder_${record.id}`;

          if (info.status === 'Tamamlanan' || info.status === 'Süresi Geçen' || !info.endDate) {
            await Notifications.cancelScheduledNotificationAsync(identifier);
            continue;
          }

          const parts = info.endDate.split('.');
          if (parts.length === 3) {
            const triggerDate = new Date(parts[2], parts[1] - 1, parts[0]);
            triggerDate.setHours(8, 0, 0, 0);

            if (triggerDate >= new Date()) {
              await Notifications.scheduleNotificationAsync({
                identifier,
                content: {
                  title: 'Süresi Dolan İşlem!',
                  body: `${record.adi_soyadi || 'Bilinmiyor'} (${record.seri_no}) seri numaralı ${record.turu} işleminin süresi doldu!`,
                  sound: true,
                },
                trigger: { date: triggerDate },
              });
            }
          }
        }
      } catch (e) {
        console.log('Otomatik hatırlatıcılar senkronize edilirken hata:', e);
      }
    };
    
    if (kayitlar.length > 0) {
      syncReminders();
    }
  }, [kayitlar]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTakipKayitlari();
  };

  const getStatusInfo = (record) => {
    let bitisTarihi;
    if (record.turu === 'Mühürleme Tebligatı' && record.detaylar?.uygulanmaTarihi) {
      bitisTarihi = parseTarih(record.detaylar.uygulanmaTarihi);
    } else {
      const baslangicTarihi = parseTarih(record.tarih);
      bitisTarihi = addDays(baslangicTarihi, record.detaylar?.sureGun || 0);
    }

    if (record.detaylar?.ekSureler && Array.isArray(record.detaylar.ekSureler)) {
      const toplamEkSure = record.detaylar.ekSureler.reduce((acc, curr) => acc + parseInt(curr.gun || 0), 0);
      bitisTarihi = addDays(bitisTarihi, toplamEkSure);
    }

    if (record.detaylar?.status === 'Tamamlandı') {
      return { status: 'Tamamlanan', color: '#6b7280', bg: '#f3f4f6', endDate: formatDate(bitisTarihi), rawDate: bitisTarihi, diff: 0 }; 
    }

    const bugun = new Date();
    
    bugun.setHours(0, 0, 0, 0);
    bitisTarihi.setHours(0, 0, 0, 0);
    
    // Kalan Süre Hesaplama
    const diffTime = bitisTarihi.getTime() - bugun.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) {
      return { status: 'Süresi Geçen', color: '#dc2626', bg: '#fef2f2', endDate: formatDate(bitisTarihi), rawDate: bitisTarihi, diff: diffDays };
    } else {
      return { status: 'Bekleyen', color: '#eab308', bg: '#fefce8', endDate: formatDate(bitisTarihi), rawDate: bitisTarihi, diff: diffDays };
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin', 'Galeri izni gerekiyor.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.5 });
    if (!result.canceled && result.assets) {
      setKapanisGorsel(result.assets[0].uri);
    }
  };

  const markAsCompleted = async () => {
    if (!kapanisAciklama || !kapanisGorsel) {
      Alert.alert("Eksik Bilgi", "Lütfen kapatmak için açıklama ve görsel ekleyin.");
      return;
    }
    
    setKapanisYukleniyor(true);
    try {
      let gorselUrl = null;
      if (kapanisGorsel && !kapanisGorsel.startsWith('http')) {
        gorselUrl = await uploadFileToSupabase('tutanaklar', `Kapanis_${selectedKapanisRecord.id}_${Date.now()}.jpg`, kapanisGorsel, 'image/jpeg');
      } else {
        gorselUrl = kapanisGorsel;
      }
      
      const updatedDetaylar = { 
        ...selectedKapanisRecord.detaylar, 
        status: 'Tamamlandı', 
        tamamlanmaTarihi: new Date().toISOString(),
        kapatan_kullanici: userFullName,
        kapanisAciklamasi: kapanisAciklama,
        kapanisGorseli: gorselUrl
      };
      
      const { error } = await supabase
        .from('tutanaklar')
        .update({ detaylar: updatedDetaylar })
        .eq('id', selectedKapanisRecord.id);
        
      if (error) throw error;
      setKapanisModalVisible(false);
      fetchTakipKayitlari();
    } catch (err) {
      Alert.alert("Hata", "Durum güncellenirken hata oluştu.");
    } finally {
      setKapanisYukleniyor(false);
    }
  };



  const markAsPending = async (record) => {
    Alert.alert(
      "Geri Al",
      "Bu kaydı tekrar takibe almak istiyor musunuz?",
      [
        { text: "İptal", style: "cancel" },
        { 
          text: "Evet, Geri Al", 
          onPress: async () => {
            try {
              const updatedDetaylar = { ...record.detaylar, status: 'Devam Ediyor', tamamlanmaTarihi: null, kapatan_kullanici: null, kapanisAciklamasi: null, kapanisGorseli: null };
              const { error } = await supabase
                .from('tutanaklar')
                .update({ detaylar: updatedDetaylar })
                .eq('id', record.id);
                
              if (error) throw error;
              fetchTakipKayitlari();
            } catch (err) {
              Alert.alert("Hata", "Durum güncellenirken hata oluştu.");
            }
          }
        }
      ]
    );
  };

  const assignUser = async (userObj) => {
    try {
      const fullname = `${userObj.firstName || userObj.first_name || ''} ${userObj.lastName || userObj.last_name || ''}`.trim();
      const updatedDetaylar = { 
        ...selectedAtamaRecord.detaylar, 
        atanan_kullanici: fullname,
        atayan_kullanici: userFullName,
        atama_tarihi: new Date().toISOString(),
        goruldu: false,
        gorulme_tarihi: null
      };
      
      const { error } = await supabase
        .from('tutanaklar')
        .update({ detaylar: updatedDetaylar })
        .eq('id', selectedAtamaRecord.id);
        
      if (error) throw error;
      Alert.alert("Başarılı", `Görev ${fullname} adlı personele atandı.`);
      setAtamaModalVisible(false);
      fetchTakipKayitlari();
    } catch (err) {
      Alert.alert("Hata", "Atama işlemi başarısız.");
    }
  };

  const handleOpenPdf = async (record) => {
    // Atanan kişi PDF açarsa "Görüldü" yap
    if (record.detaylar?.atanan_kullanici === userFullName && !record.detaylar?.goruldu) {
      try {
        const updatedDetaylar = { 
          ...record.detaylar, 
          goruldu: true,
          gorulme_tarihi: new Date().toISOString()
        };
        await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', record.id);
        fetchTakipKayitlari(); // Arka planda güncelle
      } catch (err) { console.log(err); }
    }
    
    const isMuhurleme = record.turu === 'Mühürleme Tebligatı';
    navigation.navigate('PDFGoruntuleme', { 
      dosyaUri: record.pdf_uri, 
      baslik: `${isMuhurleme ? 'Mühürleme Tebligatı' : 'İhtarname'} - Seri No ${record.seri_no || '-'}`, 
      dosyaAdi: `${isMuhurleme ? 'muhurleme' : 'ihtarname'}_${record.seri_no || record.id}.pdf` 
    });
  };

  const applyTarihFiltresi = () => {
    if (!baslangicTarihi || !bitisTarihi) {
      setAktifTarihFiltresi(null);
    } else {
      setAktifTarihFiltresi({ 
        bas: parseTarih(baslangicTarihi), 
        bit: parseTarih(bitisTarihi) 
      });
    }
    setTarihFiltresiModal(false);
  };

  const clearTarihFiltresi = () => {
    setBaslangicTarihi('');
    setBitisTarihi('');
    setAktifTarihFiltresi(null);
    setTarihFiltresiModal(false);
  };

  const handleEkSureKaydet = async () => {
    if (!ekSureGun || isNaN(ekSureGun) || parseInt(ekSureGun) <= 0) {
      Alert.alert('Hata', 'Geçerli bir gün sayısı giriniz.');
      return;
    }
    if (!ekSureNeden || ekSureNeden.trim().length < 3) {
      Alert.alert('Hata', 'Lütfen geçerli bir neden giriniz.');
      return;
    }

    setEkSureYukleniyor(true);
    try {
      const yeniEkSure = {
        gun: parseInt(ekSureGun),
        neden: ekSureNeden.trim(),
        ekleyen: `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim() || user?.username,
        tarih: new Date().toISOString()
      };

      const mevcutEkSureler = selectedEkSureRecord.detaylar?.ekSureler || [];
      const updatedDetaylar = {
        ...selectedEkSureRecord.detaylar,
        ekSureler: [...mevcutEkSureler, yeniEkSure]
      };

      const { error } = await supabase
        .from('tutanaklar')
        .update({ detaylar: updatedDetaylar })
        .eq('id', selectedEkSureRecord.id);

      if (error) throw error;

      Alert.alert('Başarılı', 'Ek süre başarıyla kaydedildi.');
      setEkSureModalVisible(false);
      setEkSureGun('');
      setEkSureNeden('');
      setSelectedEkSureRecord(null);
    } catch (e) {
      Alert.alert('Hata', 'Ek süre kaydedilirken hata oluştu.');
      console.warn(e);
    } finally {
      setEkSureYukleniyor(false);
    }
  };

  const filteredRecords = React.useMemo(() => {
    let result = kayitlar;
    if (filtre === 'Aktif') {
      result = result.filter(r => r.detaylar?.status !== 'Tamamlandı');
    } else if (filtre === 'Tamamlanan') {
      result = result.filter(r => r.detaylar?.status === 'Tamamlandı');
    }
    
    return result.sort((a, b) => {
      const infoA = getStatusInfo(a);
      const infoB = getStatusInfo(b);
      return (infoA.diff || 0) - (infoB.diff || 0);
    });
  }, [kayitlar, filtre]);

  const markedDates = React.useMemo(() => {
    let marks = {};
    filteredRecords.forEach(record => {
      const info = getStatusInfo(record);
      if (info.rawDate) {
        const d = new Date(info.rawDate);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        const dateStr = d.toISOString().split('T')[0];
        
        if (!marks[dateStr]) {
          marks[dateStr] = { dots: [] };
        }
        
        const color = record.iptal_edildi ? '#dc2626' : info.color;
        if (!marks[dateStr].dots.some(dot => dot.color === color)) {
          marks[dateStr].dots.push({ key: `${dateStr}-${color}`, color });
        }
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
  }, [filteredRecords, selectedDate, theme.primary]);

  const displayedRecords = React.useMemo(() => {
    if (viewMode === 'calendar' && selectedDate) {
      return filteredRecords.filter(record => {
        const info = getStatusInfo(record);
        if (!info.rawDate) return false;
        const d = new Date(info.rawDate);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        const dateStr = d.toISOString().split('T')[0];
        return dateStr === selectedDate;
      });
    }
    return filteredRecords;
  }, [filteredRecords, viewMode, selectedDate]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {['Hepsi', 'Aktif', 'Tamamlanan'].map(f => (
            <TouchableOpacity key={f} style={[styles.filterBtn, filtre === f && {backgroundColor: theme.primary}]} onPress={() => setFiltre(f)}>
              <Text style={[styles.filterText, filtre === f && {color: '#fff'}]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.viewToggleContainer}>
          <TouchableOpacity style={[styles.viewToggleBtn, viewMode === 'list' && {backgroundColor: theme.primary}]} onPress={() => setViewMode('list')}>
            <MaterialCommunityIcons name="format-list-bulleted" size={20} color={viewMode === 'list' ? '#fff' : '#64748b'} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.viewToggleBtn, viewMode === 'calendar' && {backgroundColor: theme.primary}]} onPress={() => setViewMode('calendar')}>
            <MaterialCommunityIcons name="calendar-month-outline" size={20} color={viewMode === 'calendar' ? '#fff' : '#64748b'} />
          </TouchableOpacity>
        </View>
      </View>

      {viewMode === 'calendar' && (
        <View style={{ marginBottom: 16 }}>
          <Calendar
            markedDates={markedDates}
            markingType={'multi-dot'}
            onDayPress={(day) => setSelectedDate(day.dateString)}
            theme={{
              backgroundColor: theme.background,
              calendarBackground: theme.surface,
              textSectionTitleColor: theme.textSecondary,
              selectedDayBackgroundColor: theme.primary,
              selectedDayTextColor: '#ffffff',
              todayTextColor: theme.primary,
              dayTextColor: theme.text,
              textDisabledColor: '#94a3b8',
              dotColor: theme.primary,
              selectedDotColor: '#ffffff',
              arrowColor: theme.primary,
              monthTextColor: theme.text,
              indicatorColor: theme.primary,
              textDayFontWeight: '300',
              textMonthFontWeight: 'bold',
              textDayHeaderFontWeight: '300',
              textDayFontSize: 16,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 14
            }}
          />
        </View>
      )}

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {yukleniyor ? (
          <ActivityIndicator size="large" color="#103d7d" style={{ marginTop: 50 }} />
        ) : displayedRecords.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-check-outline" size={64} color="#94a3b8" />
            <Text style={styles.emptyTitle}>Kayıt bulunamadı</Text>
            <Text style={styles.emptySubtitle}>Bu filtreye uygun herhangi bir kayıt (ihtarname/mühürleme) yok.</Text>
          </View>
        ) : (
          displayedRecords.map(record => {
            const info = getStatusInfo(record);
            const canCloseTask = isAdmin || record.yazan_kullanici === user?.username || record.detaylar?.atanan_kullanici === userFullName || record.detaylar?.tebligEden1 === userFullName || record.detaylar?.tebligEden2 === userFullName;

            return (
              <View key={record.id} style={[styles.card, { borderLeftColor: info.color, backgroundColor: info.diff <= 0 ? '#fef2f2' : '#ffffff', borderWidth: info.diff <= 0 ? 1 : 0, borderColor: info.diff <= 0 ? '#f87171' : 'transparent' }]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{record.adi_soyadi || 'Bilinmiyor'}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: record.iptal_edildi ? '#fee2e2' : info.bg }]}>
                    <Text style={[styles.statusText, { color: record.iptal_edildi ? '#ef4444' : info.color }]}>
                      {record.iptal_edildi ? 'İptal Edildi' : info.status}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.cardBody}>
                  {record.iptal_edildi && (
                    <View style={{ backgroundColor: '#fef2f2', padding: 8, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#fca5a5' }}>
                      <Text style={{ color: '#dc2626', fontSize: 13, fontWeight: 'bold' }}>⚠️ Bu tutanak iptal edilmiştir. Üzerinde işlem yapılamaz.</Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[styles.detailText, {color: '#103d7d', fontWeight: 'bold'}]}>{record.turu}</Text>
                  </View>
                  <Text style={styles.detailText}><Text style={styles.bold}>Seri No:</Text> {record.seri_no}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>{record.turu === 'Mühürleme Tebligatı' ? 'Tebliğ Tarihi:' : 'İhtar Tarihi:'}</Text> {record.tarih}</Text>
                  {record.turu === 'Mühürleme Tebligatı' ? (
                     <Text style={styles.detailText}><Text style={styles.bold}>Uygulanma Tarihi:</Text> {record.detaylar?.uygulanmaTarihi}</Text>
                  ) : (
                     <Text style={styles.detailText}><Text style={styles.bold}>Verilen Süre:</Text> {record.detaylar?.sureGun || 0} Gün</Text>
                  )}
                  
                  {info.status !== 'Tamamlanan' && (
                    <Text style={styles.detailText}>
                      <Text style={styles.bold}>Son Teslim:</Text> {info.endDate} 
                      <Text style={{fontWeight: 'bold', color: info.diff <= 0 ? '#dc2626' : '#eab308'}}> ({info.diff <= 0 ? 'Süresi Doldu' : `Kalan Süre: ${info.diff} Gün`})</Text>
                    </Text>
                  )}
                  
                  {record.detaylar?.atanan_kullanici && (
                    <View style={styles.assignmentBox}>
                      <MaterialCommunityIcons name="account-arrow-right" size={16} color="#475569" />
                      <Text style={styles.assignmentText}> Atanan: {record.detaylar.atanan_kullanici}</Text>
                      {isAdmin && (
                        <Text style={[styles.assignmentStatus, {color: record.detaylar.goruldu ? '#16a34a' : '#ef4444'}]}>
                          {record.detaylar.goruldu ? ' (Görüldü)' : ' (İletildi - Okunmadı)'}
                        </Text>
                      )}
                    </View>
                  )}

                  {info.status === 'Tamamlanan' && record.detaylar?.kapanisAciklamasi && (
                    <View style={styles.closureBox}>
                      <Text style={styles.bold}>Kapanış Açıklaması:</Text>
                      <Text style={styles.detailText}>{record.detaylar.kapanisAciklamasi}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardFooter}>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleOpenPdf(record)}>
                    <MaterialCommunityIcons name="file-pdf-box" size={16} color="#103d7d" />
                    <Text style={styles.actionText}>{record.turu === 'Mühürleme Tebligatı' ? 'Belgeyi Aç' : 'İhtar Aç'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedTarihceRecord(record); setTarihceModalVisible(true); }}>
                    <MaterialCommunityIcons name="history" size={16} color="#103d7d" />
                    <Text style={styles.actionText}>Tarihçe</Text>
                  </TouchableOpacity>

                  {(isAdmin || user?.permissions?.canGiveExtraTime) && info.status !== 'Tamamlanan' && !record.iptal_edildi && (
                    <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#eab308'}]} onPress={() => { setSelectedEkSureRecord(record); setEkSureGun(''); setEkSureNeden(''); setEkSureModalVisible(true); }}>
                      <MaterialCommunityIcons name="clock-plus-outline" size={16} color="#fff" />
                      <Text style={[styles.actionText, {color: '#fff'}]}>Ek Süre</Text>
                    </TouchableOpacity>
                  )}

                  {isAdmin && info.status !== 'Tamamlanan' && !record.iptal_edildi && (
                    <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedAtamaRecord(record); setAtamaModalVisible(true); }}>
                      <MaterialCommunityIcons name="account-plus" size={16} color="#3b82f6" />
                      <Text style={[styles.actionText, {color: '#3b82f6'}]}>Görevlendir</Text>
                    </TouchableOpacity>
                  )}

                  {info.status !== 'Tamamlanan' ? (
                    canCloseTask && !record.iptal_edildi && (
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#16a34a'}]} onPress={() => { setKapanisAciklama(''); setKapanisGorsel(null); setSelectedKapanisRecord(record); setKapanisModalVisible(true); }}>
                        <MaterialCommunityIcons name="check-all" size={16} color="#fff" />
                        <Text style={[styles.actionText, {color: '#fff'}]}>Tamamla</Text>
                      </TouchableOpacity>
                    )
                  ) : (
                    isAdmin && !record.iptal_edildi && (
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#e5e7eb'}]} onPress={() => markAsPending(record)}>
                        <MaterialCommunityIcons name="undo" size={16} color="#4b5563" />
                        <Text style={[styles.actionText, {color: '#4b5563'}]}>Geri Al</Text>
                      </TouchableOpacity>
                    )
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Kapanış Modalı */}
      <Modal visible={kapanisModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>İşi Tamamla</Text>
            <Text style={styles.modalSubtitle}>Kapatmak için açıklama yazın ve durumu gösteren bir fotoğraf ekleyin.</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Yapılan işlemler, neden kapatılıyor..."
              multiline
              numberOfLines={4}
              value={kapanisAciklama}
              onChangeText={setKapanisAciklama}
            />

            <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
              <MaterialCommunityIcons name="camera-plus" size={24} color="#475569" />
              <Text style={styles.imagePickerText}>{kapanisGorsel ? "Görsel Seçildi (Değiştir)" : "Görsel Ekle (Zorunlu)"}</Text>
            </TouchableOpacity>

            {kapanisGorsel && (
              <Image source={{uri: kapanisGorsel}} style={styles.previewImage} />
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setKapanisModalVisible(false)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, kapanisYukleniyor && {opacity: 0.7}]} onPress={markAsCompleted} disabled={kapanisYukleniyor}>
                {kapanisYukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Tamamla ve Kapat</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Görevlendirme Modalı */}
      <Modal visible={atamaModalVisible} animationType="fade" transparent={true} onRequestClose={() => setAtamaModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPressOut={() => setAtamaModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Personel Atama</Text>
            <Text style={styles.modalSubtitle}>Bu işi takip etmesi için bir personel seçin.</Text>
            
            <ScrollView style={{maxHeight: 300, marginVertical: 10}} keyboardShouldPersistTaps="handled">
              {kullanicilar.map(u => (
                <TouchableOpacity key={u.id} style={styles.userListItem} onPress={() => assignUser(u)}>
                  <MaterialCommunityIcons name="account" size={20} color="#103d7d" />
                  <Text style={styles.userListText}>{u.firstName || u.first_name} {u.lastName || u.last_name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={[styles.cancelBtn, {width: '100%', marginTop: 10}]} onPress={() => setAtamaModalVisible(false)}>
              <Text style={styles.cancelBtnText}>İptal</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Tarih Filtresi Modalı */}
      <Modal visible={tarihFiltresiModal} animationType="slide" transparent={true} onRequestClose={() => setTarihFiltresiModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPressOut={() => setTarihFiltresiModal(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Tarih Aralığı Filtresi</Text>
            <Text style={styles.modalSubtitle}>Format: GG.AA.YYYY (Örn: 01.06.2026)</Text>
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginVertical: 10}}>
              <View style={{flex: 1, marginRight: 5}}>
                <Text style={styles.label}>Başlangıç:</Text>
                <TextInput style={styles.dateInput} placeholder="01.01.2026" value={baslangicTarihi} onChangeText={setBaslangicTarihi} />
              </View>
              <View style={{flex: 1, marginLeft: 5}}>
                <Text style={styles.label}>Bitiş:</Text>
                <TextInput style={styles.dateInput} placeholder="31.12.2026" value={bitisTarihi} onChangeText={setBitisTarihi} />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={clearTarihFiltresi}>
                <Text style={styles.cancelBtnText}>Temizle</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={applyTarihFiltresi}>
                <Text style={styles.saveBtnText}>Filtrele</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={{alignItems:'center', marginTop: 15}} onPress={() => setTarihFiltresiModal(false)}>
              <Text style={{color: '#64748b', fontWeight: 'bold'}}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Ek Süre Modalı */}
      <Modal visible={ekSureModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ek Süre Ver</Text>
            <Text style={styles.modalSubtitle}>İşlem için eklenecek gün sayısını ve nedenini giriniz.</Text>
            
            <TextInput
              style={[styles.modalInput, {marginBottom: 10}]}
              placeholder="Kaç gün ek süre verilecek? (Örn: 5)"
              keyboardType="numeric"
              value={ekSureGun}
              onChangeText={setEkSureGun}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Ek süre verilme nedeni..."
              multiline
              numberOfLines={3}
              value={ekSureNeden}
              onChangeText={setEkSureNeden}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEkSureModalVisible(false)} disabled={ekSureYukleniyor}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleEkSureKaydet} disabled={ekSureYukleniyor}>
                {ekSureYukleniyor ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Kaydet</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
                   <Text style={styles.timelineDesc}>{selectedTarihceRecord?.yazan_kullanici || 'Bilinmiyor'} tarafından hazırlandı</Text>
                   <Text style={styles.timelineTime}>{selectedTarihceRecord?.tarih} (Belge Tarihi)</Text>
                 </View>
               </View>

               {/* Görevlendirme */}
               {selectedTarihceRecord?.detaylar?.atanan_kullanici && (
                 <View style={styles.timelineItem}>
                   <MaterialCommunityIcons name="account-arrow-right" size={24} color="#8b5cf6" style={styles.timelineIcon} />
                   <View style={styles.timelineContent}>
                     <Text style={styles.timelineTitle}>Görevlendirildi</Text>
                     <Text style={styles.timelineDesc}>{selectedTarihceRecord.detaylar.atayan_kullanici || 'Yönetici'} tarafından {selectedTarihceRecord.detaylar.atanan_kullanici}'a atandı</Text>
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
                     <Text style={styles.timelineDesc}>{selectedTarihceRecord.detaylar.atanan_kullanici} tarafından belge açıldı</Text>
                     {selectedTarihceRecord.detaylar.gorulme_tarihi && (
                       <Text style={styles.timelineTime}>{new Date(selectedTarihceRecord.detaylar.gorulme_tarihi).toLocaleString('tr-TR')}</Text>
                     )}
                   </View>
                 </View>
               )}

               {/* Ek Süreler */}
               {selectedTarihceRecord?.detaylar?.ekSureler?.map((sure, index) => (
                 <View key={index} style={styles.timelineItem}>
                   <MaterialCommunityIcons name="clock-plus" size={24} color="#eab308" style={styles.timelineIcon} />
                   <View style={styles.timelineContent}>
                     <Text style={styles.timelineTitle}>Ek Süre Verildi (+{sure.gun} Gün)</Text>
                     <Text style={styles.timelineDesc}>Neden: {sure.neden}</Text>
                     <Text style={styles.timelineTime}>{sure.ekleyen} tarafından eklendi - {new Date(sure.tarih).toLocaleString('tr-TR')}</Text>
                   </View>
                 </View>
               ))}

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
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  filterContainer: { flexDirection: 'row', backgroundColor: theme.surface, padding: 10, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  filterScroll: { alignItems: 'center', paddingRight: 10 },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f1f5f9', marginRight: 8 },
  filterText: { fontSize: getFontSize(13), fontWeight: '600', color: '#64748b' },
  viewToggleContainer: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 8, padding: 4, marginLeft: 10 },
  viewToggleBtn: { padding: 6, borderRadius: 6 },
  scrollContainer: { padding: 15, paddingBottom: 40 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: getFontSize(18), fontWeight: '600', color: '#64748b', marginTop: 16, textAlign: 'center' },
  emptySubtitle: { fontSize: getFontSize(14), color: '#94a3b8', marginTop: 8, textAlign: 'center', lineHeight: 20 },
  card: { backgroundColor: theme.surface, borderRadius: 12, marginBottom: 15, borderLeftWidth: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  cardTitle: { fontSize: getFontSize(16), fontWeight: 'bold', color: '#0f172a', flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginLeft: 10 },
  statusText: { fontSize: getFontSize(12), fontWeight: 'bold' },
  cardBody: { padding: 15 },
  detailText: { fontSize: getFontSize(14), color: '#475569', marginBottom: 5 },
  bold: { fontWeight: 'bold', color: '#1e293b' },
  assignmentBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', padding: 8, borderRadius: 8, marginTop: 10 },
  assignmentText: { fontSize: getFontSize(13), color: '#334155', fontWeight: 'bold' },
  assignmentStatus: { fontSize: getFontSize(12), fontWeight: '600' },
  closureBox: { backgroundColor: '#f0fdf4', padding: 10, borderRadius: 8, marginTop: 10, borderLeftWidth: 3, borderLeftColor: '#16a34a' },
  cardFooter: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, backgroundColor: '#f8fafc' },
  actionText: { marginLeft: 4, fontSize: getFontSize(11), fontWeight: '600', color: theme.primary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: theme.surface, borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  modalTitle: { fontSize: getFontSize(18), fontWeight: 'bold', color: '#0f172a', marginBottom: 5 },
  modalSubtitle: { fontSize: getFontSize(13), color: '#64748b', marginBottom: 15 },
  modalInput: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: getFontSize(14), textAlignVertical: 'top' },
  imagePickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8, marginTop: 15, borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed' },
  imagePickerText: { marginLeft: 8, fontSize: getFontSize(14), color: '#475569', fontWeight: '600' },
  previewImage: { width: '100%', height: 150, borderRadius: 8, marginTop: 15, resizeMode: 'cover' },
  modalActions: { flexDirection: 'row', marginTop: 20, gap: 10 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#f1f5f9', alignItems: 'center' },
  cancelBtnText: { color: '#475569', fontWeight: 'bold', fontSize: getFontSize(14) },
  saveBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: getFontSize(14) },
  userListItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  userListText: { marginLeft: 10, fontSize: getFontSize(15), color: '#334155' },
  label: { fontSize: getFontSize(13), color: '#475569', marginBottom: 5, fontWeight: '600' },
  dateInput: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 10, fontSize: getFontSize(14) },
  timelineItem: { flexDirection: 'row', marginBottom: 15 },
  timelineIcon: { marginRight: 10, marginTop: 2 },
  timelineContent: { flex: 1, borderLeftWidth: 2, borderLeftColor: '#e2e8f0', paddingLeft: 10 },
  timelineTitle: { fontSize: getFontSize(14), fontWeight: 'bold', color: '#1e293b' },
  timelineDesc: { fontSize: getFontSize(13), color: '#475569', marginTop: 2 },
  timelineTime: { fontSize: getFontSize(11), color: '#94a3b8', marginTop: 4 }
});