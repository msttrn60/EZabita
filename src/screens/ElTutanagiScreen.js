import React, { useState, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, Modal, Platform, KeyboardAvoidingView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../config/supabase';
import { uploadFileToSupabase } from '../utils/storageHelper';

export default function ElTutanagiScreen({ navigation, user, route }) {
  const [formData, setFormData] = useState({
    tutanakNo: '',
    tarih: '',
    saat: '',
    yer: '',
    elKoyan: '',
    elKoyanUnvan: '',
    elKoyanTCKN: '',
    elKoyanAdres: '',
    elKoyanTelefon: '',
    elAlan: '',
    elAlanUnvan: '',
    elAlanTCKN: '',
    elAlanAdres: '',
    elAlanTelefon: '',
    elSebebi: '',
    kanunMaddesi: '',
    aciklama: '',
    ekler: []
  });
  const { recordToEdit } = route.params || {}; // Düzenlenecek kayıt

  const [seriNo, setSeriNo] = useState('');

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'El Tutanağı');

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

      const formattedNo = `${prefix}${nextSequence.toString().padStart(6, '0')}`;
      setSeriNo(formattedNo);
    } catch (error) {
      console.error("Seri no yükleme hatası:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (recordToEdit) {
        // Mevcut kaydı düzenleme
        setSeriNo(recordToEdit.seri_no);
        setFormData({
          tutanakNo: recordToEdit.detaylar?.tutanakNo || '',
          tarih: recordToEdit.detaylar?.tarih || '',
          saat: recordToEdit.detaylar?.saat || '',
          yer: recordToEdit.detaylar?.yer || '',
          elKoyan: recordToEdit.detaylar?.elKoyan || recordToEdit.adi_soyadi || '',
          elKoyanUnvan: recordToEdit.detaylar?.elKoyanUnvan || '',
          elKoyanTCKN: recordToEdit.detaylar?.elKoyanTCKN || '',
          elKoyanAdres: recordToEdit.detaylar?.elKoyanAdres || '',
          elKoyanTelefon: recordToEdit.detaylar?.elKoyanTelefon || '',
          elAlan: recordToEdit.detaylar?.elAlan || '',
          elAlanUnvan: recordToEdit.detaylar?.elAlanUnvan || '',
          elAlanTCKN: recordToEdit.detaylar?.elAlanTCKN || '',
          elAlanAdres: recordToEdit.detaylar?.elAlanAdres || '',
          elAlanTelefon: recordToEdit.detaylar?.elAlanTelefon || '',
          elSebebi: recordToEdit.detaylar?.elSebebi || '',
          kanunMaddesi: recordToEdit.detaylar?.kanunMaddesi || '',
          aciklama: recordToEdit.detaylar?.aciklama || '',
          ekler: recordToEdit.detaylar?.ekler || []
        });
      } else {
        // Yeni kayıt oluşturma
        sonSeriNoGetir();
        setFormData({
          tutanakNo: '', tarih: '', saat: '', yer: '', elKoyan: '', elKoyanUnvan: '', elKoyanTCKN: '', elKoyanAdres: '', elKoyanTelefon: '',
          elAlan: '', elAlanUnvan: '', elAlanTCKN: '', elAlanAdres: '', elAlanTelefon: '',
          elSebebi: '', kanunMaddesi: '', aciklama: '', ekler: []
        });
      }
    }, [sonSeriNoGetir, recordToEdit])
  );
  const [metinBelgesi, setMetinBelgesi] = useState('');
  const [metinModalVisible, setMetinModalVisible] = useState(false);
  const [yeniEk, setYeniEk] = useState('');

  const handleAddEk = () => {
    if (yeniEk.trim()) {
      setFormData(prev => ({ ...prev, ekler: [...(prev.ekler || []), yeniEk.trim()] }));
      setYeniEk('');
    }
  };

  const handleRemoveEk = (index) => {
    setFormData(prev => {
      const newEkler = [...(prev.ekler || [])];
      newEkler.splice(index, 1);
      return { ...prev, ekler: newEkler };
    });
  };

  const handleInputChange = (field, value) => {
    console.log(`Field changed: ${field}, Value: ${value}`);
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePrint = async () => {
    try {
      console.log('Printing el tutanak with data:', formData, 'Seri No:', seriNo);

      // Eski PDF ve önizleme resmini silme (sadece düzenleme modunda)
      if (recordToEdit && recordToEdit.pdf_uri) {
        const oldPdfPath = recordToEdit.pdf_uri.split('tutanaklar/')[1];
        if (oldPdfPath) {
          const { error: deletePdfError } = await supabase.storage.from('tutanaklar').remove([oldPdfPath]);
          if (deletePdfError) console.warn("Eski PDF silinirken hata oluştu:", deletePdfError.message);
        }
      }
      if (recordToEdit && recordToEdit.onizleme_resmi) {
        const oldThumbnailPath = recordToEdit.onizleme_resmi.split('tutanaklar/')[1];
        if (oldThumbnailPath) {
          const { error: deleteThumbnailError } = await supabase.storage.from('tutanaklar').remove([oldThumbnailPath]);
          if (deleteThumbnailError) console.warn("Eski önizleme resmi silinirken hata oluştu:", deleteThumbnailError.message);
        }
      }
      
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
            <div class="subtitle">EL TUTANAĞI</div>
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
            <div class="section-title">El Koyan Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Adı Soyadı:</div>
                <div class="value">${formData.elKoyan || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvanı:</div>
                <div class="value">${formData.elKoyanUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.elKoyanTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.elKoyanTelefon || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Adresi:</div>
              <div class="value textarea">${formData.elKoyanAdres || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">El Alan Bilgileri</div>
            <div class="row">
              <div class="field">
                <div class="label">Adı Soyadı:</div>
                <div class="value">${formData.elAlan || '________________________________________________'}</div>
              </div>
              <div class="field">
                <div class="label">Unvanı:</div>
                <div class="value">${formData.elAlanUnvan || '________________'}</div>
              </div>
            </div>
            <div class="row">
              <div class="field">
                <div class="label">TCKN:</div>
                <div class="value">${formData.elAlanTCKN || '________________'}</div>
              </div>
              <div class="field">
                <div class="label">Telefon:</div>
                <div class="value">${formData.elAlanTelefon || '________________'}</div>
              </div>
            </div>
            <div class="field full-width">
              <div class="label">Adresi:</div>
              <div class="value textarea">${formData.elAlanAdres || '________________________________________________'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">El Bilgileri</div>
            <div class="field full-width">
              <div class="label">El Sebebi:</div>
              <div class="value textarea">${formData.elSebebi || '________________________________________________'}</div>
            </div>
            <div class="field full-width">
              <div class="label">Kanun Maddesi:</div>
              <div class="value">${formData.kanunMaddesi || '________________'}</div>
            </div>
            <div class="field full-width">
              <div class="label">Açıklama:</div>
              <div class="value textarea">${formData.aciklama || '________________________________________________'}</div>
            </div>
            ${formData.ekler && formData.ekler.length > 0 ? `
            <div class="field full-width" style="margin-top: 15px;">
              <div class="label" style="margin-bottom: 5px;">Ek:</div>
              ${formData.ekler.map((ek, index) => `<div style="font-size: 12px; margin-bottom: 3px; padding-left: 10px; font-weight: bold;">${index + 1}) ${ek}</div>`).join('')}
            </div>
            ` : ''}
          </div>

          <div style="margin-top: 80px; display: flex; justify-content: space-around; text-align: center;">
            <div>
              <div style="font-weight: bold; font-size: 12px; margin-bottom: 40px;">EL ALAN</div>
              <div style="font-size: 12px; margin-top: 2px;">İmza</div>
              <div style="font-weight: bold; font-size: 12px; margin-top: 5px;">${formData.elAlan || ''}</div>
            </div>
            <div>
              <div style="font-weight: bold; font-size: 12px; margin-bottom: 40px;">EL KOYAN</div>
              <div style="font-size: 12px; margin-top: 2px;">İmza</div>
              <div style="font-weight: bold; font-size: 12px; margin-top: 5px;">${formData.elKoyan || ''}</div>
            </div>
          </div>
        </body>
        </html>
      `;

      // 1. PDF Oluştur
      const { uri } = await Print.printToFileAsync({ html: htmlContent });

      // 2. Supabase Storage'a Yükle
      const dosyaAdi = `ElTutanagi_${seriNo.replace(/\//g, '_')}_${Date.now()}.pdf`;
      const pdfUrl = await uploadFileToSupabase(
        'tutanaklar',
        dosyaAdi,
        uri,
        'application/pdf'
      );

      // 3. Supabase'e Kaydet
      const yeniKayit = {
        seri_no: seriNo,
        turu: 'El Tutanağı',
        adi_soyadi: formData.elKoyan,
        tarih: new Date().toLocaleDateString('tr-TR'),
        pdf_uri: pdfUrl,
        yazan_kullanici: user?.username,
        detaylar: formData
      };

      if (recordToEdit) {
        // Mevcut kaydı güncelle
        const { error: updateError } = await supabase
          .from('tutanaklar')
          .update(yeniKayit)
          .eq('id', recordToEdit.id);
        if (updateError) throw updateError;
        Alert.alert("Başarılı", `Tutanak güncellendi. Seri No: ${seriNo}`);
      } else {
        // Yeni kayıt ekle
        const { error: insertError } = await supabase.from('tutanaklar').insert([yeniKayit]);
        if (insertError) throw insertError;
        Alert.alert("Başarılı", `Tutanak bulut veritabanına kaydedildi. Seri No: ${seriNo}`);
      }
      
      // Kayıt veya güncelleme sonrası Yazılan Cezalar ekranına geri dön
      navigation.reset({ index: 1, routes: [{ name: 'Home' }, { name: 'YazilanCezalar' }] });

      Alert.alert("Başarılı", "Tutanak sisteme kaydedildi.");
      // Paylaşma işlemi sadece mobilde
      if (Platform.OS !== 'web') {
        await Sharing.shareAsync(uri);
      }
      
    } catch (error) {
      Alert.alert("Hata", "İşlem başarısız: " + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>El Tutanağı</Text>
        <Text style={styles.subtitle}>Mudanya Belediyesi</Text>
        <View style={styles.seriNoBox}>
          <Text style={styles.seriNoLabel}>SERİ NO:</Text>
          <View style={styles.seriNoStacked}>
            <Text style={styles.seriNoText}>{`${seriNo.split('/')[0] || new Date().getFullYear()}/`}</Text>
            <Text style={styles.seriNoText}>{`${seriNo.split('/')[1] || '000000'}`}</Text>
          </View>
        </View>
      </View>
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.formContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tutanak Bilgileri</Text>
            
            <View style={styles.row}>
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
                  placeholder="El konulduğu yer"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>El Koyan Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Adı Soyadı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.elKoyan}
                  onChangeText={(value) => handleInputChange('elKoyan', value)}
                  placeholder="El koyan adı soyadı"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvanı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.elKoyanUnvan}
                  onChangeText={(value) => handleInputChange('elKoyanUnvan', value)}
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
                  value={formData.elKoyanTCKN}
                  onChangeText={(value) => handleInputChange('elKoyanTCKN', value)}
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
                  value={formData.elKoyanTelefon}
                  onChangeText={(value) => handleInputChange('elKoyanTelefon', value)}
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
                value={formData.elKoyanAdres}
                onChangeText={(value) => handleInputChange('elKoyanAdres', value)}
                placeholder="El koyan adresi"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>El Alan Bilgileri</Text>
            
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.label}>Adı Soyadı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.elAlan}
                  onChangeText={(value) => handleInputChange('elAlan', value)}
                  placeholder="El alan adı soyadı"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Unvanı</Text>
                <TextInput
                  style={styles.input}
                  value={formData.elAlanUnvan}
                  onChangeText={(value) => handleInputChange('elAlanUnvan', value)}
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
                  value={formData.elAlanTCKN}
                  onChangeText={(value) => handleInputChange('elAlanTCKN', value)}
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
                  value={formData.elAlanTelefon}
                  onChangeText={(value) => handleInputChange('elAlanTelefon', value)}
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
                value={formData.elAlanAdres}
                onChangeText={(value) => handleInputChange('elAlanAdres', value)}
                placeholder="El alan adresi"
                multiline
                numberOfLines={3}
                autoCorrect={false}
                />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>El Bilgileri</Text>
            
            <View style={styles.fieldFull}>
              <Text style={styles.label}>El Sebebi</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.elSebebi}
                onChangeText={(value) => handleInputChange('elSebebi', value)}
                placeholder="El konulma sebebi"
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

            <View style={[styles.fieldFull, { marginTop: 15 }]}>
              <Text style={styles.label}>Ekler (Opsiyonel)</Text>
              
              {(formData.ekler || []).map((ek, index) => (
                <View key={index} style={styles.ekRow}>
                  <Text style={styles.ekText}>{index + 1}) {ek}</Text>
                  <TouchableOpacity onPress={() => handleRemoveEk(index)} style={styles.ekDeleteBtn}>
                    <MaterialCommunityIcons name="delete" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.ekInputRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginRight: 10 }]}
                  value={yeniEk}
                  onChangeText={setYeniEk}
                  placeholder="Örn: Resimler, Videolar"
                  autoCorrect={false}
                />
                <TouchableOpacity style={styles.ekAddBtn} onPress={handleAddEk}>
                  <Text style={styles.ekAddBtnText}>Ekle</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.printButton} onPress={handlePrint}>
            <MaterialCommunityIcons name="printer" size={24} color="white" />
            <Text style={styles.printButtonText}>Yazdır</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.metinButton} onPress={() => setMetinModalVisible(true)}>
            <MaterialCommunityIcons name="text-box-plus" size={24} color="white" />
            <Text style={styles.printButtonText}>Metin Belgesi</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
      
      <Modal
        animationType="slide"
        transparent={false}
        visible={metinModalVisible}
        onRequestClose={() => setMetinModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Metin Belgesi</Text>
              <TouchableOpacity 
                style={styles.closeButton} 
                onPress={() => setMetinModalVisible(false)}
              >
                <MaterialCommunityIcons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.metinInput}
              value={metinBelgesi}
              onChangeText={setMetinBelgesi}
              placeholder="Buraya metin belgenizi yazın..."
              multiline
              textAlignVertical="top"
              autoCorrect={false}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButton} 
                onPress={() => setMetinModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#fd7e14',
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
  seriNoBox: { 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: '#e1f5fe',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#b3e5fc',
    marginTop: 15,
  },
  seriNoStacked: { alignItems: 'center', minWidth: 100 },
  seriNoText: { fontSize: 15, fontWeight: '700', color: '#103d7d', textAlign: 'center', lineHeight: 16 },
  seriNoLabel: { fontSize: 12, fontWeight: 'bold', color: '#dc2626', marginBottom: 4 },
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
    borderColor: '#fd7e14',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fd7e14',
    marginBottom: 15,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#fd7e14',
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
  ekRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 8, marginBottom: 8 },
  ekText: { fontSize: 14, color: '#333', flex: 1, fontWeight: '500' },
  ekDeleteBtn: { padding: 4 },
  ekInputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  ekAddBtn: { backgroundColor: '#fd7e14', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, justifyContent: 'center' },
  ekAddBtnText: { color: '#fff', fontWeight: 'bold' },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fd7e14',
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
  metinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#28a745',
    padding: 18,
    borderRadius: 12,
    marginTop: 15,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  metinInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    fontSize: 14,
    backgroundColor: '#fff',
    color: '#333',
    height: 200,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
  },
  modalButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    minWidth: 80,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
