import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';

export default function BolgeTelsizYonetimiScreen({ navigation, route }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState(null);

  const [bolgeler, setBolgeler] = useState([]);
  const [newBolge, setNewBolge] = useState('');

  const [telsizKodlari, setTelsizKodlari] = useState([]);
  const [newTelsiz, setNewTelsiz] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'SistemAyarlari')
        .eq('seri_no', 'BOLGE_TELSIZ')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 is no rows found

      if (data) {
        setSettingsId(data.id);
        setBolgeler(data.detaylar?.bolgeler || []);
        setTelsizKodlari(data.detaylar?.telsizKodlari || []);
      }
    } catch (e) {
      Alert.alert('Hata', 'Ayarlar yüklenirken bir hata oluştu: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (updatedBolgeler, updatedTelsizler) => {
    setSaving(true);
    try {
      const payload = {
        turu: 'SistemAyarlari',
        tarih: new Date().toLocaleDateString('tr-TR'),
        seri_no: 'BOLGE_TELSIZ',
        detaylar: {
          bolgeler: updatedBolgeler,
          telsizKodlari: updatedTelsizler
        }
      };

      if (settingsId) {
        const { error } = await supabase.from('tutanaklar').update(payload).eq('id', settingsId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('tutanaklar').insert([payload]).select();
        if (error) throw error;
        if (data && data[0]) setSettingsId(data[0].id);
      }
      
      setBolgeler(updatedBolgeler);
      setTelsizKodlari(updatedTelsizler);
    } catch (e) {
      Alert.alert('Hata', 'Kayıt başarısız: ' + e.message);
      fetchSettings();
    } finally {
      setSaving(false);
    }
  };

  const addBolge = () => {
    const val = newBolge.trim();
    if (!val) return;
    if (bolgeler.includes(val)) {
      Alert.alert('Hata', 'Bu bölge zaten ekli.');
      return;
    }
    const updated = [...bolgeler, val];
    setNewBolge('');
    handleSave(updated, telsizKodlari);
  };

  const removeBolge = (item) => {
    Alert.alert('Emin misiniz?', `"${item}" bölgesini silmek istediğinize emin misiniz?`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => {
        const updated = bolgeler.filter(b => b !== item);
        handleSave(updated, telsizKodlari);
      }}
    ]);
  };

  const addTelsiz = () => {
    const val = newTelsiz.trim();
    if (!val) return;
    if (telsizKodlari.includes(val)) {
      Alert.alert('Hata', 'Bu telsiz kodu zaten ekli.');
      return;
    }
    const updated = [...telsizKodlari, val];
    setNewTelsiz('');
    handleSave(bolgeler, updated);
  };

  const removeTelsiz = (item) => {
    Alert.alert('Emin misiniz?', `"${item}" telsiz kodunu silmek istediğinize emin misiniz?`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => {
        const updated = telsizKodlari.filter(t => t !== item);
        handleSave(bolgeler, updated);
      }}
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Bölge ve Telsiz Yönetimi</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.infoText}>Günlük çalışma (yoklama) ekranında kullanılacak bölgeleri ve telsiz kodlarını buradan ekleyip silebilirsiniz.</Text>

          {/* BÖLGELER */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="map-marker-radius" size={24} color={theme.primary} />
              <Text style={styles.sectionTitle}>Çalışma Bölgeleri</Text>
            </View>
            
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Yeni Bölge Adı (Örn: Çarşı)"
                placeholderTextColor={theme.textSecondary}
                value={newBolge}
                onChangeText={setNewBolge}
              />
              <Pressable style={styles.addBtn} onPress={addBolge} disabled={saving}>
                <MaterialCommunityIcons name="plus" size={24} color="#fff" />
              </Pressable>
            </View>

            <View style={styles.chipContainer}>
              {bolgeler.length === 0 && <Text style={styles.emptyText}>Henüz bölge eklenmemiş.</Text>}
              {bolgeler.map((b, i) => (
                <View key={i} style={styles.chip}>
                  <Text style={styles.chipText}>{b}</Text>
                  <Pressable onPress={() => removeBolge(b)} style={styles.chipDelete}>
                    <MaterialCommunityIcons name="close" size={16} color="#ef4444" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          {/* TELSİZ KODLARI */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="radio-handheld" size={24} color={theme.primary} />
              <Text style={styles.sectionTitle}>Telsiz Kodları</Text>
            </View>
            
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Yeni Telsiz Kodu (Örn: 4510)"
                placeholderTextColor={theme.textSecondary}
                value={newTelsiz}
                onChangeText={setNewTelsiz}
                keyboardType="numeric"
              />
              <Pressable style={styles.addBtn} onPress={addTelsiz} disabled={saving}>
                <MaterialCommunityIcons name="plus" size={24} color="#fff" />
              </Pressable>
            </View>

            <View style={styles.chipContainer}>
              {telsizKodlari.length === 0 && <Text style={styles.emptyText}>Henüz telsiz kodu eklenmemiş.</Text>}
              {telsizKodlari.map((t, i) => (
                <View key={i} style={styles.chip}>
                  <Text style={styles.chipText}>{t}</Text>
                  <Pressable onPress={() => removeTelsiz(t)} style={styles.chipDelete}>
                    <MaterialCommunityIcons name="close" size={16} color="#ef4444" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.headerBackground, paddingVertical: 16, paddingHorizontal: 20, paddingTop: 40, elevation: 4 },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: theme.headerText },
  content: { padding: 16, paddingBottom: 40 },
  infoText: { fontSize: 14, color: theme.textSecondary, marginBottom: 20, fontStyle: 'italic', lineHeight: 20 },
  section: { backgroundColor: theme.surface, borderRadius: 12, padding: 16, marginBottom: 20, elevation: 2, borderWidth: 1, borderColor: theme.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text, marginLeft: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  input: { flex: 1, backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, color: theme.text, fontSize: 16 },
  addBtn: { backgroundColor: theme.primary, width: 48, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderWidth: 1, borderColor: theme.border, borderRadius: 20, paddingLeft: 12, paddingRight: 4, paddingVertical: 6 },
  chipText: { fontSize: 14, color: theme.text, fontWeight: '500', marginRight: 4 },
  chipDelete: { padding: 4, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0', borderRadius: 12 },
  emptyText: { color: theme.textSecondary, fontStyle: 'italic', fontSize: 14 }
});
