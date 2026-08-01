const fs = require('fs');
const path = require('path');

const filePath = path.join('d:\\', 'E-Zabıta', 'EZabita', 'src', 'screens', 'IdariYaptirimKararTutanagiScreen.js');
let content = fs.readFileSync(filePath, 'utf-8');

// Fix UI Section 8
const ui_8_start = content.indexOf('{/* 8. UYGULANAN YAPTIRIMLAR */}');
const ui_8_end = content.indexOf('{/* 9. Tebliğ Şerhi */}', ui_8_start);

const new_ui_8 = `{/* 8. UYGULANAN YAPTIRIMLAR */}
            <View style={[styles.row, { padding: 0 }]}>
              {/* Col 1 */}
              <View style={[styles.cell, { width: 35, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, padding: 0 }]}>
                <Text style={styles.boldText}>8.</Text>
              </View>
              {/* Col 2 */}
              <View style={[styles.cell, { width: 90, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, padding: 0 }]}>
                <Text style={[styles.boldText, { textAlign: 'center' }]}>Uygulanan Yaptırımlar</Text>
              </View>
              {/* Rest columns */}
              <View style={{ flex: 1 }}>
                {/* Row 1 */}
                <View style={{ flexDirection: 'row', height: 35, borderBottomWidth: 1 }}>
                  <View style={{ width: 40, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>8/a</Text></View>
                  <View style={{ flex: 1.2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>İdari Para Cezası</Text></View>
                  <View style={{ flex: 2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9' }}><Text style={{ fontSize: 10, fontWeight: 'bold' }}>Para Cezasının Miktarı</Text></View>
                  <View style={{ flex: 2.5 }}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.cezaMiktari} onChangeText={(v) => handleInputChange('cezaMiktari', v)} placeholder="..." keyboardType="numeric" /></View>
                </View>
                {/* Row 2 */}
                <View style={{ flexDirection: 'row', height: 35, borderBottomWidth: 1 }}>
                  <View style={{ width: 40, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}></View>
                  <View style={{ flex: 1.2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>İdari</Text></View>
                  <View style={{ flex: 2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9' }}><Text style={{ fontSize: 10, fontWeight: 'bold', textAlign: 'center' }}>Ödeme Yapılmışsa Alınan Miktar</Text></View>
                  <View style={{ flex: 2.5 }}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.yaptirimMiktari1} onChangeText={(v) => handleInputChange('yaptirimMiktari1', v)} placeholder="..." keyboardType="numeric" /></View>
                </View>
                {/* Row 3 */}
                <View style={{ flexDirection: 'row', height: 35 }}>
                  <View style={{ width: 40, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>8/b</Text></View>
                  <View style={{ flex: 1.2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>Tedbirler</Text></View>
                  <View style={{ flex: 2, borderRightWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9' }}><Text style={{ fontSize: 10, fontWeight: 'bold', textAlign: 'center' }}>El Konulan Mal Varlığı Miktarı</Text></View>
                  <View style={{ flex: 2.5 }}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.yaptirimMiktari2} onChangeText={(v) => handleInputChange('yaptirimMiktari2', v)} placeholder="..." keyboardType="numeric" /></View>
                </View>
              </View>
            </View>

            `;

if (ui_8_start !== -1 && ui_8_end !== -1) {
    content = content.substring(0, ui_8_start) + new_ui_8 + content.substring(ui_8_end);
}

// Fix UI Section III & IV
const ui_3_start = content.indexOf(`<View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>III. İDARİ YAPTIRIM KARARINI VEREN BELEDİYE ZABITA GÖREVLİLERİ</Text></View>`);
const print_btn_idx = content.indexOf('style={[styles.printButton');
const ui_4_end = content.lastIndexOf('<TouchableOpacity', print_btn_idx);

