import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import AdminHomeScreen from './src/screens/AdminHomeScreen';
import UserManagementScreen from './src/screens/UserManagementScreen';
import CezaTutanaklariScreen from './src/screens/CezaTutanaklariScreen';
import YonetmelikScreen from './src/screens/YonetmelikScreen';
import MesajScreen from './src/screens/MesajScreen';
import TakipScreen from './src/screens/TakipScreen';
import SikayetScreen from './src/screens/SikayetScreen';
import TebligScreen from './src/screens/TebligScreen';
import YonetmelikEkleScreen from './src/screens/YonetmelikEkleScreen';
import PDFGoruntulemeScreen from './src/screens/PDFGoruntulemeScreen';
import ResimGoruntulemeScreen from './src/screens/ResimGoruntulemeScreen';
import IdariYaptirimKararTutanagiScreen from './src/screens/IdariYaptirimKararTutanagiScreen';
import TespitTutanagiScreen from './src/screens/TespitTutanagiScreen';
import IhtarnameScreen from './src/screens/IhtarnameScreen';
import MuhurlemeTutanagiScreen from './src/screens/MuhurlemeTutanagiScreen';
import MuhurFekkiTutanagiScreen from './src/screens/MuhurFekkiTutanagiScreen';
import MuhurAcmaTutanagiScreen from './src/screens/MuhurAcmaTutanagiScreen';
import ElTutanagiScreen from './src/screens/ElTutanagiScreen';
import BelediyeUcretTarifesiScreen from './src/screens/BelediyeUcretTarifesiScreen';
import ExcelVeriGirisiScreen from './src/screens/ExcelVeriGirisiScreen';
import CezaTutanakSorgulaScreen from './src/screens/CezaTutanakSorgulaScreen';

const Stack = createNativeStackNavigator();
const STORAGE_KEY = '@ezabita_users';

const defaultUsers = [
  { username: 'mesut', password: '1234', admin: true, firstName: 'Mesut', lastName: 'Torun', rank: 'Yönetici', sicil: '0001' },
  { username: 'asel', password: '1234', admin: false, firstName: 'Asel', lastName: 'Yılmaz', rank: 'Personel', sicil: '0002' },
];

