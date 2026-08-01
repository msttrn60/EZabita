import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Switch, Alert, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';

export default function MessagePermissionScreen({ navigation, currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('first_name', { ascending: true });

    if (error) {
      Alert.alert('Hata', 'Kullanıcılar yüklenemedi.');
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  };

  const togglePermission = async (userId, currentStatus) => {
    setUpdating(true);
    const { error } = await supabase
      .from('users')
      .update({ can_send_message: !currentStatus })
      .eq('id', userId);

    if (error) {
      Alert.alert('Hata', `Yetki güncellenemedi: ${error.message || error}`);
    } else {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, can_send_message: !currentStatus } : u));
    }
    setUpdating(false);
  };

  const bulkToggle = async (status) => {
    const isMudur = currentUser?.rank === 'Zabıta Müdürü';
    Alert.alert(
      status ? 'Mesaj Bölümünü Aç' : 'Mesaj Bölümünü Kapat',
      `Tüm kullanıcıların (yetkiniz dahilindeki) mesaj yazma yetkisini ${status ? 'açmak' : 'kapatmak'} istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Evet',
          onPress: async () => {
            setUpdating(true);
            const updateQuery = supabase.from('users').update({ can_send_message: status });
            
            if (isMudur) {
              updateQuery.neq('username', currentUser?.username);
            } else {
              updateQuery.eq('admin', false);
            }

            const { error } = await updateQuery;

            if (error) {
              Alert.alert('Hata', `Toplu işlem başarısız oldu: ${error.message || error}`);
            } else {
              setUsers(prev => prev.map(u => {
                if (u.username === currentUser?.username) return u;
                if (!isMudur && u.admin) return u;
                return { ...u, can_send_message: status };
              }));
              Alert.alert('Başarılı', `Tüm standart kullanıcılar için mesaj yazma yetkisi ${status ? 'açıldı' : 'kapatıldı'}.`);
            }
            setUpdating(false);
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#103d7d" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mesaj Yazma Yetkileri</Text>
        <Text style={styles.subtitle}>Kullanıcıların mesaj gönderme yetkilerini yönetin.</Text>
      </View>

      <View style={styles.bulkActions}>
        <Pressable style={[styles.bulkButton, { backgroundColor: '#dc2626' }]} onPress={() => bulkToggle(false)} disabled={updating}>
          <MaterialCommunityIcons name="message-off" size={20} color="#fff" />
          <Text style={styles.bulkButtonText}>Herkesi Engelle</Text>
        </Pressable>
        <Pressable style={[styles.bulkButton, { backgroundColor: '#059669' }]} onPress={() => bulkToggle(true)} disabled={updating}>
          <MaterialCommunityIcons name="message-text" size={20} color="#fff" />
          <Text style={styles.bulkButtonText}>Tümünü Aç</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {users.map((user) => {
          const isMudur = currentUser?.rank === 'Zabıta Müdürü';
          const isDisabled = (user.admin && !isMudur) || updating || user.username === currentUser?.username;

          return (
            <View key={user.id} style={styles.userRow}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.first_name} {user.last_name}</Text>
                <Text style={styles.userMeta}>@{user.username} • {user.admin ? 'Yönetici' : 'Kullanıcı'}</Text>
              </View>
              <Switch
                value={user.can_send_message}
                onValueChange={() => togglePermission(user.id, user.can_send_message)}
                disabled={isDisabled}
                trackColor={{ false: "#fee2e2", true: "#d1fae5" }}
                thumbColor={user.can_send_message ? "#059669" : "#dc2626"}
              />
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef2f8' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 20 },
  title: { fontSize: getFontSize(22), fontWeight: '700', color: '#103d7d' },
  subtitle: { marginTop: 6, color: '#5d7a9c', fontSize: getFontSize(14) },
  bulkActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 15, gap: 10 },
  bulkButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, elevation: 2 },
  bulkButtonText: { color: '#fff', fontWeight: '700', marginLeft: 8, fontSize: 13 },
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  userRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 16, marginBottom: 10, elevation: 2 },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '700', color: '#103d7d' },
  userMeta: { color: '#64748b', fontSize: 12, marginTop: 2 }
});