import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, ScrollView, Pressable, Alert, Image, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';

export default function SikayetOlusturScreen({ navigation, route }) {
  const user = route.params?.user;
  const [konu, setKonu] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [images, setImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.from('users').select('username, first_name, last_name, rank');
      if (error) throw error;
      setUsers(data || []);
    } catch (e) {
      Alert.alert('Hata', 'Kullanıcılar yüklenemedi.');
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
      setImages(prev => [...prev, ...selectedImages]);
      setCurrentImageIndex(0); // Reset to first new image or keep at 0
    }
  };

  const removeImage = (index) => {
    setImages(prev => {
      const newImages = [...prev];
      newImages.splice(index, 1);
      if (currentImageIndex >= newImages.length) {
        setCurrentImageIndex(Math.max(0, newImages.length - 1));
      }
      return newImages;
    });
  };

  const nextImage = () => {
    if (currentImageIndex < images.length - 1) {
      setCurrentImageIndex(currentImageIndex + 1);
    }
  };

  const prevImage = () => {
    if (currentImageIndex > 0) {
      setCurrentImageIndex(currentImageIndex - 1);
    }
  };

  const handleSave = async () => {
    if (!selectedUser) {
      Alert.alert('Eksik', 'Lütfen görev atanacak personeli seçin.');
      return;
    }
    if (!konu.trim() || !aciklama.trim()) {
      Alert.alert('Eksik', 'Konu ve açıklama alanları zorunludur.');
      return;
    }

    setLoading(true);
    try {
      const detaylar = {
        konu: konu.trim(),
        aciklama: aciklama.trim(),
        assigned_to: selectedUser,
        status: 'Bakılmadı',
        image: images.length > 0 ? images[0] : null,
        images: images,
        kullanici_notu: '',
        tamamlandi_resmi: null,
        tamamlandi_resimleri: []
      };

      const { error } = await supabase.from('tutanaklar').insert([{
        seri_no: `SK-${Date.now()}`,
        turu: 'Şikayet',
        adi_soyadi: selectedUser,
        tarih: new Date().toLocaleDateString('tr-TR'),
        pdf_uri: '',
        detaylar: detaylar,
        yazan_kullanici: user?.username || 'Admin',
      }]);

      if (error) throw error;

      if (selectedUser) {
        try {
          await supabase.from('tutanaklar').insert([{
            turu: 'Bildirim',
            seri_no: `BL-${Date.now()}`,
            yazan_kullanici: user?.username || 'Sistem',
            detaylar: {
              baslik: 'Yeni Şikayet Atandı',
              mesaj: `Size yeni bir şikayet atandı. Konu: ${konu.trim() || 'Belirtilmemiş'}`,
              saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
              gonderen: user?.username || 'Sistem',
              okuyanlar: [],
              alici_kullanici: selectedUser
            }
          }]);
        } catch (e) { console.log('Bildirim eklenemedi:', e); }
      }

      Alert.alert('Başarılı', 'Şikayet başarıyla yönlendirildi.', [
        { text: 'Tamam', onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      Alert.alert('Hata', 'Şikayet oluşturulurken hata oluştu.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.label}>Görevlendirilecek Personel</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.userScroll}>
          {users.map(u => (
            <Pressable
              key={u.username}
              style={[styles.userChip, selectedUser === u.username && styles.userChipSelected]}
              onPress={() => setSelectedUser(u.username)}
            >
              <Text style={[styles.userChipText, selectedUser === u.username && styles.userChipTextSelected]}>
                {u.first_name} {u.last_name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Şikayet Konusu</Text>
        <TextInput style={styles.input} value={konu} onChangeText={setKonu} placeholder="Örn: Seyyar Satıcı" />

        <Text style={styles.label}>Açıklama / Detay</Text>
        <TextInput 
          style={[styles.input, styles.textArea]} 
          value={aciklama} 
          onChangeText={setAciklama} 
          placeholder="Şikayetin detaylarını buraya yazın..." 
          multiline 
        />

        <Text style={styles.label}>Görsel Ekle (Opsiyonel)</Text>
        <Pressable style={styles.imagePicker} onPress={pickImage}>
          <View style={styles.imagePlaceholder}>
            <MaterialCommunityIcons name="camera-plus" size={32} color="#94a3b8" />
            <Text style={styles.imagePlaceholderText}>Resim(ler) Seç</Text>
          </View>
        </Pressable>
        
        {images.length > 0 && (
          <View style={styles.imageSliderContainer}>
            {images.length > 1 && (
              <Pressable style={[styles.sliderBtn, styles.sliderBtnLeft]} onPress={prevImage}>
                <MaterialCommunityIcons name="chevron-left" size={30} color="#fff" />
              </Pressable>
            )}
            
            <Pressable onPress={() => navigation.navigate('ResimGoruntuleme', { images: images, initialIndex: currentImageIndex, baslik: 'Şikayet Görseli' })}>
              <Image source={{ uri: images[currentImageIndex] }} style={styles.imagePreview} />
            </Pressable>
            
            <Pressable style={styles.deleteImageBtn} onPress={() => removeImage(currentImageIndex)}>
              <MaterialCommunityIcons name="delete" size={24} color="#ef4444" />
            </Pressable>

            {images.length > 1 && (
              <Pressable style={[styles.sliderBtn, styles.sliderBtnRight]} onPress={nextImage}>
                <MaterialCommunityIcons name="chevron-right" size={30} color="#fff" />
              </Pressable>
            )}
            
            {images.length > 1 && (
              <View style={styles.imageCounter}>
                <Text style={styles.imageCounterText}>{currentImageIndex + 1} / {images.length}</Text>
              </View>
            )}
          </View>
        )}

        <Pressable style={[styles.saveBtn, loading && {opacity: 0.7}]} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Şikayeti Yönlendir</Text>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 16 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#334155', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, fontSize: 15 },
  textArea: { height: 100, textAlignVertical: 'top' },
  userScroll: { flexDirection: 'row', marginBottom: 10 },
  userChip: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#e2e8f0', borderRadius: 20, marginRight: 8 },
  userChipSelected: { backgroundColor: '#103d7d' },
  userChipText: { color: '#334155', fontWeight: 'bold' },
  userChipTextSelected: { color: '#fff' },
  imagePicker: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: 8, height: 80, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  imagePlaceholder: { alignItems: 'center' },
  imagePlaceholderText: { color: '#94a3b8', marginTop: 4 },
  imageSliderContainer: { width: '100%', height: 200, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  imagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  sliderBtn: { position: 'absolute', top: '50%', marginTop: -20, width: 40, height: 40, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  sliderBtnLeft: { left: 10 },
  sliderBtnRight: { right: 10 },
  deleteImageBtn: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 18, justifyContent: 'center', alignItems: 'center', zIndex: 2, elevation: 2 },
  imageCounter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  imageCounterText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  saveBtn: { backgroundColor: '#16a34a', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
