const fs = require('fs');
let code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

// 1. Add LiveOcrScanner import
if (!code.includes('import LiveOcrScanner')) {
  code = code.replace(/import ChoiceDropdown from '\.\.\/components\/ChoiceDropdown';/, "import ChoiceDropdown from '../components/ChoiceDropdown';\nimport LiveOcrScanner from '../components/LiveOcrScanner';");
}

// 2. Remove old handleTCSorgula and add handleTCChange & states
const stateLine = "const [formData, setFormData] = useState(emptyForm());";
const newStates = const [formData, setFormData] = useState(emptyForm());
  const [ocrVisible, setOcrVisible] = useState(false);
  const [lastMatchedTC, setLastMatchedTC] = useState(null);;

if (!code.includes('ocrVisible')) {
  code = code.replace(stateLine, newStates);
}

const oldHandleTC =   // TC Sorgula
  const handleTCSorgula = async () => {
    if (!formData.tcKimlikNo || formData.tcKimlikNo.length !== 11) {
      Alert.alert('Hata', 'Geçerli bir 11 haneli T.C. Kimlik Numarasý giriniz.');
      return;
    }
    
    setYukleniyor(true);
    const pastData = await fetchPastDataByTC(formData.tcKimlikNo);
    setYukleniyor(false);

    if (pastData) {
      setFormData(prev => ({
        ...prev,
        adiSoyadi: pastData.adiSoyadi || pastData.sucluAdi || pastData.tebellugEden || prev.adiSoyadi,
        evAdresi: pastData.evAdresi || pastData.sucluEvAdresi || pastData.sucluEvAdres || pastData.sucluAdres || prev.evAdresi,
        isAdresi: pastData.isAdresi || pastData.sucluIsAdres || pastData.is_adresi || prev.isAdresi,
        babaAdi: pastData.babaAdi || pastData.sucluBabaAdi || pastData.baba_adi || prev.babaAdi,
        anneAdi: pastData.anneAdi || pastData.sucluAnneAdi || pastData.anne_adi || prev.anneAdi,
        dogumYeri: pastData.dogumYeri || pastData.sucluDogumYeri || pastData.dogum_yeri || prev.dogumYeri,
        dogumTarihi: pastData.dogumTarihi || pastData.sucluDogumTarihi || pastData.dogum_tarihi || prev.dogumTarihi,
        telefon: pastData.telefon || pastData.sucluTelefon || prev.telefon,
        il: pastData.il || pastData.sucluIl || prev.il,
        ilce: pastData.ilce || pastData.sucluIlce || prev.ilce,
        mahalle: pastData.mahalle || pastData.sucluMahalle || prev.mahalle,
        vergiDairesi: pastData.vergiDairesi || pastData.sucluVergiDairesi || pastData.vergi_dairesi || prev.vergiDairesi,
        vergiNo: pastData.vergiNo || pastData.sucluVergiNo || pastData.vergi_no || prev.vergiNo,
        faaliyetKonusu: pastData.faaliyetKonusu || pastData.sucluFaaliyet || pastData.faaliyet_konusu || prev.faaliyetKonusu,
      }));
      Alert.alert('Bilgi', 'Kiþi bilgileri veritabanýndan baþarýyla çekildi.');
    } else {
      Alert.alert('Bilgi', 'Bu T.C. Kimlik numarasýna ait geçmiþ kayýt bulunamadý.');
    }
  };;

