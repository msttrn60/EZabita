const fs = require('fs');
const path = require('path');

const screensDir = path.join(__dirname, '../src/screens');
const exclude = [
  'HomeScreen.js',
  'SikayetScreen.js',
  'SikayetDetayScreen.js',
  'ElTutanagiScreen.js',
  'TespitTutanagiScreen.js',
  'IdariYaptirimKararTutanagiScreen.js',
  'SikayetHaritaScreen.js'
];

const files = fs.readdirSync(screensDir).filter(f => f.endsWith('.js') && !exclude.includes(f));

files.forEach(file => {
  const filePath = path.join(screensDir, file);
  let code = fs.readFileSync(filePath, 'utf8');

  let modified = false;

  // Import ekle
  if (!code.includes('import { useTheme }')) {
    code = code.replace(/import React.*?;/, (match) => {
      return match + '\nimport { useTheme } from \'../context/ThemeContext\';';
    });
    modified = true;
  }

  // Hook ekle
  const componentRegex = /export default function (\w+)\s*\((.*?)\)\s*\{/;
  if (!code.includes('const { theme, isDarkMode } = useTheme();')) {
    code = code.replace(componentRegex, (match, componentName, args) => {
      return `${match}\n  const { theme, isDarkMode } = useTheme();\n  const styles = getStyles(theme, isDarkMode);`;
    });
    modified = true;
  }

  // Stylesheet dönüştür
  if (code.includes('const styles = StyleSheet.create({')) {
    code = code.replace(/const styles = StyleSheet\.create\(\{/, 'const getStyles = (theme, isDarkMode) => StyleSheet.create({');
    modified = true;
  }

  // Renkleri değiştir
  if (modified) {
    code = code.replace(/backgroundColor:\s*['"]#f5f5f5['"]/g, 'backgroundColor: theme.background');
    code = code.replace(/backgroundColor:\s*['"]#fff['"]/g, 'backgroundColor: theme.surface');
    code = code.replace(/backgroundColor:\s*['"]#ffffff['"]/g, 'backgroundColor: theme.surface');
    code = code.replace(/color:\s*['"]#333['"]/g, 'color: theme.text');
    code = code.replace(/color:\s*['"]#666['"]/g, 'color: theme.textSecondary');
    code = code.replace(/color:\s*['"]#444['"]/g, 'color: theme.text');
    code = code.replace(/borderColor:\s*['"]#ddd['"]/g, 'borderColor: theme.border');
    code = code.replace(/borderColor:\s*['"]#eee['"]/g, 'borderColor: theme.border');
    code = code.replace(/borderBottomColor:\s*['"]#eee['"]/g, 'borderBottomColor: theme.border');
    code = code.replace(/borderBottomColor:\s*['"]#ddd['"]/g, 'borderBottomColor: theme.border');
    code = code.replace(/backgroundColor:\s*['"]#103d7d['"]/g, 'backgroundColor: theme.primary');
    code = code.replace(/color:\s*['"]#103d7d['"]/g, 'color: theme.primary');
    
    fs.writeFileSync(filePath, code);
    console.log('Modified:', file);
  }
});