const new_ui_3_4 = `<View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>III. İDARİ YAPTIRIM KARARINI VEREN BELEDİYE ZABITA GÖREVLİLERİ</Text></View>
            <View style={[styles.row, { padding: 0, backgroundColor: '#e2e8f0' }]}>
              <View style={[styles.cell, { flex: 2, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Adı ve Soyadı</Text></View>
              <View style={[styles.cell, { flex: 1.5, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Rütbesi</Text></View>
              <View style={[styles.cell, { flex: 1.2, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Sicil No</Text></View>
              <View style={[styles.cell, { flex: 1.5, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Birimi</Text></View>
              <View style={[styles.cell, { flex: 1.2, alignItems: 'center' }]}><Text style={styles.boldText}>İmzası</Text></View>
            </View>
            <View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita1_ad} onChangeText={(v) => handleInputChange('zabita1_ad', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita1_rutbe} onChangeText={(v) => handleInputChange('zabita1_rutbe', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita1_sicil} onChangeText={(v) => handleInputChange('zabita1_sicil', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita1_birim} onChangeText={(v) => handleInputChange('zabita1_birim', v)} placeholder="Zbt. Müdürlüğü" /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0 }]}></View>
            </View>
            <View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_ad} onChangeText={(v) => handleInputChange('zabita2_ad', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_rutbe} onChangeText={(v) => handleInputChange('zabita2_rutbe', v)} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_sicil} onChangeText={(v) => handleInputChange('zabita2_sicil', v)} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={formData.zabita2_birim} onChangeText={(v) => handleInputChange('zabita2_birim', v)} placeholder="Zbt. Müdürlüğü" /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0 }]}></View>
            </View>

            <View style={styles.subHeader}><Text style={[styles.boldText, { color: '#dc2626' }]}>IV. İDARİ YAPTIRIM KARARINI TEBLİĞ EDEN BELEDİYE ZABITA GÖREVLİLERİ</Text></View>
            <View style={[styles.row, { padding: 0, backgroundColor: '#e2e8f0' }]}>
              <View style={[styles.cell, { flex: 2, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Adı ve Soyadı</Text></View>
              <View style={[styles.cell, { flex: 1.5, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Rütbesi</Text></View>
              <View style={[styles.cell, { flex: 1.2, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Sicil No</Text></View>
              <View style={[styles.cell, { flex: 1.5, alignItems: 'center', borderRightWidth: 1 }]}><Text style={styles.boldText}>Birimi</Text></View>
              <View style={[styles.cell, { flex: 1.2, alignItems: 'center' }]}><Text style={styles.boldText}>İmzası</Text></View>
            </View>
            <View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_ad} onChangeText={(v) => handleInputChange('teblig_zabita1_ad', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita1_rutbe', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_sicil} onChangeText={(v) => handleInputChange('teblig_zabita1_sicil', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita1_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita1_birim', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, backgroundColor: '#eee' }]}></View>
            </View>
            <View style={[styles.row, { padding: 0 }]}>
              <View style={[styles.cell, { flex: 2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_ad} onChangeText={(v) => handleInputChange('teblig_zabita2_ad', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_rutbe} onChangeText={(v) => handleInputChange('teblig_zabita2_rutbe', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_sicil} onChangeText={(v) => handleInputChange('teblig_zabita2_sicil', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.5, padding: 0, borderRightWidth: 1 }]}><TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: '#eee' }]} value={formData.teblig_zabita2_birim || 'Zbt. Müdürlüğü'} onChangeText={(v) => handleInputChange('teblig_zabita2_birim', v)} editable={false} /></View>
              <View style={[styles.cell, { flex: 1.2, padding: 0, backgroundColor: '#eee' }]}></View>
            </View>

            `;

if (ui_3_start !== -1 && ui_4_end !== -1) {
    let before_button = content.indexOf('<TouchableOpacity', ui_4_end);
    if(before_button === -1) before_button = content.indexOf('<TouchableOpacity', ui_3_start);
    content = content.substring(0, ui_3_start) + new_ui_3_4 + content.substring(before_button);
}

// PDF Sections
const pdf_zabita_html_start = content.indexOf('const zabitaRowsHtml =');
const pdf_zabita_html_end = content.indexOf(';\\n\\n      const htmlContent =');

