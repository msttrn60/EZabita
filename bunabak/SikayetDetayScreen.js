import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, ScrollView, Pressable, Alert, Image, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import * as Location from 'expo-location';
import ChoiceDropdown from '../components/ChoiceDropdown';

export default function SikayetDetayScreen({ route, navigation }) {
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
  const [loading, setLoading] = useState(false);
  const [iadeNedeni, setIadeNedeni] = useState('');
  const [showIadeInput, setShowIadeInput] = useState(false);

  const isAssigner = currentUser?.username === sikayet.yazan_kullanici || currentUser?.admin || currentUser?.permissions?.canCreateSikayet || (isAdmin && sikayet.yazan_kullanici === 'System');

  const handleIadeTalebi = async () => {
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
      Alert.alert('Başarılı', 'İade talebiniz gönderildi.', [{ text: 'Tamam', onPress: () => navigation.goBack() }]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleIadeCevap = async (kabulEt) => {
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
    if (isAssigner && detaylar.bekleyen_atama) {
      const fetchUsers = async () => {
        const { data } = await supabase.from('users').select('username, firstName, lastName');
        if (data) setUsers(data);
      };
      fetchUsers();
    }
  }, [detaylar.bekleyen_atama]);

  const handleReassign = async () => {
    if (!selectedNewUser) return Alert.alert('Hata', 'Kullanıcı seçin.');
    setLoading(true);
    try {
      const updatedDetaylar = { 
        ...detaylar, 
        assigned_to: selectedNewUser, 
        bekleyen_atama: false, 
        status: 'Bakılmadı',
        atayan_kullanici: currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser?.username,
        atama_tarihi: new Date().toISOString(),
        gorulme_tarihi: null
      };
      const { error } = await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', sikayet.id);
      if (error) throw error;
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
      allowsEditing: true,
      quality: 0.5,
      base64: true
    });
    if (!result.canceled) {
      setTamamlandiResmi(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleUpdate = async () => {
    setLoading(true);
    try {
      let locationData = detaylar.location || null;
      let finalStatus = status;

      // Eğer kullanıcı not girdiyse veya resim eklediyse durum otomatik "Tamamlandı" olsun
      if (kullaniciNotu.trim().length > 0 || tamamlandiResmi) {
        finalStatus = 'Tamamlandı';
      }

      if (finalStatus === 'Tamamlandı' && !locationData) {
        let { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        if (locationStatus === 'granted') {
          try {
            let loc = await Location.getCurrentPositionAsync({});
            locationData = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude
            };
          } catch (locErr) {
            console.log("Konum alınamadı: ", locErr);
          }
        }
      }

      const updatedDetaylar = {
        ...detaylar,
        status: finalStatus,
        kullanici_notu: kullaniciNotu.trim(),
        tamamlandi_resmi: tamamlandiResmi,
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
        
        {/* Şikayet Bilgileri */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Şikayet Detayı</Text>
          <Text style={styles.label}>Oluşturan: <Text style={styles.value}>{sikayet.yazan_kullanici}</Text></Text>
          <Text style={styles.label}>Atanan Personel: <Text style={styles.value}>{detaylar.assigned_to}</Text></Text>
          <Text style={styles.label}>Tarih: <Text style={styles.value}>{new Date(sikayet.eklenme_tarihi).toLocaleString('tr-TR')}</Text></Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.label}>Konu:</Text>
          <Text style={styles.valueBox}>{detaylar.konu}</Text>

          <Text style={styles.label}>Açıklama:</Text>
          <Text style={styles.valueBox}>{detaylar.aciklama}</Text>

          {detaylar.image && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.label}>Eklenen Görsel:</Text>
              <Image source={{ uri: detaylar.image }} style={styles.attachedImage} />
            </View>
          )}
        </View>

        {/* Aksiyon Alanı */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>İşlem ve Durum</Text>
          
          <Text style={styles.label}>Mevcut Durum: <Text style={{ color: getStatusColor(status), fontWeight: 'bold' }}>{status}</Text></Text>

          {/* İade Reddedildiyse Uyarı */}
          {isAssignedUser && detaylar.iade_reddedildi && (
            <Text style={{ color: '#ef4444', fontWeight: 'bold', marginTop: 10, marginBottom: 10 }}>
              İade talebiniz reddedildi. Şikayete bakmak zorundasınız.
            </Text>
          )}

          {/* Assigner için İade Talebi Karşılanması */}
          {isAssigner && detaylar.iade_istendi && (
            <View style={{ backgroundColor: '#fff7ed', padding: 12, borderRadius: 8, marginTop: 12, borderWidth: 1, borderColor: '#fed7aa' }}>
              <Text style={{ color: '#c2410c', fontWeight: 'bold', marginBottom: 6 }}>Personel İade Talep Etti!</Text>
              <Text style={{ color: '#9a3412', marginBottom: 12 }}>Nedeni: {detaylar.iade_nedeni}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Pressable style={[styles.statusBtn, { backgroundColor: '#16a34a', borderColor: '#16a34a' }]} onPress={() => handleIadeCevap(true)}>
                  <Text style={[styles.statusBtnText, { color: '#fff' }]}>Kabul Et (Geri Al)</Text>
                </Pressable>
                <Pressable style={[styles.statusBtn, { backgroundColor: '#ef4444', borderColor: '#ef4444' }]} onPress={() => handleIadeCevap(false)}>
                  <Text style={[styles.statusBtnText, { color: '#fff' }]}>Reddet</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Assigner için Yeniden Atama (Eğer Geri Alındıysa) */}
          {isAssigner && detaylar.bekleyen_atama && (
            <View style={{ backgroundColor: '#fef2f2', padding: 12, borderRadius: 8, marginTop: 12, borderWidth: 1, borderColor: '#fca5a5' }}>
              <Text style={{ color: '#b91c1c', fontWeight: 'bold', marginBottom: 6 }}>Yeniden Atama Bekliyor</Text>
              <View style={{ marginBottom: 10 }}>
                <ChoiceDropdown
                  label=""
                  value={
                    selectedNewUser 
                      ? (() => {
                          const u = users.find(x => x.username === selectedNewUser);
                          return u ? `${u.firstName} ${u.lastName} (${u.username})` : '';
                        })()
                      : ''
                  }
                  placeholder="Yeni Personel Seçin..."
                  options={users.map(u => `${u.firstName} ${u.lastName} (${u.username})`)}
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
            <View style={{ marginTop: 16, backgroundColor: '#fffbeb', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#fde68a' }}>
              <Text style={styles.label}>İade Nedeni:</Text>
              <TextInput
                style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
                value={iadeNedeni}
                onChangeText={setIadeNedeni}
                placeholder="Neden bakamadığınızı yazın..."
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
              style={[styles.input, styles.textArea]}
              value={kullaniciNotu}
              onChangeText={setKullaniciNotu}
              placeholder="Yapılan işlemi buraya yazın..."
              multiline
            />
          ) : (
            <Text style={styles.valueBox}>{kullaniciNotu || 'Henüz not eklenmedi.'}</Text>
          )}

          <Text style={[styles.label, { marginTop: 16 }]}>Tamamlanma Görseli:</Text>
          {isAssignedUser ? (
            <Pressable style={styles.imagePicker} onPress={pickImage}>
              {tamamlandiResmi ? (
                <Image source={{ uri: tamamlandiResmi }} style={styles.imagePreview} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <MaterialCommunityIcons name="camera-plus" size={40} color="#94a3b8" />
                  <Text style={styles.imagePlaceholderText}>İşlem Sonucu Resim Ekle</Text>
                </View>
              )}
            </Pressable>
          ) : (
            tamamlandiResmi ? (
              <Image source={{ uri: tamamlandiResmi }} style={styles.attachedImage} />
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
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
  imagePicker: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: 8, height: 150, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', marginTop: 8 },
  imagePlaceholder: { alignItems: 'center' },
  imagePlaceholderText: { color: '#94a3b8', marginTop: 8 },
  imagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  saveBtn: { backgroundColor: '#103d7d', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
