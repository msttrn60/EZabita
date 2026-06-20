const fs = require('fs');

const path = 'D:\\E-Zabıta\\EZabita\\src\\screens\\MesajScreen.js';
let content = fs.readFileSync(path, 'utf8');

// Replace behavior in KeyboardAvoidingView
const oldBehavior = "behavior={Platform.OS === 'ios' ? 'padding' : 'height'}";
const newBehavior = "behavior={Platform.OS === 'ios' ? 'padding' : undefined}";

if (content.includes(oldBehavior)) {
  content = content.replace(oldBehavior, newBehavior);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Fixed KeyboardAvoidingView in MesajScreen.js');
} else {
  console.log('Could not find behavior definition!');
}
