import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

export default function EvrakSorgulamaScreen({ navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [searchEvrakNo, setSearchEvrakNo] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState('idle'); // idle, found, not_found

  const handleSearchEvrak = async () => {
    if (!searchEvrakNo.trim()) {
      Alert.alert('Hata', 'Lütfen bir evrak numarası girin.');
      return;
    }

    setIsSearching(true);
    setSearchStatus('idle');
    setSearchResult(null);

    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .ilike('seri_no', `%${searchEvrakNo.trim()}%`)
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          setSearchStatus('not_found');
        } else {
          console.error(error);
          Alert.alert('Hata', 'Arama sırasında bir hata oluştu.');
        }
      } else if (data) {
        setSearchResult(data);
        setSearchStatus('found');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Hata', 'Sorgulama yapılamadı.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={28} color="#103d7d" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Evrak Sorgulama</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <Text style={styles.label}>Evrak / Seri Numarası</Text>
            <View style={styles.searchRow}>
              <TextInput
                style={styles.input}
                placeholder="Örn: 2026/000123"
                value={searchEvrakNo}
                onChangeText={setSearchEvrakNo}
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.searchBtn} onPress={handleSearchEvrak} disabled={isSearching}>
                {isSearching ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <MaterialCommunityIcons name="magnify" size={24} color="#fff" />
                )}
              </TouchableOpacity>
            </View>

            {searchStatus === 'not_found' && (
              <View style={styles.errorBox}>
                <MaterialCommunityIcons name="file-hidden" size={32} color="#dc2626" />
                <Text style={styles.errorText}>Eşleşen evrak bulunamadı.</Text>
              </View>
            )}

            {searchStatus === 'found' && searchResult && (
              <View style={styles.resultBox}>
                <View style={styles.resultHeader}>
                  <MaterialCommunityIcons name="file-check-outline" size={24} color="#16a34a" />
                  <Text style={styles.resultTitle}>Evrak Bulundu</Text>
                </View>
                
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Tür:</Text>
                  <Text style={styles.infoValue}>{searchResult.turu || 'Belirtilmemiş'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Evrak No:</Text>
                  <Text style={styles.infoValue}>{searchResult.seri_no}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Tarih:</Text>
                  <Text style={styles.infoValue}>{searchResult.tarih}</Text>
                </View>

                {searchResult.pdf_uri ? (
                  <TouchableOpacity 
                    style={styles.pdfBtn}
                    onPress={() => navigation.navigate('PDFGoruntuleme', { dosyaUri: searchResult.pdf_uri })}
                  >
                    <MaterialCommunityIcons name="file-pdf-box" size={24} color="#fff" />
                    <Text style={styles.pdfBtnText}>PDF'i Görüntüle</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.noPdfText}>Bu evrak için oluşturulmuş PDF belgesi bulunmuyor.</Text>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    height: 50,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchBtn: {
    width: 50,
    height: 50,
    backgroundColor: theme.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    marginTop: 8,
    color: '#dc2626',
    fontWeight: '600',
    fontSize: 16,
  },
  resultBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#16a34a',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    flex: 1,
    fontSize: 15,
    color: '#15803d',
    fontWeight: '600',
  },
  infoValue: {
    flex: 2,
    fontSize: 15,
    color: '#14532d',
    fontWeight: '700',
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  pdfBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  noPdfText: {
    marginTop: 16,
    color: '#b45309',
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  }
});
