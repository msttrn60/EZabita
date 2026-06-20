const fs = require('fs');
const path = require('path');

const screensDir = path.join(__dirname, 'src', 'screens');
const files = [
  'IdariYaptirimKararTutanagiScreen.js',
  'TespitTutanagiScreen.js',
  'ElTutanagiScreen.js',
  'MuhurlemeTutanagiScreen.js',
  'MuhurFekkiTutanagiScreen.js',
  'MuhurAcmaTutanagiScreen.js'
];

files.forEach(file => {
  const filePath = path.join(screensDir, file);
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // The arrays might end with ].sort(...) and ilceler might end with };
  const regex = /const iller = \[[^]*?const ilceler = \{[^]*?\n\s*\};/m;
  if (regex.test(content)) {
    content = content.replace(regex, "import { iller, ilceler } from '../utils/iller-ilceler';");
  }

  // IdariYaptirimKararTutanagiScreen might have // Türkiye'deki 81 il before it
  content = content.replace(/\/\/ Türkiye'deki 81 il\nimport \{ iller, ilceler \} from '\.\.\/utils\/iller-ilceler';/, "import { iller, ilceler } from '../utils/iller-ilceler';");

  fs.writeFileSync(filePath, content, 'utf8');
});

console.log('Replacements done!');
