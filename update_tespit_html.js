const fs = require('fs');

let content = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

const htmlPattern = /const htmlContent = `[\s\S]*?`;/;

const newHtml = `const htmlContent = \`
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 11px; color: #000; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
            th, td { border: 1px solid #000; padding: 4px; vertical-align: middle; }
            .grey-bg { background-color: #f0f0f0; text-align: center; font-weight: bold; font-size: 10px; }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .header-table td { border: none; }
            .info-table td { font-size: 10px; padding: 3px 5px; height: 20px; }
            .info-table .title-row { text-align: center; font-weight: bold; font-size: 12px; background-color: #eee; }
            .sig-table td { border: 1px solid #000; height: 60px; vertical-align: top; text-align: center; width: 33.33%; font-size: 10px; }
            .bottom-sig-table td { border: none; text-align: center; vertical-align: bottom; height: 50px; font-size: 10px; }
            .label-cell { width: 15%; font-size: 9px; }
            .value-cell { font-weight: bold; color: #000; font-family: 'Courier New', monospace; font-size: 12px; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <div style="width: 20%;">
              \${logoBase64 ? \`<img src="\${logoBase64}" style="width: 60px; height: 60px;" />\` : ''}
            </div>
            <div style="width: 60%; text-align: center;">
              <div style="font-weight: bold; font-size: 13px;">T.C.</div>
              <div style="font-weight: bold; font-size: 14px;">MUDANYA BELEDİYE BAŞKANLIĞI</div>
              <div style="font-weight: bold; font-size: 13px;">ZABITA MÜDÜRLÜĞÜ</div>
              <div style="font-weight: bold; font-size: 16px; margin-top: 5px;">TESPİT TUTANAĞI</div>
            </div>
            <div style="width: 20%; text-align: right; color: red;">
              SIRA NO: <span style="font-size: 14px; font-weight: bold;">\${escapeHtml(seriNo)}</span>
            </div>
          </div>

          <table class="info-table">
            <tr>
              <td style="width: 15%; text-align: center;">Zabıta Müdürlüğü</td>
              <td style="width: 35%; padding: 0;">
                <table style="width: 100%; border: none; margin: 0;">
                  <tr><td style="border: none; border-bottom: 1px solid #000; font-size: 9px;">Kayıt Tarihi</td></tr>
                  <tr><td style="border: none; font-size: 9px;">Kayıt No.su</td></tr>
                </table>
              </td>
              <td style="width: 15%; text-align: center;">Zabıta Müdürlüğü</td>
              <td style="width: 35%; padding: 0;">
                <table style="width: 100%; border: none; margin: 0;">
                  <tr><td style="border: none; border-bottom: 1px solid #000; font-size: 9px;">Kayıt Tarihi</td></tr>
                  <tr><td style="border: none; font-size: 9px;">Kayıt No.su</td></tr>
                </table>
              </td>
            </tr>
          </table>

          <table class="info-table">
            <tr>
              <td colspan="5" class="title-row">KİMLİK ve ADRES BİLGİLERİ</td>
            </tr>
            <tr>
              <td class="label-cell">Adı, Soyadı</td>
              <td colspan="4" class="value-cell">\${escapeHtml(formData.sucluAdi)}</td>
            </tr>
            <tr>
              <td rowspan="2" class="label-cell">Adresi</td>
              <td style="width: 5%; text-align: center; font-size: 9px;">Ev</td>
              <td colspan="3" class="value-cell">\${escapeHtml(formData.sucluEvAdres)}</td>
            </tr>
            <tr>
              <td style="text-align: center; font-size: 9px;">İş</td>
              <td colspan="3" class="value-cell">\${escapeHtml(formData.sucluIsAdres)}</td>
            </tr>
            <tr style="text-align: center; font-size: 9px;">
              <td colspan="2">Baba Adı</td>
              <td>Anne Adı</td>
              <td>Doğum Yeri</td>
              <td>Doğum Tarihi</td>
            </tr>
            <tr class="center value-cell">
              <td colspan="2">\${escapeHtml(formData.sucluBabaAdi)}</td>
              <td>\${escapeHtml(formData.sucluAnneAdi)}</td>
              <td>\${escapeHtml(formData.sucluDogumYeri)}</td>
              <td>\${escapeHtml(formData.sucluDogumTarihi)}</td>
            </tr>
            <tr style="text-align: center; font-size: 9px;">
              <td colspan="2">Nüfusa Kayıtlı Olduğu</td>
              <td>İl</td>
              <td>İlçe</td>
              <td>Mahalle / Köy</td>
            </tr>
            <tr class="center value-cell">
              <td colspan="2"></td>
              <td>\${escapeHtml(formData.sucluIl)}</td>
              <td>\${escapeHtml(formData.sucluIlce)}</td>
              <td>\${escapeHtml(formData.sucluMahalle)}</td>
            </tr>
            <tr>
              <td colspan="2" class="label-cell">T.C. Kimlik Numarası</td>
              <td colspan="2" class="value-cell" style="letter-spacing: 5px;">\${escapeHtml(formData.sucluTCKN)}</td>
              <td class="label-cell" style="text-align: center;">Vergi Numarası</td>
            </tr>
            <tr>
              <td colspan="2" class="label-cell">Faaliyet Konusu</td>
              <td colspan="2" class="value-cell">\${escapeHtml(formData.sucluFaaliyet)}</td>
              <td class="value-cell" style="text-align: center;">\${escapeHtml(formData.sucluTelefon)}</td>
            </tr>
            <tr>
              <td colspan="2" class="label-cell">Tespit Tarihi</td>
              <td class="value-cell">\${escapeHtml(formData.tarih)}</td>
              <td class="label-cell" style="text-align: right;">Tespit Saati</td>
              <td class="value-cell">\${escapeHtml(formData.saat)}</td>
            </tr>
            <tr>
              <td colspan="2" class="label-cell">Tespit Yapılan Yer</td>
              <td colspan="3" class="value-cell">\${escapeHtml(formData.yer)}</td>
            </tr>
            <tr>
              <td colspan="5" class="title-row">AÇIKLAMA</td>
            </tr>
            <tr>
              <td colspan="5" style="height: 120px; vertical-align: top; font-size: 12px; font-family: 'Courier New', monospace;">
                \${escapeHtml(formData.aciklama)}
              </td>
            </tr>
          </table>

          <div style="font-size: 11px; margin-top: 10px; margin-bottom: 20px;">
            Yukarıda kimliği yazılı gerçek/tüzel kişinin tespit edilen hareketli <b style="font-family: 'Courier New', monospace; font-size: 13px;">\${escapeHtml(formData.kanunMaddesi)}</b> maddesine aykırı görüldüğünden, Belediye Encümenince hakkında idari karar alınmak üzere iş bu tespit tutanağı mahalinde düzenlenmiştir.
            <div style="text-align: right; margin-top: 10px;">
              Tanzim Tarihi<br/>
              <b>\${new Date().toLocaleDateString('tr-TR')}</b>
            </div>
          </div>

          <table class="sig-table">
            <tr>
              <td class="grey-bg">Tebellüğ Eden</td>
              <td class="grey-bg">Tespit Eden</td>
              <td class="grey-bg">Tespit Eden</td>
            </tr>
            <tr>
              <td>
                <div style="text-align: left; margin-bottom: 20px;">\${escapeHtml(formData.sucluAdi)}</div>
                <div style="text-align: left; position: absolute; bottom: 5px;">Tebliğ Tarihi: ..../..../202...</div>
              </td>
              <td>
                <div style="text-align: left; margin-bottom: 20px;">\${escapeHtml(formData.zabita1_ad)}<br/>\${escapeHtml(formData.zabita1_rutbe)}</div>
                <div style="text-align: left; position: absolute; bottom: 5px;">Sicil No: \${escapeHtml(formData.zabita1_sicil)}</div>
              </td>
              <td>
                <div style="text-align: left; margin-bottom: 20px;">\${escapeHtml(formData.zabita2_ad)}<br/>\${escapeHtml(formData.zabita2_rutbe)}</div>
                <div style="text-align: left; position: absolute; bottom: 5px;">Sicil No: \${escapeHtml(formData.zabita2_sicil)}</div>
              </td>
            </tr>
          </table>

          <table class="bottom-sig-table" style="width: 60%; margin-left: auto;">
            <tr>
              <td style="text-align: left;">Zabıta Müdürlüğü'ne</td>
              <td>
                ......./......./202...<br/>
                Zabıta Komiseri
              </td>
            </tr>
            <tr>
              <td style="text-align: left;">Başkanlık Makamı'na</td>
              <td>
                ......./......./202...<br/>
                Zabıta Komiseri
              </td>
            </tr>
            <tr>
              <td style="text-align: left;">Belediye Encümeni'ne</td>
              <td>
                ......./......./202...<br/>
                Belediye Başkanı
              </td>
            </tr>
          </table>

          <div style="font-size: 8px; margin-top: 20px; border-top: 1px solid #000; padding-top: 5px;">
            Hasanbey Mah. Mustafa Kemalpaşa Cd. No.:1 Mudanya/BURSA<br/>
            Tel.: 0224 544 16 51 - 444 89 22<br/>
            E-posta: mudanyabelediyesi@mudanya.bel.tr<br/>
            İnternet Adresi: www.mudanya.bel.tr
          </div>
        </body>
      </html>
    \`;`;

content = content.replace(htmlPattern, newHtml);

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', content);
console.log('HTML updated successfully');
