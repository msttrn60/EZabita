const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'HomeScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add TouchableOpacity to imports if missing
if (!content.includes('TouchableOpacity')) {
  content = content.replace(
    /import { StyleSheet, Text, View, Pressable, ScrollView , Image } from 'react-native';/,
    "import { StyleSheet, Text, View, Pressable, ScrollView, Image, TouchableOpacity } from 'react-native';"
  );
}

// 2. Replace userInfo View with TouchableOpacity
const oldUserInfo = `<View style={styles.userInfo}>
          <MaterialCommunityIcons name="account-circle" size={40} color="#103d7d" />
          <View style={styles.userTextContainer}>
            <Text style={styles.userName}>{user?.firstName} {user?.lastName}</Text>
            <Text style={styles.userRank}>{user?.rank || 'Personel'}</Text>
          </View>
        </View>`;

const newUserInfo = `<TouchableOpacity style={styles.userInfo} onPress={() => navigation.navigate('UserProfile')} activeOpacity={0.7}>
          {user?.profile_picture ? (
             <Image source={{ uri: user.profile_picture }} style={{ width: 45, height: 45, borderRadius: 22.5 }} />
          ) : (
             <MaterialCommunityIcons name="account-circle" size={45} color="#103d7d" />
          )}
          <View style={styles.userTextContainer}>
            <Text style={styles.userName}>{user?.firstName} {user?.lastName}</Text>
            <Text style={styles.userRank}>{user?.rank || 'Personel'}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color="#103d7d" style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>`;

if (content.includes(oldUserInfo)) {
  content = content.replace(oldUserInfo, newUserInfo);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('HomeScreen updated successfully');
} else {
  console.log('Could not find userInfo block to replace');
}
