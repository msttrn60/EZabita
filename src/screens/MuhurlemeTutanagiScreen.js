import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';

export default function MuhurlemeTutanagiScreen() {
  const [formData, setFormData] = useState({
    tutanakNo: '',
    tarih: '',
    saat: '',
    yer: '',
    muhurlenen: '',
    muhurlenenUnvan: '',
    muhurlenenTCKN: '',
    muhurlenenAdres: '',
    muhurlenenTelefon: '',
    muhurTuru: '',
    muhurAdedi: '',
    muhurNedeni: '',
    kanunMaddesi: '',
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
      console.log('Printing muhurleme tutanak with data:', formData);
      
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
            <div class="title">MUDANYA BELEDİYESİ</div>
            <div class="subtitle">MÜHÜRLEME TUTANAĞI</div>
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
            <div class="section-title">Mühürlenen Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Adı Soyadı:</div>
                <div class="value">${formData.muhurlenen || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvanı:</div>
                <div class="value">${formData.muhurlenenUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.muhurlenenTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.muhurlenenTelefon || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Adresi:</div>
              <div class="value textarea">${formData.muhurlenenAdres || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Mühür Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Mühür Türü:</div>
                <div class="value">${formData.muhurTuru || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Mühür Adedi:</div>
                <div class="value">${formData.muhurAdedi || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Mühür Nedeni:</div>
              <div class="value textarea">${formData.muhurNedeni || '________________________________________________'}</div>
            </div>
            <div class="field full-width">
              <div class="label">Kanun Maddesi:</div>
              <div class="value">${formData.kanunMaddesi || '________________'}</div>
            </div>
            <div class="field full-width">
              <div class="label">Açıklama:</div>
              <div class="value textarea">${formData.aciklama || '________________________________________________'}</div>
            </div>
          </div>

          <div class="signature">
            <div class="signature-line"></div>
            <div class="signature-text">MÜHÜRLEYEN İMZASI</div>
          </div>
        </body>
        </html>
      `;

      await Print.printAsync({
        html: htmlContent,
        orientation: 'portrait'
      });

      Alert.alert('Başarılı', 'Mühürleme tutanağı yazıcıdan gönderildi.');
    } catch (error) {
      console.error('Print error:', error);
      Alert.alert('Hata', 'Yazdırma işlemi başarısız: ' + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Mühürleme Tutanağı</Text>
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
                  placeholder="Tutanak numarasını giriniz"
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
                  placeholder="Mühürlemenin yapıldığı yer"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mühürlenen Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Adı Soyadı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.muhurlenen}
                  onChangeText={(value) => handleInputChange('muhurlenen', value)}
                  placeholder="Mühürlenen adı soyadı"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvanı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.muhurlenenUnvan}
                  onChangeText={(value) => handleInputChange('muhurlenenUnvan', value)}
                  placeholder="Unvanı"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>TCKN</Text>
                <TextInput
                  style={styles.input}
                  value={formData.muhurlenenTCKN}
                  onChangeText={(value) => handleInputChange('muhurlenenTCKN', value)}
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
                  value={formData.muhurlenenTelefon}
                  onChangeText={(value) => handleInputChange('muhurlenenTelefon', value)}
                  placeholder="Telefon numarası"
                  keyboardType="phone-pad"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>Adresi</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.muhurlenenAdres}
                onChangeText={(value) => handleInputChange('muhurlenenAdres', value)}
                placeholder="Mühürlenen adresi"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mühür Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Mühür Türü</Text>
                <TextInput
                  style={styles.input}
                  value={formData.muhurTuru}
                  onChangeText={(value) => handleInputChange('muhurTuru', value)}
                  placeholder="Mühür türü"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Mühür Adedi</Text>
                <TextInput
                  style={styles.input}
                  value={formData.muhurAdedi}
                  onChangeText={(value) => handleInputChange('muhurAdedi', value)}
                  placeholder="Mühür adedi"
                  keyboardType="numeric"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>Mühür Nedeni</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.muhurNedeni}
                onChangeText={(value) => handleInputChange('muhurNedeni', value)}
                placeholder="Mühür nedeni"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>Kanun Maddesi</Text>
              <TextInput
                style={styles.input}
                value={formData.kanunMaddesi}
                onChangeText={(value) => handleInputChange('kanunMaddesi', value)}
                placeholder="İlgili kanun maddesi"
                autoCorrect={false}
                />
            </View>

            <View style={styles.fieldFull}>
              <Text style={styles.label}>Açıklama</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.aciklama}
                onChangeText={(value) => handleInputChange('aciklama', value)}
                placeholder="Ek açıklamalar"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <TouchableOpacity style={styles.printButton} onPress={handlePrint}>
            <MaterialCommunityIcons name="printer" size={24} color="white" />
            <Text style={styles.printButtonText}>Yazdır</Text>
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
    backgroundColor: '#17a2b8',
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
    borderColor: '#17a2b8',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#17a2b8',
    marginBottom: 15,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#17a2b8',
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
    backgroundColor: '#17a2b8',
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
