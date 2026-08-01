const fs = require('fs');
let code = fs.readFileSync('src/screens/MuhurlemeTebligatiScreen.js', 'utf8');

// Replace component name
code = code.replace(/IhtarnameScreen/g, 'MuhurlemeTebligatiScreen');
code = code.replace(/İhtarname/g, 'Mühürleme Tebligatı');
code = code.replace(/ihtarname/g, 'muhurleme_tebligati');

// Replace State variables
code = code.replace(/const \[adiSoyadi, setAdiSoyadi\] = useState\(''\);/, 'const [isyeriUnvani, setIsyeriUnvani] = useState(\'\');\n  const [isyeriAdresi, setIsyeriAdresi] = useState(\'\');\n  const [sahibiAdiSoyadi, setSahibiAdiSoyadi] = useState(\'\');\n  const [sahibiTcKimlik, setSahibiTcKimlik] = useState(\'\');\n  const [sahibiTel, setSahibiTel] = useState(\'\');\n  const [kapatmaNedeni, setKapatmaNedeni] = useState(\'\');\n  const [kapatmaMakam, setKapatmaMakam] = useState(\'\');\n  const [kararTarihiSayisi, setKararTarihiSayisi] = useState(\'\');\n  const [uygulanmaTarihi, setUygulanmaTarihi] = useState(new Date().toLocaleDateString(\'tr-TR\'));\n  const [tebligTarihi, setTebligTarihi] = useState(new Date().toLocaleDateString(\'tr-TR\'));');
code = code.replace(/const \[tcKimlik, setTcKimlik\] = useState\(''\);\n  const \[babaAdi, setBabaAdi\] = useState\(''\);\n  const \[isAdresi, setIsAdresi\] = useState\(''\);\n  const \[evAdresi, setEvAdresi\] = useState\(''\);\n  const \[telefon, setTelefon\] = useState\(''\);\n  const \[ihtarNedenleri, setIhtarNedenleri\] = useState\(''\);\n  const \[sureGun, setSureGun\] = useState\(''\);/, '');

// Route params initialization
code = code.replace(/setAdiSoyadi\(recordToEdit\.detaylar\.adiSoyadi \|\| ''\);/, '');
code = code.replace(/setTcKimlik\(recordToEdit\.detaylar\.tcKimlik \|\| ''\);/, '');
code = code.replace(/setBabaAdi\(recordToEdit\.detaylar\.babaAdi \|\| ''\);/, '');
code = code.replace(/setIsAdresi\(recordToEdit\.detaylar\.isAdresi \|\| ''\);/, '');
code = code.replace(/setEvAdresi\(recordToEdit\.detaylar\.evAdresi \|\| ''\);/, '');
code = code.replace(/setTelefon\(recordToEdit\.detaylar\.telefon \|\| ''\);/, '');
code = code.replace(/setIhtarNedenleri\(recordToEdit\.detaylar\.ihtarNedenleri \|\| ''\);/, '');
code = code.replace(/setSureGun\(recordToEdit\.detaylar\.sureGun \|\| ''\);/, 'setIsyeriUnvani(recordToEdit.detaylar.isyeriUnvani || \'\');\n        setIsyeriAdresi(recordToEdit.detaylar.isyeriAdresi || \'\');\n        setSahibiAdiSoyadi(recordToEdit.detaylar.sahibiAdiSoyadi || \'\');\n        setSahibiTcKimlik(recordToEdit.detaylar.sahibiTcKimlik || \'\');\n        setSahibiTel(recordToEdit.detaylar.sahibiTel || \'\');\n        setKapatmaNedeni(recordToEdit.detaylar.kapatmaNedeni || \'\');\n        setKapatmaMakam(recordToEdit.detaylar.kapatmaMakam || \'\');\n        setKararTarihiSayisi(recordToEdit.detaylar.kararTarihiSayisi || \'\');\n        setUygulanmaTarihi(recordToEdit.detaylar.uygulanmaTarihi || new Date().toLocaleDateString(\'tr-TR\'));\n        setTebligTarihi(recordToEdit.detaylar.tebligTarihi || new Date().toLocaleDateString(\'tr-TR\'));');

