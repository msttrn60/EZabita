const fs = require('fs');
let code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

// Replace headers in PDF HTML
code = code.replace(/ÝDARÝ YAPTIRIM KARARINI VEREN BELEDÝYE ZABITA GÖREVLÝLERÝ/g, 'TESPÝT EDEN BELEDÝYE ZABITA GÖREVLÝLERÝ');
code = code.replace(/ÝDARÝ YAPTIRIM KARARINI TEBLÝÐ EDEN BELEDÝYE ZABITA GÖREVLÝLERÝ/g, 'HAZIR BULUNAN BELEDÝYE ZABITA GÖREVLÝLERÝ');
code = code.replace(/idari yaptýrým kararý gereði hazýrlanan iþbu tutanak/g, 'tespit gereði hazýrlanan iþbu tutanak');

// Replace headers in JSX
code = code.replace(/Ýdari Yaptýrým Uygulanan Þahsýn Ýmzasý/g, 'Hakkýnda Tespit Yapýlan Þahsýn Ýmzasý');

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