const new_pdf_zabita_html = `const zabitaRowsHtml = \`
        <tr class="grey-bg">
          <td style="font-weight: bold; text-align: center;">Adı ve Soyadı</td>
          <td style="font-weight: bold; text-align: center;">Rütbesi</td>
          <td style="font-weight: bold; text-align: center;">Sicil No</td>
          <td style="font-weight: bold; text-align: center;">Birimi</td>
          <td style="font-weight: bold; text-align: center;">İmzası</td>
        </tr>
        <tr style="height: 30px;">
          <td>\${escapeHtml(valueOrDash(formData.zabita1_ad))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita1_rutbe))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita1_sicil))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita1_birim) || 'Zbt. Müdürlüğü')}</td>
          <td></td>
        </tr>
        <tr style="height: 30px;">
          <td>\${escapeHtml(valueOrDash(formData.zabita2_ad))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita2_rutbe))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita2_sicil))}</td>
          <td>\${escapeHtml(valueOrDash(formData.zabita2_birim) || 'Zbt. Müdürlüğü')}</td>
          <td></td>
        </tr>
      \`;

      const tebligZabitaRowsHtml = \`
        <tr class="grey-bg">
          <td style="font-weight: bold; text-align: center;">Adı ve Soyadı</td>
          <td style="font-weight: bold; text-align: center;">Rütbesi</td>
          <td style="font-weight: bold; text-align: center;">Sicil No</td>
          <td style="font-weight: bold; text-align: center;">Birimi</td>
          <td style="font-weight: bold; text-align: center;">İmzası</td>
        </tr>
        <tr style="height: 30px;">
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita1_ad))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita1_rutbe))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita1_sicil))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita1_birim) || 'Zbt. Müdürlüğü')}</td>
          <td></td>
        </tr>
        <tr style="height: 30px;">
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita2_ad))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita2_rutbe))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita2_sicil))}</td>
          <td>\${escapeHtml(valueOrDash(formData.teblig_zabita2_birim) || 'Zbt. Müdürlüğü')}</td>
          <td></td>
        </tr>
      \``;

if (pdf_zabita_html_start !== -1 && pdf_zabita_html_end !== -1) {
    content = content.substring(0, pdf_zabita_html_start) + new_pdf_zabita_html + content.substring(pdf_zabita_html_end);
}

let pdf_8_html_start = content.indexOf('<tr>\\n                <td class="num-cell" style="vertical-align: middle;">8.</td>');
if (pdf_8_html_start === -1) {
    pdf_8_html_start = content.indexOf('<tr>\\n                <td class="num-cell">8.</td>');
}
if (pdf_8_html_start === -1) {
    pdf_8_html_start = content.indexOf('<td class="num-cell">8.</td>');
    if (pdf_8_html_start !== -1) {
        pdf_8_html_start = content.lastIndexOf('<tr>', pdf_8_html_start);
    }
}
const pdf_8_html_end = content.indexOf('</table>\\n\\n            <table class="form" style="margin-top: 5px;">');

if (pdf_8_html_start !== -1 && pdf_8_html_end !== -1) {
    const new_pdf_8_html = `<tr>
                <td class="num-cell" style="vertical-align: middle;">8.</td>
                <td style="padding: 0; border: none;" colspan="5">
                  <table style="width: 100%; border-collapse: collapse; text-align: center; height: 100%;">
                    <tr>
                      <td style="width: 15%; border: 1px solid #000; border-top: none; border-left: none; vertical-align: middle;" rowspan="3"><b>Uygulanan Yaptırımlar</b></td>
                      <td style="width: 5%; border: 1px solid #000; border-top: none;"><b>8/a</b></td>
                      <td style="width: 20%; border: 1px solid #000; border-top: none;">İdari Para Cezası</td>
                      <td style="width: 30%; border: 1px solid #000; border-top: none;" class="grey-bg">Para Cezasının Miktarı</td>
                      <td style="width: 30%; border: 1px solid #000; border-top: none; border-right: none;">\${escapeHtml(valueOrDash(formData.cezaMiktari))}</td>
                    </tr>
                    <tr>
                      <td style="border: 1px solid #000;"></td>
                      <td style="border: 1px solid #000;">İdari</td>
                      <td style="border: 1px solid #000;" class="grey-bg">Ödeme Yapılmışsa Alınan Miktar</td>
                      <td style="border: 1px solid #000; border-right: none;">\${escapeHtml(valueOrDash(formData.yaptirimMiktari1))}</td>
                    </tr>
                    <tr>
                      <td style="border: 1px solid #000; border-bottom: none;"><b>8/b</b></td>
                      <td style="border: 1px solid #000; border-bottom: none;">Tedbirler</td>
                      <td style="border: 1px solid #000; border-bottom: none;" class="grey-bg">El Konulan Mal Varlığı Miktarı</td>
                      <td style="border: 1px solid #000; border-bottom: none; border-right: none;">\${escapeHtml(valueOrDash(formData.yaptirimMiktari2))}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            `;
    content = content.substring(0, pdf_8_html_start) + new_pdf_8_html + content.substring(pdf_8_html_end);
}

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Done');
