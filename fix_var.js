const fs = require('fs');

const path = 'D:\\E-Zabıta\\EZabita\\src\\screens\\MesajScreen.js';
let content = fs.readFileSync(path, 'utf8');

const targetStr = 'export default function MesajScreen({ user, navigation }) {';

if (content.includes(targetStr) && !content.includes('const headerHeight = useHeaderHeight();')) {
  content = content.replace(targetStr, targetStr + '\n  const headerHeight = useHeaderHeight();\n');
  fs.writeFileSync(path, content, 'utf8');
  console.log('Added useHeaderHeight');
} else {
  console.log('Target string not found or already added');
}
