import React, { useEffect, useState, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator, Dimensions } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { supabase } from '../config/supabase';

export default function CanliTakipScreen() {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef(null);

  // Mudanya Merkezi Koordinatları
  const initialRegion = {
    latitude: 40.3752,
    longitude: 28.8825,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 15000); // 15 saniyede bir güncelle
    return () => clearInterval(interval);
  }, []);

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Location');

      if (error) throw error;
      setLocations(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && locations.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#103d7d" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <MapView 
        ref={mapRef}
        style={styles.map} 
        initialRegion={initialRegion}
        showsUserLocation={true}
        toolbarEnabled={false}
      >
        {locations.map(locData => {
          const det = locData.detaylar || {};
          if (!det.latitude || !det.longitude) return null;

          // Son 5 dakika içindeyse yeşil (aktif), değilse gri (pasif)
          const lastActive = new Date(det.last_active).getTime();
          const now = Date.now();
          const diffMinutes = (now - lastActive) / 1000 / 60;
          const isActive = diffMinutes <= 5;
          const pinColor = isActive ? '#16a34a' : '#94a3b8';

          return (
            <Marker
              key={locData.id}
              coordinate={{ latitude: det.latitude, longitude: det.longitude }}
              pinColor={pinColor}
              title={locData.adi_soyadi}
              description={`Durum: ${isActive ? 'Çevrimiçi' : 'Çevrimdışı'} | Son: ${new Date(det.last_active).toLocaleTimeString('tr-TR')}`}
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
    backgroundColor: theme.surface
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  callout: {
    padding: 10,
    width: 200,
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 5,
    color: theme.primary
  },
  calloutText: {
    fontSize: 12,
    color: '#334155'
  }
});
