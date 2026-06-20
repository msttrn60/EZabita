import React, { useState, useEffect, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, Alert, TextInput, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { supabase } from '../config/supabase';

export default function ExcelVeriGirisiScreen({ navigation, user }) {
  const [seriNo, setSeriNo] = useState('');
  const [veriler, setVeriler] = useState([]);
  const [error, setError] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [yeniKayit, setYeniKayit] = useState({
    personel_id: '',
    personel_adi: '',
    ceza_tutari: '',
    ceza_miktari: '',
    kategori: '',
    muhatap: '',
    tarih: new Date().toLocaleDateString('tr-TR'),
    aciklama: '',
  });

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Excel Veri Girişi');

      let nextSequence = 1;
      if (data && data.length > 0) {
        const sequences = data
          .map(doc => doc.seri_no)
          .filter(no => typeof no === 'string' && no.startsWith(prefix))
          .map(no => parseInt(no.split('/')[1]) || 0);

        if (sequences.length > 0) {
          nextSequence = Math.max(...sequences) + 1;
        }
      }
      setSeriNo(`${prefix}${nextSequence.toString().padStart(6, '0')}`);
    } catch (error) {
      console.error("Seri no hatası:", error);
    }
  }, []);

  const verileriYukle = async () => {
    setYukleniyor(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Excel Veri Girişi')
        .order('eklenme_tarihi', { ascending: false });

      if (error) throw error;
      setVeriler(data.map(item => ({ id: item.id, seri_no: item.seri_no, ...item.detaylar })));
    } catch (error) {
      setError('Veriler yüklenirken hata oluştu: ' + error.message);
    } finally {
      setYukleniyor(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      sonSeriNoGetir();
      verileriYukle();
    }, [sonSeriNoGetir])
  );

  const handleInputChange = (field, value) => {
    setYeniKayit(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const kaydet = async () => {
    // Validasyon
    setError(null);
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
      const yeniTutanakKaydi = {
        seri_no: seriNo,
        turu: 'Excel Veri Girişi',
        adi_soyadi: yeniKayit.muhatap || yeniKayit.personel_adi,
        tarih: yeniKayit.tarih,
        yazan_kullanici: user?.username,
        detaylar: {
          ...yeniKayit,
          ceza_miktari: cezaMiktari,
        },
      };

      const { error } = await supabase.from('tutanaklar').insert([yeniTutanakKaydi]);
      if (error) throw error;

      Alert.alert('Başarılı', 'Veri başarıyla veritabanına kaydedildi.');
      verileriYukle(); // Listeyi yenile
      sonSeriNoGetir(); // Yeni seri no al
      
      // Formu temizle
      setYeniKayit({
        personel_id: '',
        personel_adi: '',
        ceza_tutari: '',
        ceza_miktari: '',
        kategori: '',
        muhatap: '',
        tarih: new Date().toLocaleDateString('tr-TR'),
        aciklama: ''
      });
    } catch (error) {
      setError('Kaydetme sırasında hata oluştu: ' + error.message);
    } finally {
      setYukleniyor(false);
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
              setError(null);
              const { error } = await supabase.from('tutanaklar').delete().eq('id', id);
              if (error) throw error;
              verileriYukle();
              Alert.alert('Başarılı', 'Kayıt silindi.');
            } catch (error) {
              setError('Silme sırasında hata oluştu: ' + error.message);
            }
          }
        }
      ]
    );
  };

  const handleKopyala = async (text) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    Alert.alert('Bilgi', 'Hata mesajı panoya kopyalandı.');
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
          <div class="seri-no">Seri No: ${seriNo}</div>
          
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
                <th>Açıklama</th>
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
                  <td>${veri.aciklama || '-'}</td>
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

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      if (Platform.OS !== 'web') await Sharing.shareAsync(uri);
    } catch (error) {
      Alert.alert('Hata', 'PDF oluşturulurken bir hata oluştu.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <MaterialCommunityIcons name="table-edit" size={32} color="#fff" style={styles.headerIcon} />
        <Text style={styles.title}>Excel Veri Girişi</Text>
        <View style={styles.seriNoBox}>
          <Text style={styles.seriNoLabel}>SERİ NO: {seriNo}</Text>
        </View>
      </View>
      
      <ScrollView style={styles.scrollView}>
        {error && (
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons name="alert-circle" size={32} color="#ef4444" />
            <View style={styles.errorTextContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <View style={styles.errorActionRow}>
              <TouchableOpacity style={styles.errorActionButton} onPress={() => setError(null)}>
                <Text style={styles.errorActionButtonText}>Kapat</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.errorActionButton, { backgroundColor: '#64748b' }]} onPress={() => handleKopyala(error)}>
                <MaterialCommunityIcons name="content-copy" size={16} color="#fff" />
                <Text style={[styles.errorActionButtonText, { marginLeft: 5 }]}>Kopyala</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.formContainer}>
          <View style={styles.formRow}>
            <View style={styles.formField}>
              <Text style={styles.label}>Personel Adı</Text>
              <TextInput style={styles.input} value={yeniKayit.personel_adi} onChangeText={(v) => handleInputChange('personel_adi', v)} />
            </View>
            <View style={styles.formField}>
              <Text style={styles.label}>Ceza Miktarı</Text>
              <TextInput style={styles.input} value={yeniKayit.ceza_miktari} onChangeText={(v) => handleInputChange('ceza_miktari', v)} keyboardType="numeric" />
            </View>
          </View>
          <View style={styles.formRow}>
            <View style={styles.formField}>
              <Text style={styles.label}>Kategori</Text>
              <TextInput style={styles.input} value={yeniKayit.kategori} onChangeText={(v) => handleInputChange('kategori', v)} />
            </View>
            <View style={styles.formField}>
              <Text style={styles.label}>Muhatap</Text>
              <TextInput style={styles.input} value={yeniKayit.muhatap} onChangeText={(v) => handleInputChange('muhatap', v)} />
            </View>
          </View>
          <TouchableOpacity style={styles.saveButton} onPress={kaydet} disabled={yukleniyor}>
            {yukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>KAYDET</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={styles.tableTitle}>Son Kayıtlar</Text>
            <TouchableOpacity style={styles.pdfButton} onPress={pdfOlustur}>
              <Text style={styles.buttonText}>PDF İndir</Text>
            </TouchableOpacity>
          </View>
          {veriler.map((item, index) => (
            <View key={item.id} style={styles.veriItem}>
              <View style={styles.veriHeader}>
                <Text style={styles.veriBaslik}>{item.muhatap || 'İsimsiz'}</Text>
                <TouchableOpacity onPress={() => sil(item.id)}><MaterialCommunityIcons name="trash-can-outline" size={20} color="#dc2626" /></TouchableOpacity>
              </View>
              <Text style={styles.veriText}>{item.kategori} - {item.ceza_tutari}</Text>
            </View>
          ))}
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
  errorContainer: {
    backgroundColor: '#fee2e2',
    margin: 20,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
  },
  errorTextContainer: {
    marginVertical: 10,
  },
  errorText: {
    color: '#991b1b',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  errorActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  errorActionButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorActionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
