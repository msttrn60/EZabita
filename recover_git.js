const fs = require('fs');
const path = require('path');

const lostFoundDir = 'D:\\E-Zabıta\\EZabita\\.git\\lost-found\\other';

if (fs.existsSync(lostFoundDir)) {
  const files = fs.readdirSync(lostFoundDir);
  let bestFile = null;
  let maxLines = 0;
  
  for (const file of files) {
    const filePath = path.join(lostFoundDir, file);
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('İhtarname') && content.includes('import React') && content.includes('Alert')) {
            const lines = content.split('\n').length;
            if (lines > 800 && lines > maxLines) {
                maxLines = lines;
                bestFile = filePath;
            }
        }
    } catch (e) {}
  }
  
  if (bestFile) {
     fs.copyFileSync(bestFile, 'D:\\E-Zabıta\\EZabita\\src\\screens\\IhtarnameScreen.js');
     console.log(`Recovered from git lost-found: ${bestFile} with ${maxLines} lines`);
  } else {
     console.log('Not found in git lost-found either.');
  }
} else {
  console.log('lost-found dir not found');
}
