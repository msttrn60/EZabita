import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Image, TouchableOpacity, Platform, Modal, FlatList, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';
import { useTheme } from '../context/ThemeContext';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

let Notifications;
if (Constants.appOwnership !== 'expo') {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch(e) {
    console.log('Push handler require error:', e);
  }
}

async function registerForPushNotificationsAsync() {
  let token;
  if (Constants.appOwnership === 'expo' || !Notifications) {
    console.log('Push notifications bypassed in Expo Go');
    return null;
  }
  
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return;
      }
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? 'eb8da416-7fc5-4319-a678-ce453f76c590';
      token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    } else {
      console.log('Must use physical device for Push Notifications');
    }
  } catch (e) {
    console.log('Push notification error (likely Expo Go):', e);
  }
  return token;
}

const ALL_MODULES = [
  { key: 'ceza', title: 'Tutanaklar', icon: 'file-document-edit-outline', screen: 'CezaIslemleri', perm: 'viewTutanaklar' },
  { key: 'yonetmelik', title: 'Yönetmelik ve Kanunlar', icon: 'gavel', screen: 'Yonetmelik', perm: null },
  { key: 'sikayet', title: 'Şikayetler', icon: 'hand-heart', screen: 'Sikayet', perm: null },
  { key: 'takip', title: 'Takip Edilecek İşler', icon: 'clipboard-list', screen: 'Takip', perm: 'viewTakip' },
  { key: 'mesaj', title: 'Mesaj', icon: 'message-text', screen: 'Mesaj', perm: 'viewMesaj' },
  { key: 'teblig', title: 'Tebliğ Evrakları', icon: 'file-document-outline', screen: 'Teblig', perm: null },
  { key: 'personel', title: 'Personel Bilgi', icon: 'account-group', screen: 'PersonelMenu', perm: null },
  { key: 'sikayet_harita', title: 'Şikayet Haritası', icon: 'map-marker-radius', screen: 'SikayetHarita', perm: 'viewSikayetHarita' },
  { key: 'canli_takip', title: 'Canlı Takip', icon: 'radar', screen: 'CanliTakip', perm: 'viewCanliTakip' }
];

