import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getFontSize } from '../utils/responsive';

const TUTANAK_TIPLERI = [
  { title: 'İdari Yaptırım Kararı', icon: 'file-document-edit-outline', screen: 'IdariYaptirimKararTutanagi', color: '#103d7d' },
  { title: 'Tespit Tutanağı', icon: 'magnify', screen: 'TespitTutanagi', color: '#28a745' },
  { title: 'İhtarname', icon: 'alert-circle-outline', screen: 'Ihtarname', color: '#ffc107' },
  { title: 'Ücret Tarifesi', icon: 'currency-try', screen: 'BelediyeUcretTarifesi', color: '#6f42c1' },
  { title: 'Mühürleme Tutanağı', icon: 'package-up', screen: 'MuhurlemeTutanagi', color: '#17a2b8' },
  { title: 'Mühürleme Tebligatı', icon: 'file-sign', screen: 'MuhurlemeTebligati', color: '#dc2626' },
  { title: 'Mühür Fekki Tutanağı', icon: 'package-variant-closed', screen: 'MuhurFekkiTutanagi', color: '#6f42c1' },
  { title: 'Mühür Açma Tutanağı', icon: 'package-variant', screen: 'MuhurAcmaTutanagi', color: '#e83e8c' },
  { title: 'El Tutanağı', icon: 'file-excel-outline', screen: 'ExcelVeriGirisi', color: '#103d7d' },
];

export default function CezaIslemleriScreen({ navigation, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Tutanak İşlemleri</Text>
          <Text style={styles.subtitle}>Düzenlemek istediğiniz tutanak türünü seçin veya kayıtları inceleyin.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Yeni Tutanak Oluştur</Text>
          <View style={styles.grid}>
            {TUTANAK_TIPLERI.map((item, index) => (
              <Pressable
                key={index}
                style={({ pressed }) => [
                  styles.typeCard, 
                  pressed && styles.cardPressed,
                  (!user?.admin && user?.permissions && user.permissions.canCreateTutanak === false) && { opacity: 0.5 }
                ]}
                onPress={() => {
                  if (!user?.admin && user?.permissions && user.permissions.canCreateTutanak === false) {
                    alert("Tutanak oluşturma yetkiniz bulunmuyor.");
                    return;
                  }
                  if (item.screen) {
                    navigation.navigate(item.screen, { user });
                  } else {
                    alert(`${item.title} formu henüz sisteme eklenmedi.`);
                  }
                }}
              >
                <View style={styles.iconCircle}>
                  <MaterialCommunityIcons name={item.icon} size={32} color={item.color || "#103d7d"} />
                </View>
                <Text style={styles.typeTitle}>{item.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
           <Text style={styles.sectionTitle}>Kayıt Yönetimi</Text>
           <Pressable
            style={({ pressed }) => [
              styles.listButton, 
              pressed && styles.cardPressed,
              (!user?.admin && user?.permissions && user.permissions.viewAllTutanak === false) && { backgroundColor: '#94a3b8' }
            ]}
            onPress={() => {
              if (!user?.admin && user?.permissions && user.permissions.viewAllTutanak === false) {
                alert("Kayıtları görme yetkiniz bulunmuyor.");
                return;
              }
              navigation.navigate('YazilanCezalar');
            }}
          >
            <MaterialCommunityIcons name="format-list-bulleted" size={26} color="#fff" />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.listButtonText}>
                {user?.admin ? 'Tüm Yazılan Tutanakları Gör' : 'Yazdığım Tutanakları Gör'}
              </Text>
              <Text style={styles.listButtonSub}>{user?.admin ? 'Tüm personelin kayıtları' : 'Oluşturduğunuz kayıtlar'}</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef2f8' },
  scrollContainer: { padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: getFontSize(24), fontWeight: '700', color: theme.primary },
  subtitle: { marginTop: 6, color: '#5d7a9c', fontSize: getFontSize(14) },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.primary, marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  typeCard: {
    width: '48%',
    backgroundColor: theme.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    minHeight: 140,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  iconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#f0f4f8', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  typeTitle: { fontSize: 13, fontWeight: '600', color: '#24364d', textAlign: 'center', lineHeight: 18 },
  cardPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  divider: { height: 1, backgroundColor: '#d8e2ed', marginVertical: 10 },
  listButton: {
    flexDirection: 'row',
    backgroundColor: theme.primary,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    elevation: 4,
  },
  listButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  listButtonSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },
});