// HTML string
const htmlRegex = /const htmlContent = \`[\s\S]*?\`;/;
const newHtml = `const htmlContent = \\\`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; font-size: 14px; background-color: #fff; color: #000; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 20px; }
            .header-left { width: 30%; text-align: left; }
            .header-center { width: 40%; text-align: center; }
            .header-right { width: 30%; text-align: right; font-weight: bold; font-size: 18px; color: #dc2626; }
            .title-main { font-size: 16px; font-weight: bold; margin-bottom: 5px; color: #000; }
            .title-sub { font-size: 16px; color: #000; }
            .row { display: flex; margin-bottom: 12px; }
            .label { width: 320px; font-weight: bold; font-size: 13px; text-transform: uppercase; }
            .colon { width: 20px; text-align: center; font-weight: bold; }
            .value { flex: 1; border-bottom: 1px dotted #000; padding-bottom: 2px; font-size: 15px; font-family: 'Courier New', Courier, monospace; font-style: italic; font-weight: bold; color: #1e3a8a; }
            .section-title { font-weight: bold; font-size: 14px; margin-top: 20px; margin-bottom: 10px; text-decoration: underline; }
            .paragraph { margin-top: 20px; line-height: 1.8; text-indent: 40px; text-align: justify; font-size: 14px; }
            .signature-section { display: flex; justify-content: space-between; margin-top: 40px; font-size: 12px; font-weight: bold; text-align: center; }
            .sig-box { width: 30%; }
            .sig-title { text-decoration: underline; margin-bottom: 30px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-left">
              <img src="\${logoDataUri}" style="width: 80px; height: auto;" />
            </div>
            <div class="header-center">
              <div class="title-main">ZABITA MÜDÜRLÜĞÜ</div>
              <div class="title-sub">İŞYERİ KAPATMA / MÜHÜRLEME TEBLİGATI</div>
            </div>
            <div class="header-right">
              No: \${finalSeriNo}
            </div>
          </div>
          
          <div class="row"><div class="label">KAPATILACAK YERİN ÜNVANI</div><div class="colon">:</div><div class="value">\${escapeHtml(isyeriUnvani)}</div></div>
          <div class="row"><div class="label">KAPATILACAK YERİN ADRESİ</div><div class="colon">:</div><div class="value">\${escapeHtml(isyeriAdresi)}</div></div>
          
          <div class="section-title">KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</div>
          
          <div style="display: flex; margin-bottom: 12px;">
            <div class="label" style="width: 150px;">ADI SOYADI</div><div class="colon">:</div>
            <div class="value" style="flex: 2;">\${escapeHtml(sahibiAdiSoyadi)}</div>
            <div style="font-weight: bold; margin-left: 10px; margin-right: 10px;">Tel:</div>
            <div class="value" style="flex: 1;">\${escapeHtml(sahibiTel)}</div>
          </div>
          
          <div class="row"><div class="label">T.C. KİMLİK NO.</div><div class="colon">:</div><div class="value">\${escapeHtml(sahibiTcKimlik)}</div></div>
          <div class="row"><div class="label">KAPATMA / MÜHÜRLEME NEDENİ</div><div class="colon">:</div><div class="value">\${escapeHtml(kapatmaNedeni)}</div></div>
          <div class="row"><div class="label">KAPATMA KARARI VEREN MAKAM</div><div class="colon">:</div><div class="value">\${escapeHtml(kapatmaMakam)}</div></div>
          <div class="row"><div class="label">KARAR TARİHİ VE KARAR SAYISI</div><div class="colon">:</div><div class="value">\${escapeHtml(kararTarihiSayisi)}</div></div>

          <div class="paragraph">
            İşletmekte olduğunuz işyeriniz hakkında yukarıda gerekli bilgileri verilen kapatma/mühürleme kararı 
            <span style="font-weight: bold; color: #1e3a8a;">\${escapeHtml(uygulanmaTarihi)}</span> tarihinde uygulanacağından dolayı, işyerinizden gerekli tedbirleri almanız ve kapatılmaya / mühürlemeye hazır bulundurmanız hususu tarafınıza tebliğ olunur.
          </div>

          <div class="signature-section">
            <div class="sig-box">
              <div class="sig-title">TEBELLÜĞ EDEN</div>
              <div>\${escapeHtml(tebellugEden)}</div>
            </div>
            <div class="sig-box">
              <div class="sig-title">TEBLİĞ TARİHİ</div>
              <div>\${escapeHtml(tebligTarihi)}</div>
            </div>
            <div class="sig-box">
              <div class="sig-title">TEBLİĞ EDEN</div>
              <div style="margin-bottom: 5px;">\${escapeHtml(tebligEden1)}<br>\${escapeHtml(rutbe1)}<br>\${escapeHtml(sicilNo1)}</div>
              <div>\${escapeHtml(tebligEden2)}<br>\${escapeHtml(rutbe2)}<br>\${escapeHtml(sicilNo2)}</div>
            </div>
          </div>
        </body>
        </html>
      \`;\n`;
code = code.replace(htmlRegex, newHtml);

// Save details
code = code.replace(/adi_soyadi: adiSoyadi,/g, 'adi_soyadi: isyeriUnvani,');
code = code.replace(/cilt, tcKimlik, babaAdi, isAdresi, evAdresi, telefon, ihtarNedenleri, sureGun,/g, 'isyeriUnvani, isyeriAdresi, sahibiAdiSoyadi, sahibiTcKimlik, sahibiTel, kapatmaNedeni, kapatmaMakam, kararTarihiSayisi, uygulanmaTarihi, tebligTarihi,');

