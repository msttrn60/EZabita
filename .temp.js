const fs = require('fs');

fs.copyFileSync('bunabak/MuhurAcmaTutanagiScreen.js', 'src/screens/MuhurAcmaTutanagiScreen.js');
let code = fs.readFileSync('src/screens/MuhurAcmaTutanagiScreen.js', 'utf8');

// Hook injection
const hookStart = `    fetchUsers();\n    fetchMuhurluIsletmeler();\n  }, [user]);`;
const hookNew = `    fetchUsers();
    fetchMuhurluIsletmeler();
  }, [user, recordToEdit]);

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = \`\${currentYear}/\`;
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

      const formattedNo = \`\${prefix}\${nextSequence.toString().padStart(6, '0')}\`;
      setSiraNo(formattedNo);
    } catch (error) {
      console.error('Seri no yükleme hatası:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!recordToEdit) {
        sonSeriNoGetir();
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recordToEdit])
  );`;
code = code.replace(hookStart, hookNew);

const getHtmlContentFunc = `  const getHtmlContent = (finalSeriNo) => {
    const logoDataUri = \`data:image/png;base64,\${mudanyaLogoBase64}\`;
    return \`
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
              <img src="\${logoDataUri}" style="width: 100px; height: auto;" /><br>
              <span style="font-size: 11px; font-weight: bold; color: #103d7d; line-height: 1.2; display: inline-block; margin-top: 5px; font-style: normal;">MUDANYA<br>BELEDİYESİ</span>
            </div>
            <div class="header-center"><div class="title-main">ZABITA MÜDÜRLÜĞÜ</div><div class="title-sub">MÜHÜR AÇMA TUTANAĞI</div></div>
            <div class="header-right">№ \${finalSeriNo}</div>
          </div>
          
          <div class="info-section">
            <div class="row"><div class="label">İŞYERİ ÜNVANI</div><div class="colon">:</div><div class="value">\${escapeHtml(isyeriUnvani)}</div></div>
            <div class="row"><div class="label">İŞYERİ ADRESİ</div><div class="colon">:</div><div class="value">\${escapeHtml(isyeriAdresi)}</div></div>
            
            <div style="font-weight: bold; margin-top: 15px; margin-bottom: 5px; font-style: normal; color: #103d7d; text-decoration: underline;">İŞYERİ SAHİBİNİN / SORUMLUSUNUN</div>
            <div class="row"><div class="label">ADI SOYADI</div><div class="colon">:</div><div class="value">\${escapeHtml(sahibiAdiSoyadi)}</div></div>
            <div class="row"><div class="label">T.C. KİMLİK NO.</div><div class="colon">:</div><div class="value">\${escapeHtml(sahibiTcKimlik)} \${vergiNo ? \`(V.No: \${escapeHtml(vergiNo)})\` : ''}</div></div>
            <div class="row"><div class="label">MÜHÜRLEME NEDENİ</div><div class="colon">:</div><div class="value">\${escapeHtml(kapatmaNedeni)}</div></div>
            <div class="row"><div class="label">KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">\${escapeHtml(kapatmaMakam)}</div></div>
            <div class="row"><div class="label">KARAR TARİHİ VE KARAR SAYISI</div><div class="colon">:</div><div class="value">\${escapeHtml(kararTarihiSayisi)}</div></div>
            <div class="row"><div class="label">MÜHÜRLENME TARİH VE SAATİ</div><div class="colon">:</div><div class="value">\${escapeHtml(ilkMuhurTarihi)} \${escapeHtml(ilkMuhurSaati)}</div></div>
            <div class="row"><div class="label">MÜHÜR AÇMA NEDENİ</div><div class="colon">:</div><div class="value">\${escapeHtml(muhurAcmaNedeni)}</div></div>
          </div>

          <div class="paragraph">
            Yukarıda gerekli bilgileri verilen işyeri hakkında kapatma/mühürleme kararı <span class="dynamic-val">\${escapeHtml(ilkMuhurTarihi)}</span> günü saat <span class="dynamic-val">\${escapeHtml(ilkMuhurSaati)}</span>'da uygulanmış olup, yukarıda belirtilen sebep üzerine <span class="dynamic-val">\${escapeHtml(islemTarihi)}</span> günü saat <span class="dynamic-val">\${escapeHtml(islemSaati)}</span>'da tüm mühürler sökülmek suretiyle işyeri açılarak faaliyetine başlamıştır.
          </div>
          
          <div class="paragraph">
            İş bu tutanak mahallinde tanzimle birlikte imza altına alınmıştır. <span class="dynamic-val">\${escapeHtml(islemTarihi)}</span>
          </div>

          <table class="signature-table">
            <tr>
              <td class="sig-cell">
                <div class="sig-title">İŞYERİ SAHİBİ / SORUMLUSU</div>
                <div class="sig-text">\${escapeHtml(sahibiAdiSoyadi)}</div>
                <div class="sig-text">\${escapeHtml(isyeriSahibiUnvan)}</div>
                <div class="sig-text">TC/VN: \${escapeHtml(sahibiTcKimlik || vergiNo)}</div>
              </td>
              <td class="sig-cell">
                <div class="sig-title">ZABITA MEMURU</div>
                <div class="sig-text">\${escapeHtml(zabita1Ad)}</div>
                <div class="sig-text">\${escapeHtml(zabita1Rutbe)}</div>
                <div class="sig-text">\${escapeHtml(zabita1Sicil)}</div>
              </td>
              <td class="sig-cell">
                <div class="sig-title">ZABITA MEMURU</div>
                <div class="sig-text">\${escapeHtml(zabita2Ad)}</div>
                <div class="sig-text">\${escapeHtml(zabita2Rutbe)}</div>
                <div class="sig-text">\${escapeHtml(zabita2Sicil)}</div>
              </td>
            </tr>
          </table>
        </body>
        </html>
    \`;
  };

  const handlePrint = async () => {
    const htmlContent = getHtmlContent(siraNo);
    try {
      if (Platform.OS !== 'web') {
        const printResult = await Print.printToFileAsync({ html: htmlContent });
        await Sharing.shareAsync(printResult.uri);
      } else {
        await Print.printAsync({ html: htmlContent });
      }
    } catch (error) {
      Alert.alert('Hata', 'Yazdırma işlemi başarısız: ' + error.message);
    }
  };\n\n`;

