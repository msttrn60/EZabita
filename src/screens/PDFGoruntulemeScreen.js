import { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, Platform, Linking, Dimensions, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

export default function PDFGoruntulemeScreen({ route, navigation }) {
  const { dosyaUri, baslik, dosyaAdi } = route.params || {};
  const [aramaMetni, setAramaMetni] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeout, setTimeout] = useState(false);
  const [showPdf, setShowPdf] = useState(false);

  // PDF viewer URL'ini optimize et
  const getPdfViewerUrl = (uri) => {
    console.log('PDF URI formatı:', uri);
    
    if (Platform.OS === 'web') {
      return uri;
    }
    
    // URI formatını normalize et
    let normalizedUri = uri;
    if (!uri.startsWith('http') && !uri.startsWith('file://') && !uri.startsWith('content://')) {
      normalizedUri = `file://${uri}`;
    }
    
    console.log('Normalized URI:', normalizedUri);
    
    // PDF.js - daha güvenilir alternatif
    return `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(normalizedUri)}`;
  };

  useEffect(() => {
    console.log('PDF Görüntüleme - dosyaUri:', dosyaUri);
    console.log('PDF Görüntüleme - baslik:', baslik);
    console.log('PDF Görüntüleme - dosyaAdi:', dosyaAdi);
    
    navigation.setOptions({
      title: baslik || 'PDF Görüntüleme',
    });

    // 5 saniye sonra timeout
    const timer = setTimeout(() => {
      if (loading) {
        console.log('PDF yükleme timeout');
        setTimeout(true);
        setLoading(false);
        setError('PDF yüklenemedi. İndirme butonunu deneyin.');
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [navigation, baslik, dosyaUri, loading]);

  const handlePdfIndir = () => {
    console.log('PDF indirme URI:', dosyaUri);
    console.log('URI formatı:', typeof dosyaUri);
    
    if (dosyaUri) {
      // Base64 formatı kontrolü
      if (dosyaUri.startsWith('data:')) {
        console.log('Base64 formatı - indirilecek');
        // Base64'i indirilebilir hale getir
        const link = document.createElement('a');
        link.href = dosyaUri;
        link.download = dosyaAdi || 'document.pdf';
        link.click();
      } else if (dosyaUri.startsWith('file://')) {
        console.log('Local dosya URI');
        Linking.openURL(dosyaUri);
      } else if (dosyaUri.startsWith('http')) {
        console.log('HTTP URI');
        Linking.openURL(dosyaUri);
      } else {
        console.log('Diğer URI formatı, file:// ekleniyor');
        Linking.openURL(`file://${dosyaUri}`);
      }
    } else {
      Alert.alert('Hata', 'PDF URI bulunamadı');
    }
  };

  
  if (!dosyaUri) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="file-question" size={48} color="#ef4444" />
          <Text style={styles.errorText}>PDF bilgisi bulunamadı.</Text>
          <Pressable style={styles.geriButton} onPress={() => navigation.goBack()}>
            <Text style={styles.geriButtonText}>Geri Dön</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.bilgiContainer}>
          <Text style={styles.baslik}>{baslik}</Text>
          <View style={styles.metaContainer}>
            <Text style={styles.metaText}>
              {dosyaAdi}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.pdfContainer}>
        <View style={styles.pdfInfoContainer}>
          <MaterialCommunityIcons name="file-pdf-box" size={64} color="#dc2626" />
          <Text style={styles.pdfTitle}>{baslik}</Text>
          <Text style={styles.pdfFileName}>{dosyaAdi}</Text>
          
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              📄 PDF dosyası başarıyla yüklendi
            </Text>
            <Text style={styles.infoText}>
              💾 Dosyayı indirmek veya yeni sekmede açmak için aşağıdaki butonları kullanın
            </Text>
          </View>
          
          <View style={styles.buttonContainer}>
            <Pressable style={styles.downloadButton} onPress={handlePdfIndir}>
              <MaterialCommunityIcons name="download" size={24} color="#fff" />
              <Text style={styles.downloadButtonText}>PDF'i İndir</Text>
            </Pressable>
            
            <Pressable style={styles.openButton} onPress={() => {
              console.log('PDF URI:', dosyaUri);
              if (dosyaUri) {
                if (dosyaUri.startsWith('data:')) {
                  console.log('Base64 formatı - blob URL oluşturuluyor');
                  try {
                    // Base64'i blob'a çevir
                    const base64Data = dosyaUri.split(',')[1];
                    const byteCharacters = atob(base64Data);
                    const byteNumbers = new Array(byteCharacters.length);
                    for (let i = 0; i < byteCharacters.length; i++) {
                      byteNumbers[i] = byteCharacters.charCodeAt(i);
                    }
                    const byteArray = new Uint8Array(byteNumbers);
                    const blob = new Blob([byteArray], { type: 'application/pdf' });
                    
                    // Blob URL oluştur ve yeni sekmede aç
                    const blobUrl = URL.createObjectURL(blob);
                    window.open(blobUrl, '_blank');
                    
                    // Temizlik
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
                  } catch (error) {
                    console.error('Blob URL oluşturma hatası:', error);
                    // Fallback: Base64'i doğrudan aç
                    window.open(dosyaUri, '_blank');
                  }
                } else {
                  console.log('Diğer format - yeni sekmede açılıyor');
                  window.open(dosyaUri, '_blank');
                }
              }
            }}>
              <MaterialCommunityIcons name="eye" size={24} color="#fff" />
              <Text style={styles.openButtonText}>Görüntüle</Text>
            </Pressable>
          </View>
          
          <Text style={styles.pdfNote}>
            Not: "Görüntüle" butonu PDF'i tarayıcınızda yeni sekmede açar.
            "PDF'i İndir" butonu dosyayı bilgisayarınıza indirir.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  header: {
    backgroundColor: '#fff',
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
    color: '#103d7d',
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
  aramaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  aramaIcon: {
    marginRight: 12,
  },
  aramaInput: {
    flex: 1,
    fontSize: 16,
    color: '#12233d',
  },
  pdfContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfInfoContainer: {
    alignItems: 'center',
    padding: 32,
  },
  pdfTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#12233d',
    marginTop: 16,
    textAlign: 'center',
  },
  pdfFileName: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },
  infoBox: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    width: '100%',
  },
  infoText: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 8,
    textAlign: 'center',
  },
  searchContainer: {
    width: '100%',
    marginTop: 16,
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
  buttonContainer: {
    marginTop: 24,
    width: '100%',
    gap: 12,
  },
  downloadButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  openButton: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  openButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  pdfNote: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  pdfActions: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 10,
  },
  backButton: {
    backgroundColor: 'rgba(16, 61, 125, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  webView: {
    flex: 1,
    width: Dimensions.get('window').width - 40,
    height: Dimensions.get('window').height - 200,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
  },
  indirButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  indirButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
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
    backgroundColor: '#103d7d',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  geriButton: {
    backgroundColor: '#103d7d',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  geriButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
