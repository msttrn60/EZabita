const fs = require('fs');

const path = 'D:\\E-Zabıta\\EZabita\\src\\screens\\MesajScreen.js';
let content = fs.readFileSync(path, 'utf8');

const regex = /<KeyboardAvoidingView\s*behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\}\s*keyboardVerticalOffset=\{Platform\.OS === 'ios' \? 90 : 0\}\s*style=\{styles\.container\}\s*>/m;

if (regex.test(content)) {
  content = content.replace(regex, `<KeyboardAvoidingView 
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : headerHeight}
        style={styles.container}
      >`);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Fixed KeyboardAvoidingView regex in MesajScreen.js');
} else {
  console.log('Regex did not match!');
}
