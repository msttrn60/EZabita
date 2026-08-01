import { useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const filters = ['Tümü', 'Hazır', 'Beklemede', 'Acil'];
const dataItems = [
  { id: 1, title: 'Ceza Tutanakları', type: 'Hazır' },
  { id: 2, title: 'Yönetmelik ve Kanunlar', type: 'Beklemede' },
  { id: 3, title: 'Mesaj', type: 'Acil' },
  { id: 4, title: 'Takip Edilecek İşler', type: 'Hazır' },
  { id: 5, title: 'Şikayetler', type: 'Beklemede' },
  { id: 6, title: 'Tebliğ Evrakları', type: 'Acil' },
];

export default function AdminHomeScreen({ navigation, user }) {
  const [selectedFilter, setSelectedFilter] = useState('Tümü');

  const visibleItems = useMemo(
    () => (selectedFilter === 'Tümü' ? dataItems : dataItems.filter((item) => item.type === selectedFilter)),
    [selectedFilter]
  );

  return (
    <SafeAreaView style={styles.page}>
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
      <ScrollView contentContainerStyle={[styles.scrollContainer, { zIndex: 1 }]}>
        <View style={styles.header}>
          <Text style={styles.brand}>Hoş geldiniz, {user?.firstName} {user?.lastName}</Text>
          <Text style={styles.subtitle}>Yönetici panelinde verileri filtreleyebilir ve kullanıcı ekleyebilirsiniz.</Text>
        </View>

        <View style={styles.filterRow}>
          {filters.map((filter) => (
            <Pressable
              key={filter}
              style={[styles.filterButton, selectedFilter === filter && styles.filterButtonActive]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text style={[styles.filterText, selectedFilter === filter && styles.filterTextActive]}>{filter}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.sectionTitle}>Yönetici Bağlantıları</Text>
          <View style={styles.linkRow}>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('Takip')}>
              <MaterialCommunityIcons name="clipboard-list" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Takip</Text>
            </Pressable>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('Sikayet')}>
              <MaterialCommunityIcons name="account-alert" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Şikayet</Text>
            </Pressable>
          </View>
          <View style={styles.linkRow}>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('Mesaj')}>
              <MaterialCommunityIcons name="message-text" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Mesaj</Text>
            </Pressable>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('Teblig')}>
              <MaterialCommunityIcons name="file-document-outline" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Tebliğ</Text>
            </Pressable>
          </View>
          <View style={styles.linkRow}>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('Yonetmelik')}>
              <MaterialCommunityIcons name="book-open-variant" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Yönetmelik</Text>
            </Pressable>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('YazilanCezalar')}>
              <MaterialCommunityIcons name="file-document-multiple" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Yazılan Tutanaklar</Text>
            </Pressable>
          </View>
          <View style={styles.linkRow}>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('MessagePermission')}>
              <MaterialCommunityIcons name="message-lock-outline" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Mesaj Yetkileri</Text>
            </Pressable>
            <Pressable style={styles.linkCard} onPress={() => navigation.navigate('UserManagement')}>
              <MaterialCommunityIcons name="account-cog" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Kullanıcı Yönetimi</Text>
            </Pressable>
          </View>
          <View style={styles.linkRow}>
            <Pressable style={[styles.linkCard, { width: '48%' }]} onPress={() => navigation.navigate('SikayetHarita')}>
              <MaterialCommunityIcons name="map-marker-radius" size={28} color="#103d7d" />
              <Text style={styles.linkLabel}>Şikayet Haritası</Text>
            </Pressable>
            <Pressable style={[styles.linkCard, { width: '48%', backgroundColor: '#eef2f8' }]} onPress={() => navigation.navigate('SendNotificationScreen')}>
              <MaterialCommunityIcons name="bell-ring" size={28} color="#eab308" />
              <Text style={styles.linkLabel}>Bildirim Gönder</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Filtrelenmiş Veriler</Text>
          {visibleItems.map((item) => (
            <View key={item.id} style={styles.listItem}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemType}>{item.type}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  brand: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    marginTop: 6,
    color: '#3d576f',
    fontSize: 15,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  filterButton: {
    backgroundColor: '#f4f7fb',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
    minWidth: '23%',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#103d7d',
  },
  filterText: {
    color: '#103d7d',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  userCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  managementButton: {
    backgroundColor: '#103d7d',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 18,
    marginTop: 14,
    alignItems: 'center',
  },
  managementButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  userCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  toggleButton: {
    backgroundColor: '#103d7d',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  toggleButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  formContainer: {
    marginTop: 10,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    color: '#556977',
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
  },
  usernameError: {
    marginTop: 6,
    color: '#c92c2c',
    fontWeight: '600',
  },
  usernameOk: {
    marginTop: 6,
    color: '#2f9e44',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: '#7a9dc1',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  linkCard: {
    width: '48%',
    backgroundColor: '#eef2f8',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  managementCard: {
    width: '100%',
    backgroundColor: '#eef2f8',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkLabel: {
    marginTop: 10,
    color: '#103d7d',
    fontWeight: '600',
    textAlign: 'center',
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  userInfo: {
    flex: 1,
    paddingRight: 10,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#103d7d',
  },
  userMeta: {
    color: '#5d7a9c',
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#24364d',
    flex: 1,
  },
  itemType: {
    color: '#5d7a9c',
    fontWeight: '600',
  },
});