code = code.replace(`  const handleKaydet = async () => {`, getHtmlContentFunc + `  const handleKaydet = async () => {`);

const hkStartIdx = code.indexOf(`  const handleKaydet = async () => {`);
let hkCode = code.substring(hkStartIdx);

const oldHtmlStart = hkCode.indexOf(`      const logoDataUri =`);
const oldHtmlEndStr = `</html>\n      \`;`;
const oldHtmlEnd = hkCode.indexOf(oldHtmlEndStr, oldHtmlStart) + oldHtmlEndStr.length;
if (oldHtmlStart !== -1 && oldHtmlEnd > oldHtmlStart) {
  hkCode = hkCode.substring(0, oldHtmlStart) + `const htmlContent = getHtmlContent(siraNo);` + hkCode.substring(oldHtmlEnd);
}

const oldGenStart = hkCode.indexOf(`let finalSeriNo = siraNo;`);
const oldGenEndStr = `setSiraNo(finalSeriNo);\n      }`;
const oldGenEnd = hkCode.indexOf(oldGenEndStr, oldGenStart) + oldGenEndStr.length;
if (oldGenStart !== -1 && oldGenEnd > oldGenStart) {
  hkCode = hkCode.substring(0, oldGenStart) + hkCode.substring(oldGenEnd);
}

hkCode = hkCode.replace(/finalSeriNo/g, 'siraNo');

code = code.substring(0, hkStartIdx) + hkCode;

const btnStartStr = `<TouchableOpacity \n            style={[styles.saveButton, yukleniyor && {opacity: 0.7}]} \n            onPress={handleKaydet}\n            disabled={yukleniyor}\n          >`;
const btnEndStr = `</TouchableOpacity>\n        </View>`;
const btnStart = code.indexOf(btnStartStr);
const btnEnd = code.indexOf(btnEndStr) + btnEndStr.length;

if (btnStart !== -1) {
  const newButtons = `<View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <TouchableOpacity style={[styles.saveButton, {flex: 1, marginRight: 10, backgroundColor: '#0ea5e9'}, yukleniyor && {opacity: 0.7}]} onPress={handlePrint} disabled={yukleniyor}>
              <Text style={styles.saveButtonText}>SADECE YAZDIR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveButton, {flex: 1}, yukleniyor && {opacity: 0.7}]} onPress={handleKaydet} disabled={yukleniyor}>
              {yukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{recordToEdit ? 'GÜNCELLE VE YAZDIR' : 'KAYDET VE YAZDIR'}</Text>}
            </TouchableOpacity>
          </View>
        </View>`;
  code = code.substring(0, btnStart) + newButtons + code.substring(btnEnd);
}

fs.writeFileSync('src/screens/MuhurAcmaTutanagiScreen.js', code);
console.log("SUCCESS");
