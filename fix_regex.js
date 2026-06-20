const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'MesajScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

const regex = /handleSend\('', {\s*uri: downloadURL,.*\s*name: asset\.name,\s*type: type,\s*}\);\s*}\s*}, \{\}\);\s*\/\/\s*Zaman damgasını işle/g;

const fixedPart = `handleSend('', {
          uri: downloadURL, // Artık yerel yol yerine bulut URL'si gönderiyoruz
          name: asset.name,
          type: type,
        });
      }
    } catch (err) {
      Alert.alert('Hata', 'Dosya yüklenirken bir hata oluştu: ' + err.message);
    }
  };

  const renderMessage = ({ item }) => {
    const isMe = item.sender?.username === user.username;
    const isReadByOthers = item.read_by && item.read_by.length > 1;
    const isFirstUnread = item.id === firstUnreadId;

    const getProfilePic = (username) => {
      if (!users) return null;
      const foundUser = users.find(u => u.username === username);
      return foundUser?.profile_picture || null;
    };
    
    const profilePic = getProfilePic(item.sender?.username);

    // Tepkileri grupla
    const reactionCounts = (item.reactions || []).reduce((acc, curr) => {
      acc[curr.emoji] = (acc[curr.emoji] || 0) + 1;
      return acc;
    }, {});

    // Zaman damgasını işle`;

content = content.replace(regex, fixedPart);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Regex replace complete');
