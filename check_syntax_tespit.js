const babel = require('@babel/core');
const fs = require('fs');

try {
  const code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf-8');
  babel.parseSync(code, { presets: ['@babel/preset-react'] });
  console.log('TespitTutanagiScreen.js syntax is VALID!');
} catch (e) {
  console.error('Syntax error:', e.message);
}
