const fs = require('fs');
const path = require('path');

const candidatePath = 'D:\\E-Zabıta\\EZabita\\candidate_belediye.js';
const targetPath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\BelediyeUcretTarifesiScreen.js';

let content = fs.readFileSync(candidatePath, 'utf8');

// The arrays start at const iller = [ and end at };
// We will replace this section with empty string.
const arrayRegex = /const iller = \[[^]*?const ilceler = \{[^]*?\n\s*\};/m;
content = content.replace(arrayRegex, '');

// Now we add the import at the top if it's not already there
if (!content.includes("import { iller, ilceler }")) {
  content = content.replace("import * as FileSystem from 'expo-file-system/legacy';", "import * as FileSystem from 'expo-file-system/legacy';\nimport { iller, ilceler } from '../utils/iller-ilceler';");
}

// Fix KeyboardAvoidingView to use 'height' on Android and 'padding' on iOS
content = content.replace(
  /<KeyboardAvoidingView style=\{\{ flex: 1 \}\} behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\}>/,
  "<KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>"
);
content = content.replace(
  /<ScrollView([^>]*)>/,
  "<ScrollView$1 nestedScrollEnabled={true}>"
);


fs.writeFileSync(targetPath, content, 'utf8');
console.log('Restored and fixed BelediyeUcretTarifesiScreen.js completely!');
