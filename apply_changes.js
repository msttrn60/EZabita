const fs = require('fs');
const path = require('path');

const filePath = path.join('d:\\\\', 'E-Zabıta', 'EZabita', 'src', 'screens', 'IdariYaptirimKararTutanagiScreen.js');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Add sayiyiYaziyaCevir helper
const helperStr = `
const sayiyiYaziyaCevir = (sayiStr) => {
  if (!sayiStr) return '';
  const sayi = parseInt(sayiStr.toString().replace(/[^0-9]/g, ''), 10);
  if (isNaN(sayi)) return '';
  const birler = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz'];
  const onlar = ['', 'On', 'Yirmi', 'Otuz', 'Kırk', 'Elli', 'Altmış', 'Yetmiş', 'Seksen', 'Doksan'];
  const binler = ['', 'Bin', 'Milyon', 'Milyar', 'Trilyon'];
  let s = sayi.toString();
  if (s === '0') return 'Sıfır TL (Türk Lirası)';
  let result = '';
  let grup = 0;
  while (s.length > 0) {
    let bolum = s.slice(-3);
    s = s.slice(0, -3);
    let bolumStr = '';
    let yuzler = bolum.length === 3 ? parseInt(bolum[0]) : 0;
    let on = bolum.length >= 2 ? parseInt(bolum[bolum.length - 2]) : 0;
    let bir = parseInt(bolum[bolum.length - 1]);
    if (yuzler > 0) {
      if (yuzler === 1) bolumStr += 'Yüz ';
      else bolumStr += birler[yuzler] + ' Yüz ';
    }
    if (on > 0) bolumStr += onlar[on] + ' ';
    if (bir > 0) {
      if (grup === 1 && yuzler === 0 && on === 0 && bir === 1) {
      } else {
        bolumStr += birler[bir] + ' ';
      }
    }
    if (bolumStr.trim().length > 0) {
      result = bolumStr.trim() + ' ' + binler[grup] + ' ' + result;
    }
    grup++;
  }
  return result.trim() + ' TL (Türk Lirası)';
};
`;
if (!content.includes('sayiyiYaziyaCevir =')) {
  content = content.replace("import { uploadFileToSupabase } from '../utils/storageHelper';", "import { uploadFileToSupabase } from '../utils/storageHelper';" + helperStr);
}

// 2. Fix the corrupted "Ödeme Yapılmışsa" string
content = content.replace(/Ödeme Yapılm[^\s]*sa Alınan Miktar/g, 'Ödeme Yapılmışsa Alınan Miktar');

// 3. Update cezaMiktari to show sayiyiYaziyaCevir next to it
const cezaMiktariTarget = `<View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 30 }}>\\n                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} value={formData.cezaMiktari} onChangeText={(v) => handleInputChange('cezaMiktari', v)} keyboardType="numeric" />\\n                </View>`;
const cezaMiktariTargetR = cezaMiktariTarget.replace(/\\n/g, '\\r\\n');

const cezaMiktariReplacement = `<View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', minHeight: 30, flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} value={formData.cezaMiktari} onChangeText={(v) => handleInputChange('cezaMiktari', v)} keyboardType="numeric" />
                  {formData.cezaMiktari ? <Text style={{ fontSize: 8, color: '#555', paddingRight: 5 }}>{sayiyiYaziyaCevir(formData.cezaMiktari)}</Text> : null}
                </View>`;

if (content.includes(cezaMiktariTarget)) content = content.replace(cezaMiktariTarget, cezaMiktariReplacement);
else if (content.includes(cezaMiktariTargetR)) content = content.replace(cezaMiktariTargetR, cezaMiktariReplacement);

// 4. Zabita 2
const zabita2Target = `<View style={[styles.row, { padding: 0 }]}>\\n              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_ad} onChangeText={(v) => handleInputChange('zabita2_ad', v)} /></View>`;
const zabita2TargetR = zabita2Target.replace(/\\n/g, '\\r\\n');
const zabita2Replacement = `<View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}>
                {kullanicilar.length > 0 ? (
                  <Picker
                    selectedValue={formData.zabita2_ad}
                    style={{ flex: 1, color: '#000', minHeight: 35 }}
                    onValueChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\` === itemValue);
                        if (secilen) {
                          handleInputChange('zabita2_ad', itemValue);
                          handleInputChange('zabita2_sicil', secilen.sicil || '');
                          handleInputChange('zabita2_rutbe', secilen.rank || '');
                        }
                      } else {
                        handleInputChange('zabita2_ad', '');
                        handleInputChange('zabita2_sicil', '');
                        handleInputChange('zabita2_rutbe', '');
                      }
                    }}
                  >
                    <Picker.Item label="Memur Seçiniz..." value="" style={{ fontSize: 12 }} />
                    {kullanicilar.map((u, i) => {
                      const adSoyad = \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\`;
                      return <Picker.Item key={i} label={adSoyad} value={adSoyad} style={{ fontSize: 12 }} />;
                    })}
                  </Picker>
                ) : (
                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_ad} onChangeText={(v) => handleInputChange('zabita2_ad', v)} />
                )}
              </View>`;
