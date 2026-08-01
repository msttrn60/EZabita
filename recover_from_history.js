const fs = require('fs');
const path = require('path');

const historyDir = 'C:\\Users\\Mesutt\\AppData\\Roaming\\Code\\User\\History';

function findFile(keyword, outputFile) {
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
          const content = fs.readFileSync(filePath, 'utf8');
          // Just check if it contains Ihtarname and is a react native file with more than 800 lines
          if (content.includes('İhtarname') && content.includes('import React') && content.includes('Alert')) {
            const lines = content.split('\n').length;
            if (lines > 800 && lines > maxLines) {
               maxLines = lines;
               bestFile = filePath;
            }
          }
        }
      }
    }
  }
  
  if (bestFile) {
     fs.copyFileSync(bestFile, outputFile);
     console.log(`Recovered ${keyword} from ${bestFile} with ${maxLines} lines to ${outputFile}`);
  } else {
     console.log(`Could not find a good backup for ${keyword}`);
  }
}

findFile('IhtarnameScreen', 'D:\\E-Zabıta\\EZabita\\src\\screens\\IhtarnameScreen.js');
