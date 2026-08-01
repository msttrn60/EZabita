const fs = require('fs');
const path = require('path');

const historyDir = 'C:\\Users\\Mesutt\\AppData\\Roaming\\Code\\User\\History';

const folders = fs.readdirSync(historyDir);
let bestFile = null;
let maxLines = 0;

for (const folder of folders) {
  const folderPath = path.join(historyDir, folder);
  if (fs.statSync(folderPath).isDirectory()) {
    const files = fs.readdirSync(folderPath);
    for (const file of files) {
      const filePath = path.join(folderPath, file);
      if (fs.statSync(filePath).isFile()) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            if (content.includes('IhtarnameEkleScreen') && content.length > 10000) {
                const lines = content.split('\n').length;
                if (lines > 800 && lines > maxLines) {
                    maxLines = lines;
                    bestFile = filePath;
                }
            }
        } catch(e) {}
      }
    }
  }
}

if (bestFile) {
   fs.copyFileSync(bestFile, 'D:\\E-Zabıta\\EZabita\\src\\screens\\IhtarnameScreen.js');
   console.log(`Recovered from ${bestFile} with ${maxLines} lines`);
} else {
   console.log(`Could not find backup`);
}
