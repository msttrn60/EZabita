const fs = require('fs');

let content = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

const uiPattern = /<View style=\{styles\.subHeader\}><Text style=\{styles\.boldText\}>Tutanak Bilgileri<\/Text><\/View>[\s\S]*?<View style=\{styles\.subHeader\}><Text style=\{styles\.boldText\}>İşlemi Yapan Belediye Zabıta Görevlileri<\/Text><\/View>/;

const newUI = `<View style={styles.subHeader}><Text style={styles.boldText}>Kimlik ve Adres Bilgileri</Text></View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 2.8 }]}><Text style={styles.label}>Adı, Soyadı (Unvanı)</Text><TextInput style={styles.input} value={formData.sucluAdi} onChangeText={(v) => handleInputChange('sucluAdi', v)} placeholder="Giriş yapınız..." /></View>
            <View style={[styles.cell, { flex: 1.2 }]}><Text style={styles.label}>T.C. Kimlik Numarası</Text><TextInput style={styles.input} value={formData.sucluTCKN} onChangeText={(v) => handleInputChange('sucluTCKN', v)} keyboardType="numeric" maxLength={11} /></View>
            <View style={[styles.cell, { flex: 1.2 }]}><Text style={styles.label}>Vergi Numarası</Text><TextInput style={styles.input} value={formData.sucluVergiNo} onChangeText={(v) => handleInputChange('sucluVergiNo', v)} keyboardType="numeric" maxLength={10} /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Ev Adresi</Text><TextInput style={styles.input} value={formData.sucluEvAdres} onChangeText={(v) => handleInputChange('sucluEvAdres', v)} placeholder="Ev adresi giriniz..." /></View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>İş Adresi</Text><TextInput style={styles.input} value={formData.sucluIsAdres} onChangeText={(v) => handleInputChange('sucluIsAdres', v)} placeholder="İş adresi giriniz..." /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Baba Adı</Text><TextInput style={styles.input} value={formData.sucluBabaAdi} onChangeText={(v) => handleInputChange('sucluBabaAdi', v)} placeholder="Baba adı giriniz..." /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Anne Adı</Text><TextInput style={styles.input} value={formData.sucluAnneAdi} onChangeText={(v) => handleInputChange('sucluAnneAdi', v)} placeholder="Anne adı giriniz..." /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Yeri</Text><TextInput style={styles.input} value={formData.sucluDogumYeri} onChangeText={(v) => handleInputChange('sucluDogumYeri', v)} placeholder="Doğum yeri giriniz..." /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Tarihi</Text><TextInput style={styles.input} value={formData.sucluDogumTarihi} onChangeText={(v) => handleInputChange('sucluDogumTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}>
              <ChoiceDropdown
                label="Nüfusa Kayıtlı Olduğu İl"
                value={formData.sucluIl}
                placeholder="İl Seçin"
                options={iller}
                onChange={(itemValue) => {
                  handleInputChange('sucluIl', itemValue);
                  handleInputChange('sucluIlce', '');
                }}
              />
            </View>
            <View style={[styles.cell, { flex: 1 }]}>
              <ChoiceDropdown
                label="İlçe"
                value={formData.sucluIlce}
                placeholder={formData.sucluIl ? "İlçe Seç..." : "Önce İl Seçin"}
                options={formData.sucluIl ? (ilceler[formData.sucluIl] || ['Merkez']) : []}
                onChange={(itemValue) => handleInputChange('sucluIlce', itemValue)}
                disabled={!formData.sucluIl}
              />
            </View>
            <View style={[styles.cell, { flex: 1.5 }]}><Text style={styles.label}>Mahalle / Köy</Text><TextInput style={styles.input} value={formData.sucluMahalle} onChangeText={(v) => handleInputChange('sucluMahalle', v)} placeholder="Giriş yapın..." /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1.5 }]}><Text style={styles.label}>Faaliyet Konusu</Text><TextInput style={styles.input} value={formData.sucluFaaliyet} onChangeText={(v) => handleInputChange('sucluFaaliyet', v)} placeholder="Faaliyet konusu giriniz..." /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Telefon Numarası</Text><TextInput style={styles.input} value={formData.sucluTelefon} onChangeText={(v) => handleInputChange('sucluTelefon', v)} keyboardType="phone-pad" placeholder="05XX XXX XX XX" /></View>
          </View>

          <View style={styles.subHeader}><Text style={styles.boldText}>Tespit Bilgileri</Text></View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tespit Tarihi</Text><TextInput style={styles.input} value={formData.tarih} onChangeText={(v) => handleInputChange('tarih', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Tespit Saati</Text><TextInput style={styles.input} value={formData.saat} onChangeText={(v) => handleInputChange('saat', v)} placeholder="SS:DD" maxLength={5} /></View>
            <View style={[styles.cell, { flex: 2 }]}><Text style={styles.label}>Tespit Yapılan Yer</Text><TextInput style={styles.input} value={formData.yer} onChangeText={(v) => handleInputChange('yer', v)} /></View>
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>AÇIKLAMA</Text><TextInput style={[styles.input, { height: 100 }]} multiline value={formData.aciklama} onChangeText={(v) => handleInputChange('aciklama', v)} placeholder="Açıklama giriniz..."/></View>
          </View>
          
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>B.E.Y.Y. Madde</Text><TextInput style={styles.input} value={formData.kanunMaddesi} onChangeText={(v) => handleInputChange('kanunMaddesi', v)} /></View>
            <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Durum</Text><TextInput style={styles.input} value={formData.durum} onChangeText={(v) => handleInputChange('durum', v)} /></View>
          </View>

          <View style={styles.subHeader}><Text style={styles.boldText}>İşlemi Yapan Belediye Zabıta Görevlileri</Text></View>`;

if (uiPattern.test(content)) {
  content = content.replace(uiPattern, newUI);
  fs.writeFileSync('src/screens/TespitTutanagiScreen.js', content);
  console.log('UI updated successfully');
} else {
  console.log('Pattern not found!');
}
