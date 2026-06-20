const fs = require('fs');
const path = require('path');

const targetPath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\IdariYaptirimKararTutanagiScreen.js';
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Add kullanicilar state if not exists
if (!content.includes('const [kullanicilar, setKullanicilar] = useState([]);')) {
  content = content.replace(
    "const [yukleniyor, setYukleniyor] = useState(false);",
    "const [yukleniyor, setYukleniyor] = useState(false);\n  const [kullanicilar, setKullanicilar] = useState([]);"
  );
}

// 2. Add fetchUsers useEffect
const useEffectStr = `
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await supabase.from('users').select('*');
        if (data) setKullanicilar(data);
      } catch (err) {}
    };
    fetchUsers();
  }, []);
`;
if (!content.includes('const fetchUsers = async () => {')) {
  content = content.replace(
    "const sonSeriNoGetir = useCallback(async () => {",
    useEffectStr + "\n  const sonSeriNoGetir = useCallback(async () => {"
  );
}

// 3. Update buildZabitaRows loop to 4
content = content.replace(
  "const buildZabitaRows = (prefix) => [1, 2].map(i => {",
  "const buildZabitaRows = (prefix) => [1, 2, 3, 4].map(i => {"
);

// 4. Update initial state formData
if (!content.includes('zabita3_ad:')) {
  content = content.replace(
    "zabita2_ad: '', // Yeni eklendi",
    "zabita2_ad: '',\n    zabita3_ad: '',\n    zabita4_ad: '',"
  );
  content = content.replace(
    "teblig_zabita2_ad: '', // Yeni",
    "teblig_zabita2_ad: '',\n    teblig_zabita3_ad: '',\n    teblig_zabita4_ad: '',"
  );
}

// 5. Update useFocusEffect formData resets
if (!content.includes('zabita3_ad: recordToEdit.detaylar?.zabita3_ad')) {
  content = content.replace(
    "zabita2_ad: recordToEdit.detaylar?.zabita2_ad || '',",
    "zabita2_ad: recordToEdit.detaylar?.zabita2_ad || '',\n          zabita3_ad: recordToEdit.detaylar?.zabita3_ad || '',\n          zabita4_ad: recordToEdit.detaylar?.zabita4_ad || '',"
  );
  content = content.replace(
    "teblig_zabita2_ad: recordToEdit.detaylar?.teblig_zabita2_ad || '',",
    "teblig_zabita2_ad: recordToEdit.detaylar?.teblig_zabita2_ad || '',\n          teblig_zabita3_ad: recordToEdit.detaylar?.teblig_zabita3_ad || '',\n          teblig_zabita4_ad: recordToEdit.detaylar?.teblig_zabita4_ad || '',"
  );
  content = content.replace(
    "zabita2_ad: '', // Boş bırak",
    "zabita2_ad: '',\n          zabita3_ad: '',\n          zabita4_ad: '',"
  );
  content = content.replace(
    "teblig_zabita2_ad: '',",
    "teblig_zabita2_ad: '',\n          teblig_zabita3_ad: '',\n          teblig_zabita4_ad: '',"
  );
}

// 6. Update UI Maps
content = content.replace(
  "// III. İDARİ YAPTIRIM KARARINI VEREN BELEDİYE ZABITA GÖREVLİLERİ",
  ""
);
content = content.replace(
  "{[1, 2].map((i) => (",
  "{[1, 2, 3, 4].map((i) => ("
);
content = content.replace(
  "{[1, 2].map((i) => (", // For teblig
  "{[1, 2, 3, 4].map((i) => ("
);

// We need to specifically target the TextInput for "Adı Soyadı" inside the III. mapping
const newAdSoyadZabita = `
                {i === 1 ? (
                  <TextInput style={[styles.input, styles.disabledInput]} value={formData[\`zabita\${i}_ad\`]} editable={false} />
                ) : (
                  <View style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, height: 35, overflow: 'hidden' }}>
                    <Picker
                      selectedValue={formData[\`zabita\${i}_ad\`]}
                      style={{ height: 35, width: '100%', color: formData[\`zabita\${i}_ad\`] ? '#000' : '#999', backgroundColor: 'transparent' }}
                      onValueChange={(val) => {
                        if (val) {
                          const secilen = kullanicilar.find(u => u.first_name + ' ' + u.last_name === val);
                          if (secilen) {
                            setFormData(prev => ({
                              ...prev,
                              [\`zabita\${i}_ad\`]: val,
                              [\`zabita\${i}_rutbe\`]: secilen.rank || '',
                              [\`zabita\${i}_sicil\`]: secilen.sicil || ''
                            }));
                          }
                        } else {
                          setFormData(prev => ({ ...prev, [\`zabita\${i}_ad\`]: '', [\`zabita\${i}_rutbe\`]: '', [\`zabita\${i}_sicil\`]: '' }));
                        }
                      }}
                    >
                      <Picker.Item label="Seçiniz..." value="" color="#999" />
                      {kullanicilar.map(k => (
                        <Picker.Item key={k.id} label={k.first_name + ' ' + k.last_name} value={k.first_name + ' ' + k.last_name} color="#000" />
                      ))}
                    </Picker>
                  </View>
                )}`;

content = content.replace(
  /<TextInput style=\{\[styles\.input, i === 1 && styles\.disabledInput\]\} value=\{formData\[\`zabita\$\{i\}_ad\`\]\} onChangeText=\{\(v\) => handleInputChange\(\`zabita\$\{i\}_ad\`, v\)\} editable=\{i !== 1\} \/>/g,
  newAdSoyadZabita
);

const newAdSoyadTeblig = `
                {i === 1 ? (
                  <TextInput style={[styles.input, styles.disabledInput]} value={formData[\`teblig_zabita\${i}_ad\`]} editable={false} />
                ) : (
                  <View style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, height: 35, overflow: 'hidden' }}>
                    <Picker
                      selectedValue={formData[\`teblig_zabita\${i}_ad\`]}
                      style={{ height: 35, width: '100%', color: formData[\`teblig_zabita\${i}_ad\`] ? '#000' : '#999', backgroundColor: 'transparent' }}
                      onValueChange={(val) => {
                        if (val) {
                          const secilen = kullanicilar.find(u => u.first_name + ' ' + u.last_name === val);
                          if (secilen) {
                            setFormData(prev => ({
                              ...prev,
                              [\`teblig_zabita\${i}_ad\`]: val,
                              [\`teblig_zabita\${i}_rutbe\`]: secilen.rank || '',
                              [\`teblig_zabita\${i}_sicil\`]: secilen.sicil || ''
                            }));
                          }
                        } else {
                          setFormData(prev => ({ ...prev, [\`teblig_zabita\${i}_ad\`]: '', [\`teblig_zabita\${i}_rutbe\`]: '', [\`teblig_zabita\${i}_sicil\`]: '' }));
                        }
                      }}
                    >
                      <Picker.Item label="Seçiniz..." value="" color="#999" />
                      {kullanicilar.map(k => (
                        <Picker.Item key={k.id} label={k.first_name + ' ' + k.last_name} value={k.first_name + ' ' + k.last_name} color="#000" />
                      ))}
                    </Picker>
                  </View>
                )}`;

content = content.replace(
  /<TextInput style=\{\[styles\.input, i === 1 && styles\.disabledInput\]\} value=\{formData\[\`teblig_zabita\$\{i\}_ad\`\]\} onChangeText=\{\(v\) => handleInputChange\(\`teblig_zabita\$\{i\}_ad\`, v\)\} editable=\{i !== 1\} \/>/g,
  newAdSoyadTeblig
);

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Fixed zabita rows fields to 4 users and added dropdown!');
