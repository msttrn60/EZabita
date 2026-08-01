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
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header-row">
          <div class="header-left">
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
