const fs = require('fs');
let content = fs.readFileSync('d:\\\\E-Zabıta\\\\EZabita\\\\src\\\\screens\\\\IdariYaptirimKararTutanagiScreen.js', 'utf-8');
const startIdx = content.indexOf('<Text style={styles.boldText}>Uygulanan Yaptırımlar</Text>');
if(startIdx !== -1){
  const rowStart = content.lastIndexOf('<View style={styles.row}>', startIdx);
  const rowEnd = content.indexOf('{/* 9. Tebliğ Şerhi */}', rowStart);
  if(rowEnd !== -1) {
    const replaceStrFile = fs.readFileSync('d:\\\\E-Zabıta\\\\EZabita\\\\fix_layout3.js', 'utf-8');
    const replaceStr = replaceStrFile.match(/const replaceStr = \\`([\\s\\S]*?)\\`;/)[1];
    const newContent = content.substring(0, rowStart) + replaceStr + '\\r\\n\\r\\n            ' + content.substring(rowEnd);
    fs.writeFileSync('d:\\\\E-Zabıta\\\\EZabita\\\\src\\\\screens\\\\IdariYaptirimKararTutanagiScreen.js', newContent, 'utf-8');
    console.log('Replaced by finding 9. Tebliğ');
  } else {
    console.log('9 not found');
  }
} else {
  console.log('start not found');
}
