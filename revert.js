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

  // Remove import
  content = content.replace(/import \{ captureRef \} from 'react-native-view-shot';\r?\n?/g, '');
  
  // Remove formRef
  content = content.replace(/const formRef = useRef\(null\);\r?\n?/g, '');
  content = content.replace(/import React, \{ useState, useCallback, useRef \} from 'react';/, "import React, { useState, useCallback } from 'react';");
  
  // Remove KeyboardAvoidingView import
  content = content.replace(/KeyboardAvoidingView,?\s*/g, '');
  
  // Remove KeyboardAvoidingView start
  content = content.replace(/<KeyboardAvoidingView behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\} style=\{\{ flex: 1 \}\}>\r?\n?\s*/g, '');
  
  // Remove formRef wrapper
  content = content.replace(/<View collapsable=\{false\} ref=\{formRef\} style=\{\{ flex: 1(?:, backgroundColor: '#fff', padding: 10)? \}\}>\r?\n?\s*/g, '');
  content = content.replace(/<View collapsable=\{false\} ref=\{formRef\} style=\{styles\.paperFormContainer\}>\r?\n?\s*/g, '<View style={styles.paperFormContainer}>\n');
  content = content.replace(/<View collapsable=\{false\} ref=\{formRef\} style=\{\{ backgroundColor: 'white', flex: 1 \}\}>\r?\n?\s*/g, '');

  // Remove captureRef logic block
  content = content.replace(/let imageDownloadURL = null;\s*try \{\s*const screenshotUri = await captureRef\(formRef, \{ format: "jpg", quality: 0\.8 \}\);\s*const imgFileName = `onizleme_.*\.jpg`;\s*imageDownloadURL = await uploadFileToSupabase\('tutanaklar', imgFileName, screenshotUri, 'image\/jpeg'\);\s*\} catch \(shotErr\) \{\s*console\.warn\(\"Ekran resmi yakalanamadı:\", shotErr\);\s*\}/g, '');

  content = content.replace(/onizleme_resmi: imageDownloadURL \|\| recordToEdit\?\.onizleme_resmi,/g, '');

  // Remove KeyboardAvoidingView and extra View endings
  content = content.replace(/<\/View>\s*<\/ScrollView>\s*<\/KeyboardAvoidingView>\s*<\/SafeAreaView>/g, '</ScrollView>\n    </SafeAreaView>');
  
  content = content.replace(/<\/ScrollView>\s*<\/KeyboardAvoidingView>\s*<\/SafeAreaView>/g, '</ScrollView>\n    </SafeAreaView>');

  fs.writeFileSync(file, content);
  console.log('Reverted', file);
}
