const fs = require('fs');
let code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

// Fix Supabase insert type
code = code.replace(/turu: 'Ýdari Yaptýrým Karar Tutanaðý'/g, "turu: 'Tespit Tutanaðý'");
code = code.replace(/turu', 'Ýdari Yaptýrým Karar Tutanaðý'/g, "turu', 'Tespit Tutanaðý'");
code = code.replace(/ÝDARÝ YAPTIRIM KARAR TUTANAÐI/g, "TESPÝT TUTANAÐI");
code = code.replace(/idari yaptýrým kararý/g, "tespit");
code = code.replace(/Ýdari Yaptýrým Kararý/g, "Tespit Tutanaðý");
code = code.replace(/ÝDARÝ YAPTIRIM KARARINI/g, "TESPÝTÝ");
code = code.replace(/Ýdari Yaptýrým Uygulanan Þahsýn Ýmzasý/g, "Tespit Edilen Þahsýn Ýmzasý");

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
