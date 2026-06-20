const fs = require('fs');

const path = 'D:\\E-Zabıta\\EZabita\\src\\screens\\MesajScreen.js';
let content = fs.readFileSync(path, 'utf8');

// Remove headerHeight variable
content = content.replace("  const headerHeight = useHeaderHeight();\n", "");

// Replace the keyboardVerticalOffset line
const target = "keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : headerHeight}";
const replacement = "keyboardVerticalOffset={90}";

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Reverted to fixed offset 90');
} else {
  console.log('Target string not found');
}
