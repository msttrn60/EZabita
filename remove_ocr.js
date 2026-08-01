const fs = require('fs');

function removeOcr(file) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Remove import
  content = content.replace(/import LiveOcrScanner from '[^']+';?\n?/g, '');
  
  // Remove component usage (with or without braces)
  content = content.replace(/<LiveOcrScanner[^>]*\/>/g, '');
  content = content.replace(/\{scannerVisible\s*&&\s*\(\s*\)\}/g, ''); // cleanup empty condition if any
  content = content.replace(/\{scannerVisible\s*&&\s*\}\}/g, ''); 
  
  fs.writeFileSync(file, content, 'utf8');
  console.log('Cleaned', file);
}

removeOcr('src/screens/TespitTutanagiScreen.js');
removeOcr('src/screens/IdariYaptirimKararTutanagiScreen.js');
