import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Table, Row, Rows, TableWrapper } from 'react-native-table-component';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';

export default function ExcelVeriGirisiScreen({ navigation }) {
  const [veriler, setVeriler] = useState([]);
  const [yeniKayit, setYeniKayit] = useState({
    personel_id: '',
    personel_adi: '',
    ceza_tutari: '',
    ceza_miktari: '',
    kategori: '',
    muhatap: '',
    tarih: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    verileriYukle();
  }, []);

  const verileriYukle = async () => {
    try {
      const kayitliVeriler = await AsyncStorage.getItem('@ezabita_ceza_verileri');
      const veriArray = kayitliVeriler ? JSON.parse(kayitliVeriler) : [];
      setVeriler(veriArray);
    } catch (error) {
      console.error('Veriler yüklenirken hata:', error);
      Alert.alert('Hata', 'Veriler yüklenirken bir hata oluştu.');
    }
  };

  const handleInputChange = (field, value) => {
    setYeniKayit(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const kaydet = async () => {
    // Validasyon
    if (!yeniKayit.personel_adi.trim() || !yeniKayit.ceza_tutari.trim() || !yeniKayit.ceza_miktari.trim()) {
      Alert.alert('Hata', 'Lütfen zorunlu alanları doldurun.');
      return;
    }

    // Sayısal kontrol
    const cezaMiktari = parseFloat(yeniKayit.ceza_miktari);
    if (isNaN(cezaMiktari) || cezaMiktari <= 0) {
      Alert.alert('Hata', 'Ceza miktarı pozitif bir sayı olmalıdır.');
      return;
    }

    try {
      const yeniVeri = {
        id: Date.now().toString(),
        ...yeniKayit,
        ceza_miktari: cezaMiktari,
        eklenme_tarihi: new Date().toISOString()
      };

      const guncelVeriler = [...veriler, yeniVeri];
      await AsyncStorage.setItem('@ezabita_ceza_verileri', JSON.stringify(guncelVeriler));
      
      setVeriler(guncelVeriler);
      
      // Formu temizle
      setYeniKayit({
        personel_id: '',
        personel_adi: '',
        ceza_tutari: '',
        ceza_miktari: '',
        kategori: '',
        muhatap: '',
        tarih: new Date().toISOString().split('T')[0]
      });

      Alert.alert('Başarılı', 'Veri başarıyla kaydedildi.');
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata', 'Veri kaydedilirken bir hata oluştu.');
    }
  };

  const sil = async (id) => {
    Alert.alert(
      'Silme Onayı',
      'Bu kaydı silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              const guncelVeriler = veriler.filter(veri => veri.id !== id);
              await AsyncStorage.setItem('@ezabita_ceza_verileri', JSON.stringify(guncelVeriler));
              setVeriler(guncelVeriler);
              Alert.alert('Başarılı', 'Kayıt silindi.');
            } catch (error) {
              console.error('Silme hatası:', error);
              Alert.alert('Hata', 'Kayıt silinirken bir hata oluştu.');
            }
          }
        }
      ]
    );
  };

  const pdfOlustur = async () => {
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { 
              font-family: 'Times New Roman', serif; 
              margin: 20px; 
              line-height: 1.4;
              font-size: 12px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 2px solid #333;
              padding-bottom: 10px;
            }
            .title {
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 10px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th, td {
              border: 1px solid #333;
              padding: 8px;
              text-align: left;
            }
            th {
              background-color: #f0f0f0;
              font-weight: bold;
            }
            .footer {
              margin-top: 30px;
              text-align: right;
              font-style: italic;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">Mudanya Belediyesi - Ceza Raporu</div>
            <div>Tarih: ${new Date().toLocaleDateString('tr-TR')}</div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Personel ID</th>
                <th>Personel Adı</th>
                <th>Ceza Tutari</th>
                <th>Ceza Miktarı</th>
                <th>Kategori</th>
                <th>Muhatap</th>
                <th>Tarih</th>
              </tr>
            </thead>
            <tbody>
              ${veriler.map(veri => `
                <tr>
                  <td>${veri.personel_id}</td>
                  <td>${veri.personel_adi}</td>
                  <td>${veri.ceza_tutari}</td>
                  <td>${veri.ceza_miktari}</td>
                  <td>${veri.kategori}</td>
                  <td>${veri.muhatap}</td>
                  <td>${veri.tarih}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="footer">
            Toplam Kayıt: ${veriler.length}
          </div>
        </body>
        </html>
      `;

      await Print.printAsync({
        html: htmlContent,
        orientation: 'portrait'
      });
    } catch (error) {
      console.error('PDF oluşturma hatası:', error);
      Alert.alert('Hata', 'PDF oluşturulurken bir hata oluştu.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <MaterialCommunityIcons 
          name="table-edit" 
          size={32} 
          color="#103d7d" 
          style={styles.headerIcon}
        />
        <Text style={styles.title}>Excel Veri Girişi</Text>
        <Text style={styles.subtitle}>Mudanya Belediyesi</Text>
      </View>
      
      <ScrollView style={styles.scrollView}>
        <View style={styles.emptyState}>
          <MaterialCommunityIcons 
            name="table-edit" 
            size={64} 
            color="#103d7d" 
            style={styles.emptyIcon}
          />
          <Text style={styles.emptyTitle}>Excel Veri Girişi</Text>
          <Text style={styles.emptyDescription}>
            Henüz veri girişi yapılmamış. Buradan Excel benzeri bir arayüzde ceza verileri girişi yapabilirsiniz.
          </Text>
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
  scrollView: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: '#103d7d',
    padding: 25,
    paddingTop: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerIcon: {
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#ffffff',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#103d7d',
    marginBottom: 15,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  formField: {
    flex: 1,
    marginRight: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#f5f8fc',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    minWidth: 120,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  tableTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#103d7d',
  },
  pdfButton: {
    backgroundColor: '#28a745',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  veriListContainer: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  veriItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 15,
  },
  veriContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  veriHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    flex: 1,
  },
  veriBaslik: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  veriDetails: {
    flex: 2,
  },
  veriText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  deleteButton: {
    padding: 5,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});