// Form Body UI
const formBodyRegex = /<View style=\{styles\.formBody\}>[\s\S]*?<\/View>\s*<TouchableOpacity style=\{\[styles\.saveButton/;
const newFormBody = `<View style={styles.formBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ÜNVANI :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriUnvani} onChangeText={setIsyeriUnvani} placeholder="Örn: Siteler Kahvehanesi" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATILACAK YERİN ADRESİ :</Text>
              <TextInput style={styles.inputUnderline} value={isyeriAdresi} onChangeText={setIsyeriAdresi} placeholder="Örn: Güzelyalı Siteler Mah..." />
            </View>
            
            <Text style={[styles.label, {color: '#dc2626', marginTop: 10, marginBottom: 5}]}>KAPATILACAK YERİN SAHİBİNİN / SORUMLUSUNUN</Text>
            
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
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA / MÜHÜRLEME NEDENİ :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaNedeni} onChangeText={setKapatmaNedeni} placeholder="Kaymakamlık Makamının..." />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KAPATMA KARARI VEREN MAKAM :</Text>
              <TextInput style={styles.inputUnderline} value={kapatmaMakam} onChangeText={setKapatmaMakam} placeholder="Örn: Mudanya Kaymakamlığı..." />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>KARAR TARİHİ VE KARAR SAYISI :</Text>
              <TextInput style={styles.inputUnderline} value={kararTarihiSayisi} onChangeText={setKararTarihiSayisi} placeholder="Örn: 10.06.2026 tarih ve 2026/759" />
            </View>

            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 15, marginBottom: 15}}>
              <Text style={[styles.label, {marginRight: 10, width: 140}]}>UYGULANMA TARİHİ :</Text>
              <TextInput style={[styles.inputUnderline, {flex: 1}]} value={uygulanmaTarihi} onChangeText={setUygulanmaTarihi} placeholder="GG.AA.YYYY" maxLength={10} />
            </View>
            <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 15}}>
              <Text style={[styles.label, {marginRight: 10, width: 140}]}>TEBLİĞ TARİHİ :</Text>
              <TextInput style={[styles.inputUnderline, {flex: 1}]} value={tebligTarihi} onChangeText={setTebligTarihi} placeholder="GG.AA.YYYY" maxLength={10} />
            </View>

            <View style={styles.signatureSection}>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>Tebellüğ Eden</Text>
                <TextInput style={styles.inputUnderlineCenter} value={tebellugEden} onChangeText={setTebellugEden} placeholder="Adı Soyadı" />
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
                <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5}}>
                  <Picker selectedValue={tebligEden2} style={{height: 30, color: '#103d7d'}} onValueChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\` === itemValue);
                        if (secilen) {
                          setTebligEden2(itemValue);
                          setSicilNo2(secilen.sicil || '');
                          setRutbe2(secilen.rank || '');
                        }
                      } else { setTebligEden2(''); setSicilNo2(''); setRutbe2(''); }
                    }}>
                    <Picker.Item label="Memur Seçin..." value="" style={{fontSize: 12}} />
                    {kullanicilar.map((u, i) => (
                      <Picker.Item key={i} label={\`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\`} value={\`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\`} />
                    ))}
                  </Picker>
                </View>
                <TextInput style={styles.inputUnderlineCenter} value={rutbe2} onChangeText={setRutbe2} placeholder="Unvanı" editable={false} />
                <TextInput style={styles.inputUnderlineCenter} value={sicilNo2} onChangeText={setSicilNo2} placeholder="Sicil No" editable={false} />
              </View>
            </View>
          </View>
          <TouchableOpacity style={[styles.saveButton`;
code = code.replace(formBodyRegex, newFormBody);

// Change UI Title
code = code.replace(/<Text style=\{styles\.docTitle\}>İŞYERİ KAPATMA \/ MÜHÜRLEME TEBLİGATI<\/Text>/, '<Text style={styles.docTitle}>İŞYERİ KAPATMA / MÜHÜRLEME TEBLİGATI</Text>');

// Remove sureGun format since it's not needed
code = code.replace(/const sayiyiYaziyaCevir[\s\S]*?\};\n/, '');

// Delete empty string setters at the bottom
code = code.replace(/setAdiSoyadi\(''\);\n.*?setRutbe2\(''\);/s, 'setIsyeriUnvani(\'\');setIsyeriAdresi(\'\');setSahibiAdiSoyadi(\'\');setSahibiTcKimlik(\'\');setSahibiTel(\'\');setKapatmaNedeni(\'\');setKapatmaMakam(\'\');setKararTarihiSayisi(\'\');setTebellugEden(\'\');setTebligEden2(\'\');setSicilNo2(\'\');setRutbe2(\'\');');

fs.writeFileSync('src/screens/MuhurlemeTebligatiScreen.js', code);
