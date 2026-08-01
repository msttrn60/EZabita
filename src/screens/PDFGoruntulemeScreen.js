import React, { useState, useEffect, useRef } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, Platform, Linking, Dimensions, ActivityIndicator, TouchableOpacity, KeyboardAvoidingView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { WebView } from 'react-native-webview';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

export default function PDFGoruntulemeScreen({ route, navigation }) {
  const { dosyaUri, baslik, dosyaAdi, iptalBilgisi } = route.params || {};
  const [aramaMetni, setAramaMetni] = useState('');
  const [loading, setLoading] = useState(true);
  const [formattedUri, setFormattedUri] = useState(null);
  const [searchIndex, setSearchIndex] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [searchStatus, setSearchStatus] = useState(0); // 0: nötr, 1: sonuç var, 2: sonuç yok
  const [error, setError] = useState(null);
  const [isImage, setIsImage] = useState(false);
  const [vurgulaHepsi, setVurgulaHepsi] = useState(false);
  const [isLocalNetwork, setIsLocalNetwork] = useState(false);
  const webViewRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // —— İptal filigranı için JavaScript kodu ——
  const buildSehvenIptalJS = (iptalNedeni, iptalTarihi, iptalEden) => {
    const nedeni = (iptalNedeni || '').replace(/'/g, "\\'");
    const tarihi = (iptalTarihi || '').replace(/'/g, "\\'");
    const edenStr = (iptalEden || '').replace(/'/g, "\\'");
    return `
      (function() {
        if (document.getElementById('ez-iptal-overlay')) return;
        var overlay = document.createElement('div');
        overlay.id = 'ez-iptal-overlay';
        overlay.style.cssText = [
          'position: fixed',
          'top: 0',
          'left: 0',
          'width: 100vw',
          'height: 100vh',
          'display: flex',
          'flex-direction: column',
          'align-items: center',
          'justify-content: center',
          'pointer-events: none',
          'z-index: 99999',
        ].join(';');

        var stamp = document.createElement('div');
        stamp.style.cssText = [
          'transform: rotate(-35deg)',
          'border: 6px solid rgba(220,38,38,0.75)',
          'border-radius: 12px',
          'padding: 16px 32px',
          'text-align: center',
          'background: rgba(255,255,255,0.08)',
        ].join(';');

        var mainText = document.createElement('div');
        mainText.textContent = '\u0130PTAL ED\u0130LM\u0130\u015ET\u0130R';
        mainText.style.cssText = 'color: rgba(220,38,38,0.85); font-size: 36px; font-weight: 900; letter-spacing: 4px; font-family: Arial, sans-serif; line-height: 1.1;';
        stamp.appendChild(mainText);
        overlay.appendChild(stamp);

        // Alt bilgi satırı
        var infoBox = document.createElement('div');
        infoBox.style.cssText = [
          'margin-top: 28px',
          'background: rgba(254,242,242,0.92)',
          'border: 1.5px solid rgba(220,38,38,0.4)',
          'border-radius: 8px',
          'padding: 12px 20px',
          'display: flex',
          'flex-direction: column',
          'align-items: flex-start',
          'max-width: 80vw',
        ].join(';');

        var createLine = function(label, value) {
          var row = document.createElement('div');
          row.style.cssText = 'margin-bottom: 4px; display: flex; flex-direction: row; font-family: Arial, sans-serif; font-size: 14px;';
          var lbl = document.createElement('strong');
          lbl.textContent = label + ': ';
          lbl.style.cssText = 'color: #7f1d1d; margin-right: 6px;';
          var val = document.createElement('span');
          val.textContent = value;
          val.style.cssText = 'color: #991b1b; font-style: italic;';
          row.appendChild(lbl);
          row.appendChild(val);
          return row;
        };

        if ('${nedeni}') {
          infoBox.appendChild(createLine('\u0130ptal Nedeni', '${nedeni}'));
        }

        var edenStr = '${edenStr}';
        var isim = edenStr, rutbe = '', sicil = '';
        var parts = edenStr.split('|');
        if (parts.length >= 3) {
          isim = parts[0].trim(); rutbe = parts[1].trim(); sicil = parts[2].trim();
        } else if (edenStr.indexOf('-') > -1) {
          var dashParts = edenStr.split('-');
          isim = dashParts[0].trim();
          sicil = dashParts.slice(1).join('-').trim();
        }

        infoBox.appendChild(createLine('Kullan\u0131c\u0131', isim));
        if (rutbe) infoBox.appendChild(createLine('R\u00fctbe', rutbe));
        if (sicil) infoBox.appendChild(createLine('Sicil', sicil));

        var metaText = document.createElement('div');
        metaText.textContent = '${tarihi}';
        metaText.style.cssText = 'color: #b91c1c; font-size: 11px; font-family: Arial, sans-serif; margin-top: 8px; opacity: 0.8; align-self: flex-end;';
        infoBox.appendChild(metaText);

        overlay.appendChild(infoBox);
        document.body.appendChild(overlay);
      })();
      true;
    `;
  };

  useEffect(() => {
    navigation.setOptions({
      title: baslik || 'PDF Görüntüleme',
    });
    
    const prepareUri = async () => {
      if (!dosyaUri) return;

      try {
        let finalUri = dosyaUri;

        // Dosya uzantısını kontrol ederek resim olup olmadığını belirle
        const ext = finalUri.split('.').pop().toLowerCase();
        const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
        setIsImage(imageExtensions.includes(ext));

        // 1. Eğer veri Base64 ise (Eski kayıtlardan kalma)
        if (dosyaUri.startsWith('data:')) {
          const base64Content = dosyaUri.split(';base64,').pop();
          const tmpUri = `${FileSystem.cacheDirectory}temp_view.pdf`;
          await FileSystem.writeAsStringAsync(tmpUri, base64Content, {
            encoding: 'base64',
          });
          finalUri = tmpUri;
        }

        // 2. iOS için file:// protokolü kontrolü
        if (Platform.OS === 'ios' && !finalUri.startsWith('file://') && !finalUri.startsWith('http')) {
          finalUri = `file://${finalUri}`;
        }
        // Yerel ağ kontrolü (192.168..., 10..., 100... veya localhost)
        const isLocal = finalUri.includes('192.168.') || finalUri.includes('10.') || finalUri.includes('100.') || finalUri.includes('localhost');
        setIsLocalNetwork(isLocal);

        // Android WebView PDF render edemez, Google Docs Viewer kullanıyoruz.
        // ANCAK: Yerel ağ adreslerini Google Viewer göremez, bu yüzden onları bypass ediyoruz.
        if (Platform.OS === 'android' && !imageExtensions.includes(ext) && finalUri.startsWith('http') && !isLocal) {
          finalUri = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(finalUri)}`;
        }

        setFormattedUri(finalUri);

        // Android ve yerel ağdaki PDF'ler için WebView render edilmeyeceği için 
        // yükleme animasyonunu burada manuel olarak kapatıyoruz.
        if (Platform.OS === 'android' && isLocal && !imageExtensions.includes(ext)) {
          setLoading(false);
        }
      } catch (err) {
        console.error('URI Hazırlama Hatası:', err);
        setError('Dosya hazırlanırken bir hata oluştu.');
      }
    };

    prepareUri();
  }, [navigation, baslik, dosyaUri]);

  const highlightAllJS = (text) => {
    const escapedText = JSON.stringify(text);
    return `
      (function() {
        // 1. Mevcut vurguları hızlıca temizle
        var ms = document.querySelectorAll(".ez-hl");
        for (var i = 0; i < ms.length; i++) {
          var m = ms[i];
          var p = m.parentNode;
          if(p) {
            p.replaceChild(document.createTextNode(m.textContent), m);
            p.normalize();
          }
        }

        var txt = ${escapedText};
        if (!txt || txt.length < 2) return;

        if (!document.getElementById('ez-style')) {
          var s = document.createElement('style');
          s.id = 'ez-style';
          s.textContent = '.ez-hl { background-color: yellow !important; color: black !important; padding: 2px 0; border-radius: 2px; }';
          document.head.appendChild(s);
        }

        // 2. TreeWalker ile optimize edilmiş metin tarama
        var regex = new RegExp('(' + txt.replace(/[-[\\\]{}()*+?.,\\\\^$|#\\s]/g, '\\\\$&') + ')', 'gi');
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        var nodes = [];
        while(walker.nextNode()) {
          var node = walker.currentNode;
          if (node.parentNode && !/(script|style|iframe|canvas)/i.test(node.parentNode.tagName) && !node.parentNode.classList.contains('ez-hl')) {
            if (regex.test(node.nodeValue)) nodes.push(node);
          }
        }

        // 3. DocumentFragment ile toplu DOM güncellemesi
        nodes.forEach(function(node) {
          var parent = node.parentNode;
          if (!parent) return;
          var fragment = document.createDocumentFragment();
          var parts = node.nodeValue.split(regex);
          for (var j = 0; j < parts.length; j++) {
            if (j % 2 === 1) {
              var span = document.createElement('span');
              span.className = 'ez-hl';
              span.textContent = parts[j];
              fragment.appendChild(span);
            } else if (parts[j]) {
              fragment.appendChild(document.createTextNode(parts[j]));
            }
          }
          parent.replaceChild(fragment, node);
        });
      })();
      true;
    `;
  };

  const handleArama = (backwards = false) => {
    const textToSearch = aramaMetni.trim();
    if (!textToSearch) {
      setSearchStatus(0); setTotalResults(0); setSearchIndex(0);
      return;
    }

    if (Platform.OS === 'android' && !isImage) {
      Alert.alert('Bilgi', 'Android PDF görünümünde doğrudan arama yapılamaz. Lütfen sağ alttaki "Sistemde Aç" butonunu kullanın.');
      return;
    }

    const js = `
      (function() {
        var txt = ${JSON.stringify(textToSearch)};
        // Vurgulamayı yap
        ${highlightAllJS(textToSearch)}
        
        var results = document.querySelectorAll(".ez-hl");
        var total = results.length;
        var found = total > 0;

        if (found) {
          var found = window.find(txt, false, ${backwards}, true);
          if (found) {
            try {
              var sel = window.getSelection();
              if (sel.rangeCount > 0) {
                var range = sel.getRangeAt(0);
                var container = range.startContainer;
                var element = container.nodeType === 1 ? container : container.parentElement;
                if (element && typeof element.scrollIntoView === 'function') {
                  // Aktif olanı işaretle
                  results.forEach(r => r.classList.remove("ez-hl-active"));
                  var currentEl = sel.anchorNode.parentElement;
                  if(currentEl && currentEl.classList.contains("ez-hl")) {
                    currentEl.classList.add("ez-hl-active");
                  }
                  element.scrollIntoView({behavior: "smooth", block: "center"});
                }
              }
            } catch(e) {}
          }
        }
        
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SEARCH_RESULT', 
          found: found, 
          total: total,
          isBackwards: ${backwards}
        }));
      })();
      true;`;
    webViewRef.current?.injectJavaScript(js);
  };

  // PDF'e Kalıcı Filigran Basma Fonksiyonu
  const applyWatermarkToPdf = async (fileUriOrBase64, isBase64 = false) => {
    try {
      let pdfBytes;
      if (isBase64) {
        pdfBytes = fileUriOrBase64;
      } else {
        const base64Content = await FileSystem.readAsStringAsync(fileUriOrBase64, { encoding: 'base64' });
        pdfBytes = base64Content;
      }

      const pdfDoc = await PDFDocument.load(pdfBytes);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
      
      const pages = pdfDoc.getPages();
      const nedeni = iptalBilgisi?.iptal_nedeni || '';
      const tarihi = iptalBilgisi?.iptal_tarihi || '';

      const replaceTurkishChars = (str) => {
        if (!str) return '';
        return str
          .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
          .replace(/ü/g, 'u').replace(/Ü/g, 'U')
          .replace(/ş/g, 's').replace(/Ş/g, 'S')
          .replace(/ı/g, 'i').replace(/İ/g, 'I')
          .replace(/ö/g, 'o').replace(/Ö/g, 'O')
          .replace(/ç/g, 'c').replace(/Ç/g, 'C');
      };
      
      const rawKullanici = iptalBilgisi?.iptal_eden_kullanici || '';
      let isim = rawKullanici, rutbe = '', sicil = '';
      const parts = rawKullanici.split('|');
      if (parts.length >= 3) {
        isim = parts[0].trim(); rutbe = parts[1].trim(); sicil = parts[2].trim();
      } else if (rawKullanici.includes('-')) {
        const dashParts = rawKullanici.split('-');
        isim = dashParts[0].trim();
        sicil = dashParts.slice(1).join('-').trim();
      }

      const safeNedeni = replaceTurkishChars(nedeni);
      const safeIsim = replaceTurkishChars(isim);
      const safeRutbe = replaceTurkishChars(rutbe);
      const safeSicil = replaceTurkishChars(sicil);

      for (const page of pages) {
        const { width, height } = page.getSize();
        
        let currentX = width / 2 - 150;
        let currentY = height / 2 + 50;
        const angleRad = -35 * Math.PI / 180;
        const sinA = Math.sin(angleRad);
        const cosA = Math.cos(angleRad);

        const drawNextLine = (text, size, font, D) => {
          if (!text || text.trim() === '' || text.endsWith(': ')) return;
          page.drawText(text, {
            x: currentX,
            y: currentY,
            size: size,
            font: font,
            color: rgb(0.86, 0.15, 0.15),
            rotate: degrees(-35),
            opacity: 0.75,
          });
          currentX += D * sinA;
          currentY -= D * cosA;
        };

        drawNextLine('IPTAL EDILMISTIR', 44, helveticaFont, 45);
        drawNextLine(safeNedeni ? `Iptal Sebebi: ${safeNedeni}` : '', 18, helveticaOblique, 24);
        drawNextLine(`Kullanici: ${safeIsim}`, 18, helveticaOblique, 24);
        if (safeRutbe) drawNextLine(`Rutbe: ${safeRutbe}`, 18, helveticaOblique, 24);
        if (safeSicil) drawNextLine(`Sicil: ${safeSicil}`, 18, helveticaOblique, 24);
      }

      const modifiedBase64 = await pdfDoc.saveAsBase64();
      const safeFileName = (dosyaAdi || 'belge.pdf').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '') || 'belge.pdf';
      const tmpUri = `${FileSystem.cacheDirectory}watermarked_${safeFileName.endsWith('.pdf') ? safeFileName : safeFileName + '.pdf'}`;
      
      await FileSystem.writeAsStringAsync(tmpUri, modifiedBase64, { encoding: 'base64' });
      return tmpUri;
    } catch (e) {
      console.warn("Watermark hatası", e);
      return null;
    }
  };

  const handlePdfIndir = async () => {
    try {
      setLoading(true);
      if (!dosyaUri) throw new Error('Dosya yolu bulunamadı.');

      let fileUri = dosyaUri;
      
      // Dosya ismini temizle (Boşlukları ve özel karakterleri temizler)
      const safeFileName = (dosyaAdi || 'belge.pdf').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '') || 'belge.pdf';

      if (dosyaUri.startsWith('data:')) {
        const base64Content = dosyaUri.split(';base64,').pop();
        if (iptalBilgisi?.iptal_edildi) {
          const markedUri = await applyWatermarkToPdf(base64Content, true);
          if (markedUri) fileUri = markedUri;
        } else {
          const tmpUri = `${FileSystem.cacheDirectory}${safeFileName.endsWith('.pdf') ? safeFileName : safeFileName + '.pdf'}`;
          await FileSystem.writeAsStringAsync(tmpUri, base64Content, { encoding: 'base64' });
          fileUri = tmpUri;
        }
      } else if (dosyaUri.startsWith('http')) {
        const downloadResult = await FileSystem.downloadAsync(
          dosyaUri,
          FileSystem.cacheDirectory + safeFileName
        );
        fileUri = downloadResult.uri;
        if (iptalBilgisi?.iptal_edildi) {
          const markedUri = await applyWatermarkToPdf(fileUri, false);
          if (markedUri) fileUri = markedUri;
        }
      } else if (dosyaUri.startsWith('file:') && iptalBilgisi?.iptal_edildi) {
         const markedUri = await applyWatermarkToPdf(dosyaUri, false);
         if (markedUri) fileUri = markedUri;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Linking.openURL(fileUri);
      }
    } catch (err) {
      console.error('İndirme hatası:', err);
      Alert.alert('Hata', 'Dosya indirilirken bir sorun oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handlePdfYazdir = async () => {
    try {
      let finalUri = dosyaUri;

      if (iptalBilgisi?.iptal_edildi) {
        setLoading(true);
        if (dosyaUri.startsWith('data:')) {
           const base64Content = dosyaUri.split(';base64,').pop();
           const marked = await applyWatermarkToPdf(base64Content, true);
           if (marked) finalUri = marked;
        } else if (dosyaUri.startsWith('http')) {
           const safeFileName = 'temp_print.pdf';
           const downloadResult = await FileSystem.downloadAsync(dosyaUri, FileSystem.cacheDirectory + safeFileName);
           const marked = await applyWatermarkToPdf(downloadResult.uri, false);
           if (marked) finalUri = marked;
        } else if (dosyaUri.startsWith('file:')) {
           const marked = await applyWatermarkToPdf(dosyaUri, false);
           if (marked) finalUri = marked;
        }
        setLoading(false);
      }

      // Tüm platformlarda doğrudan yazdırma penceresini aç
      await Print.printAsync({ uri: finalUri, isLandscape: false });
    } catch (printError) {
      console.error('Yazdırma hatası:', printError);
      Alert.alert('Hata', 'Yazdırma ekranı açılamadı.');
    }
  };

  const handleKopyala = async (text) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    Alert.alert('Bilgi', 'Hata mesajı panoya kopyalandı.');
  };

  const onMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'SEARCH_RESULT') {
        const isFound = data.found;
        const total = data.total;
        
        setSearchStatus(isFound ? 1 : 2);
        setTotalResults(total);

        if (isFound && total > 0) {
          // İndeks takibi
          setSearchIndex(prev => {
            if (data.isBackwards) {
              return prev <= 1 ? total : prev - 1;
            }
            return prev >= total ? 1 : prev + 1;
          });
        }
      }
    } catch (err) {
      console.warn('WebView Message Error:', err);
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
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.bilgiContainer}>
          <Text style={styles.baslik}>{baslik}</Text>
          <View style={styles.metaContainer}>
            <Text style={styles.metaText}>
              {dosyaAdi}
            </Text>
          </View>
        </View>
        {/* İptal uyarı banner'ı */}
        {iptalBilgisi?.iptal_edildi && (
          <View style={styles.iptalBanner}>
            <MaterialCommunityIcons name="cancel" size={18} color="#fff" />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.iptalBannerTitle}>SEHVEN İPTAL EDİLMİŞTİR</Text>
              {iptalBilgisi.iptal_nedeni ? (
                <Text style={styles.iptalBannerNeden} numberOfLines={2}>
                  İptal Nedeni: {iptalBilgisi.iptal_nedeni}
                </Text>
              ) : null}
            </View>
          </View>
        )}
      </View>

      <View style={styles.aramaContainer}>
        <MaterialCommunityIcons name="magnify" size={20} color="#94a3b8" style={styles.aramaIcon} />
        <TextInput
          style={styles.aramaInput}
          placeholder="Belge içerisinde ara..."
          value={aramaMetni}
          onChangeText={(text) => {
            setAramaMetni(text);
            if (!text) {
              setSearchStatus(0);
              setTotalResults(0);
              setSearchIndex(0);
              const clearJs = 'window.getSelection().removeAllRanges(); var ms=document.querySelectorAll(".ez-hl"); ms.forEach(m=>m.parentNode.replaceChild(document.createTextNode(m.innerText),m)); true;';
              webViewRef.current?.injectJavaScript(clearJs);
            }

            // Debounce: Yazma bittikten 400ms sonra aramayı başlat
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
            searchTimeoutRef.current = setTimeout(() => {
              if (vurgulaHepsi && text.length >= 2) {
                webViewRef.current?.injectJavaScript(highlightAllJS(text));
              }
            }, 400);
          }}
          placeholderTextColor="#94a3b8"
          onSubmitEditing={() => {
            setSearchIndex(0); // Yeni aramada indeksi sıfırla
            handleArama(false);
          }}
          returnKeyType="search"
        />
        {aramaMetni.length >= 2 && Platform.OS === 'ios' && (
          <TouchableOpacity 
            onPress={() => {
              const next = !vurgulaHepsi;
              setVurgulaHepsi(next);
              if (next) {
                webViewRef.current?.injectJavaScript(highlightAllJS(aramaMetni));
              } else {
                const clearJs = 'var ms=document.querySelectorAll(".ez-hl"); ms.forEach(m=>m.parentNode.replaceChild(document.createTextNode(m.innerText),m)); true;';
                webViewRef.current?.injectJavaScript(clearJs);
              }
            }} 
            style={[styles.vurgulaButton, vurgulaHepsi && styles.vurgulaButtonActive]}
          >
            <MaterialCommunityIcons name="format-color-highlight" size={20} color={vurgulaHepsi ? "#fff" : "#103d7d"} />
          </TouchableOpacity>
        )}
        {searchStatus !== 0 && (
          <View style={[styles.searchCountBadge, { backgroundColor: searchStatus === 1 ? '#d1fae5' : '#fee2e2' }]}>
            <Text style={[styles.searchCountLabel, { color: searchStatus === 1 ? '#059669' : '#dc2626' }]}>
              {searchStatus === 1 ? `${searchIndex}/${totalResults}` : 'Yok'}
            </Text>
          </View>
        )}
        {aramaMetni.length > 0 && Platform.OS === 'ios' && (
          <View style={styles.searchNav}>
            <TouchableOpacity onPress={() => handleArama(true)} style={styles.navButton}>
              <MaterialCommunityIcons name="chevron-up" size={28} color="#103d7d" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleArama(false)} style={styles.navButton}>
              <MaterialCommunityIcons name="chevron-down" size={28} color="#103d7d" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={[styles.pdfContainer, (Platform.OS === 'ios' || isImage) && { alignItems: 'stretch' }]}>
        {loading && (
          <View style={styles.loadingContainer}>
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#103d7d" />
              <Text style={styles.loadingText}>Belge Hazırlanıyor...</Text>
            </View>
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons name="file-alert" size={48} color="#ef4444" />
            <Text style={styles.errorText}>PDF Yüklenemedi</Text>
            <Text style={styles.errorSubText}>{error}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.retryButton} onPress={() => { setError(null); setLoading(true); }}>
                <Text style={styles.retryButtonText}>Tekrar Dene</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.retryButton, { backgroundColor: '#64748b', flexDirection: 'row', alignItems: 'center' }]} 
                onPress={() => handleKopyala(error)}
              >
                <MaterialCommunityIcons name="content-copy" size={18} color="#fff" />
                <Text style={[styles.retryButtonText, { marginLeft: 5 }]}>Hatayı Kopyala</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Android ve Yerel Ağ Durumu İçin Bilgilendirme Kartı */}
        {Platform.OS === 'android' && isLocalNetwork && !isImage && !error && (
          <View style={styles.pdfInfoContainer}>
             <View style={styles.androidInfoCard}>
                <MaterialCommunityIcons name="lan-connect" size={64} color="#103d7d" />
                <Text style={styles.pdfTitle}>Yerel Ağ Belgesi</Text>
                <Text style={styles.infoSubText}>
                  Belge yerel sunucuda kayıtlı olduğu için bu ekranda doğrudan önizlenemiyor.
                </Text>
                
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>
                    Aşağıdaki butona basarak belgeyi tabletinizin PDF okuyucusu ile görüntüleyebilir ve içinde arama yapabilirsiniz.
                  </Text>
                </View>

                <TouchableOpacity 
                  style={styles.bigDownloadButton} 
                  onPress={handlePdfYazdir}
                >
                  <MaterialCommunityIcons name="open-in-new" size={24} color="#fff" />
                  <Text style={styles.bigDownloadButtonText}>SİSTEMDE AÇ / ARA</Text>
                </TouchableOpacity>
             </View>
          </View>
        )}

        {!error && formattedUri && !(Platform.OS === 'android' && isLocalNetwork && !isImage) ? (
          <WebView
            source={{ uri: formattedUri }}
            ref={webViewRef}
            style={styles.webView}
            onLoad={() => {
              setLoading(false);
              // İptal edilmiş tutanak ise filigran inject et
              if (iptalBilgisi?.iptal_edildi) {
                const js = buildSehvenIptalJS(
                  iptalBilgisi.iptal_nedeni,
                  iptalBilgisi.iptal_tarihi,
                  iptalBilgisi.iptal_eden_kullanici
                );
                // Kısa gecikme: PDF renderı tamamlansın
                setTimeout(() => {
                  webViewRef.current?.injectJavaScript(js);
                }, 600);
              }
            }}
            onMessage={onMessage}
            originWhitelist={['file://*', 'http://*', 'https://*', 'data:*']}
            allowFileAccess={true}
            allowFileAccessFromFileURLs={true}
            allowUniversalAccessFromFileURLs={true}
            domStorageEnabled={true}
            scalesPageToFit={true}
            allowingReadAccessToURL={FileSystem.cacheDirectory}
            startInLoadingState={true}
            androidLayerType="hardware"
            textZoom={100}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView error: ', nativeEvent);
              setError(nativeEvent.description || 'Dosya formatı veya yolu hatalı.');
              setLoading(false);
            }}
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView HTTP error: ', nativeEvent);
              setError(`Sunucu Hatası: ${nativeEvent.statusCode}`);
              setLoading(false);
            }}
          />
        ) : null}
      </View>

      <View style={styles.actionFooter}>
        <Pressable style={styles.footerButton} onPress={handlePdfIndir}>
          <MaterialCommunityIcons name="download" size={20} color="#103d7d" />
          <Text style={styles.footerButtonText}>Dosyayı Gönder</Text>
        </Pressable>
        <Pressable style={styles.footerButton} onPress={handlePdfYazdir}>
          <MaterialCommunityIcons name="printer" size={20} color="#103d7d" />
          <Text style={styles.footerButtonText}>Yazdır</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
  iptalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
  },
  iptalBannerTitle: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 1,
  },
  iptalBannerNeden: {
    color: '#fecaca',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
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
    paddingVertical: 8,
  },
  searchNav: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#e2e8f0',
    paddingLeft: 8,
  },
  vurgulaButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  vurgulaButtonActive: {
    backgroundColor: '#103d7d',
    borderColor: '#103d7d',
  },
  navButton: {
    padding: 2,
  },
  searchCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  searchCountLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  aramaButon: {
    padding: 4,
    marginLeft: 8,
  },
  pdfContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d8e2ed',
  },
  pdfInfoContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  androidInfoCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    width: '100%',
  },
  infoSubText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
  bigDownloadButton: {
    backgroundColor: '#103d7d',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    width: '100%',
    shadowColor: '#103d7d',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  bigDownloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 12,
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
  printButton: {
    backgroundColor: '#2e7d32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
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
  pdf: {
    flex: 1,
    width: Dimensions.get('window').width - 32,
    height: '100%',
    backgroundColor: '#fff',
  },
  pageIndicator: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: 'rgba(16, 61, 125, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pageIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  actionFooter: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    justifyContent: 'space-around',
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  footerButtonText: {
    marginLeft: 8,
    color: '#103d7d',
    fontWeight: '600',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(238, 242, 248, 0.7)', // Sayfa rengiyle uyumlu şeffaf arka plan
    zIndex: 20,
  },
  loadingBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: '600',
    color: '#103d7d',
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
