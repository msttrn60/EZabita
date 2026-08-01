import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function SendNotificationScreen({ navigation, currentUser }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert('Hata', 'Lütfen başlık ve mesaj girin.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('tutanaklar').insert([{
        turu: 'Bildirim',
        seri_no: `BLD-${Date.now()}`,
        tarih: new Date().toLocaleDateString('tr-TR'),
        detaylar: {
          baslik: title.trim(),
          mesaj: message.trim(),
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          gonderen: currentUser?.username || 'Sistem',
          gonderen_adi: `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim()
        }
      }]);

      if (error) throw error;

      Alert.alert('Başarılı', 'Bildirim tüm kullanıcılara gönderildi.', [
        { text: 'Tamam', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Bildirim gönderilemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Bildirim Gönder</Text>
        <Text style={styles.subtitle}>Tüm kullanıcılara sistem içi bildirim gönderin.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Bildirim Başlığı</Text>
        <TextInput
          style={styles.input}
          placeholder="Örn: Önemli Duyuru"
          value={title}
          onChangeText={setTitle}
        />
        <Text style={styles.label}>Mesaj İçeriği</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Tüm personelin dikkatine..."
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
        <Pressable style={styles.button} onPress={handleSend} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialCommunityIcons name="send" size={20} color="#fff" />
              <Text style={styles.buttonText}> Gönder</Text>
            </>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  header: { marginBottom: 20, marginTop: 10 },
  title: { fontSize: getFontSize(24), fontWeight: 'bold', color: '#103d7d' },
  subtitle: { fontSize: getFontSize(14), color: '#666', marginTop: 5 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  label: { fontSize: getFontSize(14), fontWeight: '600', color: '#333', marginBottom: 8, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: getFontSize(14), backgroundColor: '#f9f9f9', color: '#333' },
  textArea: { minHeight: 120 },
  button: { backgroundColor: '#103d7d', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 20, flexDirection: 'row', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: getFontSize(16), fontWeight: 'bold' }
});
