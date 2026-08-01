const fs = require('fs');
const path = require('path');
const files = [
  'AdminHomeScreen.js',
  'BelediyeUcretTarifesiYazdirScreen.js',
  'LoginScreen.js',
  'ResimGoruntulemeScreen.js',
  'UserManagementScreen.js',
  'YazilanCezalarScreen.js',
  'YoneticiGirisScreen.js',
  'YonetmelikEkleScreen.js'
];
files.forEach(f => {
  const fp = path.join('src/screens', f);
  let code = fs.readFileSync(fp, 'utf8');
  if(!code.includes("import { useTheme }")) {
    code = "import { useTheme } from '../context/ThemeContext';\n" + code;
    fs.writeFileSync(fp, code);
    console.log("Fixed: " + f);
  }
});
