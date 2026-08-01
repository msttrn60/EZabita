const fs = require('fs');
let content = fs.readFileSync('d:\\E-Zabıta\\EZabita\\fix_layout2.js', 'utf-8');
content = content.replace(/\\\\'center\\\\'/g, "'center'");
fs.writeFileSync('d:\\E-Zabıta\\EZabita\\fix_layout2.js', content);
