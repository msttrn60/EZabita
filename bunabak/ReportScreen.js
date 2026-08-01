import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Pressable, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

const { width } = Dimensions.get('window');

// Yardımcı Tarih Fonksiyonları
const getStartOfToday = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const getStartOfWeek = () => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + (d.getDay() === 0 ? -6 : 1)); d.setHours(0,0,0,0); return d; };
const getStartOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; };
const getStartOfYear = () => { const d = new Date(); d.setMonth(0, 1); d.setHours(0,0,0,0); return d; };

export default function ReportScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [filterType, setFilterType] = useState('aylik'); // 'gunluk', 'haftalik', 'aylik', 'yillik'

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: tutanaklar, error } = await supabase
        .from('tutanaklar')
        .select('turu, detaylar, eklenme_tarihi');
        
      if (error) throw error;
      setData(tutanaklar || []);
    } catch (error) {
      console.error("Raporlar çekilemedi:", error);
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => {
    let tespit = 0;
    let idariYaptirim = 0;
    let ucretTarifesi = 0;
    let idariToplamTutar = 0;
    
    let muhurlenen = 0;
    let muhurAcilan = 0;
    let muhurFekki = 0;

    data.forEach(item => {
      const turu = item.turu;
      if (turu === 'Tespit Tutanağı') tespit++;
      else if (turu === 'İdari Yaptırım Karar Tutanağı') {
        idariYaptirim++;
        const miktar = parseFloat(item.detaylar?.cezaMiktari || 0);
        if (!isNaN(miktar)) idariToplamTutar += miktar;
      }
      else if (turu === 'Belediye Ücret Tarifesi') ucretTarifesi++;
      else if (turu === 'Mühürleme Tutanağı' || turu === 'Mühürleme Tebligatı') muhurlenen++;
      else if (turu === 'Mühür Açma Tutanağı') muhurAcilan++;
      else if (turu === 'Mühür Fekki Tutanağı') muhurFekki++;
    });

    return {
      tespit, idariYaptirim, ucretTarifesi, idariToplamTutar,
      muhurlenen, muhurAcilan, muhurFekki
    };
  }, [data]);

  const sikayetAnalizi = useMemo(() => {
    let startDate = new Date(0); // Varsayılan hepsi
    if (filterType === 'gunluk') startDate = getStartOfToday();
    else if (filterType === 'haftalik') startDate = getStartOfWeek();
    else if (filterType === 'aylik') startDate = getStartOfMonth();
    else if (filterType === 'yillik') startDate = getStartOfYear();

    const sikayetler = data.filter(item => {
      if (item.turu !== 'Şikayet') return false;
      const itemDate = new Date(item.eklenme_tarihi || new Date());
      return itemDate >= startDate;
    });

    const konuSayilari = {};
    sikayetler.forEach(s => {
      let konu = (s.detaylar?.konu || s.detaylar?.sikayet_konusu || 'Belirtilmemiş').trim().toUpperCase();
      if (!konu) konu = 'BELİRTİLMEMİŞ';
      konuSayilari[konu] = (konuSayilari[konu] || 0) + 1;
    });

    const sortedKonular = Object.entries(konuSayilari)
      .map(([konu, sayi]) => ({ konu, sayi }))
      .sort((a, b) => b.sayi - a.sayi)
      .slice(0, 5); // İlk 5

    return {
      toplamSikayet: sikayetler.length,
      topKonular: sortedKonular
    };
  }, [data, filterType]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(value);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0ea5e9" />
        <Text style={styles.loadingText}>Raporlar Hazırlanıyor...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>İstatistikler ve Raporlar</Text>

      {/* Ceza Sayıları */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ceza İşlemleri (Tüm Zamanlar)</Text>
        <View style={styles.cardsRow}>
          <View style={[styles.statCard, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
            <MaterialCommunityIcons name="file-document-outline" size={24} color="#3b82f6" />
            <Text style={styles.statValue}>{stats.tespit}</Text>
            <Text style={styles.statLabel}>Tespit Tutanağı</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
            <MaterialCommunityIcons name="gavel" size={24} color="#ef4444" />
            <Text style={styles.statValue}>{stats.idariYaptirim}</Text>
            <Text style={styles.statLabel}>İdari Yaptırım</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
            <MaterialCommunityIcons name="cash-register" size={24} color="#22c55e" />
            <Text style={styles.statValue}>{stats.ucretTarifesi}</Text>
            <Text style={styles.statLabel}>Ücret Tarifesi</Text>
          </View>
        </View>
      </View>

      {/* Ceza Tutar */}
      <View style={styles.section}>
        <View style={styles.amountCard}>
          <View style={styles.amountIconWrapper}>
            <MaterialCommunityIcons name="cash-multiple" size={32} color="#fff" />
          </View>
          <View style={styles.amountInfo}>
            <Text style={styles.amountLabel}>İdari Yaptırım Toplam Ceza Tutarı</Text>
            <Text style={styles.amountValue}>{formatCurrency(stats.idariToplamTutar)}</Text>
          </View>
        </View>
      </View>

      {/* Mühürleme */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mühürleme İşlemleri (Tüm Zamanlar)</Text>
        <View style={styles.cardsRow}>
          <View style={[styles.statCard, { backgroundColor: '#fffbeb', borderColor: '#fde68a' }]}>
            <MaterialCommunityIcons name="lock-outline" size={24} color="#d97706" />
            <Text style={styles.statValue}>{stats.muhurlenen}</Text>
            <Text style={styles.statLabel}>Mühürlenen</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }]}>
            <MaterialCommunityIcons name="lock-open-outline" size={24} color="#64748b" />
            <Text style={styles.statValue}>{stats.muhurAcilan}</Text>
            <Text style={styles.statLabel}>Mühür Açılan</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8' }]}>
            <MaterialCommunityIcons name="lock-alert-outline" size={24} color="#db2777" />
            <Text style={styles.statValue}>{stats.muhurFekki}</Text>
            <Text style={styles.statLabel}>Mühür Fekki</Text>
          </View>
        </View>
      </View>

      {/* Şikayetler */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Şikayet Analizi</Text>
        <View style={styles.filterTabs}>
          {['gunluk', 'haftalik', 'aylik', 'yillik'].map(type => (
            <Pressable 
              key={type} 
              style={[styles.filterTab, filterType === type && styles.filterTabActive]}
              onPress={() => setFilterType(type)}
            >
              <Text style={[styles.filterTabText, filterType === type && styles.filterTabTextActive]}>
                {type.charAt(0).toUpperCase() + type.slice(1).replace('i', 'ı')}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sikayetBox}>
          <View style={styles.sikayetHeaderRow}>
            <Text style={styles.sikayetHeaderTitle}>Toplam Şikayet</Text>
            <Text style={styles.sikayetHeaderValue}>{sikayetAnalizi.toplamSikayet}</Text>
          </View>
          
          <Text style={styles.sikayetSubTitle}>En Çok Gelen Konular (İlk 5)</Text>
          {sikayetAnalizi.topKonular.length === 0 ? (
            <Text style={styles.emptyText}>Bu dönemde şikayet bulunmamaktadır.</Text>
          ) : (
            sikayetAnalizi.topKonular.map((k, index) => {
              const yuzde = sikayetAnalizi.toplamSikayet > 0 ? (k.sayi / sikayetAnalizi.toplamSikayet) * 100 : 0;
              return (
                <View key={index} style={styles.barItem}>
                  <View style={styles.barLabelRow}>
                    <Text style={styles.barLabel} numberOfLines={1}>{k.konu}</Text>
                    <Text style={styles.barCount}>{k.sayi}</Text>
                  </View>
                  <View style={styles.barBackground}>
                    <View style={[styles.barFill, { width: `${yuzde}%` }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#64748b', fontWeight: '500' },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 20 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155', marginBottom: 12, marginLeft: 4 },
  cardsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  statCard: { 
    flex: 1, 
    borderWidth: 1, 
    borderRadius: 12, 
    padding: 12, 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#0f172a', marginVertical: 6 },
  statLabel: { fontSize: 11, color: '#475569', textAlign: 'center', fontWeight: '600' },
  amountCard: {
    backgroundColor: '#0ea5e9',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  amountIconWrapper: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 12,
    borderRadius: 12,
    marginRight: 16,
  },
  amountInfo: { flex: 1 },
  amountLabel: { color: '#e0f2fe', fontSize: 13, fontWeight: '500', marginBottom: 4 },
  amountValue: { color: '#ffffff', fontSize: 28, fontWeight: 'bold' },
  filterTabs: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 8, padding: 4, marginBottom: 16 },
  filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  filterTabActive: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 1, elevation: 1 },
  filterTabText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  filterTabTextActive: { color: '#0f172a' },
  sikayetBox: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  sikayetHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', marginBottom: 16 },
  sikayetHeaderTitle: { fontSize: 15, fontWeight: '600', color: '#334155' },
  sikayetHeaderValue: { fontSize: 20, fontWeight: 'bold', color: '#0ea5e9' },
  sikayetSubTitle: { fontSize: 13, fontWeight: '600', color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase' },
  barItem: { marginBottom: 12 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { fontSize: 14, color: '#334155', fontWeight: '500', flex: 1, paddingRight: 10 },
  barCount: { fontSize: 14, color: '#64748b', fontWeight: 'bold' },
  barBackground: { height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#0ea5e9', borderRadius: 4 },
  emptyText: { color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', marginTop: 10 }
});
