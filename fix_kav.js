const fs = require('fs');

const files = [
  'src/screens/IdariYaptirimKararTutanagiScreen.js',
  'src/screens/ElTutanagiScreen.js',
  'src/screens/IhtarnameScreen.js',
  'src/screens/MuhurAcmaTutanagiScreen.js',
  'src/screens/MuhurFekkiTutanagiScreen.js',
  'src/screens/MuhurlemeTebligatiScreen.js',
  'src/screens/MuhurlemeTutanagiScreen.js'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  if (!content.includes('KeyboardAvoidingView')) {
    content = content.replace(/import \{([^}]+)ScrollView([^}]+)\} from 'react-native';/, "import { $1ScrollView$2, KeyboardAvoidingView } from 'react-native';");
  }

  if (!content.includes('<KeyboardAvoidingView')) {
    content = content.replace(/<SafeAreaView style=\{styles\.container\}>\s*<ScrollView/g, "<SafeAreaView style={styles.container}>\n      <KeyboardAvoidingView \n        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}\n        style={{ flex: 1 }}\n        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}\n      >\n        <ScrollView");
    content = content.replace(/<\/ScrollView>\s*<\/SafeAreaView>/g, "</ScrollView>\n      </KeyboardAvoidingView>\n    </SafeAreaView>");
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Fixed', file);
  }
}
