import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

const getFontSize = (size) => size;

export default function UserListScreen({ navigation, users, deleteUser, currentUser }) {
  const [search, setSearch] = useState('');
  const [localUsers, setLocalUsers] = useState(users || []);

  useEffect(() => {
    setLocalUsers(users || []);
  }, [users]);

  const handleToggleStatus = (user) => {
    const isSuspended = user.permissions?.accountSuspended === true;
    const actionText = isSuspended ? 'Aktif Etmek' : 'Pasife Almak';
    
    if (user.username === currentUser.username) {
      Alert.alert('Hata', 'Kendi hesabınızı pasife alamazsınız.');
      return;
    }

    if (user.id && user.id.toString().startsWith('mock-')) {
      Alert.alert('Hata', 'Varsayılan sistem kullanıcıları pasife alınamaz.');
      return;
    }

    Alert.alert(
      'Hesap Durumu',
      `${user.firstName} ${user.lastName} kullanıcısının hesabını ${actionText} istediğinize emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Onayla', 
          onPress: async () => {
            const newPermissions = { ...(user.permissions || {}), accountSuspended: !isSuspended };
            const { error } = await supabase.from('users').update({ permissions: newPermissions }).eq('username', user.username);
            if (error) {
              Alert.alert('Hata', `İşlem gerçekleştirilemedi: ${error.message || ''}`);
            } else {
              setLocalUsers(prev => prev.map(u => u.id === user.id ? { ...u, permissions: newPermissions } : u));
              Alert.alert('Başarılı', `Kullanıcı hesabı ${isSuspended ? 'aktif edildi' : 'pasife alındı'}.`);
            }
          }
        }
      ]
    );
  };

  const confirmDelete = (usernameToDelete) => {
    if (usernameToDelete === currentUser.username) {
      Alert.alert('Hata', 'Kendi oturumunuzu silemezsiniz.');
      return;
    }

    Alert.alert(
      'Kullanıcı Silme',
      `${usernameToDelete} kullanıcısını silmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: async () => {
            const result = await deleteUser(usernameToDelete);
            if (!result || !result.success) {
              Alert.alert('Hata', result?.message || 'Silinemedi.');
            } else {
              Alert.alert('Başarılı', `${usernameToDelete} kullanıcısı silindi.`);
            }
          }
        }
      ]
    );
  };

  const filteredUsers = localUsers?.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    (u.firstName && u.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (u.lastName && u.lastName.toLowerCase().includes(search.toLowerCase()))
  ) || [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <MaterialCommunityIcons name="magnify" size={24} color="#64748b" />
        <TextInput 
          style={styles.searchInput}
          placeholder="İsim veya kullanıcı adı ara..."
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Kayıtlı Kullanıcılar ({filteredUsers.length})</Text>
        {filteredUsers.map((item, index) => (
          <View key={item.id || index} style={styles.userCard}>
            <View style={styles.userInfoWrapper}>
              <View style={styles.avatar}>
                <MaterialCommunityIcons name="account" size={32} color="#103d7d" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.userFullName}>{item.firstName} {item.lastName}</Text>
                <Text style={styles.userUsername}>@{item.username}</Text>
                <View style={styles.badgeRow}>
                  <View style={[styles.roleBadge, { backgroundColor: item.admin ? '#dbeafe' : '#f1f5f9' }]}>
                    <Text style={[styles.roleText, { color: item.admin ? '#1d4ed8' : '#475569' }]}>
                      {item.admin ? 'Yönetici' : 'Kullanıcı'}
                    </Text>
                  </View>
                  <Text style={styles.rankText}>{item.rank}</Text>
                </View>
              </View>
            </View>
            <View style={styles.cardActions}>
              <Pressable style={styles.statusBtn} onPress={() => handleToggleStatus(item)}>
                <MaterialCommunityIcons name={item.permissions?.accountSuspended ? 'account-check' : 'account-cancel'} size={20} color={item.permissions?.accountSuspended ? '#16a34a' : '#f59e0b'} />
                <Text style={[styles.statusBtnText, {color: item.permissions?.accountSuspended ? '#16a34a' : '#f59e0b'}]}>{item.permissions?.accountSuspended ? 'Aktif Et' : 'Pasife Al'}</Text>
              </Pressable>
              <Pressable style={styles.deleteBtn} onPress={() => confirmDelete(item.username)}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color="#ef4444" />
                <Text style={styles.deleteBtnText}>Sil</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 16, paddingHorizontal: 12, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
  searchInput: { flex: 1, paddingVertical: 12, paddingHorizontal: 8, fontSize: getFontSize(15), color: '#1e293b' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 20 },
  headerTitle: { fontSize: getFontSize(18), fontWeight: 'bold', color: '#1e293b', marginBottom: 12 },
  userCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  userInfoWrapper: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  userFullName: { fontSize: getFontSize(16), fontWeight: 'bold', color: '#1e293b' },
  userUsername: { fontSize: getFontSize(13), color: '#64748b', marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  roleText: { fontSize: getFontSize(11), fontWeight: 'bold' },
  rankText: { fontSize: getFontSize(12), color: '#475569', fontStyle: 'italic' },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9', gap: 10 },
  statusBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  statusBtnText: { fontSize: getFontSize(13), fontWeight: '600', marginLeft: 4 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef2f2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  deleteBtnText: { color: '#ef4444', fontSize: getFontSize(13), fontWeight: '600', marginLeft: 4 }
});
