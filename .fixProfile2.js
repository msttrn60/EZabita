const fs = require('fs');
let code = fs.readFileSync('src/screens/UserProfileScreen.js', 'utf8');

// 1. Add states
code = code.replace(
  /tc_no: '',\n    baba_adi: '',/g,
  "tc_no: '',\n    baba_adi: '',\n    new_password: '',\n    permissions: {},"
);

// 2. Fetch logic update
code = code.replace(
  /clothing_sizes: data\.clothing_sizes \|\| \{\}/g,
  "clothing_sizes: data.permissions?.clothing_sizes || {}, permissions: data.permissions || {}"
);

// 3. Save logic update
const oldSaveLogic = `          tc_no: profile.tc_no,
          baba_adi: profile.baba_adi,
          profile_picture: profile.profile_picture,
          clothing_sizes: profile.clothing_sizes
        })
        .eq('username', profile.username);`;

const newSaveLogic = `          tc_no: profile.tc_no,
          baba_adi: profile.baba_adi,
          profile_picture: profile.profile_picture,
          permissions: {
            ...(profile.permissions || {}),
            clothing_sizes: profile.clothing_sizes
          },
          ...(profile.new_password ? { password: profile.new_password } : {})
        })
        .eq('username', profile.username);`;

code = code.replace(oldSaveLogic, newSaveLogic);

// 4. UI for Password
const uiHook = `{/* Şifre Değiştirme */}`;
if (!code.includes(uiHook)) {
  const tcknIndex = code.indexOf('<Text style={styles.label}>TC Kimlik No</Text>');
  const inputHTML = `
        {/* Şifre Değiştirme */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</Text>
          <TextInput
            style={styles.input}
            value={profile.new_password}
            onChangeText={(text) => setProfile({ ...profile, new_password: text })}
            placeholder="Yeni şifrenizi girin..."
            secureTextEntry
          />
        </View>

        <Text style={styles.label}>TC Kimlik No</Text>`;
  
  if (tcknIndex !== -1) {
    code = code.replace('<Text style={styles.label}>TC Kimlik No</Text>', inputHTML);
  }
}

fs.writeFileSync('src/screens/UserProfileScreen.js', code);
console.log('SUCCESS');
