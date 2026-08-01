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
import { getUsersWithCache } from '../utils/userCache';
import NetInfo from '@react-native-community/netinfo';
import { mudanyaLogoBase64 } from '../utils/logos';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { useFocusEffect } from '@react-navigation/native';
import { captureRef } from 'react-native-view-shot';

const escapeHtml = (unsafe) => {
  if (unsafe == null) return '';
  return unsafe.toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

export default function MuhurlemeTutanagiScreen({ navigation, route }) {
  const { user } = route.params || {};
  const recordToEdit = route.params?.recordToEdit || null;
  const formRef = useRef();
  
  const [tarih, setTarih] = useState(new Date().toLocaleDateString('tr-TR'));
  const [siraNo, setSiraNo] = useState('Oto.');
  
  const [isyeriUnvani, setIsyeriUnvani] = useState('');
  const [isyeriAdresi, setIsyeriAdresi] = useState('');
  const [sahibiAdiSoyadi, setSahibiAdiSoyadi] = useState('');
  const [sahibiTcKimlik, setSahibiTcKimlik] = useState('');
  const [vergiDairesi, setVergiDairesi] = useState('');
  const [vergiNo, setVergiNo] = useState('');
  const [kapatmaNedeni, setKapatmaNedeni] = useState('İşyeri açma ve çalıştırma ruhsatı olmamak');
  const [kapatmaMakam, setKapatmaMakam] = useState('Mudanya Belediyesi Zabıta Müdürlüğü');
  const [kararTarihiSayisi, setKararTarihiSayisi] = useState('');
  const [islemTarihi, setIslemTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [islemSaati, setIslemSaati] = useState(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
  const [muhurAdedi, setMuhurAdedi] = useState('');
  
  const [muhurNumaralari, setMuhurNumaralari] = useState({});
  
  const [isyeriSahibiUnvan, setIsyeriSahibiUnvan] = useState('İşletmeci');
  
  const [zabita1Ad, setZabita1Ad] = useState('');
  const [zabita1Sicil, setZabita1Sicil] = useState('');
  const [zabita1Rutbe, setZabita1Rutbe] = useState('');
  
  const [zabita2Ad, setZabita2Ad] = useState('');
  const [zabita2Sicil, setZabita2Sicil] = useState('');
  const [zabita2Rutbe, setZabita2Rutbe] = useState('');
  
  const [kullanicilar, setKullanicilar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    if (user && !recordToEdit) {
      setZabita1Ad(`${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim());
      setZabita1Sicil(user?.sicil || '');
      setZabita1Rutbe(user?.rank || '');
    }

    if (recordToEdit) {
      setTarih(recordToEdit.detaylar?.tarih || recordToEdit.tarih || new Date().toLocaleDateString('tr-TR'));
      setIsyeriUnvani(recordToEdit.detaylar?.isyeriUnvani || recordToEdit.detaylar?.muhurlenenUnvan || '');
      setSiraNo(recordToEdit.seri_no || '');
      
      if (recordToEdit.detaylar) {
        setIsyeriAdresi(recordToEdit.detaylar.isyeriAdresi || recordToEdit.detaylar.muhurlenenAdres || '');
        setSahibiAdiSoyadi(recordToEdit.detaylar.sahibiAdiSoyadi || recordToEdit.detaylar.muhurlenen || '');
        setSahibiTcKimlik(recordToEdit.detaylar.sahibiTcKimlik || recordToEdit.detaylar.muhurlenenTCKN || '');
        setVergiDairesi(recordToEdit.detaylar.vergiDairesi || '');
        setVergiNo(recordToEdit.detaylar.vergiNo || '');
        setKapatmaNedeni(recordToEdit.detaylar.kapatmaNedeni || recordToEdit.detaylar.muhurNedeni || 'İşyeri açma ve çalıştırma ruhsatı olmamak');
        setKapatmaMakam(recordToEdit.detaylar.kapatmaMakam || recordToEdit.detaylar.kararVerenMakam || 'Mudanya Belediyesi Zabıta Müdürlüğü');
        setKararTarihiSayisi(recordToEdit.detaylar.kararTarihiSayisi || recordToEdit.detaylar.kanunMaddesi || '');
        setIslemTarihi(recordToEdit.detaylar.islemTarihi || new Date().toLocaleDateString('tr-TR'));
        setIslemSaati(recordToEdit.detaylar.islemSaati || new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
        setMuhurAdedi(recordToEdit.detaylar.muhurAdedi || '');
        
        setMuhurNumaralari(recordToEdit.detaylar.muhurNumaralari || { 0: recordToEdit.detaylar.muhurNo1 || '', 1: recordToEdit.detaylar.muhurNo2 || '', 2: recordToEdit.detaylar.muhurNo3 || '' });
        
        setIsyeriSahibiUnvan(recordToEdit.detaylar.isyeriSahibiUnvan || 'İşletmeci');
        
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
    }
    
    const fetchUsers = async () => {
      try {
        const data = await getUsersWithCache();
        if (data && data.length > 0) setKullanicilar(data);
      } catch (err) {}
    };
    fetchUsers();
  }, [user]);

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Mühürleme Tutanağı');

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
      setSiraNo(formattedNo);
    } catch (error) {
      console.error("Seri no yükleme hatası:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!recordToEdit) {
        sonSeriNoGetir();
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recordToEdit])
  );

  const handleKaydet = async () => {
    if (!isyeriUnvani) {
      Alert.alert("Hata", "Lütfen Kapatılacak Yerin Ünvanı alanını doldurun.");
      return;
    }
    if (!isyeriAdresi) {
      Alert.alert("Hata", "Lütfen Kapatılacak Yerin Adresi alanını doldurun.");
      return;
    }
    if (!sahibiAdiSoyadi) {
      Alert.alert("Hata", "Lütfen İşyeri Sahibinin Adı Soyadı alanını doldurun.");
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
    if (!muhurAdedi || parseInt(muhurAdedi) <= 0 || isNaN(parseInt(muhurAdedi))) {
      Alert.alert("Hata", "Lütfen Toplam Mühür sayısını giriniz.");
      return;
    }
    const adet = parseInt(muhurAdedi);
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
      const netInfo = await NetInfo.fetch();
      const isOnline = netInfo.isConnected;

      let finalSeriNo = siraNo;
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;

      const generateSiraNo = async () => {
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'Mühürleme Tutanağı')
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
          return `OFF-${currentYear}/${randomPart}`;
        }
      };

      if (!recordToEdit) {
        if (!isOnline) {
          const randomPart = Math.floor(100000 + Math.random() * 900000);
          finalSeriNo = `OFF-${currentYear}/${randomPart}`;
        } else {
          finalSeriNo = await generateSiraNo();
          if (!finalSeriNo.includes('OFF-')) {
            let isUnique = false;
            let retries = 0;
            while (!isUnique && retries < 10) {
              const { data } = await supabase
                .from('tutanaklar')
                .select('id')
                .eq('turu', 'Mühürleme Tutanağı')
                .eq('seri_no', finalSeriNo)
                .limit(1);
                
              if (data && data.length > 0) {
                const numPart = finalSeriNo.split('/')[1];
                const nextSequence = parseInt(numPart, 10) + 1;
                finalSeriNo = `${prefix}${nextSequence.toString().padStart(6, '0')}`;
                retries++;
                await new Promise(res => setTimeout(res, Math.random() * 400 + 200));
              } else {
                isUnique = true;
              }
            }
          }
        }
      } else {
        finalSeriNo = recordToEdit.seri_no;
      }
      setSiraNo(finalSeriNo);

      const logoDataUri = `data:image/png;base64,${mudanyaLogoBase64}`;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; font-size: 14px; background-color: #fff; color: #000; }
            .header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; margin-bottom: 20px; }
            .header-left { width: 30%; text-align: left; }
            .header-center { width: 40%; text-align: center; }
            .header-right { width: 30%; text-align: right; font-weight: bold; font-size: 18px; color: #dc2626; }
            .title-main { font-size: 18px; font-weight: bold; margin-bottom: 5px; color: #000; }
            .title-sub { font-size: 16px; color: #000; }
            .row { display: flex; margin-bottom: 12px; align-items: flex-end; }
            .label { font-weight: bold; font-size: 14px; text-transform: uppercase; color: #000; margin-right: 10px; white-space: nowrap; }
            .colon { width: 20px; text-align: center; font-weight: bold; color: #000; }
            .value { flex: 1; border-bottom: 2px dotted #000; padding-bottom: 2px; font-size: 15px; font-family: 'Courier New', Courier, monospace; font-style: italic; font-weight: bold; color: #1e3a8a; }
            .paragraph { margin-top: 35px; margin-bottom: 40px; line-height: 2.0; text-indent: 40px; text-align: justify; font-size: 15px; color: #000; }
            .inline-val { display: inline-block; border-bottom: 2px dotted #000; padding: 0 5px; font-family: 'Courier New', Courier, monospace; font-style: italic; font-weight: bold; color: #1e3a8a; min-width: 50px; text-align: center; }
            
            .signature-table { width: 100%; margin-top: 50px; border-collapse: collapse; table-layout: fixed; }
            .sig-cell { vertical-align: top; text-align: center; width: 25%; }
            .sig-title { text-decoration: underline; margin-bottom: 15px; color: #000; font-weight: bold; font-size: 14px; text-transform: uppercase; }
            .sig-text { font-family: 'Courier New', Courier, monospace; font-style: italic; color: #1e3a8a; font-size: 14px; margin-bottom: 5px; font-weight: bold; }
            
            .muhur-list { text-align: left; font-weight: bold; font-size: 14px; }
            .muhur-item { margin-bottom: 12px; }
            .muhur-val { border-bottom: 2px dotted #000; display: inline-block; min-width: 80px; text-align: center; font-family: 'Courier New', Courier, monospace; font-style: italic; color: #1e3a8a; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-left" style="text-align: center; width: 100px;">
              <img src="${logoDataUri}" style="width: 100px; height: auto;" /><br>
              <span style="font-size: 11px; font-weight: bold; color: #103d7d; line-height: 1.2; display: inline-block; margin-top: 5px;">MUDANYA<br>BELEDİYESİ</span>
            </div>
            <div class="header-center"><div class="title-main">ZABITA MÜDÜRLÜĞÜ</div><div class="title-sub">MÜHÜRLEME TUTANAĞI</div></div>
            <div class="header-right">No.: ${finalSeriNo}</div>
          </div>
          
          <div class="row" style="margin-top: 30px;"><div class="label">KAPATILACAK YERİN ÜNVANI</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriUnvani)}</div></div>
          <div class="row"><div class="label">KAPATILACAK YERİN ADRESİ</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriAdresi)}</div></div>
          
          <div class="row" style="margin-top: 25px;"><div class="label" style="text-decoration: underline; width: 100%;">KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</div></div>
          <div class="row"><div class="label" style="padding-left: 0px;">ADI SOYADI</div><div class="colon" style="margin-left:140px;">:</div><div class="value">${escapeHtml(sahibiAdiSoyadi)}</div></div>
          <div class="row"><div class="label">T.C. KİMLİK NO. / VERGİ DAİRESİ - NO</div><div class="colon" style="margin-left:5px;">:</div><div class="value">${escapeHtml(sahibiTcKimlik)} / ${escapeHtml(vergiDairesi)} - ${escapeHtml(vergiNo)}</div></div>
          <div class="row"><div class="label">KAPATMA / MÜHÜRLEME NEDENİ</div><div class="colon" style="margin-left:10px;">:</div><div class="value">${escapeHtml(kapatmaNedeni)}</div></div>
          <div class="row"><div class="label">KAPATMA KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaMakam)}</div></div>
          <div class="row"><div class="label">KARAR TARİHİ VE KARAR SAYISI</div><div class="colon" style="margin-left:5px;">:</div><div class="value">${escapeHtml(kararTarihiSayisi)}</div></div>

          <div class="paragraph">
            Yukarıda gerekli bilgileri verilen işyeri hakkında kapatma/mühürleme kararı <span class="inline-val">${escapeHtml(islemTarihi)}</span> günü saat <span class="inline-val">${escapeHtml(islemSaati)}</span>'da tüm giriş çıkış kapılarından toplam <span class="inline-val">${escapeHtml(muhurAdedi)}</span> adet mühür kullanılmak suretiyle işyeri kapatılmıştır.<br>
            İş bu tutanak mahallinde tanzimle birlikte imza altına alınmıştır. <span class="inline-val">${escapeHtml(islemTarihi)}</span>
          </div>
          
          <table class="signature-table">
            <tr>
              <td class="sig-cell" style="text-align: left;">
                <div class="muhur-list">
                  <div class="sig-title" style="text-align: left;">MÜHÜR NO.:</div>
                  ${Array.from({ length: parseInt(muhurAdedi) || 0 }).map((_, i) => `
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

      // 0. Formun Ekran Resmini Çek (Thumbnail İçin)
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
        turu: 'Mühürleme Tutanağı',
        adi_soyadi: isyeriUnvani,
        tarih: tarih,
        yazan_kullanici: user?.username,
        detaylar: {
          ...(recordToEdit ? recordToEdit.detaylar : {}),
          isyeriUnvani, isyeriAdresi, sahibiAdiSoyadi, sahibiTcKimlik, vergiDairesi, vergiNo, kapatmaNedeni, kapatmaMakam, kararTarihiSayisi, islemTarihi, islemSaati, muhurAdedi,
          muhurNumaralari, isyeriSahibiUnvan, zabita1Ad, zabita1Sicil, zabita1Rutbe, zabita2Ad, zabita2Sicil, zabita2Rutbe,
          status: recordToEdit?.detaylar?.status || 'Mühürlü'
        },
        onizleme_resmi: imageLocalUri
      };

      try {
        if (!isOnline) throw new Error("offline");

        let pdfUrl = null;
        if (uri) {
           pdfUrl = await uploadFileToSupabase('tutanaklar', `MuhurlemeTutanagi_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`, uri, 'application/pdf');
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
           turu: 'Mühürleme Tutanağı',
           yeniKayit: offlineKayit,
           filesToUpload: []
        };
        
        if (uri) {
          syncTask.filesToUpload.push({
             localUri: uri,
             dosyaAdi: `MuhurlemeTutanagi_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`,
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
              <Text style={styles.subTitle} adjustsFontSizeToFit numberOfLines={1}>MÜHÜRLEME TUTANAĞI</Text>
            </View>
            <View style={styles.rightInfoCol}>
              <TextInput style={[styles.inputUnderline, styles.textRight, styles.boldText]} value={tarih} onChangeText={setTarih} placeholder="GG/AA/YYYY" />
              <View style={styles.inlineRow}>
                <Text style={styles.labelFixed}>No : </Text>
                <TextInput style={[styles.inputUnderline, styles.flex1, styles.boldText, {color: 'red'}]} value={siraNo} editable={false} placeholder="Oto." />
              </View>
            </View>
          </View>
          <View style={styles.divider} />
          
          <View style={styles.formBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ÜNVANI :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriUnvani} onChangeText={setIsyeriUnvani} placeholder="İşyeri Ünvanı" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ADRESİ :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriAdresi} onChangeText={setIsyeriAdresi} placeholder="Açık Adres" />
            </View>
            
            <Text style={[styles.label, {color: '#dc2626', marginTop: 10, marginBottom: 5, width: '100%'}]} numberOfLines={1} adjustsFontSizeToFit>KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</Text>
            
            <View style={styles.inputGroup}>
                <Text style={styles.label}>ADI SOYADI :</Text>
                <TextInput style={styles.inputUnderline} value={sahibiAdiSoyadi} onChangeText={setSahibiAdiSoyadi} placeholder="Ad Soyad" />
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
              <TextInput style={styles.inputUnderline} value={kapatmaNedeni} onChangeText={setKapatmaNedeni} placeholder="Nedeni" />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA KARARI VEREN MAKAM :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaMakam} onChangeText={setKapatmaMakam} placeholder="Makam Adı" />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KARAR TARİHİ VE KARAR SAYISI :</Text>
              <TextInput style={styles.inputUnderline} value={kararTarihiSayisi} onChangeText={setKararTarihiSayisi} placeholder="GG.AA.YYYY - XXX" />
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 15, marginBottom: 20, paddingHorizontal: 5 }}>
              <Text style={styles.paragraphText}>Yukarıda gerekli bilgileri verilen işyeri hakkında kapatma/mühürleme kararı </Text>
              <TextInput style={styles.inlineInput} value={islemTarihi} onChangeText={setIslemTarihi} placeholder="Tarih" />
              <Text style={styles.paragraphText}> günü saat </Text>
              <TextInput style={styles.inlineInput} value={islemSaati} onChangeText={setIslemSaati} placeholder="Saat" />
              <Text style={styles.paragraphText}> 'da tüm giriş çıkış kapılarından toplam </Text>
              <TextInput style={styles.inlineInput} value={muhurAdedi} onChangeText={setMuhurAdedi} placeholder="Sayı" keyboardType="numeric" />
              <Text style={styles.paragraphText}> adet mühür kullanılmak suretiyle işyeri kapatılmıştır. İş bu tutanak mahallinde tanzimle birlikte imza altına alınmıştır.</Text>
            </View>

            <View style={styles.signatureSection}>
              <View style={[styles.signatureCol, {flex: 0.8}]}>
                <Text style={styles.sigTitle}>MÜHÜR NO</Text>
                {Array.from({ length: parseInt(muhurAdedi) || 0 }).map((_, i) => (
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
          <TouchableOpacity style={[styles.saveButton, yukleniyor && {opacity: 0.7}]} onPress={handleKaydet} disabled={yukleniyor}>
            {yukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{recordToEdit ? 'GÜNCELLE VE YAZDIR' : 'KAYDET VE YAZDIR'}</Text>}
          </TouchableOpacity>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  contentContainer: { padding: 15 },
  formCard: { backgroundColor: '#EBF4F9', padding: 20, borderRadius: 10, borderWidth: 1, borderColor: '#103d7d' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  centerTitleCol: { flex: 1, alignItems: 'center', paddingHorizontal: 5 },
  mainTitle: { fontSize: 18, fontWeight: 'bold', color: '#103d7d', textAlign: 'center' },
  subTitle: { fontSize: 16, fontWeight: '900', color: '#103d7d', textAlign: 'center', marginTop: 4, width: '100%' },
  rightInfoCol: { width: 110 },
  textRight: { textAlign: 'right' },
  boldText: { fontWeight: 'bold' },
  flex1: { flex: 1 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  labelFixed: { fontSize: 12, fontWeight: 'bold', color: '#103d7d' },
  divider: { height: 2, backgroundColor: '#103d7d', marginVertical: 15 },
  formBody: { marginTop: 10 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 11, fontWeight: 'bold', color: '#103d7d', marginBottom: 4 },
  inputUnderline: { borderBottomWidth: 1, borderBottomColor: '#103d7d', paddingVertical: 4, fontSize: 14, color: '#333' },
  inputUnderlineCenter: { borderBottomWidth: 1, borderBottomColor: '#103d7d', paddingVertical: 4, fontSize: 14, color: '#333', textAlign: 'center' },
  signatureSection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#ccc' },
  signatureCol: { flex: 1, paddingHorizontal: 5 },
  sigTitle: { fontSize: 10, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', marginBottom: 10, textDecorationLine: 'underline' },
  readOnlySigBox: { alignItems: 'center', paddingVertical: 10, backgroundColor: '#f0f4f8', borderRadius: 8, borderWidth: 1, borderColor: '#cce0ff' },
  readOnlySigText: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a', marginVertical: 2 },
  saveButton: { backgroundColor: '#dc2626', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  paragraphText: { fontSize: 12, color: '#103d7d', fontStyle: 'italic', fontWeight: '500', lineHeight: 22 },
  inlineInput: { borderBottomWidth: 1, borderBottomColor: '#103d7d', textAlign: 'center', minWidth: 50, paddingHorizontal: 2, color: '#1e3a8a', fontWeight: 'bold', fontSize: 12, height: 20, marginHorizontal: 2, paddingVertical: 0 }
});
