import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { supabase } from '../config/supabase';
import { useTheme } from '../context/ThemeContext';

export default function SikayetHaritaScreen() {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Mudanya Merkezi Koordinatları
  const initialRegion = {
    latitude: 40.3752,
    longitude: 28.8825,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      // Çökme sebebi: Binlerce şikayetin aynı anda haritaya yüklenmeye çalışılması.
      // Çözüm: Sadece en güncel 50 şikayeti çekerek haritayı rahatlatıyoruz.
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Şikayet')
        .order('eklenme_tarihi', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Sadece geçerli lokasyonu olanları filtrele
      const withLocation = data.filter(d => {
        const loc = d.detaylar?.location;
        if (!loc) return false;
        
        const lat = parseFloat(loc.latitude);
        const lng = parseFloat(loc.longitude);
        
        // Geçersiz veya sınır dışı (hatalı yazılmış) koordinatlar Android haritasını direkt çökertir.
        return !isNaN(lat) && !isNaN(lng) && 
               lat >= -90 && lat <= 90 && 
               lng >= -180 && lng <= 180;
      });
      setComplaints(withLocation);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <MapView 
        style={styles.map} 
        initialRegion={initialRegion}
        showsUserLocation={false}
        toolbarEnabled={false}
      >
        {complaints.map(c => {
          const loc = c.detaylar.location;
          return (
            <Marker
              key={c.id}
              coordinate={{ 
                latitude: parseFloat(loc.latitude), 
                longitude: parseFloat(loc.longitude) 
              }}
              pinColor={theme.primary}
              title={c.detaylar?.konu || 'Şikayet'}
              description={`Atanan: ${c.detaylar?.assigned_to || 'Yok'} | Durum: ${c.detaylar?.status || 'Bilinmiyor'}`}
            />
          );
        })}
      </MapView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.background,
  },
  map: {
    flex: 1,
  }
});
