import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';
import { useIsFocused } from '@react-navigation/native';

export default function PersonelMenuScreen({ navigation, route, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const currentUser = user || route.params?.user;
  const isFocused = useIsFocused();
  
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (isFocused && (currentUser?.admin || currentUser?.permissions?.canManageIzin)) {
      fetchPendingCount();
    }
  }, [isFocused]);

  const fetchPendingCount = async () => {
    try {
      const { count } = await supabase
        .from('personel_izinleri')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Onay Bekliyor');
      setPendingCount(count || 0);
    } catch (e) {}
  };

  const modules = [
    { 
      key: 'izin', 
      title: 'Personel İzin İşlemleri', 
      desc: 'İzin talebi oluşturun, bekleyen izinleri onaylayın veya reddedin.',
      icon: 'calendar-account', 
      screen: 'PersonelIzin',
      color: '#3b82f6',
      badge: pendingCount > 0 ? pendingCount : 0
    },
    { 
      key: 'sema', 
      title: 'Personel Şeması', 
      desc: 'Zabıta Müdürlüğü organizasyon yapısını ve bağlı personelleri görüntüleyin.',
      icon: 'sitemap', 
      screen: 'PersonelSemasi',
      color: '#10b981'
    },
    { 
      key: 'yoklama', 
      title: 'Günlük Çalışma', 
      desc: 'Günlük çalışma ekiplerini ve personelleri belirleyin.',
      icon: 'clipboard-list-outline', 
      screen: 'GunlukYoklama',
      color: '#f59e0b'
    },
    {
      key: 'rapor',
      title: 'Rapor İşlemleri',
      desc: 'Personel sağlık veya mazeret raporlarını sisteme girin ve belgeleri yükleyin.',
      icon: 'file-document-multiple',
      screen: 'PersonelRapor',
      color: '#ec4899'
    }
  ];

  if (currentUser?.admin || currentUser?.permissions?.canManageBolgeTelsiz) {
    modules.push({
      key: 'bolgetelsiz',
      title: 'Bölge ve Telsiz Yönetimi',
      desc: 'Çalışma bölgelerini ve telsiz kodlarını yönetin.',
      icon: 'map-marker-plus',
      screen: 'BolgeTelsizYonetimi',
      color: '#8b5cf6'
    });
  }

  // Dilekçe Butonu
  modules.push({
    key: 'dilekce',
    title: 'Dilekçe İşlemleri',
    desc: 'İzin, talep veya şikayet dilekçelerinizi oluşturun ve takip edin.',
    icon: 'text-box-edit-outline',
    screen: 'Dilekce',
    color: '#14b8a6'
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Personel Bilgi</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>Personel yönetimi ile ilgili işlemleri aşağıdan seçebilirsiniz.</Text>
        
        <View style={styles.grid}>
          {modules.map((mod) => (
            <Pressable
              key={mod.key}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed
              ]}
              onPress={() => navigation.navigate(mod.screen, { user: currentUser })}
            >
              <View style={[styles.iconContainer, { backgroundColor: mod.color + '20' }]}>
                <MaterialCommunityIcons name={mod.icon} size={36} color={mod.color} />
                {mod.badge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{mod.badge}</Text>
                  </View>
                )}
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{mod.title}</Text>
                <Text style={styles.cardDesc}>{mod.desc}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.headerBackground,
    paddingVertical: 16,
    paddingHorizontal: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    paddingTop: 40,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.headerText,
  },
  content: {
    padding: 20,
  },
  subtitle: {
    fontSize: 15,
    color: theme.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  grid: {
    gap: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative'
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: theme.surface,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.text,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: theme.textSecondary,
    lineHeight: 18,
  }
});
