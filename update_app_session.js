const fs = require('fs');
const path = require('path');

const appJsPath = path.join('D:', 'E-Zabıta', 'EZabita', 'App.js');
let appJs = fs.readFileSync(appJsPath, 'utf8');

// 1. Update handleLogout
const oldLogoutStart = "const handleLogout = useCallback(async (isAuto = false) => {";
const newLogout = `const handleLogout = useCallback(async (reason = 'manual') => {
    try {
      if (timerRef.current) clearTimeout(timerRef.current);
      await AsyncStorage.removeItem('currentUser');
      await AsyncStorage.removeItem('sessionToken');
      setUser(null);
      if (reason === 'auto') {
        Alert.alert("Oturum Kapatıldı", "Uzun süre işlem yapmadığınız için güvenliğiniz amacıyla oturumunuz otomatik olarak sonlandırıldı.");
      } else if (reason === 'duplicate_session') {
        Alert.alert("Oturum Kapatıldı", "Hesabınıza başka bir cihazdan giriş yapıldığı için bu cihazdaki oturumunuz sonlandırıldı.");
      }
    } catch (e) {
      console.error("Çıkış yapılırken hata oluştu:", e);
    }
  }, []);`;

// Replace handleLogout entirely
appJs = appJs.replace(/const handleLogout = useCallback\(async \(isAuto = false\) => \{[\s\S]*?\}, \[\]\);/, newLogout);
appJs = appJs.replace(/handleLogout\(true\)/g, "handleLogout('auto')"); // Update calls to handleLogout(true)

// 2. Update handleLogin
const oldHandleLoginStart = `setUser(normalizedUser);
      await AsyncStorage.setItem('currentUser', JSON.stringify(foundUser));`;

const newHandleLoginLogic = `const newToken = Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);
      try {
        await supabase.from('users').update({ session_token: newToken }).eq('username', foundUser.username);
      } catch (e) {
        console.error("Oturum token kaydedilemedi", e);
      }
      await AsyncStorage.setItem('sessionToken', newToken);
      await AsyncStorage.setItem('currentUser', JSON.stringify(foundUser));
      setUser(normalizedUser);`;

appJs = appJs.replace(`setUser(normalizedUser);\n      await AsyncStorage.setItem('currentUser', JSON.stringify(foundUser));`, newHandleLoginLogic);
// Also search for similar if formatting varies
if (!appJs.includes(newHandleLoginLogic)) {
   appJs = appJs.replace(/setUser\(normalizedUser\);\s+await AsyncStorage\.setItem\('currentUser',\s*JSON\.stringify\(foundUser\)\);/, newHandleLoginLogic);
}

// 3. Update fetchUsers
const fetchUsersRegex = /(const fetchUsers = async \(\) => \{[\s\S]*?)(setAllUsers\(finalUsers\);\s*\n\s*\})/;

const checkSessionLogic = `
        const storedUserStr = await AsyncStorage.getItem('currentUser');
        if (storedUserStr) {
           try {
             const storedUser = JSON.parse(storedUserStr);
             const currentSessionToken = await AsyncStorage.getItem('sessionToken');
             const me = normalizedData.find(u => u.username === storedUser.username);
             if (me && me.session_token && currentSessionToken && me.session_token !== currentSessionToken) {
                // Token uyuşmuyor, başkası girmiş.
                handleLogout('duplicate_session');
             }
           } catch(e) {}
        }
`;

appJs = appJs.replace(fetchUsersRegex, `$1${checkSessionLogic}\n        $2`);

fs.writeFileSync(appJsPath, appJs, 'utf8');
console.log("App.js modifications applied.");
