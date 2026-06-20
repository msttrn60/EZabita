const fs = require('fs');

const homePath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\HomeScreen.js';
let homeContent = fs.readFileSync(homePath, 'utf8');

// Add Image import if missing
if (!homeContent.includes('Image')) {
  homeContent = homeContent.replace(
    /import \{([^}]+)\} from 'react-native';/,
    "import {$1, Image } from 'react-native';"
  );
}

// Replace header block
const headerRegex = /<View style=\{styles\.header\}>\s*<Text style=\{styles\.brand\}>Mudanya Belediyesi<\/Text>\s*<Text style=\{styles\.subtitle\}>E-Zabıta Uygulaması<\/Text>\s*<\/View>/;

const newHomeHeader = `<View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image 
              source={require('../../mudanyabelediyelogo.png')} 
              style={{ width: 45, height: 45, marginRight: 10 }} 
              resizeMode="contain" 
            />
            <View style={styles.header}>
              <Text style={styles.brand}>Mudanya Belediyesi</Text>
              <Text style={styles.subtitle}>E-Zabıta Uygulaması</Text>
            </View>
          </View>`;

if (headerRegex.test(homeContent)) {
  homeContent = homeContent.replace(headerRegex, newHomeHeader);
  fs.writeFileSync(homePath, homeContent, 'utf8');
  console.log('Successfully updated HomeScreen.js with Logo');
} else {
  console.log('Regex did not match!');
}
