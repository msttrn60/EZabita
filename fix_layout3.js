const fs = require('fs');
const path = require('path');

const filePath = path.join('d:\\\\', 'E-Zabıta', 'EZabita', 'src', 'screens', 'IdariYaptirimKararTutanagiScreen.js');
let content = fs.readFileSync(filePath, 'utf-8');

const replaceStr = `            <View style={styles.row}>
              <View style={[styles.cell, { width: 35, alignItems: 'center' }]}><Text style={styles.boldText}>8.</Text></View>
              <View style={[styles.cell, { flex: 1, justifyContent: 'center' }]}>
                <Text style={styles.boldText}>UYGULANAN YAPTIRIMLAR</Text>
              </View>
              <View style={[styles.cell, { width: 40, padding: 0 }]}>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 60, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>8/a</Text></View>
                <View style={{ height: 30, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.boldText}>8/b</Text></View>
              </View>
              <View style={[styles.cell, { flex: 1, padding: 0 }]}>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 60, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2 }}><Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>İdari Para Cezası</Text></View>
                <View style={{ height: 30, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2 }}><Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>İdari Tedbirler</Text></View>
              </View>
              <View style={[styles.cell, { flex: 1.8, padding: 0 }]}>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 30, justifyContent: 'center', alignItems: 'center' }}><Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>Para Cezasının Miktarı</Text></View>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 30, justifyContent: 'center', alignItems: 'center' }}><Text style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>Ödeme Yapılmışsa Alınan Miktar</Text></View>
                <View style={{ height: 30, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2 }}><Text style={{ fontSize: 8, fontWeight: 'bold', textAlign: 'center' }}>Mülkiyetin Kamuya Geçirilmesi veya El Konulan Mal Varlığı</Text></View>
              </View>
              <View style={[styles.cell, { flex: 1.2, padding: 0 }]}>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 30 }}>
                  <TextInput style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} value={formData.cezaMiktari} onChangeText={(v) => handleInputChange('cezaMiktari', v)} keyboardType="numeric" />
                </View>
                <View style={{ borderBottomWidth: 0.5, borderColor: '#ccc', height: 30 }}>
                  <TextInput 
                    style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} 
                    value={formData.yaptirimMiktari1} 
                    onChangeText={(v) => handleInputChange('yaptirimMiktari1', v)} 
                    placeholder="Miktar..." 
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ height: 30 }}>
                  <TextInput 
                    style={[styles.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', height: 30 }]} 
                    value={formData.yaptirimMiktari2} 
                    onChangeText={(v) => handleInputChange('yaptirimMiktari2', v)} 
                    placeholder="Miktar..." 
                  />
                </View>
              </View>
            </View>`;

const startIdx = content.indexOf('<Text style={styles.boldText}>Uygulanan Yaptırımlar</Text>');
if(startIdx !== -1) {
  const rowStart = content.lastIndexOf('<View style={styles.row}>', startIdx);
  const rowEnd = content.indexOf('</View>\\r\\n            </View>', rowStart);
  let rowEndFallback = content.indexOf('</View>\\n            </View>', rowStart);
  let finalEnd = rowEnd !== -1 ? rowEnd : rowEndFallback;
  if(finalEnd !== -1) {
    const newContent = content.substring(0, rowStart) + replaceStr + content.substring(finalEnd + 26);
    fs.writeFileSync(filePath, newContent, 'utf-8');
    console.log('Replaced successfully');
  } else {
    console.log('row end not found');
  }
} else {
  console.log('Target string not found');
}
