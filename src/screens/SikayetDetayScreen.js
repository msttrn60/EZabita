import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, ScrollView, Pressable, Alert, Image, ActivityIndicator, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import * as Location from 'expo-location';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { sendPushNotification } from '../utils/notifications';
import { useTheme } from '../context/ThemeContext';

// Responsive fontSize helper if not imported
const getFontSize = (size) => size;

export default function SikayetDetayScreen({ route, navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const { sikayet, currentUser } = route.params;
  const detaylar = sikayet.detaylar || {};
  
  const isAssignedUser = currentUser?.username === detaylar.assigned_to;
  const isAdmin = currentUser?.admin;

  const [status, setStatus] = useState(detaylar.status || 'Bakılmadı');

  useEffect(() => {
    if (isAssignedUser && status === 'Bakılmadı') {
      const markAsRead = async () => {
        try {
          const updatedDetaylar = { 
            ...detaylar, 
            status: 'Bakılıyor',
            gorulme_tarihi: new Date().toISOString()
          };
          await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', sikayet.id);
          setStatus('Bakılıyor');
        } catch (e) {
          console.error("Otomatik bakılıyor güncellemesi hatası:", e);
        }
      };
      markAsRead();
    }
  }, []);
  const [kullaniciNotu, setKullaniciNotu] = useState(detaylar.kullanici_notu || '');
  const [tamamlandiResmi, setTamamlandiResmi] = useState(detaylar.tamamlandi_resmi || null);
  const [tamamlandiResimleri, setTamamlandiResimleri] = useState(detaylar.tamamlandi_resimleri || []);
  const [loading, setLoading] = useState(false);
  const [iadeNedeni, setIadeNedeni] = useState('');
  const [showIadeInput, setShowIadeInput] = useState(false);
  
  const [currentSikayetImageIndex, setCurrentSikayetImageIndex] = useState(0);
  const [currentTamamlandiImageIndex, setCurrentTamamlandiImageIndex] = useState(0);

  const sikayetImages = detaylar.images || (detaylar.image || detaylar.resim ? [detaylar.image || detaylar.resim] : []);
  const displayTamamlandiImages = tamamlandiResimleri.length > 0 ? tamamlandiResimleri : (tamamlandiResmi ? [tamamlandiResmi] : []);


  const isAssigner = currentUser?.username === sikayet.yazan_kullanici || currentUser?.admin || currentUser?.permissions?.canCreateSikayet || (isAdmin && sikayet.yazan_kullanici === 'System');

  const handleIadeTalebi = async () => {
    if (loading) return;
    if (!iadeNedeni.trim()) {
      Alert.alert('Hata', 'Lütfen iade nedeni girin.');
      return;
    }
    setLoading(true);
    try {
      const updatedDetaylar = {
        ...detaylar,
        iade_istendi: true,
        iade_nedeni: iadeNedeni.trim(),
        iade_reddedildi: false,
      };
      const { error } = await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', sikayet.id);
      if (error) throw error;
      
      // Bildirim Gönder (Atayan kişiye)
      if (detaylar.atayan_kullanici_username) {
        try {
          await supabase.from('tutanaklar').insert([{
            turu: 'Bildirim',
            ekleyen_kullanici: currentUser?.username || 'Sistem',
            yazan_kullanici: currentUser?.username || 'Sistem',
            detaylar: {
              baslik: 'Şikayet İade Talebi',
              mesaj: `${currentUser?.username || 'Personel'} şikayeti iade etmek istiyor. Neden: ${iadeNedeni.trim()}`,
              saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
              gonderen: currentUser?.username || 'Sistem',
              okuyanlar: [],
              alici_kullanici: detaylar.atayan_kullanici_username
            }
          }]);
        } catch(e) {}
      }

      Alert.alert('Başarılı', 'İade talebiniz iletildi.', [{ text: 'Tamam', onPress: () => navigation.goBack() }]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleIadeCevap = async (kabulEt) => {
    if (loading) return;
    setLoading(true);
    try {
      const updatedDetaylar = { ...detaylar, iade_istendi: false };
      if (kabulEt) {
        updatedDetaylar.bekleyen_atama = true;
        updatedDetaylar.assigned_to = null;
      } else {
        updatedDetaylar.iade_reddedildi = true;
      }
      const { error } = await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', sikayet.id);
      if (error) throw error;
      Alert.alert('Başarılı', kabulEt ? 'İade kabul edildi, yeniden atama bekleniyor.' : 'İade reddedildi.', [{ text: 'Tamam', onPress: () => navigation.goBack() }]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const [users, setUsers] = useState([]);
  const [selectedNewUser, setSelectedNewUser] = useState('');

  useEffect(() => {
    if (isAssigner && status !== 'Tamamlandı') {
      const fetchUsers = async () => {
        const { data } = await supabase.from('users').select('username, first_name, last_name');
        if (data) setUsers(data);
      };
      fetchUsers();
    }
  }, [isAssigner, status]);

  const handleReassign = async () => {
    if (loading) return;
    if (!selectedNewUser) return Alert.alert('Hata', 'Kullanıcı seçin.');
    setLoading(true);
    try {
      const updatedDetaylar = { 
        ...detaylar, 
        assigned_to: selectedNewUser, 
        bekleyen_atama: false, 
        iade_istendi: false,
        iade_nedeni: null,
        iade_reddedildi: false,
        status: 'Bakılmadı',
        atayan_kullanici: currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser?.username,
        atama_tarihi: new Date().toISOString(),
        gorulme_tarihi: null
      };
      const { error } = await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', sikayet.id);
      if (error) throw error;

      // Push Bildirimi ve Veritabanı Bildirimi Gönder
      try {
        const { data: userData } = await supabase.from('users').select('push_token').eq('username', selectedNewUser).single();
        if (userData && userData.push_token) {
          await sendPushNotification(
            userData.push_token,
            'Yeni Şikayet Atandı',
            `Size yeni bir şikayet atandı. Konu: ${detaylar.konu || 'Belirtilmemiş'}`
          );
        }
        
        await supabase.from('tutanaklar').insert([{
          turu: 'Bildirim',
          seri_no: `BL-${Date.now()}`,
          yazan_kullanici: currentUser?.username || 'Sistem',
          detaylar: {
            baslik: 'Yeni Şikayet Atandı',
            mesaj: `Size yeni bir şikayet atandı. Konu: ${detaylar.konu || 'Belirtilmemiş'}`,
            saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            gonderen: currentUser?.username || 'Sistem',
            okuyanlar: [],
            alici_kullanici: selectedNewUser
          }
        }]);
      } catch (pushErr) {
        console.error('Bildirim hatasi:', pushErr);
      }

      Alert.alert('Başarılı', 'Şikayet yeniden atandı.', [{ text: 'Tamam', onPress: () => navigation.goBack() }]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.5,
      base64: true
    });
    if (!result.canceled) {
      const selectedImages = result.assets.map(asset => `data:image/jpeg;base64,${asset.base64}`);
      setTamamlandiResimleri(prev => [...prev, ...selectedImages]);
      if (!tamamlandiResmi && selectedImages.length > 0) {
        setTamamlandiResmi(selectedImages[0]); // backward compat
      }
      setCurrentTamamlandiImageIndex(0);
    }
  };

  const removeTamamlandiImage = (index) => {
    setTamamlandiResimleri(prev => {
      const newImages = [...prev];
      newImages.splice(index, 1);
      if (currentTamamlandiImageIndex >= newImages.length) {
        setCurrentTamamlandiImageIndex(Math.max(0, newImages.length - 1));
      }
      if (newImages.length > 0) {
        setTamamlandiResmi(newImages[0]);
      } else {
        setTamamlandiResmi(null);
      }
      return newImages;
    });
  };

  const handleUpdate = async () => {
    if (loading) return;
    setLoading(true);
    try {
      let locationData = detaylar.location || null;
      let finalStatus = 'Tamamlandı';

      if (finalStatus === 'Tamamlandı') {
        if (!kullaniciNotu.trim() || displayTamamlandiImages.length === 0) {
          Alert.alert('Zorunlu Alan', 'Şikayeti kapatmak için lütfen açıklama (Personel Notu) girin ve işlem sonucu resmi ekleyin.');
          setLoading(false);
          return;
        }

        let { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        if (locationStatus === 'granted') {
          try {
            let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            locationData = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude
            };
          } catch (locErr) {
            console.log("Konum alınamadı: ", locErr);
          }
        } else {
          Alert.alert('Konum İzni Gerekli', 'Şikayeti kapatmak ve haritada işaretlemek için konum izni vermeniz gerekmektedir.');
          setLoading(false);
          return;
        }
      }

      const updatedDetaylar = {
        ...detaylar,
        status: finalStatus,
        kullanici_notu: kullaniciNotu.trim(),
        tamamlandi_resmi: tamamlandiResmi,
        tamamlandi_resimleri: tamamlandiResimleri,
        location: locationData
      };
      
      if (finalStatus === 'Tamamlandı') {
        updatedDetaylar.tamamlanmaTarihi = new Date().toISOString();
        updatedDetaylar.kapatan_kullanici = currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser?.username;
      }

      const { error } = await supabase
        .from('tutanaklar')
        .update({ detaylar: updatedDetaylar })
        .eq('id', sikayet.id);

      if (error) throw error;
      setStatus(finalStatus);
      Alert.alert('Başarılı', 'Şikayet durumu güncellendi.', [
        { text: 'Tamam', onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      Alert.alert('Hata', 'Güncellenirken hata oluştu.');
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>

        {detaylar.iade_istendi && (
          <View style={{ backgroundColor: '#fffbeb', borderColor: '#f59e0b', borderWidth: 2, padding: 16, borderRadius: 12, marginBottom: 16 }}>
            <Text style={{ fontWeight: 'bold', color: '#b45309', fontSize: 16, marginBottom: 8 }}>
              <MaterialCommunityIcons name="alert-circle-outline" size={18} /> İade Talebi Var
            </Text>
            <Text style={{ color: '#92400e', marginBottom: 12 }}>
              {detaylar.assigned_to} bu şikayeti iade etmek istiyor. 
              {"\n"}Neden: {detaylar.iade_nedeni}
            </Text>
            
            {(isAssigner || isAdmin) && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable style={[styles.saveBtn, { flex: 1, backgroundColor: '#ef4444', marginTop: 0 }]} onPress={() => handleIadeCevap(false)}>
                  <Text style={styles.saveBtnText}>Reddet</Text>
                </Pressable>
                <Pressable style={[styles.saveBtn, { flex: 1, backgroundColor: '#10b981', marginTop: 0 }]} onPress={() => handleIadeCevap(true)}>
                  <Text style={styles.saveBtnText}>Kabul Et (Boşa Çıkar)</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text, borderBottomColor: theme.border }]}>Genel Bilgiler</Text>
          
          <Text style={styles.label}>Tarih & Saat:</Text>
          <Text style={[styles.value, { color: theme.text }]}>{new Date(sikayet.eklenme_tarihi).toLocaleString('tr-TR')}</Text>

          <Text style={styles.label}>Konu:</Text>
          <Text style={[styles.value, { color: theme.text }]}>{detaylar.konu || 'Belirtilmemiş'}</Text>
          
          <Text style={styles.label}>Açıklama:</Text>
          <Text style={[styles.valueBox, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc', color: theme.text, borderColor: theme.border }]}>{detaylar.aciklama}</Text>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <Text style={styles.label}>Şikayetçi:</Text>
          <Text style={[styles.value, { color: theme.text }]}>{detaylar.sikayetci_ad} {detaylar.sikayetci_soyad}</Text>

          <Text style={styles.label}>İletişim / TC:</Text>
          <Text style={[styles.value, { color: theme.text }]}>{detaylar.sikayetci_tel} / {detaylar.sikayetci_tc}</Text>
          
          <Text style={styles.label}>Açık Adres:</Text>
          <Text style={[styles.valueBox, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc', color: theme.text, borderColor: theme.border }]}>{detaylar.adres}</Text>
          
          { sikayetImages.length > 0 && (
            <>
              <Text style={styles.label}>Şikayet Görseli:</Text>
              <View style={styles.imageSliderContainer}>
                {sikayetImages.length > 1 && (
                  <Pressable 
                    style={[styles.sliderBtn, styles.sliderBtnLeft]} 
                    onPress={() => setCurrentSikayetImageIndex(prev => prev > 0 ? prev - 1 : prev)}
                  >
                    <MaterialCommunityIcons name="chevron-left" size={30} color="#fff" />
                  </Pressable>
                )}
                
                <Pressable onPress={() => navigation.navigate('ResimGoruntuleme', { images: sikayetImages, initialIndex: currentSikayetImageIndex, baslik: 'Şikayet Görseli' })}>
                  <Image source={{ uri: sikayetImages[currentSikayetImageIndex] }} style={styles.attachedImage} />
                </Pressable>
                
                {sikayetImages.length > 1 && (
                  <Pressable 
                    style={[styles.sliderBtn, styles.sliderBtnRight]} 
                    onPress={() => setCurrentSikayetImageIndex(prev => prev < sikayetImages.length - 1 ? prev + 1 : prev)}
                  >
                    <MaterialCommunityIcons name="chevron-right" size={30} color="#fff" />
                  </Pressable>
                )}
                
                {sikayetImages.length > 1 && (
                  <View style={styles.imageCounter}>
                    <Text style={styles.imageCounterText}>{currentSikayetImageIndex + 1} / {sikayetImages.length}</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text, borderBottomColor: theme.border }]}>Görev & İşlem Durumu</Text>
          
          <Text style={styles.label}>Atayan Kişi:</Text>
          <Text style={[styles.value, { color: theme.text, fontWeight: 'bold' }]}>{detaylar.atayan_kullanici || sikayet.yazan_kullanici || 'Sistem'}</Text>

          <Text style={styles.label}>Mevcut Atanan Personel:</Text>
          <Text style={[styles.value, { color: theme.text, fontWeight: 'bold' }]}>{detaylar.assigned_to || 'Yok'}</Text>

          <Text style={[styles.label, { marginTop: 12 }]}>İşlem Durumu:</Text>
          
          <Text style={[styles.value, { color: status === 'Tamamlandı' ? '#16a34a' : status === 'Bakılıyor' ? '#eab308' : '#ef4444', fontWeight: 'bold', fontSize: 16 }]}>
            {status}
          </Text>

          {/* İade Reddedildiyse Uyarı */}
          {isAssignedUser && detaylar.iade_reddedildi && (
            <Text style={{ color: '#ef4444', fontWeight: 'bold', marginTop: 10, marginBottom: 10 }}>
              İade talebiniz reddedildi. Şikayete bakmak zorundasınız.
            </Text>
          )}

          {/* Assigner için Yeniden Atama */}
          {isAssigner && status !== 'Tamamlandı' && (
            <View style={{ backgroundColor: detaylar.bekleyen_atama ? '#fef2f2' : (isDarkMode ? '#0f172a' : '#f8fafc'), padding: 12, borderRadius: 8, marginTop: 12, borderWidth: 1, borderColor: detaylar.bekleyen_atama ? '#fca5a5' : theme.border }}>
              <Text style={{ color: detaylar.bekleyen_atama ? '#b91c1c' : theme.textSecondary, fontWeight: 'bold', marginBottom: 6 }}>
                {detaylar.bekleyen_atama ? 'Yeniden Atama Bekliyor' : 'Başkasına Ata / Görevlendir'}
              </Text>
              <View style={{ marginBottom: 10 }}>
                <ChoiceDropdown
                  label=""
                  value={
                    selectedNewUser 
                      ? (() => {
                          const u = users.find(x => x.username === selectedNewUser);
                          return u ? `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''} (${u.username})`.trim() : '';
                        })()
                      : ''
                  }
                  placeholder="Yeni Personel Seçin..."
                  options={users.map(u => `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''} (${u.username})`.trim())}
                  onChange={(itemValue) => {
                    const match = itemValue.match(/\(([^)]+)\)$/);
                    if (match) setSelectedNewUser(match[1]);
                  }}
                />
              </View>
              <Pressable style={styles.saveBtn} onPress={handleReassign} disabled={loading}>
                <Text style={styles.saveBtnText}>Ata</Text>
              </Pressable>
            </View>
          )}

          {/* Assignee için İade Etme Formu */}
          {isAssignedUser && status !== 'Tamamlandı' && !detaylar.iade_istendi && !detaylar.iade_reddedildi && !showIadeInput && (
            <Pressable style={[styles.saveBtn, { backgroundColor: '#f59e0b', marginTop: 16 }]} onPress={() => setShowIadeInput(true)}>
              <Text style={styles.saveBtnText}>Şikayeti İade Et</Text>
            </Pressable>
          )}

          {isAssignedUser && showIadeInput && (
            <View style={{ marginTop: 16, backgroundColor: isDarkMode ? '#451a03' : '#fffbeb', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#fde68a' }}>
              <Text style={styles.label}>İade Nedeni:</Text>
              <TextInput
                style={[styles.input, { height: 60, textAlignVertical: 'top', backgroundColor: isDarkMode ? '#1e293b' : '#fff', color: theme.text, borderColor: theme.border }]}
                value={iadeNedeni}
                onChangeText={setIadeNedeni}
                placeholder="Neden bakamadığınızı yazın..."
                placeholderTextColor={theme.textSecondary}
                multiline
              />
              <View style={{ flexDirection: 'row', marginTop: 10 }}>
                <Pressable style={[styles.statusBtn, { backgroundColor: '#ef4444' }]} onPress={() => setShowIadeInput(false)}>
                  <Text style={[styles.statusBtnText, { color: '#fff' }]}>Vazgeç</Text>
                </Pressable>
                <Pressable style={[styles.statusBtn, { backgroundColor: '#f59e0b' }]} onPress={handleIadeTalebi}>
                  <Text style={[styles.statusBtnText, { color: '#fff' }]}>Gönder</Text>
                </Pressable>
              </View>
            </View>
          )}
          
          <Text style={[styles.label, { marginTop: 16 }]}>Personel Notu:</Text>
          {isAssignedUser ? (
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: isDarkMode ? '#1e293b' : '#fff', color: theme.text, borderColor: theme.border }]}
              value={kullaniciNotu}
              onChangeText={setKullaniciNotu}
              placeholder="Yapılan işlemi buraya yazın..."
              placeholderTextColor={theme.textSecondary}
              multiline
            />
          ) : (
            <Text style={[styles.valueBox, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc', color: theme.text, borderColor: theme.border }]}>{kullaniciNotu || 'Henüz not eklenmedi.'}</Text>
          )}

          <Text style={[styles.label, { marginTop: 16 }]}>Tamamlanma Görseli:</Text>
          {isAssignedUser && status !== 'Tamamlandı' ? (
            <>
              <Pressable style={styles.imagePicker} onPress={pickImage}>
                <View style={styles.imagePlaceholder}>
                  <MaterialCommunityIcons name="camera-plus" size={32} color="#94a3b8" />
                  <Text style={styles.imagePlaceholderText}>İşlem Sonucu Resim(ler) Seç</Text>
                </View>
              </Pressable>

              {displayTamamlandiImages.length > 0 && (
                <View style={styles.imageSliderContainer}>
                  {displayTamamlandiImages.length > 1 && (
                    <Pressable 
                      style={[styles.sliderBtn, styles.sliderBtnLeft]} 
                      onPress={() => setCurrentTamamlandiImageIndex(prev => prev > 0 ? prev - 1 : prev)}
                    >
                      <MaterialCommunityIcons name="chevron-left" size={30} color="#fff" />
                    </Pressable>
                  )}
                  
                  <Pressable onPress={() => navigation.navigate('ResimGoruntuleme', { images: displayTamamlandiImages, initialIndex: currentTamamlandiImageIndex, baslik: 'İşlem Sonucu Görseli' })}>
                    <Image source={{ uri: displayTamamlandiImages[currentTamamlandiImageIndex] }} style={styles.attachedImage} />
                  </Pressable>
                  
                  <Pressable style={styles.deleteImageBtn} onPress={() => removeTamamlandiImage(currentTamamlandiImageIndex)}>
                    <MaterialCommunityIcons name="delete" size={24} color="#ef4444" />
                  </Pressable>

                  {displayTamamlandiImages.length > 1 && (
                    <Pressable 
                      style={[styles.sliderBtn, styles.sliderBtnRight]} 
                      onPress={() => setCurrentTamamlandiImageIndex(prev => prev < displayTamamlandiImages.length - 1 ? prev + 1 : prev)}
                    >
                      <MaterialCommunityIcons name="chevron-right" size={30} color="#fff" />
                    </Pressable>
                  )}
                  
                  {displayTamamlandiImages.length > 1 && (
                    <View style={styles.imageCounter}>
                      <Text style={styles.imageCounterText}>{currentTamamlandiImageIndex + 1} / {displayTamamlandiImages.length}</Text>
                    </View>
                  )}
                </View>
              )}
            </>
          ) : (
            displayTamamlandiImages.length > 0 ? (
              <View style={styles.imageSliderContainer}>
                {displayTamamlandiImages.length > 1 && (
                  <Pressable 
                    style={[styles.sliderBtn, styles.sliderBtnLeft]} 
                    onPress={() => setCurrentTamamlandiImageIndex(prev => prev > 0 ? prev - 1 : prev)}
                  >
                    <MaterialCommunityIcons name="chevron-left" size={30} color="#fff" />
                  </Pressable>
                )}
                
                <Pressable onPress={() => navigation.navigate('ResimGoruntuleme', { images: displayTamamlandiImages, initialIndex: currentTamamlandiImageIndex, baslik: 'İşlem Sonucu Görseli' })}>
                  <Image source={{ uri: displayTamamlandiImages[currentTamamlandiImageIndex] }} style={styles.attachedImage} />
                </Pressable>

                {displayTamamlandiImages.length > 1 && (
                  <Pressable 
                    style={[styles.sliderBtn, styles.sliderBtnRight]} 
                    onPress={() => setCurrentTamamlandiImageIndex(prev => prev < displayTamamlandiImages.length - 1 ? prev + 1 : prev)}
                  >
                    <MaterialCommunityIcons name="chevron-right" size={30} color="#fff" />
                  </Pressable>
                )}
                
                {displayTamamlandiImages.length > 1 && (
                  <View style={styles.imageCounter}>
                    <Text style={styles.imageCounterText}>{currentTamamlandiImageIndex + 1} / {displayTamamlandiImages.length}</Text>
                  </View>
                )}
              </View>
            ) : (
              <Text style={styles.valueBox}>Görsel eklenmedi.</Text>
            )
          )}

          {isAssignedUser && (
            <Pressable style={[styles.saveBtn, loading && {opacity: 0.7}]} onPress={handleUpdate} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Güncelle (Tamamla)</Text>}
            </Pressable>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingTop: 20 },
  backButton: { marginRight: 16 },
  title: { fontSize: 20, fontWeight: 'bold' },
  scroll: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 8, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 4, marginTop: 8 },
  value: { fontWeight: 'normal', color: '#0f172a' },
  valueBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, color: '#334155', borderWidth: 1, borderColor: '#e2e8f0', minHeight: 40 },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 12 },
  attachedImage: { width: '100%', height: 200, borderRadius: 8, resizeMode: 'cover', marginTop: 8 },
  statusButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  statusBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 20, backgroundColor: '#f1f5f9', marginHorizontal: 4, borderWidth: 1, borderColor: '#cbd5e1' },
  statusBtnText: { fontWeight: 'bold', color: '#475569', fontSize: 12 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, fontSize: 15 },
  textArea: { height: 80, textAlignVertical: 'top' },
  imagePicker: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: 8, height: 80, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', marginTop: 8, marginBottom: 8 },
  imagePlaceholder: { alignItems: 'center' },
  imagePlaceholderText: { color: '#94a3b8', marginTop: 4 },
  imageSliderContainer: { width: '100%', height: 200, borderRadius: 8, overflow: 'hidden', position: 'relative', marginTop: 8 },
  imagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  sliderBtn: { position: 'absolute', top: '50%', marginTop: -20, width: 40, height: 40, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  sliderBtnLeft: { left: 10 },
  sliderBtnRight: { right: 10 },
  deleteImageBtn: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 18, justifyContent: 'center', alignItems: 'center', zIndex: 2, elevation: 2 },
  imageCounter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  imageCounterText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  saveBtn: { backgroundColor: '#103d7d', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
