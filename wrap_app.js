const fs = require('fs');
let code = fs.readFileSync('App.js', 'utf8');

// Add import if missing
if (!code.includes('import { ThemeProvider } from')) {
    code = code.replace(/import { NavigationContainer } from '@react-navigation\/native';/, "import { NavigationContainer } from '@react-navigation/native';\nimport { ThemeProvider } from './src/context/ThemeContext';");
}

// Wrap NavigationContainer with ThemeProvider
code = code.replace(/<NavigationContainer>/, '<ThemeProvider>\n      <NavigationContainer>');
code = code.replace(/<\/NavigationContainer>/, '</NavigationContainer>\n      </ThemeProvider>');

fs.writeFileSync('App.js', code, 'utf8');