export default function HomeScreen({ user, onLogout, navigation }) {
  const { theme, isDarkMode, toggleDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadTebligCount, setUnreadTebligCount] = useState(0);
  const [sikayetBekleyenCount, setSikayetBekleyenCount] = useState(0);
  const [sikayetBakilmayanCount, setSikayetBakilmayanCount] = useState(0);
  const [iadeCount, setIadeCount] = useState(0);
  const [bekleyenCount, setBekleyenCount] = useState(0);
  const [gecenCount, setGecenCount] = useState(0);
  const [profilePic, setProfilePic] = useState(user?.profile_picture);
  const [dilekceCount, setDilekceCount] = useState(0);

  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);

  // Fetch Notifications
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const fetchNotifications = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('*')
            .eq('turu', 'Bildirim')
            .order('eklenme_tarihi', { ascending: false })
            .limit(50);
            
          if (!error && data && isMounted) {
            const mappedData = data
              .filter(item => {
                const alici = item.detaylar?.alici_kullanici;
                if (alici) {
                  if (alici === 'DilekceYoneticileri') {
                    const canManageDilekce = user?.permissions?.canManageDilekce !== undefined ? user.permissions.canManageDilekce : (user?.admin || false);
                    if (!canManageDilekce) return false;
                  } else if (alici === 'Yöneticiler' && !user.admin) return false;
                  else if (Array.isArray(alici) && !alici.includes(user.username)) return false;
                  else if (typeof alici === 'string' && alici !== 'Yöneticiler' && alici !== 'DilekceYoneticileri' && alici !== user.username) return false;
                }
                return true;
              })
              .map(item => {
              const detaylar = item.detaylar || {};
              const okuyanlar = detaylar.okuyanlar || [];
              const is_read = okuyanlar.includes(user.username);
              
              return {
                id: item.id,
                title: detaylar.baslik || 'Sistem Bildirimi',
                message: detaylar.mesaj || '',
                created_at: item.eklenme_tarihi,
                is_read: is_read,
                type: 'sistem_bildirim',
                raw_detaylar: detaylar
              };
            });
            setNotifications(mappedData);
          }
        } catch (e) { console.log('Bildirimler çekilemedi', e); }
      };
      
      fetchNotifications();

      const fetchTebligCount = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase.from('tutanaklar').select('detaylar').eq('turu', 'Tebliğ');
          if (!error && data && isMounted) {
            let count = 0;
            data.forEach(item => {
              const d = item.detaylar || {};
              const hasRead = d.okuyanlar?.some(u => u.username === user.username);
              let isTarget = false;
              if (d.hedefKitle === 'Tümü') isTarget = true;
              if (d.hedefKitle === 'Yöneticiler' && user.admin) isTarget = true;
              if (d.hedefKitle === 'Bireysel' && d.hedefKullanicilar?.includes(user.username)) isTarget = true;
              // Yöneticiler her tebliği listeleyebiliyor ama rozette (badge) sadece kendilerine hitap edenleri görmeliler
              if (!hasRead && isTarget) count++;
            });
            setUnreadTebligCount(count);
          }
        } catch(e) {}
      };
      fetchTebligCount();

      
      const fetchDilekceCount = async () => {
        if (!user?.username) return;
        const canManageDilekce = user?.permissions?.canManageDilekce !== undefined ? user.permissions.canManageDilekce : (user?.admin || false);
        if (!canManageDilekce) {
          setDilekceCount(0);
          return;
        }
        try {
          const { data, error } = await supabase.from('dilekceler').select('id').eq('durum', 'Beklemede');
          if (!error && data) {
            setDilekceCount(data.length);
          }
        } catch(e) {}
      };
      fetchDilekceCount();

      const notifSub = supabase
        .channel(`public:tutanaklar_bildirim:${user?.username}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar', filter: `turu=eq.Bildirim` }, fetchNotifications)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar', filter: `turu=eq.Tebliğ` }, fetchTebligCount)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dilekceler' }, fetchDilekceCount)
        .subscribe();
        
      return () => {
        isMounted = false;
        supabase.removeChannel(notifSub);
      };
    }, [user?.username])
  );

  const unreadNotificationsCount = notifications.filter(n => !n.is_read).length;

  const openNotificationsModal = async () => {
    setNotificationsModalVisible(true);
    
    const unreadNotifs = notifications.filter(n => !n.is_read && n.type === 'sistem_bildirim');
    if (unreadNotifs.length > 0 && user?.username) {
      setNotifications(prev => prev.map(n => {
        if (!n.is_read && n.type === 'sistem_bildirim') {
          const updatedOkuyanlar = [...(n.raw_detaylar.okuyanlar || []), user.username];
          return { ...n, is_read: true, raw_detaylar: { ...n.raw_detaylar, okuyanlar: updatedOkuyanlar } };
        }
        return n;
      }));

      for (const notif of unreadNotifs) {
        const updatedOkuyanlar = [...(notif.raw_detaylar.okuyanlar || []), user.username];
        const newDetaylar = { ...notif.raw_detaylar, okuyanlar: updatedOkuyanlar };
        await supabase.from('tutanaklar').update({ detaylar: newDetaylar }).eq('id', notif.id);
      }
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read && notif.type === 'sistem_bildirim') {
      const updatedOkuyanlar = [...(notif.raw_detaylar.okuyanlar || []), user.username];
      const newDetaylar = { ...notif.raw_detaylar, okuyanlar: updatedOkuyanlar };
      
      await supabase.from('tutanaklar').update({ detaylar: newDetaylar }).eq('id', notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true, raw_detaylar: newDetaylar } : n));
    }
    
    setNotificationsModalVisible(false);
    
    if (notif.type === 'sistem_bildirim') {
      Alert.alert(notif.title, notif.message);
    } else if (notif.type === 'sikayet') {
      navigation.navigate('Sikayet');
    } else if (notif.type === 'mesaj') {
      navigation.navigate('Mesaj');
    } else if (notif.type === 'ihtarname') {
      navigation.navigate('Takip');
    }
  };

  // Push Token Kaydı
  useEffect(() => {
    if (Platform.OS === 'web') return; // Web does not support push notifications
    if (user?.username) {
      registerForPushNotificationsAsync().then(async (token) => {
        if (token) {
          try {
            await supabase
              .from('users')
              .update({ push_token: token })
              .eq('username', user.username);
          } catch (e) {
            console.error('Push token kaydedilemedi:', e);
          }
        }
      });
    }
  }, [user?.username]);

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
  );

  // Okunmamış mesaj sayısını hesapla
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const fetchUnreadCount = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('messages')
            .select('*');
          if (error) throw error;

          if (isMounted && data) {
            const count = data.filter(msg => !msg.read_by || !msg.read_by.includes(user.username)).length;
            setUnreadCount(count);
          }
        } catch (error) {
          console.error("Okunmamış mesaj sayısı alınamadı:", error);
        }
      };

      const fetchTutanakCounts = async () => {
        if (!user?.username) return;
        try {
          // Şikayet ve İhtarname (Takip) verilerini TEK BİR sorguda getir
          // Sadece Tamamlanmamış olanları (veya durumu belli olmayanları) veritabanından çekerek hızı artırıyoruz
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('turu, tarih, detaylar, yazan_kullanici')
            .in('turu', ['Şikayet', 'İhtarname', 'Mühürleme Tebligatı'])
            .or('detaylar->>status.neq.Tamamlandı,detaylar->>status.is.null');
            
          if (error) throw error;
          
          if (isMounted && data) {
            let sikayetBekleyen = 0;
            let sikayetBakilmayan = 0;
            let iade = 0;
            let takipBekleyen = 0;
            let takipGecen = 0;
            
            const isAdmin = user?.admin;
            const userFullName = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();
            const bugun = new Date();
            bugun.setHours(0, 0, 0, 0);

            const parseTarih = (tarihStr) => {
              if (!tarihStr) return new Date();
              const parts = tarihStr.split('.');
              if (parts.length === 3) return new Date(parts[2], parts[1] - 1, parts[0]);
              return new Date(tarihStr);
            };

            const addDays = (date, days) => {
              const result = new Date(date);
              result.setDate(result.getDate() + parseInt(days || 0));
              return result;
            };
            
            data.forEach(r => {
              const det = r.detaylar || {};
              if (det.status === 'Tamamlandı') return; 
              
              if (r.turu === 'Şikayet') {
                 const isUnassigned = !det.assigned_to || det.assigned_to === '' || det.bekleyen_atama === true;
                 const isIade = det.iade_istendi === true;
                 const isBakilmadi = det.status === 'Bakılmadı' || !det.status;
                 const isVisible = isAdmin || r.yazan_kullanici === user.username || det.assigned_to === user.username;
                 if (!isVisible) return;
                 
                 if (isIade && isAdmin) {
                   iade++;
                 } else if (isUnassigned || isBakilmadi) {
                   sikayetBakilmayan++;
                 } else {
                   sikayetBekleyen++;
                 }
              } 
              else if (r.turu === 'İhtarname' || r.turu === 'Mühürleme Tebligatı') {
                 const isVisible = isAdmin || 
                        r.yazan_kullanici === user.username ||
                        det.zabita1Ad === userFullName ||
                        det.zabita2Ad === userFullName ||
                        det.tebligEden1 === userFullName ||
                        det.tebligEden2 === userFullName ||
                        det.atanan_kullanici === userFullName;
                 if (!isVisible) return;
                 
                 let bitisTarihi;
                 if (r.turu === 'Mühürleme Tebligatı' && det.uygulanmaTarihi) {
                    bitisTarihi = parseTarih(det.uygulanmaTarihi);
                 } else {
                    const baslangicTarihi = parseTarih(r.tarih);
                    bitisTarihi = addDays(baslangicTarihi, det.sureGun || 0);
                 }
                 
                 if (det.ekSureler && Array.isArray(det.ekSureler)) {
                   const toplamEkSure = det.ekSureler.reduce((acc, curr) => acc + parseInt(curr.gun || 0), 0);
                   bitisTarihi = addDays(bitisTarihi, toplamEkSure);
                 }
                 
                 bitisTarihi.setHours(0, 0, 0, 0);
                 
                 if (bitisTarihi <= bugun) takipGecen++;
                 else takipBekleyen++;
              }
            });
            
            setSikayetBekleyenCount(sikayetBekleyen);
            setSikayetBakilmayanCount(sikayetBakilmayan);
            setIadeCount(iade);
            setBekleyenCount(takipBekleyen);
            setGecenCount(takipGecen);
          }
        } catch (e) {
          console.error("Tutanak sayıları alınamadı:", e);
        }
      };

      fetchUnreadCount();
      fetchTutanakCounts();

      // Realtime subscription for messages
      const subscription = supabase
        .channel(`public:messages:homescreen_${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, fetchUnreadCount)
        .subscribe();

      return () => {
        isMounted = false;
        supabase.removeChannel(subscription);
      };
    }, [user?.username])
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Image 
        source={require('../../assets/zabitalogo.jpg')} 
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          opacity: 0.1,
          zIndex: 0
        }} 
        resizeMode="contain" 
      />
      <ScrollView contentContainerStyle={[styles.scrollContent, { zIndex: 1 }]}>
        <View style={styles.headerContainer}>
          <View style={styles.headerLeft}>
            <Image 
              source={require('../../mudanyabelediyelogo.png')} 
              style={styles.logo} 
              resizeMode="contain" 
            />
            <View style={styles.header}>
              <Text style={[styles.brand, { color: theme.text }]}>Mudanya Belediyesi</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>E-Zabıta Uygulaması</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable style={styles.themeButton} onPress={toggleDarkMode}>
              <MaterialCommunityIcons name={isDarkMode ? "weather-sunny" : "weather-night"} size={24} color="#103d7d" />
            </Pressable>
            <Pressable style={styles.logoutButton} onPress={onLogout}>
              <MaterialCommunityIcons name="logout" size={24} color="#dc2626" />
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
          <TouchableOpacity style={[styles.userInfo, { flex: 1, marginBottom: 0, marginRight: 12, backgroundColor: theme.surface }]} onPress={() => navigation.navigate('UserProfile')} activeOpacity={0.7}>
            {profilePic ? (
               <Image source={{ uri: profilePic }} style={{ width: 45, height: 45, borderRadius: 22.5 }} />
            ) : (
               <MaterialCommunityIcons name="account-circle" size={45} color={theme.primary} />
            )}
            <View style={styles.userTextContainer}>
              <Text style={[styles.userName, { color: theme.text }]}>{user?.firstName} {user?.lastName}</Text>
              <Text style={[styles.userRank, { color: theme.textSecondary }]}>{user?.rank || 'Personel'}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.primary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={{ width: 60, height: 60, backgroundColor: theme.surface, borderRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }}
            onPress={openNotificationsModal}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="bell-outline" size={28} color={theme.primary} />
            {unreadNotificationsCount > 0 && (
              <View style={{ position: 'absolute', top: 10, right: 12, backgroundColor: '#ef4444', minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>{unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {ALL_MODULES.filter(item => {
            if (user?.admin || user?.rank?.toLowerCase().includes('müdür') || user?.rank?.toLowerCase().includes('mudur')) return true;
            if (!item.perm) return true;
            return user?.permissions && user?.permissions[item.perm];
          }).map((item) => (
            <Pressable
              key={item.key}
              style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate(item.screen)}
            >
              <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? '#0f172a' : '#f1f5f9' }]}>
                <MaterialCommunityIcons name={item.icon} size={32} color={theme.primary} />
              </View>
              {item.key === 'mesaj' && unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
              {item.key === 'teblig' && unreadTebligCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#ef4444', top: 5, right: 5, paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>{unreadTebligCount}</Text>
                </View>
              )}
              {item.key === 'dilekce' && dilekceCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#ef4444', top: 5, right: 5, paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>{dilekceCount > 99 ? '99+' : dilekceCount}</Text>
                </View>
              )}
              {item.key === 'sikayet' && iadeCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#ef4444', top: sikayetBakilmayanCount > 0 ? 25 : 5, right: 5, paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>İade Edilen: {iadeCount}</Text>
                </View>
              )}
              {item.key === 'sikayet' && sikayetBakilmayanCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#dc2626', top: 5, right: 5, paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>Bakılmayan: {sikayetBakilmayanCount}</Text>
                </View>
              )}
              {item.key === 'sikayet' && sikayetBekleyenCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#eab308', top: 5, left: 5, right: 'auto', paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>Bekleyen: {sikayetBekleyenCount}</Text>
                </View>
              )}
              {item.key === 'takip' && gecenCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#dc2626', top: 5, right: 5, paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>Geçen: {gecenCount}</Text>
                </View>
              )}
              {item.key === 'takip' && bekleyenCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#eab308', top: 5, left: 5, right: 'auto', paddingHorizontal: 6, width: 'auto', borderRadius: 10 }]}>
                  <Text style={[styles.badgeText, { fontSize: 10 }]}>Bekleyen: {bekleyenCount}</Text>
                </View>
              )}
              <Text style={[styles.cardText, { color: theme.text }]}>{item.title}</Text>
            </Pressable>
          ))}
          
          {/* Kullanıcı Yönetimi Butonu */}
          {(user?.admin || user?.rank?.toLowerCase().includes('müdür') || user?.rank?.toLowerCase().includes('mudur') || user?.permissions?.viewUserManagement) && (
            <Pressable
              style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('UserManagement')}
            >
              <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? '#0f172a' : '#f1f5f9' }]}>
                <MaterialCommunityIcons name="account-cog" size={32} color={theme.primary} />
              </View>
              <Text style={[styles.cardText, { color: theme.text }]}>Kullanıcı Yönetimi</Text>
            </Pressable>
          )}

          {/* Mesaj Yetkileri Butonu (Sadece Admin veya Yetki Atama izni olanlar) */}
          {(user?.admin || user?.rank?.toLowerCase().includes('müdür') || user?.permissions?.canAssignPermissions || user?.permissions?.vekalet_durumu?.active) && (
            <Pressable
              style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('MessagePermission')}
            >
              <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? '#0f172a' : '#f1f5f9' }]}>
                <MaterialCommunityIcons name="message-lock-outline" size={32} color={theme.primary} />
              </View>
              <Text style={[styles.cardText, { color: theme.text }]}>Mesaj Yetkileri</Text>
            </Pressable>
          )}

          {/* Analiz ve Raporlama Butonu (Sadece Müdür veya Yetki verilenler) */}
          {(user?.admin || user?.rank?.toLowerCase().includes('müdür') || user?.rank?.toLowerCase().includes('mudur') || user?.permissions?.vekalet_durumu?.active || user?.permissions?.canViewReports) && (
            <Pressable
              style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('ReportScreen')}
            >
              <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? '#0f172a' : '#f1f5f9' }]}>
                <MaterialCommunityIcons name="chart-box-outline" size={32} color={theme.primary} />
              </View>
              <Text style={[styles.cardText, { color: theme.text }]}>Analiz ve Raporlama</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Bildirimler Modalı */}
      <Modal visible={notificationsModalVisible} animationType="slide" transparent={true} onRequestClose={() => setNotificationsModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPressOut={() => setNotificationsModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1e293b' }}>Bildirimler</Text>
              <TouchableOpacity onPress={() => setNotificationsModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            {notifications.length === 0 ? (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <MaterialCommunityIcons name="bell-sleep-outline" size={48} color="#94a3b8" />
                <Text style={{ color: '#64748b', marginTop: 10 }}>Henüz bildiriminiz yok.</Text>
              </View>
            ) : (
              <FlatList 
                data={notifications}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 400 }}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={{ padding: 12, backgroundColor: item.is_read ? '#f8fafc' : '#eff6ff', borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: item.is_read ? '#f1f5f9' : '#bfdbfe' }}
                    onPress={() => handleNotificationClick(item)}
                  >
                    <Text style={{ fontWeight: item.is_read ? 'normal' : 'bold', color: '#1e293b', fontSize: 14 }}>{item.title}</Text>
                    <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>{item.message}</Text>
                    <Text style={{ color: '#94a3b8', fontSize: 11, marginTop: 6 }}>
                      {new Date(item.created_at).toLocaleDateString('tr-TR')} {new Date(item.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 40,
    paddingBottom: 40,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logo: {
    width: 60,
    height: 60,
    marginRight: 12,
  },
  header: {
    flex: 1,
  },
  brand: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#103d7d',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  themeButton: {
    padding: 12,
    marginRight: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
  },
  logoutButton: {
    padding: 12,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  userTextContainer: {
    marginLeft: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  userRank: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    minHeight: 150,
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    elevation: 2,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#ef4444',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
});