if (content.includes(zabita2Target)) content = content.replace(zabita2Target, zabita2Replacement);
else if (content.includes(zabita2TargetR)) content = content.replace(zabita2TargetR, zabita2Replacement);

// 5. Teblig Zabita 1 & 2
const tebligZabitaBlock = `<View style={[styles.row, { padding: 0 }]}>\\n              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_ad} onChangeText={(v) => handleInputChange('teblig_zabita1_ad', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita1_rutbe', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_sicil} onChangeText={(v) => handleInputChange('teblig_zabita1_sicil', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita1_birim', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.2, padding: 0, backgroundColor: '#eee' }]}></View>\\n            </View>\\n            <View style={[styles.row, { padding: 0 }]}>\\n              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_ad} onChangeText={(v) => handleInputChange('teblig_zabita2_ad', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita2_rutbe', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_sicil} onChangeText={(v) => handleInputChange('teblig_zabita2_sicil', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita2_birim', v)} editable={false} /></View>\\n              <View style={[styles.cell, { flex: 1.2, padding: 0, backgroundColor: '#eee' }]}></View>\\n            </View>`;
const tebligZabitaBlockR = tebligZabitaBlock.replace(/\\n/g, '\\r\\n');

const tebligZabitaReplacement = `<View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}>
                {kullanicilar.length > 0 ? (
                  <Picker
                    selectedValue={formData.teblig_zabita1_ad}
                    style={{ flex: 1, color: '#000', minHeight: 35 }}
                    onValueChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\` === itemValue);
                        if (secilen) {
                          handleInputChange('teblig_zabita1_ad', itemValue);
                          handleInputChange('teblig_zabita1_sicil', secilen.sicil || '');
                          handleInputChange('teblig_zabita1_rutbe', secilen.rank || '');
                        }
                      } else {
                        handleInputChange('teblig_zabita1_ad', '');
                        handleInputChange('teblig_zabita1_sicil', '');
                        handleInputChange('teblig_zabita1_rutbe', '');
                      }
                    }}
                  >
                    <Picker.Item label="Memur Seçiniz..." value="" style={{ fontSize: 12 }} />
                    {kullanicilar.map((u, i) => {
                      const adSoyad = \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\`;
                      return <Picker.Item key={i} label={adSoyad} value={adSoyad} style={{ fontSize: 12 }} />;
                    })}
                  </Picker>
                ) : (
                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita1_ad} onChangeText={(v) => handleInputChange('teblig_zabita1_ad', v)} />
                )}
              </View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita1_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita1_rutbe', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita1_sicil} onChangeText={(v) => handleInputChange('teblig_zabita1_sicil', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita1_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita1_birim', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0 }]}></View>
            </View>
            <View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}>
                {kullanicilar.length > 0 ? (
                  <Picker
                    selectedValue={formData.teblig_zabita2_ad}
                    style={{ flex: 1, color: '#000', minHeight: 35 }}
                    onValueChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\` === itemValue);
                        if (secilen) {
                          handleInputChange('teblig_zabita2_ad', itemValue);
                          handleInputChange('teblig_zabita2_sicil', secilen.sicil || '');
                          handleInputChange('teblig_zabita2_rutbe', secilen.rank || '');
                        }
                      } else {
                        handleInputChange('teblig_zabita2_ad', '');
                        handleInputChange('teblig_zabita2_sicil', '');
                        handleInputChange('teblig_zabita2_rutbe', '');
                      }
                    }}
                  >
                    <Picker.Item label="Memur Seçiniz..." value="" style={{ fontSize: 12 }} />
                    {kullanicilar.map((u, i) => {
                      const adSoyad = \`\${u.firstName || u.first_name} \${u.lastName || u.last_name}\`;
                      return <Picker.Item key={i} label={adSoyad} value={adSoyad} style={{ fontSize: 12 }} />;
                    })}
                  </Picker>
                ) : (
                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita2_ad} onChangeText={(v) => handleInputChange('teblig_zabita2_ad', v)} />
                )}
              </View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita2_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita2_rutbe', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita2_sicil} onChangeText={(v) => handleInputChange('teblig_zabita2_sicil', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.teblig_zabita2_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita2_birim', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0 }]}></View>
            </View>`;
if (content.includes(tebligZabitaBlock)) content = content.replace(tebligZabitaBlock, tebligZabitaReplacement);
else if (content.includes(tebligZabitaBlockR)) content = content.replace(tebligZabitaBlockR, tebligZabitaReplacement);

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Script ran successfully');
