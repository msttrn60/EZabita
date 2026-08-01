const fs = require('fs');
const files = fs.readdirSync('src/screens').filter(f => f.endsWith('.js')).map(f => 'src/screens/' + f);
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  const original = content;
  content = content.replace(/from 'expo-file-system';/g, "from 'expo-file-system/legacy';");
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Fixed imports in', file);
  }
}
