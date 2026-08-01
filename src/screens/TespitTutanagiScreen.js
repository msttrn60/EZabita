import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, Platform, ActivityIndicator, Image, KeyboardAvoidingView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import * as ImagePicker from 'expo-image-picker';
import { captureRef } from 'react-native-view-shot';
import ChoiceDropdown from '../components/ChoiceDropdown';
import LiveOcrScanner from '../components/LiveOcrScanner';
import * as Location from 'expo-location';

import { supabase } from '../config/supabase';
import { fetchPastDataByTC } from '../utils/pastDataHelper';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { OfflineSyncService } from '../services/OfflineSyncService';
import { getUsersWithCache } from '../utils/userCache';
import NetInfo from '@react-native-community/netinfo';
import { iller, ilceler } from '../utils/iller-ilceler';

function escapeHtml(v) {
  return String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function vod(v) { const t = String(v ?? '').trim(); return t || ''; }

export default function TespitTutanagiScreen({ navigation, user, route }) {
  const { recordToEdit } = route.params || {};
  const [medyalar, setMedyalar] = useState([]);
  const formRef = useRef();

  const emptyForm = () => ({
    adiSoyadi: '',
    evAdresi: '',
    isAdresi: '',
    babaAdi: '',
    anneAdi: '',
    dogumYeri: '',
    dogumTarihi: '',
    il: '',
    ilce: '',
    mahalle: '',
    tcKimlikNo: '',
    vergiNo: '',
    vergiDairesi: '',
    faaliyetKonusu: '',
    telefon: '',
    tespitTarihi: new Date().toLocaleDateString('tr-TR'),
    tespitSaati: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    tespitYer: '',
    aciklama: '',
    kanunTuru: 'B.E.Y.Y. Madde',
    kanunMaddesi: '',
    tanzimTarihi: new Date().toLocaleDateString('tr-TR'),
    tebligTarihi: new Date().toLocaleDateString('tr-TR'),
    zabita1_ad: user ? (user?.firstName + ' ' + user?.lastName) : '',
    zabita1_rutbe: user?.rank || '',
    zabita1_sicil: user?.sicil || '',
    zabita2_ad: '',
    zabita2_rutbe: '',
    zabita2_sicil: '',
    tebellugEden: '',
  });

  const [seriNo, setSeriNo] = useState('Oto.');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [logoBase64, setLogoBase64] = useState(null);
  const [kullanicilar, setKullanicilar] = useState([]);
  const [formData, setFormData] = useState(emptyForm());
  const [ocrVisible, setOcrVisible] = useState(false);
  const [lastMatchedTC, setLastMatchedTC] = useState(null);

  const handleTCChange = async (v) => {
    setFormData(prev => ({ ...prev, tcKimlikNo: v }));

    // Eşleşme bozulursa verileri temizle
    if (lastMatchedTC && v !== lastMatchedTC) {
      setFormData(prev => ({
        ...prev,
        adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', anneAdi: '', 
        dogumYeri: '', dogumTarihi: '', telefon: '', il: '', ilce: '', 
        mahalle: '', vergiDairesi: '', vergiNo: '', faaliyetKonusu: '',
        tcKimlikNo: v
      }));
      setLastMatchedTC(null);
    }

    if (v && v.length === 11) {
      setYukleniyor(true);
      const pastData = await fetchPastDataByTC(v);
      setYukleniyor(false);

      if (pastData) {
        setFormData(prev => ({
          ...prev,
          adiSoyadi: pastData.adiSoyadi || pastData.sucluAdi || pastData.tebellugEden || prev.adiSoyadi,
          evAdresi: pastData.evAdresi || pastData.sucluEvAdresi || pastData.sucluEvAdres || pastData.sucluAdres || prev.evAdresi,
          isAdresi: pastData.isAdresi || pastData.sucluIsAdres || pastData.is_adresi || prev.isAdresi,
          babaAdi: pastData.babaAdi || pastData.sucluBabaAdi || pastData.baba_adi || prev.babaAdi,
          anneAdi: pastData.anneAdi || pastData.sucluAnneAdi || pastData.anne_adi || prev.anneAdi,
          dogumYeri: pastData.dogumYeri || pastData.sucluDogumYeri || pastData.dogum_yeri || prev.dogumYeri,
          dogumTarihi: pastData.dogumTarihi || pastData.sucluDogumTarihi || pastData.dogum_tarihi || prev.dogumTarihi,
          telefon: pastData.telefon || pastData.sucluTelefon || prev.telefon,
          il: pastData.il || pastData.sucluIl || prev.il,
          ilce: pastData.ilce || pastData.sucluIlce || prev.ilce,
          mahalle: pastData.mahalle || pastData.sucluMahalle || prev.mahalle,
          vergiDairesi: pastData.vergiDairesi || pastData.sucluVergiDairesi || pastData.vergi_dairesi || prev.vergiDairesi,
          vergiNo: pastData.vergiNo || pastData.sucluVergiNo || pastData.vergi_no || prev.vergiNo,
          faaliyetKonusu: pastData.faaliyetKonusu || pastData.sucluFaaliyet || pastData.faaliyet_konusu || prev.faaliyetKonusu,
        }));
        setLastMatchedTC(v);
        Alert.alert('Eşleşme Bulundu', 'Kişi bilgileri veritabanından başarıyla çekildi.');
      } else {
        Alert.alert('Bilgi', 'Eşleşme bulunamadı.');
      }
    }
  };

  const handleVergiNoChange = async (v) => {
    setFormData(prev => ({ ...prev, vergiNo: v }));

    // Eşleşme bozulursa verileri temizle
    if (lastMatchedTC && v !== lastMatchedTC) {
      setFormData(prev => ({
        ...prev,
        adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', anneAdi: '', 
        dogumYeri: '', dogumTarihi: '', telefon: '', il: '', ilce: '', 
        mahalle: '', vergiDairesi: '', tcKimlikNo: '', faaliyetKonusu: '',
        vergiNo: v
      }));
      setLastMatchedTC(null);
    }

    if (v && v.length === 10) {
      setYukleniyor(true);
      const pastData = await fetchPastDataByTC(v);
      setYukleniyor(false);

      if (pastData) {
        setFormData(prev => ({
          ...prev,
          adiSoyadi: pastData.adiSoyadi || pastData.sucluAdi || pastData.tebellugEden || prev.adiSoyadi,
          evAdresi: pastData.evAdresi || pastData.sucluEvAdresi || pastData.sucluEvAdres || pastData.sucluAdres || prev.evAdresi,
          isAdresi: pastData.isAdresi || pastData.sucluIsAdres || pastData.is_adresi || prev.isAdresi,
          babaAdi: pastData.babaAdi || pastData.sucluBabaAdi || pastData.baba_adi || prev.babaAdi,
          anneAdi: pastData.anneAdi || pastData.sucluAnneAdi || pastData.anne_adi || prev.anneAdi,
          dogumYeri: pastData.dogumYeri || pastData.sucluDogumYeri || pastData.dogum_yeri || prev.dogumYeri,
          dogumTarihi: pastData.dogumTarihi || pastData.sucluDogumTarihi || pastData.dogum_tarihi || prev.dogumTarihi,
          telefon: pastData.telefon || pastData.sucluTelefon || prev.telefon,
          il: pastData.il || pastData.sucluIl || prev.il,
          ilce: pastData.ilce || pastData.sucluIlce || prev.ilce,
          mahalle: pastData.mahalle || pastData.sucluMahalle || prev.mahalle,
          vergiDairesi: pastData.vergiDairesi || pastData.sucluVergiDairesi || pastData.vergi_dairesi || prev.vergiDairesi,
          tcKimlikNo: pastData.tcKimlikNo || pastData.sucluTCKN || pastData.tcKimlik || prev.tcKimlikNo,
          faaliyetKonusu: pastData.faaliyetKonusu || pastData.sucluFaaliyet || pastData.faaliyet_konusu || prev.faaliyetKonusu,
        }));
        setLastMatchedTC(v);
        Alert.alert('Eşleşme Bulundu', 'Kişi bilgileri veritabanından başarıyla çekildi.');
      } else {
        Alert.alert('Bilgi', 'Eşleşme bulunamadı.');
      }
    }
  };


  // Seri no getir
  const sonSeriNoGetir = useCallback(async () => {
    try {
      const year = new Date().getFullYear();
      const prefix = `${year}/`;
      const { data } = await supabase.from('tutanaklar').select('seri_no').eq('turu', 'Tespit Tutanağı');
      let next = 1;
      if (data && data.length > 0) {
        const seqs = data.map(d => d.seri_no).filter(n => typeof n === 'string' && n.startsWith(prefix)).map(n => parseInt(n.split('/')[1]) || 0);
        if (seqs.length > 0) next = Math.max(...seqs) + 1;
      }
      setSeriNo(`${prefix}${next.toString().padStart(6, '0')}`);
    } catch (e) { console.error('Seri no hatası:', e); }
  }, []);

  // Logo yükle
  useEffect(() => {
    (async () => {
      try {
        const asset = Asset.fromModule(require('../../mudanyabelediyelogo.png'));
        await asset.downloadAsync();
        const uri = asset.localUri || asset.uri;
        const b64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
        setLogoBase64(`data:image/png;base64,${b64}`);
      } catch (e) { console.error('Logo hatası:', e); }
    })();
  }, []);

  // Kullanıcıları yükle
  useEffect(() => {
    (async () => {
      try {
        const data = await getUsersWithCache();
        if (data && data.length > 0) setKullanicilar(data);
      } catch (e) { console.error('Kullanıcı yükleme hatası:', e); }
    })();
  }, []);

  // Ekran odaklandığında
  useFocusEffect(useCallback(() => {
    if (recordToEdit) {
      setSeriNo(recordToEdit.seri_no);
      setFormData({ ...emptyForm(), ...recordToEdit.detaylar });
      if (recordToEdit.detaylar?.medya_urlleri) setMedyalar(recordToEdit.detaylar.medya_urlleri);
    } else {
      setSeriNo('Oto.');
      setFormData(emptyForm());
      
      // Yeni kayıt için konumu al
      (async () => {
        try {
          let { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') return;
          
          let location = await Location.getCurrentPositionAsync({});
          let geocode = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
          
          if (geocode.length > 0) {
            const place = geocode[0];
            const addressStr = `${place.street || ''} ${place.name || ''} ${place.district || ''} ${place.city || ''}`.replace(/\s+/g, ' ').trim();
            setFormData(prev => ({ ...prev, tespitYer: addressStr }));
          } else {
            setFormData(prev => ({ ...prev, tespitYer: `${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}` }));
          }
        } catch (error) {
          console.warn("Konum alınamadı:", error);
        }
      })();
    }
  }, [sonSeriNoGetir, recordToEdit]));

  const set = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));

  const formatDateInput = (text) => {
    let cleaned = ('' + text).replace(/\D/g, '');
    let match = cleaned.match(/^(\d{0,2})(\d{0,2})(\d{0,4})$/);
    if (match) {
      return !match[2] ? match[1] : `${match[1]}.${match[2]}` + (match[3] ? `.${match[3]}` : '');
    }
    return text;
  };

  const formatPhoneInput = (text) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = cleaned;
    if (cleaned.length > 10) {
      formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7,9)} ${cleaned.slice(9,11)}`;
    } else if (cleaned.length > 9) {
      formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7,9)} ${cleaned.slice(9)}`;
    } else if (cleaned.length > 7) {
      formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7)}`;
    } else if (cleaned.length > 4) {
      formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4)}`;
    } else if (cleaned.length > 1) {
      formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1)}`;
    }
    return formatted;
  };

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

  const handlePrint = async () => {
    if (!formData.adiSoyadi?.trim()) return Alert.alert("Hata", "Adı, Soyadı alanı zorunludur.");
    if (!formData.evAdresi?.trim() && !formData.isAdresi?.trim()) return Alert.alert("Hata", "Ev veya İş adresinden en az birini doldurmalısınız.");
    if (!formData.babaAdi?.trim()) return Alert.alert("Hata", "Baba Adı alanı zorunludur.");
    if (!formData.anneAdi?.trim()) return Alert.alert("Hata", "Anne Adı alanı zorunludur.");
    if (!formData.dogumTarihi?.trim()) return Alert.alert("Hata", "Doğum Tarihi alanı zorunludur.");
    if (!formData.dogumYeri?.trim()) return Alert.alert("Hata", "Doğum Yeri alanı zorunludur.");
    if (!formData.il?.trim()) return Alert.alert("Hata", "Nüfusa Kayıtlı Olduğu İl alanı zorunludur.");
    if (!formData.ilce?.trim()) return Alert.alert("Hata", "Nüfusa Kayıtlı Olduğu İlçe alanı zorunludur.");
    if (!formData.faaliyetKonusu?.trim()) return Alert.alert("Hata", "Faaliyet Konusu alanı zorunludur.");
    if (!formData.telefon?.trim()) return Alert.alert("Hata", "Telefon Numarası alanı zorunludur.");
    if (!formData.tespitYer?.trim()) return Alert.alert("Hata", "Tespit Yapılan Yer alanı zorunludur.");
    if (!formData.tcKimlikNo?.trim() && !formData.vergiNo?.trim()) return Alert.alert("Hata", "T.C. Kimlik Numarası veya Vergi Numarası alanlarından en az birini doldurmalısınız.");
    if (formData.vergiNo?.trim() && !formData.vergiDairesi?.trim()) return Alert.alert("Hata", "Vergi Numarası girilmiş ise Vergi Dairesi alanını doldurmak zorunludur.");
    if (!formData.zabita2_ad?.trim() || !formData.zabita2_sicil?.trim()) return Alert.alert("Hata", "2. Tespit Eden zabıta bilgileri zorunludur.");

    try {
      setYukleniyor(true);

      let finalSeriNo;
      const year = new Date().getFullYear();
      const prefix = `${year}/`;

      const generateSiraNo = async () => {
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'Tespit Tutanağı')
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
          return `OFF-${year}/${randomPart}`;
        }
      };

      if (recordToEdit) {
        finalSeriNo = recordToEdit.seri_no;
      } else {
        finalSeriNo = await generateSiraNo();
        if (!finalSeriNo.includes('OFF-')) {
          let isUnique = false;
          let retries = 0;
          while (!isUnique && retries < 5) {
            const { data } = await supabase
              .from('tutanaklar')
              .select('id')
              .eq('turu', 'Tespit Tutanağı')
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

      const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8">
<style>
  @page { size: A4 portrait; margin: 5mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 10px; color: #000; background: #fff; }
  .sheet { border: 2px solid #000; padding: 8px; display: flex; flex-direction: column; height: 99vh; justify-content: space-between; }
  .header-row { display: flex; align-items: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 4px; }
  .header-left { width: 15%; text-align: center; }
  .header-logo { max-width: 60px; max-height: 60px; display: block; margin: 0 auto; }
  .header-center { flex: 1; text-align: center; font-weight: bold; }
  .header-center div { line-height: 1.5; font-size: 13px; }
  .seri-box { border: 1.5px solid #b3e5fc; padding: 6px 12px; text-align: center; background: #e1f5fe; border-radius: 4px; }
  .seri-label { color: #dc2626; font-weight: bold; font-size: 9px; }
  .seri-text { font-weight: bold; font-size: 14px; color: #103d7d; }
  .main-title { text-align: center; font-weight: bold; font-size: 14px; background: #f2f2f2; border: 1px solid #000; padding: 4px; margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 4px; flex-grow: 1; }
  td, th { border: 1px solid #000; padding: 7px 4px; vertical-align: middle; font-size: 10px; }
  .grey { background: #f2f2f2; font-weight: bold; }
  .section-title { background: #f2f2f2; text-align: center; font-weight: bold; padding: 4px; border: 1px solid #000; margin: 4px 0; font-size: 10px; }
  .legal-text { border: 1px solid #000; padding: 8px; margin: 4px 0; font-size: 9px; line-height: 1.5; min-height: 120px; }
  .bottom-row { display: flex; border: 1px solid #000; margin-top: 4px; }
  .bottom-cell { flex: 1; border-right: 1px solid #000; min-height: 80px; text-align: left; display: flex; flex-direction: column; }
  .bottom-cell:last-child { border-right: none; }
  .bottom-label { background: #f2f2f2; font-weight: bold; font-size: 10px; text-align: center; border-bottom: 1px solid #000; padding: 4px; }
  .bottom-content { padding: 6px; flex: 1; }
  .havaleler { display: flex; }
  .havale-col { flex: 1; border-right: 1px solid #000; padding: 4px; }
  .havale-col:last-child { border-right: none; }
  .havale-row { display: flex; justify-content: space-between; border-bottom: 1px solid #ccc; padding: 2px 0; font-size: 8px; }
  .footer-info { margin-top: 4px; font-size: 7px; color: #555; border-top: 1px solid #ccc; padding-top: 3px; }
</style>
</head>
<body>
<div class="sheet">
  <!-- BAŞLIK -->
  <div class="header-row">
    <div class="header-left">
      ${logoBase64 ? `<img src="${logoBase64}" class="header-logo" />` : ''}
    </div>
    <div class="header-center">
      <div>T.C.</div>
      <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
      <div>ZABITA MÜDÜRLÜĞÜ</div>
    </div>
    <div class="seri-box">
      <div class="seri-label">SIRA NO</div>
      <div class="seri-text">${escapeHtml(finalSeriNo)}</div>
    </div>
  </div>

  <div class="main-title">TESPİT TUTANAĞI</div>

  <!-- KAYIT NO SATIRI -->
  <table>
    <tr>
      <td class="grey" rowspan="2" style="width:12%; vertical-align:middle; text-align:center;">Zabıta Müdürlüğü</td>
      <td class="grey" style="width:12%">Kayıt Tarihi</td>
      <td style="width:26%"></td>
      <td class="grey" rowspan="2" style="width:12%; vertical-align:middle; text-align:center;">Zabıta Müdürlüğü</td>
      <td class="grey" style="width:12%">Kayıt Tarihi</td>
      <td style="width:26%"></td>
    </tr>
    <tr>
      <td class="grey">Kayıt No.su</td>
      <td></td>
      <td class="grey">Kayıt No.su</td>
      <td></td>
    </tr>
  </table>

  <div class="section-title">KİMLİK ve ADRES BİLGİLERİ</div>

  <table>
    <tr>
      <td class="grey" style="width:15%">Adı, Soyadı</td>
      <td colspan="5">${escapeHtml(vod(formData.adiSoyadi))}</td>
    </tr>
    <tr>
      <td class="grey" rowspan="2">Adresi</td>
      <td class="grey" style="width:8%">Ev</td>
      <td colspan="4">${escapeHtml(vod(formData.evAdresi))}</td>
    </tr>
    <tr>
      <td class="grey">İş</td>
      <td colspan="4">${escapeHtml(vod(formData.isAdresi))}</td>
    </tr>
    <tr>
      <td colspan="6" style="padding:0;">
        <div style="display:flex; border-bottom: 1px solid #000;">
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">Baba Adı</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">Anne Adı</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">Doğum Tarihi</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px;">Doğum Yeri</div>
        </div>
        <div style="display:flex;">
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.babaAdi))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.anneAdi))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.dogumTarihi))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; min-height:20px;">${escapeHtml(vod(formData.dogumYeri))}</div>
        </div>
      </td>
    </tr>
    <tr>
      <td colspan="6" style="padding:0;">
        <div style="display:flex; border-bottom: 1px solid #000;">
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">Nüfusa Kayıtlı Olduğu İl</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">İlçe</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px;">Mahalle / Köy</div>
        </div>
        <div style="display:flex;">
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.il))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.ilce))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; min-height:20px;">${escapeHtml(vod(formData.mahalle))}</div>
        </div>
      </td>
    </tr>
    <tr>
      <td colspan="6" style="padding:0;">
        <div style="display:flex; border-bottom: 1px solid #000;">
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">T.C. Kimlik Numarası</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000;">Vergi Dairesi</div>
          <div class="grey" style="flex:1; text-align:center; padding:9px 5px;">Vergi Numarası</div>
        </div>
        <div style="display:flex;">
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.tcKimlikNo))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; border-right: 1px solid #000; min-height:20px;">${escapeHtml(vod(formData.vergiDairesi))}</div>
          <div style="flex:1; text-align:center; padding:9px 5px; min-height:20px;">${escapeHtml(vod(formData.vergiNo))}</div>
        </div>
      </td>
    </tr>
    <tr>
      <td class="grey">Faaliyet Konusu</td>
      <td colspan="2">${escapeHtml(vod(formData.faaliyetKonusu))}</td>
      <td class="grey">Telefon Numarası</td>
      <td colspan="2">${escapeHtml(vod(formData.telefon))}</td>
    </tr>
    <tr>
      <td class="grey">Tespit Tarihi</td>
      <td colspan="2">${escapeHtml(vod(formData.tespitTarihi))}</td>
      <td class="grey">Tespit Saati</td>
      <td colspan="2">${escapeHtml(vod(formData.tespitSaati))}</td>
    </tr>
    <tr>
      <td class="grey">Tespit Yapılan Yer</td>
      <td colspan="5">${escapeHtml(vod(formData.tespitYer))}</td>
    </tr>
  </table>

  <div class="section-title">AÇIKLAMA</div>
  <div class="legal-text">${escapeHtml(vod(formData.aciklama))}</div>

  <!-- HUKUKİ METİN -->
  <div style="font-size:8px; line-height:1.5; padding: 5px; position: relative;">
    <div style="margin-bottom: 10px;">
      Yukarıda kimliği yazılı gerçek/tüzel kişinin tespit edilen hareketli <b>${escapeHtml(vod(formData.kanunTuru))}</b> <b>${escapeHtml(vod(formData.kanunMaddesi))}</b> maddesine aykırı görüldüğünden, Belediye Encümenince hakkında idari karar alınmak üzere iş bu tespit tutanağı mahallinde düzenlenmiştir.
    </div>
    
    <div style="text-align: right; padding-right: 20px;">
      <div style="display: inline-block; text-align: center; font-size: 8px;">
        <div style="font-weight:bold; margin-bottom: 2px;">Tanzim Tarihi</div>
        <div>${escapeHtml(vod(formData.tanzimTarihi))}</div>
      </div>
    </div>
  </div>

  <!-- İMZA ALANI -->
  <div class="bottom-row">
    <div class="bottom-cell">
      <div class="bottom-label">Tebellüğ Eden</div>
      <div class="bottom-content">
        <div style="font-size:8px; min-height:35px;">${escapeHtml(vod(formData.tebellugEden)).replace(/\n/g, '<br>')}</div>
        <div style="font-size:8px; margin-top: 5px;">Tebliğ Tarihi: ${escapeHtml(vod(formData.tebligTarihi))}</div>
      </div>
    </div>
    <div class="bottom-cell">
      <div class="bottom-label">Tespit Eden</div>
      <div class="bottom-content">
        <div style="font-size:9px;">${escapeHtml(vod(formData.zabita1_ad))}</div>
        <div style="font-size:8px;">${escapeHtml(vod(formData.zabita1_rutbe))}</div>
        <div style="font-size:8px; margin-top:4px;">Sicil No.: ${escapeHtml(vod(formData.zabita1_sicil))}</div>
      </div>
    </div>
    <div class="bottom-cell">
      <div class="bottom-label">Tespit Eden</div>
      <div class="bottom-content">
        <div style="font-size:9px;">${escapeHtml(vod(formData.zabita2_ad))}</div>
        <div style="font-size:8px;">${escapeHtml(vod(formData.zabita2_rutbe))}</div>
        <div style="font-size:8px; margin-top:4px;">Sicil No.: ${escapeHtml(vod(formData.zabita2_sicil))}</div>
      </div>
    </div>
  </div>

  <!-- HAVALE KISMI -->
  <table style="margin-top:3px;">
    <tr>
      <td style="width:30%;"></td>
      <td class="grey" style="width:40%; text-align:center;">Zabıta Müdürlüğü'ne</td>
      <td style="width:30%; font-size:8px; text-align:left;">......./......./ 202.....<br><span style="font-size:7px;">Zabıta Komiseri</span></td>
    </tr>
    <tr>
      <td></td>
      <td class="grey" style="text-align:center;">Başkanlık Makamı'na</td>
      <td style="font-size:8px; text-align:left;">......./......./ 202.....<br><span style="font-size:7px;">Zabıta Komiseri</span></td>
    </tr>
    <tr>
      <td></td>
      <td class="grey" style="text-align:center;">Belediye Encümeni'ne</td>
      <td style="font-size:8px; text-align:left;">......./......./ 202.....<br><span style="font-size:7px;">Belediye Başkanı</span></td>
    </tr>
  </table>

  <div class="footer-info">
    Hasanbey Mah. Mustafa Kemalpaşa Cd. No.:1 Mudanya/BURSA &nbsp;|&nbsp; Tel.: 0224 544 16 51 - 444 89 22 &nbsp;|&nbsp; E-posta: mudanyabelediyesi@mudanya.bel.tr &nbsp;|&nbsp; İnternet Adresi: www.mudanya.bel.tr
  </div>
</div>
</body>
</html>`;

      // 1. PDF Oluştur (base64 false parametresi Android expo-print hatalarını önlemek için)
      const { uri } = await Print.printToFileAsync({ html, base64: false });

      const dosyaAdi = `Tespit_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`;
      
      let uploadedMedyalar = [...medyalar];

      const filesToUpload = [
        {
          localUri: uri,
          dosyaAdi: dosyaAdi,
          mimeType: 'application/pdf',
          dbField: 'pdf_uri',
          isArray: false
        }
      ];

      for (let i = 0; i < uploadedMedyalar.length; i++) {
        if (!uploadedMedyalar[i].startsWith('http')) {
          const actualExt = uploadedMedyalar[i].endsWith('.mp4') || uploadedMedyalar[i].includes('video') ? 'mp4' : 'jpg';
          filesToUpload.push({
            localUri: uploadedMedyalar[i],
            dosyaAdi: `tespit_medya_${Date.now()}_${i}.${actualExt}`,
            mimeType: actualExt === 'mp4' ? 'video/mp4' : 'image/jpeg',
            dbField: 'detaylar.medya_urlleri',
            isArray: true,
            arrayIndex: i
          });
        }
      }

      let imageLocalUri = null;
      try {
        if (formRef.current) {
          imageLocalUri = await captureRef(formRef, {
            format: 'jpg',
            quality: 0.5,
          });
        }
      } catch (e) {
        console.warn("Önizleme resmi oluşturulamadı:", e);
      }

      if (imageLocalUri) {
        filesToUpload.push({
          localUri: imageLocalUri,
          dosyaAdi: `tespit_onizleme_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          dbField: 'onizleme_resmi',
          isArray: false
        });
      }

      const offlineKayit = {
        seri_no: finalSeriNo,
        turu: 'Tespit Tutanağı',
        adi_soyadi: formData.adiSoyadi,
        tarih: new Date().toLocaleDateString('tr-TR'),
        yazan_kullanici: user?.username,
        onizleme_resmi: imageLocalUri,
        detaylar: { ...formData, medya_urlleri: uploadedMedyalar },
      };

      try {
        if (finalSeriNo.includes('OFF-')) {
          throw new Error("Çevrimdışı seri numarası üretildi (İnternet bağlantısı yok veya sunucuya ulaşılamadı).");
        }

        const pdfUrl = await uploadFileToSupabase('tutanaklar', dosyaAdi, uri, 'application/pdf');
        if (!pdfUrl) throw new Error("PDF yüklenemedi");

        let imageDownloadURL = null;
        for (const file of filesToUpload) {
          if (file.dbField === 'detaylar.medya_urlleri') {
             const url = await uploadFileToSupabase('tutanaklar', file.dosyaAdi, file.localUri, file.mimeType);
             if (url) uploadedMedyalar[file.arrayIndex] = url;
          } else if (file.dbField === 'onizleme_resmi') {
             const url = await uploadFileToSupabase('tutanaklar', file.dosyaAdi, file.localUri, file.mimeType);
             if (url) imageDownloadURL = url;
          }
        }

        const yeniKayit = { 
          ...offlineKayit, 
          pdf_uri: pdfUrl,
          onizleme_resmi: imageDownloadURL || offlineKayit.onizleme_resmi,
          detaylar: { ...offlineKayit.detaylar, medya_urlleri: uploadedMedyalar } 
        };

        if (recordToEdit) {
          const { error } = await supabase.from('tutanaklar').update(yeniKayit).eq('id', recordToEdit.id);
          if (error) throw error;
          Alert.alert('Başarılı', `Tutanak güncellendi. Seri No: ${finalSeriNo}`);
        } else {
          const { error } = await supabase.from('tutanaklar').insert([yeniKayit]);
          if (error) throw error;
          Alert.alert('Başarılı', `Tutanak kaydedildi. Seri No: ${finalSeriNo}`);
        }
      } catch (e) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", e);
        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz veya sunucu hatası oluştu. Lütfen internet bağlantınızı kontrol edin.\n\nHata: ' + e.message);
           setYukleniyor(false);
           return;
        }

        const syncTask = {
           turu: 'Tespit Tutanağı',
           yeniKayit: offlineKayit,
           filesToUpload: filesToUpload
        };
        
        await OfflineSyncService.saveToQueue(syncTask);
        Alert.alert(
          "Çevrimdışı Kaydedildi", 
          "İnternet bağlantısı kurulamadı veya sunucuya ulaşılamadı. Kaydınız cihaza başarıyla kaydedildi, internet bağlantısı sağlandığında otomatik yüklenecektir."
        );
        setYukleniyor(false);
        setSeriNo(finalSeriNo);
        
        navigation.goBack();
      }

      setSeriNo(finalSeriNo);
      
      Alert.alert(
        'Belediye Ücret Tarifesi',
        'Belediye Ücret Tarifesi Düzenlemek İstiyor musunuz?',
        [
          {
            text: 'Hayır',
            onPress: async () => {
              navigation.reset({ index: 1, routes: [{ name: 'Home' }, { name: 'YazilanCezalar' }] });
              if (Platform.OS !== 'web') await Sharing.shareAsync(uri);
            },
            style: 'cancel',
          },
          {
            text: 'Evet',
            onPress: async () => {
              navigation.navigate('BelediyeUcretTarifesi', { prefillData: formData });
              if (Platform.OS !== 'web') await Sharing.shareAsync(uri);
            },
          },
        ]
      );

    } catch (e) {
      Alert.alert('Hata', 'İşlem başarısız: ' + e.message);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
          
          <View style={[s.form, { backgroundColor: '#fff' }]} ref={formRef} collapsable={false}>

            {/* BAŞLIK */}
            <View style={s.headerRow}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={require('../../mudanyabelediyelogo.png')} style={{ width: 55, height: 55 }} resizeMode="contain" />
                <Text style={{fontSize: 7, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', marginTop: 2}}>MUDANYA{'\n'}BELEDİYESİ</Text>
              </View>
              <View style={{ flex: 3, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={s.headerText}>T.C.</Text>
                <Text style={s.headerText}>MUDANYA BELEDİYE BAŞKANLIĞI</Text>
                <Text style={s.headerText}>ZABITA MÜDÜRLÜĞÜ</Text>
              </View>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <View style={s.seriBox}>
                  <Text style={s.seriLabel}>SIRA NO</Text>
                  <Text style={s.seriText}>{seriNo}</Text>
                </View>
              </View>
            </View>
            <View style={[s.subHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', position: 'relative' }]}>
              <Text style={s.headerText}>TESPİT TUTANAĞI</Text>
              <TouchableOpacity onPress={() => setOcrVisible(true)} style={{ position: 'absolute', right: 10, padding: 6, backgroundColor: '#ffebee', borderRadius: 4, borderWidth: 1, borderColor: 'red' }}>
                <Text style={{ color: 'red', fontWeight: 'bold', fontSize: 12 }}>Kimlik Tarama OCR</Text>
              </TouchableOpacity>
            </View>

            {/* KAYIT SATIRI */}
            <View style={[s.row, { borderBottomWidth: 1 }]}>
              {/* SOL BLOK */}
              <View style={[s.cell, { flex: 1, justifyContent: 'center' }]}>
                <Text style={s.microLabel}>Zabıta Müdürlüğü</Text>
              </View>
              <View style={{ flex: 1.8, borderRightWidth: 1, borderColor: '#000' }}>
                <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000' }}>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}><Text style={s.microLabel}>Kayıt Tarihi</Text></View>
                  <View style={[s.cell, { flex: 1.2, borderRightWidth: 0 }]}></View>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}><Text style={s.microLabel}>Kayıt No.su</Text></View>
                  <View style={[s.cell, { flex: 1.2, borderRightWidth: 0 }]}></View>
                </View>
              </View>
              {/* SAĞ BLOK */}
              <View style={[s.cell, { flex: 1, justifyContent: 'center' }]}>
                <Text style={s.microLabel}>Zabıta Müdürlüğü</Text>
              </View>
              <View style={{ flex: 1.8 }}>
                <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000' }}>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}><Text style={s.microLabel}>Kayıt Tarihi</Text></View>
                  <View style={[s.cell, { flex: 1.2, borderRightWidth: 0 }]}></View>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}><Text style={s.microLabel}>Kayıt No.su</Text></View>
                  <View style={[s.cell, { flex: 1.2, borderRightWidth: 0 }]}></View>
                </View>
              </View>
            </View>

            <View style={s.subHeader}><Text style={s.headerText}>KİMLİK ve ADRES BİLGİLERİ</Text></View>

            {/* ADI SOYADI */}
            <View style={s.row}>
              <View style={[s.cell, { width: 90 }]}><Text style={s.microLabel}>Adı, Soyadı</Text></View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <TextInput style={s.input} value={formData.adiSoyadi} onChangeText={v => set('adiSoyadi', v)} placeholder="Ad Soyad (Ünvan)" />
              </View>
            </View>

            {/* ADRESİ */}
            <View style={[s.row, { borderBottomWidth: 1 }]}>
              <View style={[s.cell, { width: 90, justifyContent: 'center' }]}>
                <Text style={s.microLabel}>Adresi</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000' }}>
                  <View style={[s.cell, { width: 30, borderRightWidth: 1 }]}><Text style={s.microLabel}>Ev</Text></View>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                    <TextInput style={s.input} value={formData.evAdresi} onChangeText={v => set('evAdresi', v)} placeholder="Ev adresi" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <View style={[s.cell, { width: 30, borderRightWidth: 1 }]}><Text style={s.microLabel}>İş</Text></View>
                  <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                    <TextInput style={s.input} value={formData.isAdresi} onChangeText={v => set('isAdresi', v)} placeholder="İş adresi" />
                  </View>
                </View>
              </View>
            </View>

            {/* BABA ADI - ANNE ADI - DOĞUM YERİ - DOĞUM TARİHİ */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Baba Adı</Text>
                <TextInput style={s.input} value={formData.babaAdi} onChangeText={v => set('babaAdi', v)} />
              </View>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Anne Adı</Text>
                <TextInput style={s.input} value={formData.anneAdi} onChangeText={v => set('anneAdi', v)} />
              </View>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Doğum Yeri</Text>
                <TextInput style={s.input} value={formData.dogumYeri} onChangeText={v => set('dogumYeri', v)} />
              </View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <Text style={s.microLabel}>Doğum Tarihi</Text>
                <TextInput style={s.input} value={formData.dogumTarihi} onChangeText={v => set('dogumTarihi', formatDateInput(v))} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} />
              </View>
            </View>

            {/* NÜFUSA KAYITLI */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1.5 }]}><Text style={s.microLabel}>Nüfusa Kayıtlığı Olduğu</Text></View>
              <View style={[s.cell, { flex: 1 }]}>
                <ChoiceDropdown label="İl" value={formData.il} placeholder="İl Seçiniz..." options={iller} onChange={v => { set('il', v); set('ilce', ''); }} />
              </View>
              <View style={[s.cell, { flex: 1 }]}>
                <ChoiceDropdown label="İlçe" value={formData.ilce} placeholder="İlçe Seçiniz..." options={formData.il ? (ilceler[formData.il] || []) : []} onChange={v => set('ilce', v)} disabled={!formData.il} />
              </View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <Text style={s.microLabel}>Mahalle / Köy</Text>
                <TextInput style={s.input} value={formData.mahalle} onChangeText={v => set('mahalle', v)} />
              </View>
            </View>

            {/* TC - VERGİ */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>T.C. Kimlik Numarası</Text>
                <TextInput style={s.input} value={formData.tcKimlikNo} onChangeText={handleTCChange} keyboardType="numeric" maxLength={11} />
              </View>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Vergi Dairesi</Text>
                <TextInput style={s.input} value={formData.vergiDairesi} onChangeText={v => set('vergiDairesi', v)} placeholder="Vergi Dairesi" />
              </View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <Text style={s.microLabel}>Vergi Numarası</Text>
                <TextInput style={s.input} value={formData.vergiNo} onChangeText={handleVergiNoChange} keyboardType="numeric" maxLength={10} placeholder="Vergi No" />
              </View>
            </View>

            {/* FAALİYET - TELEFON */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Faaliyet Konusu</Text>
                <TextInput style={s.input} value={formData.faaliyetKonusu} onChangeText={v => set('faaliyetKonusu', v)} />
              </View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <Text style={s.microLabel}>Telefon Numarası</Text>
                <TextInput style={s.input} value={formData.telefon} onChangeText={v => set('telefon', formatPhoneInput(v))} keyboardType="phone-pad" maxLength={17} placeholder="0 (5XX) XXX XX XX" />
              </View>
            </View>

            {/* TESPİT TARİH - SAAT */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}>
                <Text style={s.microLabel}>Tespit Tarihi</Text>
                <TextInput style={s.input} value={formData.tespitTarihi} onChangeText={v => set('tespitTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} />
              </View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <Text style={s.microLabel}>Tespit Saati</Text>
                <TextInput style={s.input} value={formData.tespitSaati} onChangeText={v => set('tespitSaati', v)} placeholder="SS:DD" keyboardType="numeric" maxLength={5} />
              </View>
            </View>

            {/* TESPİT YER */}
            <View style={s.row}>
              <View style={[s.cell, { width: 120 }]}><Text style={s.microLabel}>Tespit Yapılan Yer</Text></View>
              <View style={[s.cell, { flex: 1, borderRightWidth: 0 }]}>
                <TextInput style={s.input} value={formData.tespitYer} onChangeText={v => set('tespitYer', v)} />
              </View>
            </View>

            {/* AÇIKLAMA VE MEDYA */}
            <View style={[s.subHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={s.headerText}>AÇIKLAMA VE EKLER</Text>
            </View>
            <View style={[s.row, { borderBottomWidth: 1 }]}>
              <View style={[s.cell, { flex: 0.75, borderRightWidth: 1 }]}>
                <TextInput style={[s.input, { height: 100, textAlignVertical: 'top' }]} multiline value={formData.aciklama} onChangeText={v => set('aciklama', v)} placeholder="Tespit açıklaması..." />
              </View>
              <View style={[s.cell, { flex: 0.25, borderRightWidth: 0, justifyContent: 'center', alignItems: 'center' }]}>
                <TouchableOpacity style={{ backgroundColor: '#103d7d', padding: 8, borderRadius: 6, flexDirection: 'row', alignItems: 'center', marginBottom: 10 }} onPress={pickMedia}>
                  <MaterialCommunityIcons name="camera-plus" size={16} color="#fff" />
                  <Text style={{ color: '#fff', fontSize: 10, marginLeft: 4 }}>Medya Seç</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {medyalar.length > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#000', padding: 8 }}>
                <Text style={{ fontSize: 10, fontWeight: 'bold' }}>{medyalar.length} adet fotoğraf eklenmiştir.</Text>
                <TouchableOpacity onPress={() => setMedyalar([])} style={{ backgroundColor: '#dc2626', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 }}>
                  <Text style={{ color: '#fff', fontSize: 10 }}>Tümünü Sil</Text>
                </TouchableOpacity>
              </View>
            )}


            {/* HUKUKİ PARAGRAF */}
            <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 8 }}>
              <Text style={{ fontSize: 10, lineHeight: 22, textAlign: 'justify' }}>
                Yukarıda kimliği yazılı gerçek/tüzel kişinin tespit edilen hareketli{' '}
                <TextInput 
                  style={[s.input, { minWidth: 65, textAlign: 'center', paddingVertical: 0, paddingHorizontal: 0, marginHorizontal: 0, height: 16, borderWidth: 0, backgroundColor: 'transparent', fontSize: 10, fontWeight: 'bold', marginBottom: -4 }]} 
                  value={formData.kanunTuru} 
                  onChangeText={v => set('kanunTuru', v)} 
                  placeholder="B.E.Y.Y. Madde" 
                />
                {' '}
                <TextInput 
                  style={[s.input, { minWidth: 45, textAlign: 'center', paddingVertical: 0, paddingHorizontal: 2, marginHorizontal: 2, height: 16, fontSize: 10, marginBottom: -4 }]} 
                  value={formData.kanunMaddesi} 
                  onChangeText={v => set('kanunMaddesi', v)} 
                  placeholder="Madde" 
                />
                {' '}maddesine aykırı görüldüğünden, Belediye Encümenince hakkında idari karar alınmak üzere iş bu tespit tutanağı mahallinde düzenlenmiştir.
              </Text>
              
              <View style={{ alignSelf: 'flex-end', marginTop: 15, width: 120, alignItems: 'center' }}>
                <Text style={s.microLabel}>Tanzim Tarihi</Text>
                <TextInput 
                  style={[s.input, { width: '100%', textAlign: 'center' }]} 
                  value={formData.tanzimTarihi} 
                  onChangeText={v => set('tanzimTarihi', formatDateInput(v))} 
                  placeholder="GG.AA.YYYY" 
                  keyboardType="numeric" 
                  maxLength={10} 
                />
              </View>
            </View>

            {/* TEBELLÜĞ / TESPİT EDENLER */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1, padding: 0 }]}>
                <Text style={[s.microLabel, { fontSize: 11, textAlign: 'center', color: '#000', borderBottomWidth: 1, borderColor: '#000', paddingVertical: 4, marginBottom: 0 }]}>Tebellüğ Eden</Text>
                <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 4, height: 96 }}>
                  <TextInput style={[s.input, { flex: 1, textAlignVertical: 'top' }]} multiline value={formData.tebellugEden} onChangeText={v => set('tebellugEden', v)} />
                </View>
                <View style={{ padding: 4, height: 48, justifyContent: 'center' }}>
                  <Text style={[s.microLabel, { textAlign: 'center' }]}>Tebliğ Tarihi</Text>
                  <TextInput style={[s.input, { textAlign: 'center' }]} value={formData.tebligTarihi} onChangeText={v => set('tebligTarihi', formatDateInput(v))} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} />
                </View>
              </View>
              <View style={[s.cell, { flex: 1, padding: 0 }]}>
                <Text style={[s.microLabel, { fontSize: 11, textAlign: 'center', color: '#000', borderBottomWidth: 1, borderColor: '#000', paddingVertical: 4, marginBottom: 0 }]}>Tespit Eden</Text>
                <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 4, height: 48, justifyContent: 'center' }}>
                  <TextInput style={[s.input, { borderWidth: 0, backgroundColor: 'transparent', color: '#000', textAlign: 'center' }]} value={formData.zabita1_ad} editable={false} placeholder="Adı Soyadı" />
                </View>
                <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 4, height: 48, justifyContent: 'center' }}>
                  <TextInput style={[s.input, { borderWidth: 0, backgroundColor: 'transparent', color: '#000', textAlign: 'center' }]} value={formData.zabita1_rutbe} editable={false} placeholder="Rütbesi" />
                </View>
                <View style={{ padding: 4, height: 48, justifyContent: 'center' }}>
                  <Text style={[s.microLabel, { textAlign: 'center' }]}>Sicil No.: {formData.zabita1_sicil}</Text>
                </View>
              </View>
              <View style={[s.cell, { flex: 1, padding: 0, borderRightWidth: 0 }]}>
                <Text style={[s.microLabel, { fontSize: 11, textAlign: 'center', color: '#000', borderBottomWidth: 1, borderColor: '#000', paddingVertical: 4, marginBottom: 0 }]}>Tespit Eden</Text>
                <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 4, height: 48, justifyContent: 'center' }}>
                  <ChoiceDropdown
                    label=""
                    value={formData.zabita2_ad}
                    placeholder="Personel Seçiniz..."
                    options={kullanicilar.map(k => k.first_name + ' ' + k.last_name)}
                    textStyle={{ textAlign: 'center' }}
                    onChange={v => {
                      const sec = kullanicilar.find(k => k.first_name + ' ' + k.last_name === v);
                      if (sec) { set('zabita2_ad', v); set('zabita2_rutbe', sec.rank || ''); set('zabita2_sicil', sec.sicil || ''); }
                    }}
                  />
                </View>
                <View style={{ borderBottomWidth: 1, borderColor: '#000', padding: 4, height: 48, justifyContent: 'center' }}>
                  <TextInput style={[s.input, { borderWidth: 0, backgroundColor: 'transparent', color: '#000', textAlign: 'center' }]} value={formData.zabita2_rutbe} editable={false} placeholder="Rütbesi" />
                </View>
                <View style={{ padding: 4, height: 48, justifyContent: 'center' }}>
                  <Text style={[s.microLabel, { textAlign: 'center' }]}>Sicil No.: {formData.zabita2_sicil}</Text>
                </View>
              </View>
            </View>

            {/* HAVALE */}
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}></View>
              <View style={[s.cell, { flex: 1 }]}><Text style={s.microLabel}>Zabıta Müdürlüğü'ne</Text></View>
              <View style={[s.cell, { flex: 1, alignItems: 'flex-start', borderRightWidth: 0 }]}><Text style={s.microLabel}>......./......./ 202....{'\n'}Zabıta Komiseri</Text></View>
            </View>
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}></View>
              <View style={[s.cell, { flex: 1 }]}><Text style={s.microLabel}>Başkanlık Makamı'na</Text></View>
              <View style={[s.cell, { flex: 1, alignItems: 'flex-start', borderRightWidth: 0 }]}><Text style={s.microLabel}>......./......./ 202....{'\n'}Zabıta Komiseri</Text></View>
            </View>
            <View style={s.row}>
              <View style={[s.cell, { flex: 1 }]}></View>
              <View style={[s.cell, { flex: 1 }]}><Text style={s.microLabel}>Belediye Encümeni'ne</Text></View>
              <View style={[s.cell, { flex: 1, alignItems: 'flex-start', borderRightWidth: 0 }]}><Text style={s.microLabel}>......./......./ 202....{'\n'}Belediye Başkanı</Text></View>
            </View>


            {/* BUTON */}
            <TouchableOpacity style={[s.saveButton, yukleniyor && { opacity: 0.7 }]} onPress={handlePrint} disabled={yukleniyor}>
              {yukleniyor ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="content-save" size={24} color="white" />}
              <Text style={s.buttonText}>{yukleniyor ? 'İŞLENİYOR...' : 'KAYDET VE YAZDIR'}</Text>
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <LiveOcrScanner 
        visible={ocrVisible} 
        onClose={() => setOcrVisible(false)} 
        onScanSuccess={(data) => {
          if (data && data.tcKimlikNo) {
            handleTCChange(data.tcKimlikNo);
          }
        }} 
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 30 },
  form: { width: '100%', maxWidth: 850, borderWidth: 1.5, borderColor: '#000', margin: 10, alignSelf: 'center', backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 5, borderBottomWidth: 1, borderColor: '#000' },
  headerText: { fontSize: 13, fontWeight: 'bold', color: '#000', textAlign: 'center' },
  seriBox: { alignItems: 'center', backgroundColor: '#e1f5fe', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, borderWidth: 1, borderColor: '#b3e5fc' },
  seriLabel: { fontSize: 9, fontWeight: 'bold', color: '#dc2626' },
  seriText: { fontSize: 13, fontWeight: 'bold', color: '#103d7d' },
  subHeader: { backgroundColor: '#f2f2f2', borderBottomWidth: 1, borderTopWidth: 1, borderColor: '#000', padding: 4, alignItems: 'center' },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#000' },
  cell: { padding: 4, borderRightWidth: 1, borderColor: '#000', justifyContent: 'center' },
  microLabel: { fontSize: 8, fontWeight: 'bold', color: '#444', marginBottom: 1 },
  boldText: { fontSize: 10, fontWeight: 'bold' },
  input: { fontSize: 11, paddingVertical: 3, paddingHorizontal: 4, backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', color: '#000' },
  disabledInput: { backgroundColor: '#f0f0f0' },
  saveButton: { backgroundColor: '#103d7d', flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 8, alignItems: 'center', alignSelf: 'center', marginVertical: 16 },
  buttonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 15 },
});
