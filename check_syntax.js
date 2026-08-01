const fs = require('fs');
const babel = require('@babel/core');
const code = fs.readFileSync('src/components/ChoiceDropdown.js', 'utf-8');
try {
  babel.parseSync(code, {
    presets: ['@babel/preset-react'],
    filename: 'ChoiceDropdown.js'
  });
  console.log('ChoiceDropdown syntax is valid!');
} catch(e) {
  console.error(e.message);
}
