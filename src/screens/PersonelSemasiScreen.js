import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Image, Alert, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';

export default function PersonelSemasiScreen({ navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedUserLeave, setSelectedUserLeave] = useState(null);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [usedLeaveThisYear, setUsedLeaveThisYear] = useState(0);

  const calculateDaysLeft = (donus_tarihi_str) => {
    if (!donus_tarihi_str) return null;
    let dateObj;
    if (donus_tarihi_str.includes('.')) {
       const parts = donus_tarihi_str.split('.');
       dateObj = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    } else {
       dateObj = new Date(donus_tarihi_str);
    }
    const today = new Date();
    today.setHours(0,0,0,0);
    dateObj.setHours(0,0,0,0);
    const diffTime = dateObj - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data: usersData, error } = await supabase.from('users').select('*');
      if (error) throw error;
      
      let usersToSet = (usersData || []).filter(u => u.username !== 'admin');

      const izindekiKullanicilar = usersToSet.filter(u => u.izinde_mi).map(u => u.username);
      
      if (izindekiKullanicilar.length > 0) {
        const { data: leavesData } = await supabase.from('personel_izinleri')
          .select('*')
          .in('username', izindekiKullanicilar)
          .eq('status', 'Onaylandı');
          
        if (leavesData) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          const parseDate = (dateStr) => {
            if (!dateStr) return null;
            if (dateStr.includes('.')) {
              const parts = dateStr.split('.');
              return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            }
            return new Date(dateStr);
          };

          usersToSet = usersToSet.map(u => {
            if (u.izinde_mi) {
              const userLeaves = leavesData.filter(l => l.username === u.username);
              const hasActiveLeave = userLeaves.some(l => {
                const donus = parseDate(l.donus_tarihi);
                return donus && donus > today;
              });
              
              if (!hasActiveLeave) {
                u.izinde_mi = false;
                // Arka planda DB'yi de güncelle
                supabase.from('users').update({ izinde_mi: false }).eq('username', u.username).then();
              }
            }
            return u;
          });
        }
      }

      setUsers(usersToSet);
    } catch (e) {
      Alert.alert('Hata', 'Kullanıcılar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  // Build the tree
  // root -> mudur -> amir -> komiser -> memur -> isci
  const buildTree = () => {
    const mudurler = users.filter(u => u.rank?.toLocaleLowerCase('tr-TR').includes('müdür') || u.rank?.toLocaleLowerCase('tr-TR').includes('mudur'));
    
    const getChildren = (userNode) => {
      const supervisorUsername = userNode.username;
      const rank = (userNode.rank || '').toLocaleLowerCase('tr-TR').trim();
      
      let komiser = null;
      if (rank.includes('komiser')) {
          komiser = userNode;
      } else if (rank.includes('memur') || rank.includes('işçi') || rank.includes('isci')) {
          // Kendisinin komiserini bul
          komiser = users.find(u => u.username === userNode.bagli_oldugu_kisi && (u.rank||'').toLocaleLowerCase('tr-TR').includes('komiser'));
          if (!komiser && userNode.permissions?.ekip) {
             komiser = users.find(u => u.permissions?.ekip === userNode.permissions.ekip && (u.rank||'').toLocaleLowerCase('tr-TR').includes('komiser'));
          }
      }

      if (komiser) {
        // Bu komiserin havuzunu oluştur (bağlı olanlar + aynı ekiptekiler)
        const ekip = komiser.permissions?.ekip;
        const pool = users.filter(u => 
          u.bagli_oldugu_kisi === komiser.username || 
          (ekip && u.permissions?.ekip === ekip && u.username !== komiser.username)
        );

        // Rütbelere göre grupla (havuz içinde)
        const zabitaMemurlari = pool.filter(u => {
          const r = (u.rank || '').toLocaleLowerCase('tr-TR');
          return r.includes('zabıta memuru') || r.includes('zabita memuru');
        });
        const memurlar = pool.filter(u => {
          const r = (u.rank || '').toLocaleLowerCase('tr-TR');
          return r === 'memur' || (r.includes('memur') && !r.includes('zabıta') && !r.includes('zabita'));
        });
        const isciler = pool.filter(u => {
          const r = (u.rank || '').toLocaleLowerCase('tr-TR');
          return r.includes('işçi') || r.includes('isci');
        });

        if (rank.includes('komiser')) {
          if (zabitaMemurlari.length > 0) return zabitaMemurlari;
          if (memurlar.length > 0) return memurlar;
          return isciler;
        }
        
        if (rank.includes('zabıta memuru') || rank.includes('zabita memuru')) {
          const middleIndex = Math.floor(Math.max(0, zabitaMemurlari.length - 1) / 2);
          const isMiddle = zabitaMemurlari[middleIndex]?.username === userNode.username;
          if (isMiddle) {
            if (memurlar.length > 0) return memurlar;
            return isciler;
          }
          return [];
        }

        if (rank === 'memur' || (rank.includes('memur') && !rank.includes('zabıta') && !rank.includes('zabita'))) {
          const middleIndex = Math.floor(Math.max(0, memurlar.length - 1) / 2);
          const isMiddle = memurlar[middleIndex]?.username === userNode.username;
          if (isMiddle) {
            return isciler;
          }
          return [];
        }
        
        if (rank.includes('işçi') || rank.includes('isci')) {
          return [];
        }
      }

      // Hiçbir gruba/komisere dahil değilse normal hiyerarşi
      return users.filter(u => u.bagli_oldugu_kisi === supervisorUsername);
    };

    const renderNode = (userNode, level = 0, index = 0, siblingsCount = 1) => {
      const children = getChildren(userNode);
      
      const isLeave = userNode.izinde_mi; // Gerçekte personel_izinleri tablosundan veya users'tan bakılır.
      const borderCol = isLeave ? '#ef4444' : '#10b981';

      let nodeTitle = null;
      const rank = (userNode.rank || '').toLocaleLowerCase('tr-TR');
      if (rank.includes('müdür') || rank.includes('mudur')) {
        nodeTitle = "Zabıta Müdürü";
      } else if (rank.includes('amir')) {
        nodeTitle = "Zabıta Amiri";
      } else if (rank.includes('komiser')) {
        nodeTitle = userNode.permissions?.ekip ? userNode.permissions.ekip : "Ekipsiz Komiser";
      }

      return (
        <View key={userNode.username} style={styles.nodeWrapper}>
          {/* Üst Kardeş Yatay Bağlantı Çizgileri */}
          {level > 0 && siblingsCount > 1 && (
             <View style={styles.nodeLineHorizontalWrapper}>
                 <View style={[styles.nodeLineHorizontalHalf, index === 0 ? {backgroundColor: 'transparent'} : {}]} />
                 <View style={[styles.nodeLineHorizontalHalf, index === siblingsCount - 1 ? {backgroundColor: 'transparent'} : {}]} />
             </View>
          )}

          {/* Düğümün Kendi Üst Dikey Çizgisi */}
          {level > 0 && (
             <View style={styles.nodeLineUp} />
          )}

          {nodeTitle && (
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: theme.text, marginBottom: 8, marginTop: 4 }}>{nodeTitle}</Text>
          )}
          <Pressable 
            style={[styles.userCard, { borderColor: borderCol, borderWidth: 2 }]} 
            onPress={async () => {
              setSelectedUser(userNode);
              setSelectedUserLeave(null);
              setUsedLeaveThisYear(0);
              setModalVisible(true);
              setLeaveLoading(true);
              
              const currentYear = new Date().getFullYear().toString();
              const { data } = await supabase.from('personel_izinleri')
                .select('*')
                .eq('username', userNode.username)
                .eq('status', 'Onaylandı')
                .order('olusturma_tarihi', { ascending: false });

              if (data && data.length > 0) {
                if (userNode.izinde_mi) {
                  setSelectedUserLeave(data[0]);
                }
                
                let used = 0;
                data.forEach(l => {
                  if (l.baslangic_tarihi && (l.baslangic_tarihi.includes(`.${currentYear}`) || l.baslangic_tarihi.startsWith(currentYear))) {
                    used += (l.kullanilan_gun_sayisi || 0);
                  }
                });
                setUsedLeaveThisYear(used);
              }
              
              setLeaveLoading(false);
            }}
          >
            <View style={styles.avatarPlaceholder}>
              {userNode.profile_picture ? (
                <Image source={{ uri: userNode.profile_picture }} style={styles.avatar} />
              ) : (
                <MaterialCommunityIcons name="account" size={32} color={theme.textSecondary} />
              )}
            </View>
            <Text style={styles.userName} numberOfLines={1}>{(userNode.first_name || userNode.firstName)} {(userNode.last_name || userNode.lastName)}</Text>
            <Text style={styles.userRank}>{userNode.rank}</Text>
            {userNode.sicil ? <Text style={styles.userSicil}>Sicil: {userNode.sicil}</Text> : null}
          </Pressable>

          {children.length > 0 && (
            <View style={styles.childrenWrapper}>
              {/* Connector Line */}
              <View style={styles.parentLineDown} />
              
              <View style={styles.childrenRow}>
                {children.map((c, idx) => renderNode(c, level + 1, idx, children.length))}
              </View>
            </View>
          )}
        </View>
      );
    };

    // Eğer kimse müdür değilse veya hiyerarşi yoksa, hiyerarşisi olmayanları en üstte gösterelim
    let roots = mudurler;
    if (roots.length === 0) {
      roots = users.filter(u => !u.bagli_oldugu_kisi);
    }

    return (
      <View style={styles.treeContainer}>
        {roots.map((r, idx) => renderNode(r, 0, idx, roots.length))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Personel Şeması</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {loading ? (
            <Text style={{ color: theme.text, marginTop: 20 }}>Yükleniyor...</Text>
          ) : (
            buildTree()
          )}
        </ScrollView>
      </ScrollView>

      {/* DETAY MODALI */}
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Personel İzin Bilgileri</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            
            {selectedUser && (
              <View style={styles.modalBody}>
                <View style={[styles.modalAvatarPlaceholder, { borderColor: selectedUser.izinde_mi ? '#ef4444' : '#10b981', borderWidth: 3 }]}>
                  {selectedUser.profile_picture ? (
                    <Image source={{ uri: selectedUser.profile_picture }} style={styles.modalAvatar} />
                  ) : (
                    <MaterialCommunityIcons name="account" size={48} color={theme.textSecondary} />
                  )}
                </View>
                <Text style={styles.modalName}>{(selectedUser.first_name || selectedUser.firstName)} {(selectedUser.last_name || selectedUser.lastName)}</Text>
                <Text style={[styles.modalRank, { marginBottom: 4 }]}>{selectedUser.rank}</Text>
                
                {selectedUser.permissions?.ekip && (
                  <Text style={{ fontSize: 16, color: '#103d7d', fontWeight: 'bold', marginBottom: 16 }}>
                    {selectedUser.permissions.ekip}
                  </Text>
                )}
                
                <View style={[styles.infoBox, !selectedUser.permissions?.ekip && { marginTop: 12 }]}>
                  <Text style={styles.infoText}>Kalan Bu Yılki İzin: <Text style={{ fontWeight: 'bold' }}>{selectedUser.izin_hakki_bu_yil || 0} Gün</Text></Text>
                  <Text style={styles.infoText}>Kalan Devreden İzin: <Text style={{ fontWeight: 'bold' }}>{selectedUser.izin_hakki_devreden || 0} Gün</Text></Text>
                  <Text style={styles.infoText}>Toplam Kalan İzin: <Text style={{ fontWeight: 'bold', color: '#059669' }}>{(selectedUser.izin_hakki_bu_yil || 0) + (selectedUser.izin_hakki_devreden || 0)} Gün</Text></Text>
                  <Text style={[styles.infoText, { marginTop: 8 }]}>Bu Yıl Kullanılan İzin: <Text style={{ fontWeight: 'bold', color: '#b45309' }}>{usedLeaveThisYear} Gün</Text></Text>
                </View>

                {selectedUser.izinde_mi && (
                  <View style={[styles.infoBox, { backgroundColor: '#fee2e2', borderColor: '#fca5a5' }]}>
                    <Text style={[styles.infoText, { color: '#dc2626', fontWeight: 'bold', marginBottom: 6 }]}>
                      {selectedUserLeave?.izin_turu === '[Sağlık Raporu]' ? 'Şu An Raporlu' : 'Şu An İzinde'}
                    </Text>
                    {leaveLoading ? (
                      <Text style={styles.infoText}>Bilgiler yükleniyor...</Text>
                    ) : selectedUserLeave ? (
                      <>
                        <Text style={styles.infoText}>Başlangıç: <Text style={{fontWeight:'bold'}}>{selectedUserLeave.baslangic_tarihi?.split('-').reverse().join('.') || selectedUserLeave.baslangic_tarihi}</Text></Text>
                        <Text style={styles.infoText}>Bitiş: <Text style={{fontWeight:'bold'}}>{selectedUserLeave.bitis_tarihi?.split('-').reverse().join('.') || selectedUserLeave.bitis_tarihi}</Text></Text>
                        <Text style={styles.infoText}>İşe Dönüş: <Text style={{fontWeight:'bold'}}>{selectedUserLeave.donus_tarihi?.split('-').reverse().join('.') || selectedUserLeave.donus_tarihi}</Text></Text>
                        <Text style={styles.infoText}>Süre: <Text style={{fontWeight:'bold'}}>{selectedUserLeave.kullanilan_gun_sayisi} Gün</Text></Text>
                        <Text style={[styles.infoText, { color: '#b45309', marginTop: 4, fontWeight: 'bold' }]}>
                          {selectedUserLeave.izin_turu === '[Sağlık Raporu]' ? 'Rapordan' : 'İzinden'} Dönüşüne Kalan: {calculateDaysLeft(selectedUserLeave.donus_tarihi)} Gün
                        </Text>
                        {selectedUserLeave.aciklama ? <Text style={[styles.infoText, {marginTop: 4, fontStyle: 'italic'}]}>Açıklama: {selectedUserLeave.aciklama}</Text> : null}
                      </>
                    ) : (
                      <Text style={styles.infoText}>Sistemde kayıtlı aktif izin belgesi bulunamadı.</Text>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.headerBackground, paddingVertical: 16, paddingHorizontal: 20, paddingTop: 40 },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: theme.headerText },
  scrollContent: { padding: 20, alignItems: 'center', minWidth: '100%', paddingBottom: 60 },
  treeContainer: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  nodeWrapper: { alignItems: 'center', position: 'relative', paddingHorizontal: 10 },
  nodeLineHorizontalWrapper: { position: 'absolute', top: 0, left: 0, right: 0, height: 2, flexDirection: 'row' },
  nodeLineHorizontalHalf: { flex: 1, height: 2, backgroundColor: theme.border },
  nodeLineUp: { width: 2, height: 20, backgroundColor: theme.border },
  parentLineDown: { width: 2, height: 20, backgroundColor: theme.border },
  userCard: { 
    width: 120, 
    backgroundColor: theme.surface, 
    padding: 10, 
    borderRadius: 12, 
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 3,
    zIndex: 2,
    marginTop: 4
  },
  avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.border, justifyContent: 'center', alignItems: 'center', marginBottom: 8, overflow: 'hidden' },
  avatar: { width: '100%', height: '100%' },
  userName: { fontSize: 13, fontWeight: 'bold', color: theme.text, textAlign: 'center' },
  userRank: { fontSize: 11, color: theme.textSecondary, textAlign: 'center', marginTop: 2 },
  userSicil: { fontSize: 10, color: theme.textSecondary, textAlign: 'center', marginTop: 2 },
  childrenWrapper: { alignItems: 'center', marginTop: 0 },
  childrenRow: { flexDirection: 'row', justifyContent: 'center', paddingTop: 0 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { width: '85%', backgroundColor: theme.surface, borderRadius: 16, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text },
  modalBody: { alignItems: 'center' },
  modalAvatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.border, justifyContent: 'center', alignItems: 'center', marginBottom: 12, overflow: 'hidden' },
  modalAvatar: { width: '100%', height: '100%' },
  modalName: { fontSize: 18, fontWeight: 'bold', color: theme.text, marginBottom: 4 },
  modalRank: { fontSize: 14, color: theme.textSecondary, marginBottom: 16 },
  infoBox: { width: '100%', backgroundColor: theme.background, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: theme.border, marginBottom: 12 },
  infoText: { fontSize: 14, color: theme.text, marginBottom: 4 }
});
