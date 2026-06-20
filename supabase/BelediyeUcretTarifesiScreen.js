import React, { useState, useEffect, memo, useRef, useCallback } from 'react';
import { 
  SafeAreaView, StyleSheet, Text, View, ScrollView, 
  Pressable, Platform,
  TextInput, TouchableOpacity, Alert, ActivityIndicator 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { supabase } from '../config/supabase';
import { captureRef } from 'react-native-view-shot';
import { Asset } from 'expo-asset'; // Asset yüklemek için
import * as FileSystem from 'expo-file-system/legacy'; // SDK 54+ için legacy moduna geçildi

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
        <tr>
          <td>${escapeHtml(ad)}</td>
          <td>${escapeHtml(rutbe)} - ${escapeHtml(sicil)} - ${escapeHtml(birim)}</td>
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
        @page { size: A4 portrait; margin: 3mm; } /* Kenar boşlukları daha da azaltıldı */
        * { box-sizing: border-box; }
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; color: #000; background: #fff; font-size: 8px; } /* Font boyutu daha da azaltıldı */
        .sheet { width: 100%; border: 1.5px solid #000; padding: 8px; }
        .header-logo { max-width: 50px; max-height: 50px; margin: 0 auto; display: block; } /* Logo stili */
        .header-left { width: 20%; text-align: center; } /* Logo için hizalama */
        .header-row { display: flex; align-items: flex-start; padding-bottom: 8px; border-bottom: 1px solid #000; } /* Padding azaltıldı */
        .header-left, .header-right { width: 20%; }
        .header-center { width: 60%; text-align: center; font-weight: bold; }
        .header-center div { font-size: 12px; line-height: 1.1; } /* Font boyutu ve satır yüksekliği azaltıldı */
        .seri { text-align: right; font-weight: bold; padding-top: 6px; } /* Padding azaltıldı */
        .section-title { background: #f2f2f2; text-align: center; font-weight: bold; padding: 3px; border-top: 1px solid #000; border-bottom: 1px solid #000; margin: 6px 0; } /* Padding ve margin azaltıldı */
        table.form { width: 100%; border-collapse: collapse; margin-bottom: 4px; } /* Margin azaltıldı */
        table.form td, table.form th { border: 1px solid #000; padding: 2px 4px; vertical-align: top; } /* Padding azaltıldı */
        .label-cell { width: 32%; font-weight: bold; background: #fafafa; }
        .value-cell { width: 68%; }
        .item-label { width: 90%; }
        .checkbox-cell { width: 10%; text-align: center; }
        .checkbox { width: 14px; height: 14px; border: 1px solid #000; margin: 0 auto; line-height: 14px; font-size: 8px; } /* Boyut ve font daha da azaltıldı */
        .checkbox.selected { background: #e9e9ff; }
        .note { padding: 4px 0; line-height: 1.3; } /* Padding ve satır yüksekliği azaltıldı */
        .signature { display: grid; grid-template-columns: 1.2fr 2.8fr; border-top: 1px solid #000; border-bottom: 1px solid #000; margin-top: 8px; } /* Margin azaltıldı */
        .signature-left { border-right: 1px solid #000; min-height: 60px; display: flex; align-items: center; justify-content: center; text-align: center; padding: 4px; font-size: 9px; } /* Min-height, padding ve font azaltıldı */
        .signature-right .head { background: #f2f2f2; border-bottom: 1px solid #000; text-align: center; font-weight: bold; padding: 3px; } /* Padding azaltıldı */
        .signature-right .body { min-height: 40px; padding: 4px; } /* Min-height ve padding azaltıldı */
        .signer-table { width: 100%; border-collapse: collapse; margin-top: 8px; } /* Margin azaltıldı */
        .signer-table th, .signer-table td { border: 1px solid #000; padding: 3px 5px; } /* Padding azaltıldı */
        .signer-table th { background: #f2f2f2; }
        .legal { padding: 8px 0; line-height: 1.3; font-size: 8px; } /* Padding, satır yüksekliği ve font azaltıldı */
        .print-meta { display: flex; justify-content: space-between; margin-top: 4px; font-size: 8px; } /* Font azaltıldı */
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
          <div class="header-right seri">Seri No: ${escapeHtml(kayit?.seriNo || '-')}</div>
        </div>

        <div class="section-title">Belediye Ücret Tarifesi Bildirim Tebliği</div>

        <table class="form">
 
          <tr>
            <td class="label-cell">Kişi Türü</td>
            <td class="value-cell" colspan="5">${kisiTuru === 'gercek' ? 'Gerçek Kişi' : 'Tüzel Kişi'}</td>
            <td class="label-cell" style="width: 20%;">Kişi Türü</td>
            <td class="value-cell" colspan="5" style="padding: 0;">
              <div style="display: flex; height: 100%;">
                <div style="flex: 1; display: flex; align-items: center; justify-content: space-between; padding: 4px 10px; border-right: 1px solid #000; background: #DAEEF3;">
                  <span>Gerçek Kişi</span>
                  <div class="checkbox">${kisiTuru === 'gercek' ? '✓' : ''}</div>
                </div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: space-between; padding: 4px 10px; background: #FDE9D9;">
                  <span>Tüzel Kişi</span>
                  <div class="checkbox">${kisiTuru === 'tuzel' ? '✓' : ''}</div>
                </div>
              </div>
            </td>
          </tr>
          <tr>
            <td class="label-cell">Adı, Soyadı / Ünvanı</td>
            <td class="value-cell" colspan="5">${escapeHtml(valueOrDash(detaylar.adiSoyadi || kayit?.adiSoyadi))}</td>
            <td class="label-cell" style="width: 20%;">Adı, Soyadı / Ünvanı</td>
            <td class="value-cell" colspan="5">${escapeHtml(valueOrDash(kayit?.adiSoyadi || detaylar.adiSoyadi))}</td>
          </tr>
          <tr>
            <td class="label-cell">Adresi</td>
            <td class="value-cell" colspan="5">
              <div style="border-bottom: 0.5px solid #eee; padding-bottom: 2px;"><strong>Ev:</strong> ${escapeHtml(valueOrDash(detaylar.evAdresi))}</div>
              <div style="padding-top: 2px;"><strong>İş:</strong> ${escapeHtml(valueOrDash(detaylar.isAdresi))}</div>
            <td class="label-cell" style="width: 20%; vertical-align: middle;">Adresi</td>
            <td class="value-cell" colspan="5" style="padding: 0;">
              <div style="border-bottom: 1px solid #000; padding: 4px 6px;"><strong>Ev:</strong> ${escapeHtml(valueOrDash(detaylar.evAdresi))}</div>
              <div style="padding: 4px 6px;"><strong>İş:</strong> ${escapeHtml(valueOrDash(detaylar.isAdresi))}</div>
            </td>
          </tr>
          <tr>
            <td class="label-cell">Baba Adı</td>
            <td class="value-cell">${escapeHtml(valueOrDash(detaylar.babaAdi))}</td>
            <td class="label-cell">Doğum Yeri</td>
            <td class="value-cell">${escapeHtml(valueOrDash(detaylar.dogumYeri))}</td>
            <td class="label-cell">Doğum Tarihi</td>
            <td class="value-cell">${escapeHtml(valueOrDash(detaylar.dogumTarihi))}</td>
            <td class="label-cell" style="width: 15%;">Baba Adı</td>
            <td class="value-cell" style="width: 18%;">${escapeHtml(valueOrDash(detaylar.babaAdi))}</td>
            <td class="label-cell" style="width: 15%;">Doğum Yeri</td>
            <td class="value-cell" style="width: 18%;">${escapeHtml(valueOrDash(detaylar.dogumYeri))}</td>
            <td class="label-cell" style="width: 15%;">Doğum Tarihi</td>
            <td class="value-cell" style="width: 24%;">${escapeHtml(valueOrDash(detaylar.dogumTarihi))}</td>
          </tr>
          <tr>
            <td class="label-cell" style="background: #f2f2f2;">Nüfusa Kayıtlı Olduğu</td>
            <td class="label-cell" style="width: 20%; background: #f2f2f2;">Nüfusa Kayıtlı Olduğu</td>
            <td class="value-cell" colspan="5" style="padding: 0;">
              <table style="width:100%; border-collapse: collapse; border: none;">
              <table style="width:100%; border-collapse: collapse; border: none; table-layout: fixed;">
                <tr>
                  <td style="border:none; border-right: 1px solid #000; width: 33%; padding: 2px 4px;">
                    <div style="font-size: 6px; font-weight: bold; color: #667781;">İl</div>
                    ${escapeHtml(valueOrDash(detaylar.il))}
                  </td>
                  <td style="border:none; border-right: 1px solid #000; width: 33%; padding: 2px 4px;">
                    <div style="font-size: 6px; font-weight: bold; color: #667781;">İlçe</div>
                    ${escapeHtml(valueOrDash(detaylar.ilce))}
                  </td>
                  <td style="border:none; width: 34%; padding: 2px 4px;">
                    <div style="font-size: 6px; font-weight: bold; color: #667781;">Mahalle / Köy</div>
                    ${escapeHtml(valueOrDash(detaylar.mahalle))}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="label-cell">T.C. Kimlik No</td>
            <td class="value-cell" colspan="2">${escapeHtml(valueOrDash(detaylar.tcNo || kayit?.tcNo))}</td>
            <td class="label-cell">Vergi Dairesi / No</td>
            <td class="label-cell" style="width: 20%;">T.C. Kimlik No</td>
            <td class="value-cell" colspan="2">${escapeHtml(valueOrDash(kayit?.tcNo || detaylar.tcNo))}</td>
            <td class="label-cell" style="width: 15%;">Vergi Dairesi / No</td>
            <td class="value-cell" colspan="2">${escapeHtml(valueOrDash(detaylar.vergiDairesi))} / ${escapeHtml(valueOrDash(detaylar.vergiNo))}</td>
          </tr>
          <tr>
            <td class="label-cell">Faaliyet Konusu</td>
            <td class="label-cell" style="width: 20%;">Faaliyet Konusu</td>
            <td class="value-cell" colspan="2">${escapeHtml(valueOrDash(detaylar.faaliyet))}</td>
            <td class="label-cell">Telefon</td>
            <td class="label-cell" style="width: 15%;">Telefon</td>
            <td class="value-cell" colspan="2">${escapeHtml(valueOrDash(detaylar.tel))}</td>
          </tr>
        </table>

        <div class="section-title">Tahakkuk Edilecek Maddeler</div>
        <table class="form">
          ${selectedMaddelerHtml}
        </table>

        <div class="note">
          Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye ${currentDate} tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.
        </div>

        <div class="signature">
          <div class="signature-left">Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</div>
          <div class="signature-right">
            <div class="head">Açıklama</div>
            <div class="body">${escapeHtml(valueOrDash(detaylar.aciklama))}</div>
          </div>
        </div>

        <div class="section-title">İşlemi Yapan Belediye Zabıta Görevlileri</div>
        <table class="signer-table">
          <thead>
            <tr>
              <th>Adı Soyadı</th>
              <th>Rütbesi - Sicil - Birimi</th>
            </tr>
          </thead>
          <tbody>
            ${zabitaRows || '<tr><td colspan="2">-</td></tr>'}
          </tbody>
        </table>

        <div class="section-title">Tebligat Metni</div>
        <div class="legal">
          <div>2464 sayılı Belediye Gelirleri Kanununun ilgili maddelerine istinaden hazırlanan ve Belediye Meclisinin almış olduğu kararı ile yürürlüğe giren ${currentYear} yılı Ücret Tarifesi uyarınca; yukarıda/ekte işaretli ücret tarifesinde yer alan kalemler hakkında Mudanya Belediyesi Gelirler Müdürlüğü tarafından tarafınıza tarh ve tahakkuk işlemleri yapılacaktır.</div>
          <div>Tahakkuk ettirilen tutarların, tebliğ tarihinden itibaren yasal süre içerisinde Belediyemiz veznelerine ödenmesi gerekmektedir.</div>
          <div>Süresi içerisinde ödenmeyen alacaklar hakkında 6183 sayılı Amme Alacaklarının Tahsil Usulü Hakkında Kanun hükümleri uygulanacaktır.</div>
        </div>

        <div class="print-meta">
          <div><strong>Adı Soyadı:</strong> ${escapeHtml(valueOrDash(kayit?.adiSoyadi || detaylar.adiSoyadi))}</div>
          <div><strong>Tarih:</strong> ${escapeHtml(valueOrDash(kayit?.tarih || new Date().toLocaleDateString('tr-TR')))}</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

const ChoiceDropdown = memo(({ label, value, placeholder, options, onChange, disabled = false }) => {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.dropdownGroup}>
      <Text style={styles.microLabel}>{label}</Text>
      <Pressable
        style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled]}
        onPress={() => {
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
                <Text style={styles.dropdownItemText}>{option}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
});

const BelediyeUcretTarifesiScreen = ({ navigation, user }) => {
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
        const asset = Asset.fromModule(require('../../assets/mudanya-logo.png'));
        await asset.downloadAsync();
        const base64 = await FileSystem.readAsStringAsync(asset.localUri || asset.uri, { // asset.uri'yi fallback olarak kullan
          encoding: 'base64', // TypeError'ı önlemek için doğrudan string literal kullanıldı
        });
        setLogoBase64(`data:${asset.type};base64,${base64}`);
      } catch (error) {
        console.error("Logo yüklenirken hata oluştu:", error);
      }
    };
    loadLogo();
  }, []);

  // Ekran her odaklandığında (açıldığında veya geri dönüldüğünde) seri no ve formu tazele
  useFocusEffect(
    useCallback(() => {
      sonSeriNoGetir();
      setIsSubmitted(false);
      setForm({
        adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', dogumYeri: '', dogumTarihi: '',
        il: '', ilce: '', mahalle: '', tcNo: '', vergiNo: '', vergiDairesi: '', faaliyet: '', tel: '', aciklama: '',
        muhurBedeli: '', muhurZayi: '', isyeriAcma: '', seyyarSatici: '', mesafeOlcum: '',
        zabita1_ad: user?.firstName + ' ' + user?.lastName || '',
        zabita1_rutbe: user?.rank || '', zabita1_sicil: user?.sicil || '', zabita1_birim: 'Zabıta Müdürlüğü',
        zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: 'Zabıta Müdürlüğü',
      });
      setKisiTuru(null);
      setSeciliMadde(null);
    }, [sonSeriNoGetir, user])
  );

  // Türkiye'deki 81 il
  const iller = [
    'Bursa', 'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin',
    'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis',
    'Bolu', 'Burdur', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır',
    'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun',
    'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş',
    'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli',
    'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir',
    'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas',
    'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van',
    'Yalova', 'Yozgat', 'Zonguldak', 'Aksaray', 'Bayburt', 'Karaman', 'Kırıkkale', 'Batman',
    'Şırnak', 'Bartın', 'Ardahan', 'Iğdır', 'Erzincan', 'Kahramanmaraş', 'Karabük', 'Kilis', 'Osmaniye', 'Düzce'
  ];

  // Türkiye'deki ilçeler (ana ilçeler)
  const ilceler = {
    'Bursa': ['Osmangazi', 'Nilüfer', 'Yıldırım', 'İnegöl', 'Mustafakemalpaşa', 'Gemlik', 'Karacabey', 'Kestel', 'Gürsu', 'Nilüfer', 'Mudanya', 'Orhangazi', 'Yenişehir', 'İznik', 'Orhaneli'],
    'Adana': ['Seyhan', 'Çukurova', 'Yüreğir', 'Sarıçam', 'Karaisalı', 'Pozantı', 'Yumurtalık', 'Tarsus', 'Ceyhan', 'İmamoğlu', 'Karataş', 'Kozan', 'Feke', 'Saimbeyli'],
    'Adıyaman': ['Merkez', 'Besni', 'Çelikhan', 'Gerger', 'Gölbaşı', 'Kahta', 'Samsat', 'Sincik', 'Tut'],
    'Afyonkarahisar': ['Merkez', 'Bolvadin', 'Çay', 'Dazkırı', 'Dinar', 'Emirdağ', 'Evciler', 'Hocalar', 'İhsaniye', 'İscehisar', 'Kızılören', 'Sandıklı', 'Sinanpaşa', 'Sultandağı', 'Şuhut'],
    'Ağrı': ['Merkez', 'Diyadin', 'Doğubayazıt', 'Eleşkirt', 'Hamur', 'Patnos', 'Taşlıçay', 'Tutak'],
    'Amasya': ['Merkez', 'Göynücek', 'Gümüşhacıköy', 'Hamamözü', 'Merzifon', 'Suluova', 'Taşova'],
    'Ankara': ['Çankaya', 'Keçiören', 'Yenimahalle', 'Mamak', 'Sincan', 'Altındağ', 'Etimesgut', 'Pursaklar', 'Polatlı', 'Gölbaşı', 'Beypazarı', 'Haymana', 'Şereflikoçhisar', 'Kızılcahamam', 'Kazan', 'Akyurt', 'Çubuk', 'Elmadağ', 'Nallıhan', 'Bala'],
    'Antalya': ['Muratpaşa', 'Konyaaltı', 'Kepez', 'Aksu', 'Döşemealtı', 'Manavgat', 'Alanya', 'Serik', 'Kumluca', 'Finike', 'Kaş', 'Demre', 'Elmalı', 'Korkuteli', 'Gündoğmuş', 'İbradı', 'Kemer'],
    'Artvin': ['Merkez', 'Ardanuç', 'Arhavi', 'Borçka', 'Hopa', 'Murgul', 'Şavşat', 'Yusufeli'],
    'Aydın': ['Merkez', 'Bozdoğan', 'Buharkent', 'Çine', 'Didim', 'Efeler', 'Germencik', 'İncirliova', 'Karacasu', 'Karpuzlu', 'Koçarlı', 'Köşk', 'Kuşadası', 'Kuyucak', 'Nazilli', 'Söke', 'Sultanhisar', 'Yenipazar', 'Yeniköy'],
    'Balıkesir': ['Merkez', 'Altıeylül', 'Ayvalık', 'Balya', 'Bandırma', 'Bigadiç', 'Burhaniye', 'Dursunbey', 'Edremit', 'Erdek', 'Gömeç', 'Gönen', 'Havran', 'İvrindi', 'Karesi', 'Kepsut', 'Manyas', 'Marmara', 'Savaştepe', 'Susurluk'],
    'Bartın': ['Merkez', 'Amasra', 'Kurucaşile', 'Ulus'],
    'Batman': ['Merkez', 'Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Sason'],
    'Bayburt': ['Merkez', 'Aydıntepe', 'Demirözü'],
    'Bilecik': ['Merkez', 'Bozüyük', 'Gölpazarı', 'İnhisar', 'Osmaneli', 'Pazaryeri', 'Söğüt', 'Yenipazar'],
    'Bingöl': ['Merkez', 'Adaklı', 'Genç', 'Karlıova', 'Kiğı', 'Solhan', 'Yayladere', 'Yedisu'],
    'Bitlis': ['Merkez', 'Adilcevaz', 'Ahlat', 'Güroymak', 'Hizan', 'Mutki', 'Tatvan'],
    'Bolu': ['Merkez', 'Dörtdivan', 'Gerede', 'Göynük', 'Kıbrıscık', 'Mengen', 'Mudurnu', 'Seben', 'Yeniçağa'],
    'Burdur': ['Merkez', 'Ağlasun', 'Altınyayla', 'Bucak', 'Çavdır', 'Çeltikçi', 'Gölhisar', 'Karamanlı', 'Kemer', 'Tefenni', 'Yeşilova'],
    'Çanakkale': ['Merkez', 'Ayvacık', 'Bayramiç', 'Biga', 'Bozcaada', 'Çan', 'Eceabat', 'Ezine', 'Gelibolu', 'Gökçeada', 'Lapseki', 'Yenice'],
    'Çankırı': ['Merkez', 'Atkaracalar', 'Bayramören', 'Çerkeş', 'Eldivan', 'Ilgaz', 'Kızılırmak', 'Korgun', 'Kurşunlu', 'Orta', 'Şabanözü', 'Yapraklı'],
    'Çorum': ['Merkez', 'Alaca', 'Bayat', 'Boğazkale', 'Dodurga', 'İskilip', 'Kargı', 'Laçin', 'Mecitözü', 'Oğuzlar', 'Ortaköy', 'Osmancık', 'Sungurlu', 'Uğurludağ'],
    'Denizli': ['Merkez', 'Acıpayam', 'Babadağ', 'Baklan', 'Bekilli', 'Beyağaç', 'Bozkurt', 'Buldan', 'Çal', 'Çameli', 'Çardak', 'Çivril', 'Güney', 'Honaz', 'Kale', 'Sarayköy', 'Serinhisar', 'Tavas'],
    'Diyarbakır': ['Sur', 'Kayapınar', 'Yenişehir', 'Bağlar', 'Bismil', 'Çermik', 'Çınar', 'Eğil', 'Ergani', 'Hani', 'Hazro', 'Kulp', 'Lice', 'Silvan'],
    'Düzce': ['Merkez', 'Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca'],
    'Edirne': ['Merkez', 'Enez', 'Havsa', 'İpsala', 'Keşan', 'Lalapaşa', 'Meriç', 'Süloğlu', 'Uzunköprü'],
    'Elazığ': ['Merkez', 'Ağın', 'Alacakaya', 'Arıcak', 'Baskil', 'Karakoçan', 'Keban', 'Kovancılar', 'Maden', 'Palu', 'Sivrice'],
    'Erzincan': ['Merkez', 'Çayırlı', 'İliç', 'Kemah', 'Kemaliye', 'Otlukbeli', 'Refahiye', 'Tercan', 'Üzümlü'],
    'Erzurum': ['Yakutiye', 'Palandöken', 'Aziziye', 'Aşkale', 'Çat', 'Hınıs', 'Horasan', 'İspir', 'Karaçoban', 'Karayazı', 'Köprüköy', 'Narman', 'Oltu', 'Olur', 'Pazaryolu', 'Şenkaya', 'Tekman', 'Tortum', 'Uzundere'],
    'Eskişehir': ['Tepebaşı', 'Odunpazarı', 'Alpu', 'Beylikova', 'Çifteler', 'Günyüzü', 'Han', 'İnönü', 'Mahmudiye', 'Mihalgazi', 'Mihalıççık', 'Sarıcakaya', 'Seyitgazi', 'Sivrihisar'],
    'Gaziantep': ['Şahinbey', 'Şehitkamil', 'Araban', 'İslahiye', 'Kargamış', 'Nizip', 'Nurdağı', 'Oğuzeli', 'Şehitkamil', 'Yavuzeli'],
    'Giresun': ['Merkez', 'Alucra', 'Bulancak', 'Çanakçı', 'Çamoluk', 'Çamoluk', 'Dereli', 'Doğankent', 'Espiye', 'Eynesil', 'Görele', 'Güce', 'Keşap', 'Piraziz', 'Şebinkarahisar', 'Tirebolu', 'Yağlıdere'],
    'Gümüşhane': ['Merkez', 'Kelkit', 'Köse', 'Kürtün', 'Şiran', 'Torul'],
    'Hakkari': ['Merkez', 'Çukurca', 'Şemdinli', 'Yüksekova'],
    'Hatay': ['Antakya', 'Altınözü', 'Belen', 'Defne', 'Dörtyol', 'Erzin', 'Hassa', 'İskenderun', 'Kırıkhan', 'Kumlu', 'Reyhanlı', 'Samandağ', 'Yayladağı'],
    'Iğdır': ['Merkez', 'Aralık', 'Karakoyunlu', 'Tuzluca'],
    'Isparta': ['Merkez', 'Aksu', 'Atabey', 'Eğirdir', 'Gelendost', 'Gönen', 'Keçiborlu', 'Senirkent', 'Sütçüler', 'Şarkikaraağaç', 'Uluborlu', 'Yalvaç', 'Yenişarbademli'],
    'İstanbul': ['Adalar', 'Arnavutköy', 'Ataşehir', 'Avcılar', 'Bağcılar', 'Bahçelievler', 'Bakırköy', 'Başakşehir', 'Bayrampaşa', 'Beşiktaş', 'Beykoz', 'Beylikdüzü', 'Beyoğlu', 'Büyükçekmece', 'Çatalca', 'Çekmeköy', 'Esenler', 'Esenyurt', 'Eyüpsultan', 'Fatih', 'Gaziosmanpaşa', 'Güngören', 'Kadıköy', 'Kağıthane', 'Kartal', 'Küçükçekmece', 'Maltepe', 'Pendik', 'Sancaktepe', 'Sarıyer', 'Silivri', 'Sultanbeyli', 'Sultangazi', 'Şile', 'Şişli', 'Tuzla', 'Ümraniye', 'Üsküdar', 'Zeytinburnu'],
    'İzmir': ['Balçova', 'Bayraklı', 'Bornova', 'Buca', 'Çiğli', 'Gaziemir', 'Güzelbahçe', 'Karabağlar', 'Karşıyaka', 'Konak', 'Menderes', 'Narlıdere', 'Seferihisar', 'Selçuk', 'Tire', 'Torbalı', 'Urla', 'Aliağa', 'Bayındır', 'Bergama', 'Beydağ', 'Çeşme', 'Dikili', 'Foça', 'Karaburun', 'Kemalpaşa', 'Kınık', 'Kiraz', 'Menderes', 'Ödemiş', 'Seferihisar', 'Selçuk', 'Tire', 'Torbalı', 'Urla'],
    'Kahramanmaraş': ['Merkez', 'Afşin', 'Andırın', 'Çağlayancerit', 'Ekinözü', 'Elbistan', 'Göksun', 'Nurhak', 'Pazarcık', 'Türkoğlu'],
    'Karabük': ['Merkez', 'Eflani', 'Eskipazar', 'Ovacık', 'Safranbolu', 'Yenice'],
    'Karaman': ['Merkez', 'Ayrancı', 'Başyayla', 'Ermenek', 'Kazımkarabekir', 'Sarıveliler'],
    'Kars': ['Merkez', 'Akyaka', 'Arpaçay', 'Digor', 'Kağızman', 'Selim', 'Susuz'],
    'Kastamonu': ['Merkez', 'Ağlı', 'Araç', 'Azdavay', 'Bozkurt', 'Cide', 'Çatalzeytin', 'Daday', 'Devrekani', 'Doğanyurt', 'Hanönü', 'İhsangazi', 'İnebolu', 'Küre', 'Pınarbaşı', 'Şenpazar', 'Taşköprü', 'Tosya'],
    'Kayseri': ['Melikgazi', 'Kocasinan', 'Hacılar', 'İncesu', 'Özvatan', 'Pınarbaşı', 'Sarıoğlan', 'Sarız', 'Talas', 'Tomarza', 'Yahyalı', 'Yeşilhisar', 'Develi', 'Felahiye', 'Bünyan', 'Kocasinan'],
    'Kırıkkale': ['Merkez', 'Bahşılı', 'Balışeyh', 'Çelebi', 'Delice', 'Karakeçili', 'Keskin', 'Sulakyurt', 'Yahşihan'],
    'Kırklareli': ['Merkez', 'Babaeski', 'Demirköy', 'Kofçaz', 'Lüleburgaz', 'Pehlivanköy', 'Pınarhisar', 'Vize'],
    'Kırşehir': ['Merkez', 'Akçakent', 'Akpınar', 'Boztepe', 'Çiçekdağı', 'Kaman', 'Mucur', 'Seyitgazi'],
    'Kocaeli': ['İzmit', 'Gebze', 'Derince', 'Kandıra', 'Karamürsel', 'Kartepe', 'Körfez', 'Gölcük', 'Başiskele', 'Çayırova', 'Dilovası', 'Darıca'],
    'Konya': ['Selçuklu', 'Karatay', 'Meram', 'Akören', 'Akşehir', 'Altınekin', 'Beyşehir', 'Bozkır', 'Cihanbeyli', 'Çeltik', 'Çumra', 'Derbent', 'Derebucak', 'Derebucak', 'Hadim', 'Halkapınar', 'Hüyük', 'Ilgın', 'Kadınhanı', 'Karapınar', 'Kulu', 'Sarayönü', 'Seydişehir', 'Taşkent', 'Tuzlukçu', 'Yalıhüyük', 'Yunak'],
    'Kütahya': ['Merkez', 'Altıntaş', 'Aslanapa', 'Çavdarhisar', 'Domaniç', 'Dumlupınar', 'Emet', 'Gediz', 'Hisarcık', 'Pazarlar', 'Şaphane', 'Simav', 'Tavşanlı'],
    'Malatya': ['Merkez', 'Akçadağ', 'Arapgir', 'Arguvan', 'Battalgazi', 'Darende', 'Doğanşehir', 'Doğanyol', 'Hekimhan', 'Kale', 'Kuluncak', 'Pütürge', 'Yazıhan', 'Yeşilyurt'],
    'Manisa': ['Şehzadeler', 'Yunusemre', 'Ahmetli', 'Akhisar', 'Alaşehir', 'Demirci', 'Gölmarmara', 'Gördes', 'Kırkağaç', 'Köprübaşı', 'Kula', 'Salihli', 'Sarıgöl', 'Sarıhanlı', 'Selendi', 'Soma', 'Turgutlu', 'Şehzadeler'],
    'Mardin': ['Merkez', 'Dargeçit', 'Derik', 'Kızıltepe', 'Mazıdağı', 'Midyat', 'Nusaybin', 'Ömerli', 'Savur', 'Yeşilli'],
    'Mersin': ['Toroslar', 'Mezitli', 'Yenişehir', 'Akdeniz', 'Anamur', 'Aydıncık', 'Bozyazı', 'Çamlıyayla', 'Erdemli', 'Gülnar', 'Mut', 'Silifke', 'Tarsus'],
    'Muğla': ['Merkez', 'Bodrum', 'Dalaman', 'Datça', 'Fethiye', 'Kavaklıdere', 'Köyceğiz', 'Marmaris', 'Milas', 'Ortaca', 'Ula', 'Yatağan'],
    'Muş': ['Merkez', 'Bulanık', 'Hasköy', 'Korkut', 'Malazgirt', 'Varto'],
    'Nevşehir': ['Merkez', 'Acıgöl', 'Avanos', 'Derinkuyu', 'Gülşehir', 'Hacıbektaş', 'Kozaklı', 'Ürgüp'],
    'Niğde': ['Merkez', 'Altunhisar', 'Bor', 'Çamardı', 'Çiftlik', 'Ulukışla'],
    'Ordu': ['Altınordu', 'Fatsa', 'Gülyalı', 'Gürgentepe', 'İkizce', 'Kabadüz', 'Kabataş', 'Korgan', 'Kumru', 'Mesudiye', 'Perşembe', 'Ulubey', 'Ünye'],
    'Osmaniye': ['Merkez', 'Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Sumbas', 'Toprakkale'],
    'Rize': ['Merkez', 'Ardeşen', 'Çamlıhemşin', 'Çayeli', 'Derepazarı', 'Fındıklı', 'Güneysu', 'Hemşin', 'İkizdere', 'İyidere', 'Kalkandere', 'Pazar'],
    'Sakarya': ['Serdivan', 'Adapazarı', 'Akyazı', 'Arifiye', 'Erenler', 'Ferizli', 'Geyve', 'Hendek', 'Karapürçek', 'Karasu', 'Kaynarca', 'Kocaali', 'Pamukova', 'Sapanca', 'Söğütlü', 'Taraklı'],
    'Samsun': ['İlkadım', 'Canik', 'Atakum', 'Tekkeköy', 'Bafra', 'Çarşamba', 'Havza', 'Kavak', 'Ladik', 'Ondokuzmayıs', 'Salıpazarı', 'Terme', 'Vezirköprü', 'Yakakent'],
    'Siirt': ['Merkez', 'Baykan', 'Eruh', 'Kurtalan', 'Pervari', 'Şirvan', 'Tillo'],
    'Sinop': ['Merkez', 'Ayancık', 'Boyabat', 'Durağan', 'Erfelek', 'Gerze', 'Saraydüzü', 'Türkeli'],
    'Sivas': ['Merkez', 'Akıncılar', 'Altınyayla', 'Divriği', 'Doğanşar', 'Gemerek', 'Gürün', 'Hafik', 'İmranlı', 'Kangal', 'Koyulhisar', 'Suşehri', 'Şarkışla', 'Yıldızeli', 'Zara'],
    'Şanlıurfa': ['Eyyübiye', 'Haliliye', 'Karaköprü', 'Viranşehir', 'Akçakale', 'Birecik', 'Bozova', 'Ceylanpınar', 'Halfeti', 'Hilvan', 'Siverek', 'Suruç'],
    'Şırnak': ['Merkez', 'Beytüşşebap', 'Cizre', 'Güçlükonak', 'İdil', 'Silopi', 'Uludere'],
    'Tekirdağ': ['Süleymanpaşa', 'Çorlu', 'Ergene', 'Hayrabolu', 'Malkara', 'Marmaraereğlisi', 'Muratlı', 'Saray', 'Şarköy'],
    'Tokat': ['Merkez', 'Almus', 'Artova', 'Bashçiflik', 'Erbaa', 'Niksar', 'Reşadiye', 'Sulusaray', 'Turhal', 'Yeşilyurt', 'Zile'],
    'Trabzon': ['Ortahisar', 'Akçaabat', 'Arsin', 'Araklı', 'Beşikdüzü', 'Çarşıbaşı', 'Çaykara', 'Dernekpazarı', 'Düzköy', 'Hayrat', 'Köprübaşı', 'Maçka', 'Of', 'Sürmene', 'Tonya', 'Vakfıkebir', 'Yomra'],
    'Tunceli': ['Merkez', 'Çemişgezek', 'Hozat', 'Mazgirt', 'Nazımiye', 'Ovacık', 'Pertek', 'Pülümür'],
    'Uşak': ['Merkez', 'Banaz', 'Eşme', 'Karahanlı', 'Sivaslı', 'Ulubey'],
    'Van': ['İpekyolu', 'Tuşba', 'Başkale', 'Bahçesaray', 'Çatak', 'Edremit', 'Erciş', 'Gevaş', 'Gürpınar', 'Muradiye', 'Özalp', 'Saray'],
    'Yalova': ['Merkez', 'Altınova', 'Armutlu', 'Çınarcık', 'Termal'],
    'Yozgat': ['Merkez', 'Akdağmadeni', 'Aydıncık', 'Boğazlıyan', 'Çandır', 'Çayıralan', 'Çekerek', 'Kadışehri', 'Sarıkaya', 'Sorgun', 'Şefaatli', 'Yerköy', 'Yenifakılı'],
    'Zonguldak': ['Merkez', 'Alaplı', 'Çaycuma', 'Devrek', 'Gökçebey', 'Kilimli', 'Kozlu'],
    'Aksaray': ['Merkez', 'Ağaçören', 'Eskil', 'Gülağaç', 'Güzelyurt', 'Ortaköy', 'Sarıyahşi'],
    'Ardahan': ['Merkez', 'Çıldır', 'Damal', 'Göle', 'Hanak', 'Posof'],
    'Bartın': ['Merkez', 'Amasra', 'Kurucaşile', 'Ulus'],
    'Batman': ['Merkez', 'Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Sason'],
    'Bayburt': ['Merkez', 'Aydıntepe', 'Demirözü'],
    'Kilis': ['Merkez', 'Elbeyli', 'Musabeyli', 'Polateli'],
    'Osmaniye': ['Merkez', 'Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Sumbas', 'Toprakkale'],
    'Düzce': ['Merkez', 'Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca']
  }; 

  const handleInput = (key, value) => {
    setForm({ ...form, [key]: value });
    
    // İl seçimi değiştiğinde ilçe alanını temizle
    if (key === 'il') {
      setForm(prev => ({ ...prev, ilce: '' }));
    }
    
    // Doğum tarihi alanı için otomatik formatlama
    if (key === 'dogumTarihi' && value.length === 2) {
      // GG formatında nokta ekle
      setForm(prev => ({ ...prev, dogumTarihi: value + '.' }));
    } else if (key === 'dogumTarihi' && value.length === 5) {
      // GG.AA formatında nokta ekle
      setForm(prev => ({ ...prev, dogumTarihi: value + '.' }));
    }
    
    // Telefon numarası alanı için otomatik formatlama
    if (key === 'tel') {
      // Sadece rakamları al
      const cleanedValue = value.replace(/\D/g, '');
      
      // 11 haneyi geçme
      const limitedValue = cleanedValue.slice(0, 11);
      
      // Telefon formatı: 0 (5XX) XXX XX XX
      let formattedValue = limitedValue;
      if (limitedValue.length > 0) {
        formattedValue = limitedValue;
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
      
      setForm(prev => ({ ...prev, tel: formattedValue }));
    }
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
      let imageDownloadURL = '';

      // 0. Formun Ekran Resmini Çek (Thumbnail İçin)
      try {
        const screenshotUri = await captureRef(formRef, {
          format: "jpg",
          quality: 0.8,
        });
        
        const safeSeriNo = String(seriNo).replace(/\//g, '_');
        const imgFileName = `onizleme_${safeSeriNo}_${Date.now()}.jpg`;

        const imgFormData = new FormData();
        imgFormData.append('file', {
          uri: screenshotUri,
          name: imgFileName,
          type: 'image/jpeg',
        });

        const { error: uploadImgError } = await supabase.storage.from('tutanaklar').upload(imgFileName, imgFormData);
        if (uploadImgError) throw uploadImgError;

        const { data: { publicUrl } } = supabase.storage.from('tutanaklar').getPublicUrl(imgFileName);
        imageDownloadURL = publicUrl;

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
        seriNo: seriNo,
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

      // 2. PDF'i Supabase Storage'a Yükle
      const safeSeriNoForPdf = String(seriNo).replace(/\//g, '_');
      const pdfFileName = `tutanak_ucret_${safeSeriNoForPdf}_${Date.now()}.pdf`;

      const pdfFormData = new FormData();
      pdfFormData.append('file', {
        uri: uri,
        name: pdfFileName,
        type: 'application/pdf',
      });

      const { error: uploadPdfError } = await supabase.storage.from('tutanaklar').upload(pdfFileName, pdfFormData);
      if (uploadPdfError) throw uploadPdfError;

      const { data: { publicUrl: pdfDownloadURL } } = supabase.storage.from('tutanaklar').getPublicUrl(pdfFileName);

      // 3. Verileri ve PDF Bağlantısını Supabase'e Kaydet
      const yeniKayit = {
        seri_no: seriNo,
        turu: 'Belediye Ücret Tarifesi',
        tarih: new Date().toLocaleDateString('tr-TR'),
        adi_soyadi: form.adiSoyadi,
        pdf_uri: pdfDownloadURL,
        onizleme_resmi: imageDownloadURL,
        detaylar: { ...form, kisiTuru, seciliMadde },
        yazan_kullanici: user?.username || 'Personel'
      };

      const { data: insertData, error: insertError } = await supabase
        .from('tutanaklar')
        .insert([yeniKayit])
        .select();

      if (insertError) throw insertError;
      const tamKayit = insertData[0];

      Alert.alert("Başarılı", `Tutanak bulut veritabanına kaydedildi. Seri No: ${seriNo}`);
      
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
              <View style={{ flex: 1 }} />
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
                {Platform.OS === 'ios' ? (
                  <ChoiceDropdown
                    label="İl"
                    value={form.il}
                    placeholder="İl Seçiniz..."
                    options={iller}
                    onChange={(itemValue) => handleInput('il', itemValue)}
                  />
                ) : (
                  <>
                    <Text style={styles.microLabel}>İl</Text>
                    <Picker
                      selectedValue={form.il}
                      style={{ height: 40, width: '100%' }}
                      onValueChange={(itemValue) => handleInput('il', itemValue)}
                    >
                      <Picker.Item label="İl Seçiniz..." value="" />
                      {iller.map((il, index) => (
                        <Picker.Item key={index} label={il} value={il} />
                      ))}
                    </Picker>
                  </>
                )}
              </View>
              <View style={[styles.cell, { flex: 1 }]}> 
                {Platform.OS === 'ios' ? (
                  <ChoiceDropdown
                    label="İlçe"
                    value={form.ilce}
                    placeholder="Önce İl Seçiniz..."
                    options={form.il ? (ilceler[form.il] || []) : []}
                    onChange={(itemValue) => handleInput('ilce', itemValue)}
                    disabled={!form.il}
                  />
                ) : (
                  <>
                    <Text style={styles.microLabel}>İlçe</Text>
                    <Picker
                      selectedValue={form.ilce}
                      style={{ height: 40, width: '100%' }}
                      onValueChange={(itemValue) => handleInput('ilce', itemValue)}
                      enabled={form.il !== ''}
                    >
                      <Picker.Item label="Önce İl Seçiniz..." value="" />
                      {form.il && ilceler[form.il] && ilceler[form.il].map((ilce, index) => (
                        <Picker.Item key={index} label={ilce} value={ilce} />
                      ))}
                    </Picker>
                  </>
                )}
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
                    onChangeText={(v) => handleInput('vergiNo', v)} 
                    placeholder="Vergi No"
                    keyboardType="numeric"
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
            <View style={styles.longTextRow}>
              <Text style={styles.tebligatText}>Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye ……./……../202…..tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.</Text>
            </View>

            {/* İMZA VE AÇIKLAMA */}
            <View style={[styles.row, { borderBottomWidth: 1 }]}>
              <View style={{ flex: 1.2, borderRightWidth: 1, alignItems: 'center', padding: 5, paddingTop: 10 }}>
                <Text style={{ fontSize: 11, textAlign: 'center' }}>Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</Text>
              </View>
              <View style={{ flex: 2.8 }}>
                <View style={{ padding: 5, borderBottomWidth: 1, backgroundColor: '#f2f2f2', alignItems: 'center' }}><Text style={styles.boldText}>Açıklama</Text></View>
                <View style={{ height: 80, padding: 5 }}><TextInput multiline style={{flex:1, textAlignVertical:'top'}} value={form.aciklama} onChangeText={(v)=>handleInput('aciklama',v)} /></View>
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
                <View style={[styles.cell, {flex:1.5}]}><TextInput style={[styles.input, i === 1 && styles.disabledInput]} value={form[`zabita${i}_ad`]} onChangeText={(v) => handleInput(`zabita${i}_ad`, v)} editable={i !== 1} /></View>
                <View style={[styles.cell, {flex:1.2}]}>
                  {Platform.OS === 'ios' ? (
                    <ChoiceDropdown
                      label="Rütbesi"
                      value={form[`zabita${i}_rutbe`]}
                      placeholder="Rütbe Seçiniz..."
                      options={['Zabıta Müdürü', 'Zabıta Amiri', 'Zabıta Komiseri', 'Zabıta Memuru', 'Memur', 'Kamu Personeli']}
                      onChange={(itemValue) => handleInput(`zabita${i}_rutbe`, itemValue)}
                      disabled={i === 1}
                    />
                  ) : (
                    <Picker
                      selectedValue={form[`zabita${i}_rutbe`]}
                      style={[{ height: 40, width: '100%' }, i === 1 && styles.disabledInput]}
                      onValueChange={(itemValue) => handleInput(`zabita${i}_rutbe`, itemValue)}
                      enabled={i !== 1}
                    >
                      <Picker.Item label="Rütbe Seçiniz..." value="" />
                      <Picker.Item label="Zabıta Müdürü" value="Zabıta Müdürü" />
                      <Picker.Item label="Zabıta Amiri" value="Zabıta Amiri" />
                      <Picker.Item label="Zabıta Komiseri" value="Zabıta Komiseri" />
                      <Picker.Item label="Zabıta Memuru" value="Zabıta Memuru" />
                      <Picker.Item label="Memur" value="Memur" />
                      <Picker.Item label="Kamu Personeli" value="Kamu Personeli" />
                    </Picker>
                  )}
                </View>
                <View style={[styles.cell, {flex:1}]}><TextInput style={[styles.input, i === 1 && styles.disabledInput]} value={form[`zabita${i}_sicil`]} onChangeText={(v) => handleInput(`zabita${i}_sicil`, v)} editable={i !== 1} /></View>
                <View style={[styles.cell, {flex:1.2}]}><TextInput style={[styles.input, i === 1 && styles.disabledInput]} value={form[`zabita${i}_birim`] || 'Zabıta Müdürlüğü'} onChangeText={(v) => handleInput(`zabita${i}_birim`, v)} editable={i !== 1} /></View>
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
  buttonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 16 }
});

export default BelediyeUcretTarifesiScreen;