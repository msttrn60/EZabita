import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ClothingRequestsScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClothingData();
  }, []);

  const fetchClothingData = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('username, first_name, last_name, rank, permissions, active')
        .eq('active', true)
        .order('first_name', { ascending: true });

      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getBeden = (permissions, key) => {
    const sizes = permissions?.clothing_sizes || {};
    return sizes && sizes[key] ? sizes[key] : '-';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Kıyafet İstekleri</Text>
        <Text style={styles.subtitle}>Personelin profillerinde girdiği beden ölçüleri.</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#103d7d" style={{ marginTop: 50 }} />
      ) : (
        <ScrollView style={styles.list}>
          {users.map((u, i) => (
            <View key={i} style={styles.card}>
              <View style={styles.cardHeader}>
                <MaterialCommunityIcons name="account" size={24} color="#103d7d" />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.name}>{u.first_name} {u.last_name}</Text>
                  <Text style={styles.meta}>{u.rank} • {u.username}</Text>
                </View>
              </View>
              
              <View style={styles.sizesGrid}>
                <View style={styles.sizeBox}>
                  <Text style={styles.sizeLabel}>Şapka</Text>
                  <Text style={styles.sizeValue}>{getBeden(u.permissions, 'sapka')}</Text>
                </View>
                <View style={styles.sizeBox}>
                  <Text style={styles.sizeLabel}>Mont</Text>
                  <Text style={styles.sizeValue}>{getBeden(u.permissions, 'mont')}</Text>
                </View>
                <View style={styles.sizeBox}>
                  <Text style={styles.sizeLabel}>Gömlek</Text>
                  <Text style={styles.sizeValue}>{getBeden(u.permissions, 'gomlek')}</Text>
                </View>
                <View style={styles.sizeBox}>
                  <Text style={styles.sizeLabel}>Pantolon</Text>
                  <Text style={styles.sizeValue}>{getBeden(u.permissions, 'pantolon')}</Text>
                </View>
                <View style={styles.sizeBox}>
                  <Text style={styles.sizeLabel}>Ayakkabı</Text>
                  <Text style={styles.sizeValue}>{getBeden(u.permissions, 'ayakkabi')}</Text>
                </View>
              </View>
            </View>
          ))}
          {users.length === 0 && (
            <Text style={{ textAlign: 'center', marginTop: 20, color: '#666' }}>Kullanıcı bulunamadı.</Text>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  title: { fontSize: getFontSize(24), fontWeight: 'bold', color: '#103d7d' },
  subtitle: { fontSize: getFontSize(14), color: '#666', marginTop: 5 },
  list: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  name: { fontSize: getFontSize(16), fontWeight: 'bold', color: '#333' },
  meta: { fontSize: getFontSize(13), color: '#666' },
  sizesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  sizeBox: { backgroundColor: '#f0f4f8', padding: 10, borderRadius: 8, width: '31%', alignItems: 'center', marginBottom: 10 },
  sizeLabel: { fontSize: getFontSize(11), color: '#666', marginBottom: 4 },
  sizeValue: { fontSize: getFontSize(14), fontWeight: 'bold', color: '#103d7d' }
});
