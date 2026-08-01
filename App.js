import 'react-native-url-polyfill/auto';
import { useFonts, Roboto_400Regular, Roboto_500Medium, Roboto_700Bold } from '@expo-google-fonts/roboto';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import * as Updates from 'expo-updates';
import { useEffect, useState, useCallback, useRef } from 'react';
import { View, Alert, AppState, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Supabase Yapılandırması
import { supabase } from './src/config/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Oturum için hala kullanılabilir
import * as Location from 'expo-location';
import { ThemeProvider } from './src/context/ThemeContext';
import ErrorBoundary from './src/components/ErrorBoundary';

// Ekran Importları
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import YonetmelikScreen from './src/screens/YonetmelikScreen';
import YonetmelikEkleScreen from './src/screens/YonetmelikEkleScreen';
import UserProfileScreen from './src/screens/UserProfileScreen';
import MesajScreen from './src/screens/MesajScreen';
import YazilanCezalarScreen from './src/screens/YazilanCezalarScreen';
import CezaTutanakSorgulaScreen from './src/screens/CezaTutanakSorgulaScreen';
import TespitTutanagiScreen from './src/screens/TespitTutanagiScreen';
import CezaIslemleriScreen from './src/screens/CezaIslemleriScreen';
import BelediyeUcretTarifesiScreen from './src/screens/BelediyeUcretTarifesiScreen';
import ExcelVeriGirisiScreen from './src/screens/ExcelVeriGirisiScreen';
import PDFGoruntulemeScreen from './src/screens/PDFGoruntulemeScreen';
import IdariYaptirimKararTutanagiScreen from './src/screens/IdariYaptirimKararTutanagiScreen';
import BelediyeUcretTarifesiYazdirScreen from './src/screens/BelediyeUcretTarifesiYazdirScreen';
import UserManagementScreen from './src/screens/UserManagementScreen';
import TakipScreen from './src/screens/TakipScreen';
import SikayetScreen from './src/screens/SikayetScreen';
import SikayetOlusturScreen from './src/screens/SikayetOlusturScreen';
import SikayetDetayScreen from './src/screens/SikayetDetayScreen';
import CreateUserScreen from './src/screens/CreateUserScreen';
import UpdateUserScreen from './src/screens/UpdateUserScreen';
import ReportScreen from './src/screens/ReportScreen';
import IhtarnameScreen from './src/screens/IhtarnameScreen';
import TebligScreen from './src/screens/TebligScreen';
import ResimGoruntulemeScreen from './src/screens/ResimGoruntulemeScreen';
import MessagePermissionScreen from './src/screens/MessagePermissionScreen';
import SikayetHaritaScreen from './src/screens/SikayetHaritaScreen';
import CanliTakipScreen from './src/screens/CanliTakipScreen';
import { useOrientation } from './src/utils/responsive';
import MuhurlemeTutanagiScreen from './src/screens/MuhurlemeTutanagiScreen';
import MuhurFekkiTutanagiScreen from './src/screens/MuhurFekkiTutanagiScreen';
import MuhurAcmaTutanagiScreen from './src/screens/MuhurAcmaTutanagiScreen';
import ElTutanagiScreen from './src/screens/ElTutanagiScreen';
import MuhurlemeTebligatiScreen from './src/screens/MuhurlemeTebligatiScreen';
import SendNotificationScreen from './src/screens/SendNotificationScreen';
import BackupScreen from './src/screens/BackupScreen';
import DilekceScreen from './src/screens/DilekceScreen';
import PersonelMenuScreen from './src/screens/PersonelMenuScreen';
import PersonelSemasiScreen from './src/screens/PersonelSemasiScreen';
import PersonelIzinScreen from './src/screens/PersonelIzinScreen';
import PersonelRaporScreen from './src/screens/PersonelRaporScreen';
import GunlukYoklamaScreen from './src/screens/GunlukYoklamaScreen';
import BolgeTelsizYonetimiScreen from './src/screens/BolgeTelsizYonetimiScreen';
// Diğer ekran importları buraya eklenecek

// Otomatik çıkış süresi (milisaniye cinsinden). Örn: 15 dakika
const INACTIVITY_LIMIT = 1000 * 60 * 15;

// Splash screen'in varlıklar yüklenene kadar otomatik gizlenmesini engelle.
SplashScreen.preventAutoHideAsync();

// Sabit kullanıcı listesini bileşen dışına taşıyoruz
const mockUsers = [
  { id: 'mock-admin-id', username: 'admin', password: 'password', firstName: 'Admin', lastName: 'User', admin: true, rank: 'Amir', sicil: '12345', canSendMessage: true },
  { id: 'mock-user-id', username: 'user', password: 'password', firstName: 'Normal', lastName: 'User', admin: false, rank: 'Memur', sicil: '67890', canSendMessage: true },
];

const Stack = createNativeStackNavigator();

// Removed manual CSS injection


export default function App() {
  // Hook'lar her zaman en üst seviyede ve koşulsuz çağrılmalı.
  // Bu kısım, bileşenin her render'ında aynı sırada çalışır.
  const [fontsLoaded, fontError] = useFonts({
    'Roboto-Regular': Roboto_400Regular,
    'Roboto-Medium': Roboto_500Medium,
    'Roboto-Bold': Roboto_700Bold,
    'MaterialCommunityIcons': require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
    'material-community': require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
    'Material Design Icons': require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
  });

  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState(mockUsers);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const timerRef = useRef(null);
  const orientation = useOrientation(); // Ekran yönünü takip etmek için hook
  const lastActiveTimeRef = useRef(Date.now());

  // OTA Güncelleme Kontrolü
  useEffect(() => {
    async function onFetchUpdateAsync() {
      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          Alert.alert("Güncelleme İndiriliyor", "Yeni bir sürüm bulundu, lütfen bekleyin...", [], { cancelable: false });
          await Updates.fetchUpdateAsync();
          Alert.alert("Güncelleme Tamamlandı", "Uygulama yeniden başlatılıyor.", [
            { text: "Tamam", onPress: () => Updates.reloadAsync() }
          ]);
        }
      } catch (error) {
        // Geliştirme ortamında veya hata durumunda sessizce geç
        console.log("Güncelleme kontrol hatası: ", error);
      }
    }
    // Sadece production'da güncelleme kontrolü yap
    if (!__DEV__) {
      onFetchUpdateAsync();
    }
  }, []);

  // Splash screen'i gizlemek için bir callback fonksiyonu.
  // Fontlar yüklendiğinde veya bir hata oluştuğunda çağrılır.
  useEffect(() => {
    // Bulletproof web font injection
    if (Platform.OS === 'web') {
      const injectFonts = () => {
        const styleId = 'custom-web-fonts';
        if (document.getElementById(styleId)) return;
        const style = document.createElement('style');
        style.id = styleId;
        style.type = 'text/css';
        style.textContent = `
          @font-face {
            font-family: 'MaterialCommunityIcons';
            src: url('https://cdn.jsdelivr.net/npm/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf') format('truetype');
          }
          @font-face {
            font-family: 'material-community';
            src: url('https://cdn.jsdelivr.net/npm/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf') format('truetype');
          }
          @font-face {
            font-family: 'Material Design Icons';
            src: url('https://cdn.jsdelivr.net/npm/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf') format('truetype');
          }
        `;
        document.body.appendChild(style);
      };
      
      if (document.readyState === 'complete') {
        injectFonts();
      } else {
        window.addEventListener('load', injectFonts);
      }
    }
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Çıkış yapma fonksiyonu
  const handleLogout = useCallback(async (reason = 'manual') => {
    try {
      if (timerRef.current) clearTimeout(timerRef.current);
      await AsyncStorage.removeItem('currentUser');
      await AsyncStorage.removeItem('sessionToken');
      setUser(null);
      if (reason === 'auto') {
        Alert.alert("Oturum Kapatıldı", "Uzun süre işlem yapmadığınız için güvenliğiniz amacıyla oturumunuz otomatik olarak sonlandırıldı.");
      } else if (reason === 'duplicate_session') {
        Alert.alert("Oturum Kapatıldı", "Hesabınıza başka bir cihazdan giriş yapıldığı için bu cihazdaki oturumunuz sonlandırıldı.");
      }
    } catch (e) {
      console.error("Çıkış yapılırken hata oluştu:", e);
    }
  }, []);

  // İnaktivite zamanlayıcısını sıfırla
  const resetInactivityTimeout = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    lastActiveTimeRef.current = Date.now();
    
    if (user) {
      timerRef.current = setTimeout(() => {
        handleLogout('auto');
      }, INACTIVITY_LIMIT);
    }
  }, [user, handleLogout]);

  // Uygulama başladığında kullanıcı oturumunu kontrol et.
  useEffect(() => {
    // Güvenlik gereği uygulama her açıldığında login sayfasından başlasın.
    // Otomatik oturum açma (Auto-login) özelliği kaldırıldı.
    setIsAuthLoading(false);

    // 2. Supabase'den kullanıcıları getir ve anlık dinle
    const fetchUsers = async () => {
      const { data, error } = await supabase.from('users').select('*');
      if (error) {
        Alert.alert("Bağlantı Hatası", `Kullanıcılar çekilirken hata oluştu: ${error.message || JSON.stringify(error)}`);
        console.error("Supabase'den kullanıcılar çekilemedi:", error);
      }
      
      if (!error && data) {
        const normalizedData = data.map(u => ({
          ...u,
          firstName: u.firstName || u.first_name,
          lastName: u.lastName || u.last_name,
          canSendMessage: u.can_send_message // Yeni alan eklendi
        }));

        // mockUsers ve Supabase'den gelen kullanıcıları birleştirirken çakışmaları yönet
        const finalUsers = [...mockUsers]; // Başlangıçta mock kullanıcıları al
        normalizedData.forEach(dbUser => {
          const existingMockIndex = finalUsers.findIndex(mockUser => mockUser.username === dbUser.username);
          if (existingMockIndex !== -1) {
            // Eğer mock kullanıcı ile aynı kullanıcı adına sahip bir DB kullanıcısı varsa, DB kullanıcısını tercih et
            finalUsers[existingMockIndex] = dbUser;
          } else {
            finalUsers.push(dbUser); // Yeni DB kullanıcısını ekle
          }
        });
        
        const storedUserStr = await AsyncStorage.getItem('currentUser');
        if (storedUserStr) {
           try {
             const storedUser = JSON.parse(storedUserStr);
             const currentSessionToken = await AsyncStorage.getItem('sessionToken');
             const me = normalizedData.find(u => u.username === storedUser.username);
             if (me && me.session_token && currentSessionToken && me.session_token !== currentSessionToken) {
                // Token uyuşmuyor, başkası girmiş.
                handleLogout('duplicate_session');
             }
           } catch(e) {}
        }

        setAllUsers(finalUsers);
      }
    };

    fetchUsers();
    const channel = supabase.channel(`users_realtime_${Date.now()}`) // Unique channel name
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, fetchUsers)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []); // Boş bağımlılık dizisi, sadece bir kez çalışmasını sağlar.

  // AppState takibi: Uygulama arka plandan döndüğünde geçen süreyi kontrol et
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (user && nextAppState === 'active') {
        const elapsed = Date.now() - lastActiveTimeRef.current;
        if (elapsed >= INACTIVITY_LIMIT) {
          handleLogout('auto');
        } else {
          resetInactivityTimeout();
        }
      }
    });

    return () => subscription.remove();
  }, [user, handleLogout, resetInactivityTimeout]);

  // Canlı Konum Takibi (Her 30 saniyede bir)
  useEffect(() => {
    let intervalId;

    const startLocationTracking = async () => {
      if (!user) return;
      
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const pushLocation = async () => {
        if (AppState.currentState !== 'active') return;
        try {
          let loc = await Location.getCurrentPositionAsync({});
          const locationData = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            last_active: new Date().toISOString(),
            is_online: true
          };

          const { data, error } = await supabase
            .from('tutanaklar')
            .select('id')
            .eq('turu', 'Location')
            .eq('yazan_kullanici', user.username)
            .single();

          if (data) {
             await supabase.from('tutanaklar').update({ 
               detaylar: locationData,
               adi_soyadi: `${user.firstName} ${user.lastName}` 
             }).eq('id', data.id);
          } else {
             await supabase.from('tutanaklar').insert([{
               seri_no: `LOC-${Date.now()}`,
               turu: 'Location',
               adi_soyadi: `${user.firstName} ${user.lastName}`,
               tarih: new Date().toLocaleDateString('tr-TR'),
               yazan_kullanici: user.username,
               pdf_uri: '',
               detaylar: locationData
             }]);
          }
        } catch (e) {
          // Sessizce hatayı yoksay (Ağ kopukluğu vb. için)
        }
      };

      pushLocation(); // İlk atış
      intervalId = setInterval(pushLocation, 30000); // 30 saniyede bir
    };

    startLocationTracking();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [user]);

  // Örnek bir giriş fonksiyonu
  const handleLogin = useCallback(async (username, password) => {
    console.log('handleLogin called with:', username);
    const normalizedInput = username.trim().toLowerCase();
    const foundUser = allUsers.find(u => 
      u.username.toLowerCase() === normalizedInput && u.password === password
    );
    if (foundUser) {
      // Veritabanı formatını (snake_case) uygulama formatına (camelCase) dönüştür
      const isVekil = foundUser.permissions?.vekalet_durumu?.active === true;
      const normalizedUser = {
        ...foundUser,
        firstName: foundUser.firstName || foundUser.first_name,
        lastName: foundUser.lastName || foundUser.last_name,
        canSendMessage: foundUser.can_send_message !== undefined ? foundUser.can_send_message : (foundUser.canSendMessage !== undefined ? foundUser.canSendMessage : true),
        can_send_message: foundUser.can_send_message !== undefined ? foundUser.can_send_message : (foundUser.canSendMessage !== undefined ? foundUser.canSendMessage : true),
        admin: isVekil ? true : foundUser.admin,
        rank: isVekil ? 'Zabıta Müdürü' : foundUser.rank,
      };
      const newToken = Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);
      try {
        await supabase.from('users').update({ session_token: newToken }).eq('username', foundUser.username);
      } catch (e) {
        console.error("Oturum token kaydedilemedi", e);
      }
      await AsyncStorage.setItem('sessionToken', newToken);
      await AsyncStorage.setItem('currentUser', JSON.stringify(foundUser));
      setUser(normalizedUser);
      console.log('Login successful for:', foundUser.username);
      return true;
    }
    return false;
  }, [allUsers]);

  // Yeni kullanıcı ekleme fonksiyonu
  const handleAddUser = useCallback(async (newUser) => {
    try {
      const { data, error } = await supabase.from('users').insert([{
        username: newUser.username,
        password: newUser.password,
        first_name: newUser.firstName,
        last_name: newUser.lastName,
        rank: newUser.rank,
        sicil: newUser.sicil,
        admin: newUser.admin,
        can_send_message: newUser.canSendMessage // Yeni alan eklendi
      }]).select();
      console.log('Supabase insert response - data:', data, 'error:', error);
      if (error) {
        console.error("Supabase insert error details:", JSON.stringify(error));
        throw error;
      }
      return { success: true };
    } catch (e) {
      console.error("Kullanıcı kaydedilemedi:", e);
      return { success: false, message: e.message || "Kullanıcı kaydedilirken bir hata oluştu." };
    }
  }, []);

  // Kullanıcı silme fonksiyonu
  const handleDeleteUser = useCallback(async (usernameToDelete) => {
    // Varsayılan kullanıcıların silinmesini engelleyelim
    console.log('handleDeleteUser called for:', usernameToDelete);
    if (mockUsers.some(u => u.username === usernameToDelete)) {
      console.log('Attempted to delete mock user:', usernameToDelete);
      return { success: false, message: 'Varsayılan sistem kullanıcıları silinemez.' };
    }

    try {
      const userDoc = allUsers.find(u => u.username === usernameToDelete);
      if (userDoc && userDoc.id) {
        const { error } = await supabase.from('users').delete().eq('id', userDoc.id);
        if (error) throw error;
        return { success: true };
      }
      return { success: false, message: 'Kullanıcı veritabanında bulunamadı.' };
    } catch (e) {
      console.error("Kullanıcı silinemedi:", e);
      return { success: false, message: 'Kullanıcı silinirken bir hata oluştu.' };
    }
  }, [allUsers]);

  // Kullanıcı aktif olduğunda veya değiştiğinde zamanlayıcıyı yönet
  useEffect(() => {
    if (user) {
      resetInactivityTimeout();
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [user, resetInactivityTimeout]);

  // Aktif kullanıcının verilerini allUsers listesi güncellendikçe gerçek zamanlı senkronize et
  useEffect(() => {
    if (user && allUsers.length > 0) {
      const updatedUser = allUsers.find(u => u.username === user.username);
      if (updatedUser) {
        const isVekil = updatedUser.permissions?.vekalet_durumu?.active === true;
        const normalizedUser = {
          ...user,
          ...updatedUser,
          firstName: updatedUser.firstName || updatedUser.first_name,
          lastName: updatedUser.lastName || updatedUser.last_name,
          canSendMessage: updatedUser.can_send_message !== undefined ? updatedUser.can_send_message : (updatedUser.canSendMessage !== undefined ? updatedUser.canSendMessage : true),
          admin: isVekil ? true : updatedUser.admin,
          rank: isVekil ? 'Zabıta Müdürü' : updatedUser.rank,
        };
        // Yalnızca canSendMessage veya diğer önemli alanlar değiştiğinde state'i güncelle (sonsuz döngüyü önlemek için)
        if (
          normalizedUser.canSendMessage !== user.canSendMessage ||
          normalizedUser.admin !== user.admin ||
          normalizedUser.firstName !== user.firstName ||
          normalizedUser.lastName !== user.lastName ||
          normalizedUser.rank !== user.rank ||
          JSON.stringify(normalizedUser.permissions?.vekalet_durumu) !== JSON.stringify(user.permissions?.vekalet_durumu)
        ) {
          console.log("Aktif kullanıcı verileri güncellendi:", normalizedUser.username, "isVekil:", isVekil);
          setUser(normalizedUser);
        }
      }
    }
  }, [allUsers, user]);

  // Fontlar yüklenmediyse veya hata varsa null döndür.
  // Bu, Hook'lar çağrıldıktan sonraki koşullu render'dır, Hook sırasını etkilemez.
  if ((!fontsLoaded && !fontError) || isAuthLoading) {
    return null; // Splash screen hala gösteriliyor
  }

  // Fontlar yüklendiğinde (veya hata oluştuğunda) uygulamayı render et
  return (
    <ThemeProvider>
      <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <ErrorBoundary>
          <NavigationContainer>
            <Stack.Navigator screenOptions={{ 
              headerTintColor: '#103d7d'
            }}>
              {user === null ? (
            <Stack.Screen name="Login" options={{ headerShown: false }}>
              {props => <LoginScreen {...props} users={allUsers} onLogin={handleLogin} />}
            </Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="Home" options={{ headerShown: false }}>
                {props => <HomeScreen {...props} user={user} onLogout={handleLogout} />}
              </Stack.Screen>
              <Stack.Screen name="Yonetmelik" options={{ title: 'Yönetmelik ve Kanunlar' }}>
                {props => <YonetmelikScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="YonetmelikEkle" options={{ title: 'Yönetmelik Ekle' }} component={YonetmelikEkleScreen} />
              <Stack.Screen name="Mesaj" options={{ title: 'Mesajlar' }}>
                {props => <MesajScreen {...props} user={user} users={allUsers} />}
              </Stack.Screen>
              <Stack.Screen name="YazilanCezalar" options={{ title: 'Yazılan Tutanaklar' }}>
                {props => <YazilanCezalarScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="CezaIslemleri" options={{ title: 'Ceza Tutanakları' }}>
                {props => <CezaIslemleriScreen {...props} user={user} />}
              </Stack.Screen>

              <Stack.Screen name="PersonelMenu" options={{ headerShown: false }}>
                {props => <PersonelMenuScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="PersonelSemasi" options={{ headerShown: false }}>
                {props => <PersonelSemasiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="PersonelIzin" options={{ headerShown: false }}>
                {props => <PersonelIzinScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="PersonelRapor" options={{ headerShown: false }}>
                {props => <PersonelRaporScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="GunlukYoklama" options={{ headerShown: false }}>
                {props => <GunlukYoklamaScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="BolgeTelsizYonetimi" options={{ headerShown: false }}>
                {props => <BolgeTelsizYonetimiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen 
                name="BelediyeUcretTarifesi"
                options={{ title: 'Belediye Ücret Tarifesi' }}
              >
                {props => <BelediyeUcretTarifesiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="Dilekce" options={{ title: 'Dilekçeler' }}>
                {props => <DilekceScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="ExcelVeriGirisi" options={{ title: 'El Tutanağı' }}>
                {props => <ExcelVeriGirisiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="IdariYaptirimKararTutanagi" options={{ title: 'İdari Yaptırım Karar Tutanağı' }}>
                {props => <IdariYaptirimKararTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="TespitTutanagi" options={{ title: 'Tespit Tutanağı' }}>
                {props => <TespitTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="Ihtarname" options={{ title: 'İhtarname' }}>
                {props => <IhtarnameScreen {...props} user={user} navigation={props.navigation} route={props.route} />}
              </Stack.Screen>
              <Stack.Screen name="MuhurlemeTutanagi" options={{ title: 'Mühürleme Tutanağı' }}>
                {props => <MuhurlemeTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="MuhurFekkiTutanagi" options={{ title: 'Mühür Fekki Tutanağı' }}>
                {props => <MuhurFekkiTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="MuhurAcmaTutanagi" options={{ title: 'Mühür Açma Tutanağı' }}>
                {props => <MuhurAcmaTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="ElTutanagi" options={{ title: 'El Tutanağı' }}>
                {props => <ElTutanagiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="MuhurlemeTebligati" options={{ title: 'Mühürleme Tebligatı' }}>
                {props => <MuhurlemeTebligatiScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="CezaTutanakSorgula" options={{ title: 'Ceza Tutanak Sorgula' }} component={CezaTutanakSorgulaScreen} />
              <Stack.Screen 
                name="PDFGoruntuleme" 
                options={{ title: 'PDF Görüntüleme' }} 
                component={PDFGoruntulemeScreen} 
              />
              <Stack.Screen name="ResimGoruntuleme" options={{ title: 'Resim Görüntüleme' }} component={ResimGoruntulemeScreen} />
              <Stack.Screen name="Takip" options={{ title: 'Takip Edilecek İşler' }}>
                {props => <TakipScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="Sikayet">
                {props => <SikayetScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="SikayetOlustur" options={{ title: 'Şikayet Yönlendir' }} component={SikayetOlusturScreen} />
              <Stack.Screen name="SikayetDetay" options={{ title: 'Şikayet Detayı' }} component={SikayetDetayScreen} />
              <Stack.Screen name="Teblig" options={{ title: 'Tebliğ Evrakları' }}>
                {props => <TebligScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="BelediyeUcretTarifesiYazdir" options={{ title: 'Belediye Ücret Tarifesi Yazdır' }} component={BelediyeUcretTarifesiYazdirScreen} />
              <Stack.Screen name="UserManagement" options={{ title: 'Kullanıcı Yönetimi' }}>
                {props => <UserManagementScreen {...props} currentUser={user} users={allUsers} addUser={handleAddUser} deleteUser={handleDeleteUser} />}
              </Stack.Screen>
              <Stack.Screen name="CreateUser" options={{ title: 'Yeni Kullanıcı Oluştur' }}>
                {props => <CreateUserScreen {...props} addUser={handleAddUser} users={allUsers} />}
              </Stack.Screen>
              <Stack.Screen name="UpdateUser" options={{ title: 'Personel Güncelle' }} component={UpdateUserScreen} />
              <Stack.Screen name="SendNotificationScreen" options={{ title: 'Bildirim Gönder' }}>
                {props => <SendNotificationScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="ReportScreen" options={{ title: 'Analiz ve Raporlama' }} component={ReportScreen} />
              <Stack.Screen name="BackupScreen" options={{ title: 'Yedekleme ve Dışa Aktarma' }} component={BackupScreen} />
              <Stack.Screen name="UserProfile" options={{ title: 'Profilim' }}>
                {(props) => <UserProfileScreen {...props} user={user} />}
              </Stack.Screen>
              <Stack.Screen name="MessagePermission" options={{ title: 'Mesaj Yazma Yetkileri' }}>
                {props => <MessagePermissionScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="SikayetHarita" options={{ title: 'Şikayet Haritası' }}>
                {props => <SikayetHaritaScreen {...props} currentUser={user} />}
              </Stack.Screen>
              <Stack.Screen name="CanliTakip" options={{ title: 'Canlı Personel Takibi' }}>
                {props => <CanliTakipScreen {...props} currentUser={user} />}
              </Stack.Screen>
            </>
          )}
            </Stack.Navigator>
          </NavigationContainer>
        </ErrorBoundary>
      </View>
    </ThemeProvider>
  );
}