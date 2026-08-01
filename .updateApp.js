const fs = require('fs');
let code = fs.readFileSync('App.js', 'utf8');

// 1. Replace UserManagementScreen with UserManagementDashboard
code = code.replace(/import UserManagementScreen from '\.\/src\/screens\/UserManagementScreen';/, 
`import UserManagementDashboard from './src/screens/UserManagementDashboard';
import SendNotificationScreen from './src/screens/SendNotificationScreen';
import ClothingRequestsScreen from './src/screens/ClothingRequestsScreen';
import UserListScreen from './src/screens/UserListScreen';
import CreateUserScreen from './src/screens/CreateUserScreen';
import UserPermissionsScreen from './src/screens/UserPermissionsScreen';
import UserPasswordResetScreen from './src/screens/UserPasswordResetScreen';
import ReportScreen from './src/screens/ReportScreen';`);

// 2. Replace the Stack.Screen for UserManagement
const oldStack = `              <Stack.Screen name="UserManagement" options={{ title: 'Kullanıcı Yönetimi' }}>
                {props => <UserManagementScreen {...props} currentUser={user} users={allUsers} addUser={handleAddUser} deleteUser={handleDeleteUser} />}
              </Stack.Screen>`;

const newStack = `              <Stack.Screen name="UserManagement" options={{ title: 'Kullanıcı Yönetimi' }}>
                {props => <UserManagementDashboard {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="UserListScreen" options={{ title: 'Kayıtlı Kullanıcılar' }}>
                {props => <UserListScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="SendNotificationScreen" options={{ title: 'Bildirim Gönder' }}>
                {props => <SendNotificationScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="CreateUserScreen" options={{ title: 'Yeni Kullanıcı Ekle' }}>
                {props => <CreateUserScreen {...props} currentUser={user} addUser={handleAddUser} />}
              </Stack.Screen>
              <Stack.Screen name="UserPermissionsScreen" options={{ title: 'Yetki Atama' }}>
                {props => <UserPermissionsScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="ClothingRequestsScreen" options={{ title: 'Kıyafet İstekleri' }}>
                {props => <ClothingRequestsScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="UserPasswordResetScreen" options={{ title: 'Şifre Yenileme' }}>
                {props => <UserPasswordResetScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="ReportScreen" options={{ title: 'Analiz ve Raporlama' }}>
                {props => <ReportScreen {...props} currentUser={user} />}
              </Stack.Screen>`;

code = code.replace(oldStack, newStack);

fs.writeFileSync('App.js', code);
console.log("SUCCESS");
