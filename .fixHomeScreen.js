const fs = require('fs');
let code = fs.readFileSync('src/screens/HomeScreen.js', 'utf8');

const oldFetch = `      const fetchNotifications = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.username)
            .order('created_at', { ascending: false })
            .limit(50);
          if (!error && data && isMounted) {
            setNotifications(data);
          }
        } catch (e) { console.log('Bildirimler çekilemedi', e); }
      };`;

const newFetch = `      const fetchNotifications = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('*')
            .eq('turu', 'Bildirim')
            .order('eklenme_tarihi', { ascending: false })
            .limit(50);
            
          if (!error && data && isMounted) {
            const mappedData = data.map(item => {
              const detaylar = item.detaylar || {};
              const okuyanlar = detaylar.okuyanlar || [];
              const is_read = okuyanlar.includes(user.username);
              
              return {
                id: item.id,
                title: detaylar.baslik || 'Sistem Bildirimi',
                message: detaylar.mesaj || '',
                created_at: item.eklenme_tarihi,
                is_read: is_read,
                type: 'sistem_bildirim',
                raw_detaylar: detaylar
              };
            });
            setNotifications(mappedData);
          }
        } catch (e) { console.log('Bildirimler çekilemedi', e); }
      };`;

code = code.replace(oldFetch, newFetch);

const oldSub = `      const notifSub = supabase
        .channel(\`public:notifications:\${user?.username}\`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: \`user_id=eq.\${user?.username}\` }, fetchNotifications)
        .subscribe();`;

const newSub = `      const notifSub = supabase
        .channel(\`public:tutanaklar_bildirim:\${user?.username}\`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar', filter: \`turu=eq.Bildirim\` }, fetchNotifications)
        .subscribe();`;

code = code.replace(oldSub, newSub);

const oldClick = `  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
    }
    setNotificationsModalVisible(false);
    if (notif.type === 'sikayet') navigation.navigate('Sikayet');
    else if (notif.type === 'mesaj') navigation.navigate('Mesaj');
    else if (notif.type === 'ihtarname') navigation.navigate('Takip');
  };`;

const newClick = `  const handleNotificationClick = async (notif) => {
    if (!notif.is_read && notif.type === 'sistem_bildirim') {
      const updatedOkuyanlar = [...(notif.raw_detaylar.okuyanlar || []), user.username];
      const newDetaylar = { ...notif.raw_detaylar, okuyanlar: updatedOkuyanlar };
      
      await supabase.from('tutanaklar').update({ detaylar: newDetaylar }).eq('id', notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true, raw_detaylar: newDetaylar } : n));
    }
    
    setNotificationsModalVisible(false);
    
    if (notif.type === 'sistem_bildirim') {
      import('react-native').then(({ Alert }) => {
        Alert.alert(notif.title, notif.message);
      });
    } else if (notif.type === 'sikayet') {
      navigation.navigate('Sikayet');
    } else if (notif.type === 'mesaj') {
      navigation.navigate('Mesaj');
    } else if (notif.type === 'ihtarname') {
      navigation.navigate('Takip');
    }
  };`;

code = code.replace(oldClick, newClick);

fs.writeFileSync('src/screens/HomeScreen.js', code);
console.log('HomeScreen fixed');
