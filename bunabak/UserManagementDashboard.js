import React from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Responsive fontSize helper if not imported
const getFontSize = (size) => size;

export default function UserManagementDashboard({ navigation, currentUser }) {
  const menuItems = [
    { key: 'create', title: 'Yeni Kullanıcı Oluştur', icon: 'account-plus', screen: 'CreateUserScreen' },
    { key: 'list', title: 'Kayıtlı Kullanıcılar', icon: 'account-group', screen: 'UserListScreen' },
    { key: 'permissions', title: 'Yetki Atama', icon: 'shield-account', screen: 'UserPermissionsScreen' },
    { key: 'password', title: 'Şifre Yenileme', icon: 'lock-reset', screen: 'UserPasswordResetScreen' },
    { key: 'reports', title: 'Raporlama ve İstatistik', icon: 'chart-box-outline', screen: 'ReportScreen' }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Kullanıcı Yönetimi</Text>
            <Text style={styles.subtitle}>Personel işlemlerini buradan yönetebilirsiniz.</Text>
          </View>
        </View>

        <View style={styles.grid}>
          {menuItems.map((item) => (
            <Pressable
              key={item.key}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate(item.screen)}
            >
              <View style={styles.iconWrapper}>
                <MaterialCommunityIcons name={item.icon} size={32} color="#103d7d" />
              </View>
              <Text style={styles.cardText}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 16, paddingTop: 20 },
  headerContainer: { marginBottom: 30 },
  header: { paddingHorizontal: 5 },
  title: { fontSize: getFontSize(28), fontWeight: 'bold', color: '#103d7d' },
  subtitle: { fontSize: getFontSize(14), color: '#666', marginTop: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#fff', padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  cardPressed: { transform: [{ scale: 0.96 }], opacity: 0.8 },
  iconWrapper: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#f0f4f8', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  cardText: { fontSize: getFontSize(14), fontWeight: '600', color: '#333', textAlign: 'center' }
});
