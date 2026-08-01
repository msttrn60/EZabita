import { useEffect, useMemo, useState, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, Image, Modal, Dimensions, Platform, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
// Firebase imports kaldırıldı
import { supabase } from '../config/supabase'; // Supabase istemcisi
import { useFocusEffect } from '@react-navigation/native';
import { OfflineSyncService } from '../services/OfflineSyncService';

import { getFontSize } from '../utils/responsive';
import { Calendar, LocaleConfig } from 'react-native-calendars';

LocaleConfig.locales['tr'] = {
  monthNames: ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
  monthNamesShort: ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'],
  dayNames: ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],
  dayNamesShort: ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'],
  today: 'Bugün'
};
LocaleConfig.defaultLocale = 'tr';

const parseTarihToISO = (record) => {
  if (record.tarih) {
    const parts = record.tarih.split(' ')[0].split('.');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
  }
  if (record.eklenme_tarihi) {
    return record.eklenme_tarihi.split('T')[0];
  }
  return null;
};

const CEZA_TURLERI = [
  'İdari Yaptırım Karar Tutanağı',
  'Tespit Tutanağı',
  'İhtarname',
  'Mühürleme Tutanağı',
  'Mühür Fekki Tutanağı',
  'Mühür Açma Tutanağı',
  'El Tutanağı',
  'Belediye Ücret Tarifesi',
];

const stripHtml = (html) => {
  if (!html) return '';
  return html.toString().replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};

const getOzetAciklama = (record) => {
  const d = record.detaylar || {};
  let text = d.aciklama || record.aciklama || d.tutanakMetni || d.tutanak_metni || d.tespit_edilen_hususlar || d.kabahat_fiili || d.ihtar_konusu || d.muhurleme_nedeni || '-';
  text = stripHtml(text);
  if (text.length > 120) return text.substring(0, 120) + '...';
  return text;
};

