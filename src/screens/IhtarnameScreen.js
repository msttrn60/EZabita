import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';

export default function IhtarnameScreen() {
  const [formData, setFormData] = useState({
    ihtarNo: '',
    tarih: '',
    saat: '',
    yer: '',
    ihtarEden: '',
    ihtarEdenUnvan: '',
    ihtarEdenTCKN: '',
    ihtarEdenAdres: '',
    ihtarEdenTelefon: '',
    ihtarAlan: '',
    ihtarAlanUnvan: '',
    ihtarAlanTCKN: '',
    ihtarAlanAdres: '',
    ihtarAlanTelefon: '',
    ihtarSebebi: '',
    kanunMaddesi: '',
    sonTarih: '',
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
      console.log('Printing ihtarname with data:', formData);
      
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
            .ihtar-no {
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
            <div class="subtitle">İHTARNAME</div>
            <div class="ihtar-no">İhtar No: ${formData.ihtarNo || '________________'}</div>
          </div>
          
          <div class="section">
            <div class="section-title">İhtar Bilgileri</div>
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
            <div class="section-title">İhtar Eden Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Adı Soyadı:</div>
                <div class="value">${formData.ihtarEden || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvanı:</div>
                <div class="value">${formData.ihtarEdenUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.ihtarEdenTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.ihtarEdenTelefon || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Adresi:</div>
              <div class="value textarea">${formData.ihtarEdenAdres || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">İhtar Alan Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Adı Soyadı:</div>
                <div class="value">${formData.ihtarAlan || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvanı:</div>
                <div class="value">${formData.ihtarAlanUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.ihtarAlanTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.ihtarAlanTelefon || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Adresi:</div>
              <div class="value textarea">${formData.ihtarAlanAdres || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">İhtar Bilgileri</div>
            <div class="field full-width">
              <div class="label">İhtar Sebebi:</div>
              <div class="value textarea">${formData.ihtarSebebi || '________________________________________________'}</div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">Kanun Maddesi:</div>
                <div class="value">${formData.kanunMaddesi || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Son Tarih:</div>
                <div class="value">${formData.sonTarih || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Açıklama:</div>
              <div class="value textarea">${formData.aciklama || '________________________________________________'}</div>
            </div>
          </div>

          <div class="signature">
            <div class="signature-line"></div>
            <div class="signature-text">İHTAR EDEN İMZASI</div>
          </div>
        </body>
        </html>
      `;

      await Print.printAsync({
        html: htmlContent,
        orientation: 'portrait'
      });

      Alert.alert('Başarılı', 'İhtarname yazıcıdan gönderildi.');
    } catch (error) {
      console.error('Print error:', error);
      Alert.alert('Hata', 'Yazdırma işlemi başarısız: ' + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>İhtarname</Text>
        <Text style={styles.subtitle}>Mudanya Belediyesi</Text>
      </View>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İhtar Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>İhtar No</Text>
                <TextInput
                  style={styles.input}
                  value={formData.ihtarNo}
                  onChangeText={(value) => handleInputChange('ihtarNo', value)}
                  placeholder="İhtar numarasını giriniz"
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
                  placeholder="İhtarın yapıldığı yer"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İhtar Eden Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Adı Soyadı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.ihtarEden}
                  onChangeText={(value) => handleInputChange('ihtarEden', value)}
                  placeholder="İhtar eden adı soyadı"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvanı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.ihtarEdenUnvan}
                  onChangeText={(value) => handleInputChange('ihtarEdenUnvan', value)}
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
                  value={formData.ihtarEdenTCKN}
                  onChangeText={(value) => handleInputChange('ihtarEdenTCKN', value)}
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
                  value={formData.ihtarEdenTelefon}
                  onChangeText={(value) => handleInputChange('ihtarEdenTelefon', value)}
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
                value={formData.ihtarEdenAdres}
                onChangeText={(value) => handleInputChange('ihtarEdenAdres', value)}
                placeholder="İhtar eden adresi"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İhtar Alan Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Adı Soyadı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.ihtarAlan}
                  onChangeText={(value) => handleInputChange('ihtarAlan', value)}
                  placeholder="İhtar alan adı soyadı"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvanı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.ihtarAlanUnvan}
                  onChangeText={(value) => handleInputChange('ihtarAlanUnvan', value)}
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
                  value={formData.ihtarAlanTCKN}
                  onChangeText={(value) => handleInputChange('ihtarAlanTCKN', value)}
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
                  value={formData.ihtarAlanTelefon}
                  onChangeText={(value) => handleInputChange('ihtarAlanTelefon', value)}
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
                value={formData.ihtarAlanAdres}
                onChangeText={(value) => handleInputChange('ihtarAlanAdres', value)}
                placeholder="İhtar alan adresi"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İhtar Bilgileri</Text>
            
            <View style={styles.fieldFull}>
              <Text style={styles.label}>İhtar Sebebi</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.ihtarSebebi}
                onChangeText={(value) => handleInputChange('ihtarSebebi', value)}
                placeholder="İhtar sebebi"
                multiline
                numberOfLines={3}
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
                  placeholder="İlgili kanun maddesi"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Son Tarih</Text>
                <TextInput
                  style={styles.input}
                  value={formData.sonTarih}
                  onChangeText={(value) => handleInputChange('sonTarih', value)}
                  placeholder="GG.AA.YYYY"
                  autoCorrect={false}
                />
              </View>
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
    backgroundColor: '#ffc107',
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
    borderColor: '#ffc107',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffc107',
    marginBottom: 15,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#ffc107',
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
    backgroundColor: '#ffc107',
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
