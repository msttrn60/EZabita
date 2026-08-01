import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Pressable, Dimensions, TextInput, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

const { width } = Dimensions.get('window');

const parseEvrakTarihi = (tarihStr, eklenmeTarihiStr) => {
  if (tarihStr && tarihStr.includes('.')) {
    const parts = tarihStr.split('.');
    if (parts.length === 3) return new Date(parts[2], parts[1] - 1, parts[0]);
  }
  if (eklenmeTarihiStr) return new Date(eklenmeTarihiStr);
  return new Date();
};

export default function ReportScreen({ navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [filterType, setFilterType] = useState('1_yillik'); // '1_aylik', '3_aylik', '1_yillik', 'ozel'
  const [ozelBaslangic, setOzelBaslangic] = useState('');
  const [ozelBitis, setOzelBitis] = useState('');
  const [selectedMuhurType, setSelectedMuhurType] = useState(null); // 'muhurlenen', 'muhurAcilan', 'muhurFekki'

  const viewRef = useRef(null);

  const handleShare = async () => {
    try {
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert('Hata', 'Paylaşım bu cihazda desteklenmiyor.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Görüntü oluşturulamadı.');
    }
  };

  const handlePrint = async () => {
    try {
      const html = `
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: sans-serif; padding: 20px; color: #333; }
              h1 { text-align: center; color: #0f172a; margin-bottom: 30px; }
              .section { margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 15px; }
              .section h2 { color: #1e293b; font-size: 18px; margin-bottom: 10px; }
              .stat-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
              .stat-label { font-weight: bold; }
            </style>
          </head>
          <body>
            <h1>İstatistikler ve Raporlar</h1>
            
            <div class="section">
              <h2>Ceza İşlemleri</h2>
              <div class="stat-row"><span class="stat-label">Tespit Tutanağı:</span> <span>${stats.tespit} (${stats.iptalTespit} İptal)</span></div>
              <div class="stat-row"><span class="stat-label">İdari Yaptırım:</span> <span>${stats.idariYaptirim} (${stats.iptalIdariYaptirim} İptal)</span></div>
              <div class="stat-row"><span class="stat-label">Ücret Tarifesi:</span> <span>${stats.ucretTarifesi} (${stats.iptalUcretTarifesi} İptal)</span></div>
              <div class="stat-row"><span class="stat-label">İdari Yaptırım Net Tutar:</span> <span>${formatCurrency(stats.idariToplamTutar - stats.iptalIdariToplamTutar)}</span></div>
            </div>

            <div class="section">
              <h2>Mühürleme İşlemleri</h2>
              <div class="stat-row"><span class="stat-label">Mühürlenen:</span> <span>${stats.muhurlenen}</span></div>
              <div class="stat-row"><span class="stat-label">Mühür Açılan:</span> <span>${stats.muhurAcilan}</span></div>
              <div class="stat-row"><span class="stat-label">Mühür Fekki:</span> <span>${stats.muhurFekki}</span></div>
              <div class="stat-row"><span class="stat-label">Aktif Mühürlü:</span> <span>${stats.aktifMuhurluList.length}</span></div>
            </div>

            <div class="section">
              <h2>Şikayet Analizi</h2>
              <div class="stat-row"><span class="stat-label">Toplam Şikayet:</span> <span>${sikayetAnalizi.toplamSikayet}</span></div>
              ${sikayetAnalizi.topKonular.map(k => `
                <div class="stat-row"><span class="stat-label">${k.konu}:</span> <span>${k.sayi}</span></div>
              `).join('')}
            </div>
          </body>
        </html>
      `;
      await Print.printAsync({ html });
    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Yazdırma işlemi başlatılamadı.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: tutanaklar, error } = await supabase
        .from('tutanaklar')
        .select('turu, tarih, adi_soyadi, detaylar, eklenme_tarihi, iptal_edildi');
        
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
    let iptalTespit = 0;
    let idariYaptirim = 0;
    let iptalIdariYaptirim = 0;
    let ucretTarifesi = 0;
    let iptalUcretTarifesi = 0;
    let idariToplamTutar = 0;
    let iptalIdariToplamTutar = 0;
    
    let muhurlenen = 0;
    let muhurAcilan = 0;
    let muhurFekki = 0;
    
    let muhurlenenList = [];
    let muhurAcilanList = [];
    let muhurFekkiList = [];

    data.forEach(item => {
      const turu = item.turu;
      if (turu === 'Tespit Tutanağı') {
        tespit++;
        if (item.iptal_edildi) iptalTespit++;
      }
      else if (turu === 'İdari Yaptırım Karar Tutanağı') {
        idariYaptirim++;
        if (item.iptal_edildi) iptalIdariYaptirim++;
        
        let miktarStr = (item.detaylar?.cezaMiktari || '').toString();
        let miktarNum = 0;
        
        const match = miktarStr.match(/#(\d+(?:\.\d+)?)TL/);
        if (match) {
          miktarNum = parseFloat(match[1]);
        } else {
          miktarStr = miktarStr.replace(/\./g, '').replace(',', '.');
          miktarStr = miktarStr.replace(/[^\d.]/g, '');
          miktarNum = parseFloat(miktarStr);
        }
        
        if (!isNaN(miktarNum)) {
          idariToplamTutar += miktarNum;
          if (item.iptal_edildi) iptalIdariToplamTutar += miktarNum;
        }
      }
      else if (turu === 'Belediye Ücret Tarifesi') {
        ucretTarifesi++;
        if (item.iptal_edildi) iptalUcretTarifesi++;
      }
      else if (turu === 'Mühürleme Tutanağı' || turu === 'Mühürleme Tebligatı') {
        muhurlenen++;
        muhurlenenList.push(item);
      }
      else if (turu === 'Mühür Açma Tutanağı') {
        muhurAcilan++;
        muhurAcilanList.push(item);
      }
      else if (turu === 'Mühür Fekki Tutanağı') {
        muhurFekki++;
        muhurFekkiList.push(item);
      }
    });

    const aktifMuhurluList = muhurlenenList.filter(muhurlenen => {
      const name = (muhurlenen.detaylar?.unvan || muhurlenen.detaylar?.isyeriUnvani || muhurlenen.detaylar?.isyeriAdi || muhurlenen.adi_soyadi || '').trim().toLowerCase();
      const acilmisMi = muhurAcilanList.some(acilan => {
        const acilanName = (acilan.detaylar?.unvan || acilan.detaylar?.isyeriUnvani || acilan.detaylar?.isyeriAdi || acilan.adi_soyadi || '').trim().toLowerCase();
        return name && acilanName && name === acilanName;
      });
      return !acilmisMi;
    });

    return {
      tespit, iptalTespit, idariYaptirim, iptalIdariYaptirim, ucretTarifesi, iptalUcretTarifesi, idariToplamTutar, iptalIdariToplamTutar,
      muhurlenen, muhurAcilan, muhurFekki,
      aktifMuhurlu: Math.max(0, muhurlenen - muhurAcilan),
      muhurlenenList, muhurAcilanList, muhurFekkiList, aktifMuhurluList
    };
  }, [data]);

  const sikayetAnalizi = useMemo(() => {
    let startDate = null;
    let endDate = null;
    const bugun = new Date();
    bugun.setHours(23, 59, 59, 999);

    if (filterType === '1_aylik') {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      startDate.setHours(0,0,0,0);
    } else if (filterType === '3_aylik') {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 3);
      startDate.setHours(0,0,0,0);
    } else if (filterType === '1_yillik') {
      startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
      startDate.setHours(0,0,0,0);
    } else if (filterType === 'ozel') {
      startDate = parseEvrakTarihi(ozelBaslangic, null);
      endDate = parseEvrakTarihi(ozelBitis, null);
      if (!ozelBaslangic) startDate = new Date(0); // If empty, allow all
      if (!ozelBitis) endDate = new Date(2100, 1, 1);
      
      startDate.setHours(0,0,0,0);
      endDate.setHours(23,59,59,999);
    }

    const sikayetler = data.filter(item => {
      if (item.turu !== 'Şikayet') return false;
      
      const itemDate = parseEvrakTarihi(item.tarih || item.detaylar?.tarih, item.eklenme_tarihi);
      
      if (startDate && itemDate < startDate) return false;
      if (filterType === 'ozel' && endDate && itemDate > endDate) return false;
      if (filterType !== 'ozel' && itemDate > bugun) return false;
      
      return true;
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
  }, [data, filterType, ozelBaslangic, ozelBitis]);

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
      <View ref={viewRef} collapsable={false} style={{ backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc', paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
        <Text style={[styles.pageTitle, { marginBottom: 0 }]}>İstatistikler ve Raporlar</Text>
        <Pressable 
          style={({ pressed }) => [
            { backgroundColor: '#0ea5e9', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
            pressed && { opacity: 0.8 }
          ]}
          onPress={() => navigation.navigate('BackupScreen')}
        >
          <MaterialCommunityIcons name="cloud-download-outline" size={20} color="#fff" style={{ marginRight: 6 }} />
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Yedek Al</Text>
        </Pressable>
      </View>

      {/* Ceza Sayıları */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ceza İşlemleri (Tüm Zamanlar)</Text>
        <View style={styles.cardsRow}>
          <View style={[styles.statCard, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
            <MaterialCommunityIcons name="file-document-outline" size={24} color="#3b82f6" />
            <Text style={styles.statValue}>{stats.tespit}</Text>
            <Text style={styles.statLabel}>Tespit Tutanağı</Text>
            {stats.iptalTespit > 0 && <Text style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:'700'}}>{stats.iptalTespit} İptal</Text>}
          </View>
          <View style={[styles.statCard, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
            <MaterialCommunityIcons name="gavel" size={24} color="#ef4444" />
            <Text style={styles.statValue}>{stats.idariYaptirim}</Text>
            <Text style={styles.statLabel}>İdari Yaptırım</Text>
            {stats.iptalIdariYaptirim > 0 && <Text style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:'700'}}>{stats.iptalIdariYaptirim} İptal</Text>}
          </View>
          <View style={[styles.statCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
            <MaterialCommunityIcons name="cash-register" size={24} color="#22c55e" />
            <Text style={styles.statValue}>{stats.ucretTarifesi}</Text>
            <Text style={styles.statLabel}>Ücret Tarifesi</Text>
            {stats.iptalUcretTarifesi > 0 && <Text style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:'700'}}>{stats.iptalUcretTarifesi} İptal</Text>}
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
            <Text style={styles.amountLabel}>İdari Yaptırım Net Ceza Tutarı</Text>
            <Text style={styles.amountValue}>{formatCurrency(stats.idariToplamTutar - stats.iptalIdariToplamTutar)}</Text>
            {stats.iptalIdariToplamTutar > 0 && (
               <Text style={{color:'#fca5a5', fontSize:12, marginTop:4}}>
                 İptal edilen {formatCurrency(stats.iptalIdariToplamTutar)} düşülmüştür.
               </Text>
            )}
          </View>
        </View>
      </View>

      {/* Mühürleme */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mühürleme İşlemleri (Tüm Zamanlar)</Text>
        <View style={styles.cardsRow}>
          <Pressable 
            style={[styles.statCard, { backgroundColor: '#fffbeb', borderColor: '#fde68a', width: '48%', marginBottom: 8 }, selectedMuhurType === 'muhurlenen' && { borderWidth: 2, borderColor: '#d97706' }]}
            onPress={() => setSelectedMuhurType(selectedMuhurType === 'muhurlenen' ? null : 'muhurlenen')}
          >
            <MaterialCommunityIcons name="lock-outline" size={24} color="#d97706" />
            <Text style={styles.statValue}>{stats.muhurlenen}</Text>
            <Text style={styles.statLabel}>Mühürlenen</Text>
          </Pressable>
          <Pressable 
            style={[styles.statCard, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1', width: '48%', marginBottom: 8 }, selectedMuhurType === 'muhurAcilan' && { borderWidth: 2, borderColor: '#64748b' }]}
            onPress={() => setSelectedMuhurType(selectedMuhurType === 'muhurAcilan' ? null : 'muhurAcilan')}
          >
            <MaterialCommunityIcons name="lock-open-outline" size={24} color="#64748b" />
            <Text style={styles.statValue}>{stats.muhurAcilan}</Text>
            <Text style={styles.statLabel}>Mühür Açılan</Text>
          </Pressable>
          <Pressable 
            style={[styles.statCard, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8', width: '48%' }, selectedMuhurType === 'muhurFekki' && { borderWidth: 2, borderColor: '#db2777' }]}
            onPress={() => setSelectedMuhurType(selectedMuhurType === 'muhurFekki' ? null : 'muhurFekki')}
          >
            <MaterialCommunityIcons name="lock-alert-outline" size={24} color="#db2777" />
            <Text style={styles.statValue}>{stats.muhurFekki}</Text>
            <Text style={styles.statLabel}>Mühür Fekki</Text>
          </Pressable>
          <Pressable 
            style={[styles.statCard, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', width: '48%' }, selectedMuhurType === 'aktifMuhurlu' && { borderWidth: 2, borderColor: '#059669' }]}
            onPress={() => setSelectedMuhurType(selectedMuhurType === 'aktifMuhurlu' ? null : 'aktifMuhurlu')}
          >
            <MaterialCommunityIcons name="shield-check-outline" size={24} color="#059669" />
            <Text style={styles.statValue}>{stats.aktifMuhurluList.length}</Text>
            <Text style={styles.statLabel}>Aktif Mühürlü</Text>
          </Pressable>
        </View>

        {selectedMuhurType && (
          <View style={styles.muhurListContainer}>
            <Text style={styles.muhurListTitle}>
              {selectedMuhurType === 'muhurlenen' ? 'Mühürlenen İşletmeler' : 
               selectedMuhurType === 'muhurAcilan' ? 'Mührü Açılan İşletmeler' : 
               selectedMuhurType === 'aktifMuhurlu' ? 'Aktif Mühürlü İşletmeler' : 'Mühür Fekki Yapılan İşletmeler'}
            </Text>
            {stats[`${selectedMuhurType}List`].length === 0 ? (
              <Text style={styles.emptyText}>Kayıt bulunamadı.</Text>
            ) : (
              stats[`${selectedMuhurType}List`].map((item, index) => {
                const name = item.detaylar?.unvan || item.detaylar?.isyeriUnvani || item.detaylar?.isyeriAdi || item.adi_soyadi || 'Bilinmeyen İşletme';
                const date = item.tarih || item.detaylar?.tarih || '';
                return (
                  <View key={index} style={styles.muhurListItem}>
                    <Text style={styles.muhurListItemName}>{name}</Text>
                    <Text style={styles.muhurListItemDate}>{date}</Text>
                  </View>
                );
              })
            )}
          </View>
        )}
      </View>

      {/* Şikayetler */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Şikayet Analizi</Text>
        <View style={styles.filterTabs}>
          {[
            { id: '1_aylik', label: '1 Aylık' },
            { id: '3_aylik', label: '3 Aylık' },
            { id: '1_yillik', label: '1 Yıllık' },
            { id: 'ozel', label: 'Tarih Aralığı' }
          ].map(tab => (
            <Pressable 
              key={tab.id} 
              style={[styles.filterTab, filterType === tab.id && styles.filterTabActive]}
              onPress={() => setFilterType(tab.id)}
            >
              <Text style={[styles.filterTabText, filterType === tab.id && styles.filterTabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {filterType === 'ozel' && (
          <View style={styles.customDateContainer}>
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>Başlangıç</Text>
              <TextInput 
                style={styles.dateInput} 
                placeholder="GG.AA.YYYY" 
                value={ozelBaslangic}
                onChangeText={setOzelBaslangic}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={{width: 10}} />
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>Bitiş</Text>
              <TextInput 
                style={styles.dateInput} 
                placeholder="GG.AA.YYYY" 
                value={ozelBitis}
                onChangeText={setOzelBitis}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        )}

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

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 20 }}>
        <Pressable 
          style={({ pressed }) => [
            { flex: 1, backgroundColor: '#0ea5e9', paddingVertical: 14, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
            pressed && { opacity: 0.8 }
          ]}
          onPress={handleShare}
        >
          <MaterialCommunityIcons name="share-variant" size={22} color="#fff" style={{ marginRight: 8 }} />
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Paylaş</Text>
        </Pressable>
        
        <Pressable 
          style={({ pressed }) => [
            { flex: 1, backgroundColor: '#334155', paddingVertical: 14, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
            pressed && { opacity: 0.8 }
          ]}
          onPress={handlePrint}
        >
          <MaterialCommunityIcons name="printer" size={22} color="#fff" style={{ marginRight: 8 }} />
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Yazdır</Text>
        </Pressable>
      </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#64748b', fontWeight: '500' },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 20 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155', marginBottom: 12, marginLeft: 4 },
  cardsRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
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
  filterTabs: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 8, padding: 4, marginBottom: 12 },
  filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  filterTabActive: { backgroundColor: theme.surface, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 1, elevation: 1 },
  filterTabText: { fontSize: 11, fontWeight: '600', color: '#64748b', textAlign: 'center' },
  filterTabTextActive: { color: '#0f172a' },
  customDateContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  dateInputWrapper: { flex: 1 },
  dateLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4, marginLeft: 2 },
  dateInput: { backgroundColor: theme.surface, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, color: '#0f172a' },
  sikayetBox: { backgroundColor: theme.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f1f5f9' },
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
  emptyText: { color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', marginTop: 10 },
  muhurListContainer: { marginTop: 16, backgroundColor: theme.surface, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  muhurListTitle: { fontSize: 14, fontWeight: 'bold', color: '#334155', marginBottom: 12 },
  muhurListItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  muhurListItemName: { fontSize: 13, color: '#0f172a', fontWeight: '500', flex: 1, paddingRight: 8 },
  muhurListItemDate: { fontSize: 12, color: '#64748b' },
});
