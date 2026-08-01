import React, { useState, memo } from 'react';
import { useTheme } from '../context/ThemeContext';
import { View, Text, TextInput, ScrollView, SafeAreaView, StyleSheet, TouchableOpacity, Alert, Pressable, Platform } from 'react-native';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';



const CezaTutanakSorgulaScreen = ({ navigation }) => {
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
      // Supabase üzerinde sorgulama yap
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('seri_no', seriNo.trim())
        .eq('turu', seciliTutanaTuru)
        .single();

      if (data) {
        setKayitBulundu(data);
      } else {
        setKayitBulundu(null);
        Alert.alert('Bilgi', 'Kayıt bulunamadı.');
      }
    } catch (error) {
      console.error('Sorgulama hatası:', error);
      Alert.alert('Hata', 'Sorgulama başarısız: ' + error.message);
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
            <ChoiceDropdown
              value={seciliTutanaTuru}
              placeholder="Türü Seçiniz..."
              options={tutanakTurleri}
              onChange={setSeciliTutanaTuru}
            />
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.label}>Seri No</Text>
          <TextInput
            style={styles.input}
            value={seriNo}
            onChangeText={setSeriNo}
            placeholder="Örn: MUD-2026/0001"
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSorgula}>
            <MaterialCommunityIcons name="magnify" size={24} color="white" />
            <Text style={styles.buttonText}>Sorgula</Text>
          </TouchableOpacity>
        </View>

        {kayitBulundu && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Sorgu Sonucu</Text>
            
            <Text>Adı Soyadı: {kayitBulundu.adiSoyadi}</Text>
            <Text>Tarih: {kayitBulundu.tarih}</Text>
            
            <TouchableOpacity 
              style={styles.viewButton}
              onPress={() => navigation.navigate('PDFGoruntuleme', { dosyaUri: kayitBulundu.pdfUri })}
            >
              <Text style={{color: 'white'}}>PDF'i Aç</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (theme, isDarkMode) => StyleSheet.create({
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
    fontSize: getFontSize(24),
    fontWeight: '700',
    color: theme.primary,
  },
  subtitle: {
    marginTop: 6,
    color: '#5d7a9c',
    fontSize: getFontSize(15),
  },
  searchCard: {
    backgroundColor: theme.surface,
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
    color: '#556977', // Keep original color
    marginBottom: 8,
    fontWeight: '600', // Keep original fontWeight
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
    marginBottom: getFontSize(16),
    fontSize: getFontSize(14),
  },
  picker: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    marginBottom: getFontSize(16),
    fontSize: getFontSize(14), // Add fontSize for Picker
  },
  searchButton: {
    backgroundColor: theme.primary,
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
    fontSize: getFontSize(16),
    marginLeft: 8,
  },
  resultCard: {
    backgroundColor: theme.surface,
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
    marginBottom: getFontSize(16),
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  resultTitle: {
    fontSize: getFontSize(18),
    fontWeight: '700',
    color: theme.primary,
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
    fontWeight: '600', // Keep original fontWeight
  },
  resultValue: {
    color: theme.primary,
    fontWeight: '600', // Keep original fontWeight
  },
  viewButton: {
    backgroundColor: theme.primary,
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: getFontSize(16),
  },
  shareButton: {
    backgroundColor: theme.primary,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: getFontSize(16),
  },
  shareButtonText: {
    color: 'white',
    fontSize: getFontSize(16),
    fontWeight: '600', // Keep original fontWeight
    marginLeft: 8,
  },
  pdfPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#eef2f8',
  },
  pdfPlaceholderText: {
    marginTop: 12,
    fontSize: getFontSize(16),
    fontWeight: '600', // Keep original fontWeight
    color: theme.primary,
  },
  pdfPlaceholderSubtext: {
    marginTop: 4,
    fontSize: getFontSize(14),
    color: '#5d7a9c',
  },
});

export default CezaTutanakSorgulaScreen;
