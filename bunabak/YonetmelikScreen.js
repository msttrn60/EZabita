import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';

export default function YonetmelikScreen({ navigation, user }) {
  const [yonetmelikler, setYonetmelikler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    const fetchYonetmelikler = async () => {
      setYukleniyor(true);
      const { data, error } = await supabase
        .from('yonetmelikler')
        .select('*')
        .order('eklenme_tarihi', { ascending: false });
      
      if (!error) setYonetmelikler(data);
      setYukleniyor(false);
    };

    fetchYonetmelikler();
    const channel = supabase.channel('yonetmelik_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'yonetmelikler' }, fetchYonetmelikler)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const yonetmelikSil = async (id) => {
    Alert.alert(
      'Silme Onayı',
      'Bu yönetmeliği silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            console.log('Silme onaylandı - ID:', id);
            try {
              const silinecek = yonetmelikler.find(y => y.id === id);
              
              // 1. Supabase'den sil
              const { error } = await supabase.from('yonetmelikler').delete().eq('id', id);
              if (error) throw error;
              
              // Not: Storage'dan silme işlemi için silinecek.dosyaUri kullanılabilir 
              // ancak gerçek senaryoda bir Cloud Function tetiklemek daha güvenlidir.
              
              Alert.alert('Başarılı', 'Yönetmelik silindi.');
            } catch (error) {
              console.error('Silme hatası:', error);
              Alert.alert('Hata', 'Yönetmelik silinirken bir hata oluştu.');
            }
          }
        }
      ]
    );
  };

  const formatTarih = (tarih) => {
    const date = new Date(tarih);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatBoyut = (boyut) => {
    if (!boyut || isNaN(boyut)) return '0 KB';
    if (boyut < 1024 * 1024) {
      return `${(boyut / 1024).toFixed(2)} KB`;
    }
    return `${(boyut / 1024 / 1024).toFixed(2)} MB`;
  };

  const dosyaAc = (yonetmelik) => {
    console.log('Dosya açılıyor - tur:', yonetmelik.tur);
    console.log('Dosya açılıyor - dosya_uri:', yonetmelik.dosya_uri);
    console.log('Dosya açılıyor - baslik:', yonetmelik.baslik);
    console.log('Dosya açılıyor - dosya_adi:', yonetmelik.dosya_adi);
    
    if (yonetmelik.tur === 'PDF') {
      navigation.navigate('PDFGoruntuleme', { 
        dosyaUri: yonetmelik.dosya_uri,
        baslik: yonetmelik.baslik,
        dosyaAdi: yonetmelik.dosya_adi
      });
    } else if (yonetmelik.tur === 'Metin') {
      // Metin belgelerini ResimGoruntulemeScreen'e yönlendir
      navigation.navigate('ResimGoruntuleme', { 
        imageUrl: yonetmelik.dosya_uri,
        baslik: yonetmelik.baslik,
        dosyaAdi: yonetmelik.dosya_adi,
        isTextDocument: true
      });
    } else {
      navigation.navigate('ResimGoruntuleme', { 
        imageUrl: yonetmelik.dosya_uri,
        baslik: yonetmelik.baslik,
        dosyaAdi: yonetmelik.dosya_adi
      });
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={yukleniyor} onRefresh={() => {}} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Yönetmelik ve Kanunlar</Text>
          {user?.admin && (
            <Pressable
              style={styles.ekleButton}
              onPress={() => navigation.navigate('YonetmelikEkle')}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#fff" />
              <Text style={styles.ekleButtonText}>Yeni Ekle</Text>
            </Pressable>
          )}
        </View>

        {yonetmelikler.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-document-outline" size={64} color="#94a3b8" />
            <Text style={styles.emptyTitle}>Henüz yönetmelik eklenmedi</Text>
            <Text style={styles.emptySubtitle}>
              Yeni yönetmelik eklemek için üstteki "Yeni Ekle" butonuna tıklayın
            </Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {yonetmelikler.map((yonetmelik) => (
              <View key={yonetmelik.id} style={styles.cardContainer}>
                <Pressable style={styles.card} onPress={() => dosyaAc(yonetmelik)}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardTitleContainer}>
                      <MaterialCommunityIcons
                        name={
                          yonetmelik.tur === 'PDF' ? 'file-pdf-box' :
                          yonetmelik.tur === 'Metin' ? 'file-document-outline' : 'file-image'
                        }
                        size={24}
                        color={
                          yonetmelik.tur === 'PDF' ? '#dc2626' :
                          yonetmelik.tur === 'Metin' ? '#3b82f6' : '#059669'
                        }
                      />
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {yonetmelik.baslik}
                      </Text>
                    </View>
                    {user?.admin && (
                      <TouchableOpacity 
                        style={styles.deleteIconButton} 
                        onPress={() => yonetmelikSil(yonetmelik.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialCommunityIcons name="trash-can-outline" size={22} color="#94a3b8" />
                      </TouchableOpacity>
                    )}
                  </View>
                  {yonetmelik.aciklama && (
                    <Text style={styles.aciklama} numberOfLines={3}>
                      {yonetmelik.aciklama}
                    </Text>
                  )}
                  <View style={styles.cardInfo}>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="file-outline" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{yonetmelik.dosya_adi}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="harddisk" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{formatBoyut(yonetmelik.dosya_boyutu)}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="clock" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{formatTarih(yonetmelik.eklenme_tarihi)}</Text>
                    </View>
                  </View>
                  <View style={styles.cardFooter}>
                    <View style={[styles.turBadge, { backgroundColor: yonetmelik.tur === 'PDF' ? '#fee2e2' : '#d1fae5' }]}>
                      <Text style={[styles.turText, { color: yonetmelik.tur === 'PDF' ? '#dc2626' : '#059669' }]}>
                        {yonetmelik.tur}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: getFontSize(24),
    fontWeight: '700',
    color: '#103d7d',
    flex: 1,
  },
  ekleButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  ekleButtonText: {
    color: '#fff',
    fontWeight: '600', // Keep original fontWeight
    marginLeft: 6,
    fontSize: getFontSize(14),
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: getFontSize(18),
    fontWeight: '600',
    color: '#64748b',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: getFontSize(14),
    color: '#94a3b8',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContainer: {
    gap: 12,
  },
  cardContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  sideDeleteButton: {
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIconButton: {
    padding: 4,
    marginLeft: 8,
  },
  cardTouchable: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#12233d',
    marginLeft: 8,
    flex: 1,
  },
  deleteButtonContainer: {
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    alignSelf: 'flex-end',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  aciklama: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 12,
  },
  cardInfo: {
    gap: 6,
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 13,
    color: '#64748b',
    marginLeft: 6,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  turBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  turText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