function ProtectedScreen({ children, user, navigation }) {
  useEffect(() => {
    if (!user) {
      navigation.replace('Login');
    }
  }, [user, navigation]);

  if (!user) return null;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [inactiveSeconds, setInactiveSeconds] = useState(600);
  const navigationRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setUsers(JSON.parse(saved));
        } else {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUsers));
          setUsers(defaultUsers);
        }
      } catch (error) {
        console.warn('Kullanıcı yüklenemedi', error);
        setUsers(defaultUsers);
      }
    };
    loadUsers();
  }, []);

  const persistUsers = async (nextUsers) => {
    setUsers(nextUsers);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextUsers));
    } catch (error) {
      console.warn('Kullanıcı kaydedilirken hata oluştu', error);
    }
  };

  const handleLogin = (username, password) => {
    const matched = users.find(
      (item) => item.username.toLowerCase() === username.toLowerCase() && item.password === password
    );
    if (matched) {
      setUser(matched);
      setInactiveSeconds(600);
      return true;
    }
    return false;
  };

  const timerDisplay = () => {
    const minutes = Math.floor(inactiveSeconds / 60);
    const seconds = inactiveSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const resetInactivityTimer = () => {
    if (user) {
      setInactiveSeconds(600);
    }
  };

  useEffect(() => {
    if (!user) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    setInactiveSeconds(600);
    timerRef.current = setInterval(() => {
      setInactiveSeconds((seconds) => {
        if (seconds <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          if (navigationRef.current) {
            navigationRef.current.reset({ index: 0, routes: [{ name: 'Login' }] });
          }
          setUser(null);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [user]);

  const addUser = async (newUser) => {
    const exists = users.some(
      (item) => item.username.toLowerCase() === newUser.username.toLowerCase()
    );
    if (exists) {
      return false;
    }
    const nextUsers = [...users, newUser];
    await persistUsers(nextUsers);
    return true;
  };

  const deleteUser = async (username) => {
    if (user?.username === username) {
      Alert.alert('Silme Hatası', 'Kendi hesabınızı silemezsiniz.');
      return false;
    }
    const nextUsers = users.filter((item) => item.username.toLowerCase() !== username.toLowerCase());
    await persistUsers(nextUsers);
    return true;
  };

  const handleLogout = (navigation) => {
    setUser(null);
    navigation.replace('Login');
  };

  return (
    <NavigationContainer ref={navigationRef} onStateChange={resetInactivityTimer}>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={({ navigation }) => ({
          headerStyle: { backgroundColor: '#103d7d' },
          headerTintColor: '#fff',
          contentStyle: { backgroundColor: '#eef2f8' },
          headerTitleAlign: 'center',
          headerTitle: ({ children }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Image
                source={require('./assets/mudanya-logo.png')}
                style={{ width: 30, height: 30, borderRadius: 6, marginRight: 8 }}
                resizeMode="contain"
              />
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{children}</Text>
            </View>
          ),
          headerRightContainerStyle: { paddingRight: 8 },
          headerRight: () =>
            user ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '600', marginRight: 10 }}>
                  {user.firstName} {user.lastName}
                </Text>
                <Text style={{ color: '#fff', marginRight: 10, fontWeight: '600' }}>
                  {timerDisplay()}
                </Text>
                <Pressable onPress={() => handleLogout(navigation)} style={{ padding: 6 }}>
                  <MaterialCommunityIcons name="logout" size={22} color="#fff" />
                </Pressable>
              </View>
            ) : null,
        })}
      >
        <Stack.Screen name="Login" options={{ headerShown: false }}>
          {(props) => <LoginScreen {...props} users={users} onLogin={handleLogin} />}
        </Stack.Screen>

        <Stack.Screen name="Home" options={{ title: 'Mudanya Belediyesi' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              {user?.admin ? (
                <AdminHomeScreen {...props} user={user} users={users} addUser={addUser} deleteUser={deleteUser} />
              ) : (
                <HomeScreen {...props} user={user} />
              )}
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="UserManagement" options={{ title: 'Kullanıcı Yönetimi' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <UserManagementScreen {...props} user={user} users={users} addUser={addUser} deleteUser={deleteUser} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="CezaTutanaklari" options={{ title: 'Ceza Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <CezaTutanaklariScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="IdariYaptirimKararTutanagi" options={{ title: 'İdari Yaptırım Karar Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <IdariYaptirimKararTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="TespitTutanagi" options={{ title: 'Tespit Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <TespitTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Ihtarname" options={{ title: 'İhtarname' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <IhtarnameScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="MuhurlemeTutanagi" options={{ title: 'Mühürleme Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <MuhurlemeTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="MuhurFekkiTutanagi" options={{ title: 'Mühür Fekki Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <MuhurFekkiTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="MuhurAcmaTutanagi" options={{ title: 'Mühür Açma Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <MuhurAcmaTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="ElTutanagi" options={{ title: 'El Tutanağı' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <ElTutanagiScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Yonetmelik" options={{ title: 'Yönetmelik ve Kanunlar' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <YonetmelikScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Mesaj" options={{ title: 'Mesaj' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <MesajScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Takip" options={{ title: 'Takip Edilecek İşler' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <TakipScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Sikayet" options={{ title: 'Şikayetler' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <SikayetScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="Teblig" options={{ title: 'Tebliğ Evrakları' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <TebligScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="YonetmelikEkle" options={{ title: 'Yönetmelik Ekle' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <YonetmelikEkleScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="BelediyeUcretTarifesi" options={{ title: 'Belediye Ücret Tarifesi' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <BelediyeUcretTarifesiScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="ExcelVeriGirisi" options={{ title: 'Excel Veri Girişi' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <ExcelVeriGirisiScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="PDFGoruntuleme" options={{ title: 'PDF Görüntüleme' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <PDFGoruntulemeScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="ResimGoruntuleme" options={{ title: 'Resim Görüntüleme' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <ResimGoruntulemeScreen {...props} user={user} />
            </ProtectedScreen>
          )}
        </Stack.Screen>

        <Stack.Screen name="CezaTutanakSorgula" options={{ title: 'Ceza Tutanığı Sorgula' }}>
          {(props) => (
            <ProtectedScreen {...props} user={user}>
              <CezaTutanakSorgulaScreen {...props} />
            </ProtectedScreen>
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
