const fs = require('fs');
let code = fs.readFileSync('src/screens/IdariYaptirimKararTutanagiScreen.js', 'utf8');

// Replace class/function name
code = code.replace(/IdariYaptirimKararTutanagiScreen/g, 'TespitTutanagiScreen');

// Replace Title
code = code.replace(/ÝDARÝ YAPTIRIM KARAR TUTANAÐI/g, 'TESPÝT TUTANAÐI');
code = code.replace(/'Ýdari Yaptýrým Karar Tutanaðý'/g, "'Tespit Tutanaðý'");
code = code.replace(/idari_yaptirim_karar_tutanagi/g, 'tespit_tutanagi');

// Remove Kabahatli, replace with Muhatap
code = code.replace(/HAKKINDA ÝDARÝ YAPTIRIM KARARI VERÝLEN/g, 'HAKKINDA TESPÝT YAPILAN (MUHATAP)');
code = code.replace(/HAKKINDA ÝDARÝ YAPTIRIM/g, 'HAKKINDA TESPÝT');

// Change PDF filename prefix
code = code.replace(/IdariYaptirim_/g, 'Tespit_');

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', code, 'utf8');
