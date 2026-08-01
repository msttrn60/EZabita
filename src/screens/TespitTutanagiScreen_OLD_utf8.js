import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';

export default function TespitTutanagiScreen() {
  const [formData, setFormData] = useState({
    tutanakNo: '',
    tarih: '',
    saat: '',
    yer: '',
    tespitEden: '',
    tespitEdenUnvan: '',
    tespitEdenTCKN: '',
    tespitEdenTelefon: '',
    tespitKonusu: '',
    tespitDetay: '',
    kanunMaddesi: '',
    durum: '',
    aciklama: ''
  });

  const handleInputChange = (field, value) => {
    console.log(`Field changed: ${field}, Value: ${value}`);
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePrint = async () => {
    try {
      console.log('Printing tespit tutanak with data:', formData);
      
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
              border-bottom: 2px solid #000;
              padding-bottom: 15px;
            }
            .title { 
              font-size: 20px; 
              font-weight: bold; 
              color: #000; 
              margin-bottom: 5px;
              text-transform: uppercase;
            }
            .subtitle {
              font-size: 14px;
              color: #000;
              font-weight: bold;
            }
            .tutanak-no {
              font-size: 14px;
              margin-top: 10px;
              font-weight: bold;
            }
            .section { 
              margin-bottom: 25px; 
              border: 1px solid #000;
              padding: 15px;
            }
            .section-title { 
              font-weight: bold; 
              font-size: 14px; 
              margin-bottom: 10px; 
              color: #000;
              text-transform: uppercase;
              border-bottom: 1px solid #000;
              padding-bottom: 3px;
            }
            .row { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 10px; 
              gap: 15px;
            }
            .field { 
              flex: 1; 
            }
            .full-width { 
              width: 100%; 
            }
            .label { 
              font-weight: bold; 
              margin-bottom: 3px; 
              color: #000;
              font-size: 12px;
            }
            .value { 
              border-bottom: 1px solid #000; 
              padding: 5px 3px; 
              min-height: 20px;
              background-color: #fff;
              font-family: 'Courier New', monospace;
              font-size: 12px;
            }
            .textarea { 
              min-height: 40px;
            }
            .signature {
              margin-top: 40px;
              text-align: center;
            }
            .signature-line {
              border-bottom: 1px solid #000;
              width: 200px;
              margin: 0 auto;
              height: 25px;
            }
            .signature-text {
              margin-top: 3px;
              font-weight: bold;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">MUDANYA BELED─░YES─░</div>
            <div class="subtitle">TESP─░T TUTANA─ŞI</div>
            <div class="tutanak-no">Tutanak No: ${formData.tutanakNo || '________________'}</div>
          </div>
          
          <div class="section">
            <div class="section-title">Tutanak Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Tarih:</div>
                <div class="value">${formData.tarih || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Saat:</div>
                <div class="value">${formData.saat || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Yer:</div>
              <div class="value">${formData.yer || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Tespit Eden Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Ad─▒ Soyad─▒:</div>
                <div class="value">${formData.tespitEden || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvan─▒:</div>
                <div class="value">${formData.tespitEdenUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.tespitEdenTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.tespitEdenTelefon || '________________'}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Tespit Bilgileri</div>
            <div class="field full-width">
              <div class="label">Tespit Konusu:</div>
              <div class="value textarea">${formData.tespitKonusu || '________________________________________________'}</div>
            </div>
            <div class="field full-width">
              <div class="label">Tespit Detay─▒:</div>
              <div class="value textarea">${formData.tespitDetay || '________________________________________________'}</div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">Kanun Maddesi:</div>
                <div class="value">${formData.kanunMaddesi || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Durum:</div>
                <div class="value">${formData.durum || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">A├ğ─▒klama:</div>
              <div class="value textarea">${formData.aciklama || '________________________________________________'}</div>
            </div>
          </div>

          <div class="signature">
            <div class="signature-line"></div>
            <div class="signature-text">TESP─░T EDEN ─░MZASI</div>
          </div>
        </body>
        </html>
      `;

      await Print.printAsync({
        html: htmlContent,
        orientation: 'portrait'
      });

      Alert.alert('Ba┼şar─▒l─▒', 'Tespit tutana─ş─▒ yaz─▒c─▒dan g├Ânderildi.');
    } catch (error) {
      console.error('Print error:', error);
      Alert.alert('Hata', 'Yazd─▒rma i┼şlemi ba┼şar─▒s─▒z: ' + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Tespit Tutana─ş─▒</Text>
        <Text style={styles.subtitle}>Mudanya Belediyesi</Text>
      </View>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tutanak Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Tutanak No</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tutanakNo}
                  onChangeText={(value) => handleInputChange('tutanakNo', value)}
                  placeholder="Tutanak numaras─▒n─▒ giriniz"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Tarih</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tarih}
                  onChangeText={(value) => handleInputChange('tarih', value)}
                  placeholder="GG.AA.YYYY"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Saat</Text>
                <TextInput
                  style={styles.input}
                  value={formData.saat}
                  onChangeText={(value) => handleInputChange('saat', value)}
                  placeholder="HH:MM"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Yer</Text>
                <TextInput
                  style={styles.input}
                  value={formData.yer}
                  onChangeText={(value) => handleInputChange('yer', value)}
                  placeholder="Tespitin yap─▒ld─▒─ş─▒ yer"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tespit Eden Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Ad─▒ Soyad─▒</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tespitEden}
                  onChangeText={(value) => handleInputChange('tespitEden', value)}
                  placeholder="Tespit eden ad─▒ soyad─▒"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvan─▒</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tespitEdenUnvan}
                  onChangeText={(value) => handleInputChange('tespitEdenUnvan', value)}
                  placeholder="Unvan─▒"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>TCKN</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tespitEdenTCKN}
                  onChangeText={(value) => handleInputChange('tespitEdenTCKN', value)}
                  placeholder="11 haneli TCKN"
                  keyboardType="numeric"
                  maxLength={11}
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Telefon</Text>
                <TextInput
                  style={styles.input}
                  value={formData.tespitEdenTelefon}
                  onChangeText={(value) => handleInputChange('tespitEdenTelefon', value)}
                  placeholder="Telefon numaras─▒"
                  keyboardType="phone-pad"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tespit Bilgileri</Text>
            
            <View style={styles.fieldFull}>
              <Text style={styles.label}>Tespit Konusu</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.tespitKonusu}
                onChangeText={(value) => handleInputChange('tespitKonusu', value)}
                placeholder="Tespit konusu"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>Tespit Detay─▒</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.tespitDetay}
                onChangeText={(value) => handleInputChange('tespitDetay', value)}
                placeholder="Tespit detay─▒"
                multiline
                numberOfLines={4}
                autoCorrect={false}
                />
            </View>

            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Kanun Maddesi</Text>
                <TextInput
                  style={styles.input}
                  value={formData.kanunMaddesi}
                  onChangeText={(value) => handleInputChange('kanunMaddesi', value)}
                  placeholder="─░lgili kanun maddesi"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Durum</Text>
                <TextInput
                  style={styles.input}
                  value={formData.durum}
                  onChangeText={(value) => handleInputChange('durum', value)}
                  placeholder="Durum"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>A├ğ─▒klama</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.aciklama}
                onChangeText={(value) => handleInputChange('aciklama', value)}
                placeholder="Ek a├ğ─▒klamalar"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <TouchableOpacity style={styles.printButton} onPress={handlePrint}>
            <MaterialCommunityIcons name="printer" size={24} color="white" />
            <Text style={styles.printButtonText}>Yazd─▒r</Text>
          </TouchableOpacity>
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
    backgroundColor: '#28a745',
    padding: 25,
    paddingTop: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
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
  },
  section: {
    marginBottom: 25,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#28a745',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#28a745',
    marginBottom: 15,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#28a745',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    gap: 15,
  },
  field: {
    flex: 1,
  },
  fieldFull: {
    width: '100%',
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#fff',
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#28a745',
    padding: 18,
    borderRadius: 12,
    marginTop: 25,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  printButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});