const newHandleTC =   const handleTCChange = async (v) => {
    setFormData(prev => ({ ...prev, tcKimlikNo: v }));

    if (lastMatchedTC && v !== lastMatchedTC) {
      setFormData(prev => ({
        ...prev,
        adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', anneAdi: '', 
        dogumYeri: '', dogumTarihi: '', telefon: '', il: '', ilce: '', 
        mahalle: '', vergiDairesi: '', vergiNo: '', faaliyetKonusu: '',
        tcKimlikNo: v
      }));
      setLastMatchedTC(null);
    }

    if (v && v.length === 11) {
      setYukleniyor(true);
      const pastData = await fetchPastDataByTC(v);
      setYukleniyor(false);

      if (pastData) {
        setFormData(prev => ({
          ...prev,
          adiSoyadi: pastData.adiSoyadi || pastData.sucluAdi || pastData.tebellugEden || prev.adiSoyadi,
          evAdresi: pastData.evAdresi || pastData.sucluEvAdresi || pastData.sucluEvAdres || pastData.sucluAdres || prev.evAdresi,
          isAdresi: pastData.isAdresi || pastData.sucluIsAdres || pastData.is_adresi || prev.isAdresi,
          babaAdi: pastData.babaAdi || pastData.sucluBabaAdi || pastData.baba_adi || prev.babaAdi,
          anneAdi: pastData.anneAdi || pastData.sucluAnneAdi || pastData.anne_adi || prev.anneAdi,
          dogumYeri: pastData.dogumYeri || pastData.sucluDogumYeri || pastData.dogum_yeri || prev.dogumYeri,
          dogumTarihi: pastData.dogumTarihi || pastData.sucluDogumTarihi || pastData.dogum_tarihi || prev.dogumTarihi,
          telefon: pastData.telefon || pastData.sucluTelefon || prev.telefon,
          il: pastData.il || pastData.sucluIl || prev.il,
          ilce: pastData.ilce || pastData.sucluIlce || prev.ilce,
          mahalle: pastData.mahalle || pastData.sucluMahalle || prev.mahalle,
          vergiDairesi: pastData.vergiDairesi || pastData.sucluVergiDairesi || pastData.vergi_dairesi || prev.vergiDairesi,
          vergiNo: pastData.vergiNo || pastData.sucluVergiNo || pastData.vergi_no || prev.vergiNo,
          faaliyetKonusu: pastData.faaliyetKonusu || pastData.sucluFaaliyet || pastData.faaliyet_konusu || prev.faaliyetKonusu,
        }));
        setLastMatchedTC(v);
        Alert.alert('Eþleþme Bulundu', 'Kiþi bilgileri veritabanýndan baþarýyla çekildi.');
      } else {
        Alert.alert('Bilgi', 'Eþleþme bulunamadý.');
      }
    }
  };;

if (code.includes('const handleTCSorgula = async () => {')) {
  code = code.replace(oldHandleTC, newHandleTC);
}

// 3. Remove "Hýzlý Doldur" Box
const hizliDoldurStart = "{/* T.C. Kimlik No Sorgulama Alaný */}";
if (code.includes(hizliDoldurStart)) {
  const startIndex = code.indexOf(hizliDoldurStart);
  const endMarker = "<View style={[s.form, { backgroundColor: '#fff' }]} ref={formRef} collapsable={false}>";
  const endIndex = code.indexOf(endMarker);
  if (startIndex !== -1 && endIndex !== -1) {
    code = code.substring(0, startIndex) + code.substring(endIndex);
  }
}

// 4. Update TC Kimlik Field with Camera button and handleTCChange
const oldField = <Text style={s.microLabel}>T.C. Kimlik Numarasý</Text>
                  <TextInput style={s.input} value={formData.tcKimlikNo} onChangeText={v => set('tcKimlikNo', v)} keyboardType="numeric" maxLength={11} />;
const newField = <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 1 }}>
                    <Text style={s.microLabel}>T.C. Kimlik Numarasý</Text>
                    <TouchableOpacity onPress={() => setOcrVisible(true)} style={{ padding: 2, backgroundColor: '#e3f2fd', borderRadius: 4 }}>
                      <MaterialCommunityIcons name="camera" size={14} color="#1565c0" />
                    </TouchableOpacity>
                  </View>
                  <TextInput style={s.input} value={formData.tcKimlikNo} onChangeText={handleTCChange} keyboardType="numeric" maxLength={11} />;

if (code.includes(oldField)) {
  code = code.replace(oldField, newField);
} else {
  // If slightly different formatted
  code = code.replace(/<Text style=\{s\.microLabel\}>T\.C\. Kimlik Numarasý<\/Text>\s*<TextInput style=\{s\.input\} value=\{formData\.tcKimlikNo\} onChangeText=\{v => set\('tcKimlikNo', v\)\} keyboardType="numeric" maxLength=\{11\} \/>/g, newField);
}

// 5. Add <LiveOcrScanner /> at the end
const oldFooter = </KeyboardAvoidingView>
    </SafeAreaView>;
const newFooter = </KeyboardAvoidingView>
      <LiveOcrScanner 
        visible={ocrVisible} 
        onClose={() => setOcrVisible(false)} 
        onScanSuccess={(data) => {
          if (data && data.tcKimlikNo) {
            handleTCChange(data.tcKimlikNo);
          }
        }} 
      />
    </SafeAreaView>;

if (!code.includes('<LiveOcrScanner')) {
  code = code.replace(oldFooter, newFooter);
}

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
console.log('Successfully injected TC changes!');
