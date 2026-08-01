const fs = require('fs');

let content = fs.readFileSync('src/screens/SikayetDetayScreen.js', 'utf8').replace(/\r\n/g, '\n');

const target = `      // Eğer kullanıcı not girdiyse veya resim eklediyse durum otomatik "Tamamlandı" olsun
      if (kullaniciNotu.trim().length > 0 || tamamlandiResmi) {
        finalStatus = 'Tamamlandı';
      }

      if (finalStatus === 'Tamamlandı') {
        let { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        if (locationStatus === 'granted') {
          try {
            let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            locationData = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude
            };
          } catch (locErr) {
            console.log("Konum alınamadı: ", locErr);
          }
        }
      }`.replace(/\r\n/g, '\n');

const replacement = `      // Eğer kullanıcı not girdiyse veya resim eklediyse durum otomatik "Tamamlandı" olsun
      if (kullaniciNotu.trim().length > 0 || tamamlandiResmi) {
        finalStatus = 'Tamamlandı';
      }

      if (finalStatus === 'Tamamlandı') {
        if (!kullaniciNotu.trim() || !tamamlandiResmi) {
          Alert.alert('Zorunlu Alan', 'Şikayeti kapatmak için lütfen açıklama (Personel Notu) girin ve işlem sonucu resmi ekleyin.');
          setLoading(false);
          return;
        }

        let { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        if (locationStatus === 'granted') {
          try {
            let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            locationData = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude
            };
          } catch (locErr) {
            console.log("Konum alınamadı: ", locErr);
          }
        } else {
          Alert.alert('Konum İzni Gerekli', 'Şikayeti kapatmak ve haritada işaretlemek için konum izni vermeniz gerekmektedir.');
          setLoading(false);
          return;
        }
      }`;

if(content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/screens/SikayetDetayScreen.js', content);
  console.log('SikayetDetayScreen patched.');
} else {
  console.log('STILL Could not find target in SikayetDetayScreen');
}
