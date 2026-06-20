const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'HomeScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// Add profilePic state and focus effect
const stateLine = "  const [unreadCount, setUnreadCount] = useState(0);";
const newStates = `  const [unreadCount, setUnreadCount] = useState(0);
  const [profilePic, setProfilePic] = useState(user?.profile_picture);

  useFocusEffect(
    useCallback(() => {
      const fetchUserPic = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('users')
            .select('profile_picture')
            .eq('username', user.username)
            .single();
          if (!error && data) {
            setProfilePic(data.profile_picture);
          }
        } catch (e) {}
      };
      fetchUserPic();
    }, [user?.username])
  );`;

if (content.includes(stateLine) && !content.includes('setProfilePic')) {
  content = content.replace(stateLine, newStates);
}

// Replace user.profile_picture with profilePic
const oldAvatarLogic = `{user?.profile_picture ? (
             <Image source={{ uri: user.profile_picture }} style={{ width: 45, height: 45, borderRadius: 22.5 }} />
          ) : (
             <MaterialCommunityIcons name="account-circle" size={45} color="#103d7d" />
          )}`;

const newAvatarLogic = `{profilePic ? (
             <Image source={{ uri: profilePic }} style={{ width: 45, height: 45, borderRadius: 22.5 }} />
          ) : (
             <MaterialCommunityIcons name="account-circle" size={45} color="#103d7d" />
          )}`;

if (content.includes(oldAvatarLogic)) {
  content = content.replace(oldAvatarLogic, newAvatarLogic);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('HomeScreen profile picture logic updated successfully');
} else {
  console.log('Could not find avatar logic to replace');
}
