const fs = require('fs');
let code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

// Replace state variables in emptyForm
code = code.replace(/islemTuru: 'Kabahat',/g, '');
code = code.replace(/kabahatFiili: '',/g, "tespitKonusu: '',\n      tespitDetay: '',");
code = code.replace(/deliller: '',/g, "durum: '',");
code = code.replace(/idariYaptirimKarari: '',/g, "aciklama: '',");
code = code.replace(/idariParaCezasi: '',/g, '');

// Replace UI blocks
code = code.replace(/KABAHAT FÝÝLÝ/g, 'TESPÝT KONUSU');
code = code.replace(/formData\.kabahatFiili/g, 'formData.tespitKonusu');
code = code.replace(/'kabahatFiili'/g, "'tespitKonusu'");
code = code.replace(/placeholder="Ýþlenen kabahat fiilini yazýnýz"/g, 'placeholder="Tespit konusu"');

code = code.replace(/ELDE EDÝLEN DELÝLLER/g, 'TESPÝT DETAYI');
code = code.replace(/formData\.deliller/g, 'formData.tespitDetay');
code = code.replace(/'deliller'/g, "'tespitDetay'");
code = code.replace(/placeholder="Örn: Fotoðraf, video, þahit beyaný..."/g, 'placeholder="Tespit detaylarýný yazýnýz"');

code = code.replace(/ÝDARÝ YAPTIRIM KARARI VE MÝKTARI/g, 'DURUM VE AÇIKLAMA');
code = code.replace(/formData\.idariYaptirimKarari/g, 'formData.durum');
code = code.replace(/'idariYaptirimKarari'/g, "'durum'");
code = code.replace(/placeholder="Örn: 5326 Sayýlý Kanun gereði..."/g, 'placeholder="Durum..."');

code = code.replace(/ÝDARÝ PARA CEZASI \(TL\)/g, 'AÇIKLAMA');
code = code.replace(/formData\.idariParaCezasi/g, 'formData.aciklama');
code = code.replace(/'idariParaCezasi'/g, "'aciklama'");
code = code.replace(/placeholder="Örn: 1500"/g, 'placeholder="Açýklama..."');

// Fix the PDF HTML template
code = code.replace(/KABAHAT FÝÝLÝ/g, 'TESPÝT KONUSU');
code = code.replace(/ELDE EDÝLEN DELÝLLER/g, 'TESPÝT DETAYI');
code = code.replace(/ÝDARÝ YAPTIRIM KARARI/g, 'DURUM');
code = code.replace(/ÝDARÝ PARA CEZASI/g, 'AÇIKLAMA');

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
