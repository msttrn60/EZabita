const fs = require('fs');
const path = require('path');

const screensDir = path.join(__dirname, 'src', 'screens');
const files = [
  'IdariYaptirimKararTutanagiScreen.js',
  'TespitTutanagiScreen.js',
  'ElTutanagiScreen.js',
  'MuhurlemeTutanagiScreen.js',
  'MuhurFekkiTutanagiScreen.js',
  'MuhurAcmaTutanagiScreen.js',
  'BelediyeUcretTarifesiScreen.js'
];

files.forEach(file => {
  const filePath = path.join(screensDir, file);
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace iller and ilceler definitions with import
  // The definitions start with "const iller =" and end after "const ilceler = { ... };"
  // We use a regex to match from "const iller = [" up to "};" that follows "const ilceler"
  const regex = /const iller = \[[^]*?\];[^]*?const ilceler = \{[^]*?\n\};/m;
  if (regex.test(content)) {
    content = content.replace(regex, "import { iller, ilceler } from '../utils/iller-ilceler';");
  }

  // Also replace 'padding' : undefined with 'padding' : 'height'
  content = content.replace(/behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\}/g, "behavior={Platform.OS === 'ios' ? 'padding' : 'height'}");

  // Fix nestedScrollEnabled for ScrollView (mainly in IdariYaptirim and Tespit)
  // We can just add it to the main ScrollView that wraps the form
  if (file === 'IdariYaptirimKararTutanagiScreen.js') {
    content = content.replace(/<ScrollView \n\s*style=\{styles\.verticalScroll\} \n\s*contentContainerStyle=\{styles\.screenScrollContent\}\n\s*keyboardShouldPersistTaps="handled"\n\s*>/g, 
      '<ScrollView \n          style={styles.verticalScroll} \n          contentContainerStyle={styles.screenScrollContent}\n          keyboardShouldPersistTaps="handled"\n          nestedScrollEnabled={true}\n        >');
  }

  if (file === 'TespitTutanagiScreen.js') {
    content = content.replace(/<ScrollView\n\s*style=\{styles\.verticalScroll\}\n\s*contentContainerStyle=\{styles\.screenScrollContent\}\n\s*keyboardShouldPersistTaps="handled"\n\s*>/g, 
      '<ScrollView\n          style={styles.verticalScroll}\n          contentContainerStyle={styles.screenScrollContent}\n          keyboardShouldPersistTaps="handled"\n          nestedScrollEnabled={true}\n        >');
  }

  fs.writeFileSync(filePath, content, 'utf8');
});

console.log('Replacements done!');
