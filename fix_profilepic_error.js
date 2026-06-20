const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'MesajScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// The file currently has:
//           type: type,
//         });
//       }
//     }, {});
// 
//     // Zaman damgasını işle

const brokenPart = `          type: type,
        });
      }
    }, {});

    // Zaman damgasını işle`;

const fixedPart = `          type: type,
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

if (content.includes(brokenPart)) {
  content = content.replace(brokenPart, fixedPart);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('MesajScreen.js fixed and profilePic added successfully.');
} else {
  console.log('Could not find the broken part to replace.');
}
