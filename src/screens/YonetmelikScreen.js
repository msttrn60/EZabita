import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Alert, RefreshControl, TouchableOpacity, Button } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const YONETMELIK_KEY = '@ezabita_yonetmelikler';

export default function YonetmelikScreen({ navigation, user }) {
  const [yonetmelikler, setYonetmelikler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  const yonetmelikleriYukle = async () => {
    console.log('Yönetmelikler yükleniyor...');
    setYukleniyor(true);
    try {
      const mevcutYonetmelikler = await AsyncStorage.getItem(YONETMELIK_KEY);
      console.log('AsyncStorage\'dan gelen veri:', mevcutYonetmelikler);
      const veriler = mevcutYonetmelikler ? JSON.parse(mevcutYonetmelikler) : [];
      console.log('Parse edilmiş veriler:', veriler);
      const siralanmisVeriler = veriler.sort((a, b) => new Date(b.eklenmeTarihi) - new Date(a.eklenmeTarihi));
      console.log('Sıralanmış veriler:', siralanmisVeriler);
      setYonetmelikler(siralanmisVeriler);
    } catch (error) {
      console.error('Yönetmelikler yüklenirken hata:', error);
      Alert.alert('Hata', 'Yönetmelikler yüklenirken bir hata oluştu.');
    } finally {
      setYukleniyor(false);
    }
  };

  useEffect(() => {
    yonetmelikleriYukle();
    
    // Sayfa her focus olduğunda verileri yenile
    const unsubscribe = navigation.addListener('focus', () => {
      yonetmelikleriYukle();
    });

    return unsubscribe;
  }, [navigation]);

  const yonetmelikSil = async (id) => {
    console.log('Silme fonksiyonu çağrıldı - ID:', id);
    console.log('Mevcut yönetmelikler:', yonetmelikler);
    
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
              const guncelYonetmelikler = yonetmelikler.filter(y => y.id !== id);
              console.log('Filtrelenmiş yönetmelikler:', guncelYonetmelikler);
              console.log('Silinen yönetmelik sayısı:', yonetmelikler.length - guncelYonetmelikler.length);
              
              await AsyncStorage.setItem(YONETMELIK_KEY, JSON.stringify(guncelYonetmelikler));
              console.log('AsyncStorage güncellendi');
              
              setYonetmelikler(guncelYonetmelikler);
              console.log('State güncellendi');
              
              // Listeyi yeniden yükle
              await yonetmelikleriYukle();
              console.log('Liste yeniden yüklendi');
              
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
    if (boyut < 1024 * 1024) {
      return `${(boyut / 1024).toFixed(2)} KB`;
    }
    return `${(boyut / 1024 / 1024).toFixed(2)} MB`;
  };

  const dosyaAc = (yonetmelik) => {
    console.log('Dosya açılıyor - tur:', yonetmelik.tur);
    console.log('Dosya açılıyor - dosyaUri:', yonetmelik.dosyaUri);
    console.log('Dosya açılıyor - baslik:', yonetmelik.baslik);
    console.log('Dosya açılıyor - dosyaAdi:', yonetmelik.dosyaAdi);
    
    if (yonetmelik.tur === 'PDF') {
      navigation.navigate('PDFGoruntuleme', { 
        dosyaUri: yonetmelik.dosyaUri,
        baslik: yonetmelik.baslik,
        dosyaAdi: yonetmelik.dosyaAdi
      });
    } else if (yonetmelik.tur === 'Metin') {
      // Metin belgelerini ResimGoruntulemeScreen'e yönlendir
      navigation.navigate('ResimGoruntuleme', { 
        imageUrl: yonetmelik.dosyaUri,
        baslik: yonetmelik.baslik,
        dosyaAdi: yonetmelik.dosyaAdi,
        isTextDocument: true
      });
    } else {
      navigation.navigate('ResimGoruntuleme', { 
        imageUrl: yonetmelik.dosyaUri,
        baslik: yonetmelik.baslik
      });
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={yukleniyor} onRefresh={yonetmelikleriYukle} />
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
                {user?.admin && (
                  <View style={styles.sideDeleteButton}>
                    <Pressable
                      style={{
                        backgroundColor: '#dc2626',
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                      onPress={async () => {
                        try {
                          console.log('=== DİREKT SİLME BAŞLATILDI ===');
                          console.log('ID:', yonetmelik.id);
                          
                          // AsyncStorage'dan mevcut verileri al
                          const mevcutVeriler = await AsyncStorage.getItem(YONETMELIK_KEY);
                          const veriler = mevcutVeriler ? JSON.parse(mevcutVeriler) : [];
                          console.log('Mevcut veriler sayısı:', veriler.length);
                          
                          // Filtrele
                          const guncelVeriler = veriler.filter(v => v.id !== yonetmelik.id);
                          console.log('Filtrelenmiş veriler sayısı:', guncelVeriler.length);
                          
                          // AsyncStorage'a kaydet
                          await AsyncStorage.setItem(YONETMELIK_KEY, JSON.stringify(guncelVeriler));
                          console.log('AsyncStorage güncellendi');
                          
                          // State güncelle
                          setYonetmelikler(guncelVeriler);
                          console.log('State güncellendi');
                          
                          alert('Başarıyla silindi!');
                        } catch (error) {
                          console.error('Silme hatası:', error);
                          alert('Silme hatası: ' + error.message);
                        }
                      }}
                    >
                      <Text style={{ color: '#fff', fontSize: 12 }}>Sil</Text>
                    </Pressable>
                  </View>
                )}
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
                  </View>
                  {yonetmelik.aciklama && (
                    <Text style={styles.aciklama} numberOfLines={3}>
                      {yonetmelik.aciklama}
                    </Text>
                  )}
                  <View style={styles.cardInfo}>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="file-outline" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{yonetmelik.dosyaAdi}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="harddisk" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{formatBoyut(yonetmelik.dosyaBoyutu)}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="clock" size={16} color="#64748b" />
                      <Text style={styles.infoText}>{formatTarih(yonetmelik.eklenmeTarihi)}</Text>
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
    fontSize: 24,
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
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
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
  sideDeleteButtonInner: {
    backgroundColor: '#dc2626',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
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
