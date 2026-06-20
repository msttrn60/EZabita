import React from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getFontSize } from '../utils/responsive';

export default function TakipScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Takip Edilecek İşler</Text>
          <Text style={styles.subtitle}>Girişi yapılan ve takip süreci devam eden işleri görüntüleyin.</Text>
        </View>

        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="clipboard-check-outline" size={64} color="#94a3b8" />
          <Text style={styles.emptyTitle}>Henüz takip edilen iş bulunmuyor</Text>
          <Text style={styles.emptySubtitle}>Takip listeniz boş olduğunda burada hiçbir şey görünmez.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef2f8' },
  scrollContainer: { padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: getFontSize(24), fontWeight: '700', color: '#103d7d' },
  subtitle: { marginTop: 6, color: '#5d7a9c', fontSize: getFontSize(15) },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: getFontSize(18), fontWeight: '600', color: '#64748b', marginTop: 16, textAlign: 'center' },
  emptySubtitle: { fontSize: getFontSize(14), color: '#94a3b8', marginTop: 8, textAlign: 'center', lineHeight: 20 },
});