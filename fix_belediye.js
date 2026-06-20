const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'screens', 'BelediyeUcretTarifesiScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// The arrays start at const iller = [ and end at };
// We will replace this section with empty string.
const arrayRegex = /const iller = \[[^]*?const ilceler = \{[^]*?\n\s*\};/m;
content = content.replace(arrayRegex, '');

// Now we add the import at the top if it's not already there
if (!content.includes("import { iller, ilceler }")) {
  content = content.replace("import * as FileSystem from 'expo-file-system';", "import * as FileSystem from 'expo-file-system';\nimport { iller, ilceler } from '../utils/iller-ilceler';");
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed BelediyeUcretTarifesiScreen.js');
