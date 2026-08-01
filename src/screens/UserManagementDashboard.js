import React from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Responsive fontSize helper if not imported
const getFontSize = (size) => size;

export default function UserManagementDashboard({ navigation, currentUser }) {
  const menuItems = [
    { key: 'list', title: 'Kullanıcıları Görüntüle', icon: 'account-group', screen: 'UserListScreen' },
    { key: 'notify', title: 'Bildirim Gönder', icon: 'bell-ring', screen: 'SendNotificationScreen' },
    { key: 'create', title: 'Yeni Kullanıcı Ekle', icon: 'account-plus', screen: 'CreateUserScreen' },
    { key: 'permissions', title: 'Yetki Atama', icon: 'shield-account', screen: 'UserPermissionsScreen' },
    { key: 'clothing', title: 'Kıyafet İstekleri', icon: 'tshirt-crew', screen: 'ClothingRequestsScreen' },
    { key: 'password', title: 'Şifre Yenileme', icon: 'lock-reset', screen: 'UserPasswordResetScreen' }
  ];

  const isMudurOrProxy = currentUser?.rank?.toLowerCase().includes('müdür') || currentUser?.rank?.toLowerCase().includes('mudur') || currentUser?.permissions?.vekalet_durumu?.active || currentUser?.permissions?.canViewReports;
  if (isMudurOrProxy) {
    menuItems.push({ key: 'reports', title: 'Analiz ve Raporlama', icon: 'chart-box-outline', screen: 'ReportScreen' });
  }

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
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { padding: 16, paddingTop: 20 },
  headerContainer: { marginBottom: 30 },
  header: { paddingHorizontal: 5 },
  title: { fontSize: getFontSize(28), fontWeight: '800', color: '#0f172a' },
  subtitle: { fontSize: getFontSize(14), color: '#64748b', marginTop: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#ffffff', padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 16, elevation: 2, shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, borderWidth: 1, borderColor: '#f1f5f9' },
  cardPressed: { transform: [{ scale: 0.96 }], opacity: 0.8 },
  iconWrapper: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  cardText: { fontSize: getFontSize(13), fontWeight: '700', color: '#334155', textAlign: 'center' }
});
