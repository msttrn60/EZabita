import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator, Dimensions } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { supabase } from '../config/supabase';

export default function SikayetHaritaScreen() {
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
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Şikayet');

      if (error) throw error;

      // Sadece lokasyonu olanları filtrele
      const withLocation = data.filter(d => d.detaylar?.location?.latitude && d.detaylar?.location?.longitude);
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
        <ActivityIndicator size="large" color="#103d7d" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <MapView 
        style={styles.map} 
        initialRegion={initialRegion}
        showsUserLocation={true}
        toolbarEnabled={false}
      >
        {complaints.map(c => {
          const loc = c.detaylar.location;
          return (
            <Marker
              key={c.id}
              coordinate={{ latitude: loc.latitude, longitude: loc.longitude }}
              pinColor="#103d7d" // Hepsi için aynı standart pin rengi (İsteğe göre mavi yapıldı)
            >
              <Callout>
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle}>{c.detaylar?.konu || 'Şikayet'}</Text>
                  <Text style={styles.calloutText}>Atanan: {c.detaylar?.assigned_to}</Text>
                  <Text style={styles.calloutText}>Durum: {c.detaylar?.status}</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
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
    color: '#103d7d'
  },
  calloutText: {
    fontSize: 12,
    color: '#334155'
  }
});
