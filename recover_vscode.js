const fs = require('fs');
const path = require('path');

const historyDir = 'C:\\Users\\Mesutt\\AppData\\Roaming\\Code\\User\\History';

function findFile() {
  const folders = fs.readdirSync(historyDir);
  for (const folder of folders) {
    const folderPath = path.join(historyDir, folder);
    if (fs.statSync(folderPath).isDirectory()) {
      const files = fs.readdirSync(folderPath);
      for (const file of files) {
        const filePath = path.join(folderPath, file);
        if (fs.statSync(filePath).isFile()) {
          const content = fs.readFileSync(filePath, 'utf8');
          if (content.includes('BelediyeUcretTarifesiScreen') && content.includes('supabase') && !content.includes('IdariYaptirimKararTutanagiScreen')) {
            const lines = content.split('\n').length;
            if (lines > 800) {
               fs.copyFileSync(filePath, 'D:\\E-Zabıta\\EZabita\\candidate_belediye.js');
               console.log(`Copied ${filePath} with ${lines} lines to candidate_belediye.js!`);
               return;
            }
          }
        }
      }
    }
  }
  console.log('Not found with > 800 lines.');
  // Try finding any with supabase
  for (const folder of folders) {
    const folderPath = path.join(historyDir, folder);
    if (fs.statSync(folderPath).isDirectory()) {
      const files = fs.readdirSync(folderPath);
      for (const file of files) {
        const filePath = path.join(folderPath, file);
        if (fs.statSync(filePath).isFile()) {
          const content = fs.readFileSync(filePath, 'utf8');
          if (content.includes('BelediyeUcretTarifesiScreen') && content.includes('supabase') && !content.includes('IdariYaptirimKararTutanagiScreen')) {
            const lines = content.split('\n').length;
            console.log(`Found candidate: ${filePath} with ${lines} lines`);
            // just copy the largest one
          }
        }
      }
    }
  }
}
findFile();
