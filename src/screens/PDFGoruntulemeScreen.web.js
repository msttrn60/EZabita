import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, View, Text, Pressable, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib/dist/pdf-lib.js';

export default function PDFGoruntulemeScreen({ route, navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const { dosyaUri, baslik, dosyaAdi, iptalBilgisi } = route.params || {};
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let objectUrl = null;

    if (!dosyaUri) {
      if (isMounted) setLoading(false);
      return;
    }

    const preparePdf = async () => {
      if (iptalBilgisi?.iptal_edildi) {
        try {
          let pdfBytes;
          if (dosyaUri.startsWith('data:')) {
            const base64Content = dosyaUri.split('base64,').pop();
            const binaryString = atob(base64Content);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            pdfBytes = bytes;
          } else {
            const response = await fetch(dosyaUri);
            pdfBytes = await response.arrayBuffer();
          }

          const pdfDoc = await PDFDocument.load(pdfBytes);
          const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
          const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
          
          const pages = pdfDoc.getPages();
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

          const safeNedeni = replaceTurkishChars(iptalBilgisi?.iptal_nedeni);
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

          const modifiedPdfBytes = await pdfDoc.save();
          const blob = new Blob([modifiedPdfBytes], { type: 'application/pdf' });
          objectUrl = URL.createObjectURL(blob);
          if (isMounted) setPdfUrl(objectUrl);
        } catch (error) {
          console.warn("Watermark hatası (Web)", error);
          if (isMounted) setPdfUrl(dosyaUri); 
        }
      } else {
        if (isMounted) setPdfUrl(dosyaUri);
      }
      if (isMounted) setLoading(false);
    };

    preparePdf();

    return () => {
      isMounted = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [dosyaUri, iptalBilgisi]);

  if (!dosyaUri) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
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
          <Text style={styles.baslik}>{baslik || 'PDF Görüntüleme'}</Text>
          <Text style={styles.metaText}>{dosyaAdi}</Text>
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
      <View style={styles.pdfContainer}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={{ marginTop: 10, color: theme.primary }}>PDF Hazırlanıyor...</Text>
          </View>
        ) : (
          <iframe 
            src={pdfUrl} 
            style={{ width: '100%', height: '100%', border: 'none' }} 
            title={baslik || 'PDF'}
          />
        )}
      </View>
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
    marginBottom: 4,
  },
  metaText: {
    color: '#64748b',
    fontSize: 12,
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
  pdfContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    backgroundColor: theme.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d8e2ed',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    marginBottom: 20,
  },
  geriButton: {
    backgroundColor: theme.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  geriButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  }
});
