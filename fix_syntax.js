const fs = require('fs');

const files = [
  'src/screens/IdariYaptirimKararTutanagiScreen.js',
  'src/screens/ElTutanagiScreen.js',
  'src/screens/TespitTutanagiScreen.js',
  'src/screens/MuhurlemeTebligatiScreen.js',
  'src/screens/MuhurlemeTutanagiScreen.js',
  'src/screens/MuhurFekkiTutanagiScreen.js',
  'src/screens/MuhurAcmaTutanagiScreen.js',
  'src/screens/IhtarnameScreen.js'
];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');

  // Fix the broken KeyboardAvoidingView tags
  content = content.replace(/<\s*behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\} style=\{\{ flex: 1 \}\}>\r?\n?\s*/g, '');
  content = content.replace(/<\s*behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\} style=\{\{ flex: 1 \}\}>\r?\n?\s*/g, '');
  
  // Replace `</ScrollView>\n    </SafeAreaView>` with just `</ScrollView>\n    </SafeAreaView>`
  content = content.replace(/<\s*>\r?\n?\s*<\/ScrollView>\s*<\s*>\s*<\/SafeAreaView>/g, '</ScrollView>\n    </SafeAreaView>');
  content = content.replace(/<\/ScrollView>\s*<\s*>\s*<\/SafeAreaView>/g, '</ScrollView>\n    </SafeAreaView>');

  // Let's also check for any empty `< >` or leftover tags
  content = content.replace(/<\s*>\r?\n?\s*/g, '');
  content = content.replace(/<\/\s*>\r?\n?\s*/g, '');

  fs.writeFileSync(file, content);
  console.log('Fixed syntax', file);
}
