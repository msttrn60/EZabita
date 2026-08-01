import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, ScrollView, Pressable, Alert, Image, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { supabase } from '../config/supabase';

export default function SikayetOlusturScreen({ navigation, route }) {
  const user = route.params?.user;
  const [konu, setKonu] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [imageUri, setImageUri] = useState(null);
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
      allowsEditing: true,
      quality: 0.5,
      base64: true
    });
    if (!result.canceled) {
      setImageUri(`data:image/jpeg;base64,${result.assets[0].base64}`);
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
      let currentLocation = null;
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        try {
          let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          currentLocation = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
        } catch(e) {
          // Konum alınamazsa null kalır
        }
      }

      const detaylar = {
        konu: konu.trim(),
        aciklama: aciklama.trim(),
        assigned_to: selectedUser,
        status: 'Bakılmadı',
        image: imageUri,
        kullanici_notu: '',
        tamamlandi_resmi: null,
        location: currentLocation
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
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <MaterialCommunityIcons name="camera-plus" size={40} color="#94a3b8" />
              <Text style={styles.imagePlaceholderText}>Resim Seç</Text>
            </View>
          )}
        </Pressable>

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
  imagePicker: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: 8, height: 150, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  imagePlaceholder: { alignItems: 'center' },
  imagePlaceholderText: { color: '#94a3b8', marginTop: 8 },
  imagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  saveBtn: { backgroundColor: '#16a34a', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
