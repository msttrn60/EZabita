import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, SafeAreaView, StyleSheet, TouchableOpacity, Alert, Picker, Share } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';

const CezaTutanakSorgulaScreen = () => {
  const [seriNo, setSeriNo] = useState('');
  const [kayitBulundu, setKayitBulundu] = useState(null);
  const [seciliTutanaTuru, setSeciliTutanaTuru] = useState('');

  const tutanakTurleri = [
    'İdari Yaptırım Karar Tutanağı',
    'Tespit Tutanağı',
    'İhtarname',
    'Mühürleme Tutanağı',
    'Mühür Fekki Tutanağı',
    'Mühür Açma Tutanağı',
    'El Tutanağı',
    'Belediye Ücret Tarifesi',
    'Excel Veri Girişi'
  ];

  const handleSorgula = async () => {
    if (!seciliTutanaTuru || seciliTutanaTuru.trim() === '') {
      Alert.alert('Uyarı', 'Lütfen ceza tutanağı türü seçiniz.');
      return;
    }

    if (!seriNo || seriNo.trim() === '') {
      Alert.alert('Uyarı', 'Lütfen bir seri no giriniz.');
      return;
    }

    try {
      const kayit = await AsyncStorage.getItem(`kayit_${seriNo}`);
      if (kayit) {
        const kayitVerisi = JSON.parse(kayit);
        // Tür eşleşmesi kontrolü
        const turMap = {
          'İdari Yaptırım Karar Tutanağı': 'IdariYaptirimKararTutanagi',
          'Tespit Tutanağı': 'TespitTutanagi',
          'İhtarname': 'Ihtarname',
          'Mühürleme Tutanağı': 'MuhurlemeTutanagi',
          'Mühür Fekki Tutanağı': 'MuhurFekkiTutanagi',
          'Mühür Açma Tutanağı': 'MuhurAcmaTutanagi',
          'El Tutanağı': 'ElTutanagi',
          'Belediye Ücret Tarifesi': 'BelediyeUcretTarifesi',
          'Excel Veri Girişi': 'ExcelVeriGirisi'
        };
        
        const beklenenTur = turMap[seciliTutanaTuru];
        if (beklenenTur && kayitVerisi.tutanaTuru === beklenenTur) {
          setKayitBulundu(kayitVerisi);
        } else {
          Alert.alert('Sonuç', 'Bu seri numarasına ait kayıt seçilen ceza tutanağı türü ile eşleşmiyor.');
          setKayitBulundu(null);
        }
      } else {
        Alert.alert('Sonuç', 'Bu seri numarasına ait kayıt bulunamadı.');
        setKayitBulundu(null);
      }
    } catch (error) {
      console.error('Sorgulama hatası:', error);
      Alert.alert('Hata', 'Sorgulama sırasında bir hata oluştu: ' + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Ceza Tutanığı Sorgula</Text>
          <Text style={styles.subtitle}>Seri numarası ile ceza tutanağı sorgulayabilirsiniz.</Text>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.label}>Sorgulanacak Ceza Tutanağı Türü</Text>
          <Picker
            selectedValue={seciliTutanaTuru}
            style={styles.picker}
            onValueChange={(itemValue) => setSeciliTutanaTuru(itemValue)}
          >
            <Picker.Item label="Türü Seçiniz..." value="" />
            {tutanakTurleri.map((tur, index) => (
              <Picker.Item key={index} label={tur} value={tur} />
            ))}
          </Picker>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.label}>Seri No</Text>
          <TextInput
            style={styles.input}
            value={seriNo}
            onChangeText={setSeriNo}
            placeholder="Örn: 1"
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSorgula}>
            <MaterialCommunityIcons name="magnify" size={24} color="white" />
            <Text style={styles.buttonText}>Sorgula</Text>
          </TouchableOpacity>
        </View>

        { kayitBulundu && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <MaterialCommunityIcons name="file-document" size={32} color="#103d7d" />
              <Text style={styles.resultTitle}>Kayıt Bulundu</Text>
            </View>
            
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Seri No:</Text>
              <Text style={styles.resultValue}>{kayitBulundu.seriNo}</Text>
            </View>
            
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Kişi Türü:</Text>
              <Text style={styles.resultValue}>{kayitBulundu.kisiTuru === 'gercek' ? 'Gerçek Kişi' : 'Tüzel Kişi'}</Text>
            </View>
            
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Adı Soyadı / Ünvanı:</Text>
              <Text style={styles.resultValue}>{kayitBulundu.formData.adiSoyadi}</Text>
            </View>
            
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Kayıt Tarihi:</Text>
              <Text style={styles.resultValue}>{new Date(kayitBulundu.kayitTarihi).toLocaleString('tr-TR')}</Text>
            </View>
            
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>PDF Dosyası:</Text>
              <Text style={styles.resultValue}>{kayitBulundu.pdfDosyasi}</Text>
            </View>

            <View style={styles.pdfContainer}>
              <View style={styles.pdfPlaceholder}>
                <MaterialCommunityIcons name="file-pdf-box" size={64} color="#103d7d" />
                <Text style={styles.pdfPlaceholderText}>PDF Görüntüleme Alanı</Text>
                <Text style={styles.pdfPlaceholderSubtext}>{kayitBulundu.pdfDosyasi}</Text>
              </View>
            </View>

            {kayitBulundu.pdfUri && (
              <TouchableOpacity onPress={() => Sharing.shareAsync(kayitBulundu.pdfUri)} style={styles.shareButton}>
                <MaterialCommunityIcons name="share-variant" size={20} color="white" />
                <Text style={styles.shareButtonText}>PDF'i Görüntüle / Paylaş</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    marginTop: 6,
    color: '#5d7a9c',
    fontSize: 15,
  },
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  label: {
    color: '#556977',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
    marginBottom: 16,
  },
  picker: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    marginBottom: 16,
  },
  searchButton: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#103d7d',
    marginLeft: 12,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f8fc',
  },
  resultLabel: {
    color: '#556977',
    fontWeight: '600',
  },
  resultValue: {
    color: '#103d7d',
    fontWeight: '600',
  },
  viewButton: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  pdfContainer: {
    marginTop: 16,
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    overflow: 'hidden',
  },
  pdfPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#eef2f8',
  },
  pdfPlaceholderText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#103d7d',
  },
  pdfPlaceholderSubtext: {
    marginTop: 4,
    fontSize: 14,
    color: '#5d7a9c',
  },
  shareButton: {
    backgroundColor: '#103d7d',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  shareButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default CezaTutanakSorgulaScreen;
