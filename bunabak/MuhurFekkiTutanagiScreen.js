import React, { useState, useEffect, useCallback, useRef } from 'react';
import {  
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  Platform,
  Image,
  KeyboardAvoidingView,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import { supabase } from '../config/supabase';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { OfflineSyncService } from '../services/OfflineSyncService';
import { mudanyaLogoBase64 } from '../utils/logos';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { useFocusEffect } from '@react-navigation/native';
import { captureRef } from 'react-native-view-shot';

const escapeHtml = (unsafe) => {
  if (unsafe == null) return '';
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

export default function MuhurFekkiTutanagiScreen({ navigation, route }) {
  const { user } = route.params || {};
  const recordToEdit = route.params?.recordToEdit || null;
  const formRef = useRef();
  
  const [siraNo, setSiraNo] = useState('Oto.');
  const [kullanicilar, setKullanicilar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  // Form States
  const [muhurluIsletmeler, setMuhurluIsletmeler] = useState([]);
  const [seciliIsletmeRefId, setSeciliIsletmeRefId] = useState(null);
  
  const [isyeriUnvani, setIsyeriUnvani] = useState('');
  const [isyeriAdresi, setIsyeriAdresi] = useState('');
  const [sahibiAdiSoyadi, setSahibiAdiSoyadi] = useState('');
  
  const [sahibiTcKimlik, setSahibiTcKimlik] = useState('');
  const [vergiDairesi, setVergiDairesi] = useState('');
  const [vergiNo, setVergiNo] = useState('');
  
  const [kapatmaNedeni, setKapatmaNedeni] = useState('İşyeri açma ve çalışma ruhsatı olmadan faaliyet');
  const [kapatmaMakam, setKapatmaMakam] = useState('Mudanya Belediye Başkanlığı Zabıta Müdürlüğü');
  
  const [ilkMuhurTarihi, setIlkMuhurTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [ilkMuhurSaati, setIlkMuhurSaati] = useState('');
  const [ilkMuhurAdedi, setIlkMuhurAdedi] = useState('');
  const [kapatmaSuresi, setKapatmaSuresi] = useState('Süresiz');
  
  const [kontrolTarihi, setKontrolTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [kontrolSaati, setKontrolSaati] = useState(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
  const [sokenKisi, setSokenKisi] = useState('');
  
  const [islemTarihi, setIslemTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [ikinciMuhurAdedi, setIkinciMuhurAdedi] = useState('');
  const [muhurNumaralari, setMuhurNumaralari] = useState({});
  
  const [isyeriSahibiUnvan, setIsyeriSahibiUnvan] = useState('Sigortalı Çalışan');
  
  const [zabita1Ad, setZabita1Ad] = useState('');
  const [zabita1Sicil, setZabita1Sicil] = useState('');
  const [zabita1Rutbe, setZabita1Rutbe] = useState('');
  
  const [zabita2Ad, setZabita2Ad] = useState('');
  const [zabita2Sicil, setZabita2Sicil] = useState('');
  const [zabita2Rutbe, setZabita2Rutbe] = useState('');

  useFocusEffect(
    useCallback(() => {
      // Sadece ekran focuslandığında çalışır
    }, [])
  );

  useEffect(() => {
    if (recordToEdit) {
      setSiraNo(recordToEdit.seri_no || '');
      
      if (recordToEdit.detaylar) {
        setIsyeriUnvani(recordToEdit.detaylar.isyeriUnvani || '');
        setIsyeriAdresi(recordToEdit.detaylar.isyeriAdresi || '');
        setSahibiAdiSoyadi(recordToEdit.detaylar.sahibiAdiSoyadi || '');
        setSahibiTcKimlik(recordToEdit.detaylar.sahibiTcKimlik || '');
        setVergiDairesi(recordToEdit.detaylar.vergiDairesi || '');
        setVergiNo(recordToEdit.detaylar.vergiNo || '');
        setKapatmaNedeni(recordToEdit.detaylar.kapatmaNedeni || 'İşyeri açma ve çalışma ruhsatı olmadan faaliyet');
        setKapatmaMakam(recordToEdit.detaylar.kapatmaMakam || 'Mudanya Belediye Başkanlığı Zabıta Müdürlüğü');
        
        setIlkMuhurTarihi(recordToEdit.detaylar.ilkMuhurTarihi || '');
        setIlkMuhurSaati(recordToEdit.detaylar.ilkMuhurSaati || '');
        setIlkMuhurAdedi(recordToEdit.detaylar.ilkMuhurAdedi || '');
        setKapatmaSuresi(recordToEdit.detaylar.kapatmaSuresi || 'Süresiz');
        
        setKontrolTarihi(recordToEdit.detaylar.kontrolTarihi || new Date().toLocaleDateString('tr-TR'));
        setKontrolSaati(recordToEdit.detaylar.kontrolSaati || new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
        setSokenKisi(recordToEdit.detaylar.sokenKisi || '');
        
        setIslemTarihi(recordToEdit.detaylar.islemTarihi || new Date().toLocaleDateString('tr-TR'));
        setIkinciMuhurAdedi(recordToEdit.detaylar.ikinciMuhurAdedi || '');
        setMuhurNumaralari(recordToEdit.detaylar.muhurNumaralari || {});
        
        setIsyeriSahibiUnvan(recordToEdit.detaylar.isyeriSahibiUnvan || 'Sigortalı Çalışan');
        
        const z1 = recordToEdit.detaylar.zabita1_ad || recordToEdit.detaylar.zabita1Ad || '';
        setZabita1Ad(z1);
        const currentUserFullName = user ? `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim() : '';
        if (z1 === currentUserFullName && !recordToEdit.detaylar.zabita1Rutbe) {
          setZabita1Sicil(user?.sicil || '');
          setZabita1Rutbe(user?.rank || '');
        } else {
          setZabita1Sicil(recordToEdit.detaylar.zabita1_sicil || recordToEdit.detaylar.zabita1Sicil || '');
          setZabita1Rutbe(recordToEdit.detaylar.zabita1Rutbe || '');
        }
        
        setZabita2Ad(recordToEdit.detaylar.zabita2_ad || recordToEdit.detaylar.zabita2Ad || '');
        setZabita2Sicil(recordToEdit.detaylar.zabita2_sicil || recordToEdit.detaylar.zabita2Sicil || '');
        setZabita2Rutbe(recordToEdit.detaylar.zabita2Rutbe || '');
      }
    } else {
        const currentUserFullName = user ? `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim() : '';
        setZabita1Ad(currentUserFullName);
        setZabita1Sicil(user?.sicil || '');
        setZabita1Rutbe(user?.rank || '');
    }
    
    const fetchUsers = async () => {
      try {
        const { data } = await supabase.from('users').select('*');
        if (data) setKullanicilar(data);
      } catch (err) {}
    };

    const fetchMuhurluIsletmeler = async () => {
      try {
        const { data } = await supabase
          .from('tutanaklar')
          .select('*')
          .eq('turu', 'Mühürleme Tutanağı');
          
        if (data) {
          const aktifMuhurluler = data.filter(d => d.detaylar?.status === 'Mühürlü' || d.detaylar?.status === 'Devam Ediyor');
          setMuhurluIsletmeler(aktifMuhurluler);
        }
      } catch (err) {}
    };

    fetchUsers();
    fetchMuhurluIsletmeler();
  }, [user]);

  const handleKaydet = async () => {
    if (!isyeriUnvani || !isyeriAdresi || !sahibiAdiSoyadi) {
      Alert.alert("Hata", "Lütfen İşyeri Ünvanı, Adresi ve Adı Soyadı alanlarını doldurun.");
      return;
    }

    if (!sahibiTcKimlik && !vergiNo) {
      Alert.alert("Hata", "Lütfen T.C. Kimlik No veya Vergi No giriniz.");
      return;
    }

    if (vergiNo && !vergiDairesi) {
      Alert.alert("Hata", "Vergi No girildiğinde Vergi Dairesi alanının doldurulması zorunludur.");
      return;
    }

    if (vergiDairesi && !vergiNo) {
      Alert.alert("Hata", "Vergi Dairesi girildiğinde Vergi No alanının doldurulması zorunludur.");
      return;
    }
    
    if (!ilkMuhurAdedi || !sokenKisi) {
      Alert.alert("Hata", "Lütfen Eski Mühür Adedi ve Söken Kişi alanlarını doldurun.");
      return;
    }

    const adet = parseInt(ilkMuhurAdedi) || 0;
    for (let i = 0; i < adet; i++) {
      if (!muhurNumaralari[i] || muhurNumaralari[i].trim() === '') {
        Alert.alert("Hata", `Lütfen ${i + 1}. Mühür Numarasını giriniz.`);
        return;
      }
    }

    if (!zabita2Ad) {
      Alert.alert("Hata", "Lütfen 2. Zabıta Memurunu (Seçiniz) alanından belirleyin.");
      return;
    }

    setYukleniyor(true);
    try {
      let finalSeriNo = siraNo;
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;

      const generateSiraNo = async () => {
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'Mühür Fekki Tutanağı')
            .ilike('seri_no', `${prefix}%`)
            .order('seri_no', { ascending: false })
            .limit(1);

          if (error) throw error;
          let nextSequence = 1;
          if (data && data.length > 0 && data[0].seri_no) {
            const numPart = data[0].seri_no.split('/')[1];
            if (numPart && !isNaN(numPart) && !numPart.includes('OFF')) {
              nextSequence = parseInt(numPart, 10) + 1;
            }
          }
          return `${prefix}${nextSequence.toString().padStart(6, '0')}`;
        } catch (err) {
          const randomPart = Math.floor(100000 + Math.random() * 900000);
          return `${prefix}OFF-${randomPart}`;
        }
      };

      if (!recordToEdit) {
        finalSeriNo = await generateSiraNo();
        setSiraNo(finalSeriNo);
      }

      const logoDataUri = `data:image/png;base64,${mudanyaLogoBase64}`;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 13px; color: #103d7d; padding: 25px; line-height: 1.5; font-style: italic; }
            .header { display: flex; align-items: flex-start; justify-content: space-between; border-bottom: 2px solid #103d7d; padding-bottom: 10px; margin-bottom: 20px; }
            .header-center { text-align: center; flex: 2; margin-top: 15px; }
            .title-main { font-size: 18px; font-weight: bold; letter-spacing: 1px; color: #103d7d; }
            .title-sub { font-size: 15px; margin-top: 4px; color: #103d7d; }
            .header-right { flex: 1; text-align: right; font-size: 14px; font-weight: bold; color: #dc2626; margin-top: 35px; }
            
            .info-section { margin-bottom: 20px; }
            .row { display: flex; margin-bottom: 8px; font-size: 13px; }
            .label { width: 230px; font-style: normal; color: #103d7d; }
            .colon { width: 15px; text-align: center; font-style: normal; }
            .value { flex: 1; border-bottom: 1px dotted #103d7d; padding-bottom: 2px; }
            
            .paragraph { text-align: justify; text-indent: 40px; margin-bottom: 12px; font-size: 13px; font-style: normal; line-height: 1.8; color: #103d7d; }
            .dynamic-val { border-bottom: 1px dotted #103d7d; font-style: italic; padding: 0 5px; }

            .signature-table { width: 100%; margin-top: 30px; border-collapse: collapse; }
            .sig-cell { width: 25%; text-align: center; vertical-align: top; padding: 10px; }
            .sig-title { font-weight: bold; font-size: 11px; margin-bottom: 10px; text-decoration: underline; font-style: normal; }
            .sig-text { font-size: 11px; margin-bottom: 5px; min-height: 15px; font-style: normal; }
            
            .muhur-list { text-align: left; font-style: normal; }
            .muhur-item { font-size: 11px; margin-bottom: 4px; }
            .muhur-val { border-bottom: 1px dotted #103d7d; display: inline-block; min-width: 60px; text-align: center; font-style: italic; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-left" style="text-align: center; width: 100px;">
              <img src="${logoDataUri}" style="width: 100px; height: auto;" /><br>
              <span style="font-size: 11px; font-weight: bold; color: #103d7d; line-height: 1.2; display: inline-block; margin-top: 5px; font-style: normal;">MUDANYA<br>BELEDİYESİ</span>
            </div>
            <div class="header-center"><div class="title-main">ZABITA MÜDÜRLÜĞÜ</div><div class="title-sub">MÜHÜR FEKKİ TUTANAĞI</div></div>
            <div class="header-right">№ ${finalSeriNo}</div>
          </div>
          
          <div class="info-section">
            <div class="row"><div class="label">İŞYERİ ÜNVANI</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriUnvani)}</div></div>
            <div class="row"><div class="label">İŞYERİ ADRESİ</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriAdresi)}</div></div>
            <div class="row"><div class="label">ADI SOYADI</div><div class="colon">:</div><div class="value">${escapeHtml(sahibiAdiSoyadi)}</div></div>
            <div class="row"><div class="label">T.C. KİMLİK NO. / VERGİ DAİRESİ - NO</div><div class="colon">:</div><div class="value">${escapeHtml(sahibiTcKimlik)} / ${escapeHtml(vergiDairesi)} - ${escapeHtml(vergiNo)}</div></div>
            <div class="row"><div class="label">KAPATMA / MÜHÜRLEME NEDENİ</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaNedeni)}</div></div>
            <div class="row"><div class="label">KAPATMA KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaMakam)}</div></div>
            <div class="row"><div class="label">KAPATMA / MÜHÜRLEME TARİHİ</div><div class="colon">:</div><div class="value">${escapeHtml(ilkMuhurTarihi)} ${escapeHtml(ilkMuhurSaati)}</div></div>
          </div>

          <div class="paragraph">
            Yukarıda gerekli bilgileri verilen işyeri hakkında verilen kapatma/mühürleme kararı <span class="dynamic-val">${escapeHtml(ilkMuhurTarihi)}</span> günü saat <span class="dynamic-val">${escapeHtml(ilkMuhurSaati)}</span>'da tüm giriş çıkış kapılarından toplam <span class="dynamic-val">${escapeHtml(ilkMuhurAdedi)}</span> adet mühür kullanılmak suretiyle işyeri <span class="dynamic-val">${escapeHtml(kapatmaSuresi)}</span> kapatılmıştır.
          </div>
          
          <div class="paragraph">
            Ancak <span class="dynamic-val">${escapeHtml(kontrolTarihi)}</span> günü saat <span class="dynamic-val">${escapeHtml(kontrolSaati)}</span>'da aynı işyerinde yapılan kontrolde söz konusu mühürlerin söküldüğü tespit edilmiş olup, yapılan araştırmada mühürlerin <span class="dynamic-val">${escapeHtml(sokenKisi)}</span> adlı şahıs tarafından söküldüğü tespit edilmiştir.
          </div>
          
          <div class="paragraph">
            İşyerinde tekrar gerekli emniyet tedbirleri aldırılarak işyeri ikinci kez mühürlenmek suretiyle kapatılmıştır.
          </div>

          <div class="paragraph">
            İş bu Mühür Fekki Tutanağı işyeri işleteni hakkında yürütülecek yasal işlemlere esas olmak üzere tarafımızdan mahallinde düzenlenerek imza altına alınmıştır. <span class="dynamic-val">${escapeHtml(islemTarihi)}</span>
          </div>

          <table class="signature-table">
            <tr>
              <td class="sig-cell" style="text-align: left; padding-left: 0;">
                <div class="muhur-list">
                  <div class="sig-title" style="text-align: left;">MÜHÜR NO.:</div>
                  ${Array.from({ length: parseInt(ilkMuhurAdedi) || 0 }).map((_, i) => `
                    <div class="muhur-item">${i + 1}-: <span class="muhur-val">${escapeHtml(muhurNumaralari[i] || '')}</span></div>
                  `).join('')}
                </div>
              </td>
              <td class="sig-cell">
                <div class="sig-title">İŞYERİ SAHİBİ</div>
                <div class="sig-text">${escapeHtml(sahibiAdiSoyadi)}</div>
                <div class="sig-text">${escapeHtml(isyeriSahibiUnvan)}</div>
                <div class="sig-text">TC/VN: ${escapeHtml(sahibiTcKimlik || vergiNo)}</div>
              </td>
              <td class="sig-cell">
                <div class="sig-title">ZABITA MEMURU</div>
                <div class="sig-text">${escapeHtml(zabita1Ad)}</div>
                <div class="sig-text">${escapeHtml(zabita1Rutbe)}</div>
                <div class="sig-text">${escapeHtml(zabita1Sicil)}</div>
              </td>
              <td class="sig-cell">
                <div class="sig-title">ZABITA MEMURU</div>
                <div class="sig-text">${escapeHtml(zabita2Ad)}</div>
                <div class="sig-text">${escapeHtml(zabita2Rutbe)}</div>
                <div class="sig-text">${escapeHtml(zabita2Sicil)}</div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;

      let imageLocalUri = null;
      if (Platform.OS !== 'web') {
        try {
          imageLocalUri = await captureRef(formRef, { format: "jpg", quality: 0.8 });
        } catch (shotErr) {
          console.warn("Ekran resmi yakalanamadı:", shotErr);
        }
      }

      let uri = null;
      if (Platform.OS !== 'web') {
        const printResult = await Print.printToFileAsync({ html: htmlContent });
        uri = printResult.uri;
      }

      const offlineKayit = {
        seri_no: finalSeriNo,
        turu: 'Mühür Fekki Tutanağı',
        adi_soyadi: isyeriUnvani,
        tarih: islemTarihi,
        yazan_kullanici: user?.username,
        detaylar: {
          ...(recordToEdit ? recordToEdit.detaylar : {}),
          isyeriUnvani, isyeriAdresi, sahibiAdiSoyadi, sahibiTcKimlik, vergiDairesi, vergiNo, 
          kapatmaNedeni, kapatmaMakam, ilkMuhurTarihi, ilkMuhurSaati, ilkMuhurAdedi, kapatmaSuresi,
          kontrolTarihi, kontrolSaati, sokenKisi, islemTarihi, ikinciMuhurAdedi: ilkMuhurAdedi, muhurNumaralari,
          isyeriSahibiUnvan, zabita1Ad, zabita1Sicil, zabita1Rutbe, zabita2Ad, zabita2Sicil, zabita2Rutbe,
          status: recordToEdit?.detaylar?.status || 'Devam Ediyor',
          orijinal_tutanak_id: seciliIsletmeRefId
        },
        onizleme_resmi: imageLocalUri
      };

      try {
        let pdfUrl = null;
        if (uri) {
           pdfUrl = await uploadFileToSupabase('tutanaklar', `MuhurFekki_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`, uri, 'application/pdf');
           if (!pdfUrl) throw new Error("PDF Yükleme Hatası");
        }
        
        let imageUrl = null;
        if (imageLocalUri) {
          imageUrl = await uploadFileToSupabase('tutanaklar', `onizleme_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.jpg`, imageLocalUri, 'image/jpeg');
        }

        const yeniKayit = { ...offlineKayit, pdf_uri: pdfUrl };
        if (imageUrl) yeniKayit.onizleme_resmi = imageUrl;

        if (recordToEdit) {
          const { error: updateError } = await supabase.from('tutanaklar').update(yeniKayit).eq('id', recordToEdit.id);
          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase.from('tutanaklar').insert([yeniKayit]);
          if (insertError) throw insertError;
        }
      } catch (e) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", e);
        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz. Lütfen internet bağlantınızı kontrol edin.');
           setYukleniyor(false);
           return;
        }

        const syncTask = {
           turu: 'Mühür Fekki Tutanağı',
           yeniKayit: offlineKayit,
           filesToUpload: []
        };
        
        if (uri) {
          syncTask.filesToUpload.push({
             localUri: uri,
             dosyaAdi: `MuhurFekki_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`,
             mimeType: 'application/pdf',
             dbField: 'pdf_uri',
             isArray: false
          });
        }
        if (imageLocalUri) {
          syncTask.filesToUpload.push({
             localUri: imageLocalUri,
             dosyaAdi: `onizleme_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.jpg`,
             mimeType: 'image/jpeg',
             dbField: 'onizleme_resmi',
             isArray: false
          });
        }
        
        await OfflineSyncService.saveToQueue(syncTask);
        Alert.alert("Çevrimdışı Kaydedildi", "İnternet bağlantısı kurulamadı. Kaydınız cihaza kaydedildi, internet geldiğinde otomatik yüklenecektir.");
      }

      navigation.replace('YazilanCezalar');
      if (Platform.OS !== 'web' && uri) {
        await Sharing.shareAsync(uri);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Hata", "İşlem başarısız: " + e.message);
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
        <ScrollView contentContainerStyle={[styles.contentContainer, { paddingBottom: 150 }]} keyboardShouldPersistTaps="handled">
          <View collapsable={false} style={styles.formCard} ref={formRef}>
          <View style={styles.headerRow}>
            <View style={{alignItems: 'center', width: 80}}>
              <Image source={require('../../assets/mudanyabelediyelogo.png')} style={{width: 70, height: 70, resizeMode: 'contain'}} />
              <Text style={{fontSize: 9, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', marginTop: 2, width: 80}}>MUDANYA{'\n'}BELEDİYESİ</Text>
            </View>
            <View style={styles.centerTitleCol}>
              <Text style={styles.mainTitle}>ZABITA MÜDÜRLÜĞÜ</Text>
              <Text style={styles.subTitle} adjustsFontSizeToFit numberOfLines={1}>MÜHÜR FEKKİ TUTANAĞI</Text>
            </View>
            <View style={styles.seriNoBox}>
              <Text style={styles.seriLabel}>No :</Text>
              <Text style={styles.seriNoText}>{siraNo}</Text>
            </View>
          </View>

          <View style={styles.formSection}>
            <View style={[styles.inputGroup, {zIndex: 999}]}>
              <Text style={styles.label}>İŞYERİ ÜNVANI (Mühürlü İşletme Seçin) :</Text>
              <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5}}>
                {muhurluIsletmeler.length > 0 ? (
                  <ChoiceDropdown
                    value={isyeriUnvani}
                    placeholder="Seçiniz..."
                    options={muhurluIsletmeler.map(m => m.detaylar?.isyeriUnvani || m.adi_soyadi)}
                    onChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = muhurluIsletmeler.find(m => (m.detaylar?.isyeriUnvani || m.adi_soyadi) === itemValue);
                        if (secilen) {
                          setIsyeriUnvani(itemValue);
                          setSeciliIsletmeRefId(secilen.id);
                          setIsyeriAdresi(secilen.detaylar?.isyeriAdresi || '');
                          setSahibiAdiSoyadi(secilen.detaylar?.sahibiAdiSoyadi || secilen.adi_soyadi || '');
                          setSahibiTcKimlik(secilen.detaylar?.sahibiTcKimlik || '');
                          setVergiDairesi(secilen.detaylar?.vergiDairesi || '');
                          setVergiNo(secilen.detaylar?.vergiNo || '');
                          setKapatmaNedeni(secilen.detaylar?.kapatmaNedeni || '');
                          setKapatmaMakam(secilen.detaylar?.kapatmaMakam || '');
                          setIlkMuhurTarihi(secilen.detaylar?.islemTarihi || secilen.detaylar?.tarih || '');
                          setIlkMuhurSaati(secilen.detaylar?.islemSaati || secilen.detaylar?.saat || '');
                          setIlkMuhurAdedi(secilen.detaylar?.muhurAdedi || '');
                        }
                      } else {
                        setIsyeriUnvani('');
                        setSeciliIsletmeRefId(null);
                      }
                    }}
                  />
                ) : (
                  <Text style={{color: '#103d7d', fontSize: 12, paddingVertical: 6}}>Mühürlü işletme bulunamadı veya yükleniyor...</Text>
                )}
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>İŞYERİ ADRESİ :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriAdresi} onChangeText={setIsyeriAdresi} placeholder="Açık Adres" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>ADI SOYADI :</Text>
              <TextInput style={styles.inputUnderline} value={sahibiAdiSoyadi} onChangeText={setSahibiAdiSoyadi} placeholder="İşyeri Sorumlusu Ad Soyad" />
            </View>
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
              <View style={[styles.inputGroup, {flex: 1.2, marginRight: 10}]}>
                <Text style={styles.label}>T.C. KİMLİK NO :</Text>
                <TextInput style={styles.inputUnderline} value={sahibiTcKimlik} onChangeText={(text) => setSahibiTcKimlik(text.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={11} placeholder="11 Haneli" />
              </View>
              <View style={[styles.inputGroup, {flex: 1.5, marginRight: 10}]}>
                <Text style={styles.label}>VERGİ DAİRESİ :</Text>
                <TextInput style={styles.inputUnderline} value={vergiDairesi} onChangeText={setVergiDairesi} placeholder="Dairesi" />
              </View>
              <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>VERGİ NO :</Text>
                <TextInput style={styles.inputUnderline} value={vergiNo} onChangeText={(text) => setVergiNo(text.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={10} placeholder="V. No" />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA / MÜHÜRLEME NEDENİ :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaNedeni} onChangeText={setKapatmaNedeni} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA KARARI VEREN MAKAM :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaMakam} onChangeText={setKapatmaMakam} />
            </View>

            <View style={styles.infoTextContainer}>
              <Text style={[styles.paragraphText, {lineHeight: 30}]}>
                Yukarıda bilgileri verilen işyeri hakkında verilen mühürleme kararı <Text style={styles.dynamicSpan}>{ilkMuhurTarihi}</Text> günü saat <Text style={styles.dynamicSpan}>{ilkMuhurSaati}</Text>'da tüm giriş çıkış kapılarından toplam{' '}
                <TextInput style={[styles.inputUnderline, {width: 40, textAlign: 'center', paddingVertical: 0, marginHorizontal: 2}]} value={ilkMuhurAdedi} onChangeText={(text) => setIlkMuhurAdedi(text.replace(/[^0-9]/g, ''))} keyboardType="numeric" placeholder="Sayı" />
                {' '}adet mühür kullanılmak suretiyle işyeri{' '}
                <TextInput style={[styles.inputUnderline, {width: 90, textAlign: 'center', paddingVertical: 0, marginHorizontal: 2}]} value={kapatmaSuresi} onChangeText={setKapatmaSuresi} placeholder="Süresiz" />
                {' '}kapatılmıştır.
              </Text>
            </View>

            <View style={styles.infoTextContainer}>
              <Text style={[styles.paragraphText, {lineHeight: 30}]}>
                Ancak <Text style={styles.dynamicSpan}>{kontrolTarihi}</Text> günü saat <Text style={styles.dynamicSpan}>{kontrolSaati}</Text>'da aynı işyerinde yapılan kontrolde mühürlerin söküldüğü tespit edilmiş olup, mühürlerin{' '}
                <TextInput style={[styles.inputUnderline, {width: 150, textAlign: 'center', paddingVertical: 0, marginHorizontal: 2}]} value={sokenKisi} onChangeText={setSokenKisi} placeholder="Söken Kişi Adı Soyadı" />
                {' '}adlı şahıs tarafından söküldüğü tespit edilmiştir. İşyerinde tekrar gerekli emniyet tedbirleri aldırılarak işyeri ikinci kez mühürlenmek suretiyle kapatılmıştır.
              </Text>
            </View>

            <View style={styles.infoTextContainer}>
              <Text style={styles.paragraphText}>
                İş bu Mühür Fekki Tutanağı işyeri işleteni hakkında yürütülecek yasal işlemlere esas olmak üzere tarafımızdan mahallinde düzenlenerek imza altına alınmıştır. 
              </Text>
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 5}}>
                <Text style={[styles.label, {marginRight: 10}]}>TUTANAK TARİHİ :</Text>
                <TextInput style={[styles.inputUnderline, {width: 120}]} value={islemTarihi} onChangeText={setIslemTarihi} placeholder="GG.AA.YYYY" />
              </View>
            </View>



            <View style={styles.signatureSection}>
              <View style={[styles.signatureCol, {flex: 0.8}]}>
                <Text style={styles.sigTitle}>MÜHÜR NO</Text>
                {Array.from({ length: parseInt(ilkMuhurAdedi) || 0 }).map((_, i) => (
                  <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 2}}>
                    <Text style={{fontSize: 10, fontWeight: 'bold'}}>{i + 1}-:</Text>
                    <TextInput style={[styles.inputUnderlineCenter, {flex: 1, marginLeft: 2, paddingVertical: 0}]} value={muhurNumaralari[i] || ''} onChangeText={(val) => setMuhurNumaralari(prev => ({...prev, [i]: val}))} />
                  </View>
                ))}
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>İŞYERİ SAHİBİ</Text>
                <TextInput style={styles.inputUnderlineCenter} value={sahibiAdiSoyadi} onChangeText={setSahibiAdiSoyadi} placeholder="Adı Soyadı" />
                <TextInput style={styles.inputUnderlineCenter} value={isyeriSahibiUnvan} onChangeText={setIsyeriSahibiUnvan} placeholder="Unvanı" />
                <TextInput style={styles.inputUnderlineCenter} value={sahibiTcKimlik} onChangeText={(text) => setSahibiTcKimlik(text.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={11} placeholder="TC / V.NO" />
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>ZABITA MEMURU (Siz)</Text>
                <View style={styles.readOnlySigBox}>
                  <Text style={styles.readOnlySigText}>{zabita1Ad}</Text>
                  <Text style={styles.readOnlySigText}>{zabita1Rutbe}</Text>
                  <Text style={styles.readOnlySigText}>{zabita1Sicil}</Text>
                </View>
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>ZABITA MEMURU (Seçiniz)</Text>
                <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5, justifyContent: 'center', height: 40}}>
                  {kullanicilar.length > 0 ? (
                    <ChoiceDropdown
                      value={zabita2Ad}
                      placeholder="Memur Seçin..."
                      options={kullanicilar.map(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim())}
                      onChange={(itemValue) => {
                        if (itemValue) {
                          const secilen = kullanicilar.find(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim() === itemValue);
                          if (secilen) {
                            setZabita2Ad(itemValue);
                            setZabita2Sicil(secilen.sicil || '');
                            setZabita2Rutbe(secilen.rank || '');
                          }
                        } else { setZabita2Ad(''); setZabita2Sicil(''); setZabita2Rutbe(''); }
                      }}
                    />
                  ) : (
                    <Text style={{color: '#103d7d', fontSize: 12, paddingVertical: 6}}>Kullanıcılar yükleniyor...</Text>
                  )}
                </View>
                <TextInput style={styles.inputUnderlineCenter} value={zabita2Rutbe} onChangeText={setZabita2Rutbe} placeholder="Unvanı" editable={false} />
                <TextInput style={styles.inputUnderlineCenter} value={zabita2Sicil} onChangeText={setZabita2Sicil} placeholder="Sicil No" editable={false} />
              </View>
            </View>

          </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={[styles.saveButton, yukleniyor && {opacity: 0.7}]} 
            onPress={handleKaydet}
            disabled={yukleniyor}
          >
            {yukleniyor ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="printer" size={24} color="#fff" />
                <Text style={styles.saveButtonText}>Kaydet ve Yazdır</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  contentContainer: { padding: 15 },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 2, borderBottomColor: '#103d7d', paddingBottom: 15, marginBottom: 20 },
  centerTitleCol: { flex: 2, alignItems: 'center', marginTop: 10 },
  mainTitle: { fontSize: 18, fontWeight: 'bold', color: '#103d7d', letterSpacing: 1 },
  subTitle: { fontSize: 14, color: '#103d7d', marginTop: 4 },
  seriNoBox: { alignItems: 'flex-end', justifyContent: 'center', marginTop: 25 },
  seriLabel: { fontSize: 12, color: '#dc2626', fontWeight: 'bold' },
  seriNoText: { fontSize: 16, color: '#dc2626', fontWeight: 'bold' },
  formSection: { gap: 12 },
  inputGroup: { marginBottom: 10, width: '100%' },
  label: { fontSize: 11, fontWeight: '700', color: '#103d7d', marginBottom: 4 },
  inputUnderline: { borderBottomWidth: 1, borderBottomColor: '#103d7d', color: '#103d7d', fontSize: 13, paddingVertical: 4, fontStyle: 'italic' },
  inputUnderlineCenter: { borderBottomWidth: 1, borderBottomColor: '#103d7d', color: '#103d7d', fontSize: 11, paddingVertical: 4, textAlign: 'center', width: '100%', marginBottom: 5, fontStyle: 'italic' },
  infoTextContainer: { marginTop: 15, padding: 10, backgroundColor: '#f8fafc', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  paragraphText: { fontSize: 13, color: '#103d7d', lineHeight: 22, textAlign: 'justify' },
  dynamicSpan: { fontWeight: 'bold', textDecorationLine: 'underline', fontStyle: 'italic' },
  signatureSection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 30, flexWrap: 'nowrap' },
  signatureCol: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  sigTitle: { fontSize: 11, fontWeight: 'bold', color: '#103d7d', marginBottom: 10, textAlign: 'center', textDecorationLine: 'underline' },
  readOnlySigBox: { alignItems: 'center', justifyContent: 'center', height: 70 },
  readOnlySigText: { fontSize: 11, color: '#103d7d', marginBottom: 4 },
  bottomBar: { backgroundColor: '#fff', padding: 15, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingBottom: Platform.OS === 'ios' ? 35 : 60 },
  saveButton: { backgroundColor: '#dc2626', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: 10, gap: 10 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
