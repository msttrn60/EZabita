import { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, TextInput, ScrollView, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const YONETMELIK_KEY = '@ezabita_yonetmelikler';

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

  const kaydet = async () => {
    if (!baslik.trim()) {
      Alert.alert('Hata', 'Lütfen bir başlık girin.');
      return;
    }

    // Excel dosyası yükleme fonksiyonu
    const excelYukle = async () => {
      try {
        const result = await DocumentPicker.getDocumentAsync({
          type: [
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel.sheet.macroEnabled.12',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          ],
          copyToCacheDirectory: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const excelDosya = result.assets[0];
          console.log('Excel dosyası seçildi:', excelDosya.name);
          
          // Excel dosyasını işle
          await isleExcelDosyasi(excelDosya);
        }
      } catch (error) {
        Alert.alert('Hata', 'Excel dosyası seçilirken bir hata oluştu.');
        console.error('Excel dosyası seçme hatası:', error);
      }
    };

    const isleExcelDosyasi = async (excelDosya) => {
      try {
        // Excel dosyasını oku
        const response = await fetch(excelDosya.uri);
        const blob = await response.blob();
        
        // Base64'e çevir
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        
        const base64Data = await new Promise((resolve, reject) => {
          reader.onloadend = () => {
            const result = reader.result;
            if (result && typeof result === 'string') {
              resolve(result);
            } else {
              reject('Base64 çevrilemedi');
            }
          };
          reader.onerror = () => reject('Base64 okuma hatası');
        });

        // Mevcut yönetmelikleri al
        const mevcutYonetmelikler = await AsyncStorage.getItem(YONETMELIK_KEY);
        const yonetmelikler = mevcutYonetmelikler ? JSON.parse(mevcutYonetmelikler) : [];

        // Yeni yönetmelik nesnesi oluştur
        const yeniYonetmelik = {
          id: Date.now().toString(),
          baslik: baslik.trim() || excelDosya.name.replace(/\.[^/.]+$/, ""),
          aciklama: aciklama.trim() || "Excel dosyasından yüklendi",
          dosyaAdi: excelDosya.name,
          dosyaUri: base64Data,
          dosyaTipi: excelDosya.mimeType,
          dosyaBoyutu: excelDosya.size,
          eklenmeTarihi: new Date().toISOString(),
          tur: 'Excel'
        };

        // Yeni yönetmeliği ekle
        yonetmelikler.push(yeniYonetmelik);

        // AsyncStorage'a kaydet
        await AsyncStorage.setItem(YONETMELIK_KEY, JSON.stringify(yonetmelikler));

        Alert.alert('Başarılı', 'Excel dosyası başarıyla eklendi.', [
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
        console.error('Excel dosyası işleme hatası:', error);
        Alert.alert('Hata', 'Excel dosyası işlenirken bir hata oluştu.');
      }
    };

    if (!dosya) {
      Alert.alert('Hata', 'Lütfen bir dosya seçin.');
      return;
    }

    setYukleniyor(true);

    try {
      // Mevcut yönetmelikleri al
      const mevcutYonetmelikler = await AsyncStorage.getItem(YONETMELIK_KEY);
      const yonetmelikler = mevcutYonetmelikler ? JSON.parse(mevcutYonetmelikler) : [];

      // URI formatını logla
      console.log('Dosya URI:', dosya.uri);
      console.log('Dosya adı:', dosya.name);
      console.log('Dosya tipi:', dosya.mimeType);
      console.log('Dosya boyutu:', dosya.size);

      // Dosyayı Base64 formatına çevir (kalıcı çözüm)
      let dosyaVerisi = null;
      try {
        console.log('Dosya Base64 çevriliyor...');
        
        const response = await fetch(dosya.uri);
        const blob = await response.blob();
        
        // Blob'u Base64'e çevir
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        
        dosyaVerisi = await new Promise((resolve, reject) => {
          reader.onloadend = () => {
            const result = reader.result;
            if (result && typeof result === 'string') {
              console.log('Base64 çevrildi, uzunluk:', result.length);
              resolve(result);
            } else {
              reject('Base64 çevrilemedi');
            }
          };
          reader.onerror = () => reject('Base64 okuma hatası');
        });
        
        console.log('Dosya başarıyla Base64 formatına çevrildi');
      } catch (error) {
        console.error('Base64 çevirme hatası:', error);
        // Fallback: Orijinal URI kullan
        dosyaVerisi = dosya.uri;
        console.log('Fallback: Orijinal URI kullanılıyor');
      }

      // Dosya türünü belirle
      let dosyaTuru;
      if (dosya.mimeType.includes('pdf')) {
        dosyaTuru = 'PDF';
      } else if (dosya.mimeType.includes('image/')) {
        dosyaTuru = 'Resim';
      } else if (dosya.mimeType.includes('text/') || 
                 dosya.mimeType.includes('application/msword') ||
                 dosya.mimeType.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document') ||
                 dosya.mimeType.includes('application/vnd.ms-excel') ||
                 dosya.mimeType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') ||
                 dosya.mimeType.includes('application/vnd.ms-powerpoint') ||
                 dosya.mimeType.includes('application/vnd.openxmlformats-officedocument.presentationml.presentation')) {
        dosyaTuru = 'Metin';
      } else {
        dosyaTuru = 'Diğer';
      }

      // Yeni yönetmelik nesnesi oluştur
      const yeniYonetmelik = {
        id: Date.now().toString(),
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        dosyaAdi: dosya.name,
        dosyaUri: dosyaVerisi,
        dosyaTipi: dosya.mimeType,
        dosyaBoyutu: dosya.size,
        eklenmeTarihi: new Date().toISOString(),
        tur: dosyaTuru
      };

      // Yeni yönetmeliği ekle
      yonetmelikler.push(yeniYonetmelik);

      // AsyncStorage'a kaydet
      await AsyncStorage.setItem(YONETMELIK_KEY, JSON.stringify(yonetmelikler));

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
      Alert.alert('Hata', 'Yönetmelik kaydedilirken bir hata oluştu.');
      console.error('Kaydetme hatası:', error);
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
            
            <Pressable style={[styles.excelButton, !dosya && styles.excelButtonDisabled]} onPress={excelYukle}>
              <MaterialCommunityIcons 
                name="file-excel" 
                size={24} 
                color="#28a745" 
              />
              <Text style={styles.excelButtonText}>
                Excel Yükle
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
            <Text style={styles.buttonText}>
              {yukleniyor ? 'Kaydediliyor...' : 'Yönetmelik Ekle'}
            </Text>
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
    fontSize: 22,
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
    fontWeight: '600',
    marginLeft: 10,
    fontSize: 16,
  },
  dosyaBilgi: {
    marginTop: 8,
    backgroundColor: '#e8f2ff',
    borderRadius: 8,
    padding: 8,
  },
  dosyaBilgiText: {
    color: '#103d7d',
    fontSize: 14,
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
    fontWeight: '700',
    fontSize: 16,
  },
  excelButton: {
    backgroundColor: '#28a745',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#28a745',
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  excelButtonDisabled: {
    backgroundColor: '#cccccc',
    borderColor: '#cccccc',
  },
  excelButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 10,
    fontSize: 16,
  },
});
