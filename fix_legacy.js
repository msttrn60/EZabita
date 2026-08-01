const fs = require('fs');

function fixLegacy(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/import \* as FileSystem from 'expo-file-system\/legacy';?[^\n]*/g, "import * as FileSystem from 'expo-file-system';");
  fs.writeFileSync(file, content, 'utf8');
  console.log('Fixed', file);
}

fixLegacy('src/screens/BelediyeUcretTarifesiScreen.js');
fixLegacy('src/screens/IhtarnameScreen.js');
fixLegacy('src/screens/MuhurlemeTebligatiScreen.js');
fixLegacy('src/utils/storageHelper.js');
