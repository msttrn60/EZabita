import React, { useState, memo, useCallback, useRef } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, Platform, Pressable, ActivityIndicator, Image, KeyboardAvoidingView, Keyboard } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset'; // Asset yüklemek için

// Veritabanı Importları
import { supabase } from '../config/supabase';

export default function TespitTutanagiScreen({ navigation, user, route }) {
  const [seriNo, setSeriNo] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [formData, setFormData] = useState({
    tutanakNo: '',
    tarih: '',
    saat: '',
    yer: '',
    tespitEden: '',
    durum: '',
    tespitEdenUnvan: '',
    tespitEdenTCKN: '',
    tespitEdenTelefon: '',
    tespitKonusu: '',
    tespitDetay: '',
    kanunMaddesi: '',
    aciklama: '',
    zabita1_ad: user?.firstName + ' ' + user?.lastName || '',
    zabita1_rutbe: user?.rank || '',
    zabita1_sicil: user?.sicil || '',
    zabita1_birim: 'Zabıta Müdürlüğü',
    zabita2_ad: '',
    zabita2_rutbe: '',
    zabita2_sicil: '',
    zabita2_birim: 'Zabıta Müdürlüğü',
    
  });
  const { recordToEdit } = route.params || {}; // Düzenlenecek kayıt

  const ChoiceDropdown = memo(({ label, value, placeholder, options, onChange, disabled = false }) => {
    const [open, setOpen] = useState(false);
    return (
      <View style={[styles.dropdownGroup, open && { zIndex: 999, elevation: 5 }]}>
        <Text style={styles.microLabel}>{label}</Text>
        <Pressable
          style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled]}
          onPress={() => {
            Keyboard.dismiss(); // Menü açıldığında klavyeyi kapat
            if (!disabled) {
              setOpen((prev) => !prev);
            }
          }}
        >
          <Text style={[styles.dropdownButtonText, !value && styles.dropdownPlaceholder]}>
            {value || placeholder}
          </Text>
          <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#103d7d" />
        </Pressable>
        {open ? (
          <View style={styles.dropdownList}>
            <ScrollView nestedScrollEnabled={true} style={styles.dropdownScroll} keyboardShouldPersistTaps="handled">
              {options.map((option, index) => (
                <Pressable
                  key={`${option}-${index}`}
                  style={styles.dropdownItem}
                  onPress={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                >
                <Text style={[styles.dropdownItemText, value === option && styles.dropdownItemSelectedText]}>{option}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>
    );
  });

  // En son kaydedilen seri no'yu getir
  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Tespit Tutanağı');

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

  const [logoBase64, setLogoBase64] = useState(null); // Logo Base64 state'i

  // Logo'yu Base64'e dönüştür
  useEffect(() => {
    const loadLogo = async () => {
      try {
        const asset = Asset.fromModule(require('../../mudanyabelediyelogo.png'));
        await asset.downloadAsync();
        const base64 = await FileSystem.readAsStringAsync(asset.localUri || asset.uri, { encoding: 'base64' });
        setLogoBase64(`data:${asset.type};base64,${base64}`);
      } catch (error) {
        console.error("Logo yüklenirken hata oluştu:", error);
      }
    };
    loadLogo();
  }, []);
  // Ekran her odaklandığında seri no ve formu tazele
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
          tespitEden: recordToEdit.detaylar?.tespitEden || recordToEdit.adi_soyadi || '',
          tespitEdenUnvan: recordToEdit.detaylar?.tespitEdenUnvan || '',
          tespitEdenTCKN: recordToEdit.detaylar?.tespitEdenTCKN || '',
          tespitEdenTelefon: recordToEdit.detaylar?.tespitEdenTelefon || '',
          tespitKonusu: recordToEdit.detaylar?.tespitKonusu || '',
          tespitDetay: recordToEdit.detaylar?.tespitDetay || '',
          kanunMaddesi: recordToEdit.detaylar?.kanunMaddesi || '',
          durum: recordToEdit.detaylar?.durum || '', 
          aciklama: recordToEdit.detaylar?.aciklama || '',
          zabita1_ad: recordToEdit.detaylar?.zabita1_ad || user ? (user.firstName + ' ' + user.lastName) : '',
          zabita1_rutbe: recordToEdit.detaylar?.zabita1_rutbe || user?.rank || '',
          zabita1_sicil: recordToEdit.detaylar?.zabita1_sicil || user?.sicil || '',
          zabita1_birim: recordToEdit.detaylar?.zabita1_birim || 'Zabıta Müdürlüğü',
          zabita2_ad: recordToEdit.detaylar?.zabita2_ad || '',
          zabita2_rutbe: recordToEdit.detaylar?.zabita2_rutbe || '',
          zabita2_sicil: recordToEdit.detaylar?.zabita2_sicil || '',
          zabita2_birim: recordToEdit.detaylar?.zabita2_birim || 'Zabıta Müdürlüğü',
        });
      } else {
        // Yeni kayıt oluşturma
        sonSeriNoGetir(); // Seri no'yu tazele
        setFormData({
          tutanakNo: '',
          tarih: new Date().toLocaleDateString('tr-TR'),
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          yer: '', tespitEden: '', tespitEdenUnvan: '', tespitEdenTCKN: '', tespitEdenTelefon: '',
          tespitKonusu: '', tespitDetay: '', kanunMaddesi: '', durum: '', aciklama: '',
          zabita1_ad: user ? (user.firstName + ' ' + user.lastName) : '',
          zabita1_rutbe: user?.rank || '', zabita1_sicil: user?.sicil || '', zabita1_birim: 'Zabıta Müdürlüğü',
          zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: 'Zabıta Müdürlüğü',
        });
      }
    }, [sonSeriNoGetir, user, recordToEdit])
  );

  const handleInputChange = (field, value) => {
    console.log(`Field changed: ${field}, Value: ${value}`);
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }



  const handlePrint = async () => {
    try {
      setYukleniyor(true);

      // 1. İnternet Bağlantı Kontrolü
      try {
        const { error: netTest } = await supabase.from('users').select('id').limit(1);
        if (netTest) throw new Error('offline');
      } catch (e) {
        Alert.alert("Hata", "İnternet bağlantınızı kontrol edin.");
        setYukleniyor(false);
        return;
      }

      // 2. Seri No Çakışma Kontrolü
      const currentYearForNo = new Date().getFullYear();
      const prefixForNo = `${currentYearForNo}/`;
      const { data: seriData } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Tespit Tutanağı')
        .ilike('seri_no', `${prefixForNo}%`);

      let nextSequence = 1;
      if (seriData && seriData.length > 0) {
        const sequences = seriData
          .map(doc => doc.seri_no)
          .map(no => parseInt(no.split('/')[1]) || 0);
        nextSequence = Math.max(...sequences) + 1;
      }
      const finalSeriNo = `${prefixForNo}${nextSequence.toString().padStart(6, '0')}`;
      
      const zabitaRows = [1, 2].map(i => {
        // Sadece 2 zabıta görevlisi için döngü
        const ad = formData[`zabita${i}_ad`] || '';
        const rutbe = formData[`zabita${i}_rutbe`] || '';
        const sicil = formData[`zabita${i}_sicil`] || '';
        const birim = formData[`zabita${i}_birim`] || 'Zabıta Müdürlüğü';

        if (!ad.trim() && !rutbe.trim() && !sicil.trim()) {
          return ''; // Boş zabıta satırlarını atla
        }
        return `<tr><td>${escapeHtml(ad)}</td><td>${escapeHtml(rutbe)} - ${escapeHtml(sicil)}</td></tr>`;
      }).join('');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            body { font-family: Arial, sans-serif; font-size: 10pt; line-height: 1.3; margin: 0; padding: 0; }
            .sheet { border: 2px solid #000; padding: 10px; height: 270mm; position: relative; }
            .header { display: flex; align-items: center; padding-bottom: 10px; border-bottom: 2px solid #000; margin-bottom: 10px; }
            .header-left { width: 20%; text-align: center; }
            .header-center { width: 60%; text-align: center; font-weight: bold; }
            .header-center div { font-size: 13px; line-height: 1.2; }
            .seri-no { border: 2px solid #000; padding: 5px 10px; text-align: center; background: #e1f5fe; }
            .section-title { background: #f2f2f2; text-align: center; font-weight: bold; padding: 5px; border: 2px solid #000; margin: 10px 0; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 5px; }
            table, th, td { border: 1.5px solid #000; }
            td { padding: 6px; vertical-align: top; }
            .label { font-weight: bold; background: #fafafa; width: 30%; }
            .footer-sig { display: flex; justify-content: space-between; margin-top: 20px; }
            .sig-box { width: 45%; text-align: center; }
            .sig-line { border-top: 2px solid #000; margin-top: 40px; padding-top: 5px; font-weight: bold; }
            .header-logo { max-width: 55px; max-height: 55px; margin: 0 auto; display: block; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header">
              <div class="header-left">
                ${logoBase64 ? `<img src="${logoBase64}" class="header-logo" />` : ''}
              </div>
              <div class="header-center">
                <div>T.C.</div>
                <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
                <div>ZABITA MÜDÜRLÜĞÜ</div>
              </div>
              <div class="seri-no">
                <div style="font-size:8pt; color:red; font-weight:bold">SERİ NO</div>
                <div>${finalSeriNo}</div>
              </div>
            </div>
            
            <div class="section-title">TESPİT TUTANAĞI</div>

          <div class="section">
            <div class="section-title">Tespit Bilgileri</div>
            <table>
              <tr><td class="label">Tarih / Saat</td><td>${escapeHtml(formData.tarih)} - ${escapeHtml(formData.saat)}</td></tr>
              <tr><td class="label">Tespitin Yapıldığı Yer</td><td>${escapeHtml(formData.yer)}</td></tr>
            </table>

            <div class="section-title">Tespit Eden Kişi Bilgileri</div>
            <table>
              <tr><td class="label">Adı Soyadı</td><td>${escapeHtml(formData.tespitEden)}</td></tr>
              <tr><td class="label">T.C. Kimlik No</td><td>${escapeHtml(formData.tespitEdenTCKN)}</td></tr>
              <tr><td class="label">Unvanı / Telefon</td><td>${escapeHtml(formData.tespitEdenUnvan)} / ${escapeHtml(formData.tespitEdenTelefon)}</td></tr>
            </table>

            <div class="section-title">Tespit Edilen Hususlar</div>
            <table>
              <tr><td class="label">Tespit Konusu</td><td>${escapeHtml(formData.tespitKonusu)}</td></tr>
              <tr><td class="label">Tespit Detayı</td><td style="min-height:100px">${escapeHtml(formData.tespitDetay)}</td></tr>
              <tr><td class="label">Kanun Maddesi / Durum</td><td>${escapeHtml(formData.kanunMaddesi)} / ${escapeHtml(formData.durum)}</td></tr>
              <tr><td class="label">Genel Açıklama</td><td>${escapeHtml(formData.aciklama)}</td></tr>
            </table>

            <div class="section-title">İşlemi Yapan Belediye Zabıta Görevlileri</div>
            <table>
              <tr><th style="width:50%">Adı Soyadı</th><th>Rütbesi - Sicili</th></tr>
              ${zabitaRows}
            </table>

            <div class="footer-sig">
              <div class="sig-box">
                <div>Tespit Edilen / İlgili</div>
                <div class="sig-line">İmza</div>
              </div>
              <div class="sig-box">
                <div>Belediye Zabıta Görevlileri</div>
                <div class="sig-line">Mühür / Kaşe / İmza</div>
              </div>
            </div>
          </div>
        </body>
        </html>
      `;

      // 1. PDF Oluştur
      const { uri } = await Print.printToFileAsync({ html: htmlContent });

      // 2. Supabase Storage'a Yükle
      const dosyaAdi = `Tespit_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`;
      const pdfFormData = new FormData();
      pdfFormData.append('file', {
        uri: uri,
        name: dosyaAdi,
        type: 'application/pdf',
      });

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('tutanaklar')
        .upload(dosyaAdi, pdfFormData);

      if (uploadError) throw uploadError;

      const { data: { publicUrl: pdfUrl } } = supabase.storage
        .from('tutanaklar')
        .getPublicUrl(dosyaAdi);

      // 3. Veritabanına Kaydet
      const yeniKayit = {
        seri_no: finalSeriNo,
        turu: 'Tespit Tutanağı',
        adi_soyadi: formData.tespitEden,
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
        Alert.alert("Başarılı", `Tutanak güncellendi. Seri No: ${finalSeriNo}`);
      } else {
        // Yeni kayıt ekle
        const { error: insertError } = await supabase.from('tutanaklar').insert([yeniKayit]);
        if (insertError) throw insertError;
        Alert.alert("Başarılı", `Tutanak bulut veritabanına kaydedildi. Seri No: ${finalSeriNo}`);
      }
      
      setSeriNo(finalSeriNo);
      
      // Kayıt veya güncelleme sonrası Yazılan Cezalar ekranına geri dön
      navigation.navigate('YazilanCezalar');

      Alert.alert("Başarılı", "Tutanak sisteme kaydedildi.");
      // Paylaşma işlemi sadece mobilde
      if (Platform.OS !== 'web') {
        await Sharing.shareAsync(uri);
      }
      
    } catch (error) {
      Alert.alert("Hata", "İşlem başarısız: " + error.message);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <ScrollView style={styles.verticalScroll} contentContainerStyle={styles.screenScrollContent} keyboardShouldPersistTaps="handled" nestedScrollEnabled={true}>
        <View style={styles.formContainer}>
          {/* BAŞLIK */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Image 
                source={require('../../mudanyabelediyelogo.png')} 
                style={{ width: 55, height: 55 }} 
                resizeMode="contain" 
              />
            </View>
            <View style={styles.headerCenter}>
              <Text style={styles.unifiedHeaderStyle}>T.C.</Text>
              <Text style={styles.unifiedHeaderStyle}>MUDANYA BELEDİYE BAŞKANLIĞI</Text>
              <Text style={styles.unifiedHeaderStyle}>ZABITA MÜDÜRLÜĞÜ</Text>
            </View>
            <View style={styles.seriNoBox}>
              <Text style={styles.seriNoLabel}>SERİ NO:</Text>
              <View style={styles.seriNoStacked}>
                <Text style={styles.seriNoText}>{(seriNo || '').split('/')[0] || ''}/</Text>
                <Text style={styles.seriNoText}>{(seriNo || '').split('/')[1] || ''}</Text>
              </View>
            </View>
          </View>
          <View style={styles.subHeader}><Text style={styles.boldText}>TESPİT TUTANAĞI</Text></View>
          {/* TUTANAK BİLGİLERİ (YENİ YERİ) */}
          <View style={styles.subHeader}><Text style={styles.boldText}>Tutanak Bilgileri</Text></View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tarih</Text><TextInput style={styles.input} value={formData.tarih} onChangeText={(v) => handleInputChange('tarih', v)} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Saat</Text><TextInput style={styles.input} value={formData.saat} onChangeText={(v) => handleInputChange('saat', v)} /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tespitin Yapıldığı Yer</Text><TextInput style={styles.input} value={formData.yer} onChangeText={(v) => handleInputChange('yer', v)} /></View>
          </View>

          {/* TESPİT EDEN BİLGİLERİ (YENİ YERİ) */}
          <View style={styles.subHeader}><Text style={styles.boldText}>Tespit Eden Kişi Bilgileri</Text></View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 2 }]}><Text style={styles.label}>Adı Soyadı</Text><TextInput style={styles.input} value={formData.tespitEden} onChangeText={(v) => handleInputChange('tespitEden', v)} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>T.C. Kimlik No</Text><TextInput style={styles.input} value={formData.tespitEdenTCKN} onChangeText={(v) => handleInputChange('tespitEdenTCKN', v)} keyboardType="numeric" maxLength={11} /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Unvanı</Text><TextInput style={styles.input} value={formData.tespitEdenUnvan} onChangeText={(v) => handleInputChange('tespitEdenUnvan', v)} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Telefon</Text><TextInput style={styles.input} value={formData.tespitEdenTelefon} onChangeText={(v) => handleInputChange('tespitEdenTelefon', v)} keyboardType="phone-pad" /></View>
          </View>

          {/* TESPİT DETAYLARI */}
          <View style={styles.subHeader}><Text style={styles.boldText}>Tespit Edilen Hususlar</Text></View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tespit Konusu</Text><TextInput style={styles.input} value={formData.tespitKonusu} onChangeText={(v) => handleInputChange('tespitKonusu', v)} /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tespit Detayı</Text><TextInput style={[styles.input, { height: 80 }]} multiline value={formData.tespitDetay} onChangeText={(v) => handleInputChange('tespitDetay', v)} /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Kanun Maddesi</Text><TextInput style={styles.input} value={formData.kanunMaddesi} onChangeText={(v) => handleInputChange('kanunMaddesi', v)} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Durum</Text><TextInput style={styles.input} value={formData.durum} onChangeText={(v) => handleInputChange('durum', v)} /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Genel Açıklama</Text><TextInput style={[styles.input, { height: 60 }]} multiline value={formData.aciklama} onChangeText={(v) => handleInputChange('aciklama', v)} /></View>
          </View>

          {/* İMZA VE AÇIKLAMA */}
          <View style={[styles.row, { borderBottomWidth: 1 }]}>
            <View style={{ flex: 1.2, borderRightWidth: 1, alignItems: 'center', padding: 5, paddingTop: 10 }}>
              <Text style={{ fontSize: 11, textAlign: 'center' }}>Tespit Edilen / İlgili İmzası</Text>
            </View>
            <View style={{ flex: 2.8 }}>
              <View style={{ padding: 5, borderBottomWidth: 1, backgroundColor: '#f2f2f2', alignItems: 'center' }}><Text style={styles.boldText}>Ek Açıklama</Text></View>
              <View style={{ height: 80, padding: 5 }}><TextInput multiline style={{flex:1, textAlignVertical:'top'}} value={formData.aciklama} onChangeText={(v)=>handleInputChange('aciklama',v)} /></View>
            </View>
          </View>

          {/* GÖREVLİ TABLOSU */}
          <View style={styles.subHeader}><Text style={styles.boldText}>İşlemi Yapan Belediye Zabıta Görevlileri</Text></View>
          {[1, 2].map((i) => (
            <View key={i} style={styles.row}>
              <View style={[styles.cell, {flex:1.5}]}><Text style={styles.microLabel}>Adı Soyadı</Text><TextInput style={[styles.input, i === 1 && { backgroundColor: '#f0f0f0' }]} value={formData[`zabita${i}_ad`]} onChangeText={(v) => handleInputChange(`zabita${i}_ad`, v)} editable={i !== 1} /></View>
              <View style={[styles.cell, {flex:1.2}]}><ChoiceDropdown label="Rütbesi" value={formData[`zabita${i}_rutbe`]} placeholder="Seç..." options={['Zabıta Müdürü', 'Zabıta Amiri', 'Zabıta Komiseri', 'Zabıta Memuru', 'Memur', 'Kamu Personeli']} onChange={(val) => handleInputChange(`zabita${i}_rutbe`, val)} disabled={i === 1} /></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>Sicil</Text><TextInput style={[styles.input, i === 1 && { backgroundColor: '#f0f0f0' }]} value={formData[`zabita${i}_sicil`]} onChangeText={(v) => handleInputChange(`zabita${i}_sicil`, v)} editable={i !== 1} /></View>
              <View style={[styles.cell, {flex:1.2}]}><Text style={styles.microLabel}>Birim</Text><TextInput style={[styles.input, i === 1 && { backgroundColor: '#f0f0f0' }]} value={formData[`zabita${i}_birim`]} onChangeText={(v) => handleInputChange(`zabita${i}_birim`, v)} editable={i !== 1} /></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>İmza</Text></View>
            </View>
          ))}
          <TouchableOpacity 
            style={[styles.saveButton, yukleniyor && { opacity: 0.7 }]} 
            onPress={handlePrint}
            disabled={yukleniyor}
          >
            {yukleniyor ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="content-save" size={24} color="white" />}
            <Text style={styles.buttonText}>{yukleniyor ? 'İŞLENİYOR...' : 'KAYDET VE YAZDIR'}</Text>
          </TouchableOpacity>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Yeni ve güncellenmiş stiller
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  verticalScroll: { flex: 1 },
  screenScrollContent: { flexGrow: 1, paddingBottom: 24 },
  formContainer: { width: '100%', maxWidth: 850, padding: 10, borderWidth: 1.5, borderColor: '#000', margin: 10, alignSelf: 'center', backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1 },
  headerCenter: { flex: 3, alignItems: 'center' },
  unifiedHeaderStyle: { fontSize: 15, fontWeight: 'bold', color: '#000', textAlign: 'center' },
  seriNoBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e1f5fe', // Çok açık mavi arka plan
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#b3e5fc', // Arka planla uyumlu açık mavi kenarlık
    marginRight: 10,
    alignSelf: 'center',
  },
  seriNoStacked: { alignItems: 'center', minWidth: 100 },
  seriNoText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#103d7d',
    textAlign: 'center',
    lineHeight: 16,
  },
  seriNoLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#dc2626', // Kırmızı
    marginBottom: 4,
    marginRight: 0,
  },
  subHeader: { backgroundColor: '#f2f2f2', borderBottomWidth: 1, borderTopWidth: 1, padding: 6, alignItems: 'center' },
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  cell: { padding: 5, borderRightWidth: 1, justifyContent: 'center' },
  label: { fontSize: 10, fontWeight: 'bold', marginBottom: 2, color: '#000' }, // Label rengi eklendi
  input: { fontSize: 12, padding: 5, backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', color: '#000' }, // Input rengi eklendi
  boldText: { fontSize: 11, fontWeight: 'bold' },
  saveButton: { backgroundColor: '#103d7d', flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 8, alignItems: 'center', alignSelf: 'center', marginTop: 20 },
  buttonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 16 },
  dropdownGroup: { width: '100%', position: 'relative' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', paddingHorizontal: 4, height: 35 },
  dropdownButtonText: { fontSize: 10, color: '#000', flex: 1 },
  dropdownList: { // Dropdown listesi için stil eklendi
    position: 'absolute', // Üst üste binmeyi sağlamak için
    top: '100%', // Butonun hemen altında başlar
    left: 0, right: 0, // Genişliği ayarlar
    backgroundColor: '#fff', // Arka plan rengi
    borderWidth: 1, borderColor: '#103d7d', // Kenarlık
    zIndex: 9999, // Diğer elemanların üzerinde görünmesini sağlar
    maxHeight: 250, // Maksimum yükseklik
    elevation: 10, // Android'de gölge
  },
  dropdownScroll: { // Dropdown scroll için stil eklendi
    flexGrow: 1, // İçeriğin tamamını kapsamasını sağlar
    maxHeight: 250, // ScrollView'in de maksimum yüksekliği
  },
  dropdownItem: { // Dropdown öğesi için stil eklendi
    padding: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  dropdownItemText: { fontSize: 12, color: '#000' },
  dropdownItemSelectedText: { color: '#103d7d', fontWeight: 'bold' },
  dropdownPlaceholder: { // Dropdown placeholder metni için stil eklendi
    color: '#999',
  },
  dropdownButtonDisabled: { // Devre dışı bırakılmış dropdown butonu için stil eklendi
    backgroundColor: '#f0f0f0',
  },
  microLabel: { fontSize: 9, textAlign: 'left', fontWeight: 'bold', color: '#555' },
  textArea: { height: 80, textAlignVertical: 'top' }, // TextArea stili eklendi
});
