const fs = require('fs');
let code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

// 1. Add import
if (!code.includes('fetchPastDataByTC')) {
    code = code.replace(/import { supabase } from '\.\.\/config\/supabase';/, "import { fetchPastDataByTC } from '../utils/pastDataHelper';\nimport { supabase } from '../config/supabase';");
}

// 2. Add handleTCSorgula function
if (!code.includes('const handleTCSorgula = async () => {')) {
    const handleTCCode = 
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
        evAdresi: pastData.evAdresi || pastData.sucluEvAdresi || pastData.sucluAdres || prev.evAdresi,
        isAdresi: pastData.isAdresi || pastData.sucluIsAdres || prev.isAdresi,
        babaAdi: pastData.babaAdi || pastData.sucluBabaAdi || prev.babaAdi,
        anneAdi: pastData.anneAdi || prev.anneAdi,
        dogumYeri: pastData.dogumYeri || pastData.sucluDogumYeri || prev.dogumYeri,
        dogumTarihi: pastData.dogumTarihi || pastData.sucluDogumTarihi || prev.dogumTarihi,
        telefon: pastData.telefon || pastData.sucluTelefon || prev.telefon,
        il: pastData.il || pastData.sucluIl || prev.il,
        ilce: pastData.ilce || pastData.sucluIlce || prev.ilce,
        mahalle: pastData.mahalle || pastData.sucluMahalle || prev.mahalle,
      }));
      Alert.alert('Bilgi', 'Kiþi bilgileri veritabanýndan baþarýyla çekildi.');
    } else {
      Alert.alert('Bilgi', 'Bu T.C. Kimlik numarasýna ait geçmiþ kayýt bulunamadý.');
    }
  };
;
    code = code.replace(/const sonSeriNoGetir = useCallback\(async \(\) => {/, handleTCCode + "\n  const sonSeriNoGetir = useCallback(async () => {");
}

// 3. Add UI component for TC Search
if (!code.includes('T.C. Kimlik Numarasý Sorgula')) {
    const uiCode = 
          {/* T.C. Kimlik No Sorgulama Alaný */}
          <View style={{ backgroundColor: '#e3f2fd', padding: 15, borderRadius: 8, marginBottom: 15 }}>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1565c0', marginBottom: 10 }}>Hýzlý Doldur</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextInput 
                style={[s.input, { flex: 1, marginBottom: 0, marginRight: 10, borderColor: '#90caf9', borderWidth: 1 }]} 
                placeholder="T.C. Kimlik Numarasý" 
                value={formData.tcKimlikNo} 
                onChangeText={v => set('tcKimlikNo', v)} 
                keyboardType="numeric" 
                maxLength={11} 
              />
              <TouchableOpacity 
                style={{ backgroundColor: '#1976d2', padding: 12, borderRadius: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }} 
                onPress={handleTCSorgula}
              >
                <MaterialCommunityIcons name="magnify" size={20} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: 'bold', marginLeft: 5 }}>Sorgula</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12, color: '#555', marginTop: 8 }}>T.C. Kimlik Numarasý ile veritabanýnda arama yaparak bilgileri otomatik doldurabilirsiniz.</Text>
          </View>
;
    // We will place this UI right after the "Haber Verme" section if it exists, or just inside the first block of the ScrollView.
    // In bunabak/TespitTutanagiScreen.js, the scroll view has something like <View style={s.card}> or <Text style={s.sectionTitle}>MUHATABIN BÝLGÝLERÝ</Text>
    // Let's replace <Text style={s.sectionTitle}>MUHATABIN BÝLGÝLERÝ</Text> with the new UI + the section title.
    if(code.includes('<Text style={s.sectionTitle}>MUHATABIN BÝLGÝLERÝ</Text>')) {
        code = code.replace(/<Text style=\{s\.sectionTitle\}>MUHATABIN BÝLGÝLERÝ<\/Text>/, uiCode + '\n          <Text style={s.sectionTitle}>MUHATABIN BÝLGÝLERÝ</Text>');
    } else if (code.includes('<Text style={s.sectionTitle}>TUTANAÐIN TANZÝM EDÝLDÝÐÝ KÝÞÝ</Text>')) {
        code = code.replace(/<Text style=\{s\.sectionTitle\}>TUTANAÐIN TANZÝM EDÝLDÝÐÝ KÝÞÝ<\/Text>/, uiCode + '\n          <Text style={s.sectionTitle}>TUTANAÐIN TANZÝM EDÝLDÝÐÝ KÝÞÝ</Text>');
    } else {
        // Just place it after the first <View style={s.card}> inside ScrollView
        code = code.replace(/<View style=\{s\.card\}>/, "<View style={s.card}>\n" + uiCode);
    }
}

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
console.log('Done injecting TC Sorgula!');
