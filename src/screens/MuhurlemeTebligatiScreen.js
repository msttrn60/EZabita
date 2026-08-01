import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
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
import { captureRef } from 'react-native-view-shot';
import { mudanyaLogoBase64 } from '../utils/logos';
import * as Location from 'expo-location';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Asset } from 'expo-asset';
import ChoiceDropdown from '../components/ChoiceDropdown';
import * as ImagePicker from 'expo-image-picker';

// Helper for escaping HTML
const escapeHtml = (unsafe) => {
  if (unsafe == null) return '';
  return unsafe.toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};


export default function MuhurlemeTebligatiScreen({ navigation, route, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const { recordToEdit } = route?.params || {};
  
  const [tarih, setTarih] = useState(new Date().toLocaleDateString('tr-TR'));
  const [cilt, setCilt] = useState('A');
  const [siraNo, setSiraNo] = useState('Oto.');
  
  const [isyeriUnvani, setIsyeriUnvani] = useState('');
  const [isyeriAdresi, setIsyeriAdresi] = useState('');
  const [sahibiAdiSoyadi, setSahibiAdiSoyadi] = useState('');
  const [sahibiTcKimlik, setSahibiTcKimlik] = useState('');
  const [sahibiTel, setSahibiTel] = useState('');
  const [kapatmaNedeni, setKapatmaNedeni] = useState('');
  const [kapatmaMakam, setKapatmaMakam] = useState('');
  const [kararTarihiSayisi, setKararTarihiSayisi] = useState('');
  const [uygulanmaTarihi, setUygulanmaTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [tebligTarihi, setTebligTarihi] = useState(new Date().toLocaleDateString('tr-TR'));
  const [sureGun, setSureGun] = useState('3');
  
  const calculateUygulanmaTarihi = (gunStr, baslangicTarihi) => {
    if (!gunStr) return '';
    const g = parseInt(gunStr, 10);
    const parts = baslangicTarihi.split('.');
    let d = new Date();
    if (parts.length === 3) {
      d = new Date(parts[2], parts[1] - 1, parts[0]);
    }
    d.setDate(d.getDate() + g);
    return d.toLocaleDateString('tr-TR');
  };

  const handleSureGunChange = (text) => {
    const gunStr = text.replace(/[^0-9]/g, '');
    setSureGun(gunStr);
    setUygulanmaTarihi(calculateUygulanmaTarihi(gunStr, tebligTarihi));
  };
  
  const handleTebligTarihiChange = (text) => {
    setTebligTarihi(text);
    if (text.length === 10) {
      setUygulanmaTarihi(calculateUygulanmaTarihi(sureGun, text));
    }
  };
  const [tebellugEden, setTebellugEden] = useState('');
  const [tebellugEdenUnvan, setTebellugEdenUnvan] = useState('');
  const [tebellugEdenTc, setTebellugEdenTc] = useState('');
  const [tebligEden1, setTebligEden1] = useState('');
  const [sicilNo1, setSicilNo1] = useState('');
  const [tebligEden2, setTebligEden2] = useState('');
  const [sicilNo2, setSicilNo2] = useState('');
  
  const [rutbe1, setRutbe1] = useState('');
  const [rutbe2, setRutbe2] = useState('');
  const [kullanicilar, setKullanicilar] = useState([]);
  const [medyalar, setMedyalar] = useState([]);
  
  const [yukleniyor, setYukleniyor] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    if (user && !recordToEdit) {
      setTebligEden1(`${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim());
      setSicilNo1(user?.sicil || '');
      setRutbe1(user?.rank || '');
    }

    if (recordToEdit) {
      setTarih(recordToEdit.detaylar?.tarih || recordToEdit.tarih || new Date().toLocaleDateString('tr-TR'));
      setIsyeriUnvani(recordToEdit.detaylar?.isyeriUnvani || recordToEdit.adi_soyadi || '');
      setSiraNo(recordToEdit.seri_no || '');
      
      if (recordToEdit.detaylar) {
        setCilt(recordToEdit.detaylar.cilt || 'A');
        setIsyeriAdresi(recordToEdit.detaylar.isyeriAdresi || '');
        setSahibiAdiSoyadi(recordToEdit.detaylar.sahibiAdiSoyadi || '');
        setSahibiTcKimlik(recordToEdit.detaylar.sahibiTcKimlik || '');
        setSahibiTel(recordToEdit.detaylar.sahibiTel || '');
        setKapatmaNedeni(recordToEdit.detaylar.kapatmaNedeni || '');
        setKapatmaMakam(recordToEdit.detaylar.kapatmaMakam || '');
        setKararTarihiSayisi(recordToEdit.detaylar.kararTarihiSayisi || '');
        setUygulanmaTarihi(recordToEdit.detaylar.uygulanmaTarihi || new Date().toLocaleDateString('tr-TR'));
        setTebligTarihi(recordToEdit.detaylar.tebligTarihi || new Date().toLocaleDateString('tr-TR'));
        setSureGun(recordToEdit.detaylar.sureGun || '3');
        setTebellugEden(recordToEdit.detaylar.tebellugEden || '');
        setTebellugEdenUnvan(recordToEdit.detaylar.tebellugEdenUnvan || '');
        setTebellugEdenTc(recordToEdit.detaylar.tebellugEdenTc || '');
        
        const t1 = recordToEdit.detaylar.tebligEden1 || '';
        setTebligEden1(t1);
        
        const currentUserFullName = user ? `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim() : '';
        if (t1 === currentUserFullName && !recordToEdit.detaylar.rutbe1) {
          setSicilNo1(user?.sicil || '');
          setRutbe1(user?.rank || '');
        } else {
          setSicilNo1(recordToEdit.detaylar.sicilNo1 || '');
          setRutbe1(recordToEdit.detaylar.rutbe1 || '');
        }
        
        setTebligEden2(recordToEdit.detaylar.tebligEden2 || '');
        setSicilNo2(recordToEdit.detaylar.sicilNo2 || '');
        setRutbe2(recordToEdit.detaylar.rutbe2 || '');
        setMedyalar(recordToEdit.detaylar.medya_urlleri || []);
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

  const pickMedia = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Reddedildi', 'Medya galerisine erişim izni gereklidir.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 0.5,
        allowsMultipleSelection: true,
      });
      if (!result.canceled && result.assets) {
        setMedyalar(prev => [...prev, ...result.assets.map(a => a.uri)]);
      }
    } catch (error) {
      console.warn("Medya seçilirken hata:", error);
    }
  };

  const handleKaydet = async () => {
    if (!sahibiAdiSoyadi || !kapatmaNedeni) {
      Alert.alert("Hata", "Lütfen Sahibinin Adı Soyadı ve Kapatma Nedeni alanlarını doldurun.");
      return;
    }

    setYukleniyor(true);
    try {
      const netInfo = await NetInfo.fetch();
      const isOnline = netInfo.isConnected;
      
      let { status } = await Location.requestForegroundPermissionsAsync();
      let locationStr = "Konum alınamadı";
      if (status === 'granted') {
        try {
          let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          locationStr = `${location.coords.latitude}, ${location.coords.longitude}`;
        } catch(e) {
          console.warn("Konum alınırken hata:", e);
        }
      }

      
        let finalSeriNo = siraNo;
        const currentYear = new Date().getFullYear();
        const prefix = `${currentYear}/`;

        // Capture Thumbnail
        let imageLocalUri = null;
        if (Platform.OS !== 'web') {
          try {
            imageLocalUri = await captureRef(formRef, { format: "jpg", quality: 0.8 });
          } catch (shotErr) {
            console.warn("Ekran resmi yakalanamadı:", shotErr);
          }
        }


      const generateSiraNo = async () => {
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'Mühürleme Tebligatı')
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
            while (!isUnique && retries < 5) {
              const { data } = await supabase
                .from('tutanaklar')
                .select('id')
                .eq('turu', 'Mühürleme Tebligatı')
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

      let filesToUpload = [];
      let uploadedMedyalar = [...medyalar];

      for (let i = 0; i < uploadedMedyalar.length; i++) {
        if (!uploadedMedyalar[i].startsWith('http')) {
          const actualExt = uploadedMedyalar[i].endsWith('.mp4') || uploadedMedyalar[i].includes('video') ? 'mp4' : 'jpg';
          const actualMime = actualExt === 'mp4' ? 'video/mp4' : 'image/jpeg';
          const actualFileName = `Medya_${Date.now()}_${i}.${actualExt}`;
          filesToUpload.push({
            localUri: uploadedMedyalar[i],
            dosyaAdi: actualFileName,
            mimeType: actualMime,
            dbField: 'detaylar.medya_urlleri',
            isArray: true,
            index: i
          });
        }
      }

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
            .row { display: flex; margin-bottom: 8px; align-items: flex-start; }
            .label { width: 320px; font-weight: bold; font-size: 14px; text-transform: uppercase; color: #000; }
            .colon { width: 20px; text-align: center; font-weight: bold; color: #000; }
            .value { flex: 1; border-bottom: 1px dotted #000; padding-bottom: 2px; font-size: 16px; font-family: 'Courier New', Courier, monospace; font-style: italic; font-weight: bold; color: #1e3a8a; }
            .value-container { flex: 1; display: flex; align-items: center; }
            .paragraph { margin-top: 30px; line-height: 1.8; text-indent: 40px; text-align: justify; font-size: 15px; color: #000; }
            .signature-section { display: flex; justify-content: space-between; margin-top: 40px; font-size: 14px; font-weight: bold; text-align: center; }
            .sig-box { width: 25%; }
            .sig-title { text-decoration: underline; margin-bottom: 10px; color: #000; }
            .sig-text { font-family: 'Courier New', Courier, monospace; font-style: italic; color: #1e3a8a; font-size: 16px; margin-bottom: 5px; }
            .sub-label { font-weight: bold; font-size: 14px; text-transform: uppercase; color: #000; margin-left: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-left" style="text-align: center; width: 100px;">
              <img src="${logoDataUri}" style="width: 80px; height: auto;" /><br>
              <span style="font-size: 11px; font-weight: bold; color: #103d7d; line-height: 1.2; display: inline-block; margin-top: 5px;">MUDANYA<br>BELEDİYESİ</span>
            </div>
            <div class="header-center"><div class="title-main">ZABITA MÜDÜRLÜĞÜ</div><div class="title-sub">İŞYERİ KAPATMA / MÜHÜRLEME TEBLİGATI</div></div>
            <div class="header-right"><span style="color: #000;">№</span> &nbsp;&nbsp; ${finalSeriNo}</div>
          </div>
          
          <div class="row" style="margin-top: 30px;"><div class="label">KAPATILACAK YERİN ÜNVANI</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriUnvani)}</div></div>
          <div class="row"><div class="label">KAPATILACAK YERİN ADRESİ</div><div class="colon">:</div><div class="value">${escapeHtml(isyeriAdresi)}</div></div>
          
          <div class="row" style="margin-top: 15px;"><div class="label" style="text-decoration: underline; width: 100%;">KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</div></div>
          <div class="row">
            <div class="label" style="padding-left: 0px;">ADI SOYADI</div><div class="colon">:</div>
            <div class="value-container">
               <div class="value">${escapeHtml(sahibiAdiSoyadi)}</div>
               <div style="font-weight: bold; margin-left: 10px; margin-right: 5px;">Tel=</div>
               <div class="value" style="flex: 0.5;">${escapeHtml(sahibiTel)}</div>
            </div>
          </div>
          <div class="row"><div class="label">T.C. KİMLİK NO.</div><div class="colon">:</div><div class="value">${escapeHtml(sahibiTcKimlik)}</div></div>
          <div class="row"><div class="label">KAPATMA / MÜHÜRLEME NEDENİ</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaNedeni)}</div></div>
          <div class="row"><div class="label">KAPATMA KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">${escapeHtml(kapatmaMakam)}</div></div>
          <div class="row"><div class="label">KARAR TARİHİ VE KARAR SAYISI</div><div class="colon">:</div><div class="value">${escapeHtml(kararTarihiSayisi)}</div></div>

          <div class="paragraph">
            İşletmekte olduğunuz işyeriniz hakkında yukarıda gerekli bilgileri verilen kapatma/mühürleme kararı 
            <span style="font-weight: bold; color: #1e3a8a;">${escapeHtml(uygulanmaTarihi)}</span> tarihinde uygulanacağından dolayı, işyerinizden gerekli tedbirleri almanız ve kapatılmaya / 
            mühürlemeye hazır bulundurmanız hususu tarafınıza tebliğ olunur.
          </div>
          
          <div class="signature-section" style="margin-top: 100px;">
            <div class="sig-box">
               <div class="sig-title" style="text-decoration: none;">TEBELLÜĞ EDEN</div>
               <div class="sig-text">${escapeHtml(tebellugEden)}</div>
            </div>
            <div class="sig-box">
               <div class="sig-title" style="text-decoration: none;">TEBLİĞ TARİHİ</div>
               <div class="sig-text">${escapeHtml(tebligTarihi)}</div>
            </div>
            <div class="sig-box">
               <div class="sig-title" style="text-decoration: none;">TEBLİĞ EDEN</div>
               <div class="sig-text">${escapeHtml(tebligEden1)}</div>
               <div class="sig-text">${escapeHtml(rutbe1)}</div>
               <div class="sig-text">${escapeHtml(sicilNo1)}</div>
            </div>
            <div class="sig-box">
               <div class="sig-title" style="text-decoration: none;">TEBLİĞ EDEN</div>
               <div class="sig-text">${escapeHtml(tebligEden2)}</div>
               <div class="sig-text">${escapeHtml(rutbe2)}</div>
               <div class="sig-text">${escapeHtml(sicilNo2)}</div>
            </div>
          </div>
        </body>
        </html>
      `;

      
      let uri = null;
      if (Platform.OS !== 'web') {
        const printResult = await Print.printToFileAsync({ html: htmlContent });
        uri = printResult.uri;
        filesToUpload.push({
          localUri: uri,
          dosyaAdi: `MuhurlemeTebligati_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`,
          mimeType: 'application/pdf',
          dbField: 'pdf_uri',
          isArray: false
        });
        
        if (imageLocalUri) {
          filesToUpload.push({
            localUri: imageLocalUri,
            dosyaAdi: `onizleme_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.jpg`,
            mimeType: 'image/jpeg',
            dbField: 'onizleme_resmi',
            isArray: false
          });
        }
      }

      const offlineKayit = {
        seri_no: finalSeriNo,
        turu: 'Mühürleme Tebligatı',
        onizleme_resmi: imageLocalUri,

        adi_soyadi: isyeriUnvani,
        tarih: tarih,
        yazan_kullanici: user?.username,
        detaylar: {
          ...(recordToEdit ? recordToEdit.detaylar : {}),
          isyeriUnvani, isyeriAdresi, sahibiAdiSoyadi, sahibiTcKimlik, sahibiTel, kapatmaNedeni, kapatmaMakam, kararTarihiSayisi, uygulanmaTarihi, tebligTarihi, sureGun,
          tebellugEden, tebellugEdenUnvan, tebellugEdenTc, tebligEden1, sicilNo1, rutbe1, tebligEden2, sicilNo2, rutbe2,
          medya_urlleri: uploadedMedyalar, // temporary, will be updated online or preserved for offline
          konum: locationStr,
          status: recordToEdit?.detaylar?.status || 'Devam Ediyor'
        }
      };

      try {
        if (!isOnline) throw new Error("offline");
        let isUploadError = false;
        let pdfUrl = null;
        let onizlemeUrl = null;

        for (let file of filesToUpload) {
          try {
             const url = await uploadFileToSupabase('tutanaklar', file.dosyaAdi, file.localUri, file.mimeType);
             if (url) {
               if (file.dbField === 'pdf_uri') pdfUrl = url;
               else if (file.dbField === 'onizleme_resmi') onizlemeUrl = url;
               else if (file.isArray) uploadedMedyalar[file.index] = url;
             }
          } catch(err) {
             isUploadError = true;
             break;
          }
        }
        
        if (isUploadError) throw new Error("Dosya Yükleme Hatası - Çevrimdışı moda geçiliyor");

        const yeniKayit = { ...offlineKayit, pdf_uri: pdfUrl };
        if (onizlemeUrl) yeniKayit.onizleme_resmi = onizlemeUrl;

        yeniKayit.detaylar.medya_urlleri = uploadedMedyalar;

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
           turu: 'Mühürleme Tebligatı',
           yeniKayit: offlineKayit,
           filesToUpload: filesToUpload
        };
        
        await OfflineSyncService.saveToQueue(syncTask);
        Alert.alert("Çevrimdışı Kaydedildi", "İnternet bağlantısı kurulamadı. Kaydınız cihaza kaydedildi, internet geldiğinde otomatik yüklenecektir.");
      }

      navigation.replace('YazilanCezalar');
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
          <View ref={formRef} collapsable={false} style={[styles.formCard, { backgroundColor: '#fff' }]}>
          <View style={styles.headerRow}>
            <View style={{alignItems: 'center', width: 80}}>
              <Image source={require('../../mudanyabelediyelogo.png')} style={{width: 70, height: 70, resizeMode: 'contain'}} />
              <Text style={{fontSize: 9, fontWeight: 'bold', color: theme.primary, textAlign: 'center', marginTop: 2, width: 80}}>MUDANYA{'\n'}BELEDİYESİ</Text>
            </View>
            <View style={styles.centerTitleCol}>
              <Text style={styles.mainTitle}>ZABITA MÜDÜRLÜĞÜ</Text>
              <Text style={styles.subTitle} adjustsFontSizeToFit numberOfLines={1}>İŞYERİ KAPATMA / MÜHÜRLEME TEBLİGATI</Text>
            </View>
            <View style={styles.rightInfoCol}>
              <TextInput style={[styles.inputUnderline, styles.textRight, styles.boldText]} value={tarih} onChangeText={setTarih} placeholder="GG/AA/YYYY" />
              <View style={styles.inlineRow}>
                <Text style={styles.labelFixed}>CİLT : </Text>
                <TextInput style={[styles.inputUnderline, styles.flex1, styles.boldText, {color: 'red'}]} value={cilt} onChangeText={setCilt} />
              </View>
              <View style={styles.inlineRow}>
                <Text style={styles.labelFixed}>SIRA No : </Text>
                <TextInput style={[styles.inputUnderline, styles.flex1, styles.boldText, {color: 'red'}]} value={siraNo} editable={false} placeholder="Oto." />
              </View>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.formBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ÜNVANI :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriUnvani} onChangeText={setIsyeriUnvani} placeholder="Örn: Siteler Kahvehanesi" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ADRESİ :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriAdresi} onChangeText={setIsyeriAdresi} placeholder="Örn: Güzelyalı Siteler Mah..." />
            </View>
            
            <Text style={[styles.label, {color: '#dc2626', marginTop: 10, marginBottom: 5, width: '100%'}]} numberOfLines={1} adjustsFontSizeToFit>KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</Text>
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
              <View style={[styles.inputGroup, {flex: 2, marginRight: 10}]}>
                <Text style={styles.label}>ADI SOYADI :</Text>
                <TextInput style={styles.inputUnderline} value={sahibiAdiSoyadi} onChangeText={setSahibiAdiSoyadi} placeholder="Ad Soyad" />
              </View>
              <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>TELEFON :</Text>
                <TextInput style={styles.inputUnderline} value={sahibiTel} onChangeText={(text) => setSahibiTel(text.replace(/[^0-9]/g, ''))} keyboardType="phone-pad" maxLength={11} placeholder="05XX..." />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>T.C. KİMLİK NO. :</Text>
              <TextInput style={styles.inputUnderline} value={sahibiTcKimlik} onChangeText={(text) => setSahibiTcKimlik(text.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={11} placeholder="11 Haneli T.C." />
            </View>
            <View style={[styles.inputGroup, { alignItems: 'center' }]}>
              <Text style={styles.label}>KAPATMA / MÜHÜRLEME NEDENİ :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaNedeni} onChangeText={setKapatmaNedeni} placeholder="Kaymakamlık Makamının..." />
              <TouchableOpacity style={{ margin: 5, backgroundColor: theme.primary, padding: 8, borderRadius: 5, flexDirection: 'row', alignItems: 'center' }} onPress={pickMedia}>
                <MaterialCommunityIcons name="camera-plus" size={16} color="#fff" />
                <Text style={{ color: '#fff', fontSize: 10, marginLeft: 4 }}>Medya</Text>
              </TouchableOpacity>
            </View>
            {medyalar.length > 0 && (
              <View style={[{ flexDirection: 'row', marginBottom: 12 }, { padding: 5, backgroundColor: '#f9f9f9' }]}>
                <Text style={{ fontSize: 10, fontWeight: 'bold', marginRight: 10 }}>Seçilen Medyalar:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {medyalar.map((uri, index) => (
                    <View key={index} style={{ marginRight: 10, position: 'relative', marginTop: 5 }}>
                      <Image source={{ uri }} style={{ width: 40, height: 40, borderRadius: 4 }} />
                      <TouchableOpacity 
                        style={{ position: 'absolute', top: -5, right: -5, backgroundColor: 'red', borderRadius: 10, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}
                        onPress={() => setMedyalar(prev => prev.filter((_, i) => i !== index))}
                      >
                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>X</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA KARARI VEREN MAKAM :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaMakam} onChangeText={setKapatmaMakam} placeholder="Örn: Mudanya Kaymakamlığı..." />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KARAR TARİHİ VE KARAR SAYISI :</Text>
              <TextInput style={styles.inputUnderline} value={kararTarihiSayisi} onChangeText={setKararTarihiSayisi} placeholder="Örn: 10.06.2026 tarih ve 2026/759" />
            </View>

            <View style={{ marginTop: 15, marginBottom: 15, padding: 10, backgroundColor: 'rgba(220, 38, 38, 0.1)', borderRadius: 8, borderWidth: 1, borderColor: '#fca5a5' }}>
              <Text style={{ fontSize: 13, textAlign: 'justify', lineHeight: 22, color: theme.text }}>
                İşletmekte olduğunuz işyeriniz hakkında yukarıda gerekli bilgileri verilen kapatma/mühürleme kararı
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
                <TextInput 
                  style={{ borderBottomWidth: 1, borderBottomColor: theme.primary, width: 85, fontSize: 14, textAlign: 'center', padding: 2, fontWeight: 'bold', color: theme.primary }} 
                  value={uygulanmaTarihi} 
                  onChangeText={setUygulanmaTarihi} 
                  placeholder="GG.AA.YYYY" 
                  maxLength={10}
                />
                <Text style={{ fontSize: 13, color: theme.text, marginLeft: 5 }}>
                  tarihinde uygulanacağından
                </Text>
              </View>
              <Text style={{ fontSize: 13, textAlign: 'justify', lineHeight: 22, color: theme.text }}>
                dolayı, işyerinizde gerekli tedbirleri almanız ve kapatmaya / mühürlemeye hazır bulundurmanız hususu tarafınıza tebliğ olunur.
              </Text>
            </View>

            <View style={styles.signatureSection}>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>Tebellüğ Eden</Text>
                <TextInput style={styles.inputUnderlineCenter} value={tebellugEden} onChangeText={setTebellugEden} placeholder="Adı Soyadı" />
                <TextInput style={styles.inputUnderlineCenter} value={tebellugEdenUnvan} onChangeText={setTebellugEdenUnvan} placeholder="Unvanı" />
                <TextInput style={styles.inputUnderlineCenter} value={tebellugEdenTc} onChangeText={setTebellugEdenTc} placeholder="T.C. Kimlik No" keyboardType="numeric" maxLength={11} />
                <Text style={{fontSize: 10, fontWeight: 'bold', marginTop: 10, textAlign: 'center'}}>Tebliğ Tarihi:</Text>
                <TextInput style={[styles.inputUnderlineCenter, {marginTop: 2}]} value={tebligTarihi} onChangeText={handleTebligTarihiChange} placeholder="GG.AA.YYYY" maxLength={10} />
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>TEBLİĞ EDEN (Siz)</Text>
                <View style={styles.readOnlySigBox}>
                  <Text style={styles.readOnlySigText}>{tebligEden1}</Text>
                  <Text style={styles.readOnlySigText}>{rutbe1}</Text>
                  <Text style={styles.readOnlySigText}>{sicilNo1}</Text>
                </View>
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>TEBLİĞ EDEN (Seçiniz)</Text>
                <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5, justifyContent: 'center', height: 40}}>
                  {kullanicilar.length > 0 ? (
                    <ChoiceDropdown
                      value={tebligEden2}
                      placeholder="Memur Seçin..."
                      options={kullanicilar.map(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim())}
                      onChange={(itemValue) => {
                        if (itemValue) {
                          const secilen = kullanicilar.find(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim() === itemValue);
                          if (secilen) {
                            setTebligEden2(itemValue);
                            setSicilNo2(secilen.sicil || '');
                            setRutbe2(secilen.rank || '');
                          }
                        } else { setTebligEden2(''); setSicilNo2(''); setRutbe2(''); }
                      }}
                    />
                  ) : (
                    <Text style={{color: theme.primary, fontSize: 12, paddingVertical: 6}}>Kullanıcılar yükleniyor...</Text>
                  )}
                </View>
                <TextInput style={styles.inputUnderlineCenter} value={rutbe2} onChangeText={setRutbe2} placeholder="Unvanı" editable={false} />
                <TextInput style={styles.inputUnderlineCenter} value={sicilNo2} onChangeText={setSicilNo2} placeholder="Sicil No" editable={false} />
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

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  contentContainer: { padding: 15 },
  formCard: { backgroundColor: '#EBF4F9', padding: 20, borderRadius: 10, borderWidth: 1, borderColor: '#103d7d' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  logoPlaceholder: { width: 70, height: 70, borderRadius: 35, borderWidth: 2, borderColor: '#103d7d', justifyContent: 'center', alignItems: 'center', backgroundColor: theme.surface },
  logoText: { fontSize: 9, fontWeight: 'bold', color: theme.primary, textAlign: 'center' },
  centerTitleCol: { flex: 1, alignItems: 'center', paddingHorizontal: 5 },
  mainTitle: { fontSize: 18, fontWeight: 'bold', color: theme.primary, textAlign: 'center' },
  subTitle: { fontSize: 18, fontWeight: '900', color: theme.primary, textAlign: 'center', marginTop: 4, width: '100%' },
  rightInfoCol: { width: 110 },
  textRight: { textAlign: 'right' },
  boldText: { fontWeight: 'bold' },
  flex1: { flex: 1 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  labelFixed: { fontSize: 12, fontWeight: 'bold', color: theme.primary },
  divider: { height: 2, backgroundColor: theme.primary, marginVertical: 15 },
  formBody: { flex: 1 },
  inputGroup: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  label: { width: 140, fontSize: 13, fontWeight: 'bold', color: theme.primary, marginTop: 5 },
  inputUnderline: { flex: 1, borderBottomWidth: 1, borderBottomColor: '#103d7d', fontSize: 14, color: theme.primary, paddingBottom: 2, paddingTop: 4 },
  multilineInput: { textAlignVertical: 'top', minHeight: 60 },
  infoParagraphBox: { marginTop: 20, paddingHorizontal: 10 },
  infoText: { fontSize: 13, color: theme.primary, lineHeight: 22, textAlign: 'justify' },
  inlineInput: { borderBottomWidth: 1, borderBottomColor: '#103d7d', minWidth: 40, textAlign: 'center', color: theme.primary, fontWeight: 'bold', marginHorizontal: 5 },
  signatureSection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 40 },
  signatureCol: { width: '30%', alignItems: 'center' },
  sigTitle: { fontSize: 12, fontWeight: 'bold', color: theme.primary, marginBottom: 20, textAlign: 'center' },
  inputUnderlineCenter: { borderBottomWidth: 1, borderBottomColor: '#103d7d', fontSize: 13, color: theme.primary, textAlign: 'center', width: '100%', paddingBottom: 2 },
  sicilRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginTop: 8 },
  fixedLabelMini: { fontSize: 11, fontWeight: 'bold', color: theme.primary, marginRight: 4 },
  saveButton: { backgroundColor: '#dc2626', flexDirection: 'row', padding: 15, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
