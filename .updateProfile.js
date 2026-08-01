const fs = require('fs');
let code = fs.readFileSync('src/screens/UserProfileScreen.js', 'utf8');

// Add newPassword state to profile
code = code.replace(/tc_no: '',/g, "tc_no: '',\n    new_password: '',");

// Update save logic
const saveLogicStart = code.indexOf('          clothing_sizes: profile.clothing_sizes');
const saveLogicEnd = code.indexOf("          .eq('username', profile.username);", saveLogicStart);

const newSaveLogic = `          clothing_sizes: profile.clothing_sizes,
          ...(profile.new_password ? { password: profile.new_password } : {})
        }`;

if (saveLogicStart !== -1 && saveLogicEnd !== -1) {
  code = code.substring(0, saveLogicStart) + newSaveLogic + code.substring(saveLogicEnd);
}

// Add input field in UI
const uiHook = `        {/* Şifre Değiştirme */}`;
if (!code.includes(uiHook)) {
  const tcknIndex = code.indexOf('<Text style={styles.inputLabel}>T.C. Kimlik No</Text>');
  const inputHTML = `
        {/* Şifre Değiştirme */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</Text>
          <TextInput
            style={styles.input}
            value={profile.new_password}
            onChangeText={(text) => setProfile({ ...profile, new_password: text })}
            placeholder="Yeni şifrenizi girin..."
            secureTextEntry
          />
        </View>

        <Text style={styles.inputLabel}>T.C. Kimlik No</Text>`;
  
  if (tcknIndex !== -1) {
    code = code.replace('<Text style={styles.inputLabel}>T.C. Kimlik No</Text>', inputHTML);
  }
}

fs.writeFileSync('src/screens/UserProfileScreen.js', code);
console.log("SUCCESS");
