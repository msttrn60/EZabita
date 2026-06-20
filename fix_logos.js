const fs = require('fs');

// 1. Update IdariYaptirimKararTutanagiScreen.js
const idariPath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\IdariYaptirimKararTutanagiScreen.js';
let idariContent = fs.readFileSync(idariPath, 'utf8');

const oldLogoBlock = `<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Image 
                source={require('../../mudanyabelediyelogo.png')} 
                style={{ width: 55, height: 55 }} 
                resizeMode="contain" 
              />
            </View>`;

if (idariContent.includes(oldLogoBlock)) {
  idariContent = idariContent.replace(oldLogoBlock, "<View style={{ flex: 1 }} />");
  fs.writeFileSync(idariPath, idariContent, 'utf8');
  console.log('Removed logo from IdariYaptirimKararTutanagiScreen.js');
}

// 2. Update HomeScreen.js
const homePath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\HomeScreen.js';
let homeContent = fs.readFileSync(homePath, 'utf8');

if (!homeContent.includes('Image')) {
  homeContent = homeContent.replace(
    "import { StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';",
    "import { StyleSheet, Text, View, Pressable, ScrollView, Image } from 'react-native';"
  );
}

const oldHomeHeader = `<View style={styles.header}>
            <Text style={styles.brand}>Mudanya Belediyesi</Text>
            <Text style={styles.subtitle}>E-Zabıta Uygulaması</Text>
          </View>`;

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

if (homeContent.includes(oldHomeHeader)) {
  homeContent = homeContent.replace(oldHomeHeader, newHomeHeader);
  fs.writeFileSync(homePath, homeContent, 'utf8');
  console.log('Added logo to HomeScreen.js');
}
