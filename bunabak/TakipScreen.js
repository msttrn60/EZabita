import React, { useState, useEffect, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Modal, TextInput, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getFontSize } from '../utils/responsive';
import { supabase } from '../config/supabase';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { uploadFileToSupabase } from '../utils/storageHelper';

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
  const [kayitlar, setKayitlar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtre, setFiltre] = useState('Hepsi'); 
  const [kullanicilar, setKullanicilar] = useState([]);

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
        .eq('turu', 'İhtarname')
        .order('eklenme_tarihi', { ascending: false });

      if (error) throw error;
      
      const filtered = isAdmin 
        ? data 
        : data.filter(r => {
            const u = user?.username;
            const f = userFullName;
            const det = r.detaylar || {};
            return r.yazan_kullanici === u ||
                   det.zabita1Ad === f ||
                   det.zabita2Ad === f ||
                   det.tebligEden1 === f ||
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
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar', filter: "turu=eq.İhtarname" }, () => {
          fetchTakipKayitlari();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(subscription);
      };
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTakipKayitlari();
  };

  const getStatusInfo = (record) => {
    if (record.detaylar?.status === 'Tamamlandı') {
      return { status: 'Tamamlanan', color: '#1f2937', bg: '#f3f4f6' }; 
    }
    
    const baslangicTarihi = parseTarih(record.tarih);
    const bitisTarihi = addDays(baslangicTarihi, record.detaylar?.sureGun || 0);
    const bugun = new Date();
    
    bugun.setHours(0, 0, 0, 0);
    bitisTarihi.setHours(0, 0, 0, 0);
    
    // Kalan Süre Hesaplama
    const diffTime = bitisTarihi.getTime() - bugun.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { status: 'Süresi Geçen', color: '#dc2626', bg: '#fef2f2', endDate: formatDate(bitisTarihi), diff: diffDays };
    } else {
      return { status: 'Bekleyen', color: '#eab308', bg: '#fefce8', endDate: formatDate(bitisTarihi), diff: diffDays };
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
    
    navigation.navigate('PDFGoruntuleme', { 
      dosyaUri: record.pdf_uri, 
      baslik: `İhtarname - Seri No ${record.seri_no || '-'}`, 
      dosyaAdi: `ihtarname_${record.seri_no || record.id}.pdf` 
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

  const counts = { 'Hepsi': 0, 'Bekleyen': 0, 'Süresi Geçen': 0, 'Tamamlanan': 0 };

  const filteredKayitlar = kayitlar.filter(record => {
    const info = getStatusInfo(record);
    
    // Tarih Filtresi
    if (aktifTarihFiltresi) {
      const recordTarihi = record.detaylar?.tamamlanmaTarihi ? new Date(record.detaylar.tamamlanmaTarihi) : parseTarih(record.tarih);
      if (recordTarihi < aktifTarihFiltresi.bas || recordTarihi > aktifTarihFiltresi.bit) {
        return false; // Filtre dışı
      }
    } else {
      // Eğer özel bir tarih filtresi yoksa Tamamlananlar için sadece Son 1 Ay göster
      if (info.status === 'Tamamlanan') {
        const tamamlanmaTarihi = record.detaylar?.tamamlanmaTarihi ? new Date(record.detaylar.tamamlanmaTarihi) : parseTarih(record.tarih);
        const birAyOnce = new Date();
        birAyOnce.setMonth(birAyOnce.getMonth() - 1);
        if (tamamlanmaTarihi < birAyOnce) return false;
      }
    }

    counts[info.status]++;
    counts['Hepsi']++;

    if (filtre === 'Hepsi') return true;
    return info.status === filtre;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.legendContainer}>
        <TouchableOpacity style={[styles.legendBox, filtre === 'Hepsi' && styles.legendActive]} onPress={() => setFiltre('Hepsi')}>
          <View style={styles.legendIconRow}>
            <MaterialCommunityIcons name="filter-outline" size={16} color="#103d7d" />
            <Text style={styles.legendText}>Tümü</Text>
          </View>
          <Text style={[styles.countText, {color: '#103d7d'}]}>{counts['Hepsi']}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.legendBox, filtre === 'Bekleyen' && styles.legendActive]} onPress={() => setFiltre('Bekleyen')}>
          <View style={styles.legendIconRow}>
            <View style={[styles.colorDot, {backgroundColor: '#eab308'}]} />
            <Text style={styles.legendText}>Bekleyen</Text>
          </View>
          <Text style={[styles.countText, {color: '#eab308'}]}>{counts['Bekleyen']}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.legendBox, filtre === 'Süresi Geçen' && styles.legendActive]} onPress={() => setFiltre('Süresi Geçen')}>
          <View style={styles.legendIconRow}>
            <View style={[styles.colorDot, {backgroundColor: '#dc2626'}]} />
            <Text style={styles.legendText}>Geçen</Text>
          </View>
          <Text style={[styles.countText, {color: '#dc2626'}]}>{counts['Süresi Geçen']}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.legendBox, filtre === 'Tamamlanan' && styles.legendActive]} onPress={() => setFiltre('Tamamlanan')}>
          <View style={styles.legendIconRow}>
            <View style={[styles.colorDot, {backgroundColor: '#1f2937'}]} />
            <Text style={styles.legendText}>Biten</Text>
          </View>
          <Text style={[styles.countText, {color: '#1f2937'}]}>{counts['Tamamlanan']}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.legendBox} onPress={() => setTarihFiltresiModal(true)}>
          <View style={styles.legendIconRow}>
            <MaterialCommunityIcons name={aktifTarihFiltresi ? "calendar-check" : "calendar-search"} size={22} color={aktifTarihFiltresi ? "#16a34a" : "#64748b"} />
          </View>
          <Text style={[styles.legendText, {fontSize: getFontSize(10)}]}>Tarih</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {yukleniyor ? (
          <ActivityIndicator size="large" color="#103d7d" style={{ marginTop: 50 }} />
        ) : filteredKayitlar.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-check-outline" size={64} color="#94a3b8" />
            <Text style={styles.emptyTitle}>Kayıt bulunamadı</Text>
            <Text style={styles.emptySubtitle}>Bu filtreye uygun herhangi bir ihtarname kaydı yok.</Text>
          </View>
        ) : (
          filteredKayitlar.map(record => {
            const info = getStatusInfo(record);
            const canCloseTask = isAdmin || record.yazan_kullanici === user?.username || record.detaylar?.atanan_kullanici === userFullName || record.detaylar?.tebligEden1 === userFullName || record.detaylar?.tebligEden2 === userFullName;

            return (
              <View key={record.id} style={[styles.card, { borderLeftColor: info.color }]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{record.adi_soyadi || 'Bilinmiyor'}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: info.bg }]}>
                    <Text style={[styles.statusText, { color: info.color }]}>{info.status}</Text>
                  </View>
                </View>
                
                <View style={styles.cardBody}>
                  <Text style={styles.detailText}><Text style={styles.bold}>Seri No:</Text> {record.seri_no}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>İhtar Tarihi:</Text> {record.tarih}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>Verilen Süre:</Text> {record.detaylar?.sureGun || 0} Gün</Text>
                  
                  {info.status !== 'Tamamlanan' && (
                    <Text style={styles.detailText}>
                      <Text style={styles.bold}>Son Teslim:</Text> {info.endDate} 
                      <Text style={{fontWeight: 'bold', color: info.diff < 0 ? '#dc2626' : '#eab308'}}> ({info.diff < 0 ? 'Süresi Doldu' : `Kalan Süre: ${info.diff} Gün`})</Text>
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
                    <MaterialCommunityIcons name="file-pdf-box" size={20} color="#103d7d" />
                    <Text style={styles.actionText}>İhtar Aç</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedTarihceRecord(record); setTarihceModalVisible(true); }}>
                    <MaterialCommunityIcons name="history" size={20} color="#103d7d" />
                    <Text style={styles.actionText}>Tarihçe</Text>
                  </TouchableOpacity>

                  {isAdmin && info.status !== 'Tamamlanan' && (
                    <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedAtamaRecord(record); setAtamaModalVisible(true); }}>
                      <MaterialCommunityIcons name="account-plus" size={20} color="#3b82f6" />
                      <Text style={[styles.actionText, {color: '#3b82f6'}]}>Görevlendir</Text>
                    </TouchableOpacity>
                  )}

                  {info.status !== 'Tamamlanan' ? (
                    canCloseTask && (
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#1f2937'}]} onPress={() => { setSelectedKapanisRecord(record); setKapanisAciklama(''); setKapanisGorsel(null); setKapanisModalVisible(true); }}>
                        <MaterialCommunityIcons name="check-all" size={20} color="#fff" />
                        <Text style={[styles.actionText, {color: '#fff'}]}>Tamamlandı Yap</Text>
                      </TouchableOpacity>
                    )
                  ) : (
                    isAdmin && (
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#e5e7eb'}]} onPress={() => markAsPending(record)}>
                        <MaterialCommunityIcons name="undo" size={20} color="#4b5563" />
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  legendContainer: { flexDirection: 'row', backgroundColor: '#fff', padding: 10, justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  legendBox: { flexDirection: 'column', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12 },
  legendIconRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  legendActive: { backgroundColor: '#f1f5f9' },
  colorDot: { width: 10, height: 10, borderRadius: 5, marginRight: 4 },
  legendText: { fontSize: getFontSize(12), fontWeight: '600', color: '#334155' },
  countText: { fontSize: getFontSize(18), fontWeight: 'bold' },
  scrollContainer: { padding: 15, paddingBottom: 40 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: getFontSize(18), fontWeight: '600', color: '#64748b', marginTop: 16, textAlign: 'center' },
  emptySubtitle: { fontSize: getFontSize(14), color: '#94a3b8', marginTop: 8, textAlign: 'center', lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 15, borderLeftWidth: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3, overflow: 'hidden' },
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
  actionText: { marginLeft: 6, fontSize: getFontSize(14), fontWeight: '600', color: '#103d7d' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  modalTitle: { fontSize: getFontSize(18), fontWeight: 'bold', color: '#0f172a', marginBottom: 5 },
  modalSubtitle: { fontSize: getFontSize(13), color: '#64748b', marginBottom: 15 },
  modalInput: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: getFontSize(14), textAlignVertical: 'top' },
  imagePickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8, marginTop: 15, borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed' },
  imagePickerText: { marginLeft: 8, fontSize: getFontSize(14), color: '#475569', fontWeight: '600' },
  previewImage: { width: '100%', height: 150, borderRadius: 8, marginTop: 15, resizeMode: 'cover' },
  modalActions: { flexDirection: 'row', marginTop: 20, gap: 10 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#f1f5f9', alignItems: 'center' },
  cancelBtnText: { color: '#475569', fontWeight: 'bold', fontSize: getFontSize(14) },
  saveBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#103d7d', alignItems: 'center', justifyContent: 'center' },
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