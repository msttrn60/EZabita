const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'MesajScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update signature
content = content.replace(
  "export default function MesajScreen({ user, navigation }) {",
  "export default function MesajScreen({ user, users, navigation }) {"
);

// 2. Add getProfilePic helper inside renderMessage
const oldRenderMessageStart = `  const renderMessage = ({ item }) => {
    const isMe = item.sender?.username === user.username;
    const isReadByOthers = item.read_by && item.read_by.length > 1;
    const isFirstUnread = item.id === firstUnreadId;`;

const newRenderMessageStart = `  const renderMessage = ({ item }) => {
    const isMe = item.sender?.username === user.username;
    const isReadByOthers = item.read_by && item.read_by.length > 1;
    const isFirstUnread = item.id === firstUnreadId;
    
    const getProfilePic = (username) => {
      if (!users) return null;
      const foundUser = users.find(u => u.username === username);
      return foundUser?.profile_picture || null;
    };
    
    const profilePic = getProfilePic(item.sender?.username);`;

content = content.replace(oldRenderMessageStart, newRenderMessageStart);

// 3. Update senderName JSX
const oldSenderNameJSX = `{!isMe && <Text style={styles.senderName}>{item.sender.fullName}</Text>}`;
const newSenderNameJSX = `{!isMe && (
          <View style={styles.senderHeader}>
            {profilePic ? (
              <Image source={{ uri: profilePic }} style={styles.senderAvatar} />
            ) : (
              <MaterialCommunityIcons name="account-circle" size={16} color="#075e54" style={styles.senderAvatarIcon} />
            )}
            <Text style={styles.senderName}>{item.sender?.fullName}</Text>
          </View>
        )}`;

content = content.replace(oldSenderNameJSX, newSenderNameJSX);

// 4. Update styles
const oldSenderNameStyle = `  senderName: {
    fontSize: getFontSize(11),
    color: '#075e54',
    fontFamily: 'Roboto-Bold',
    marginLeft: 8,
    marginBottom: 2,
  },`;

const newSenderNameStyle = `  senderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    marginBottom: 4,
  },
  senderAvatar: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 4,
  },
  senderAvatarIcon: {
    marginRight: 4,
  },
  senderName: {
    fontSize: getFontSize(11),
    color: '#075e54',
    fontFamily: 'Roboto-Bold',
  },`;

content = content.replace(oldSenderNameStyle, newSenderNameStyle);

// 5. Ensure Image component is imported if not already
if (!content.includes('Image } from \'react-native\'') && !content.includes(', Image,')) {
  content = content.replace(
    /import {([^}]+)} from 'react-native';/,
    (match, p1) => {
      if (p1.includes('Image')) return match;
      return `import {${p1}, Image} from 'react-native';`;
    }
  );
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('MesajScreen.js updated for profile pictures in chat.');
