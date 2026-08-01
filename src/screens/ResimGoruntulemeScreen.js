import { useTheme } from '../context/ThemeContext';
import { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, Image, Alert, ScrollView, ActivityIndicator, TextInput, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

export default function ResimGoruntulemeScreen({ route, navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  // dosyaUri parametresini de imageUrl olarak kabul et (robustness)
  const { imageUrl, dosyaUri, baslik, dosyaAdi, isTextDocument, images, initialIndex } = route.params || {};
  const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);
  
  const imageList = images && images.length > 0 ? images : (imageUrl || dosyaUri ? [imageUrl || dosyaUri] : []);
  const finalImageUrl = imageList.length > 0 ? imageList[currentIndex] : null;
  
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [textContent, setTextContent] = useState('');
  const [searchText, setSearchText] = useState('');

  // Reset zoom when image changes
  useEffect(() => {
    setZoom(1);
    setLoading(true);
    setError(null);
  }, [currentIndex]);

  useEffect(() => {
    console.log('Resim Görüntüleme - imageUrl:', finalImageUrl);
    console.log('Resim Görüntüleme - baslik:', baslik);
    console.log('Metin belgesi mi:', isTextDocument);
    
    if (baslik) {
      navigation.setOptions({
        title: baslik,
      });
    }

    // Metin belgesi ise Base64'ten metne çevir
    if (isTextDocument && finalImageUrl) {
      loadTextContent();
    }
  }, [finalImageUrl, baslik, navigation, isTextDocument]);

  const loadTextContent = async () => {
    try {
      setLoading(true);
      console.log('Metin içeriği yükleniyor...');
      
      if (!finalImageUrl) throw new Error('Geçersiz dosya yolu.');

      let base64Data = '';

      if (finalImageUrl.startsWith('http') || finalImageUrl.startsWith('https')) {
        // Uzaktan gelen metin dosyasını oku
        const response = await fetch(finalImageUrl);
        const text = await response.text();
        setTextContent(text);
        setLoading(false);
        return;
      } else if (finalImageUrl.startsWith('data:')) {
        // Base64'ten metne çevir (UTF-8 desteği ile)
        base64Data = finalImageUrl.split(',')[1];
      }

      if (base64Data) {
        let decodedText;
        
        try {
          // Yöntem 1: UTF-8 TextDecoder
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          decodedText = new TextDecoder('utf-8').decode(bytes);
        } catch (error1) {
          console.log('UTF-8 başarısız, decodeURIComponent deneniyor:', error1);
          try {
            // Yöntem 2: decodeURIComponent
            decodedText = decodeURIComponent(escape(atob(base64Data)));
          } catch (error2) {
            console.log('decodeURIComponent başarısız, normal atob deneniyor:', error2);
            // Yöntem 3: Normal atob
            decodedText = atob(base64Data);
          }
        }
        
        setTextContent(decodedText);
        console.log('Metin içeriği başarıyla yüklendi, uzunluk:', decodedText.length);
      } else {
        // Diğer formatlar için hata
        throw new Error('Desteklenmeyen metin formatı');
      }
    } catch (error) {
      console.error('Metin yükleme hatası:', error);
      setError('Metin belgesi yüklenemedi: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKopyala = async (text) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    Alert.alert('Bilgi', 'Hata mesajı panoya kopyalandı.');
  };

  const highlightText = (text, search) => {
    if (!search || !text) return <Text>{text}</Text>;
    
    const regex = new RegExp(`(${search.replace(/[-[\\\]{}()*+?.,\\\\^$|#\\s]/g, '\\\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      part.toLowerCase() === search.toLowerCase() ? 
        <Text key={index} style={styles.highlightedActive}>{part}</Text> : 
        part
    );
  };

  if (!finalImageUrl) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="file-question" size={48} color="#ef4444" />
          <Text style={styles.errorText}>Resim bilgisi bulunamadı.</Text>
          <Pressable style={styles.geriButton} onPress={() => navigation.goBack()}>
            <Text style={styles.geriButtonText}>Geri Dön</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const zoomIn = () => {
    if (zoom < 3) {
      setZoom(zoom + 0.5);
    }
  };

  const zoomOut = () => {
    if (zoom > 0.5) {
      setZoom(zoom - 0.5);
    }
  };

  const resetZoom = () => {
    setZoom(1);
  };

  const nextImage = () => {
    if (currentIndex < imageList.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const prevImage = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.bilgiContainer}>
          <Text style={styles.baslik}>{baslik || (isTextDocument ? 'Metin Belgesi' : 'Resim Görüntüleme')}</Text>
          {dosyaAdi && <Text style={styles.dosyaAdi}>{dosyaAdi}</Text>}
        </View>
      </View>

      {isTextDocument ? (
        // Metin belgesi görünümü
        <View style={styles.textContainer}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#103d7d" />
              <Text style={styles.loadingText}>Metin yükleniyor...</Text>
            </View>
          )}
          
          {error && (
            <View style={styles.errorContainer}>
              <MaterialCommunityIcons name="file-alert" size={48} color="#ef4444" />
              <Text style={styles.errorText}>Metin yüklenemedi</Text>
              <Text style={styles.errorSubText}>{error}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable style={styles.retryButton} onPress={loadTextContent}>
                  <Text style={styles.retryButtonText}>Tekrar Dene</Text>
                </Pressable>
                <Pressable 
                  style={[styles.retryButton, { backgroundColor: '#64748b', flexDirection: 'row', alignItems: 'center' }]} 
                  onPress={() => handleKopyala(error)}
                >
                  <MaterialCommunityIcons name="content-copy" size={18} color="#fff" />
                  <Text style={[styles.retryButtonText, { marginLeft: 5 }]}>Kopyala</Text>
                </Pressable>
              </View>
            </View>
          )}

          {!loading && !error && (
            <>
              <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                  <MaterialCommunityIcons name="magnify" size={20} color="#94a3b8" style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Metin içinde ara..."
                    value={searchText}
                    onChangeText={setSearchText}
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>
              
              <ScrollView style={styles.textScrollView}>
                <Text style={styles.textContent}>
                  {highlightText(textContent, searchText)}
                </Text>
              </ScrollView>
            </>
          )}
        </View>
      ) : (
        // Resim görünümü
        <>
          <View style={styles.zoomControls}>
            <Pressable style={styles.zoomButton} onPress={zoomOut}>
              <MaterialCommunityIcons name="magnify-minus" size={20} color="#103d7d" />
            </Pressable>
            <Text style={styles.zoomText}>{Math.round(zoom * 100)}%</Text>
            <Pressable style={styles.zoomButton} onPress={zoomIn}>
              <MaterialCommunityIcons name="magnify-plus" size={20} color="#103d7d" />
            </Pressable>
            <Pressable style={styles.zoomButton} onPress={resetZoom}>
              <MaterialCommunityIcons name="magnify" size={20} color="#103d7d" />
            </Pressable>
          </View>

          <View style={styles.imageContainer}>
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#103d7d" />
                <Text style={styles.loadingText}>Resim yükleniyor...</Text>
              </View>
            )}
            
            {error && (
              <View style={styles.errorContainer}>
                <MaterialCommunityIcons name="file-alert" size={48} color="#ef4444" />
                <Text style={styles.errorText}>Resim yüklenemedi</Text>
                <Text style={styles.errorSubText}>{error}</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable style={styles.retryButton} onPress={() => {
                    setError(null);
                    setLoading(true);
                  }}>
                    <Text style={styles.retryButtonText}>Tekrar Dene</Text>
                  </Pressable>
                  <Pressable 
                    style={[styles.retryButton, { backgroundColor: '#64748b', flexDirection: 'row', alignItems: 'center' }]} 
                    onPress={() => handleKopyala(error)}
                  >
                    <MaterialCommunityIcons name="content-copy" size={18} color="#fff" />
                    <Text style={[styles.retryButtonText, { marginLeft: 5 }]}>Kopyala</Text>
                  </Pressable>
                </View>
              </View>
            )}

            <ScrollView
              contentContainerStyle={styles.imageScrollContent}
              minimumZoomScale={0.5}
              maximumZoomScale={3}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
            >
              <Image 
                source={{ uri: finalImageUrl }}
                style={[styles.image, { transform: [{ scale: zoom }] }]}
                resizeMode="contain"
                onLoad={() => {
                  console.log('Resim yüklendi');
                  setLoading(false);
                  setError(null);
                }}
                onError={(error) => {
                  console.error('Resim yükleme hatası:', error);
                  console.error('URI formatı:', finalImageUrl);
                  setError('Resim yüklenemedi. Dosya erişilemiyor.');
                  setLoading(false);
                }}
              />
            </ScrollView>
            
            {imageList.length > 1 && (
              <>
                <Pressable 
                  style={[styles.navButton, styles.navLeft]} 
                  onPress={prevImage}
                  disabled={currentIndex === 0}
                >
                  <MaterialCommunityIcons name="chevron-left" size={36} color={currentIndex === 0 ? "rgba(255,255,255,0.3)" : "#fff"} />
                </Pressable>
                
                <Pressable 
                  style={[styles.navButton, styles.navRight]} 
                  onPress={nextImage}
                  disabled={currentIndex === imageList.length - 1}
                >
                  <MaterialCommunityIcons name="chevron-right" size={36} color={currentIndex === imageList.length - 1 ? "rgba(255,255,255,0.3)" : "#fff"} />
                </Pressable>
                
                <View style={styles.imageCounter}>
                  <Text style={styles.imageCounterText}>{currentIndex + 1} / {imageList.length}</Text>
                </View>
              </>
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  header: {
    backgroundColor: theme.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  bilgiContainer: {
    marginBottom: 8,
  },
  baslik: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.primary,
    marginBottom: 8,
  },
  aciklama: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    color: '#64748b',
    fontSize: 12,
  },
  zoomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  zoomButton: {
    backgroundColor: '#f5f8fc',
    borderRadius: 8,
    padding: 8,
    marginHorizontal: 8,
  },
  zoomText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.primary,
    marginHorizontal: 12,
  },
  imageContainer: {
    flex: 1,
    backgroundColor: theme.surface,
    position: 'relative',
  },
  imageScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    minHeight: Dimensions.get('window').height - 200,
  },
  image: {
    width: Dimensions.get('window').width - 20,
    height: Dimensions.get('window').height * 0.75,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.surface,
    zIndex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  errorSubText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: theme.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  geriButton: {
    backgroundColor: theme.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  geriButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  // Metin belgesi stilleri
  textContainer: {
    flex: 1,
    backgroundColor: theme.surface,
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  dosyaAdi: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#12233d',
  },
  textScrollView: {
    flex: 1,
  },
  textContent: {
    fontSize: 16,
    lineHeight: 24,
    color: '#1e293b',
    fontFamily: 'monospace',
  },
  highlighted: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  highlightedActive: {
    backgroundColor: '#f59e0b',
    color: '#fff',
    fontWeight: 'bold',
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    marginTop: -25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
    padding: 5,
  },
  navLeft: {
    left: 10,
  },
  navRight: {
    right: 10,
  },
  imageCounter: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 15,
  },
  imageCounterText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  }
});