export default function YazilanCezalarScreen({ navigation, user }) {
  const [records, setRecords] = useState([]);
  const [selectedType, setSelectedType] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [currentImages, setCurrentImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Takvim state'leri
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [selectedDate, setSelectedDate] = useState('');

  // —— İptal sistemi state'leri ——
  const [iptalModalVisible, setIptalModalVisible] = useState(false);
  const [iptalEdilecekRecord, setIptalEdilecekRecord] = useState(null);
  const [iptalNedeni, setIptalNedeni] = useState('');
  const [iptalLoading, setIptalLoading] = useState(false);

  // Kullanıcının tutanak iptal yetkisi var mı?
  const canCancel = user?.rank === 'Zabıta Müdürü' || user?.permissions?.canCancelTutanak === true;

  const openImages = (record) => {
    const f = record.detaylar?.fotograflar;
    const m = record.detaylar?.medya_urlleri;
    const fotos = (f && f.length > 0) ? f : (m && m.length > 0) ? m : [];
    
    if (!fotos || fotos.length === 0) {
      Alert.alert('Bilgi', 'Bu tutanağa ait resim bulunamadı.');
      return;
    }
    setCurrentImages(fotos);
    setCurrentImageIndex(0);
    setImageModalVisible(true);
  };

  useFocusEffect(
    useCallback(() => {
    // Supabase Sorgusu: Doğrudan veritabanı seviyesinde sıralama
    const fetchRecords = async () => {
      setLoading(true);
      await OfflineSyncService.syncOfflineRecords();

      let { data: tutanaklar, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .neq('turu', 'Şikayet')
        .neq('turu', 'Location')
        .neq('turu', 'Bildirim')
        .neq('turu', 'Tebliğ')
        .order('eklenme_tarihi', { ascending: false });

      if (error) {
        console.error("Supabase Hatası:", error);
        Alert.alert("Hata", "Kayıtlar yüklenirken bir sorun oluştu: " + error.message);
        setRecords([]); // Hata durumunda kayıtları temizle
      } else {
        // Yetkilendirme Filtrelemesi:
        // Yönetici ise hepsini gör, değilse sadece kendi yazdıklarını gör
        let filtered = user?.admin 
          ? tutanaklar 
          : tutanaklar.filter(r => r.yazan_kullanici === user?.username);

        // 'Bildirim', 'Günlük Çalışma' ve 'Sistem Ayarları' türündeki kayıtları yerel olarak da süz:
        filtered = filtered.filter(r => {
          const t = (r.turu || '').toLowerCase();
          return !t.includes('bildirim') && 
                 !t.includes('lokasyon') && 
                 !t.includes('mesaj') && 
                 !t.includes('şikayet') && 
                 !t.includes('sikayet') && 
                 !t.includes('tebliğ') &&
                 !t.includes('günlük') && 
                 !t.includes('gunluk') && 
                 !t.includes('sistem') && 
                 !t.includes('ayar');
        });

        setRecords(filtered);
      }
      setLoading(false);
    };

    fetchRecords();
    }, [user])
  );

  useEffect(() => {
    // Supabase real-time listener (isteğe bağlı, anlık güncellemeler için)
    const channel = supabase
      .channel(`tutanaklar_changes_${Date.now()}`) // Her oturum için benzersiz kanal adı
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar' }, payload => {
        console.log('Real-time değişiklik alındı:', payload);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel); // Bileşen kaldırıldığında aboneliği iptal et
    };
  }, [user]);

  const filteredRecords = useMemo(() => {
    let result = records;

    if (selectedType === 'İptal Edilenler') {
      result = result.filter(item => item.iptal_edildi === true);
    } else if (selectedType !== 'Tümü') {
      result = result.filter((item) => {
        const t = item.turu?.trim();
        if (selectedType === 'El Tutanağı') {
          return t === 'El Tutanağı' || t === 'Excel Veri Girişi';
        }
        return t === selectedType;
      });
    }

    if (searchQuery.trim() !== '') {
      result = result.filter(item => 
        item.seri_no?.toLowerCase().includes(searchQuery.trim().toLowerCase()) || 
        item.id?.toString().includes(searchQuery.trim())
      );
    }

    return result;
  }, [records, selectedType, searchQuery]);

  const markedDates = useMemo(() => {
    let marks = {};
    filteredRecords.forEach(record => {
      const dateStr = parseTarihToISO(record);
      if (dateStr) {
        if (!marks[dateStr]) {
          marks[dateStr] = { dots: [] };
        }
        const color = record.iptal_edildi ? '#dc2626' : '#103d7d';
        if (!marks[dateStr].dots.some(d => d.color === color)) {
          marks[dateStr].dots.push({ key: `${dateStr}-${color}`, color });
        }
      }
    });

    if (selectedDate) {
      if (marks[selectedDate]) {
        marks[selectedDate] = { ...marks[selectedDate], selected: true, selectedColor: '#103d7d' };
      } else {
        marks[selectedDate] = { selected: true, selectedColor: '#103d7d' };
      }
    }
    return marks;
  }, [filteredRecords, selectedDate]);

  const displayedRecords = useMemo(() => {
    if (viewMode === 'calendar' && selectedDate) {
      return filteredRecords.filter(record => {
        const dateStr = parseTarihToISO(record);
        return dateStr === selectedDate;
      });
    }
    return filteredRecords;
  }, [filteredRecords, viewMode, selectedDate]);

  const openPdf = (record) => {
    if (!record.pdf_uri) {
      Alert.alert('Bilgi', 'Bu kayıt için PDF yolu bulunamadı.');
      return;
    }

    navigation.navigate('PDFGoruntuleme', {
      dosyaUri: record.pdf_uri,
      baslik: `${record.turu} - Seri No ${record.seri_no || '-'}`,
      dosyaAdi: `tutanak_${record.seri_no || record.id}.pdf`,
      // İptal bilgisini PDF ekranına geçir
      iptalBilgisi: record.iptal_edildi ? {
        iptal_edildi: true,
        iptal_nedeni: record.iptal_nedeni || '',
        iptal_tarihi: record.iptal_tarihi || '',
        iptal_eden_kullanici: record.iptal_eden_kullanici || '',
      } : null,
    });
  };

  // Tutanak düzenleme fonksiyonu
  const handleEdit = (record) => {
    let screenName;
    const turu = (record.turu || '').trim().toLowerCase();
    
    if (turu.includes('idari yaptırım') || turu.includes('idari yaptirim') || turu.includes('i̇dari yaptırım')) {
      screenName = 'IdariYaptirimKararTutanagi';
    } else if (turu.includes('tespit')) {
      screenName = 'TespitTutanagi';
    } else if (turu.includes('ihtarname') || turu.includes('i̇htarname')) {
      screenName = 'Ihtarname';
    } else if (turu.includes('tebligat') || turu.includes('tebliğat')) {
      screenName = 'MuhurlemeTebligati';
    } else if (turu.includes('mühürleme tutanağı') || turu.includes('mühürleme tutanaği') || turu.includes('muhurleme tutanagi')) {
      screenName = 'MuhurlemeTutanagi';
    } else if (turu.includes('fekki')) {
      screenName = 'MuhurFekkiTutanagi';
    } else if (turu.includes('açma') || turu.includes('acma')) {
      screenName = 'MuhurAcmaTutanagi';
    } else if (turu.includes('el tutanağı') || turu.includes('el tutanagi') || turu.includes('excel')) {
      screenName = 'ExcelVeriGirisi';
    } else if (turu.includes('ücret tarifesi') || turu.includes('ucret tarifesi')) {
      screenName = 'BelediyeUcretTarifesi';
    } else {
      Alert.alert('Hata', 'Bu tutanak türü için düzenleme ekranı bulunamadı: ' + record.turu);
      return;
    }
    
    navigation.navigate(screenName, { recordToEdit: record });
  };

  // Tutanak iptal modalını aç
  const handleIptalAc = (record) => {
    setIptalEdilecekRecord(record);
    setIptalNedeni('');
    setIptalModalVisible(true);
  };

  // Tutanağı iptal et
  const handleIptalOnayla = async () => {
    if (!iptalNedeni.trim()) {
      Alert.alert('⚠️ Zorunlu Alan', 'Lütfen iptal nedenini girin.');
      return;
    }
    setIptalLoading(true);
    try {
      const simdi = new Date();
      const iptalTarihi = simdi.toLocaleDateString('tr-TR') + ' ' + simdi.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      const iptalEdenIsim = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.username || 'bilinmiyor';
      const iptalEdenBilgisi = `${iptalEdenIsim}|${user?.rank || ''}|${user?.sicil || ''}`;

      const { error } = await supabase
        .from('tutanaklar')
        .update({
          iptal_edildi: true,
          iptal_nedeni: iptalNedeni.trim(),
          iptal_tarihi: iptalTarihi,
          iptal_eden_kullanici: iptalEdenBilgisi,
        })
        .eq('id', iptalEdilecekRecord.id);

      if (error) throw error;

      // Listeyi yerel olarak güncelle
      setRecords(prev => prev.map(r =>
        r.id === iptalEdilecekRecord.id
          ? { ...r, iptal_edildi: true, iptal_nedeni: iptalNedeni.trim(), iptal_tarihi: iptalTarihi, iptal_eden_kullanici: iptalEdenBilgisi }
          : r
      ));

      setIptalModalVisible(false);
      setIptalEdilecekRecord(null);
      setIptalNedeni('');
      Alert.alert('✅ Tutanak İptal Edildi', 'Tutanak başarıyla iptal edildi ve veritabanında iptal olarak işaretlendi.');
    } catch (err) {
      console.error('İptal hatası:', err);
      Alert.alert('Hata', 'Tutanak iptal edilirken bir sorun oluştu: ' + err.message);
    } finally {
      setIptalLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.title}>Yazılan Tutanaklar</Text>
            <Pressable 
              style={styles.actionButton} 
              onPress={() => navigation.navigate('CezaIslemleri')}
            >
              <MaterialCommunityIcons name="plus" size={18} color="#fff" />
              <Text style={styles.actionButtonText}>Yeni Tutanak</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>Veri tabanındaki tutanakları türüne göre görüntüleyin.</Text>
        </View>

        <View style={styles.searchContainer}>
          <MaterialCommunityIcons name="magnify" size={20} color="#64748b" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tutanak Seri No ara..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#94a3b8"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#94a3b8" />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterCard}>
          <View style={styles.filterSection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {['Tümü', ...CEZA_TURLERI, 'İptal Edilenler'].map((tur, index) => (
              <Pressable
                key={index}
                style={[styles.filterChip, selectedType === tur && styles.filterChipActive, tur === 'İptal Edilenler' && { borderColor: '#dc2626' }, selectedType === 'İptal Edilenler' && tur === 'İptal Edilenler' && { backgroundColor: '#dc2626' }]}
                onPress={() => setSelectedType(tur)}
              >
                <Text style={[styles.filterChipText, selectedType === tur && styles.filterChipTextActive]} numberOfLines={1}>
                  {tur}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.viewToggleContainer}>
            <TouchableOpacity style={[styles.viewToggleBtn, viewMode === 'list' && {backgroundColor: '#103d7d'}]} onPress={() => setViewMode('list')}>
              <MaterialCommunityIcons name="format-list-bulleted" size={20} color={viewMode === 'list' ? '#fff' : '#64748b'} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.viewToggleBtn, viewMode === 'calendar' && {backgroundColor: '#103d7d'}]} onPress={() => setViewMode('calendar')}>
              <MaterialCommunityIcons name="calendar-month-outline" size={20} color={viewMode === 'calendar' ? '#fff' : '#64748b'} />
            </TouchableOpacity>
          </View>
        </View>
        </View>

        {viewMode === 'calendar' && (
          <View style={{ marginBottom: 16 }}>
            <Calendar
              markedDates={markedDates}
              markingType={'multi-dot'}
              onDayPress={(day) => setSelectedDate(day.dateString)}
              theme={{
                backgroundColor: '#ffffff',
                calendarBackground: '#ffffff',
                textSectionTitleColor: '#64748b',
                selectedDayBackgroundColor: '#103d7d',
                selectedDayTextColor: '#ffffff',
                todayTextColor: '#103d7d',
                dayTextColor: '#1e293b',
                textDisabledColor: '#cbd5e1',
                dotColor: '#103d7d',
                selectedDotColor: '#ffffff',
                arrowColor: '#103d7d',
                monthTextColor: '#1e293b',
                indicatorColor: '#103d7d',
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

        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <Text style={styles.sectionTitle}>Kayıtlar</Text>
            <Text style={styles.countText}>{loading ? 'Yükleniyor...' : `${displayedRecords.length} kayıt`}</Text>
          </View>

          {displayedRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="file-search-outline" size={56} color="#94a3b8" />
              <Text style={styles.emptyTitle}>Kayıt bulunamadı</Text>
              <Text style={styles.emptySubtitle}>Seçili tür için veri tabanında kayıt yok.</Text>
            </View>
          ) : (
            displayedRecords.map((record) => (
              <View key={record.id} style={[styles.recordCard, record.iptal_edildi && styles.recordCardIptal]}>
                {/* İptal badge */}
                {record.iptal_edildi && (
                  <View style={styles.iptalBadgeContainer}>
                    <View style={styles.iptalBadge}>
                      <MaterialCommunityIcons name="cancel" size={14} color="#fff" />
                      <Text style={styles.iptalBadgeText}>İPTAL EDİLDİ</Text>
                    </View>
                    <Text style={styles.iptalMetaText}>
                      {record.iptal_tarihi} • {record.iptal_eden_kullanici}
                    </Text>
                  </View>
                )}
                <View style={styles.recordMainContent}>
                  <View style={styles.recordInfo}>
                    <View style={styles.recordTopRow}>
                      <Text style={styles.recordTitle} numberOfLines={2}>{record.turu?.trim() === 'Excel Veri Girişi' ? 'El Tutanağı' : record.turu}</Text>
                      {record.seri_no && <View style={styles.badge}>
                        <Text style={styles.badgeText}>Seri {record.seri_no}</Text>
                      </View>
                      }
                    </View>
                    <Text style={styles.recordLine}>Adı Soyadı: {record.adi_soyadi || record.detaylar?.adi_soyadi || '-'}</Text>
                    <Text style={styles.recordLine}>Tarih: {record.tarih || record.eklenme_tarihi || '-'}</Text>
                    <Text style={styles.recordLine} numberOfLines={2}>Açıklama: {getOzetAciklama(record)}</Text>
                    {/* İptal nedeni göster */}
                    {record.iptal_edildi && record.iptal_nedeni ? (
                      <Text style={styles.iptalNedenText} numberOfLines={2}>⛔ İptal Nedeni: {record.iptal_nedeni}</Text>
                    ) : null}
                  </View>
                  
                  {record.onizleme_resmi ? (
                    <Pressable 
                      onPress={() => navigation.navigate('ResimGoruntuleme', { imageUrl: record.onizleme_resmi, baslik: 'Tutanak Önizleme' })}
                      style={styles.thumbnailContainer}
                    >
                      <Image source={{ uri: record.onizleme_resmi }} style={styles.thumbnail} />
                    </Pressable>
                  ) : (
                    <View style={styles.noThumbnail}>
                      <MaterialCommunityIcons name="file-image-outline" size={24} color="#cbd5e1" />
                    </View>
                  )}
                </View>

                <View style={styles.actionRow}>
                  <Pressable style={styles.actionButton} onPress={() => openPdf(record)}>
                    <MaterialCommunityIcons name="eye" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>PDF Aç</Text>
                  </Pressable>
                  <Pressable style={[styles.actionButton, { backgroundColor: '#7c3aed', marginLeft: 8 }]} onPress={() => openImages(record)}>
                    <MaterialCommunityIcons name="image-multiple" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>
                      Resimler {(record.detaylar?.fotograflar?.length > 0 || record.detaylar?.medya_urlleri?.length > 0) ? `(${record.detaylar.fotograflar?.length || record.detaylar.medya_urlleri?.length})` : ''}
                    </Text>
                  </Pressable>
                </View>
                {/* Düzenel ve İptal butonları */}
                <View style={{ flexDirection: 'row', marginTop: 8, gap: 8 }}>
                  <Pressable style={[styles.actionButton, { backgroundColor: '#28a745', flex: 1 }]} onPress={() => handleEdit(record)}>
                    <MaterialCommunityIcons name="pencil" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Düzenle</Text>
                  </Pressable>
                  {/* İptal butonu */}
                  {canCancel && (
                    <Pressable
                      style={[
                        styles.actionButton,
                        { flex: 1 },
                        record.iptal_edildi ? styles.iptalButtonDisabled : styles.iptalButton,
                      ]}
                      onPress={() => !record.iptal_edildi && handleIptalAc(record)}
                      disabled={!!record.iptal_edildi}
                    >
                      <MaterialCommunityIcons
                        name={record.iptal_edildi ? 'cancel' : 'close-octagon'}
                        size={18}
                        color="#fff"
                      />
                      <Text style={styles.actionButtonText}>
                        {record.iptal_edildi ? 'Zaten İptal' : 'İptal Et'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Resim Galerisi Modal */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Resimler ({currentImageIndex + 1}/{currentImages.length})</Text>
              <Pressable onPress={() => setImageModalVisible(false)} style={styles.modalCloseBtn}>
                <MaterialCommunityIcons name="close" size={24} color="#fff" />
              </Pressable>
            </View>

            <View style={styles.modalImageContainer}>
              {currentImages.length > 0 && (
                <Image
                  source={{ uri: currentImages[currentImageIndex] }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              )}
            </View>

            {currentImages.length > 1 && (
              <View style={styles.modalNavRow}>
                <Pressable
                  style={[styles.modalNavBtn, currentImageIndex === 0 && styles.modalNavBtnDisabled]}
                  onPress={() => setCurrentImageIndex(i => Math.max(0, i - 1))}
                  disabled={currentImageIndex === 0}
                >
                  <MaterialCommunityIcons name="chevron-left" size={28} color={currentImageIndex === 0 ? '#94a3b8' : '#fff'} />
                  <Text style={[styles.modalNavText, currentImageIndex === 0 && { color: '#94a3b8' }]}>Önceki</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalNavBtn, currentImageIndex === currentImages.length - 1 && styles.modalNavBtnDisabled]}
                  onPress={() => setCurrentImageIndex(i => Math.min(currentImages.length - 1, i + 1))}
                  disabled={currentImageIndex === currentImages.length - 1}
                >
                  <Text style={[styles.modalNavText, currentImageIndex === currentImages.length - 1 && { color: '#94a3b8' }]}>Sonraki</Text>
                  <MaterialCommunityIcons name="chevron-right" size={28} color={currentImageIndex === currentImages.length - 1 ? '#94a3b8' : '#fff'} />
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* —— Tutanak İptal Modalı —— */}
      <Modal
        visible={iptalModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => !iptalLoading && setIptalModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.iptalModalContent}>
            {/* Başlık */}
            <View style={styles.iptalModalHeader}>
              <MaterialCommunityIcons name="close-octagon" size={28} color="#dc2626" />
              <Text style={styles.iptalModalTitle}>Tutanağı İptal Et</Text>
            </View>

            {/* Tutanak bilgisi */}
            {iptalEdilecekRecord && (
              <View style={styles.iptalTutanakBilgi}>
                <Text style={styles.iptalTutanakTur}>{iptalEdilecekRecord.turu}</Text>
                {iptalEdilecekRecord.seri_no ? (
                  <Text style={styles.iptalTutanakSeri}>Seri No: {iptalEdilecekRecord.seri_no}</Text>
                ) : null}
              </View>
            )}

            <View style={styles.iptalUyariBox}>
              <MaterialCommunityIcons name="information-outline" size={18} color="#b45309" />
              <Text style={styles.iptalUyariText}>
                Bu tutanak silinmeyecek, veritabanında “íptal edildi” olarak işaretlenecektir.
                PDF görüntülenirken “Sehven İptal Edilmiştir” damgası görünecektir.
              </Text>
            </View>

            {/* İptal nedeni */}
            <Text style={styles.iptalNedenLabel}>
              İptal Nedeni <Text style={{ color: '#dc2626' }}>*</Text>
            </Text>
            <TextInput
              style={styles.iptalNedenInput}
              placeholder="İptal nedenini ayrıntılı olarak giriniz..."
              placeholderTextColor="#94a3b8"
              value={iptalNedeni}
              onChangeText={setIptalNedeni}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!iptalLoading}
            />

            {/* Butonlar */}
            <View style={styles.iptalBtnRow}>
              <Pressable
                style={[styles.iptalVazgecBtn]}
                onPress={() => setIptalModalVisible(false)}
                disabled={iptalLoading}
              >
                <Text style={styles.iptalVazgecText}>Vazgeç</Text>
              </Pressable>
              <Pressable
                style={[styles.iptalOnayBtn, iptalLoading && { opacity: 0.6 }]}
                onPress={handleIptalOnayla}
                disabled={iptalLoading}
              >
                <MaterialCommunityIcons name="cancel" size={18} color="#fff" />
                <Text style={styles.iptalOnayText}>
                  {iptalLoading ? 'İptal Ediliyor...' : 'Evet, İptal Et'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    marginTop: 6,
    color: '#5d7a9c',
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: '#1e293b',
    padding: 0,
  },
  filterCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  filterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterScroll: {
    alignItems: 'center',
    paddingRight: 10,
  },
  viewToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 4,
    marginLeft: 10,
  },
  viewToggleBtn: {
    padding: 6,
    borderRadius: 6,
  },
  filterRow: {
    gap: 10,
    paddingRight: 8,
  },
  filterChip: {
    backgroundColor: '#f4f7fb',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d8e2ed',
  },
  filterChipActive: {
    backgroundColor: '#103d7d',
    borderColor: '#103d7d',
  },
  filterChipText: {
    color: '#103d7d',
    fontWeight: '600', // Keep original fontWeight
  },
  filterChipTextActive: {
    color: '#fff',
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: getFontSize(18),
    fontWeight: '700',
    color: '#103d7d',
  },
  countText: {
    color: '#64748b',
    fontWeight: '600', // Keep original fontWeight
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: getFontSize(17),
    fontWeight: '700',
    color: '#64748b',
  },
  emptySubtitle: {
    marginTop: 6,
    color: '#94a3b8',
    textAlign: 'center', // Keep original textAlign
  },
  recordCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  recordCardIptal: {
    backgroundColor: '#fff5f5',
    borderColor: '#fca5a5',
    borderWidth: 2,
  },
  iptalBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 4,
  },
  iptalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  iptalBadgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 11,
    marginLeft: 4,
  },
  iptalMetaText: {
    color: '#ef4444',
    fontSize: 11,
    fontStyle: 'italic',
  },
  iptalNedenText: {
    marginTop: 6,
    color: '#dc2626',
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  iptalButton: {
    backgroundColor: '#dc2626',
  },
  iptalButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  // —— İptal Modal Stilleri ——
  iptalModalContent: {
    width: '90%',
    maxWidth: 480,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    elevation: 12,
  },
  iptalModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#fee2e2',
  },
  iptalModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#dc2626',
  },
  iptalTutanakBilgi: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  iptalTutanakTur: {
    fontWeight: '700',
    color: '#103d7d',
    fontSize: 15,
  },
  iptalTutanakSeri: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  iptalUyariBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fffbeb',
    borderRadius: 10,
    padding: 12,
    marginBottom: 18,
    gap: 8,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  iptalUyariText: {
    flex: 1,
    color: '#92400e',
    fontSize: 13,
    lineHeight: 19,
  },
  iptalNedenLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  iptalNedenInput: {
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#1e293b',
    minHeight: 100,
    backgroundColor: '#f8fafc',
    marginBottom: 20,
  },
  iptalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  iptalVazgecBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  iptalVazgecText: {
    color: '#64748b',
    fontWeight: '700',
    fontSize: 15,
  },
  iptalOnayBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    gap: 6,
  },
  iptalOnayText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  recordMainContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  recordInfo: {
    flex: 1,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  recordTitle: {
    flex: 1,
    color: '#12233d',
    fontSize: getFontSize(16),
    fontWeight: '700',
  },
  badge: {
    backgroundColor: '#dbeafe',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    color: '#103d7d',
    fontWeight: '700',
    fontSize: getFontSize(12),
  },
  thumbnailContainer: {
    marginLeft: 12,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  thumbnail: {
    width: 60,
    height: 80,
  },
  noThumbnail: {
    width: 60,
    height: 80,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  recordLine: {
    marginTop: 8,
    color: '#475569',
    lineHeight: getFontSize(20),
  },
  actionRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
    marginLeft: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 600,
    maxHeight: '85%',
    backgroundColor: '#1e293b',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#0f172a',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalImageContainer: {
    width: '100%',
    aspectRatio: 3 / 4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#0f172a',
  },
  modalNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#334155',
  },
  modalNavBtnDisabled: {
    backgroundColor: '#1e293b',
  },
  modalNavText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});