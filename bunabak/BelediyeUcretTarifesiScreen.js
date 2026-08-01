import React, { useState, useEffect, memo, useRef, useCallback } from 'react';
import { 
  SafeAreaView, StyleSheet, Text, View, ScrollView, 
  Pressable, Platform, Image,
  TextInput, TouchableOpacity, Alert, ActivityIndicator 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getFontSize } from '../utils/responsive';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { supabase } from '../config/supabase';
import { captureRef } from 'react-native-view-shot';
import { Asset } from 'expo-asset'; // Asset yüklemek için
import * as FileSystem from 'expo-file-system/legacy'; // SDK 54+ için legacy moduna geçildi
import { iller, ilceler } from '../utils/iller-ilceler'; // SDK 54+ için legacy moduna geçildi
import { uploadFileToSupabase } from '../utils/storageHelper';
import { OfflineSyncService } from '../services/OfflineSyncService';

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

function buildRows(fields) {
  return fields
    .map(({ label, value, fullWidth = false }) => `
      <tr>
        <td class="label-cell${fullWidth ? ' full' : ''}">${escapeHtml(label)}</td>
        <td class="value-cell${fullWidth ? ' full' : ''}">${escapeHtml(valueOrDash(value))}</td>
      </tr>
    `)
    .join('');
}

