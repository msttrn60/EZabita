const fs = require('fs');
let code = fs.readFileSync('src/screens/IdariYaptirimKararTutanagiScreen.js', 'utf8');

// 1. Add imports
if (!code.includes('LiveOcrScanner')) {
  code = code.replace(
    "import { getFontSize } from '../utils/responsive';",
    "import { getFontSize } from '../utils/responsive';\nimport LiveOcrScanner from '../components/LiveOcrScanner';\nimport { fetchPastDataByTC } from '../utils/pastDataHelper';"
  );
}

// 2. Add scannerVisible state
if (!code.includes('scannerVisible')) {
  code = code.replace(
    "const [logoBase64, setLogoBase64] = useState(null);",
    "const [logoBase64, setLogoBase64] = useState(null);\n  const [scannerVisible, setScannerVisible] = useState(false);"
  );
}

// 3. Add handleManualTcBlur and onLiveScanSuccess
if (!code.includes('handleManualTcBlur')) {
  const funcToAdd = 
  const handleManualTcBlur = async (searchValue) => {
    if (!searchValue || searchValue.length < 10) return;
    setYukleniyor(true);
    try {
      const pastData = await fetchPastDataByTC(searchValue);
      if (pastData) {
        setFormData(prev => ({ ...prev, ...pastData }));
        Alert.alert('Bilgi', 'Geçmiþ kayýt bulundu ve bilgiler dolduruldu.');
      } else {
        Alert.alert('Bilgi', 'Bu T.C. Kimlik / Vergi Numarasý ile eþleþen geçmiþ kayýt bulunamadý.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setYukleniyor(false);
    }
  };

  const onLiveScanSuccess = async (parsedData) => {
    setYukleniyor(true);
    try {
      if (parsedData.tcKimlikNo) {
        set('tcKimlikNo', parsedData.tcKimlikNo);
        const pastData = await fetchPastDataByTC(parsedData.tcKimlikNo);
        if (pastData) {
          const evAdr = pastData.evAdresi || pastData.sucluEvAdres || '';
          if (evAdr && !formData.sucluEvAdres) set('sucluEvAdres', evAdr);
          const isAdr = pastData.isAdresi || pastData.sucluIsAdres || pastData.isyeriAdresi || '';
          if (isAdr && !formData.sucluIsAdres) set('sucluIsAdres', isAdr);
          const baba = pastData.babaAdi || pastData.sucluBabaAdi || '';
          if (baba && !formData.sucluBabaAdi) set('sucluBabaAdi', baba);
          const dogY = pastData.dogumYeri || pastData.sucluDogumYeri || '';
          if (dogY && !formData.sucluDogumYeri) set('sucluDogumYeri', dogY);
          const dogT = pastData.dogumTarihi || pastData.sucluDogumTarihi || '';
          if (dogT && !formData.sucluDogumTarihi) set('sucluDogumTarihi', dogT);

          Alert.alert('Baþarýlý', 'Kimlik okundu ve veritabaný eþleþmesiyle form dolduruldu.');
        } else {
          Alert.alert('Kýsmi Baþarýlý', \TC: \ okundu ancak eþleþme bulunamadý.\);
        }
      }
      if (parsedData.adSoyad) set('sucluAdSoyadUnvan', parsedData.adSoyad);
      if (parsedData.anaAdi) set('sucluAnaAdi', parsedData.anaAdi);
      if (parsedData.babaAdi && !formData.sucluBabaAdi) set('sucluBabaAdi', parsedData.babaAdi);
      if (parsedData.dogumYeri && !formData.sucluDogumYeri) set('sucluDogumYeri', parsedData.dogumYeri);
      if (parsedData.dogumTarihi && !formData.sucluDogumTarihi) set('sucluDogumTarihi', parsedData.dogumTarihi);
    } finally {
      setYukleniyor(false);
    }
  };
;
  code = code.replace(
    "const formatDateInput = (text) => {",
    funcToAdd + "\n  const formatDateInput = (text) => {"
  );
}

// 4. Update the Kimlik row to add the OCR button
if (!code.includes('Kimlikten Oku (OCR)')) {
  code = code.replace(
    '<Text style={styles.sectionHeaderTitle}>SUÇLUNUN KÝMLÝK ve ADRES BÝLGÝLERÝ</Text>',
    '<Text style={styles.sectionHeaderTitle}>SUÇLUNUN KÝMLÝK ve ADRES BÝLGÝLERÝ</Text>\n          <TouchableOpacity onPress={() => setScannerVisible(true)} style={{ flexDirection: \\'row\\', alignItems: \\'center\\', backgroundColor: \\'#fde9d9\\', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 }}>\n            <MaterialCommunityIcons name="camera-document" size={16} color="#dc2626" />\n            <Text style={{ marginLeft: 4, color: \\'#dc2626\\', fontWeight: \\'bold\\', fontSize: 12 }}>Kimlikten Oku (OCR)</Text>\n          </TouchableOpacity>'
  );
  
  // also make the header row row-flex if it isn't
  code = code.replace(
    '<View style={[styles.sectionHeader, { marginTop: 10 }]}>',
    '<View style={[styles.sectionHeader, { marginTop: 10, flexDirection: \\'row\\', justifyContent: \\'space-between\\', alignItems: \\'center\\' }]}>'
  );
}

// 5. Update the TextInput for TC Kimlik No to add onBlur
if (!code.includes('onBlur={() => handleManualTcBlur(formData.tcKimlikNo)}')) {
  code = code.replace(
    'onChangeText={(v) => set(\\'tcKimlikNo\\', v)}',
    'onChangeText={(v) => set(\\'tcKimlikNo\\', v)} onBlur={() => handleManualTcBlur(formData.tcKimlikNo)}'
  );
}

// 6. Conditionally render the modal at the end
if (!code.includes('<LiveOcrScanner')) {
  code = code.replace(
    '</SafeAreaView>',
    '  {scannerVisible && <LiveOcrScanner visible={scannerVisible} onClose={() => setScannerVisible(false)} onScanSuccess={onLiveScanSuccess} />}\n    </SafeAreaView>'
  );
}

fs.writeFileSync('src/screens/IdariYaptirimKararTutanagiScreen.js', code, 'utf8');
console.log('Applied changes!');
