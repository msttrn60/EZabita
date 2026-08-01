import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getFontSize } from '../utils/responsive';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import JSZip from 'jszip';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';

export default function BackupScreen({ navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', '1_aylik', '3_aylik'

  const getStartDate = () => {
    if (filterType === 'all') return null;
    const date = new Date();
    if (filterType === '1_aylik') date.setMonth(date.getMonth() - 1);
    if (filterType === '3_aylik') date.setMonth(date.getMonth() - 3);
    return date;
  };

  const handleBackupPDF = async () => {
    try {
      setLoading(true);
      setStatusText('Kayıtlar aranıyor...');

      let query = supabase.from('tutanaklar').select('turu, seri_no, pdf_uri, tarih, eklenme_tarihi').not('pdf_uri', 'is', null);
      
      const startDate = getStartDate();
      if (startDate) {
        query = query.gte('eklenme_tarihi', startDate.toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;

      if (!data || data.length === 0) {
        Alert.alert('Bilgi', 'Seçilen kriterlere uygun PDF dosyası bulunamadı.');
        setLoading(false);
        return;
      }

      setStatusText(`${data.length} adet PDF dosyası indiriliyor ve sıkıştırılıyor... Lütfen bekleyin.`);
      
      const zip = new JSZip();
      
      let lastError = '';
      for (let i = 0; i < data.length; i++) {
        const record = data[i];
        if (record.pdf_uri && typeof record.pdf_uri === 'string' && record.pdf_uri.startsWith('http')) {
          try {
            const safeSeriNo = (record.seri_no !== null && record.seri_no !== undefined) ? String(record.seri_no).replace(/\//g, '_') : i;
            const safeName = `${record.turu.replace(/[^a-zA-Z0-9]/g, '_')}_${safeSeriNo}.pdf`;
            
            if (Platform.OS === 'web') {
              const response = await fetch(record.pdf_uri);
              if (!response.ok) throw new Error('HTTP Status ' + response.status);
              const blob = await response.blob();
              if (blob.size > 0) zip.file(safeName, blob);
            } else {
              // React Native'de doğrudan fetch + arrayBuffer kullanarak JSZip uyumluluğunu artırıyoruz
              const response = await fetch(record.pdf_uri);
              if (!response.ok) throw new Error('HTTP Status ' + response.status);
              const arrayBuffer = await response.arrayBuffer();
              if (arrayBuffer.byteLength > 0) zip.file(safeName, arrayBuffer);
            }
          } catch (fetchErr) {
            console.log("PDF indirme hatası:", record.pdf_uri, fetchErr);
            lastError = fetchErr.message || String(fetchErr);
          }
        }
      }

      const filesInZip = Object.keys(zip.files).length;
      if (filesInZip === 0) {
        Alert.alert('Bilgi', 'İndirilebilecek geçerli/yüklenmiş PDF dosyası bulunamadı. Lütfen seçili tarih aralığında internet bağlantısıyla kaydedilmiş tutanaklar olduğundan emin olun.');
        setLoading(false);
        return;
      }

      setStatusText('ZIP dosyası oluşturuluyor...');
      
      if (Platform.OS === 'web') {
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Tutanaklar_Yedek_${new Date().getTime()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        Alert.alert('Başarılı', 'Yedekleme dosyası başarıyla indirildi.');
      } else {
        const base64Data = await zip.generateAsync({ type: 'base64' });
        const fileUri = FileSystem.documentDirectory + `Tutanaklar_Yedek_${new Date().getTime()}.zip`;
        await FileSystem.writeAsStringAsync(fileUri, base64Data, { encoding: 'base64' });
        
        const isSharingAvailable = await Sharing.isAvailableAsync();
        if (isSharingAvailable) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert('Hata', 'Cihazınızda paylaşım özelliği desteklenmiyor.');
        }
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Yedekleme sırasında bir hata oluştu: ' + err.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleExportSikayet = async () => {
    try {
      setLoading(true);
      setStatusText('Şikayet kayıtları çekiliyor...');

      let query = supabase.from('tutanaklar').select('*').eq('turu', 'Şikayet');
      
      const startDate = getStartDate();
      if (startDate) {
        query = query.gte('eklenme_tarihi', startDate.toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;

      if (!data || data.length === 0) {
        Alert.alert('Bilgi', 'Seçilen kriterlere uygun şikayet kaydı bulunamadı.');
        setLoading(false);
        return;
      }

      setStatusText('Excel dosyası oluşturuluyor...');

      const excelData = data.map((item) => ({
        'Şikayet No': item.seri_no || '-',
        'Tarih': item.tarih || '-',
        'Şikayet Eden': item.adi_soyadi || '-',
        'Konu': item.detaylar?.sikayet_konusu || item.detaylar?.konu || '-',
        'Açıklama': item.detaylar?.aciklama || '-',
        'Durum': item.detaylar?.durum || 'Açık',
        'Sonuç/İşlem': item.detaylar?.sonuc || item.detaylar?.yapilan_islem || '-',
        'Eklenme Tarihi': item.eklenme_tarihi ? new Date(item.eklenme_tarihi).toLocaleDateString('tr-TR') : '-',
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sikayetler");

      if (Platform.OS === 'web') {
        XLSX.writeFile(wb, `Sikayetler_${new Date().getTime()}.xlsx`);
        Alert.alert('Başarılı', 'Şikayetler başarıyla indirildi.');
      } else {
        const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
        const fileUri = FileSystem.documentDirectory + `Sikayetler_${new Date().getTime()}.xlsx`;
        await FileSystem.writeAsStringAsync(fileUri, wbout, { encoding: 'base64' });
        
        const isSharingAvailable = await Sharing.isAvailableAsync();
        if (isSharingAvailable) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert('Hata', 'Cihazınızda paylaşım özelliği desteklenmiyor.');
        }
      }

    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Dışa aktarma sırasında bir hata oluştu: ' + err.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={28} color={theme.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Veri Yedekleme ve Dışa Aktarma</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.description}>
          Sistemde kayıtlı olan tutanakları (PDF) ve şikayet kayıtlarını (Excel) belirlediğiniz tarih aralığına göre indirebilirsiniz.
        </Text>

        <View style={styles.filterContainer}>
          <Text style={styles.filterTitle}>Tarih Aralığı Seçimi:</Text>
          <View style={styles.radioGroup}>
            <TouchableOpacity 
              style={[styles.radioOption, filterType === 'all' && styles.radioOptionSelected]} 
              onPress={() => setFilterType('all')}
            >
              <Text style={[styles.radioText, filterType === 'all' && styles.radioTextSelected]}>Tüm Kayıtlar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.radioOption, filterType === '1_aylik' && styles.radioOptionSelected]} 
              onPress={() => setFilterType('1_aylik')}
            >
              <Text style={[styles.radioText, filterType === '1_aylik' && styles.radioTextSelected]}>Son 1 Ay</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.radioOption, filterType === '3_aylik' && styles.radioOptionSelected]} 
              onPress={() => setFilterType('3_aylik')}
            >
              <Text style={[styles.radioText, filterType === '3_aylik' && styles.radioTextSelected]}>Son 3 Ay</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={styles.loadingText}>{statusText}</Text>
          </View>
        ) : (
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#10b981' }]} onPress={handleBackupPDF}>
              <MaterialCommunityIcons name="file-pdf-box" size={32} color="#fff" style={styles.actionIcon} />
              <View style={styles.actionTexts}>
                <Text style={styles.actionButtonTitle}>Tutanakları Yedekle (ZIP)</Text>
                <Text style={styles.actionButtonDesc}>Sistemdeki PDF dosyalarını indir</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#3b82f6' }]} onPress={handleExportSikayet}>
              <MaterialCommunityIcons name="file-excel-box" size={32} color="#fff" style={styles.actionIcon} />
              <View style={styles.actionTexts}>
                <Text style={styles.actionButtonTitle}>Şikayetleri İndir (Excel)</Text>
                <Text style={styles.actionButtonDesc}>Şikayetleri ve sonuçlarını tablo olarak indir</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: { marginRight: 15 },
  headerTitle: { fontSize: getFontSize(20), fontWeight: '700', color: theme.primary },
  content: { padding: 20 },
  description: { fontSize: getFontSize(14), color: '#64748b', marginBottom: 20, lineHeight: 20 },
  filterContainer: { marginBottom: 30, backgroundColor: '#fff', padding: 15, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  filterTitle: { fontSize: getFontSize(16), fontWeight: '600', color: '#334155', marginBottom: 15 },
  radioGroup: { flexDirection: 'row', justifyContent: 'space-between' },
  radioOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  radioOptionSelected: {
    borderColor: theme.primary,
    backgroundColor: '#eff6ff'
  },
  radioText: { fontSize: getFontSize(13), color: '#64748b', fontWeight: '500' },
  radioTextSelected: { color: theme.primary, fontWeight: '700' },
  actionsContainer: { marginTop: 10 },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
    elevation: 3
  },
  actionIcon: { marginRight: 15 },
  actionTexts: { flex: 1 },
  actionButtonTitle: { color: '#fff', fontSize: getFontSize(16), fontWeight: '700', marginBottom: 4 },
  actionButtonDesc: { color: '#e0f2fe', fontSize: getFontSize(13) },
  loadingContainer: { alignItems: 'center', justifyContent: 'center', padding: 40 },
  loadingText: { marginTop: 15, fontSize: getFontSize(15), color: theme.primary, fontWeight: '500', textAlign: 'center' }
});
