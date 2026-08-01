import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

const getFontSize = (size) => size;

export default function UserPasswordResetScreen({ navigation, users }) {
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const filteredUsers = users?.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    (u.firstName && u.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (u.lastName && u.lastName.toLowerCase().includes(search.toLowerCase()))
  ) || [];

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 4) {
      Alert.alert('Uyarı', 'Şifre en az 4 karakter olmalıdır.');
      return;
    }
    try {
      const { error } = await supabase
        .from('users')
        .update({ password: newPassword }) // In a real app this should be hashed, but following current app logic it's plaintext
        .eq('id', selectedUser.id);
        
      if (error) throw error;
      Alert.alert('Başarılı', `${selectedUser.username} kullanıcısının şifresi başarıyla yenilendi.`);
      setNewPassword('');
      setSelectedUser(null);
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'Şifre güncellenemedi.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {selectedUser ? (
        <View style={styles.resetCard}>
          <Pressable style={styles.backBtn} onPress={() => { setSelectedUser(null); setNewPassword(''); }}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#64748b" />
            <Text style={styles.backBtnText}>Geri Dön</Text>
          </Pressable>
          <View style={styles.selectedUserHeader}>
            <View style={styles.avatar}>
              <MaterialCommunityIcons name="account-key" size={40} color="#103d7d" />
            </View>
            <Text style={styles.selectedUserName}>{selectedUser.firstName} {selectedUser.lastName}</Text>
            <Text style={styles.selectedUserUsername}>@{selectedUser.username}</Text>
          </View>
          
          <Text style={styles.label}>Yeni Şifre</Text>
          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Yeni şifreyi girin"
            secureTextEntry
          />
          <Pressable style={styles.saveBtn} onPress={handleResetPassword}>
            <Text style={styles.saveBtnText}>Şifreyi Güncelle</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.searchContainer}>
            <MaterialCommunityIcons name="magnify" size={24} color="#64748b" />
            <TextInput 
              style={styles.searchInput}
              placeholder="Şifresi yenilenecek kullanıcıyı ara..."
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {filteredUsers.map((item, index) => (
              <Pressable key={item.id || index} style={styles.userCard} onPress={() => setSelectedUser(item)}>
                <View style={styles.avatarSmall}>
                  <MaterialCommunityIcons name="account" size={24} color="#475569" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.userFullName}>{item.firstName} {item.lastName}</Text>
                  <Text style={styles.userUsername}>@{item.username}</Text>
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
  avatarSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  userFullName: { fontSize: getFontSize(15), fontWeight: 'bold', color: '#1e293b' },
  userUsername: { fontSize: getFontSize(12), color: '#64748b' },
  resetCard: { margin: 16, backgroundColor: '#fff', padding: 20, borderRadius: 16, elevation: 3 },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backBtnText: { color: '#64748b', fontSize: getFontSize(14), fontWeight: '600', marginLeft: 4 },
  selectedUserHeader: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f0f4f8', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  selectedUserName: { fontSize: getFontSize(20), fontWeight: 'bold', color: '#1e293b' },
  selectedUserUsername: { fontSize: getFontSize(14), color: '#64748b', marginTop: 4 },
  label: { fontSize: getFontSize(14), fontWeight: '600', color: '#475569', marginBottom: 6 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: getFontSize(15), color: '#1e293b', marginBottom: 20 },
  saveBtn: { backgroundColor: '#103d7d', padding: 14, borderRadius: 8, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: getFontSize(16), fontWeight: 'bold' }
});
