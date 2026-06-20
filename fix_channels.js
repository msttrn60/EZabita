const fs = require('fs');
const path = require('path');

// 1. Fix MesajScreen.js
const mesajJsPath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'MesajScreen.js');
let mesajJs = fs.readFileSync(mesajJsPath, 'utf8');

const targetLine = "      prevMsgCount.current = msgs.length; // Bu satırın yeri değişti";
const correctBlock = `      prevMsgCount.current = msgs.length; // Bu satırın yeri değişti
      markAsRead(msgs); // Yeni mesajlar geldiğinde okunmamış olanları işaretle
    };

    fetchMessages();

    // Realtime Kanalı Oluşturma
    const channel = supabase
      .channel(\`public:messages:mesajscreen_\${Date.now()}\`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        console.log('Değişiklik algılandı:', payload);
        fetchMessages();
      })
      .subscribe();`;

// The broken file currently has `prevMsgCount.current = msgs.length; // Bu satırın yeri değişti\n\n    return () => {`
mesajJs = mesajJs.replace(/prevMsgCount\.current = msgs\.length; \/\/ Bu satırın yeri değişti\s*return \(\) => \{/, correctBlock + '\n\n    return () => {');

fs.writeFileSync(mesajJsPath, mesajJs, 'utf8');
console.log('MesajScreen.js fixed.');

// 2. Fix HomeScreen.js
const homeJsPath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'HomeScreen.js');
let homeJs = fs.readFileSync(homeJsPath, 'utf8');

homeJs = homeJs.replace(/\.channel\('public:messages'\)/, ".channel(`public:messages:homescreen_${Date.now()}`)");

fs.writeFileSync(homeJsPath, homeJs, 'utf8');
console.log('HomeScreen.js fixed.');
