import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Image, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';

const menuItems = [
  { key: 'ceza', title: 'Ceza Tutanakları', icon: 'file-document-edit-outline', screen: 'CezaIslemleri' },
  { key: 'yonetmelik', title: 'Yönetmelik ve Kanunlar', icon: 'gavel', screen: 'Yonetmelik' },
  { key: 'mesaj', title: 'Mesaj', icon: 'message-text', screen: 'Mesaj' },
  { key: 'takip', title: 'Takip Edilecek İşler', icon: 'clipboard-list', screen: 'Takip' },
  { key: 'sikayet', title: 'Şikayetler', icon: 'hand-heart', screen: 'Sikayet' },
  { key: 'teblig', title: 'Tebliğ Evrakları', icon: 'file-document-outline', screen: 'Teblig' },
];

export default function HomeScreen({ navigation, user, onLogout }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [sikayetCount, setSikayetCount] = useState(0);
  const [iadeCount, setIadeCount] = useState(0);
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
            .select('detaylar')
            .eq('turu', 'Şikayet');
          if (error) throw error;
          
          if (isMounted && data) {
            if (user?.admin) {
              // Yöneticiler için atanmamış veya yeni atama bekleyen şikayetler
              const unassignedCount = data.filter(s => 
                !s.detaylar?.assigned_to || 
                s.detaylar?.assigned_to === '' || 
                s.detaylar?.bekleyen_atama === true
              ).length;
              setSikayetCount(unassignedCount);

              const returnedCount = data.filter(s => 
                s.detaylar?.iade_istendi === true
              ).length;
              setIadeCount(returnedCount);
            } else {
              // Personel için kendisine atanan ve tamamlanmayan şikayetler
              const count = data.filter(s => 
                s.detaylar?.assigned_to === user.username && 
                s.detaylar?.status !== 'Tamamlandı'
              ).length;
              setSikayetCount(count);
              setIadeCount(0); // Personel için iade bildirimi yok
            }
          }
        } catch (e) {
          console.error("Şikayet sayısı alınamadı:", e);
        }
      };

      fetchUnreadCount();
      fetchSikayetCount();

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
          {[
            ...menuItems,
            ...(user?.admin ? [
              { 
                key: 'user_mgmt', 
                title: 'Kullanıcı Yönetimi', 
                icon: 'account-cog', 
                screen: 'UserManagement' 
              },
              {
                key: 'msg_perm',
                title: 'Mesaj Yetkileri',
                icon: 'message-lock-outline',
                screen: 'MessagePermission'
              },
              {
                key: 'sikayet_harita',
                title: 'Şikayet Haritası',
                icon: 'map-marker-radius',
                screen: 'SikayetHarita'
              },
              {
                key: 'canli_takip',
                title: 'Canlı Takip',
                icon: 'radar',
                screen: 'CanliTakip'
              }
            ] : [])
          ].map((item) => (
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
                <View style={[styles.badge, { backgroundColor: '#ef4444', left: 10, right: 'auto' }]}>
                  <Text style={styles.badgeText}>{iadeCount > 9 ? '9+' : iadeCount}</Text>
                </View>
              )}
              {item.key === 'sikayet' && sikayetCount > 0 && (
                <View style={[styles.badge, { backgroundColor: '#eab308' }]}>
                  <Text style={styles.badgeText}>{sikayetCount > 9 ? '9+' : sikayetCount}</Text>
                </View>
              )}
              <Text style={styles.cardText}>{item.title}</Text>
            </Pressable>
          ))}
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
