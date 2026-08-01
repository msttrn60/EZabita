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

export default function MuhurAcmaTutanagiScreen({ navigation, route }) {
  const { user } = route.params || {};
  const recordToEdit = route.params?.recordToEdit || null;
  const formRef = useRef();
  
  const [siraNo, setSiraNo] = useState('Oto.');
  const [kullanicilar, setKullanicilar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  const [muhurluIsletmeler, setMuhurluIsletmeler] = useState([]);
  const [seciliIsletmeRefId, setSeciliIsletmeRefId] = useState(null);

  // Form States
  const [isyeriUnvani, setIsyeriUnvani] = useState('');
  const [isyeriAdresi, setIsyeriAdresi] = useState('');
  const [sahibiAdiSoyadi, setSahibiAdiSoyadi] = useState('');
  
  const [sahibiTcKimlik, setSahibiTcKimlik] = useState('');
  const [vergiDairesi, setVergiDairesi] = useState('');
  const [vergiNo, setVergiNo] = useState('');
  
  const [ilkMuhurTarihi, setIlkMuhurTarihi] = useState('');
  const [ilkMuhurSaati, setIlkMuhurSaati] = useState('');
  const [kapatmaNedeni, setKapatmaNedeni] = useState('');
  const [kapatmaMakam, setKapatmaMakam] = useState('');
  const [kararTarihiSayisi, setKararTarihiSayisi] = useState('');
  
  const [muhurAcmaNedeni, setMuhurAcmaNedeni] = useState('');
  const [aciklama, setAciklama] = useState('');
  
  const [islemTarihi, setIslemTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [islemSaati, setIslemSaati] = useState(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
  
  const [isyeriSahibiUnvan, setIsyeriSahibiUnvan] = useState('İşyeri Sahibi');
  
  const [zabita1Ad, setZabita1Ad] = useState('');
  const [zabita1Sicil, setZabita1Sicil] = useState('');
  const [zabita1Rutbe, setZabita1Rutbe] = useState('');
  
  const [zabita2Ad, setZabita2Ad] = useState('');
  const [zabita2Sicil, setZabita2Sicil] = useState('');
  const [zabita2Rutbe, setZabita2Rutbe] = useState('');

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Mühür Açma Tutanağı');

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

  useEffect(() => {
    if (recordToEdit) {
      setSiraNo(recordToEdit.seri_no || '');
      
      if (recordToEdit.detaylar) {
        setIsyeriUnvani(recordToEdit.detaylar.isyeriUnvani || recordToEdit.detaylar.yer || '');
        setIsyeriAdresi(recordToEdit.detaylar.isyeriAdresi || '');
        setSahibiAdiSoyadi(recordToEdit.detaylar.sahibiAdiSoyadi || recordToEdit.detaylar.muhurSahibi || '');
        setSahibiTcKimlik(recordToEdit.detaylar.sahibiTcKimlik || recordToEdit.detaylar.muhurSahibiTCKN || '');
        setVergiDairesi(recordToEdit.detaylar.vergiDairesi || '');
        setVergiNo(recordToEdit.detaylar.vergiNo || '');
        setIlkMuhurTarihi(recordToEdit.detaylar.ilkMuhurTarihi || recordToEdit.detaylar.tarih || '');
        setIlkMuhurSaati(recordToEdit.detaylar.ilkMuhurSaati || recordToEdit.detaylar.saat || '');
        setKapatmaNedeni(recordToEdit.detaylar.kapatmaNedeni || '');
        setKapatmaMakam(recordToEdit.detaylar.kapatmaMakam || '');
        setKararTarihiSayisi(recordToEdit.detaylar.kararTarihiSayisi || '');
        setMuhurAcmaNedeni(recordToEdit.detaylar.muhurAcmaNedeni || '');
        setAciklama(recordToEdit.detaylar.aciklama || '');
        
        setIslemTarihi(recordToEdit.detaylar.islemTarihi || recordToEdit.detaylar.tarih || new Date().toLocaleDateString('tr-TR'));
        setIslemSaati(recordToEdit.detaylar.islemSaati || recordToEdit.detaylar.saat || new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
        
        setIsyeriSahibiUnvan(recordToEdit.detaylar.isyeriSahibiUnvan || recordToEdit.detaylar.muhurSahibiUnvan || 'İşyeri Sahibi');
        
        const z1 = recordToEdit.detaylar.zabita1_ad || recordToEdit.detaylar.zabita1Ad || recordToEdit.detaylar.muhurAcan || '';
        setZabita1Ad(z1);
        const currentUserFullName = user ? `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim() : '';
        if (z1 === currentUserFullName && !recordToEdit.detaylar.zabita1Rutbe) {
          setZabita1Sicil(user?.sicil || '');
          setZabita1Rutbe(user?.rank || '');
        } else {
          setZabita1Sicil(recordToEdit.detaylar.zabita1_sicil || recordToEdit.detaylar.zabita1Sicil || '');
          setZabita1Rutbe(recordToEdit.detaylar.zabita1Rutbe || recordToEdit.detaylar.muhurAcanUnvan || '');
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

    if (!muhurAcmaNedeni) {
      Alert.alert("Hata", "Lütfen Mühür Açma Nedeni alanını doldurun.");
      return;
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
      const currentYearForNo = new Date().getFullYear();
      const prefixForNo = `${currentYearForNo}/`;

      if (recordToEdit) {
        finalSeriNo = recordToEdit.seri_no;
      } else {
        try {
          if (!isOnline) throw new Error("offline");
          const { data: seriData, error: seriError } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'Mühür Açma Tutanağı')
            .ilike('seri_no', `${prefixForNo}%`);

          if (seriError) throw seriError;

          let nextSequence = 1;
          if (seriData && seriData.length > 0) {
            const sequences = seriData
              .map(doc => doc.seri_no)
              .map(no => parseInt(no.split('/')[1]) || 0);
            nextSequence = Math.max(...sequences) + 1;
          }
          finalSeriNo = `${prefixForNo}${nextSequence.toString().padStart(6, '0')}`;
        } catch (err) {
          console.warn('Seri No alınamadı, çevrimdışı numara üretiliyor:', err);
          const randomPart = Math.floor(100000 + Math.random() * 900000);
          finalSeriNo = `OFF-${currentYearForNo}/${randomPart}`;
        }
      }

      setSiraNo(finalSeriNo);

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

            .signature-table { width: 100%; margin-top: 60px; border-collapse: collapse; }
            .sig-cell { width: 33.33%; text-align: center; vertical-align: top; padding: 10px; }
            .sig-title { font-weight: bold; font-size: 11px; margin-bottom: 10px; text-decoration: underline; font-style: normal; }
            .sig-text { font-size: 11px; margin-bottom: 5px; min-height: 15px; font-style: normal; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-left" style="text-align: center; width: 100px;">
              <img src="${logoDataUri}" style="width: 100px; height: auto;" /><br>
              <span style="font-size: 11px; font-weight: bold; color: #103d7d; line-height: 1.2; display: inline-block; margin-top: 5px; font-style: normal;">MUDANYA<br>BELEDİYESİ</span>
            </div>
            <div class="header-center"><div class="title-main">ZABITA MÜDÜRLÜĞÜ</div><div class="title-sub">MÜHÜR AÇMA TUTANAĞI</div></div>
            <div class="header-right">№ ${finalSeriNo}</div>
          </div>
          
          <div class="info-section">
            <div class="row"><div class="label">İŞYERİ ÜNVANI</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriUnvani)}</div></div>
            <div class="row"><div class="label">İŞYERİ ADRESİ</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriAdresi)}</div></div>
            
            <div style="font-weight: bold; margin-top: 15px; margin-bottom: 5px; font-style: normal; color: #103d7d; text-decoration: underline;">İŞYERİ SAHİBİNİN / SORUMLUSUNUN</div>
            <div class="row"><div class="label">ADI SOYADI</div><div class="colon">:</div><div class="value">${escapeHtml(sahibiAdiSoyadi)}</div></div>
            <div class="row"><div class="label">T.C. KİMLİK NO.</div><div class="colon">:</div><div class="value">${escapeHtml(sahibiTcKimlik)} ${vergiNo ? `(V.No: ${escapeHtml(vergiNo)})` : ''}</div></div>
            <div class="row"><div class="label">MÜHÜRLEME NEDENİ</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaNedeni)}</div></div>
            <div class="row"><div class="label">KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaMakam)}</div></div>
            <div class="row"><div class="label">KARAR TARİHİ VE KARAR SAYISI</div><div class="colon">:</div><div class="value">${escapeHtml(kararTarihiSayisi)}</div></div>
            <div class="row"><div class="label">MÜHÜRLENME TARİH VE SAATİ</div><div class="colon">:</div><div class="value">${escapeHtml(ilkMuhurTarihi)} ${escapeHtml(ilkMuhurSaati)}</div></div>
            <div class="row"><div class="label">MÜHÜR AÇMA NEDENİ</div><div class="colon">:</div><div class="value">${escapeHtml(muhurAcmaNedeni)}</div></div>
          </div>

          <div class="paragraph">
            Yukarıda gerekli bilgileri verilen işyeri hakkında kapatma/mühürleme kararı <span class="dynamic-val">${escapeHtml(ilkMuhurTarihi)}</span> günü saat <span class="dynamic-val">${escapeHtml(ilkMuhurSaati)}</span>'da uygulanmış olup, yukarıda belirtilen sebep üzerine <span class="dynamic-val">${escapeHtml(islemTarihi)}</span> günü saat <span class="dynamic-val">${escapeHtml(islemSaati)}</span>'da tüm mühürler sökülmek suretiyle işyeri açılarak faaliyetine başlamıştır.
          </div>
          
          <div class="paragraph">
            İş bu tutanak mahallinde tanzimle birlikte imza altına alınmıştır. <span class="dynamic-val">${escapeHtml(islemTarihi)}</span>
          </div>

          <table class="signature-table">
            <tr>
              <td class="sig-cell">
                <div class="sig-title">İŞYERİ SAHİBİ / SORUMLUSU</div>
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
        turu: 'Mühür Açma Tutanağı',
        adi_soyadi: isyeriUnvani,
        tarih: islemTarihi,
        yazan_kullanici: user?.username,
        detaylar: {
          ...(recordToEdit ? recordToEdit.detaylar : {}),
          isyeriUnvani, isyeriAdresi, sahibiAdiSoyadi, sahibiTcKimlik, vergiDairesi, vergiNo, 
          muhurAcmaNedeni, aciklama, islemTarihi, islemSaati, isyeriSahibiUnvan,
          kapatmaNedeni, kapatmaMakam, kararTarihiSayisi, ilkMuhurTarihi, ilkMuhurSaati,
          zabita1Ad, zabita1Sicil, zabita1Rutbe, zabita2Ad, zabita2Sicil, zabita2Rutbe,
          orijinal_tutanak_id: seciliIsletmeRefId
        },
        onizleme_resmi: imageLocalUri
      };

      try {
        let pdfUrl = null;
        if (uri) {
           pdfUrl = await uploadFileToSupabase('tutanaklar', `MuhurAcma_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`, uri, 'application/pdf');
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

          // EGER BIR MUHURLU ISLETME SECILDIYSE ONUN DURUMUNU MUHURSUZ YAP (Listeden dusur)
          if (seciliIsletmeRefId) {
            // Orijinal kaydı çek ve detaylar json'unu güncelle
            const { data: originalData } = await supabase.from('tutanaklar').select('detaylar').eq('id', seciliIsletmeRefId).single();
            if (originalData) {
              const updatedDetaylar = { ...originalData.detaylar, status: 'Mühürsüz' };
              await supabase.from('tutanaklar').update({ detaylar: updatedDetaylar }).eq('id', seciliIsletmeRefId);
            }
          }
        }
      } catch (e) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", e);
        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz. Lütfen internet bağlantınızı kontrol edin.');
           setYukleniyor(false);
           return;
        }

        const syncTask = {
           turu: 'Mühür Açma Tutanağı',
           yeniKayit: offlineKayit,
           filesToUpload: []
        };
        
        if (uri) {
          syncTask.filesToUpload.push({
             localUri: uri,
             dosyaAdi: `MuhurAcma_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`,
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
        
        // Cihaz offline iken mühür durumu nasıl güncellenir?
        // Bu senaryoda sync işlemi arka planda insert yapınca asıl mühürleme kaydı Mühürlü kalmaya devam eder.
        // Ancak bu, çok nadir bir uç senaryo (offline mühür açma). Basit tutmak adına şimdilik offline güncelleme desteği eklemiyoruz, offline asıl kaydı oluşturur.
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
              <Text style={styles.subTitle} adjustsFontSizeToFit numberOfLines={1}>MÜHÜR AÇMA TUTANAĞI</Text>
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
                          setKararTarihiSayisi(secilen.detaylar?.kararTarihiSayisi || '');
                          setIlkMuhurTarihi(secilen.detaylar?.islemTarihi || secilen.detaylar?.tarih || secilen.detaylar?.ilkMuhurTarihi || '');
                          setIlkMuhurSaati(secilen.detaylar?.islemSaati || secilen.detaylar?.saat || secilen.detaylar?.ilkMuhurSaati || '');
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
            <Text style={[styles.label, {marginTop: 15, marginBottom: 5, fontSize: 13, textDecorationLine: 'underline'}]}>İŞYERİ SAHİBİNİN / SORUMLUSUNUN</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>ADI SOYADI :</Text>
              <TextInput style={styles.inputUnderline} value={sahibiAdiSoyadi} onChangeText={setSahibiAdiSoyadi} />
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
              <Text style={styles.label}>MÜHÜRLEME NEDENİ :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaNedeni} onChangeText={setKapatmaNedeni} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>KARARI VEREN MAKAM :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaMakam} onChangeText={setKapatmaMakam} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>KARAR TARİHİ VE KARAR SAYISI :</Text>
              <TextInput style={styles.inputUnderline} value={kararTarihiSayisi} onChangeText={setKararTarihiSayisi} />
            </View>
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
              <View style={[styles.inputGroup, {flex: 1, marginRight: 10}]}>
                <Text style={styles.label}>MÜHÜRLENME TARİHİ :</Text>
                <TextInput style={styles.inputUnderline} value={ilkMuhurTarihi} onChangeText={setIlkMuhurTarihi} placeholder="GG.AA.YYYY" />
              </View>
              <View style={[styles.inputGroup, {flex: 0.8}]}>
                <Text style={styles.label}>SAATİ :</Text>
                <TextInput style={styles.inputUnderline} value={ilkMuhurSaati} onChangeText={setIlkMuhurSaati} placeholder="SS:DD" />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>MÜHÜR AÇMA NEDENİ :</Text>
              <TextInput style={styles.inputUnderline} value={muhurAcmaNedeni} onChangeText={setMuhurAcmaNedeni} />
            </View>
            
            <View style={styles.infoTextContainer}>
              <Text style={[styles.paragraphText, {lineHeight: 30}]}>
                Yukarıda gerekli bilgileri verilen işyeri hakkında kapatma/mühürleme kararı <Text style={styles.dynamicSpan}>{ilkMuhurTarihi}</Text> günü saat <Text style={styles.dynamicSpan}>{ilkMuhurSaati}</Text>'da uygulanmış olup, yukarıda belirtilen sebep üzerine{' '}
                <TextInput style={[styles.inputUnderline, {width: 90, textAlign: 'center', paddingVertical: 0, marginHorizontal: 2}]} value={islemTarihi} onChangeText={setIslemTarihi} placeholder="GG.AA.YYYY" />
                {' '}günü saat{' '}
                <TextInput style={[styles.inputUnderline, {width: 60, textAlign: 'center', paddingVertical: 0, marginHorizontal: 2}]} value={islemSaati} onChangeText={setIslemSaati} placeholder="SS:DD" />
                {' '}'da tüm mühürler sökülmek suretiyle işyeri açılarak faaliyetine başlamıştır.
              </Text>
            </View>

            <View style={styles.signatureSection}>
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
