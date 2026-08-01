import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, TextInput, Switch } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

const getFontSize = (size) => size;

const defaultPermissions = {
  canAssignPermissions: false,
  canCreateSikayet: false,
  canAssignTakip: false,
  viewCezaIslemleri: false,
  viewYonetmelik: false,
  viewSikayet: false,
  viewTakip: false,
  viewMesaj: false,
  viewTeblig: false,
  viewSikayetHarita: false,
  viewCanliTakip: false,
  canAssignSikayet: false,
  canCancelTutanak: false
};

const permissionLabels = {
  canAssignPermissions: 'Yetki Atama (Başkalarına Yetki Verebilir)',
  canCreateSikayet: 'Şikayet Oluşturma ve Yönlendirme Yetkisi',
  canAssignTakip: 'Takip Ekranı Görevlendirme Yetkisi',
  viewCezaIslemleri: 'Tutanaklar Modülüne Erişim',
  viewYonetmelik: 'Yönetmelik ve Kanunlar Modülüne Erişim',
  viewSikayet: 'Şikayetler Modülüne Erişim',
  viewTakip: 'Takip Edilecek İşler Modülüne Erişim',
  viewMesaj: 'Mesaj Modülüne Erişim',
  viewTeblig: 'Tebliğ Evrakları Modülüne Erişim',
  viewSikayetHarita: 'Şikayet Haritasına Erişim',
  viewCanliTakip: 'Canlı Takip Modülüne Erişim',
  canAssignSikayet: 'Şikayet Atama Yetkisi',
  canCancelTutanak: '⛔ Tutanak İptal Etme Yetkisi'
};

