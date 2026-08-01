import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Image, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';

const ALL_MODULES = [
  { key: 'ceza', title: 'Tutanaklar', icon: 'file-document-edit-outline', screen: 'CezaIslemleri', perm: 'viewCezaIslemleri' },
  { key: 'yonetmelik', title: 'Yönetmelik ve Kanunlar', icon: 'gavel', screen: 'Yonetmelik', perm: 'viewYonetmelik' },
  { key: 'sikayet', title: 'Şikayetler', icon: 'hand-heart', screen: 'Sikayet', perm: 'viewSikayet' },
  { key: 'takip', title: 'Takip Edilecek İşler', icon: 'clipboard-list', screen: 'Takip', perm: 'viewTakip' },
  { key: 'mesaj', title: 'Mesaj', icon: 'message-text', screen: 'Mesaj', perm: 'viewMesaj' },
  { key: 'teblig', title: 'Tebliğ Evrakları', icon: 'file-document-outline', screen: 'Teblig', perm: 'viewTeblig' },
  { key: 'sikayet_harita', title: 'Şikayet Haritası', icon: 'map-marker-radius', screen: 'SikayetHarita', perm: 'viewSikayetHarita' },
  { key: 'canli_takip', title: 'Canlı Takip', icon: 'radar', screen: 'CanliTakip', perm: 'viewCanliTakip' }
];

export default function HomeScreen({ navigation, user, onLogout }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [sikayetBekleyenCount, setSikayetBekleyenCount] = useState(0);
  const [sikayetBakilmayanCount, setSikayetBakilmayanCount] = useState(0);
  const [iadeCount, setIadeCount] = useState(0);
  const [bekleyenCount, setBekleyenCount] = useState(0);
  const [gecenCount, setGecenCount] = useState(0);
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

      const fetchSikayetCount = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('detaylar, yazan_kullanici')
            .eq('turu', 'Şikayet');
          if (error) throw error;
          
          if (isMounted && data) {
            let bekleyen = 0;
            let bakilmayan = 0;
            let iade = 0;
            
            data.forEach(s => {
              const det = s.detaylar || {};
              const isUnassigned = !det.assigned_to || det.assigned_to === '' || det.bekleyen_atama === true;
              
              const isVisible = user?.admin || 
                                s.yazan_kullanici === user.username || 
                                det.assigned_to === user.username;
                                
              if (!isVisible) return;
              if (det.status === 'Tamamlandı') return;
              
              if (isUnassigned) {
                bakilmayan++;
              } else {
                bekleyen++;
              }
              
              if (user?.admin && det.iade_istendi === true) {
                iade++;
              }
            });

            setSikayetBekleyenCount(bekleyen);
            setSikayetBakilmayanCount(bakilmayan);
            setIadeCount(iade);
          }
        } catch (e) {
          console.error("Şikayet sayısı alınamadı:", e);
        }
      };

      const fetchTakipCount = async () => {
        if (!user?.username) return;
        try {
          const { data, error } = await supabase
            .from('tutanaklar')
            .select('tarih, detaylar, yazan_kullanici')
            .eq('turu', 'İhtarname');
          if (error) throw error;
          
          if (isMounted && data) {
            let bekleyen = 0;
            let gecen = 0;
            
            const isAdmin = user?.admin;
            const userFullName = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();
            
            const parseTarih = (tarihStr) => {
              if (!tarihStr) return new Date();
              const parts = tarihStr.split('.');
              if (parts.length === 3) {
                return new Date(parts[2], parts[1] - 1, parts[0]);
              }
              return new Date(tarihStr);
            };

            const addDays = (date, days) => {
              const result = new Date(date);
              result.setDate(result.getDate() + parseInt(days || 0));
              return result;
            };
            
            data.forEach(r => {
              const det = r.detaylar || {};
              const isVisible = isAdmin || 
                     r.yazan_kullanici === user.username ||
                     det.zabita1Ad === userFullName ||
                     det.zabita2Ad === userFullName ||
                     det.tebligEden1 === userFullName ||
                     det.tebligEden2 === userFullName ||
                     det.atanan_kullanici === userFullName;
                     
              if (!isVisible) return;
              if (det.status === 'Tamamlandı') return; 
              
              const baslangicTarihi = parseTarih(r.tarih);
              const bitisTarihi = addDays(baslangicTarihi, det.sureGun || 0);
              const bugun = new Date();
              
              bugun.setHours(0, 0, 0, 0);
              bitisTarihi.setHours(0, 0, 0, 0);
              
              if (bitisTarihi < bugun) {
                gecen++;
              } else {
                bekleyen++;
              }
            });
            
            setBekleyenCount(bekleyen);
            setGecenCount(gecen);
          }
        } catch (e) {
          console.error("Takip sayısı alınamadı:", e);
        }
      };

      fetchUnreadCount();
      fetchSikayetCount();
      fetchTakipCount();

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
    <View style={styles.container}>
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
              <Text style={styles.brand}>Mudanya Belediyesi</Text>
              <Text style={styles.subtitle}>E-Zabıta Uygulaması</Text>
            </View>
          </View>
          <Pressable style={styles.logoutButton} onPress={onLogout}>
            <MaterialCommunityIcons name="logout" size={24} color="#dc2626" />
          </Pressable>
        </View>

        <TouchableOpacity style={styles.userInfo} onPress={() => navigation.navigate('UserProfile')} activeOpacity={0.7}>
          {profilePic ? (
             <Image source={{ uri: profilePic }} style={{ width: 45, height: 45, borderRadius: 22.5 }} />
          ) : (
             <MaterialCommunityIcons name="account-circle" size={45} color="#103d7d" />
          )}
          <View style={styles.userTextContainer}>
            <Text style={styles.userName}>{user?.firstName} {user?.lastName}</Text>
            <Text style={styles.userRank}>{user?.rank || 'Personel'}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color="#103d7d" style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>

        <View style={styles.grid}>
          {ALL_MODULES.filter(item => {
            if (user?.admin || user?.rank === 'Zabıta Müdürü') return true;
            return user?.permissions && user?.permissions[item.perm];
          }).map((item) => (
            <Pressable
              key={item.key}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate(item.screen)}
            >
              <View style={styles.iconWrapper}>
                <MaterialCommunityIcons name={item.icon} size={32} color="#103d7d" />
              </View>
              {item.key === 'mesaj' && unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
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
              <Text style={styles.cardText}>{item.title}</Text>
            </Pressable>
          ))}
          
          {/* Kullanıcı Yönetimi Butonu (Sadece Admin veya Yetki Atama izni olanlar) */}
          {(user?.admin || user?.rank === 'Zabıta Müdürü' || user?.permissions?.canAssignPermissions) && (
            <Pressable
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('UserManagement')}
            >
              <View style={styles.iconWrapper}>
                <MaterialCommunityIcons name="account-cog" size={32} color="#103d7d" />
              </View>
              <Text style={styles.cardText}>Kullanıcı Yönetimi</Text>
            </Pressable>
          )}

          {/* Mesaj Yetkileri Butonu (Sadece Admin veya Yetki Atama izni olanlar) */}
          {(user?.admin || user?.rank === 'Zabıta Müdürü' || user?.permissions?.canAssignPermissions) && (
            <Pressable
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('MessagePermission')}
            >
              <View style={styles.iconWrapper}>
                <MaterialCommunityIcons name="message-lock-outline" size={32} color="#103d7d" />
              </View>
              <Text style={styles.cardText}>Mesaj Yetkileri</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
    width: 50,
    height: 50,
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
  logoutButton: {
    padding: 8,
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    marginLeft: 10,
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
});
