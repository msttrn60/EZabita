import React, { useState, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';

export default function SikayetScreen({ navigation, route, user }) {
  const currentUser = user || route.params?.user;
  const [sikayetler, setSikayetler] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchSikayetler();
    }, [])
  );

  const fetchSikayetler = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Şikayet')
        .order('eklenme_tarihi', { ascending: false });

      if (!currentUser?.admin) {
        // Personel sadece kendisine atananları görür
        // JSONB column filtering in Supabase can be tricky.
        // We fetch all "Şikayet" and filter in memory since table is small enough for now, 
        // or we can use the appropriate operator if we had postgres access.
        const { data, error } = await query;
        if (error) throw error;
        const filtered = data.filter(d => 
          d.detaylar?.assigned_to === currentUser?.username || 
          d.yazan_kullanici === currentUser?.username
        );
        setSikayetler(filtered);
      } else {
        // Admin hepsini (veya sadece kendi yönlendirdiklerini) görür
        const { data, error } = await query;
        if (error) throw error;
        setSikayetler(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (s) => {
    if (s === 'Tamamlandı') return '#16a34a';
    if (s === 'Bakılıyor') return '#eab308';
    return '#ef4444';
  };

  const getStats = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let aylikTamamlanan = 0;
    let yillikTamamlanan = 0;
    let bekleyen = 0;
    let atanmayan = 0;

    sikayetler.forEach(s => {
      const date = new Date(s.eklenme_tarihi);
      const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      const isThisYear = date.getFullYear() === currentYear;
      const status = s.detaylar?.status;
      const isUnassigned = !s.detaylar?.assigned_to || s.detaylar?.assigned_to === '' || s.detaylar?.bekleyen_atama === true;

      if (status === 'Tamamlandı') {
        if (isThisMonth) aylikTamamlanan++;
        if (isThisYear) yillikTamamlanan++;
      } else {
        if (isUnassigned) {
          atanmayan++;
        } else {
          bekleyen++;
        }
      }
    });

    return { aylikTamamlanan, yillikTamamlanan, bekleyen, atanmayan };
  };

  const stats = currentUser?.admin ? getStats() : null;

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#103d7d" style={{ marginTop: 50 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Şikayet ve Görevler</Text>
            <Text style={styles.subtitle}>
              {currentUser?.admin ? 'Yönlendirdiğiniz şikayetleri ve durumlarını takip edin.' : 'Size atanan şikayetleri görüntüleyin ve durumlarını güncelleyin.'}
            </Text>
          </View>

          {currentUser?.admin && sikayetler.length > 0 && (
            <View style={styles.statsContainer}>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={{ paddingRight: 16 }}
              >
                <View style={[styles.statBox, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1 }]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#dcfce7' }]}>
                    <MaterialCommunityIcons name="calendar-check" size={24} color="#16a34a" />
                  </View>
                  <Text style={[styles.statValue, { color: '#16a34a' }]}>{stats.aylikTamamlanan}</Text>
                  <Text style={styles.statLabel}>Aylık Tamamlanan</Text>
                </View>

                <View style={[styles.statBox, { backgroundColor: '#f0f9ff', borderColor: '#bae6fd', borderWidth: 1 }]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e0f2fe' }]}>
                    <MaterialCommunityIcons name="check-decagram" size={24} color="#0284c7" />
                  </View>
                  <Text style={[styles.statValue, { color: '#0284c7' }]}>{stats.yillikTamamlanan}</Text>
                  <Text style={styles.statLabel}>Yıllık Tamamlanan</Text>
                </View>

                <View style={[styles.statBox, { backgroundColor: '#fefce8', borderColor: '#fef08a', borderWidth: 1 }]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#fef9c3' }]}>
                    <MaterialCommunityIcons name="clock-outline" size={24} color="#ca8a04" />
                  </View>
                  <Text style={[styles.statValue, { color: '#ca8a04' }]}>{stats.bekleyen}</Text>
                  <Text style={styles.statLabel}>Bekleyen İşler</Text>
                </View>

                <View style={[styles.statBox, { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }]}>
                  <View style={[styles.iconContainer, { backgroundColor: '#fee2e2' }]}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={24} color="#dc2626" />
                  </View>
                  <Text style={[styles.statValue, { color: '#dc2626' }]}>{stats.atanmayan}</Text>
                  <Text style={styles.statLabel}>Atama Bekleyen</Text>
                </View>
              </ScrollView>
            </View>
          )}

          {sikayetler.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="clipboard-check-outline" size={64} color="#94a3b8" />
              <Text style={styles.emptyTitle}>Henüz bir kayıt bulunmuyor</Text>
            </View>
          ) : (
            sikayetler.map(s => {
              const isIade = s.detaylar?.iade_istendi;
              const isBekleyen = s.detaylar?.bekleyen_atama;
              
              let cardStyle = [styles.card];
              if (isBekleyen) cardStyle.push({ borderColor: '#ef4444', borderWidth: 2 });
              else if (isIade) cardStyle.push({ borderColor: '#f59e0b', borderWidth: 2 });

              return (
                <Pressable 
                  key={s.id} 
                  style={cardStyle}
                  onPress={() => navigation.navigate('SikayetDetay', { sikayet: s, currentUser: currentUser })}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardDate}>{new Date(s.eklenme_tarihi).toLocaleDateString('tr-TR')}</Text>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      {isBekleyen && (
                        <View style={[styles.badge, { backgroundColor: '#ef4444' }]}>
                          <Text style={styles.badgeText}>YENİ ATAMA BEKLİYOR</Text>
                        </View>
                      )}
                      {isIade && !isBekleyen && (
                        <View style={[styles.badge, { backgroundColor: '#f59e0b' }]}>
                          <Text style={styles.badgeText}>İADE TALEP EDİLDİ</Text>
                        </View>
                      )}
                      {!isBekleyen && !isIade && (
                        <View style={[styles.badge, { backgroundColor: getStatusColor(s.detaylar?.status) }]}>
                          <Text style={styles.badgeText}>{s.detaylar?.status || 'Bilinmiyor'}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={styles.cardTitle}>{s.detaylar?.konu || 'Konu Belirtilmemiş'}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>{s.detaylar?.aciklama}</Text>
                  <View style={styles.adminFooter}>
                    <MaterialCommunityIcons name="account-arrow-right" size={16} color="#64748b" />
                    <Text style={styles.adminFooterText}>
                      Atayan: <Text style={{fontWeight: 'bold'}}>{s.yazan_kullanici || 'Admin'}</Text> • Atanan: <Text style={{fontWeight: 'bold'}}>{s.detaylar?.assigned_to || 'Yok'}</Text>
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}

      {currentUser?.admin && (
        <Pressable 
          style={styles.fab} 
          onPress={() => navigation.navigate('SikayetOlustur', { user: currentUser })}
        >
          <MaterialCommunityIcons name="plus" size={30} color="#fff" />
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContainer: { padding: 16, paddingBottom: 100 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  statsContainer: { marginBottom: 20 },
  statBox: { 
    width: 140, 
    height: 140, 
    padding: 16, 
    borderRadius: 16, 
    marginRight: 12, 
    justifyContent: 'space-between',
    elevation: 2, 
    shadowColor: '#000', 
    shadowOpacity: 0.05, 
    shadowRadius: 5 
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  statLabel: { fontSize: 13, color: '#64748b', fontWeight: 'bold' },
  statValue: { fontSize: 24, fontWeight: '900' },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, color: '#64748b', marginTop: 16, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardDate: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#64748b' },
  adminFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  adminFooterText: { fontSize: 12, color: '#64748b', marginLeft: 4 },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#103d7d', alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } }
});