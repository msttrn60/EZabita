import { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { getFontSize } from '../utils/responsive';

import { supabase } from '../config/supabase';

export default function YonetmelikEkleScreen({ navigation }) {
  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [dosya, setDosya] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  const dosyaSec = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf', 
          'image/*',
          'text/plain',
          'text/html',
          'text/css',
          'text/javascript',
          'text/xml',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setDosya(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Hata', 'Dosya seçilirken bir hata oluştu.');
      console.error('Dosya seçme hatası:', error);
    }
  };

  const uriToBlob = async (uri) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = function () {
        resolve(xhr.response);
      };
      xhr.onerror = function (e) {
        console.error('[Blob Hatası] XHR failed:', e);
        reject(new TypeError("Dosya okunurken bir ağ hatası oluştu."));
      };
      xhr.responseType = "blob";
      xhr.open("GET", uri, true);
      xhr.send(null);
    });
  };

  const kaydet = async () => {
    if (!baslik.trim()) {
      Alert.alert('Hata', 'Lütfen bir başlık girin.');
      return;
    }

    if (!dosya) {
      Alert.alert('Hata', 'Lütfen bir dosya seçin.');
      return;
    }

    setYukleniyor(true);

    try {
      console.log('[Storage Debug] Yönetmelik kaydı başlatıldı...');
      // Dosya adını sanitize et (boşlukları temizle)
      // Sadece güvenli karakterleri bırak (Türkçe karakterleri ve sembolleri temizle)
      const cleanName = (dosya.name || 'belge').replace(/[^a-zA-Z0-9.]/g, '_');
      const fileName = `yonetmelik_${Date.now()}_${cleanName}`;

      // 1. Supabase Storage'a Yükle
      const formData = new FormData();
      formData.append('file', {
        uri: dosya.uri,
        name: fileName,
        type: dosya.mimeType || 'application/pdf',
      });

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('yonetmelikler')
        .upload(fileName, formData);

      if (uploadError) throw uploadError;

      const { data: { publicUrl: downloadURL } } = supabase.storage
        .from('yonetmelikler')
        .getPublicUrl(fileName);

      const extension = dosya.name ? dosya.name.split('.').pop().toLowerCase() : '';
      const mimeType = dosya.mimeType || '';
      
      let dosyaTuru;
      if (mimeType.includes('pdf') || extension === 'pdf') {
        dosyaTuru = 'PDF';
      } else if (mimeType.includes('image/') || ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) {
        dosyaTuru = 'Resim';
      } else {
        dosyaTuru = 'Metin';
      }

      // 2. Supabase DB'ye Kaydet
      const yeniYonetmelik = {
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        dosya_adi: dosya.name,
        dosya_uri: downloadURL,
        dosya_tipi: dosya.mimeType,
        dosya_boyutu: dosya.size,
        eklenme_tarihi: new Date().toISOString(),
        tur: dosyaTuru
      };

      const { error: dbError } = await supabase.from('yonetmelikler').insert([yeniYonetmelik]);
      if (dbError) throw dbError;

      Alert.alert('Başarılı', 'Yönetmelik başarıyla eklendi.', [
        {
          text: 'Tamam',
          onPress: () => navigation.goBack()
        }
      ]);

      // Formu temizle
      setBaslik('');
      setAciklama('');
      setDosya(null);

    } catch (error) {
      console.error('[Storage Debug] HATA DETAYI:', error);
      console.error('[Storage Debug] Hata Mesajı:', error.message);

      let errorMessage = 'Dosya yüklenemedi.';
      if (error.status === 403) {
        errorMessage = 'Supabase Storage erişim yetkiniz yok (RLS politikalarını kontrol edin).';
      }
      
      Alert.alert('Hata', `${errorMessage}\nMesaj: ${error.message}`);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.card}>
          <Text style={styles.title}>Yeni Yönetmelik Ekle</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Başlık *</Text>
            <TextInput
              style={styles.input}
              value={baslik}
              onChangeText={setBaslik}
              placeholder="Yönetmelik başlığını girin..."
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Açıklama</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={aciklama}
              onChangeText={setAciklama}
              placeholder="Yönetmelik hakkında açıklama..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Dosya *</Text>
            <Pressable style={styles.dosyaButton} onPress={dosyaSec}>
              <MaterialCommunityIcons 
                name={dosya ? "file-check" : "file-upload"} 
                size={24} 
                color="#103d7d" 
              />
              <Text style={styles.dosyaButtonText}>
                {dosya ? dosya.name : 'Dosya Seç (PDF, Resim veya Excel)'}
              </Text>
            </Pressable>
            
            {dosya && (
              <View style={styles.dosyaBilgi}>
                <Text style={styles.dosyaBilgiText}>
                  Tip: {dosya.mimeType} | Boyut: {(dosya.size / 1024 / 1024).toFixed(2)} MB
                </Text>
              </View>
            )}
          </View>

          <Pressable 
            style={[styles.button, yukleniyor && styles.buttonDisabled]} 
            onPress={kaydet}
            disabled={yukleniyor}
          >
            {yukleniyor ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Yönetmelik Ekle</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  title: {
    fontSize: getFontSize(22),
    fontWeight: '700',
    color: '#103d7d',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#556977',
    marginBottom: 8,
    fontWeight: '600',
    fontSize: 16,
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  dosyaButton: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#d8e2ed',
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dosyaButtonText: {
    color: '#103d7d',
    fontWeight: '600', // Keep original fontWeight
    marginLeft: 10,
    fontSize: getFontSize(16),
  },
  dosyaBilgi: {
    marginTop: 8,
    backgroundColor: '#e8f2ff',
    borderRadius: 8,
    padding: 8,
  },
  dosyaBilgiText: {
    color: '#103d7d',
    fontSize: getFontSize(14),
  },
  button: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: '#7a9dc1',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
    fontSize: getFontSize(16),
  },
});
