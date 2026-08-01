import { useEffect, useMemo } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, Platform, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as Print from 'expo-print';
import { getFontSize } from '../utils/responsive';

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

export const buildPrintHtml = (kayit) => {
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
          <td>${escapeHtml(rutbe)}</td>
          <td>${escapeHtml(sicil)}</td>
          <td>${escapeHtml(birim)}</td>
          <td></td> <!-- İmza hanesi -->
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
        @page { size: A4 portrait; margin: 8mm; }
        * { box-sizing: border-box; }
        html, body {
          height: 100%;
          margin: 0;
          padding: 0;
        }
        body {
          font-family: Arial, sans-serif;
          color: #000;
          background: #fff;
          font-size: 10px;
          overflow-x: hidden;
        }
        .sheet {
          width: 100%;
          min-height: 275mm;
          border: 1.5px solid #000;
          padding: 8px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .stretchable-table {
          flex-grow: 1;
        }
        .address-block {
          flex: 1.5;
          display: flex;
          flex-direction: column;
        }
        .address-block > div.address-row {
          flex: 1;
        }
        .signature-block {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          border: 1px solid #000;
          margin-top: 6px;
          margin-bottom: 6px;
        }
        .header-row {
          display: flex;
          align-items: flex-start;
          padding-bottom: 10px;
          border-bottom: 1px solid #000;
        }
        .header-left, .header-right {
          width: 20%;
        }
        .header-center {
          width: 60%;
          text-align: center;
          font-weight: bold;
        }
        .header-center div {
          font-size: 14px;
          line-height: 1.2;
        }
        .seri {
          text-align: right;
          font-weight: bold;
          padding-top: 8px;
        }
        .section-title {
          background: #f2f2f2;
          text-align: center;
          font-weight: bold;
          padding: 6px;
          border-top: 1px solid #000;
          border-bottom: 1px solid #000;
        }
        table.form {
          width: 100%;
          border-collapse: collapse;
        }
        table.form td, table.form th {
          border: 1px solid #000;
          padding: 4px 6px;
          vertical-align: top;
        }
        .label-cell {
          width: 32%;
          font-weight: bold;
          background: #fafafa;
        }
        .value-cell {
          width: 68%;
        }
        .full {
          width: 50% !important;
        }
        .row-grid {
          display: flex;
          gap: 8px;
          border-bottom: 1px solid #000;
        }
        .grid-cell {
          flex: 1;
          min-height: 44px;
          border-right: 1px solid #000;
          padding: 5px;
        }
        .grid-cell:last-child { border-right: 0; }
        .small-label {
          font-size: 9px;
          font-weight: bold;
          text-align: center;
          margin-bottom: 4px;
        }
        .nufus {
          display: grid;
          grid-template-columns: 1.2fr 1fr 1fr 1fr;
        }
        .item-label { width: 90%; }
        .checkbox-cell { width: 10%; text-align: center; }
        .checkbox {
          width: 18px;
          height: 18px;
          border: 1px solid #000;
          margin: 0 auto;
          line-height: 18px;
          font-size: 12px;
        }
        .checkbox.selected {
          background: #e9e9ff;
        }
        .note {
          padding: 8px 0;
          line-height: 1.5;
        }
        .signature {
          display: grid;
          grid-template-columns: 1.2fr 2.8fr;
          border-top: 1px solid #000;
          border-bottom: 1px solid #000;
        }
        .signature-left {
          border-right: 1px solid #000;
          min-height: 98px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 8px;
          font-size: 11px;
        }
        .signature-right .head {
          background: #f2f2f2;
          border-bottom: 1px solid #000;
          text-align: center;
          font-weight: bold;
          padding: 5px;
        }
        .signature-right .body {
          min-height: 72px;
          padding: 8px;
        }
        .signer-table {
          width: 100%;
          border-collapse: collapse;
        }
        .signer-table th, .signer-table td {
          border: 1px solid #000;
          padding: 4px 6px;
        }
        .signer-table th {
          background: #f2f2f2;
        }
        .legal {
          padding: 10px 0;
          line-height: 1.45;
        }
        .print-meta {
          display: flex;
          justify-content: space-between;
          margin-top: 4px;
        }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header-row">
          <div class="header-left"></div>
          <div class="header-center">
            <div>T.C.</div>
            <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
            <div>ZABITA MÜDÜRLÜĞÜ</div>
          </div>
          <div class="header-right">
            <div class="seri-box">
              <div class="seri-label">SERİ NO</div>
              <div class="seri-text">${escapeHtml(kayit?.seriNo?.split('/')[0] || '-')}</div>
              <div class="seri-text">${escapeHtml(kayit?.seriNo?.split('/')[1] || '-')}</div>
            </div>
          </div>
        </div>
        <table class="form" style="margin-bottom: 6px;">
          <colgroup>
            <col style="width: 16.6%;">
            <col style="width: 16.6%;">
            <col style="width: 16.6%;">
            <col style="width: 16.6%;">
            <col style="width: 16.6%;">
            <col style="width: 17.0%;">
          </colgroup>
          <tr>
            <td colspan="3" style="width: 50%; background: #DAEEF3; padding: 8px 20px; vertical-align: middle;">
              <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
                <span style="font-weight: bold; font-size: 13px;">Gerçek Kişi</span>
                <div class="checkbox" style="background: #fff; text-align: center;">${kisiTuru === 'gercek' ? '✓' : ''}</div>
              </div>
            </td>
            <td colspan="3" style="width: 50%; background: #FDE9D9; padding: 8px 20px; vertical-align: middle;">
              <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
                <span style="font-weight: bold; font-size: 13px;">Tüzel Kişi</span>
                <div class="checkbox" style="background: #fff; text-align: center;">${kisiTuru === 'tuzel' ? '✓' : ''}</div>
              </div>
            </td>
          </tr>
        </table>

        <div class="section-title">Belediye Ücret Tarifesi Bildirim Tebliği</div>

        <div class="address-block" style="border: 1px solid #000; border-bottom: none; font-size: 10px; margin-bottom: 6px;">
          
          <!-- Row 2 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Adı, Soyadı / Ünvanı</div>
            <div style="width: 78%; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.adiSoyadi || kayit?.adiSoyadi))}</div>
          </div>

          <!-- Row 3 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Adresi</div>
            <div style="width: 78%; display: flex; flex-direction: column;">
              <div style="border-bottom: 1px solid #000; padding: 6px 5px; display: flex; flex: 1; align-items: center;"><strong style="width: 30px; text-align: center;">Ev:</strong> <span style="margin-left: 8px;">${escapeHtml(valueOrDash(detaylar.evAdresi))}</span></div>
              <div style="padding: 6px 5px; display: flex; flex: 1; align-items: center;"><strong style="width: 30px; text-align: center;">İş:</strong> <span style="margin-left: 8px;">${escapeHtml(valueOrDash(detaylar.isAdresi))}</span></div>
            </div>
          </div>

          <!-- Row 4 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Baba Adı</div>
            <div style="width: 18%; border-right: 1px solid #000; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.babaAdi))}</div>
            <div style="width: 17%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Doğum Yeri</div>
            <div style="width: 18%; border-right: 1px solid #000; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.dogumYeri))}</div>
            <div style="width: 14%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Doğum Tarihi</div>
            <div style="width: 11%; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.dogumTarihi))}</div>
          </div>

          <!-- Row 5 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Nüfusa Kayıtlı Olduğu</div>
            <div style="width: 78%; display: flex;">
              <div style="width: 33.33%; border-right: 1px solid #000; display: flex; flex-direction: column;">
                <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">İl</div>
                <div style="padding: 4px; flex: 1; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.il))}</div>
              </div>
              <div style="width: 33.33%; border-right: 1px solid #000; display: flex; flex-direction: column;">
                <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">İlçe</div>
                <div style="padding: 4px; flex: 1; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.ilce))}</div>
              </div>
              <div style="width: 33.34%; display: flex; flex-direction: column;">
                <div style="font-size: 9px; font-weight: bold; border-bottom: 1px solid #000; padding: 2px 4px; background: #fafafa;">Mahalle / Köy</div>
                <div style="padding: 4px; flex: 1; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.mahalle))}</div>
              </div>
            </div>
          </div>

          <!-- Row 6 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">T.C. Kimlik No</div>
            <div style="width: 35%; border-right: 1px solid #000; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.tcNo || kayit?.tcNo))}</div>
            <div style="width: 18%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Vergi Dairesi / No</div>
            <div style="width: 25%; padding: 6px 5px; display: flex; align-items: center;">
               ${escapeHtml(valueOrDash(detaylar.vergiDairesi))} ${detaylar.vergiNo ? '/ ' + escapeHtml(detaylar.vergiNo) : ''}
            </div>
          </div>

          <!-- Row 7 -->
          <div class="address-row" style="display: flex; border-bottom: 1px solid #000;">
            <div style="width: 22%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Faaliyet Konusu</div>
            <div style="width: 35%; border-right: 1px solid #000; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.faaliyet))}</div>
            <div style="width: 18%; background: #fafafa; border-right: 1px solid #000; padding: 6px 5px; font-weight: bold; display: flex; align-items: center;">Telefon</div>
            <div style="width: 25%; padding: 6px 5px; display: flex; align-items: center;">${escapeHtml(valueOrDash(detaylar.tel))}</div>
          </div>
        </div>

        <div class="section-title">Tahakkuk Edilecek Maddeler</div>
        <table class="form stretchable-table" style="margin-bottom: 6px;">
          ${selectedMaddelerHtml}
        </table>

        <div class="note">
          Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye <strong>${escapeHtml(valueOrDash(detaylar.tebligTarihi || currentDate))}</strong> tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.
        </div>

        <div class="signature-block">
          <div style="border-right: 1px solid #000; display: flex; flex-direction: column;">
            <div style="background: #f2f2f2; border-bottom: 1px solid #000; text-align: center; font-weight: bold; padding: 6px; font-size: 10px;">Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</div>
            <div style="display: flex; padding: 6px; flex: 1;">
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
          <div style="display: flex; flex-direction: column;">
            <div style="background: #f2f2f2; border-bottom: 1px solid #000; text-align: center; font-weight: bold; padding: 6px; font-size: 10px;">Açıklama</div>
            <div style="padding: 6px; flex: 1;">${escapeHtml(valueOrDash(detaylar.aciklama)).replace(/\n/g, '<br/>')}</div>
          </div>
        </div>

        <div class="section-title">İşlemi Yapan Belediye Zabıta Görevlileri</div>
        <table class="signer-table stretchable-table">
          <thead>
            <tr>
              <th>Adı Soyadı</th>
              <th>Rütbesi</th>
              <th>Sicil</th>
              <th>Birimi</th>
              <th>İmza</th>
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
};

export default function BelediyeUcretTarifesiYazdirScreen({ route, navigation }) {
  const kayit = route.params?.kayit;
  const html = useMemo(() => buildPrintHtml(kayit), [kayit]);

  useEffect(() => {
    navigation.setOptions({ title: 'Belediye Ücret Tarifesi Yazdır' });
  }, [navigation]);

  useEffect(() => {
    // Sayfa yüklendiğinde otomatik yazdırma tetikleyicisini kaldırıyoruz.
    // Kullanıcı artık "Yeniden Yazdır" butonuna basarak yazdırma işlemini başlatacak.
    // Veya geri butonu ile formu düzenlemeye dönebilecek.
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} style={{ marginLeft: 10 }}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#103d7d" />
        </Pressable>
      ),
    });
  }, [html]);

  if (!kayit) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <MaterialCommunityIcons name="file-question" size={56} color="#94a3b8" />
        <Text style={styles.emptyTitle}>Yazdırılacak kayıt bulunamadı.</Text>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Geri Dön</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Yazdırma Önizleme</Text>
          <Text style={styles.subtitle}>Sayfa ve çıktı aynı düzeni kullanır.</Text>
        </View>
        <Pressable
          style={styles.printButton}
          onPress={async () => {
            try {
              await Print.printAsync({ html });
            } catch (error) {
              Alert.alert('Hata', 'Yazdırma ekranı açılamadı.');
            }
          }}
        >
          <MaterialCommunityIcons name="printer" size={20} color="#fff" />
          <Text style={styles.printButtonText}>Yeniden Yazdır</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.previewCard}>
          {Platform.OS === 'web' ? (
            <iframe title="preview" srcDoc={html} style={{ width: '100%', height: '100%', border: 0 }} />
          ) : (
            <WebView
              originWhitelist={['*']}
              source={{ html }}
              style={styles.webView}
              scrollEnabled
              androidLayerType="hardware"
              domStorageEnabled={true}
              scalesPageToFit={Platform.OS === 'android'}
              startInLoadingState={true}
              textZoom={100}
              renderLoading={() => (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator color="#103d7d" size="large" />
                </View>
              )}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row', // Keep original flexDirection
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: getFontSize(18),
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    fontSize: getFontSize(13),
    color: '#64748b',
    marginTop: 4,
  },
  printButton: {
    backgroundColor: '#2e7d32',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  printButtonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
    marginLeft: 8,
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 28,
  },
  previewCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    minHeight: 700,
    borderWidth: 1,
    borderColor: '#d8e2ed',
  },
  webView: {
    flex: 1,
    minHeight: 700,
    backgroundColor: '#fff',
  },
  loaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#eef2f8',
  },
  emptyTitle: {
    marginTop: 12,
    color: '#64748b',
    fontSize: getFontSize(16),
    textAlign: 'center',
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: '#103d7d',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
  },
});
