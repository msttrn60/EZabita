import React, { useState, memo, useCallback, useRef } from 'react';
import { useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, Platform, Pressable, ActivityIndicator, Image, KeyboardAvoidingView, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { getFontSize } from '../utils/responsive';
import { captureRef } from 'react-native-view-shot';

import { fetchPastDataByTC } from '../utils/pastDataHelper';
import LiveOcrScanner from '../components/LiveOcrScanner';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { formatCezaMiktari } from '../utils/numberToWords';

import { supabase } from '../config/supabase';
import { iller, ilceler } from '../utils/iller-ilceler';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { OfflineSyncService } from '../services/OfflineSyncService';
import { getUsersWithCache } from '../utils/userCache';
import NetInfo from '@react-native-community/netinfo';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function valueOrDash(value) {
  const text = String(value ?? '').trim();
  return text ? text : '-';
}

const ChoiceDropdown = memo(({ label, value, placeholder, options, onChange, disabled = false }) => {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.dropdownGroup}>
      {label ? <Text style={styles.microLabel}>{label}</Text> : null}
      <Pressable
        style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled]}
        onPress={() => {
          if (!disabled) {
            setOpen((prev) => !prev);
          }
        }}
      >
        <Text style={[styles.dropdownButtonText, !value && styles.dropdownPlaceholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#103d7d" />
      </Pressable>

      {open ? (
        <View style={styles.dropdownList}>
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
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

export default function IdariYaptirimKararTutanagiScreen({ navigation, user, route }) {
  console.log('IdariYaptirimKararTutanagiScreen mounted with navigation:', !!navigation);
  const [seriNo, setSeriNo] = useState('');
  const [fotograflar, setFotograflar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [kullanicilar, setKullanicilar] = useState([]);
  const formRef = useRef(null);

  const [formData, setFormData] = useState({
    tarih: '',
    saat: '',
    yer: '',
    sucluAdi: '',
    sucluTCKN: '',
    sucluAdres: '',
    sucluEvAdres: '',
    sucluIsAdres: '',
    sucluBabaAdi: '', // Yeni eklendi
    sucluDogumYeri: '', // Yeni eklendi
    sucluDogumTarihi: '', // Yeni eklendi
    sucluIl: '', // Yeni eklendi
    sucluIlce: '', // Yeni eklendi
    sucluMahalle: '', // Yeni eklendi
    sucluVergiNo: '', // Yeni eklendi
    sucluFaaliyet: '', // Yeni eklendi
    kararKesinlesmeTarihi: '', // Yeni eklendi
    yaptirimKisimAdi: '', // Yeni eklendi
    yaptirimKayitTarihi: '', // Yeni eklendi
    yaptirimKisimKurumKayitCombined: '', // Kısım Bilgileri ve Kurum Kayıt birleştirildi
    yaptirimEkBilgi1: '',
    ekMadde12: '', // 12. Madde eklendi
    yaptirimKayitNo: '', // Yeni eklendi
    kabahatTarihi: '', // Yeni eklendi
    kabahatSaati: '', // Yeni eklendi
    kabahatDelilleri: 'Fotoğraflar',
    tebligTarihi: '',
    zabita1_ad: '',
    tebellugEdenImza: '',
    zabita1_rutbe: '',
    zabita1_sicil: '',
    sucluTelefon: '',
    sucTanimi: '',
    kanunMaddesi: '5326 S.K.K. Madde 38 / 1',
    cezaTuru: '',
    cezaMiktari: '',
    odemeSekli: '',
    yaptirimTarih1: '', // Yeni eklendi
    yaptirimMiktari1: '', // Yeni eklendi
    yaptirimMiktari2: '', // Yeni eklendi
    zabita2_ad: '', // Yeni eklendi
    zabita2_rutbe: '', // Yeni eklendi
    zabita2_sicil: '', // Yeni eklendi
    zabita3_ad: '', // Yeni eklendi
    zabita3_rutbe: '', // Yeni eklendi
    zabita3_sicil: '', // Yeni eklendi
    teblig_zabita1_ad: '', // Yeni
    teblig_zabita1_rutbe: '', // Yeni
    teblig_zabita1_sicil: '', // Yeni
    teblig_zabita2_ad: '', // Yeni
    teblig_zabita2_rutbe: '', // Yeni
    teblig_zabita2_sicil: '', // Yeni
    teblig_zabita3_ad: '', // Yeni
    teblig_zabita3_rutbe: '', // Yeni
    teblig_zabita3_sicil: '', // Yeni
    aciklama: ''
  });

  const [kisiTuru, setKisiTuru] = useState('gercek');
  const [ocrVisible, setOcrVisible] = useState(false);
  const [lastMatchedTC, setLastMatchedTC] = useState(null);

  const handleTCChange = async (v) => {
    setFormData(prev => ({ ...prev, sucluTCKN: v }));

    if (lastMatchedTC && v !== lastMatchedTC) {
      setFormData(prev => ({
        ...prev,
        sucluAdi: '', sucluEvAdres: '', sucluIsAdres: '', sucluBabaAdi: '',
        sucluDogumYeri: '', sucluDogumTarihi: '', sucluTelefon: '',
        sucluIl: '', sucluIlce: '', sucluMahalle: '', sucluVergiNo: '', sucluFaaliyet: '',
        sucluTCKN: v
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
          sucluAdi: pastData.sucluAdi || pastData.adiSoyadi || pastData.tebellugEden || prev.sucluAdi,
          sucluEvAdres: pastData.sucluEvAdres || pastData.sucluEvAdresi || pastData.evAdresi || pastData.sucluAdres || prev.sucluEvAdres,
          sucluIsAdres: pastData.sucluIsAdres || pastData.isAdresi || pastData.is_adresi || prev.sucluIsAdres,
          sucluBabaAdi: pastData.sucluBabaAdi || pastData.babaAdi || pastData.baba_adi || prev.sucluBabaAdi,
          sucluDogumYeri: pastData.sucluDogumYeri || pastData.dogumYeri || pastData.dogum_yeri || prev.sucluDogumYeri,
          sucluDogumTarihi: pastData.sucluDogumTarihi || pastData.dogumTarihi || pastData.dogum_tarihi || prev.sucluDogumTarihi,
          sucluTelefon: pastData.sucluTelefon || pastData.telefon || prev.sucluTelefon,
          sucluIl: pastData.sucluIl || pastData.il || prev.sucluIl,
          sucluIlce: pastData.sucluIlce || pastData.ilce || prev.sucluIlce,
          sucluMahalle: pastData.sucluMahalle || pastData.mahalle || prev.sucluMahalle,
          sucluVergiNo: pastData.sucluVergiNo || pastData.vergiNo || pastData.vergi_no || prev.sucluVergiNo,
          sucluFaaliyet: pastData.sucluFaaliyet || pastData.faaliyetKonusu || pastData.faaliyet_konusu || prev.sucluFaaliyet,
        }));
        setLastMatchedTC(v);
        Alert.alert('Eşleşme Bulundu', 'Kişi bilgileri veritabanından başarıyla çekildi.');
      } else {
        Alert.alert('Bilgi', 'Eşleşme bulunamadı.');
      }
    }
  };

  const { recordToEdit } = route.params || {}; // Düzenlenecek kayıt  // En son kaydedilen seri no'yu (Karar No) getir
  
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getUsersWithCache();
        if (data && data.length > 0) setKullanicilar(data);
      } catch (err) {}
    };
    fetchUsers();
  }, []);

  useEffect(() => {
    const fetchLocation = async () => {
      if (!recordToEdit) {
        try {
          let { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            console.log('Konum izni reddedildi');
            return;
          }
          let location = await Location.getCurrentPositionAsync({});
          const { latitude, longitude } = location.coords;
          let address = await Location.reverseGeocodeAsync({ latitude, longitude });
          if (address && address.length > 0) {
            const loc = address[0];
            const addressString = `${loc.street || ''} ${loc.name || ''} ${loc.district || ''} ${loc.city || loc.subregion || ''} ${loc.region || ''}`.replace(/\s+/g, ' ').trim();
            setFormData(prev => ({
              ...prev,
              yer: prev.yer ? prev.yer : addressString,
            }));
          }
        } catch (error) {
          console.error("Konum alınırken hata:", error);
        }
      }
    };
    fetchLocation();
  }, [recordToEdit]);

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'İdari Yaptırım Karar Tutanağı');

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

  // Ekran her odaklandığında seri no'yu tazele
  useFocusEffect(
    useCallback(() => {
      if (recordToEdit) {
        // Mevcut kaydı düzenleme
        setSeriNo(recordToEdit.seri_no);
        setKisiTuru(recordToEdit.detaylar?.kisiTuru || 'gercek');
        setFormData({
          tarih: recordToEdit.detaylar?.tarih || '',
          saat: recordToEdit.detaylar?.saat || '',
          yer: recordToEdit.detaylar?.yer || '',
          sucluAdi: recordToEdit.detaylar?.sucluAdi || recordToEdit.adi_soyadi || '',
          sucluTCKN: recordToEdit.detaylar?.sucluTCKN || '',
          sucluAdres: recordToEdit.detaylar?.sucluAdres || '',
          sucluEvAdres: recordToEdit.detaylar?.sucluEvAdres || '',
          sucluIsAdres: recordToEdit.detaylar?.sucluIsAdres || '',
          sucluBabaAdi: recordToEdit.detaylar?.sucluBabaAdi || '',
          sucluDogumYeri: recordToEdit.detaylar?.sucluDogumYeri || '',
          sucluDogumTarihi: recordToEdit.detaylar?.sucluDogumTarihi || '',
          sucluIl: recordToEdit.detaylar?.sucluIl || '',
          sucluIlce: recordToEdit.detaylar?.sucluIlce || '',
          sucluMahalle: recordToEdit.detaylar?.sucluMahalle || '',
          sucluVergiNo: recordToEdit.detaylar?.sucluVergiNo || '',
          sucluFaaliyet: recordToEdit.detaylar?.sucluFaaliyet || '',
          kararKesinlesmeTarihi: recordToEdit.detaylar?.kararKesinlesmeTarihi || '',
          yaptirimKisimAdi: recordToEdit.detaylar?.yaptirimKisimAdi || '',
          yaptirimKayitTarihi: recordToEdit.detaylar?.yaptirimKayitTarihi || '',
          yaptirimKisimKurumKayitCombined: recordToEdit.detaylar?.yaptirimKisimKurumKayitCombined || '',
          yaptirimEkBilgi1: recordToEdit.detaylar?.yaptirimEkBilgi1 || '',
          ekMadde12: recordToEdit.detaylar?.ekMadde12 || '',
          yaptirimKayitNo: recordToEdit.detaylar?.yaptirimKayitNo || '',
          kabahatTarihi: recordToEdit.detaylar?.kabahatTarihi || '',
          kabahatSaati: recordToEdit.detaylar?.kabahatSaati || '',
          kabahatDelilleri: recordToEdit.detaylar?.kabahatDelilleri || '',
          tebligTarihi: recordToEdit.detaylar?.tebligTarihi || '',
          tebellugEdenImza: recordToEdit.detaylar?.tebellugEdenImza || '',
          zabita1_ad: recordToEdit.detaylar?.zabita1_ad || user?.firstName + ' ' + user?.lastName || '',
          zabita1_rutbe: recordToEdit.detaylar?.zabita1_rutbe || user?.rank || '',
          zabita1_sicil: recordToEdit.detaylar?.zabita1_sicil || user?.sicil || '',
          zabita2_ad: recordToEdit.detaylar?.zabita2_ad || '',
          zabita2_rutbe: recordToEdit.detaylar?.zabita2_rutbe || '',
          zabita2_sicil: recordToEdit.detaylar?.zabita2_sicil || '',
          sucluTelefon: recordToEdit.detaylar?.sucluTelefon || '',
          sucTanimi: recordToEdit.detaylar?.sucTanimi || '',
          kanunMaddesi: recordToEdit.detaylar?.kanunMaddesi || '',
          cezaTuru: recordToEdit.detaylar?.cezaTuru || '',
          cezaMiktari: recordToEdit.detaylar?.cezaMiktari || '',
          odemeSekli: recordToEdit.detaylar?.odemeSekli || '',
          yaptirimTarih1: recordToEdit.detaylar?.yaptirimTarih1 || '',
          yaptirimMiktari1: recordToEdit.detaylar?.yaptirimMiktari1 || '',
          yaptirimMiktari2: recordToEdit.detaylar?.yaptirimMiktari2 || '',
          zabita3_ad: recordToEdit.detaylar?.zabita3_ad || '', // Yeni
          zabita3_rutbe: recordToEdit.detaylar?.zabita3_rutbe || '', // Yeni
          zabita3_sicil: recordToEdit.detaylar?.zabita3_sicil || '', // Yeni
          teblig_zabita1_ad: recordToEdit.detaylar?.teblig_zabita1_ad || '',
          teblig_zabita1_rutbe: recordToEdit.detaylar?.teblig_zabita1_rutbe || '',
          teblig_zabita1_sicil: recordToEdit.detaylar?.teblig_zabita1_sicil || '',
          teblig_zabita2_ad: recordToEdit.detaylar?.teblig_zabita2_ad || '',
          teblig_zabita2_rutbe: recordToEdit.detaylar?.teblig_zabita2_rutbe || '',
          teblig_zabita2_sicil: recordToEdit.detaylar?.teblig_zabita2_sicil || '',
          teblig_zabita3_ad: recordToEdit.detaylar?.teblig_zabita3_ad || '',
          teblig_zabita3_rutbe: recordToEdit.detaylar?.teblig_zabita3_rutbe || '',
          teblig_zabita3_sicil: recordToEdit.detaylar?.teblig_zabita3_sicil || '',
          aciklama: recordToEdit.detaylar?.aciklama || '',
        });
      } else {
        // Yeni kayıt oluşturma
        sonSeriNoGetir();
        setFormData({
          tarih: new Date().toLocaleDateString('tr-TR'),
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          kabahatTarihi: new Date().toLocaleDateString('tr-TR'),
          kabahatSaati: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          tebligTarihi: new Date().toLocaleDateString('tr-TR'),
          zabita1_ad: user?.firstName + ' ' + user?.lastName || '',
          zabita1_rutbe: user?.rank || '',
          zabita1_sicil: user?.sicil || '',
          zabita2_ad: '', // Boş bırak
          zabita2_rutbe: '', // Boş bırak
          zabita2_sicil: '', // Boş bırak
          zabita3_ad: '', // Boş bırak
          zabita3_rutbe: '', // Boş bırak
          zabita3_sicil: '', // Boş bırak
          teblig_zabita1_ad: '',
          teblig_zabita1_rutbe: '',
          teblig_zabita1_sicil: '',
          teblig_zabita2_ad: '',
          teblig_zabita2_rutbe: '',
          teblig_zabita2_sicil: '',
          teblig_zabita3_ad: '',
          teblig_zabita3_rutbe: '',
          teblig_zabita3_sicil: '',
          // Diğer alanları boş bırak
          yer: '', sucluAdi: '', sucluTCKN: '', sucluAdres: '', sucluEvAdres: '', sucluIsAdres: '', sucluBabaAdi: '', sucluDogumYeri: '', sucluDogumTarihi: '', sucluIl: '', sucluIlce: '', sucluMahalle: '', sucluVergiNo: '', sucluFaaliyet: '', kararKesinlesmeTarihi: '', yaptirimKisimKurumKayitCombined: '', yaptirimEkBilgi1: '', ekMadde12: '', yaptirimKayitNo: '', kabahatDelilleri: '', tebellugEdenImza: '', sucluTelefon: '', sucTanimi: '', kanunMaddesi: '', cezaTuru: '', cezaMiktari: '', odemeSekli: '', yaptirimTarih1: '', yaptirimMiktari1: '', yaptirimMiktari2: '', aciklama: ''
        });
        setKisiTuru('gercek');
      }
    }, [sonSeriNoGetir, user, recordToEdit])
  );

  // Türkiye'deki 81 il
  const handleInputChange = (field, value) => {
    setFormData(prev => {
      let finalValue = value;

      if (field === 'sucluAdi') {
         const currentSucluAdi = prev.sucluAdi || '';
         const currentTebellug = prev.tebellugEdenImza || '';
         if (currentTebellug === '' || currentTebellug === currentSucluAdi) {
           return { ...prev, [field]: finalValue, tebellugEdenImza: finalValue };
         }
      }

      // Telefon numarası alanları için otomatik formatlama
      if (field === 'sucluTelefon') {
        const cleanedValue = value.replace(/\D/g, '');
        const limitedValue = cleanedValue.slice(0, 11);
        finalValue = limitedValue;
        if (limitedValue.length > 0) {
          if (limitedValue.length >= 4) {
            finalValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4);
          }
          if (limitedValue.length >= 7) {
            finalValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7);
          }
          if (limitedValue.length >= 9) {
            finalValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7, 9) + ' ' + limitedValue.slice(9);
          }
        }
      }

      // Tarih alanları için otomatik formatlama (GG.AA.YYYY)
      if (field === 'tarih' || field === 'kararKesinlesmeTarihi' || field === 'sucluDogumTarihi' || field === 'kabahatTarihi' || field === 'yaptirimTarih1' || field === 'tebligTarihi' || field === 'yaptirimKayitTarihi') {
        const cleaned = value.replace(/\D/g, '');
        if (cleaned.length <= 8) {
          if (cleaned.length >= 5) {
            finalValue = `${cleaned.slice(0, 2)}.${cleaned.slice(2, 4)}.${cleaned.slice(4)}`;
          } else if (cleaned.length >= 3) {
            finalValue = `${cleaned.slice(0, 2)}.${cleaned.slice(2)}`;
          } else {
            finalValue = cleaned;
          }
        }
      }

      // Saat alanları için otomatik formatlama (SS:DD)
      if (field === 'kabahatSaati' || field === 'saat') {
        const cleaned = value.replace(/\D/g, '');
        if (cleaned.length <= 4) {
          if (cleaned.length >= 3) {
            finalValue = `${cleaned.slice(0, 2)}:${cleaned.slice(2)}`;
          } else {
            finalValue = cleaned;
          }
        }
      }

      const newState = {
        ...prev,
        [field]: finalValue
      };

      // İl değiştiğinde ilçe alanını temizle
      if (field === 'sucluIl') {
        newState.sucluIlce = '';
      }
      return newState;
    });
  };

  const pickMedia = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Reddedildi', 'Medya galerisine erişim izni gereklidir.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.5,
      });
      if (!result.canceled && result.assets) {
        setFotograflar(prev => [...prev, ...result.assets.map(a => a.uri)]);
      }
    } catch (error) {
      console.warn("Medya seçilirken hata:", error);
    }
  };

  const handlePrint = async () => {
    try {
      setYukleniyor(true);

      let finalSeriNo;
      const currentYearForNo = new Date().getFullYear();
      const prefixForNo = `${currentYearForNo}/`;

      if (recordToEdit) {
        finalSeriNo = recordToEdit.seri_no;
      } else {
        try {
          const { data: seriData, error: seriError } = await supabase
            .from('tutanaklar')
            .select('seri_no')
            .eq('turu', 'İdari Yaptırım Karar Tutanağı')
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
      console.log('Final Seri No Belirlendi:', finalSeriNo);

      const currentYear = new Date().getFullYear();
      const currentDate = new Date().toLocaleDateString('tr-TR');

      const buildZabitaRows = (prefix) => [1, 2].map(i => {
        const ad = formData[`${prefix}${i}_ad`] || '';
        const rutbe = formData[`${prefix}${i}_rutbe`] || '';
        const sicil = formData[`${prefix}${i}_sicil`] || '';

        return `
          <tr style="height: 35px;">
            <td style="width: 40%;">${escapeHtml(valueOrDash(ad))}</td>
            <td style="width: 30%;">${escapeHtml(valueOrDash(rutbe))}</td>
            <td style="width: 15%;">${escapeHtml(valueOrDash(sicil))}</td>
            <td style="width: 15%;"></td>
          </tr>
        `;
      }).join('');

      const zabitaRowsHtml = buildZabitaRows('zabita'); // III. Bölüm için
      const tebligZabitaRowsHtml = buildZabitaRows('teblig_zabita');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            @page { size: A4 portrait; margin: 8mm; }
            * { box-sizing: border-box; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; color: #000; background: #fff; font-size: 10px; }
            .sheet { width: 100%; border: 2px solid #000; padding: 10px; }
            .header-row { display: flex; align-items: center; padding-bottom: 10px; border-bottom: 2px solid #000; margin-bottom: 5px; }
            .header-left, .header-right { width: 20%; }
            .header-center { width: 60%; text-align: center; font-weight: bold; }
            .header-center div { font-size: 14px; line-height: 1.2; }
            .header-logo { max-width: 60px; max-height: 60px; display: block; margin: 0 auto; }
            .seri-box { border: 1.5px solid #b3e5fc; padding: 5px; text-align: center; background: #e1f5fe; border-radius: 5px; }
            .seri-label { color: #dc2626; font-weight: bold; font-size: 9px; margin-bottom: 2px; }
            .seri-text { font-weight: bold; font-size: 12px; color: #103d7d; }
            .main-title { text-align: center; font-weight: bold; color: #dc2626; font-size: 14px; margin: 5px 0; }
            .section-header { background: #f2f2f2; text-align: center; font-weight: bold; padding: 4px; border: 1.5px solid #000; margin-top: 5px; color: #dc2626; text-transform: uppercase; font-size: 11px; }
            table.form { width: 100%; border-collapse: collapse; table-layout: fixed; margin-bottom: -1px; }
            table.form td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
            .label-cell { font-weight: bold; background: #fafafa; }
            .num-cell { width: 25px; text-align: center; font-weight: bold; }
            .checkbox { width: 14px; height: 14px; border: 1px solid #000; display: inline-block; text-align: center; line-height: 12px; font-weight: bold; background: #fff; font-size: 10px; }
            .signature-area { display: flex; justify-content: space-between; margin-top: 10px; margin-bottom: 10px; }
            .sig-box { width: 45%; text-align: center; }
            .sig-line { border-bottom: 1px solid #000; margin: 30px auto 5px; width: 80%; }
            .grey-bg { background: #f2f2f2; }
            table.inner-grid { width: 100%; border-collapse: collapse; height: 100%; }
            table.inner-grid td { border: 1px solid #000; padding: 2px 4px; vertical-align: top; }
            table.inner-grid tr:first-child > td { border-top: none; }
            table.inner-grid tr:last-child > td { border-bottom: none; }
            table.inner-grid tr > td:first-child { border-left: none; }
            table.inner-grid tr > td:last-child { border-right: none; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header-row">
              <div class="header-left">
                
              </div>
              <div class="header-center">
                <div>T.C.</div>
                <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
                <div>ZABITA MÜDÜRLÜĞÜ</div>
              </div>
              <div class="header-right">
                <div class="seri-box">
                  <div class="seri-label">SERİ NO</div>
                  <div class="seri-text">${escapeHtml(finalSeriNo)}</div>
                </div>
              </div>
            </div>

            <div class="main-title">İDARİ YAPTIRIM KARAR TUTANAĞI</div>

            <table class="form" style="border-top: 2px solid #000;">
              <tr>
                <td style="width: 50%; background: #DAEEF3; padding: 4px 10px;">
                  <div style="display: flex; justify-content: center; align-items: center;">
                    <span style="font-weight: bold; font-size: 10px; margin-right: 10px;">Gerçek Kişi</span>
                    <div class="checkbox">${kisiTuru === 'gercek' ? '✓' : ''}</div>
                  </div>
                </td>
                <td style="width: 50%; background: #FDE9D9; padding: 4px 10px;">
                  <div style="display: flex; justify-content: center; align-items: center;">
                    <span style="font-weight: bold; font-size: 10px; margin-right: 10px;">Tüzel Kişi</span>
                    <div class="checkbox">${kisiTuru === 'tuzel' ? '✓' : ''}</div>
                  </div>
                </td>
              </tr>
            </table>

            <div class="section-header">KABAHAT FİİLİNİ İŞLEYENİN</div>
            <div class="section-header" style="margin-top: 0; border-top: 0;">I. KİMLİK ve ADRES BİLGİLERİ</div>

            <table class="form">
              <tr>
                <td class="num-cell">a)</td>
                <td class="label-cell" style="width: 30%;">Adı, Soyadı / Ünvanı</td>
                <td colspan="4">${escapeHtml(valueOrDash(formData.sucluAdi))}</td>
              </tr>
              <tr>
                <td class="num-cell">b)</td>
                <td class="label-cell">Adresi</td>
                <td colspan="4" style="padding: 0;">
                  <div style="border-bottom: 1px solid #000; padding: 2px 4px;"><b>Ev:</b> ${escapeHtml(valueOrDash(formData.sucluEvAdres))}</div>
                  <div style="padding: 2px 4px;"><b>İş:</b> ${escapeHtml(valueOrDash(formData.sucluIsAdres))}</div>
                </td>
              </tr>
              <tr>
                <td class="num-cell">c)</td>
                <td class="label-cell">Baba Adı</td>
                <td colspan="4">${escapeHtml(valueOrDash(formData.sucluBabaAdi))}</td>
              </tr>
              <tr>
                <td class="num-cell">d)</td>
                <td class="label-cell" style="width: 25%;">Doğum Yeri</td>
                <td>${escapeHtml(valueOrDash(formData.sucluDogumYeri))}</td>
                <td class="num-cell">e)</td>
                <td class="label-cell" style="width: 25%;">Doğum Tarihi</td>
                <td>${escapeHtml(valueOrDash(formData.sucluDogumTarihi))}</td>
              </tr>
              <tr>
                <td class="num-cell">f)</td>
                <td class="label-cell">Nüfusa Kayıt Olduğu</td>
                <td colspan="4" style="padding: 0;">
                  <table class="inner-grid">
                    <tr>
                      <td style="width: 33%;"><b>İl:</b><br>${escapeHtml(valueOrDash(formData.sucluIl))}</td>
                      <td style="width: 33%;"><b>İlçe:</b><br>${escapeHtml(valueOrDash(formData.sucluIlce))}</td>
                      <td><b>Mahalle/Köy:</b><br>${escapeHtml(valueOrDash(formData.sucluMahalle))}</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td class="num-cell">g)</td>
                <td class="label-cell">T.C. Kimlik Numarası</td>
                <td>${escapeHtml(valueOrDash(formData.sucluTCKN))}</td>
                <td class="num-cell">h)</td>
                <td class="label-cell">Vergi Dairesi Numarası</td>
                <td>${escapeHtml(valueOrDash(formData.sucluVergiNo))}</td>
              </tr>
              <tr>
                <td class="num-cell">ı)</td>
                <td class="label-cell">Faaliyet Konusu</td>
                <td>${escapeHtml(valueOrDash(formData.sucluFaaliyet))}</td>
                <td class="num-cell">j)</td>
                <td class="label-cell">Telefon Numarası</td>
                <td>${escapeHtml(valueOrDash(formData.sucluTelefon))}</td>
              </tr>
            </table>

            <div class="section-header">II. İŞLENEN KABAHAT İLE İLGİLİ BİLGİLER</div>

            <table class="form">
              <tr>
                <td class="num-cell">1.</td>
                <td class="label-cell" style="width: 25%;">Kabahat Fiili</td>
                <td colspan="4" style="min-height: 40px;">${escapeHtml(valueOrDash(formData.sucTanimi))}</td>
              </tr>
              <tr>
                <td class="num-cell">2.</td>
                <td class="label-cell">Karar Tarihi</td>
                <td>${escapeHtml(valueOrDash(formData.tarih))}</td>
                <td class="num-cell">3.</td>
                <td class="label-cell">Karar Kesinleşme Tarihi</td>
                <td>${escapeHtml(valueOrDash(formData.kararKesinlesmeTarihi))}</td>
              </tr>
              <tr>
                <td class="num-cell">4.</td>
                <td class="label-cell">İhlal Edilen Kanun/Yönetmelik</td>
                <td colspan="4">${escapeHtml(valueOrDash(formData.kanunMaddesi))}</td>
              </tr>
              <tr>
                <td class="num-cell">5.</td>
                <td class="label-cell">Kabahatin İşlendiği Yer</td>
                <td colspan="4">${escapeHtml(valueOrDash(formData.yer))}</td>
              </tr>
              <tr>
                <td class="num-cell">6.</td>
                <td class="label-cell">İşlendiği Tarih</td>
                <td>${escapeHtml(valueOrDash(formData.kabahatTarihi))}</td>
                <td class="label-cell" style="width: 25%; text-align: center;">Saat</td>
                <td colspan="2">${escapeHtml(valueOrDash(formData.kabahatSaati))}</td>
              </tr>
              <tr>
                <td class="num-cell">7.</td>
                <td class="label-cell">Elde Edilen Deliller</td>
                <td colspan="4">${escapeHtml(valueOrDash(formData.kabahatDelilleri))}</td>
              </tr>
            </table>

            <table class="form" style="margin-top: 5px;">
              <tr>
                <td rowspan="2" class="num-cell" style="width: 3%;">8.</td>
                <td rowspan="2" class="label-cell" style="width: 15%;">Uygulanan Yaptırımlar</td>
                <td class="num-cell" style="width: 3%; font-weight: bold;">8/a</td>
                <td style="width: 20%; text-align: center; font-weight: bold; font-size: 9px; border-right: 1px solid #000; border-bottom: 1px solid #000;">İdari Para Cezası</td>
                <td style="font-size: 9px; padding-left: 5px; border-bottom: 1px solid #000;"><b>Para Cezasının Miktarı:</b> ${(() => {
                  const val = formData.cezaMiktari || '';
                  if (!val) return '-';
                  const match = val.match(/\d+/);
                  if (match) {
                    const num = match[0];
                    const formatted = formatCezaMiktari(num);
                    const wordsMatch = formatted.match(/\((.*?)\)/);
                    const words = wordsMatch ? wordsMatch[1] : '';
                    return `${num} TL ${words ? '(' + words + ' Türk Lirası)' : ''}`;
                  }
                  return escapeHtml(val);
                })()}</td>
              </tr>
              <tr>
                <td class="num-cell" style="width: 3%; font-weight: bold;">8/b</td>
                <td style="width: 20%; text-align: center; font-weight: bold; font-size: 9px; border-right: 1px solid #000;">İdari Tedbirler</td>
                <td style="padding: 0;">
                  <table class="inner-grid">
                    <tr><td style="font-size: 9px; padding-left: 5px; height: 18px;"><b>Alınan Miktar:</b> ${escapeHtml(valueOrDash(formData.yaptirimMiktari1))}</td></tr>
                    <tr><td style="font-size: 9px; padding-left: 5px; height: 18px;"><b>El Konulan Mal:</b> ${escapeHtml(valueOrDash(formData.yaptirimMiktari2))}</td></tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td colspan="5" style="text-align: center; font-size: 8px; padding: 3px;">Yukarıda belirtilen idari para cezası ve/veya diğer tedbirler uygulanmıştır.</td>
              </tr>
            </table>

            <table class="form" style="margin-top: 5px;">
              <tr>
                <td class="num-cell">9.</td>
                <td colspan="2" style="line-height: 1.2;">
                  Kişinin huzurunda / gıyabında alınan idari yaptırım kararı gereği hazırlanan işbu tutanak yukarıda açık kimliği belirtilen şahsa 
                  <b>${escapeHtml(valueOrDash(formData.tebligTarihi))}</b> tarihinde aşağıda isimleri sıralanan belediye zabıta görevlileri tarafından tebliğ edilmiştir.
                </td>
              </tr>
              <tr>
                <td class="num-cell">10.</td>
                <td style="width: 40%; vertical-align: top;">
                  <div style="font-weight: bold; text-align: center; margin-bottom: 5px;">Şahsın İmzası (Tebellüğ Eden)</div>
                  <div style="min-height: 50px;">${escapeHtml(valueOrDash(formData.tebellugEdenImza))}</div>
                </td>
                <td style="width: 60%; padding: 0; vertical-align: top;">
                  <table class="inner-grid">
                    <tr><td colspan="4" class="grey-bg" style="text-align: center; font-weight: bold;">11. İDARİ YAPTIRIM KAYIT BİLGİLERİ</td></tr>
                    <tr><td colspan="2" style="text-align: center; font-weight: bold;">Kısım Bilgileri</td><td colspan="2" class="grey-bg" style="text-align: center; font-weight: bold;">Kurum Kayıt</td></tr>
                    <tr style="height: 20px;">
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Kısım Adı</td>
                      <td style="width: 25%;">${escapeHtml(valueOrDash(formData.yaptirimKisimAdi))}</td>
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Numarası</td>
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Tarih</td>
                    </tr>
                    <tr style="height: 40px;">
                      <td colspan="2" style="padding: 0;">
                         <table class="inner-grid">
                            <tr style="height: 20px;"><td class="grey-bg" style="width: 50%; font-size: 8px;">Kayıt No</td><td style="width: 50%;">${escapeHtml(valueOrDash(formData.yaptirimKayitNo))}</td></tr>
                            <tr style="height: 20px;"><td class="grey-bg" style="width: 50%; font-size: 8px;">Kayıt Tarihi</td><td style="width: 50%;">${escapeHtml(valueOrDash(formData.yaptirimKayitTarihi))}</td></tr>
                         </table>
                      </td>
                      <td></td>
                      <td></td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <div class="section-header">III. İDARİ YAPTIRIM KARARINI VEREN BELEDİYE ZABITA GÖREVLİLERİ</div>
            <table class="form">
              <tr class="grey-bg" style="font-weight: bold; text-align: center;">
                <td style="width: 40%;">Adı Soyadı</td>
                <td style="width: 30%;">Rütbesi</td>
                <td style="width: 15%;">Sicil</td>
                <td style="width: 15%;">İmza</td>
              </tr>
              ${zabitaRowsHtml || '<tr><td colspan="2">-</td></tr>'}
            </table>
            <div class="section-header">IV. İDARİ YAPTIRIM KARARINI TEBLİĞ EDEN BELEDİYE ZABITA GÖREVLİLERİ</div>
            <table class="form">
              <tr class="grey-bg" style="font-weight: bold; text-align: center;">
                <td style="width: 40%;">Adı Soyadı</td>
                <td style="width: 30%;">Rütbesi</td>
                <td style="width: 15%;">Sicil</td>
                <td style="width: 15%;">İmza</td>
              </tr>
              ${tebligZabitaRowsHtml || '<tr><td colspan="2">-</td></tr>'}
            </table>

            <div style="margin-top: 5px; font-size: 8px; color: #666; text-align: center; border-top: 0.5px solid #eee; padding-top: 3px;">
              Bu belge E-Zabıta dijital sistemleri üzerinden ${currentDate} tarihinde oluşturulmuştur.
            </div>
          </div>
        </body>
        </html>
      `;

      // 1. PDF Oluştur (Web'de düzenleme yaparken yazdırma penceresini engelle)
      let uri = null;
      if (Platform.OS === 'web' && recordToEdit) {
         console.log("Web ortamında düzenleme yapılıyor, yazdırma ekranı engellendi.");
      } else {
         const result = await Print.printToFileAsync({ html: htmlContent, base64: false });
         uri = result.uri;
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

      const offlineKayit = {
        seri_no: finalSeriNo,
        turu: 'İdari Yaptırım Karar Tutanağı',
        adi_soyadi: formData.sucluAdi,
        tarih: new Date().toLocaleDateString('tr-TR'),
        yazan_kullanici: user?.username,
        onizleme_resmi: imageLocalUri,
        detaylar: formData
      };

      try {
        if (finalSeriNo.includes('OFF-')) {
          throw new Error("Çevrimdışı seri numarası üretildi (İnternet bağlantısı yok veya sunucuya ulaşılamadı).");
        }
        // 2. Supabase Storage'a Yükle
        const dosyaAdi = `Karar_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`;
        let pdfUrl = recordToEdit ? recordToEdit.pdf_uri : null;
        if (uri) {
          pdfUrl = await uploadFileToSupabase(
            'tutanaklar',
            dosyaAdi,
            uri,
            'application/pdf'
          );
        }

        let uploadedFotograflar = [...fotograflar];
        const photoUploadTasks = fotograflar.map((photoUri, index) => {
          if (!photoUri.startsWith('file://') && !photoUri.startsWith('data:')) return Promise.resolve(photoUri);
          const ext = photoUri.split('.').pop() || 'jpg';
          const fileName = `IdariYaptirim_${finalSeriNo.replace(/\//g, '_')}_${index}_${Date.now()}.${ext}`;
          return uploadFileToSupabase('tutanaklar', fileName, photoUri, 'image/jpeg');
        });

        if (photoUploadTasks.length > 0) {
          uploadedFotograflar = await Promise.all(photoUploadTasks);
        }

        let uploadedOnizleme = imageLocalUri;
        if (imageLocalUri) {
           uploadedOnizleme = await uploadFileToSupabase('tutanaklar', `idari_onizleme_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.jpg`, imageLocalUri, 'image/jpeg');
        }

        // 3. Veritabanına Kaydet
        const yeniKayit = { 
          ...offlineKayit, 
          pdf_uri: pdfUrl, 
          onizleme_resmi: uploadedOnizleme,
          detaylar: { ...offlineKayit.detaylar, fotograflar: uploadedFotograflar } 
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
      } catch (e) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", e);
        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz veya sunucu hatası oluştu. Lütfen internet bağlantınızı kontrol edin.\n\nHata: ' + e.message + '\nStack: ' + (e.stack || ''));
           setYukleniyor(false);
           return;
        }

        const filesToUpload = [];
        if (uri) {
          filesToUpload.push({
            localUri: uri,
            dosyaAdi: `Karar_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`,
            mimeType: 'application/pdf',
            dbField: 'pdf_uri',
            isArray: false
          });
        }

        for (let i = 0; i < fotograflar.length; i++) {
          if (fotograflar[i] && !fotograflar[i].startsWith('http')) {
            const ext = fotograflar[i].split('.').pop() || 'jpg';
            filesToUpload.push({
              localUri: fotograflar[i],
              dosyaAdi: `IdariYaptirim_${finalSeriNo.replace(/\//g, '_')}_${i}_${Date.now()}.${ext}`,
              mimeType: 'image/jpeg',
              dbField: 'detaylar.fotograflar',
              isArray: true,
              arrayIndex: i
            });
          }
        }

        const syncTask = {
           turu: 'İdari Yaptırım Karar Tutanağı',
           yeniKayit: { ...offlineKayit, detaylar: { ...offlineKayit.detaylar, fotograflar: fotograflar } },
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
      
      // Kayıt veya güncelleme sonrası Yazılan Cezalar ekranına geri dön
      navigation.reset({ index: 1, routes: [{ name: 'Home' }, { name: 'YazilanCezalar' }] });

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
        <ScrollView 
          style={styles.verticalScroll} 
          contentContainerStyle={styles.screenScrollContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
        >
        <View style={styles.formContainer} ref={formRef} collapsable={false}>
          {/* BAŞLIK */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }} />
            <View style={styles.headerCenter}>
              <Text style={styles.unifiedHeaderStyle}>T.C.</Text>
              <Text style={styles.unifiedHeaderStyle}>MUDANYA BELEDİYE BAŞKANLIĞI</Text>
              <Text style={styles.unifiedHeaderStyle}>ZABITA MÜDÜRLÜĞÜ</Text>
            </View>
            <View style={styles.seriNoBox}>
              <Text style={styles.seriNoLabel}>SERİ NO:</Text>
              <View style={styles.seriNoStacked}>
                <Text style={styles.seriNoText}>{`${seriNo.split('/')[0] || new Date().getFullYear()}/`}</Text>
                <Text style={styles.seriNoText}>{`${seriNo.split('/')[1] || '000000'}`}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.subHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', position: 'relative' }]}>
            <Text style={[styles.boldText, { color: '#dc2626' }]}>İDARİ YAPTIRIM KARAR TUTANAĞI</Text>
            <TouchableOpacity onPress={() => setOcrVisible(true)} style={{ position: 'absolute', right: 10, padding: 6, backgroundColor: '#ffebee', borderRadius: 4, borderWidth: 1, borderColor: 'red' }}>
              <Text style={{ color: 'red', fontWeight: 'bold', fontSize: 12 }}>Kimlik Tarama OCR</Text>
            </TouchableOpacity>
          </View>

          {/* KİŞİ TÜRÜ */}
          <View style={styles.row}>
            <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#DAEEF3' }]} onPress={() => setKisiTuru('gercek')}>
              <Text style={styles.boldText}>Gerçek Kişi</Text>
              <View style={styles.checkbox}>{kisiTuru === 'gercek' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
            </TouchableOpacity>
              <View style={{ flex: 2, borderRightWidth: 1 }} />
            <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#FDE9D9' }]} onPress={() => setKisiTuru('tuzel')}>
              <Text style={styles.boldText}>Tüzel Kişi</Text>
              <View style={styles.checkbox}>{kisiTuru === 'tuzel' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
            </TouchableOpacity>
          </View>

          <View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>KABAHAT FİİLİNİ İŞLEYENİN</Text></View>
          <View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>I. KİMLİK ve ADRES BİLGİLERİ</Text></View>

          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>a)</Text></View>
            <View style={[styles.cell, { flex: 1.2 }]}><Text style={[styles.boldText, { color: '#000' }]}>Adı, Soyadı / Ünvanı</Text></View>
            <View style={[styles.cell, { flex: 2.8 }]}><TextInput style={styles.input} value={formData.sucluAdi} onChangeText={(v) => handleInputChange('sucluAdi', v)} placeholder="Giriş yapınız..." /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>b)</Text></View>
            <View style={[styles.cell, { flex: 1.2 }]}><Text style={[styles.boldText, { color: '#000' }]}>Adresi</Text></View>
            <View style={[styles.cell, { flex: 2.8, padding: 0 }]}>
              <View style={{ flexDirection: 'row', borderBottomWidth: 1, flex: 1 }}>
                <View style={{ width: 35, borderRightWidth: 1, padding: 5, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: 'bold' }}>Ev</Text>
                </View>
                <TextInput 
                  style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent' }]} 
                  value={formData.sucluEvAdres} 
                  onChangeText={(v) => handleInputChange('sucluEvAdres', v)} 
                  placeholder="Ev adresi giriniz..." 
                />
              </View>
              <View style={{ flexDirection: 'row', flex: 1 }}>
                <View style={{ width: 35, borderRightWidth: 1, padding: 5, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: 'bold' }}>İş</Text>
                </View>
                <TextInput 
                  style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent' }]} 
                  value={formData.sucluIsAdres} 
                  onChangeText={(v) => handleInputChange('sucluIsAdres', v)} 
                  placeholder="İş adresi giriniz..." 
                />
              </View>
            </View>
          </View>

          {/* Yeni satır: c) Baba Adı, d) Doğum Yeri, e) Doğum Tarihi */}
          <View style={styles.row}>
            {/* c) Baba Adı */}
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>c)</Text></View>
            <View style={[styles.cell, { flex: 1.33 }]}>
              <Text style={[styles.boldText, { color: '#000' }]}>Baba Adı</Text>
              <TextInput style={styles.input} value={formData.sucluBabaAdi} onChangeText={(v) => handleInputChange('sucluBabaAdi', v)} placeholder="Baba adı giriniz..." />
            </View>

            {/* d) Doğum Yeri */}
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>d)</Text></View>
            <View style={[styles.cell, { flex: 1.33 }]}>
              <Text style={[styles.boldText, { color: '#000' }]}>Doğum Yeri</Text>
              <TextInput style={styles.input} value={formData.sucluDogumYeri} onChangeText={(v) => handleInputChange('sucluDogumYeri', v)} placeholder="Doğum yeri giriniz..." />
            </View>

            {/* e) Doğum Tarihi */}
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>e)</Text></View>
            <View style={[styles.cell, { flex: 1.34 }]}>
              <Text style={[styles.boldText, { color: '#000' }]}>Doğum Tarihi</Text>
              <TextInput style={styles.input} value={formData.sucluDogumTarihi} onChangeText={(v) => handleInputChange('sucluDogumTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} />
            </View>
          </View>

          {/* Yeni satır: f) Nüfusa Kayıt Olduğu (İl, İlçe, Mahalle/Köy) */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>f)</Text></View>
            <View style={[styles.cell, { flex: 1.2 }]}><Text style={[styles.boldText, { color: '#000' }]}>Nüfusa Kayıt Olduğu</Text></View>
            <View style={[styles.cell, { flex: 1.3, padding: 2 }]}>
              <ChoiceDropdown
                value={formData.sucluIl}
                label="İl"
                placeholder="İl Seçiniz..."
                options={iller}
                onChange={(itemValue) => handleInputChange('sucluIl', itemValue)}
              />
            </View>
            <View style={[styles.cell, { flex: 1.3, padding: 2 }]}>
              <ChoiceDropdown
                value={formData.sucluIlce}
                label="İlçe"
                placeholder={formData.sucluIl ? "İlçe Seç..." : "Önce İl Seçin"}
                options={formData.sucluIl ? (ilceler[formData.sucluIl] || ['Merkez']) : []}
                onChange={(itemValue) => handleInputChange('sucluIlce', itemValue)}
                disabled={!formData.sucluIl}
              />
            </View>
            <View style={[styles.cell, { flex: 1.3, padding: 2 }]}>
              <Text style={styles.microLabel}>Mahalle / Köy</Text>
              <TextInput style={styles.input} value={formData.sucluMahalle} onChangeText={(v) => handleInputChange('sucluMahalle', v)} placeholder="Giriş yapın..." />
            </View>
          </View>

          {/* Yeni satır: g) T.C. Kimlik Numarası, h) Vergi Dairesi Numarası */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>g)</Text></View>
            <View style={[styles.cell, { flex: 1 }]}>
              <Text style={styles.label}>T.C. Kimlik Numarası</Text>
              <TextInput 
                style={styles.input} 
                value={formData.sucluTCKN} 
                onChangeText={handleTCChange} 
                placeholder="11 haneli TCKN" 
                keyboardType="numeric" 
                maxLength={11} 
              />
            </View>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>h)</Text></View>
            <View style={[styles.cell, { flex: 1 }]}>
              <Text style={styles.label}>Vergi Dairesi Numarası</Text>
              <TextInput 
                style={styles.input} 
                value={formData.sucluVergiNo} 
                onChangeText={(v) => handleInputChange('sucluVergiNo', v)} 
                placeholder="10 haneli Vergi No" 
                keyboardType="numeric" 
                maxLength={10} 
              />
            </View>
          </View>

          {/* Yeni satır: ı) Faaliyet Konusu, j) Telefon Numarası */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>ı)</Text></View>
            <View style={[styles.cell, { flex: 1 }]}>
              <Text style={styles.label}>Faaliyet Konusu</Text>
              <TextInput 
                style={styles.input} 
                value={formData.sucluFaaliyet} 
                onChangeText={(v) => handleInputChange('sucluFaaliyet', v)} 
                placeholder="Giriş yapınız..." 
              />
            </View>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>j)</Text></View>
            <View style={[styles.cell, { flex: 1 }]}>
              <Text style={styles.label}>Telefon Numarası</Text>
              <TextInput 
                style={styles.input} 
                value={formData.sucluTelefon} 
                onChangeText={(v) => handleInputChange('sucluTelefon', v)} 
                placeholder="0 (5XX) XXX XX XX" 
                keyboardType="phone-pad" 
                maxLength={17} 
              />
            </View>
          </View>

          <View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>II. İŞLENEN KABAHAT İLE İLGİLİ BİLGİLER</Text></View>

          {/* Yeni satır: 1. Kabahat Fiili (Geniş Açıklama Alanı) */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>1.</Text></View>
            <View style={[styles.cell, { width: 100, justifyContent: 'center' }]}><Text style={styles.boldText}>Kabahat Fiili</Text></View>
            <View style={[styles.cell, { flex: 1 }]}>
              <View style={{ flex: 1, flexDirection: 'row' }}>
                <TextInput 
                  style={[styles.input, { height: 100, flex: 1 }]} 
                  multiline 
                  value={formData.sucTanimi} 
                  onChangeText={(v) => handleInputChange('sucTanimi', v)} 
                  placeholder="Kabahat fiilini buraya detaylı olarak yazınız..." 
                  textAlignVertical="top" 
                />
                <TouchableOpacity onPress={pickMedia} style={{ justifyContent: 'center', alignItems: 'center', width: 40, backgroundColor: '#e0e0e0', borderLeftWidth: 0.5, borderColor: '#ccc' }}>
                  <MaterialCommunityIcons name="camera-plus" size={24} color="#333" />
                </TouchableOpacity>
              </View>
              {fotograflar.length > 0 && (
                <Text style={{ fontSize: 10, color: 'green', marginTop: 4 }}>
                  {fotograflar.length} Fotoğraf eklendi
                </Text>
              )}
            </View>
          </View>

          {/* Karar Tarihi ve Karar Kesinleşme Tarihi (6 Sütunluk Yapı) */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>2.</Text></View>
            <View style={[styles.cell, { width: 100, justifyContent: 'center' }]}><Text style={styles.boldText}>Karar Tarihi</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.tarih} onChangeText={(v) => handleInputChange('tarih', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>3.</Text></View>
            <View style={[styles.cell, { width: 100, justifyContent: 'center' }]}><Text style={styles.boldText}>Karar Kesinleşme Tarihi</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.kararKesinlesmeTarihi} onChangeText={(v) => handleInputChange('kararKesinlesmeTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
          </View>

          {/* 4. İhlal Edilen Kanun / Yönetmelik */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>4.</Text></View>
            <View style={[styles.cell, { width: 180, justifyContent: 'center' }]}><Text style={styles.boldText}>İhlal Edilen Kanun / Yönetmelik</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.kanunMaddesi} onChangeText={(v) => handleInputChange('kanunMaddesi', v)} placeholder="Giriş yapınız..." /></View>
          </View>

          {/* 5. Kabahatin İşlendiği Yer */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>5.</Text></View>
            <View style={[styles.cell, { width: 180, justifyContent: 'center' }]}><Text style={styles.boldText}>Kabahatin İşlendiği Yer</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.yer} onChangeText={(v) => handleInputChange('yer', v)} placeholder="Giriş yapınız..." /></View>
          </View>

          {/* 6. Kabahatin İşlendiği Tarih ve Saat (5 Sütunluk Yapı) */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>6.</Text></View>
            <View style={[styles.cell, { width: 160, justifyContent: 'center' }]}><Text style={styles.boldText}>Kabahatin İşlendiği Tarih</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.kabahatTarihi} onChangeText={(v) => handleInputChange('kabahatTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
            <View style={[styles.cell, { width: 160, justifyContent: 'center' }]}><Text style={styles.boldText}>Kabahatin İşlendiği Saat</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.kabahatSaati} onChangeText={(v) => handleInputChange('kabahatSaati', v)} placeholder="00:00" keyboardType="numeric" maxLength={5} /></View>
          </View>

          {/* 7. Kabahat İle İlgili Elde Edilen Deliller */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>7.</Text></View>
            <View style={[styles.cell, { width: 180, justifyContent: 'center' }]}><Text style={styles.boldText}>Kabahat İle İlgili Elde Edilen Deliller</Text></View>
            <View style={[styles.cell, { flex: 1 }]}><TextInput style={styles.input} value={formData.kabahatDelilleri} onChangeText={(v) => handleInputChange('kabahatDelilleri', v)} placeholder="Varsa delilleri giriniz..." /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>8.</Text></View>
            <View style={[styles.cell, { flex: 1, justifyContent: 'center' }]}>
              <Text style={styles.boldText}>Uygulanan Yaptırımlar</Text>
            </View>
            <View style={[styles.cell, { width: 50, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={styles.boldText}>8/a</Text>
              <Text style={styles.boldText}>8/b</Text>
            </View>
            <View style={[styles.cell, { flex: 2, padding: 0 }]}>
              <View style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1, alignItems: 'center' }}>
                <View style={{ width: 110, paddingLeft: 5 }}><Text style={{ fontSize: 9, fontWeight: 'bold' }}>İdari Para Cezası</Text></View>
              </View>
              <View style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1, alignItems: 'center' }}>
                <View style={{ width: 110, paddingLeft: 5 }}><Text style={{ fontSize: 9, fontWeight: 'bold' }}>İdari</Text></View>
              </View>
              <View style={{ flexDirection: 'row', flex: 1, alignItems: 'center' }}>
                <View style={{ width: 110, paddingLeft: 5 }}><Text style={{ fontSize: 9, fontWeight: 'bold' }}>Tedbirler</Text></View>
              </View>
            </View>
            <View style={[styles.cell, { flex: 1.8, padding: 0 }]}>
              <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1, justifyContent: 'center', alignItems: 'center', height: 30 }}>
                <Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>Para Cezasının Miktarı</Text>
              </View>
              <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1, justifyContent: 'center', alignItems: 'center', height: 30 }}>
                  <Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>Ödeme Yapılmışsa Alınan Miktar</Text>
              </View>
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', height: 30 }}>
                <Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>El Konulan Mal Varlığı Miktarı</Text>
              </View>
            </View>
            <View style={[styles.cell, { flex: 1.2, padding: 0 }]}>
              <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1 }}>
                <TextInput 
                  style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} 
                  value={formData.cezaMiktari} 
                  onChangeText={(v) => handleInputChange('cezaMiktari', v)} 
                  onBlur={() => handleInputChange('cezaMiktari', formatCezaMiktari(formData.cezaMiktari))}
                  placeholder="Miktar..." 
                />
              </View>
              <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', flex: 1 }}>
                <TextInput 
                  style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} 
                  value={formData.yaptirimMiktari1} 
                  onChangeText={(v) => handleInputChange('yaptirimMiktari1', v)} 
                  placeholder="Miktar..." 
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextInput 
                  style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} 
                  value={formData.yaptirimMiktari2} 
                  onChangeText={(v) => handleInputChange('yaptirimMiktari2', v)} 
                  placeholder="Miktar..." 
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* 9. Tebliğ Şerhi */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>9.</Text></View>
            <View style={[styles.cell, { flex: 1, padding: 5, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }]}>
              <Text style={{ fontSize: 11, lineHeight: 18 }}>Kişinin huzurunda / gıyabında alınan idari yaptırım kararı gereği hazırlanan işbu tutanak yukarıda açık kimliği belirtilen şahsa</Text>
              <View style={{ width: 100, height: 30, justifyContent: 'center', marginHorizontal: 2 }}>
                <TextInput
                  style={{
                    fontSize: 11,
                    lineHeight: 18,
                    paddingVertical: 0,
                    paddingHorizontal: 0,
                    borderWidth: 0,
                    backgroundColor: 'transparent',
                    textAlign: 'center',
                  }}
                  value={formData.tebligTarihi}
                  onChangeText={(v) => handleInputChange('tebligTarihi', v)}
                  keyboardType="numeric"
                  maxLength={10}
                /></View><Text style={{ fontSize: 11, lineHeight: 18 }}>tarihinde aşağıda isimleri sıralanan belediye zabıta görevlileri tarafından tebliğ edilmiştir.</Text>
            </View>
          </View>

          {/* 10 VE 11. MADDELER (DİKEY BİRLEŞTİRİLMİŞ TABLO) */}
          <View style={styles.row}>
            <View style={[styles.cell, { width: 35, alignItems: 'center', justifyContent: 'center' }]}><Text style={styles.boldText}>10.</Text></View>
            
            <View style={[styles.cell, { width: 180, justifyContent: 'flex-start', paddingVertical: 5 }]}>
              <Text style={[styles.boldText, { marginBottom: 5 }]}>İdari Yaptırım Uygulanan Şahsın İmzası ( Tebellüğ Eden )</Text>
              <TextInput style={[styles.input, { flex: 1, minHeight: 150 }]} multiline value={formData.tebellugEdenImza} onChangeText={(v) => handleInputChange('tebellugEdenImza', v)} placeholder="İmza/Açıklama..." textAlignVertical="top" />
            </View>

            <View style={{ flex: 1 }}>
              <View style={[styles.cell, { borderRightWidth: 0, borderBottomWidth: 1, paddingVertical: 5, alignItems: 'center' }]}><Text style={styles.boldText}>11. İdari Yaptırım Kayıt Bilgileri</Text></View>
              <View style={{ flexDirection: 'row', borderBottomWidth: 1 }}>
                <View style={[styles.cell, { flex: 2, borderBottomWidth: 0, alignItems: 'center' }]}>
                  <Text style={styles.boldText}>Kısım Bilgileri</Text>
                </View>
                <View style={[styles.cell, { flex: 2, borderRightWidth: 0, borderBottomWidth: 0, alignItems: 'center', backgroundColor: '#f2f2f2' }]}>
                  <Text style={styles.boldText}>Kurum Kayıt</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', borderBottomWidth: 1, minHeight: 45 }}>
                <View style={[styles.cell, { flex: 1, borderBottomWidth: 0, backgroundColor: '#f2f2f2', justifyContent: 'center' }]}><Text style={styles.microLabel}>Kısım Adı</Text></View>
                <View style={[styles.cell, { flex: 1, borderBottomWidth: 0 }]}><TextInput style={styles.input} value={formData.yaptirimKisimAdi} onChangeText={(v) => handleInputChange('yaptirimKisimAdi', v)} placeholder="..." /></View>
                <View style={[styles.cell, { flex: 1, borderBottomWidth: 0, backgroundColor: '#f2f2f2', justifyContent: 'center' }]}>
                  <Text style={styles.microLabel}>Numarası</Text>
                </View>
                <View style={[styles.cell, { flex: 1, borderRightWidth: 0, borderBottomWidth: 0, justifyContent: 'center', backgroundColor: '#f2f2f2' }]}>
                  <Text style={styles.microLabel}>Tarih</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flex: 1, minHeight: 90 }}>
                <View style={{ flex: 2 }}>
                  <View style={{ flexDirection: 'row', flex: 1, borderBottomWidth: 1, minHeight: 45 }}>
                    <View style={[styles.cell, { flex: 1, borderBottomWidth: 0, backgroundColor: '#f2f2f2', justifyContent: 'center' }]}><Text style={styles.microLabel}>Kayıt No</Text></View>
                    <View style={[styles.cell, { flex: 1, borderBottomWidth: 0 }]}><TextInput style={styles.input} value={formData.yaptirimKayitNo} onChangeText={(v) => handleInputChange('yaptirimKayitNo', v)} placeholder="..." /></View>
                  </View>
                  <View style={{ flexDirection: 'row', flex: 1, minHeight: 45 }}>
                    <View style={[styles.cell, { flex: 1, borderBottomWidth: 0, backgroundColor: '#f2f2f2', justifyContent: 'center' }]}><Text style={styles.microLabel}>Kayıt Tarihi</Text></View>
                    <View style={[styles.cell, { flex: 1, borderBottomWidth: 0 }]} />
                  </View>
                </View>
                <View style={[styles.cell, { flex: 1, borderBottomWidth: 0 }]} />
                <View style={[styles.cell, { flex: 1, borderRightWidth: 0, borderBottomWidth: 0 }]} />
              </View>
            </View>
          </View>

          {/* GÖREVLİ TABLOSU */}
          <View style={[styles.subHeader, { zIndex: 201 }]}><Text style={[styles.boldText, { color: '#dc2626' }]}>III. İDARİ YAPTIRIM KARARINI VEREN BELEDİYE ZABITA GÖREVLİLERİ</Text></View>
          {[1, 2].map((i) => (
            <View key={i} style={[styles.row, { zIndex: 200 - i }]}>
              <View style={[styles.cell, {flex:1.5}]}>
                <Text style={styles.microLabel}>Adı Soyadı</Text>
                
                {i === 1 ? (
                  <TextInput style={[styles.input, styles.disabledInput]} value={formData[`zabita${i}_ad`]} editable={false} />
                ) : (
                  <ChoiceDropdown
                    value={formData[`zabita${i}_ad`]}
                    placeholder="Seçiniz..."
                    options={kullanicilar.map(k => k.first_name + ' ' + k.last_name)}
                    onChange={(val) => {
                      if (val) {
                        const secilen = kullanicilar.find(u => u.first_name + ' ' + u.last_name === val);
                        if (secilen) {
                          setFormData(prev => ({
                            ...prev,
                            [`zabita${i}_ad`]: val,
                            [`zabita${i}_rutbe`]: secilen.rank || '',
                            [`zabita${i}_sicil`]: secilen.sicil || ''
                          }));
                        }
                      } else {
                        setFormData(prev => ({ ...prev, [`zabita${i}_ad`]: '', [`zabita${i}_rutbe`]: '', [`zabita${i}_sicil`]: '' }));
                      }
                    }}
                  />
                )}
              </View>
              <View style={[styles.cell, {flex:1.2}]}>
                <ChoiceDropdown
                  label="Rütbesi"
                  value={formData[`zabita${i}_rutbe`]}
                  placeholder="Seç..."
                  options={['Zabıta Müdürü', 'Zabıta Amiri', 'Zabıta Komiseri', 'Zabıta Memuru', 'Memur']}
                  onChange={(val) => handleInputChange(`zabita${i}_rutbe`, val)}
                  disabled={i === 1}
                />
              </View>
              <View style={[styles.cell, {flex:1}]}>
                <Text style={styles.microLabel}>Sicil</Text>
                <TextInput style={[styles.input, i === 1 && styles.disabledInput]} value={formData[`zabita${i}_sicil`]} onChangeText={(v) => handleInputChange(`zabita${i}_sicil`, v)} editable={i !== 1} />
              </View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>İmza</Text></View>
            </View>
          ))}

          {/* IV. TEBLİĞ EDEN GÖREVLİ TABLOSU (DUPLICATED STRUCTURE) */}
          <View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>IV. İDARİ YAPTIRIM KARARINI TEBLİĞ EDEN BELEDİYE ZABITA GÖREVLİLERİ</Text></View>
          {[1, 2].map((i) => (
            <View key={`teblig-${i}`} style={[styles.row, { zIndex: 100 - i }]}>
              <View style={[styles.cell, {flex:1.5}]}>
                <Text style={styles.microLabel}>Adı Soyadı</Text>
                
                  <ChoiceDropdown
                    value={formData[`teblig_zabita${i}_ad`]}
                    placeholder="Seçiniz..."
                    options={kullanicilar.map(k => k.first_name + ' ' + k.last_name)}
                    onChange={(val) => {
                      if (val) {
                        const secilen = kullanicilar.find(u => u.first_name + ' ' + u.last_name === val);
                        if (secilen) {
                          setFormData(prev => ({
                            ...prev,
                            [`teblig_zabita${i}_ad`]: val,
                            [`teblig_zabita${i}_rutbe`]: secilen.rank || '',
                            [`teblig_zabita${i}_sicil`]: secilen.sicil || ''
                          }));
                        }
                      } else {
                        setFormData(prev => ({ ...prev, [`teblig_zabita${i}_ad`]: '', [`teblig_zabita${i}_rutbe`]: '', [`teblig_zabita${i}_sicil`]: '' }));
                      }
                    }}
                  />
              </View>
              <View style={[styles.cell, {flex:1.2}]}>
                <ChoiceDropdown
                  label="Rütbesi"
                  value={formData[`teblig_zabita${i}_rutbe`]}
                  placeholder="Seç..."
                  options={['Zabıta Müdürü', 'Zabıta Amiri', 'Zabıta Komiseri', 'Zabıta Memuru', 'Memur']}
                  onChange={(val) => handleInputChange(`teblig_zabita${i}_rutbe`, val)}
                />
              </View>
              <View style={[styles.cell, {flex:1}]}>
                <Text style={styles.microLabel}>Sicil</Text>
                <TextInput style={styles.input} value={formData[`teblig_zabita${i}_sicil`]} onChangeText={(v) => handleInputChange(`teblig_zabita${i}_sicil`, v)} />
              </View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>İmza</Text></View>
            </View>
          ))}

          <TouchableOpacity 
            style={[styles.printButton, yukleniyor && { opacity: 0.7 }]} 
            onPress={handlePrint}
            disabled={yukleniyor}
          >
            {yukleniyor ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="content-save" size={24} color="white" />}
            <Text style={styles.printButtonText}>{yukleniyor ? 'İŞLENİYOR...' : (recordToEdit ? 'DEĞİŞİKLİKLERİ KAYDET' : 'KAYDET VE YAZDIR')}</Text>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  verticalScroll: { flex: 1 },
  screenScrollContent: { flexGrow: 1, paddingBottom: 250 },
  formContainer: { width: '100%', maxWidth: 850, padding: 10, borderWidth: 1.5, borderColor: '#000', margin: 10, alignSelf: 'center', backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1 },
  headerCenter: { flex: 3, alignItems: 'center' },
  unifiedHeaderStyle: { fontSize: 15, fontWeight: 'bold', color: '#000', textAlign: 'center' },
  seriNoBox: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: '#e1f5fe',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#b3e5fc',
    marginRight: 10,
    alignSelf: 'center',
  },
  seriNoStacked: { alignItems: 'center', minWidth: 100 },
  seriNoText: { fontSize: 15, fontWeight: '700', color: '#103d7d', textAlign: 'center', lineHeight: 16 },
  seriNoLabel: { fontSize: 12, fontWeight: 'bold', color: '#dc2626', marginBottom: 4 },
  subHeader: { backgroundColor: '#f2f2f2', borderBottomWidth: 1, borderTopWidth: 1, padding: 6, alignItems: 'center' },
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  cell: { padding: 5, borderRightWidth: 1, justifyContent: 'center' },
  kisiTurCell: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8 },
  label: { fontSize: 10, fontWeight: 'bold', marginBottom: 2 },
  input: { fontSize: 12, padding: 5, backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc' },
  microLabel: { fontSize: 9, textAlign: 'left', fontWeight: 'bold', color: '#555' },
  checkbox: { width: 20, height: 20, borderWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  boldText: { fontSize: 11, fontWeight: 'bold' },
  printButton: { backgroundColor: '#103d7d', flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 8, alignItems: 'center', alignSelf: 'center', marginTop: 20 },
  printButtonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 16 },
  dropdownGroup: { width: '100%', position: 'relative' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', paddingHorizontal: 4, height: 35 },
  dropdownButtonText: { fontSize: 10, color: '#000', flex: 1 },
  pickerStyle: { height: 40, width: '100%', fontSize: 12 },
  dropdownPlaceholder: { color: '#999' },
  dropdownList: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#fff', borderWidth: 1, borderColor: '#103d7d', zIndex: 10000, maxHeight: 250, elevation: 10 },
  dropdownScroll: { flexGrow: 1, maxHeight: 250 },
  dropdownItem: { padding: 8, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  dropdownItemText: { fontSize: 12, color: '#000' },
  dropdownItemSelectedText: { color: '#103d7d', fontWeight: 'bold' },
  dropdownButtonDisabled: { backgroundColor: '#f0f0f0' },
});
