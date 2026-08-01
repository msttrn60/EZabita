const fs = require('fs');

let content = fs.readFileSync('src/screens/SikayetOlusturScreen.js', 'utf8').replace(/\r\n/g, '\n');

const target = `      // Bildirim Ekle
      if (selectedUser) {
        try {
          await supabase.from('notifications').insert([{
            user_id: selectedUser,
            title: 'Yeni Şikayet Yönlendirildi',
            message: \`Size yeni bir şikayet yönlendirildi. Konu: \${konu || 'Belirtilmemiş'}\`,
            type: 'sikayet',
            sender_user: user?.username || 'Sistem'
          }]);
        } catch (e) { console.log('Bildirim eklenemedi:', e); }
      }`.replace(/\r\n/g, '\n');

const replacement = `      // Bildirim Ekle
      if (selectedUser) {
        try {
          await supabase.from('tutanaklar').insert([{
            turu: 'Bildirim',
            ekleyen_kullanici: user?.username || 'Sistem',
            yazan_kullanici: user?.username || 'Sistem',
            detaylar: {
              baslik: 'Yeni Şikayet Yönlendirildi',
              mesaj: \`Size yeni bir şikayet yönlendirildi. Konu: \${konu || 'Belirtilmemiş'}\`,
              saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
              gonderen: user?.username || 'Sistem',
              okuyanlar: [],
              alici_kullanici: selectedUser
            }
          }]);
        } catch (e) { console.log('Bildirim eklenemedi:', e); }
      }`;

if(content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/screens/SikayetOlusturScreen.js', content);
  console.log('SikayetOlusturScreen patched.');
} else {
  console.log('Could not find target in SikayetOlusturScreen');
}