// Fonksiyonu doğrudan buraya taşıyarak undefined hatasını engelliyoruz
function buildPrintHtml(kayit) {
  const detaylar = kayit?.detaylar || {};
  const kisiTuru = kayit?.kisiTuru || detaylar.kisiTuru || '';
  const seciliMadde = kayit?.seciliMadde || detaylar.seciliMadde || '';
  const currentYear = new Date().getFullYear();
  const currentDate = new Date().toLocaleDateString('tr-TR');
  const zabita = [1, 2].filter((index) => {
    return detaylar[`zabita${index}_ad`] || detaylar[`zabita${index}_rutbe`] || detaylar[`zabita${index}_sicil`] || detaylar[`zabita${index}_birim`];
  });

  const selectedMaddeler = [
    { label: 'S - 14 Mühür Bedeli', key: 'muhurBedeli' },
    { label: 'S - 15 Mühür Zayii Bedeli', key: 'muhurZayi' },
    { label: 'S - 16 İşyeri Açma ve Çalışma Ruhsatlarına tabi işletmelerin Kontrol denetim ve tespit bedeli', key: 'isyeriAcma' },
    { label: 'S - 19 Seyyar Satıcılara ve İşletmelere ait işgale konu ürünlerin kaldırılması ve nakliye bedeli', key: 'seyyarSatici' },
    { label: 'T - 3 Mesafe Ölçüm Bedeli', key: 'mesafeOlcum' },
  ];

  const printableRows = [
    { label: 'Kişi Türü', value: kisiTuru === 'gercek' ? 'Gerçek Kişi' : kisiTuru === 'tuzel' ? 'Tüzel Kişi' : '-' },
    { label: 'Adı, Soyadı / Ünvanı', value: kayit?.adiSoyadi || detaylar.adiSoyadi },
    { label: 'Ev Adresi', value: detaylar.evAdresi },
    { label: 'İş Adresi', value: detaylar.isAdresi },
    { label: 'Baba Adı', value: detaylar.babaAdi },
    { label: 'Doğum Yeri', value: detaylar.dogumYeri },
    { label: 'Doğum Tarihi', value: detaylar.dogumTarihi },
    { label: 'T.C. Kimlik No', value: kayit?.tcNo || detaylar.tcNo },
    { label: 'İl', value: detaylar.il },
    { label: 'İlçe', value: detaylar.ilce },
    { label: 'Mahalle', value: detaylar.mahalle },
    { label: 'Vergi Dairesi', value: detaylar.vergiDairesi },
    { label: 'Vergi No', value: detaylar.vergiNo },
    { label: 'Faaliyet Konusu', value: detaylar.faaliyet },
    { label: 'Telefon', value: detaylar.tel },
    { label: 'Tahakkuk Maddesi', value: seciliMadde },
    { label: 'Açıklama', value: detaylar.aciklama },
  ];

  const zabitaRows = zabita
    .map((index) => {
      const ad = detaylar[`zabita${index}_ad`] || '-';
      const rutbe = detaylar[`zabita${index}_rutbe`] || '-';
      const sicil = detaylar[`zabita${index}_sicil`] || '-';
      const birim = detaylar[`zabita${index}_birim`] || 'Zabıta Müdürlüğü';

      return `
        <tr style="height: 45px;">
          <td>${escapeHtml(ad)}</td>
          <td>${escapeHtml(rutbe)}</td>
          <td>${escapeHtml(sicil)}</td>
          <td>${escapeHtml(birim)}</td>
          <td></td>
        </tr>
      `;
    })
    .join('');

  const selectedMaddelerHtml = selectedMaddeler
    .map((item) => {
      const checked = seciliMadde === item.key ? 'selected' : '';
      return `
        <tr>
          <td class="item-label">${escapeHtml(item.label)}</td>
          <td class="checkbox-cell">
            <div class="checkbox ${checked}">${seciliMadde === item.key ? '✓' : ''}</div>
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <style>
        @page { size: A4 portrait; margin: 6mm; }
        * { box-sizing: border-box; }
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; color: #000; background: #fff; font-size: 10px; }
        .sheet { width: 100%; border: 2px solid #000; padding: 10px; display: flex; flex-direction: column; height: 98vh; justify-content: space-between; }
        .header-logo { max-width: 55px; max-height: 55px; margin: 0 auto; display: block; }
        .header-left { width: 20%; text-align: center; }
        .header-row { display: flex; align-items: center; padding-bottom: 6px; border-bottom: 2px solid #000; margin-bottom: 6px; }
        .header-left, .header-right { width: 20%; }
        .header-center { width: 60%; text-align: center; font-weight: bold; }
        .header-center div { font-size: 13px; line-height: 1.4; }
        .seri-box { border: 1.5px solid #b3e5fc; padding: 6px 12px; text-align: center; background: #e1f5fe; border-radius: 4px; }
        .seri-label { color: #dc2626; font-weight: bold; font-size: 9px; }
        .seri-text { color: #000; font-weight: bold; font-size: 11px; margin-top: 2px; }
        .section-title { background: #f2f2f2; text-align: center; font-weight: bold; padding: 6px; border-top: 1px solid #000; border-bottom: 1px solid #000; margin: 6px 0; font-size: 12px; }
        table.form { width: 100%; border-collapse: collapse; margin-bottom: 6px; table-layout: fixed; }
        table.form td, table.form th { border: 1px solid #000; padding: 3px 5px; vertical-align: middle; font-size: 10px; }
        .label-cell { width: 32%; font-weight: bold; background: #fafafa; }
        .value-cell { width: 68%; }
        .item-label { width: 90%; }
        .checkbox-cell { width: 10%; text-align: center; vertical-align: middle; }
        .checkbox { width: 16px; height: 16px; border: 1px solid #000; margin: 0 auto; display: flex; justify-content: center; align-items: center; font-size: 10px; font-weight: bold; }
        .checkbox.selected { background: #e9e9ff; }
        .note { padding: 6px 0; line-height: 1.5; font-size: 10px; }
        .signature { display: grid; grid-template-columns: 1.5fr 2.5fr; border: 1px solid #000; margin-top: 10px; flex-grow: 0; }
        .signature-box .head { background: #f2f2f2; border-bottom: 1px solid #000; text-align: center; font-weight: bold; padding: 6px; font-size: 10px; }
        .signature-box .body { min-height: 120px; padding: 6px; font-size: 10px; }
        .signer-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .signer-table th, .signer-table td { border: 1px solid #000; padding: 6px 5px; font-size: 10px; text-align: center; vertical-align: middle; }
        .signer-table th { background: #f2f2f2; }
        .legal { padding: 10px 0; line-height: 1.5; font-size: 9px; text-align: justify; }
        .print-meta { display: flex; justify-content: flex-end; margin-top: 6px; font-size: 9px; color: #555; }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header-row">
          <div class="header-left">
            <!-- Logo buraya eklenecek -->
            ${detaylar.logoBase64 ? `<img src="${detaylar.logoBase64}" class="header-logo" />` : ''}
          </div>
          <div class="header-center">
            <div>T.C.</div>
            <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
            <div>ZABITA MÜDÜRLÜĞÜ</div>
          </div>
          <div class="header-right" style="display: flex; justify-content: flex-end; align-items: center;">
            <div class="seri-box">
              <div class="seri-label">SIRA NO</div>
              <div class="seri-text">${escapeHtml(kayit?.seri_no || kayit?.seriNo || '-')}</div>
            </div>
          </div>
        </div>

        <div class="section-title">Belediye Ücret Tarifesi Bildirim Tebliği</div>

        <table class="form">
          <tr>
            <td colspan="3" style="width: 50%; background: #DAEEF3; padding: 6px 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: bold; font-size: 11px;">Gerçek Kişi</span>
                <div class="checkbox" style="background: #fff;">${kisiTuru === 'gercek' ? '✓' : ''}</div>
              </div>
            </td>
            <td colspan="3" style="width: 50%; background: #FDE9D9; padding: 6px 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: bold; font-size: 11px;">Tüzel Kişi</span>
                <div class="checkbox" style="background: #fff;">${kisiTuru === 'tuzel' ? '✓' : ''}</div>
              </div>
            </td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 20%;">Adı, Soyadı / Ünvanı</td>
            <td class="value-cell" colspan="5">${escapeHtml(valueOrDash(detaylar.adiSoyadi || kayit?.adiSoyadi))}</td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 20%; vertical-align: middle;">Adresi</td>
            <td class="value-cell" colspan="5" style="padding: 0;">
              <div style="border-bottom: 1px solid #000; padding: 6px; display: flex; align-items: center;"><strong style="width: 30px; text-align: center;">Ev:</strong> <span style="margin-left: 8px;">${escapeHtml(valueOrDash(detaylar.evAdresi))}</span></div>
              <div style="padding: 6px; display: flex; align-items: center;"><strong style="width: 30px; text-align: center;">İş:</strong> <span style="margin-left: 8px;">${escapeHtml(valueOrDash(detaylar.isAdresi))}</span></div>
            </td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 15%;">Baba Adı</td>
            <td class="value-cell" style="width: 18%;">${escapeHtml(valueOrDash(detaylar.babaAdi))}</td>
            <td class="label-cell" style="width: 15%;">Doğum Yeri</td>
            <td class="value-cell" style="width: 18%;">${escapeHtml(valueOrDash(detaylar.dogumYeri))}</td>
            <td class="label-cell" style="width: 15%;">Doğum Tarihi</td>
            <td class="value-cell" style="width: 19%;">${escapeHtml(valueOrDash(detaylar.dogumTarihi))}</td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 20%; background: #f2f2f2;">Nüfusa Kayıtlı Olduğu</td>
            <td class="value-cell" colspan="5" style="padding: 0;">
              <table style="width:100%; height:100%; border-collapse: collapse; border: none; table-layout: fixed;">
                <tr>
                  <td style="border:none; border-right: 1px solid #000; width: 33%; padding: 0; vertical-align: top;">
                    <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">İl</div>
                    <div style="padding: 2px 4px;">${escapeHtml(valueOrDash(detaylar.il))}</div>
                  </td>
                  <td style="border:none; border-right: 1px solid #000; width: 33%; padding: 0; vertical-align: top;">
                    <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">İlçe</div>
                    <div style="padding: 2px 4px;">${escapeHtml(valueOrDash(detaylar.ilce))}</div>
                  </td>
                  <td style="border:none; width: 34%; padding: 0; vertical-align: top;">
                    <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">Mahalle / Köy</div>
                    <div style="padding: 2px 4px;">${escapeHtml(valueOrDash(detaylar.mahalle))}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 20%;">T.C. Kimlik No</td>
            <td class="value-cell" colspan="2" style="width: 30%;">${escapeHtml(valueOrDash(detaylar.tcNo || kayit?.tcNo))}</td>
            <td class="label-cell" style="width: 20%;">Vergi Dairesi / No</td>
            <td class="value-cell" colspan="2" style="width: 30%;">${escapeHtml(valueOrDash(detaylar.vergiDairesi))} / ${escapeHtml(valueOrDash(detaylar.vergiNo))}</td>
          </tr>
          <tr>
            <td class="label-cell" style="width: 20%;">Faaliyet Konusu</td>
            <td class="value-cell" colspan="2" style="width: 30%;">${escapeHtml(valueOrDash(detaylar.faaliyet))}</td>
            <td class="label-cell" style="width: 20%;">Telefon</td>
            <td class="value-cell" colspan="2" style="width: 30%;">${escapeHtml(valueOrDash(detaylar.tel))}</td>
          </tr>
        </table>

        <div class="section-title">Tahakkuk Edilecek Maddeler</div>
        <table class="form maddeler-table">
          ${selectedMaddelerHtml}
        </table>

        <div class="note">
          Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye <strong>${escapeHtml(valueOrDash(detaylar.tebligTarihi || currentDate))}</strong> tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.
        </div>

        <div class="signature">
          <div class="signature-box" style="border-right: 1px solid #000;">
            <div class="head">Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</div>
            <div class="body" style="display: flex;">
              <div style="width: 60%; text-align: left; line-height: 1.8;">
                ${detaylar.imzaAd ? `<div>${escapeHtml(detaylar.imzaAd)}</div>` : ''}
                ${detaylar.imzaUnvan ? `<div>${escapeHtml(detaylar.imzaUnvan)}</div>` : ''}
                ${detaylar.imzaTc ? `<div>${escapeHtml(detaylar.imzaTc)}</div>` : ''}
              </div>
              <div style="width: 40%; text-align: center; display: flex; flex-direction: column; justify-content: flex-end; padding-bottom: 5px;">
                <strong>(İmza)</strong>
              </div>
            </div>
          </div>
          <div class="signature-box">
            <div class="head">Açıklama</div>
            <div class="body">${escapeHtml(valueOrDash(detaylar.aciklama)).replace(/\n/g, '<br/>')}</div>
          </div>
        </div>

        <div class="section-title">İşlemi Yapan Belediye Zabıta Görevlileri</div>
        <table class="signer-table">
          <thead>
            <tr>
              <th style="width: 30%;">Adı Soyadı</th>
              <th style="width: 15%;">Rütbesi</th>
              <th style="width: 12%;">Sicil</th>
              <th style="width: 15%;">Birimi</th>
              <th style="width: 28%;">İmza</th>
            </tr>
          </thead>
          <tbody>
            ${zabitaRows || '<tr><td colspan="5">-</td></tr>'}
          </tbody>
        </table>

        <div class="section-title">Tebligat Metni</div>
        <div class="legal">
          <div>2464 sayılı Belediye Gelirleri Kanununun ilgili maddelerine istinaden hazırlanan ve Belediye Meclisinin almış olduğu kararı ile yürürlüğe giren ${currentYear} yılı Ücret Tarifesi uyarınca; yukarıda/ekte işaretli ücret tarifesinde yer alan kalemler hakkında Mudanya Belediyesi Gelirler Müdürlüğü tarafından tarafınıza tarh ve tahakkuk işlemleri yapılacaktır.</div>
          <div>Tahakkuk ettirilen tutarların, tebliğ tarihinden itibaren yasal süre içerisinde Belediyemiz veznelerine ödenmesi gerekmektedir.</div>
          <div>Süresi içerisinde ödenmeyen alacaklar hakkında 6183 sayılı Amme Alacaklarının Tahsil Usulü Hakkında Kanun hükümleri uygulanacaktır.</div>
        </div>


      </div>
    </body>
    </html>
  `;
}



const BelediyeUcretTarifesiScreen = ({ navigation, route, user }) => {
  const { recordToEdit } = route?.params || {};
  const [seriNo, setSeriNo] = useState('');
  const [form, setForm] = useState({
    adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', dogumYeri: '', dogumTarihi: '',
    il: '', ilce: '', mahalle: '', tcNo: '', vergiNo: '', vergiDairesi: '', faaliyet: '', tel: '', aciklama: '',
    muhurBedeli: '', muhurZayi: '', isyeriAcma: '', seyyarSatici: '', mesafeOlcum: '',
    zabita1_ad: '', zabita1_rutbe: '', zabita1_sicil: '', zabita1_birim: '',
    zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: '',
  });

  const [kisiTuru, setKisiTuru] = useState(null);
  const [seciliMadde, setSeciliMadde] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [logoBase64, setLogoBase64] = useState(null); // Logo Base64 state'i
  const [yukleniyor, setYukleniyor] = useState(false);
  const [kullanicilar, setKullanicilar] = useState([]);
  const formRef = useRef();

  // En son kaydedilen seri no'yu getir
  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Belediye Ücret Tarifesi');

      if (error) throw error;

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
      Alert.alert("Hata", "Seri no yüklenirken bir hata oluştu: " + error.message);
    }
  }, []);

  // Logo'yu Base64'e dönüştür
  useEffect(() => {
    const loadLogo = async () => {
      try {
        const asset = Asset.fromModule(require('../../mudanyabelediyelogo.png'));
        await asset.downloadAsync();
        const uri = asset.localUri || asset.uri;
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setLogoBase64(`data:image/png;base64,${base64}`);
      } catch (error) {
        console.error("Logo yüklenirken hata oluştu:", error);
      }
    };
    loadLogo();
  }, []);

  // Kullanıcıları veritabanından çek
  useEffect(() => {
    const kullanicilariGetir = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('first_name, last_name, rank, sicil')
          .order('first_name', { ascending: true });
        if (!error && data) {
          setKullanicilar(data);
        }
      } catch (err) {
        console.error('Kullanıcılar yüklenirken hata:', err);
      }
    };
    kullanicilariGetir();
  }, []);

  // Ekran her odaklandığında (açıldığında veya geri dönüldüğünde) seri no ve formu tazele
  useFocusEffect(
    useCallback(() => {
      setIsSubmitted(false);
      if (recordToEdit) {
        setSeriNo(recordToEdit.seri_no || 'Oto.');
        const d = recordToEdit.detaylar || {};
        setForm({
          adiSoyadi: d.adiSoyadi || '', evAdresi: d.evAdresi || '', isAdresi: d.isAdresi || '', 
          babaAdi: d.babaAdi || '', dogumYeri: d.dogumYeri || '', dogumTarihi: d.dogumTarihi || '',
          il: d.il || '', ilce: d.ilce || '', mahalle: d.mahalle || '', 
          tcNo: d.tcNo || '', vergiNo: d.vergiNo || '', vergiDairesi: d.vergiDairesi || '', 
          faaliyet: d.faaliyet || '', tel: d.tel || '', aciklama: d.aciklama || '',
          muhurBedeli: d.muhurBedeli || '', muhurZayi: d.muhurZayi || '', isyeriAcma: d.isyeriAcma || '', 
          seyyarSatici: d.seyyarSatici || '', mesafeOlcum: d.mesafeOlcum || '',
          imzaAd: d.imzaAd || '', imzaUnvan: d.imzaUnvan || '', imzaTc: d.imzaTc || '',
          zabita1_ad: d.zabita1_ad || '', zabita1_rutbe: d.zabita1_rutbe || '', zabita1_sicil: d.zabita1_sicil || '', zabita1_birim: d.zabita1_birim || 'Zabıta Müdürlüğü',
          zabita2_ad: d.zabita2_ad || '', zabita2_rutbe: d.zabita2_rutbe || '', zabita2_sicil: d.zabita2_sicil || '', zabita2_birim: d.zabita2_birim || 'Zabıta Müdürlüğü',
        });
        setKisiTuru(d.kisiTuru || recordToEdit.kisiTuru || null);
        setSeciliMadde(d.seciliMadde || recordToEdit.seciliMadde || null);
      } else {
        setSeriNo('Oto.');
        setForm({
          adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', dogumYeri: '', dogumTarihi: '',
          il: '', ilce: '', mahalle: '', tcNo: '', vergiNo: '', vergiDairesi: '', faaliyet: '', tel: '', aciklama: '',
          muhurBedeli: '', muhurZayi: '', isyeriAcma: '', seyyarSatici: '', mesafeOlcum: '',
          imzaAd: '', imzaUnvan: '', imzaTc: '',
          zabita1_ad: user?.firstName + ' ' + user?.lastName || '',
          zabita1_rutbe: user?.rank || '', zabita1_sicil: user?.sicil || '', zabita1_birim: 'Zabıta Müdürlüğü',
          zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: 'Zabıta Müdürlüğü',
        });
        setKisiTuru(null);
        setSeciliMadde(null);
      }
    }, [sonSeriNoGetir, user, recordToEdit])
  );

  // Türkiye'deki 81 il
   

  const handleInput = (key, value) => {
    setForm(prev => {
      let next = { ...prev, [key]: value };
      
      // İl seçimi değiştiğinde ilçe alanını temizle
      if (key === 'il') {
        next.ilce = '';
      }
      
      // Doğum tarihi alanı için otomatik formatlama
      if (key === 'dogumTarihi' && value.length === 2) {
        next.dogumTarihi = value + '.';
      } else if (key === 'dogumTarihi' && value.length === 5) {
        next.dogumTarihi = value + '.';
      }
      
      // Telefon numarası alanı için otomatik formatlama
      if (key === 'tel') {
        const cleanedValue = value.replace(/\D/g, '');
        const limitedValue = cleanedValue.slice(0, 11);
        let formattedValue = limitedValue;
        if (limitedValue.length > 0) {
          if (limitedValue.length >= 4) {
            formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4);
          }
          if (limitedValue.length >= 7) {
            formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7);
          }
          if (limitedValue.length >= 9) {
            formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7, 9) + ' ' + limitedValue.slice(9);
          }
        }
        next.tel = formattedValue;
      }

      // Sadece ana alanlara veri GİRİLDİĞİNDE çalışacak otomatik dolum
      if (key === 'adiSoyadi') {
        next.imzaAd = kisiTuru === 'gercek' ? value : '';
        next.imzaUnvan = kisiTuru === 'tuzel' ? value : '';
      }
      if (key === 'tcNo' || key === 'vergiNo') {
        const t = key === 'tcNo' ? value : next.tcNo;
        const v = key === 'vergiNo' ? value : next.vergiNo;
        next.imzaTc = t + (v ? ' / ' + v : '');
      }

      return next;
    });
  };

  const handleMaddeSecim = (maddeKey) => {
    setSeciliMadde(maddeKey);
    // Diğer maddelerin değerlerini sıfırla
    const tumMaddeler = ['muhurBedeli', 'muhurZayi', 'isyeriAcma', 'seyyarSatici', 'mesafeOlcum'];
    tumMaddeler.forEach(madde => {
      if (madde !== maddeKey) {
        setForm(prev => ({ ...prev, [madde]: '' }));
      }
    });
  };

  const handleSaveAndPrint = async () => {
    // Validasyon kontrolleri
    const errors = [];
    
    // 1. Gerçek/Tüzel kişi seçimi kontrolü
    if (!kisiTuru) {
      errors.push("Lütfen Gerçek Kişi veya Tüzel Kişi seçiniz.");
    }
    
    // 2. Adı, Soyadı / Ünvanı kontrolü
    if (!form.adiSoyadi || form.adiSoyadi.trim() === '') {
      errors.push("Adı, Soyadı / Ünvanı alanı zorunludur.");
    }
    
    // 3. Adres kontrolü
    if ((!form.evAdresi || form.evAdresi.trim() === '') && (!form.isAdresi || form.isAdresi.trim() === '')) {
      errors.push("En az bir adres alanı (Ev veya İş) doldurulmalıdır.");
    }
    
    // 4. Doğum Tarihi kontrolü
    if (!form.dogumTarihi || form.dogumTarihi.trim() === '') {
      errors.push("Doğum Tarihi alanı zorunludur.");
    }
    
    // 5. T.C. Kimlik Numarası kontrolü
    if (!form.tcNo || form.tcNo.trim() === '') {
      errors.push("T.C. Kimlik Numarası alanı zorunludur.");
    }
    
    // 6. Vergi Dairesi/Numarası kontrolü
    if ((!form.vergiDairesi || form.vergiDairesi.trim() === '') || (!form.vergiNo || form.vergiNo.trim() === '')) {
      errors.push("Vergi Dairesi ve Vergi Numarası alanları zorunludur.");
    }
    
    // 7. Faaliyet Konusu kontrolü
    if (!form.faaliyet || form.faaliyet.trim() === '') {
      errors.push("Faaliyet Konusu alanı zorunludur.");
    }
    
    // 8. Telefon Numarası kontrolü
    if (!form.tel || form.tel.trim() === '') {
      errors.push("Telefon Numarası alanı zorunludur.");
    }
    
    // 9. Tahakkuk Maddeleri kontrolü
    if (!seciliMadde) {
      errors.push("Lütfen en az bir tahakkuk maddesi seçiniz.");
    }
    
    // 10. Zabıta Görevlileri kontrolü
    for (let i = 1; i <= 2; i++) {
      const ad = form[`zabita${i}_ad`];
      const sicil = form[`zabita${i}_sicil`];
      const rutbe = form[`zabita${i}_rutbe`];
      
      if ((ad && ad.trim() !== '') || (sicil && sicil.trim() !== '')) {
        if (!rutbe || rutbe.trim() === '') {
          errors.push(`${i}. Zabıta görevlisinin Rütbesi seçilmelidir.`);
        }
      }
    }
    
    // Hata varsa göster ve işlemi durdur
    if (errors.length > 0) {
      Alert.alert("Eksik Bilgi", errors.join("\n"));
      return;
    }
    
    // Tüm kontroller başarılı, kaydet ve yazdır
    setYukleniyor(true);
    
    try {
      let finalSeriNo = seriNo;

      if (recordToEdit) {
        finalSeriNo = recordToEdit.seri_no;
      } else {
        const currentYearForNo = new Date().getFullYear();
        const prefixForNo = `${currentYearForNo}/`;

        const generateSiraNo = async () => {
          try {
            const { data, error } = await supabase
              .from('tutanaklar')
              .select('seri_no')
              .eq('turu', 'Belediye Ücret Tarifesi')
              .ilike('seri_no', `${prefixForNo}%`)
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
            return `${prefixForNo}${nextSequence.toString().padStart(6, '0')}`;
          } catch (err) {
            const randomPart = Math.floor(100000 + Math.random() * 900000);
            return `${prefixForNo}OFF-${randomPart}`;
          }
        };

        finalSeriNo = await generateSiraNo();
        if (!finalSeriNo.includes('OFF-')) {
          let isUnique = false;
          let retries = 0;
          while (!isUnique && retries < 5) {
            const { data } = await supabase
              .from('tutanaklar')
              .select('id')
              .eq('turu', 'Belediye Ücret Tarifesi')
              .eq('seri_no', finalSeriNo)
              .limit(1);
              
            if (data && data.length > 0) {
              const numPart = finalSeriNo.split('/')[1];
              const nextSequence = parseInt(numPart, 10) + 1;
              finalSeriNo = `${prefixForNo}${nextSequence.toString().padStart(6, '0')}`;
              retries++;
              await new Promise(res => setTimeout(res, Math.random() * 400 + 200));
            } else {
              isUnique = true;
            }
          }
        }
      }

      let imageDownloadURL = '';
      let imageLocalUri = null;
      let imgFileName = '';

      // 0. Formun Ekran Resmini Çek (Thumbnail İçin)
      try {
        imageLocalUri = await captureRef(formRef, {
          format: "jpg",
          quality: 0.8,
        });
        
        const safeSeriNo = String(finalSeriNo).replace(/\//g, '_');
        imgFileName = `onizleme_${safeSeriNo}_${Date.now()}.jpg`;

      } catch (shotErr) {
        console.warn("Ekran resmi yakalanamadı, işleme devam ediliyor:", shotErr);
      }

      // 1. PDF Şablonu İçin Verileri Hazırla (Yazdir sayfasındaki ile aynı görsel düzen için)
      const currentYear = new Date().getFullYear();
      const currentDate = new Date().toLocaleDateString('tr-TR');
      
      const printableRows = [
        { label: 'Kişi Türü', value: kisiTuru === 'gercek' ? 'Gerçek Kişi' : kisiTuru === 'tuzel' ? 'Tüzel Kişi' : '-' },
        { label: 'Adı, Soyadı / Ünvanı', value: form.adiSoyadi },
        { label: 'Ev Adresi', value: form.evAdresi },
        { label: 'İş Adresi', value: form.isAdresi },
        { label: 'Baba Adı', value: form.babaAdi },
        { label: 'Doğum Yeri', value: form.dogumYeri },
        { label: 'Doğum Tarihi', value: form.dogumTarihi },
        { label: 'T.C. Kimlik No', value: form.tcNo },
        { label: 'İl', value: form.il },
        { label: 'İlçe', value: form.ilce },
        { label: 'Mahalle', value: form.mahalle },
        { label: 'Vergi Dairesi', value: form.vergiDairesi },
        { label: 'Vergi No', value: form.vergiNo },
        { label: 'Faaliyet Konusu', value: form.faaliyet },
        { label: 'Telefon', value: form.tel },
        { label: 'Tahakkuk Maddesi', value: seciliMadde },
        { label: 'Açıklama', value: form.aciklama },
      ];

      const selectedMaddeler = [
        { label: 'S - 14 Mühür Bedeli', key: 'muhurBedeli' },
        { label: 'S - 15 Mühür Zayii Bedeli', key: 'muhurZayi' },
        { label: 'S - 16 İşyeri Açma ve Çalışma Ruhsatlarına tabi işletmelerin Kontrol denetim ve tespit bedeli', key: 'isyeriAcma' },
        { label: 'S - 19 Seyyar Satıcılara ve İşletmelere ait işgale konu ürünlerin kaldırılması ve nakliye bedeli', key: 'seyyarSatici' },
        { label: 'T - 3 Mesafe Ölçüm Bedeli', key: 'mesafeOlcum' },
      ];

      const selectedMaddelerHtml = selectedMaddeler
        .map((item) => {
          const checked = seciliMadde === item.key ? 'selected' : '';
          return `
            <tr>
              <td class="item-label">${escapeHtml(item.label)}</td>
              <td class="checkbox-cell">
                <div class="checkbox ${checked}">${seciliMadde === item.key ? '✓' : ''}</div>
              </td>
            </tr>
          `;
        })
        .join('');

      const zabitaRows = [1, 2]
        .map((index) => {
          const ad = form[`zabita${index}_ad`] || '-';
          const rutbe = form[`zabita${index}_rutbe`] || '-';
          const sicil = form[`zabita${index}_sicil`] || '-';
          const birim = form[`zabita${index}_birim`] || 'Zabıta Müdürlüğü';
          
          if (ad === '-' && rutbe === '-' && sicil === '-') return '';

          return `
            <tr>
              <td>${escapeHtml(ad)}</td>
              <td>${escapeHtml(rutbe)} - ${escapeHtml(sicil)} - ${escapeHtml(birim)}</td>
            </tr>
          `;
        })
        .join('');

      // buildPrintHtml fonksiyonu için gerekli kayit objesini hazırla
      const kayitForPdf = {
        seriNo: finalSeriNo,
        kisiTuru: kisiTuru,
        seciliMadde: seciliMadde,
        adiSoyadi: form.adiSoyadi,
        tarih: new Date().toLocaleDateString('tr-TR'),
        detaylar: {
          ...form,
          kisiTuru: kisiTuru,
          logoBase64: logoBase64, // Base64 logo verisini ekle
          seciliMadde: seciliMadde,
        }
      };

      const htmlContent = buildPrintHtml(kayitForPdf);

      console.log("PDF oluşturuluyor...");
      const { uri } = await Print.printToFileAsync({ html: htmlContent, base64: false });

      // 2. Offline kayıt formatı
      const safeSeriNoForPdf = String(finalSeriNo).replace(/\//g, '_');
      const pdfFileName = `tutanak_ucret_${safeSeriNoForPdf}_${Date.now()}.pdf`;

      const offlineKayit = {
        seri_no: finalSeriNo,
        turu: 'Belediye Ücret Tarifesi',
        tarih: new Date().toLocaleDateString('tr-TR'),
        adi_soyadi: form.adiSoyadi,
        detaylar: { ...form, kisiTuru, seciliMadde },
        yazan_kullanici: user?.username || 'Personel'
      };

      const filesToUpload = [
        {
          localUri: uri,
          dosyaAdi: pdfFileName,
          mimeType: 'application/pdf',
          dbField: 'pdf_uri',
          isArray: false
        }
      ];

      if (imageLocalUri) {
        filesToUpload.push({
          localUri: imageLocalUri,
          dosyaAdi: imgFileName,
          mimeType: 'image/jpeg',
          dbField: 'onizleme_resmi',
          isArray: false
        });
      }

      let tamKayit = null;

      try {
        let pdfDownloadURL = null;
        let isUploadError = false;

        for (let file of filesToUpload) {
          try {
             const url = await uploadFileToSupabase('tutanaklar', file.dosyaAdi, file.localUri, file.mimeType);
             if (url) {
               if (file.dbField === 'pdf_uri') pdfDownloadURL = url;
               else if (file.dbField === 'onizleme_resmi') imageDownloadURL = url;
             }
          } catch(err) {
             isUploadError = true;
             break;
          }
        }
        
        if (isUploadError) throw new Error("Dosya Yükleme Hatası - Çevrimdışı moda geçiliyor");

        const yeniKayit = { ...offlineKayit, pdf_uri: pdfDownloadURL, onizleme_resmi: imageDownloadURL };

        if (recordToEdit) {
          const { data: updateData, error: updateError } = await supabase
            .from('tutanaklar')
            .update(yeniKayit)
            .eq('id', recordToEdit.id)
            .select();
          if (updateError) throw updateError;
          tamKayit = updateData[0];
          Alert.alert("Başarılı", `Tutanak bulut veritabanında güncellendi. Seri No: ${finalSeriNo}`);
        } else {
          const { data: insertData, error: insertError } = await supabase
            .from('tutanaklar')
            .insert([yeniKayit])
            .select();
          if (insertError) throw insertError;
          tamKayit = insertData[0];
          Alert.alert("Başarılı", `Tutanak bulut veritabanına kaydedildi. Seri No: ${finalSeriNo}`);
        }
      } catch (e) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", e);

        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz. Lütfen internet bağlantınızı kontrol edin.');
           setYukleniyor(false);
           return;
        }

        const syncTask = {
           turu: 'Belediye Ücret Tarifesi',
           yeniKayit: offlineKayit,
           filesToUpload: filesToUpload
        };
        
        await OfflineSyncService.saveToQueue(syncTask);
        Alert.alert("Çevrimdışı Kaydedildi", "İnternet bağlantısı kurulamadı. Kaydınız cihaza kaydedildi, internet geldiğinde otomatik yüklenecektir.");
        
        tamKayit = { ...offlineKayit, pdf_uri: uri, onizleme_resmi: imageLocalUri };
      }
      
      setSeriNo(finalSeriNo);
      
      // 4. Yazdırma önizlemesine yönlendir
      navigation.navigate('BelediyeUcretTarifesiYazdir', {
        kayit: tamKayit,
      });
      
    } catch (error) {
      console.error("[Storage Debug] HATA MEYDANA GELDİ!");
      console.error("[Storage Debug] Kod:", error.code);
      console.error("[Storage Debug] Mesaj:", error.message);
      
      if (error.serverResponse) {
        console.error("[Storage Debug] Sunucu Payload:", error.serverResponse);
      }
      Alert.alert("Hata", "Kaydedilirken bir sorun oluştu: [" + (error.code || 'Bilinmiyor') + "] " + (error.message || 'Detaylı bilgi için konsolu kontrol edin.'));
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.verticalScroll} contentContainerStyle={styles.screenScrollContent}>
          <View ref={formRef} style={styles.formContainer} collapsable={false}>
            
            {/* BAŞLIK (TÜM SATIRLAR EŞİTLENDİ) */}
            <View style={styles.headerRow}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Image 
                  source={require('../../mudanyabelediyelogo.png')} 
                  style={{ width: 55, height: 55 }} 
                  resizeMode="contain" 
                />
                <Text style={{fontSize: 7, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', marginTop: 2}}>MUDANYA{'\n'}BELEDİYESİ</Text>
              </View>
              <View style={styles.headerCenter}>
                <Text style={styles.unifiedHeaderStyle}>T.C.</Text>
                <Text style={styles.unifiedHeaderStyle}>MUDANYA BELEDİYE BAŞKANLIĞI</Text>
                <Text style={styles.unifiedHeaderStyle}>ZABITA MÜDÜRLÜĞÜ</Text>
              </View>
              <View style={styles.seriNoBox}>
                <Text style={styles.seriNoLabel}>SERİ NO:</Text>
                <View style={styles.seriNoStacked}>
                  <Text style={styles.seriNoText}>{seriNo.split('/')[0]}/</Text>
                  <Text style={styles.seriNoText}>{seriNo.split('/')[1]}</Text>
                </View>
              </View>
            </View>

            {/* KİŞİ TÜRÜ SEÇİMİ */}
            <View style={styles.row}>
              <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#DAEEF3' }]} onPress={() => { setKisiTuru('gercek'); setForm(prev => ({ ...prev, imzaAd: prev.adiSoyadi, imzaUnvan: '' })); }}>
                <Text style={styles.boldText}>Gerçek Kişi</Text>
                <View style={styles.checkbox}>{kisiTuru === 'gercek' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
              </TouchableOpacity>
              <View style={{ flex: 2, borderRightWidth: 1 }} />
              <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#FDE9D9' }]} onPress={() => { setKisiTuru('tuzel'); setForm(prev => ({ ...prev, imzaAd: '', imzaUnvan: prev.adiSoyadi })); }}>
                <Text style={styles.boldText}>Tüzel Kişi</Text>
                <View style={styles.checkbox}>{kisiTuru === 'tuzel' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
              </TouchableOpacity>
            </View>

            <View style={styles.subHeader}><Text style={styles.boldText}>Belediye Ücret Tarifesi Bildirim Tebliği</Text></View>

            {/* KİMLİK VE ADRES BİLGİLERİ */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Adı, Soyadı / Ünvanı</Text><TextInput style={styles.input} value={form.adiSoyadi} onChangeText={(v) => handleInput('adiSoyadi', v)} /></View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1, height: 75 }]}>
                <Text style={styles.label}>Adresi</Text>
                <View style={styles.addressRow}><Text style={styles.miniLabel}>Ev</Text><TextInput style={[styles.input, { flex: 1 }]} value={form.evAdresi} onChangeText={(v) => handleInput('evAdresi', v)} /></View>
                <View style={styles.addressRow}><Text style={styles.miniLabel}>İş</Text><TextInput style={[styles.input, { flex: 1 }]} value={form.isAdresi} onChangeText={(v) => handleInput('isAdresi', v)} /></View>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Baba Adı</Text><TextInput style={styles.input} value={form.babaAdi} onChangeText={(v) => handleInput('babaAdi', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Yeri</Text><TextInput style={styles.input} value={form.dogumYeri} onChangeText={(v) => handleInput('dogumYeri', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Tarihi</Text><TextInput style={styles.input} value={form.dogumTarihi} onChangeText={(v) => handleInput('dogumTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
            </View>

            {/* NÜFUS KAYIT ALANI */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1.2, backgroundColor: '#f9f9f9' }]}><Text style={styles.boldText}>Nüfusa Kayıtlı Olduğu</Text></View>
              <View style={[styles.cell, { flex: 1 }]}> 
                  <ChoiceDropdown
                    label="İl"
                    value={form.il}
                    placeholder="İl Seçiniz..."
                    options={iller}
                    onChange={(itemValue) => handleInput('il', itemValue)}
                  />
              </View>
              <View style={[styles.cell, { flex: 1 }]}> 
                  <ChoiceDropdown
                    label="İlçe"
                    value={form.ilce}
                    placeholder="Önce İl Seçiniz..."
                    options={form.il ? (ilceler[form.il] || []) : []}
                    onChange={(itemValue) => handleInput('ilce', itemValue)}
                    disabled={!form.il}
                  />
              </View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.microLabel}>Mahalle</Text><TextInput style={styles.input} value={form.mahalle} onChangeText={(v) => handleInput('mahalle', v)} /></View>
            </View>

            {/* EKLENEN YENİ ALAN (GÖRSELDEKİ ORTA KISIM) */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>T.C. Kimlik Numarası</Text><TextInput style={styles.input} value={form.tcNo} onChangeText={(v) => handleInput('tcNo', v)} keyboardType="numeric" maxLength={11} /></View>
              <View style={[styles.cell, { flex: 1 }]}>
                <Text style={styles.label}>Vergi Dairesi / Numarası</Text>
                <View style={{ flexDirection: 'row' }}>
                  <TextInput 
                    style={[styles.input, { flex: 1, marginRight: 5 }]} 
                    value={form.vergiDairesi} 
                    onChangeText={(v) => handleInput('vergiDairesi', v)} 
                    placeholder="Vergi Dairesi"
                  />
                  <TextInput 
                    style={[styles.input, { flex: 1 }]} 
                    value={form.vergiNo} 
                    onChangeText={(v) => handleInput('vergiNo', v.replace(/[^0-9]/g, ''))} 
                    placeholder="Vergi No"
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Faaliyet Konusu</Text><TextInput style={styles.input} value={form.faaliyet} onChangeText={(v) => handleInput('faaliyet', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Telefon Numarası</Text><TextInput style={styles.input} value={form.tel} onChangeText={(v) => handleInput('tel', v)} keyboardType="phone-pad" placeholder="0 (5XX) XXX XX XX" maxLength={17} /></View>
            </View>

            {/* TAHAKKUK MADDELERİ */}
            <View style={styles.subHeader}><Text style={styles.boldText}>Tahakkuk Edilecek Maddeler</Text></View>
            {[
              { label: 'S - 14 Mühür Bedeli', key: 'muhurBedeli' },
              { label: 'S - 15 Mühür Zayii Bedeli', key: 'muhurZayi' },
              { label: 'S - 16 İşyeri Açma ve Çalışma Ruhsatlarına tabi işletmelerin Kontrol denetim ve tespit bedeli', key: 'isyeriAcma' },
              { label: 'S - 19 Seyyar Satıcılara ve İşletmelere ait işgale konu ürünlerin kaldırılması ve nakliye bedeli', key: 'seyyarSatici' },
              { label: 'T - 3 Mesafe Ölçüm Bedeli', key: 'mesafeOlcum' },
            ].map((item, idx) => (
              <View key={idx} style={styles.row}>
                <View style={[styles.cell, { flex: 1 }]}><Text style={styles.tableText}>{item.label}</Text></View>
                <View style={[styles.cell, { width: 100, alignItems: 'center', justifyContent: 'center' }]}>
                  <TouchableOpacity 
                    style={styles.checkbox} 
                    onPress={() => handleMaddeSecim(item.key)}
                  >
                    {seciliMadde === item.key && <MaterialCommunityIcons name="check" size={16} color="#6f42c1" />}
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* TEBLİĞ ŞERHİ */}
            <View style={[styles.longTextRow, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }]}>
              <Text style={styles.tebligatText}>Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye </Text>
              <TextInput 
                style={{ borderBottomWidth: 1, borderColor: '#000', padding: 0, height: 18, fontSize: 10, textAlign: 'center', width: 70, color: '#000' }} 
                value={form.tebligTarihi || new Date().toLocaleDateString('tr-TR')} 
                onChangeText={(v) => handleInput('tebligTarihi', v)} 
                maxLength={10} 
                keyboardType="numeric" 
              />
              <Text style={styles.tebligatText}> tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.</Text>
            </View>

            {/* İMZA VE AÇIKLAMA */}
            <View style={[styles.row, { borderBottomWidth: 1 }]}>
              <View style={{ flex: 1.5, borderRightWidth: 1 }}>
                <View style={{ padding: 5, borderBottomWidth: 1, backgroundColor: '#f2f2f2', alignItems: 'center', justifyContent: 'center', minHeight: 30 }}><Text style={[styles.boldText, {textAlign: 'center', fontSize: 10}]}>Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</Text></View>
                <View style={{ height: 120, padding: 5, flexDirection: 'row' }}>
                  <View style={{ flex: 1.5, justifyContent: 'flex-start' }}>
                    <TextInput 
                      style={[styles.input, { padding: 0, paddingHorizontal: 2, height: 20, marginBottom: 5, fontSize: 11, borderWidth: 0, borderBottomWidth: 1, borderColor: '#ccc' }]} 
                      value={form.imzaAd} 
                      onChangeText={(v) => handleInput('imzaAd', v)}
                      placeholder="Adı Soyadı"
                    />
                    <TextInput 
                      style={[styles.input, { padding: 0, paddingHorizontal: 2, height: 20, marginBottom: 5, fontSize: 11, borderWidth: 0, borderBottomWidth: 1, borderColor: '#ccc' }]} 
                      value={form.imzaUnvan} 
                      onChangeText={(v) => handleInput('imzaUnvan', v)}
                      placeholder="Ünvanı"
                    />
                    <TextInput 
                      style={[styles.input, { padding: 0, paddingHorizontal: 2, height: 20, fontSize: 11, borderWidth: 0, borderBottomWidth: 1, borderColor: '#ccc' }]} 
                      value={form.imzaTc} 
                      onChangeText={(v) => handleInput('imzaTc', v)}
                      placeholder="T.C. / Vergi No"
                    />
                  </View>
                  <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#999' }}>(İmza)</Text>
                  </View>
                </View>
              </View>
              <View style={{ flex: 2.5 }}>
                <View style={{ padding: 5, borderBottomWidth: 1, backgroundColor: '#f2f2f2', alignItems: 'center', justifyContent: 'center', minHeight: 30 }}><Text style={[styles.boldText, {fontSize: 10}]}>Açıklama</Text></View>
                <View style={{ height: 120, padding: 5 }}><TextInput multiline style={{flex:1, textAlignVertical:'top', fontSize: 12}} value={form.aciklama} onChangeText={(v)=>handleInput('aciklama',v)} /></View>
              </View>
            </View>

            {/* ZABITA GÖREVLİLERİ TABLOSU */}
            <View style={styles.subHeader}><Text style={styles.boldText}>İşlemi Yapan Belediye Zabıta Görevlileri</Text></View>
            <View style={styles.row}>
              <View style={[styles.cell, {flex:1.5}]}><Text style={styles.microLabel}>Adı Soyadı</Text></View>
              <View style={[styles.cell, {flex:1.2}]}><Text style={styles.microLabel}>Rütbesi</Text></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>Sicil</Text></View>
              <View style={[styles.cell, {flex:1.2}]}><Text style={styles.microLabel}>Birimi</Text></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>İmza</Text></View>
            </View>
            {[1, 2].map((i) => (
              <View key={i} style={styles.row}>
                <View style={[styles.cell, {flex:1.5}]}>
                  {i === 1 ? (
                    <TextInput style={[styles.input, styles.disabledInput]} value={form[`zabita${i}_ad`]} editable={false} />
                  ) : (
                    <ChoiceDropdown
                      label=""
                      value={form[`zabita${i}_ad`]}
                      placeholder="Personel Seçiniz..."
                      options={kullanicilar.map(k => k.first_name + ' ' + k.last_name)}
                      onChange={(val) => {
                        const secilen = kullanicilar.find(k => k.first_name + ' ' + k.last_name === val);
                        if (secilen) {
                          setForm(prev => ({
                            ...prev,
                            [`zabita${i}_ad`]: val,
                            [`zabita${i}_rutbe`]: secilen.rank || '',
                            [`zabita${i}_sicil`]: secilen.sicil || '',
                          }));
                        }
                      }}
                    />
                  )}
                </View>
                <View style={[styles.cell, {flex:1.2}]}>
                  <TextInput style={[styles.input, styles.disabledInput]} value={form[`zabita${i}_rutbe`]} editable={false} />
                </View>
                <View style={[styles.cell, {flex:1}]}><TextInput style={[styles.input, styles.disabledInput]} value={form[`zabita${i}_sicil`]} editable={false} /></View>
                <View style={[styles.cell, {flex:1.2}]}><TextInput style={[styles.input, styles.disabledInput]} value={form[`zabita${i}_birim`] || 'Zabıta Müdürlüğü'} editable={false} /></View>
                <View style={[styles.cell, {flex:1}]}></View>
              </View>
            ))}

            {/* TEBLİGAT METNİ */}
            <View style={styles.subHeader}><Text style={styles.boldText}>Tebligat Metni</Text></View>
            <View style={styles.legalNoticeContainer}>
              <Text style={styles.legalNoticeText}>2464 sayılı Belediye Gelirleri Kanununun ilgili maddelerine istinaden hazırlanan ve Belediye Meclisinin almış olduğu kararı ile yürürlüğe giren ………..... yılı Ücret Tarifesi uyarınca; yukarıda/ekte işaretli ücret tarifesinde yer alan kalemler hakkında Mudanya Belediyesi Gelirler Müdürlüğü tarafından tarafınıza tarh ve tahakkuk işlemleri yapılacaktır.</Text>
              <Text style={styles.legalNoticeText}>Tahakkuk ettirilen tutarların, tebliğ tarihinden itibaren yasal süre içerisinde Belediyemiz veznelerine ödenmesi gerekmektedir.</Text>
              <Text style={styles.legalNoticeText}>Süresi içerisinde ödenmeyen alacaklar hakkında 6183 sayılı Amme Alacaklarının Tahsil Usulü Hakkında Kanun hükümleri uygulanacaktır.</Text>
            </View>

            {/* BUTON */}
            {!isSubmitted && (
              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={[styles.saveButton, yukleniyor && { opacity: 0.7 }]} 
                  onPress={handleSaveAndPrint}
                  disabled={yukleniyor}
                >
                  {yukleniyor ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <MaterialCommunityIcons name="content-save" size={24} color="white" />
                  )}
                  <Text style={styles.buttonText}>{yukleniyor ? 'İŞLENİYOR...' : 'KAYDET VE YAZDIR'}</Text>
                </TouchableOpacity>
              </View>
            )}

          </View>
      </ScrollView>
    </SafeAreaView>
  );
};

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
  kisiTurCell: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8 },
  label: { fontSize: 10, fontWeight: 'bold', marginBottom: 2 },
  input: { fontSize: 12, padding: 5, backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc' },
  disabledInput: { backgroundColor: '#f0f0f0', color: '#666' },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  miniLabel: { fontSize: 9, width: 25, fontWeight: 'bold' },
  microLabel: { fontSize: 9, textAlign: 'center', fontWeight: 'bold' },
  checkbox: { width: 20, height: 20, borderWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  boldText: { fontSize: 11, fontWeight: 'bold' },
  tableText: { fontSize: 11 },
  longTextRow: { padding: 10, borderBottomWidth: 1 },
  tebligatText: { fontSize: 11, lineHeight: 18 },
  legalNoticeContainer: { padding: 10 },
  legalNoticeText: { fontSize: 10, textAlign: 'justify' },
  buttonContainer: { padding: 20, alignItems: 'center' },
  saveButton: { backgroundColor: '#2e7d32', flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 16 },
  dropdownGroup: { width: '100%', position: 'relative' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', paddingHorizontal: 4, height: 35 },
  dropdownButtonText: { fontSize: 10, color: '#000', flex: 1 },
  dropdownPlaceholder: { color: '#999' },
  dropdownList: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#fff', borderWidth: 0.5, borderColor: '#ccc', zIndex: 1000, maxHeight: 150, elevation: 5 },
  dropdownScroll: { flexGrow: 1 },
  dropdownItem: { padding: 8, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  dropdownItemText: { fontSize: 12, color: '#000' },
  dropdownItemSelectedText: { color: '#103d7d', fontWeight: 'bold' },
  dropdownButtonDisabled: { backgroundColor: '#f0f0f0' },
});

export default BelediyeUcretTarifesiScreen;