import React from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const menuItems = [
  { key: 'ceza', title: 'Ceza Tutanakları', icon: 'file-document-edit-outline', screen: 'CezaTutanaklari' },
  { key: 'yonetmelik', title: 'Yönetmelik ve Kanunlar', icon: 'gavel', screen: 'Yonetmelik' },
  { key: 'mesaj', title: 'Mesaj', icon: 'message-text', screen: 'Mesaj' },
  { key: 'takip', title: 'Takip Edilecek İşler', icon: 'clipboard-list', screen: 'Takip' },
  { key: 'sikayet', title: 'Şikayetler', icon: 'hand-heart', screen: 'Sikayet' },
  { key: 'teblig', title: 'Tebliğ Evrakları', icon: 'file-document-box', screen: 'Teblig' },
];

export default function HomeScreen({ navigation }) {
  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.brand}>Mudanya Belediyesi</Text>
          <Text style={styles.subtitle}>E-Zabıta Uygulaması</Text>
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
              <Text style={styles.cardTitle}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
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
    alignItems: 'center',
    marginBottom: 24,
    padding: 20,
  },
  brand: {
    fontSize: 22,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    fontSize: 16,
    color: '#3d576f',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    minHeight: 150,
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  cardPressed: {
    opacity: 0.85,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: '#dbe8f8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#24364d',
    textAlign: 'center',
  },
});
