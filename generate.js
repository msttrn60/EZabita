const fs = require('fs');
const data = require('turkey-location-data');
const provs = data.getAllProvinces();
const iller = provs.map(p => p.name).sort((a,b)=>a.localeCompare(b,'tr'));
const ilceler = {};
iller.forEach(p => {
  ilceler[p] = data.getDistrictsByProvinceName(p).map(d => d.name).sort((a,b)=>a.localeCompare(b,'tr'));
});
const content = `export const iller = ${JSON.stringify(iller, null, 2)};\n\nexport const ilceler = ${JSON.stringify(ilceler, null, 2)};\n`;
fs.writeFileSync('src/utils/iller-ilceler.js', content);
