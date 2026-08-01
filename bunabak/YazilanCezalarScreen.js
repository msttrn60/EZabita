import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
// Firebase imports kaldırıldı
import { supabase } from '../config/supabase'; // Supabase istemcisi

import { getFontSize } from '../utils/responsive';

const CEZA_TURLERI = [
  'İdari Yaptırım Karar Tutanağı',
  'Tespit Tutanağı',
  'İhtarname',
  'Mühürleme Tutanağı',
  'Mühür Fekki Tutanağı',
  'Mühür Açma Tutanağı',
  'El Tutanağı',
  'Belediye Ücret Tarifesi',
];

export default function YazilanCezalarScreen({ navigation, user }) {
  const [records, setRecords] = useState([]);
  const [selectedType, setSelectedType] = useState('Tümü');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Supabase Sorgusu: Doğrudan veritabanı seviyesinde sıralama
    const fetchRecords = async () => {
      setLoading(true);
      let { data: tutanaklar, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .neq('turu', 'Şikayet')
        .neq('turu', 'Location')
        .order('eklenme_tarihi', { ascending: false });

      if (error) {
        console.error("Supabase Hatası:", error);
        Alert.alert("Hata", "Kayıtlar yüklenirken bir sorun oluştu: " + error.message);
        setRecords([]); // Hata durumunda kayıtları temizle
      } else {
        // Yönetici ise hepsini gör, değilse kendi dahil olduğu tutanakları gör
        const userFullName = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();
        const filtered = user?.admin 
          ? tutanaklar 
          : tutanaklar.filter(r => {
              const u = user?.username;
              const f = userFullName;
              const det = r.detaylar || {};
              return r.yazan_kullanici === u ||
                     det.zabita1Ad === f ||
                     det.zabita2Ad === f ||
                     det.tebligEden1 === f ||
                     det.tebligEden2 === f ||
                     det.atanan_kullanici === f;
            });
        setRecords(filtered);
      }
      setLoading(false);
    };

    fetchRecords();

    // Supabase real-time listener (isteğe bağlı, anlık güncellemeler için)
    const channel = supabase
      .channel(`tutanaklar_changes_${Date.now()}`) // Her oturum için benzersiz kanal adı
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tutanaklar' }, payload => {
        console.log('Real-time değişiklik alındı:', payload);
        fetchRecords(); // Değişiklik olduğunda kayıtları yeniden çek
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel); // Bileşen kaldırıldığında aboneliği iptal et
    };
  }, [user]);

  const filteredRecords = useMemo(
    () => {
      if (selectedType === 'Tümü') return records;
      if (selectedType === 'El Tutanağı') return records.filter(item => item.turu === 'El Tutanağı' || item.turu === 'Excel Veri Girişi');
      return records.filter((item) => item.turu === selectedType);
    },
    [records, selectedType]
  );

  const openPdf = (record) => {
    if (!record.pdf_uri) {
      Alert.alert('Bilgi', 'Bu kayıt için PDF yolu bulunamadı.');
      return;
    }

    navigation.navigate('PDFGoruntuleme', {
      dosyaUri: record.pdf_uri, // Supabase'de snake_case
      baslik: `${record.turu} - Seri No ${record.seri_no || '-'}`, // Supabase'de snake_case
      dosyaAdi: `tutanak_${record.seri_no || record.id}.pdf`, // Supabase'de snake_case
    });
  };

  // Tutanak düzenleme fonksiyonu
  const handleEdit = (record) => {
    let screenName;
    switch (record.turu) {
      case 'İdari Yaptırım Karar Tutanağı':
        screenName = 'IdariYaptirimKararTutanagi';
        break;
      case 'Tespit Tutanağı':
        screenName = 'TespitTutanagi';
        break;
      case 'İhtarname':
        screenName = 'Ihtarname';
        break;
      case 'Mühürleme Tutanağı':
        screenName = 'MuhurlemeTutanagi';
        break;
      case 'Mühür Fekki Tutanağı':
        screenName = 'MuhurFekkiTutanagi';
        break;
      case 'Mühür Açma Tutanağı':
        screenName = 'MuhurAcmaTutanagi';
        break;
      case 'El Tutanağı':
      case 'Excel Veri Girişi':
        screenName = 'ExcelVeriGirisi';
        break;
      case 'Belediye Ücret Tarifesi':
        screenName = 'BelediyeUcretTarifesi';
        break;
      default:
        Alert.alert('Hata', 'Bu tutanak türü için düzenleme ekranı bulunamadı.');
        return;
    }
    navigation.navigate(screenName, { recordToEdit: record, user });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.title}>Yazılan Tutanaklar</Text>
            <Pressable 
              style={styles.actionButton} 
              onPress={() => navigation.navigate('CezaIslemleri')}
            >
              <MaterialCommunityIcons name="plus" size={18} color="#fff" />
              <Text style={styles.actionButtonText}>Yeni Tutanak</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>Veri tabanındaki tutanakları türüne göre görüntüleyin.</Text>
        </View>

        <View style={styles.filterCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Pressable
              style={[styles.filterChip, selectedType === 'Tümü' && styles.filterChipActive]}
              onPress={() => setSelectedType('Tümü')}
            >
              <Text style={[styles.filterChipText, selectedType === 'Tümü' && styles.filterChipTextActive]}>Tümü</Text>
            </Pressable>
            {CEZA_TURLERI.map((tur) => (
              <Pressable
                key={tur}
                style={[styles.filterChip, selectedType === tur && styles.filterChipActive]}
                onPress={() => setSelectedType(tur)}
              >
                <Text style={[styles.filterChipText, selectedType === tur && styles.filterChipTextActive]} numberOfLines={1}>
                  {tur}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <Text style={styles.sectionTitle}>Kayıtlar</Text>
            <Text style={styles.countText}>{loading ? 'Yükleniyor...' : `${filteredRecords.length} kayıt`}</Text>
          </View>

          {filteredRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="file-search-outline" size={56} color="#94a3b8" />
              <Text style={styles.emptyTitle}>Kayıt bulunamadı</Text>
              <Text style={styles.emptySubtitle}>Seçili tür için veri tabanında kayıt yok.</Text>
            </View>
          ) : (
            filteredRecords.map((record) => (
              <View key={record.id} style={styles.recordCard}>
                <View style={styles.recordMainContent}>
                  <View style={styles.recordInfo}>
                    <View style={styles.recordTopRow}>
                      <Text style={styles.recordTitle} numberOfLines={2}>{record.turu === 'Excel Veri Girişi' ? 'El Tutanağı' : record.turu}</Text>
                      {record.seri_no && <View style={styles.badge}>
                        <Text style={styles.badgeText}>Seri {record.seri_no}</Text>
                      </View>
                      }
                    </View>
                    <Text style={styles.recordLine}>Adı Soyadı: {record.adi_soyadi || record.detaylar?.adi_soyadi || '-'}</Text>
                    <Text style={styles.recordLine}>Tarih: {record.tarih || record.eklenme_tarihi || '-'}</Text>
                    <Text style={styles.recordLine} numberOfLines={2}>Açıklama: {record.detaylar?.aciklama || record.aciklama || '-'}</Text>
                  </View>
                  
                  {record.onizleme_resmi ? (
                    <Pressable 
                      onPress={() => navigation.navigate('ResimGoruntuleme', { imageUrl: record.onizleme_resmi, baslik: 'Tutanak Önizleme' })}
                      style={styles.thumbnailContainer}
                    >
                      <Image source={{ uri: record.onizleme_resmi }} style={styles.thumbnail} />
                    </Pressable>
                  ) : (
                    <View style={styles.noThumbnail}>
                      <MaterialCommunityIcons name="file-image-outline" size={24} color="#cbd5e1" />
                    </View>
                  )}
                </View>

                <View style={styles.actionRow}>
                  <Pressable style={styles.actionButton} onPress={() => openPdf(record)}>
                    <MaterialCommunityIcons name="eye" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>PDF Aç</Text>
                  </Pressable>
                </View>
                {/* Düzenle butonu */}
                <Pressable style={[styles.actionButton, { backgroundColor: '#28a745', marginLeft: 10 }]} onPress={() => handleEdit(record)}>
                  <MaterialCommunityIcons name="pencil" size={18} color="#fff" />
                  <Text style={styles.actionButtonText}>Düzenle</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    marginTop: 6,
    color: '#5d7a9c',
    fontSize: 15,
  },
  filterCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  filterRow: {
    gap: 10,
    paddingRight: 8,
  },
  filterChip: {
    backgroundColor: '#f4f7fb',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d8e2ed',
  },
  filterChipActive: {
    backgroundColor: '#103d7d',
    borderColor: '#103d7d',
  },
  filterChipText: {
    color: '#103d7d',
    fontWeight: '600', // Keep original fontWeight
  },
  filterChipTextActive: {
    color: '#fff',
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: getFontSize(18),
    fontWeight: '700',
    color: '#103d7d',
  },
  countText: {
    color: '#64748b',
    fontWeight: '600', // Keep original fontWeight
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: getFontSize(17),
    fontWeight: '700',
    color: '#64748b',
  },
  emptySubtitle: {
    marginTop: 6,
    color: '#94a3b8',
    textAlign: 'center', // Keep original textAlign
  },
  recordCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  recordMainContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  recordInfo: {
    flex: 1,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  recordTitle: {
    flex: 1,
    color: '#12233d',
    fontSize: getFontSize(16),
    fontWeight: '700',
  },
  badge: {
    backgroundColor: '#dbeafe',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    color: '#103d7d',
    fontWeight: '700',
    fontSize: getFontSize(12),
  },
  thumbnailContainer: {
    marginLeft: 12,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  thumbnail: {
    width: 60,
    height: 80,
  },
  noThumbnail: {
    width: 60,
    height: 80,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  recordLine: {
    marginTop: 8,
    color: '#475569',
    lineHeight: getFontSize(20),
  },
  actionRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700', // Keep original fontWeight
    marginLeft: 6,
  },
});