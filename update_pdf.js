const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'screens', 'IdariYaptirimKararTutanagiScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

const newHtml = `const htmlContent = \`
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
            .inner-table { width: 100%; border-collapse: collapse; }
            .inner-table td { border: none; border-right: 1px solid #000; padding: 2px 4px; }
            .inner-table td:last-child { border-right: none; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header-row">
              <div class="header-left">
                \${logoBase64 ? \`<img src="\${logoBase64}" class="header-logo" />\` : ''}
              </div>
              <div class="header-center">
                <div>T.C.</div>
                <div>MUDANYA BELEDİYE BAŞKANLIĞI</div>
                <div>ZABITA MÜDÜRLÜĞÜ</div>
              </div>
              <div class="header-right">
                <div class="seri-box">
                  <div class="seri-label">SERİ NO</div>
                  <div class="seri-text">\${escapeHtml(finalSeriNo)}</div>
                </div>
              </div>
            </div>

            <div class="main-title">İDARİ YAPTIRIM KARAR TUTANAĞI</div>

            <table class="form" style="border-top: 2px solid #000;">
              <tr>
                <td style="width: 50%; background: #DAEEF3; padding: 4px 10px;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: bold; font-size: 10px;">Gerçek Kişi</span>
                    <div class="checkbox">\${kisiTuru === 'gercek' ? '✓' : ''}</div>
                  </div>
                </td>
                <td style="width: 50%; background: #FDE9D9; padding: 4px 10px;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: bold; font-size: 10px;">Tüzel Kişi</span>
                    <div class="checkbox">\${kisiTuru === 'tuzel' ? '✓' : ''}</div>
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
                <td colspan="4">\${escapeHtml(valueOrDash(formData.sucluAdi))}</td>
              </tr>
              <tr>
                <td class="num-cell">b)</td>
                <td class="label-cell">Adresi</td>
                <td colspan="4" style="padding: 0; border: none;">
                  <div style="border-bottom: 1px solid #000; padding: 2px 4px;"><b>Ev:</b> \${escapeHtml(valueOrDash(formData.sucluEvAdres))}</div>
                  <div style="padding: 2px 4px;"><b>İş:</b> \${escapeHtml(valueOrDash(formData.sucluIsAdres))}</div>
                </td>
              </tr>
              <tr>
                <td class="num-cell">c)</td>
                <td class="label-cell">Baba Adı</td>
                <td colspan="4">\${escapeHtml(valueOrDash(formData.sucluBabaAdi))}</td>
              </tr>
              <tr>
                <td class="num-cell">d)</td>
                <td class="label-cell" style="width: 25%;">Doğum Yeri</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluDogumYeri))}</td>
                <td class="num-cell">e)</td>
                <td class="label-cell" style="width: 25%;">Doğum Tarihi</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluDogumTarihi))}</td>
              </tr>
              <tr>
                <td class="num-cell">f)</td>
                <td class="label-cell">Nüfusa Kayıt Olduğu</td>
                <td colspan="4" style="padding: 0; border: none;">
                  <table class="inner-table">
                    <tr>
                      <td style="width: 33%;"><b>İl:</b><br>\${escapeHtml(valueOrDash(formData.sucluIl))}</td>
                      <td style="width: 33%;"><b>İlçe:</b><br>\${escapeHtml(valueOrDash(formData.sucluIlce))}</td>
                      <td><b>Mahalle/Köy:</b><br>\${escapeHtml(valueOrDash(formData.sucluMahalle))}</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td class="num-cell">g)</td>
                <td class="label-cell">T.C. Kimlik Numarası</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluTCKN))}</td>
                <td class="num-cell">h)</td>
                <td class="label-cell">Vergi Dairesi Numarası</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluVergiNo))}</td>
              </tr>
              <tr>
                <td class="num-cell">ı)</td>
                <td class="label-cell">Faaliyet Konusu</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluFaaliyet))}</td>
                <td class="num-cell">j)</td>
                <td class="label-cell">Telefon Numarası</td>
                <td>\${escapeHtml(valueOrDash(formData.sucluTelefon))}</td>
              </tr>
            </table>

            <div class="section-header">II. İŞLENEN KABAHAT İLE İLGİLİ BİLGİLER</div>

            <table class="form">
              <tr>
                <td class="num-cell">1.</td>
                <td class="label-cell" style="width: 25%;">Kabahat Fiili</td>
                <td colspan="4" style="min-height: 40px;">\${escapeHtml(valueOrDash(formData.sucTanimi))}</td>
              </tr>
              <tr>
                <td class="num-cell">2.</td>
                <td class="label-cell">Karar Tarihi</td>
                <td>\${escapeHtml(valueOrDash(formData.tarih))}</td>
                <td class="num-cell">3.</td>
                <td class="label-cell">Karar Kesinleşme Tarihi</td>
                <td>\${escapeHtml(valueOrDash(formData.kararKesinlesmeTarihi))}</td>
              </tr>
              <tr>
                <td class="num-cell">4.</td>
                <td class="label-cell">İhlal Edilen Kanun/Yönetmelik</td>
                <td colspan="4">\${escapeHtml(valueOrDash(formData.kanunMaddesi))}</td>
              </tr>
              <tr>
                <td class="num-cell">5.</td>
                <td class="label-cell">Kabahatin İşlendiği Yer</td>
                <td colspan="4">\${escapeHtml(valueOrDash(formData.yer))}</td>
              </tr>
              <tr>
                <td class="num-cell">6.</td>
                <td class="label-cell">İşlendiği Tarih</td>
                <td>\${escapeHtml(valueOrDash(formData.kabahatTarihi))}</td>
                <td class="label-cell" style="width: 25%; text-align: center;">Saat</td>
                <td>\${escapeHtml(valueOrDash(formData.kabahatSaati))}</td>
              </tr>
              <tr>
                <td class="num-cell">7.</td>
                <td class="label-cell">Elde Edilen Deliller</td>
                <td colspan="4">\${escapeHtml(valueOrDash(formData.kabahatDelilleri))}</td>
              </tr>
            </table>

            <table class="form" style="margin-top: 5px;">
              <tr>
                <td class="num-cell">8.</td>
                <td class="label-cell" style="width: 25%;">Uygulanan Yaptırımlar</td>
                <td class="num-cell">8/a</td>
                <td class="num-cell">8/b</td>
                <td colspan="2" style="padding: 0; border: none;">
                  <table class="inner-table">
                    <tr><td style="border-bottom: 1px solid #000;"><b>Alınan Miktar:</b> \${escapeHtml(valueOrDash(formData.yaptirimMiktari1))}</td></tr>
                    <tr><td><b>El Konulan Mal:</b> \${escapeHtml(valueOrDash(formData.yaptirimMiktari2))}</td></tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td colspan="2"></td>
                <td style="text-align: center; font-weight: bold; font-size: 10px;">\${escapeHtml(valueOrDash(formData.cezaMiktari))} TL</td>
                <td colspan="3" style="text-align: center; font-size: 8px;">Yukarıda belirtilen idari para cezası ve/veya diğer tedbirler uygulanmıştır.</td>
              </tr>
            </table>

            <table class="form" style="margin-top: 5px;">
              <tr>
                <td class="num-cell">9.</td>
                <td style="line-height: 1.2;">
                  Kişinin huzurunda / gıyabında alınan idari yaptırım kararı gereği hazırlanan işbu tutanak yukarıda açık kimliği belirtilen şahsa 
                  <b>\${escapeHtml(valueOrDash(formData.tebligTarihi))}</b> tarihinde aşağıda isimleri sıralanan belediye zabıta görevlileri tarafından tebliğ edilmiştir.
                </td>
              </tr>
            </table>

            <table class="form" style="border-top: 0;">
              <tr>
                <td class="num-cell">10.</td>
                <td style="width: 40%; vertical-align: top;">
                  <div style="font-weight: bold; text-align: center; margin-bottom: 5px;">Şahsın İmzası (Tebellüğ Eden)</div>
                  <div style="min-height: 50px;">\${escapeHtml(valueOrDash(formData.tebellugEdenImza))}</div>
                </td>
                <td style="width: 60%; padding: 0; border: none; vertical-align: top;">
                  <table style="width: 100%; border-collapse: collapse; height: 100%;">
                    <tr><td colspan="4" class="grey-bg" style="text-align: center; font-weight: bold;">11. İDARİ YAPTIRIM KAYIT BİLGİLERİ</td></tr>
                    <tr><td colspan="2" style="text-align: center; font-weight: bold;">Kısım Bilgileri</td><td colspan="2" class="grey-bg" style="text-align: center; font-weight: bold;">Kurum Kayıt</td></tr>
                    <tr style="height: 20px;">
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Kısım Adı</td>
                      <td style="width: 25%;">\${escapeHtml(valueOrDash(formData.yaptirimKisimAdi))}</td>
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Numarası</td>
                      <td class="grey-bg" style="font-size: 8px; width: 25%;">Tarih</td>
                    </tr>
                    <tr style="height: 40px;">
                      <td colspan="2" style="padding: 0; border: none;">
                         <table style="width: 100%; border-collapse: collapse; height: 100%;">
                            <tr style="height: 20px;"><td class="grey-bg" style="width: 50%; font-size: 8px; border-bottom: 1px solid #000;">Kayıt No</td><td style="width: 50%; border-bottom: 1px solid #000;">\${escapeHtml(valueOrDash(formData.yaptirimKayitNo))}</td></tr>
                            <tr style="height: 20px;"><td class="grey-bg" style="width: 50%; font-size: 8px;">Kayıt Tarihi</td><td style="width: 50%;">\${escapeHtml(valueOrDash(formData.yaptirimKayitTarihi))}</td></tr>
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
              \${zabitaRowsHtml || '<tr><td colspan="2">-</td></tr>'}
            </table>
          
            <div class="signature-area">
              <div class="sig-box">
                <div style="font-weight: bold;">Muhatap / Suçlu</div>
                <div class="sig-line"></div>
                <div>İmza</div>
              </div>
              <div class="sig-box">
                <div style="font-weight: bold;">Zabıta Görevlisi</div>
                <div class="sig-line"></div>
                <div>Mühür / Kaşe / İmza</div>
              </div>
            </div>

            <div class="section-header">IV. İDARİ YAPTIRIM KARARINI TEBLİĞ EDEN BELEDİYE ZABITA GÖREVLİLERİ</div>
            <table class="form">
              <tr class="grey-bg" style="font-weight: bold; text-align: center;">
                <td style="width: 40%;">Adı Soyadı</td>
                <td style="width: 30%;">Rütbesi</td>
                <td style="width: 15%;">Sicil</td>
                <td style="width: 15%;">İmza</td>
              </tr>
              \${tebligZabitaRowsHtml || '<tr><td colspan="2">-</td></tr>'}
            </table>

            <div style="margin-top: 5px; font-size: 8px; color: #666; text-align: center; border-top: 0.5px solid #eee; padding-top: 3px;">
              Bu belge E-Zabıta dijital sistemleri üzerinden \${currentDate} tarihinde oluşturulmuştur.
            </div>
          </div>
        </body>
        </html>
      \`;`;

const startIndex = content.indexOf('const htmlContent = `');
const endIndex = content.indexOf('`;', startIndex) + 2;

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex) + newHtml + content.substring(endIndex);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('PDF HTML replaced successfully.');
} else {
  console.log('Could not find HTML template.');
}
