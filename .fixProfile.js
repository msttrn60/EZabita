const fs = require('fs');
let code = fs.readFileSync('src/screens/UserProfileScreen.js', 'utf8');

// 1. Add new_password to profile state
code = code.replace(/tc_no: '',/g, "tc_no: '',\n    new_password: '',");

// 2. Fetch using permissions column instead of clothing_sizes
code = code.replace(
  /const \{ data, error \} = await supabase\.from\('users'\)\.select\('\*, clothing_sizes'\)\.eq\('username', user\.username\)\.single\(\);/g,
  `const { data, error } = await supabase.from('users').select('*, permissions').eq('username', user.username).single();`
);

// 3. Set clothing_sizes from permissions on load
code = code.replace(
  /clothing_sizes: data\.clothing_sizes \|\| \{\}/g,
  `clothing_sizes: data.permissions?.clothing_sizes || {}`
);

// 4. Save logic: don't save to clothing_sizes column, save to permissions, and update password if provided
const oldSaveLogic = `          profile_picture: profile.profile_picture,
          clothing_sizes: profile.clothing_sizes
        })
        .eq('username', profile.username);`;

const newSaveLogic = `          profile_picture: profile.profile_picture,
          permissions: {
            ...(data && data.permissions ? data.permissions : {}),
            clothing_sizes: profile.clothing_sizes
          },
          ...(profile.new_password ? { password: profile.new_password } : {})
        })
        .eq('username', profile.username);`;

code = code.replace(oldSaveLogic, newSaveLogic);

// 5. Add UI for Password Change
const uiHook = `{/* Şifre Değiştirme */}`;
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
console.log('SUCCESS UserProfileScreen.js');