export default function UserPermissionsScreen({ navigation, currentUser, users }) {
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userPermissions, setUserPermissions] = useState({});
  const [loading, setLoading] = useState(false);

  // Sadece Müdür veya yetki devredilmiş kişiler bu ekrana girebilir. App.js'den bu butonu gizleyeceğiz ama güvenlik için burada da kontrol edelim.
  const hasAccess = currentUser?.rank === 'Zabıta Müdürü' || currentUser?.permissions?.canAssignPermissions;

  const filteredUsers = users?.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    (u.firstName && u.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (u.lastName && u.lastName.toLowerCase().includes(search.toLowerCase()))
  ) || [];

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    // user.permissions objesini kontrol et, yoksa default'ları yükle
    let perms = { ...defaultPermissions };
    if (user.permissions && typeof user.permissions === 'object') {
      perms = { ...defaultPermissions, ...user.permissions };
    }
    setUserPermissions(perms);
  };

  const togglePermission = (key, value) => {
    setUserPermissions(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const savePermissions = async () => {
    setLoading(true);
    if (selectedUser.id && selectedUser.id.toString().startsWith('mock-')) {
      Alert.alert('Hata', 'Varsayılan sistem kullanıcılarının yetkileri değiştirilemez.');
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase
        .from('users')
        .update({ permissions: userPermissions })
        .eq('username', selectedUser.username);
        
      if (error) throw error;
      
      // Kullanıcıya bildirim gönder
      try {
        await supabase.from('tutanaklar').insert([{
          turu: 'Bildirim',
          seri_no: `BLD-${Date.now()}`,
          tarih: new Date().toLocaleDateString('tr-TR'),
          detaylar: {
            baslik: 'Yetkileriniz Güncellendi',
            mesaj: 'Hesap yetkileriniz sistem yöneticisi tarafından güncellenmiştir. Değişiklikleri görmek için uygulamayı kapatıp açmanız gerekebilir.',
            saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            gonderen: currentUser?.username || 'Sistem',
            gonderen_adi: 'Sistem Yöneticisi',
            alici_kullanici: selectedUser.username
          }
        }]);
      } catch (e) { console.log('Bildirim gönderilemedi', e); }

      Alert.alert('Başarılı', `${selectedUser.firstName} ${selectedUser.lastName} için yetkiler güncellendi.`);
      // Listeyi güncellemek için bir App reload veya allUsers state tetiklemesi gerekebilir
      // Şimdilik selected user kapatılıyor
      setSelectedUser(null);
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'Yetkiler güncellenemedi.');
    } finally {
      setLoading(false);
    }
  };

  if (!hasAccess) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <MaterialCommunityIcons name="shield-lock-outline" size={64} color="#ef4444" />
        <Text style={{ fontSize: 18, color: '#1e293b', marginTop: 16, fontWeight: 'bold' }}>Yetkisiz Erişim</Text>
        <Text style={{ fontSize: 14, color: '#64748b', marginTop: 8, textAlign: 'center', paddingHorizontal: 20 }}>Bu ekrana sadece Zabıta Müdürü veya yetki atama iznine sahip yöneticiler girebilir.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {selectedUser ? (
        <View style={styles.permissionsContainer}>
          <Pressable style={styles.backBtn} onPress={() => setSelectedUser(null)}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#64748b" />
            <Text style={styles.backBtnText}>Geri Dön</Text>
          </Pressable>
          
          <View style={styles.selectedUserHeader}>
            <Text style={styles.selectedUserName}>{selectedUser.firstName} {selectedUser.lastName}</Text>
            <Text style={styles.selectedUserRank}>{selectedUser.rank} (@{selectedUser.username})</Text>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
            
            <View style={[styles.permissionRow, { flexDirection: 'column', alignItems: 'flex-start', zIndex: 10, paddingVertical: 16 }]}>
              <View style={{ marginBottom: 10 }}>
                <Text style={styles.permissionLabel}>Ekip Ataması</Text>
                <Text style={{fontSize: 12, color: '#64748b', marginTop: 4}}>Personeli atamak istediğiniz ekibi seçin:</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {['Ekip Yok', 'Ekip 1', 'Ekip 2', 'Ekip 3', 'Ekip 4', 'Ekip 5', 'Mobil Ekip', 'Gece Ekibi'].map((ekipName) => {
                  const val = ekipName === 'Ekip Yok' ? '' : ekipName;
                  const isSelected = (userPermissions.ekip || '') === val;
                  return (
                    <Pressable 
                      key={ekipName}
                      onPress={() => togglePermission('ekip', val)}
                      style={{ 
                        paddingHorizontal: 12, paddingVertical: 8, 
                        borderRadius: 8, borderWidth: 1, 
                        borderColor: isSelected ? '#16a34a' : '#cbd5e1', 
                        backgroundColor: isSelected ? '#d1fae5' : '#f8fafc',
                        marginRight: 6, marginBottom: 6
                      }}
                    >
                      <Text style={{ 
                        color: isSelected ? '#065f46' : '#334155', 
                        fontWeight: isSelected ? 'bold' : 'normal',
                        fontSize: 13
                      }}>{ekipName}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {Object.keys(defaultPermissions).map((key) => (
              <View key={key} style={styles.permissionRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.permissionLabel}>{permissionLabels[key]}</Text>
                </View>
                <Switch
                  value={userPermissions[key]}
                  onValueChange={() => togglePermission(key, !userPermissions[key])}
                  trackColor={{ false: '#cbd5e1', true: '#bbf7d0' }}
                  thumbColor={userPermissions[key] ? '#16a34a' : '#f8fafc'}
                />
              </View>
            ))}
          </ScrollView>

          <Pressable style={styles.saveBtn} onPress={savePermissions} disabled={loading}>
            <Text style={styles.saveBtnText}>{loading ? 'Kaydediliyor...' : 'Yetkileri Kaydet'}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.searchContainer}>
            <MaterialCommunityIcons name="magnify" size={24} color="#64748b" />
            <TextInput 
              style={styles.searchInput}
              placeholder="Yetkisi düzenlenecek personeli ara..."
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {filteredUsers.map((item, index) => (
              <Pressable key={item.id || index} style={styles.userCard} onPress={() => handleSelectUser(item)}>
                <View style={styles.avatarSmall}>
                  <MaterialCommunityIcons name="shield-account" size={24} color="#103d7d" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.userFullName}>{item.firstName} {item.lastName}</Text>
                  <Text style={styles.userUsername}>{item.rank} (@{item.username})</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={24} color="#cbd5e1" />
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 16, paddingHorizontal: 12, borderRadius: 12, elevation: 2 },
  searchInput: { flex: 1, paddingVertical: 12, paddingHorizontal: 8, fontSize: getFontSize(15), color: '#1e293b' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 20 },
  userCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, elevation: 1 },
  avatarSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0f4f8', alignItems: 'center', justifyContent: 'center' },
  userFullName: { fontSize: getFontSize(15), fontWeight: 'bold', color: '#1e293b' },
  userUsername: { fontSize: getFontSize(12), color: '#64748b' },
  permissionsContainer: { flex: 1, margin: 16, backgroundColor: '#fff', padding: 20, borderRadius: 16, elevation: 3 },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtnText: { color: '#64748b', fontSize: getFontSize(14), fontWeight: '600', marginLeft: 4 },
  selectedUserHeader: { marginBottom: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  selectedUserName: { fontSize: getFontSize(20), fontWeight: 'bold', color: '#103d7d' },
  selectedUserRank: { fontSize: getFontSize(14), color: '#64748b', marginTop: 4 },
  permissionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  permissionLabel: { fontSize: getFontSize(15), color: '#334155', fontWeight: '500' },
  saveBtn: { backgroundColor: '#103d7d', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: getFontSize(16), fontWeight: 'bold' }
});
