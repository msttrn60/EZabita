const fs = require('fs');
const path = 'd:\\E-Zabıta\\EZabita\\src\\screens\\UserManagementScreen.js';
let text = fs.readFileSync(path, 'utf8');
text = text.replace(/Ä±/g, 'ı')
           .replace(/Ã¶/g, 'ö')
           .replace(/Ã¼/g, 'ü')
           .replace(/ÄŸ/g, 'ğ')
           .replace(/ÅŸ/g, 'ş')
           .replace(/Ä°/g, 'İ')
           .replace(/Ã§/g, 'ç')
           .replace(/Åž/g, 'Ş')
           .replace(/Ã–/g, 'Ö')
           .replace(/Ãœ/g, 'Ü')
           .replace(/Ã‡/g, 'Ç')
           .replace(/Äž/g, 'Ğ')
           .replace(/âœ“/g, '✓');
fs.writeFileSync(path, text, 'utf8');
console.log('Fixed');
