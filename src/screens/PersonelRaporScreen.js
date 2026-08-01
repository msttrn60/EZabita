import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, Modal, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';
import { uploadFileToSupabase } from '../utils/storageHelper';

export default function PersonelRaporScreen({ navigation, route, user }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const currentUser = user || route.params?.user;
  
  const [raporlar, setRaporlar] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [showCalendar, setShowCalendar] = useState(null);
  
  const [form, setForm] = useState({ 
    username: currentUser?.username || '', 
    baslangic: '', 
    bitis: '', 
    gun: '', 
    aciklama: '',
    file: null
  });

  const [usersList, setUsersList] = useState([]);
  const [showUserSelect, setShowUserSelect] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchRaporlar();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.from('users').select('*');
      if (!error && data) {
        setUsersList(data.filter(u => u.active !== false && u.is_active !== false).sort((a,b) => (a.first_name || '').localeCompare(b.first_name || '')));
      }
    } catch (e) {}
  };

  const fetchRaporlar = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('personel_izinleri')
        .select('*')
        .ilike('aciklama', '[Sağlık Raporu]%')
        .order('olusturma_tarihi', { ascending: false });
        
      if (error) throw error;
      setRaporlar(data || []);
    } catch (e) {
      Alert.alert('Hata', 'Raporlar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (form.baslangic && form.bitis) {
      const basParts = form.baslangic.split('.');
      const bitParts = form.bitis.split('.');
      if (basParts.length === 3 && bitParts.length === 3) {
        const basDate = new Date(basParts[2], basParts[1] - 1, basParts[0]);
        const bitDate = new Date(bitParts[2], bitParts[1] - 1, bitParts[0]);
        
        if (bitDate >= basDate) {
          const diffTime = Math.abs(bitDate - basDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

          setForm(prev => {
            if (prev.gun !== diffDays.toString()) {
              return { ...prev, gun: diffDays.toString() };
            }
            return prev;
          });
        } else {
          // Bitiş tarihi başlangıçtan küçükse
          setForm(prev => ({ ...prev, bitis: '', gun: '' }));
          Alert.alert('Hatalı Tarih', 'Rapor bitiş tarihi, başlangıç tarihinden önce olamaz.');
        }
      }
    }
  }, [form.baslangic, form.bitis]);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setForm(prev => ({ ...prev, file: asset }));
      }
    } catch (err) {
      Alert.alert('Hata', 'Belge seçilirken bir sorun oluştu.');
    }
  };

  const handleCreateRapor = async () => {
    if (!form.username || !form.baslangic || !form.bitis || !form.gun) {
      Alert.alert('Eksik Bilgi', 'Lütfen personel, tarih ve gün bilgilerini eksiksiz doldurun.');
      return;
    }

    setSubmitLoading(true);

    try {
      let fileUrl = null;

      if (form.file) {
        const fileName = `raporlar/${form.username}_${Date.now()}_${form.file.name}`;
        fileUrl = await uploadFileToSupabase('tutanaklar', fileName, form.file.uri, form.file.mimeType);
      }

      const parseDateForDB = (dateStr) => {
        if (!dateStr) return null;
        const parts = dateStr.split('.');
        if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
        return dateStr;
      };

      // Dönüş tarihini hesapla (Bitiş tarihinden 1 gün sonra)
      const bitParts = form.bitis.split('.');
      const bitDateObj = new Date(bitParts[2], bitParts[1] - 1, bitParts[0]);
      bitDateObj.setDate(bitDateObj.getDate() + 1);
      const donusFormatted = `${bitDateObj.getDate().toString().padStart(2, '0')}.${(bitDateObj.getMonth() + 1).toString().padStart(2, '0')}.${bitDateObj.getFullYear()}`;

      let finalAciklama = `[Sağlık Raporu] ${form.aciklama}`.trim();
      if (fileUrl) {
        finalAciklama += `\nBelge: ${fileUrl}`;
      }

      const { error: insertError } = await supabase.from('personel_izinleri').insert([{
        username: form.username,
        baslangic_tarihi: parseDateForDB(form.baslangic),
        bitis_tarihi: parseDateForDB(form.bitis),
        donus_tarihi: parseDateForDB(donusFormatted),
        kullanilan_gun_sayisi: parseInt(form.gun),
        aciklama: finalAciklama,
        status: 'Onaylandı', // Rapor doğrudan işlenir
        onaylayan_kullanici: currentUser.username
      }]);

      if (insertError) throw insertError;

      // İlgili personeli izinde/raporlu olarak güncelle
      const { error: updateError } = await supabase.from('users').update({
        izinde_mi: true
      }).eq('username', form.username);

      if (updateError) throw updateError;

      Alert.alert('Başarılı', 'Rapor sisteme kaydedildi.');
      setModalVisible(false);
      setForm({ username: currentUser?.username || '', baslangic: '', bitis: '', gun: '', aciklama: '', file: null });
      fetchRaporlar();

    } catch (e) {
      Alert.alert('Hata', 'Rapor kaydedilemedi: ' + e.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    let belgeUrl = null;
    let aciklamaText = item.aciklama || '';
    
    if (aciklamaText.includes('Belge: ')) {
      const parts = aciklamaText.split('Belge: ');
      aciklamaText = parts[0].trim();
      belgeUrl = parts[1].trim();
    }

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.username} - {item.kullanilan_gun_sayisi} Gün Rapor</Text>
          <View style={[styles.statusBadge, styles.statusSuccess]}>
            <Text style={[styles.statusText, styles.statusTextSuccess]}>Kayıtlı</Text>
          </View>
        </View>
        <Text style={styles.cardDetail}>Başlangıç: {item.baslangic_tarihi}</Text>
        <Text style={styles.cardDetail}>Bitiş: {item.bitis_tarihi}</Text>
        {aciklamaText ? <Text style={styles.cardDesc}>{aciklamaText}</Text> : null}
        
        {belgeUrl && (
          <Pressable style={styles.docBtn} onPress={() => Alert.alert('Belge URL (Tıkla kopyala)', belgeUrl)}>
            <MaterialCommunityIcons name="file-document-outline" size={16} color={theme.primary} />
            <Text style={[styles.docBtnText, {color: theme.primary}]}>Belge Linkini Gör</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const getSelectedUserName = () => {
    const usr = usersList.find(u => u.username === form.username);
    return usr ? `${usr.first_name || usr.firstName} ${usr.last_name || usr.lastName}` : form.username;
  };

  const getMinDateForBitis = () => {
    if (showCalendar === 'bitis' && form.baslangic) {
      const parts = form.baslangic.split('.');
      if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }
    return undefined;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Rapor İşlemleri</Text>
        <Pressable onPress={() => setModalVisible(true)} style={styles.addButton}>
          <MaterialCommunityIcons name="plus" size={24} color={theme.headerText} />
        </Pressable>
      </View>

      <FlatList
        data={raporlar}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={fetchRaporlar}
        ListEmptyComponent={<Text style={styles.emptyText}>Kayıtlı rapor bulunamadı.</Text>}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Rapor Ekle</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={{ marginTop: 10 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Personel Seçimi</Text>
                <Pressable style={styles.pickerBox} onPress={() => setShowUserSelect(true)}>
                  <Text style={[styles.pickerBoxText, !form.username && {color: theme.textSecondary}]}>
                    {form.username ? getSelectedUserName() : 'Personel Seçiniz'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={20} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Rapor Başlangıç Tarihi</Text>
                <View style={styles.dateInputRow}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={form.baslangic} onChangeText={t => setForm({...form, baslangic: t})} placeholder="Örn: 10.07.2026" />
                  <Pressable style={styles.calendarIcon} onPress={() => setShowCalendar('baslangic')}>
                    <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Rapor Bitiş Tarihi</Text>
                <View style={styles.dateInputRow}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={form.bitis} onChangeText={t => setForm({...form, bitis: t})} placeholder="Örn: 15.07.2026" />
                  <Pressable style={styles.calendarIcon} onPress={() => setShowCalendar('bitis')}>
                    <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Rapor Süresi (Gün)</Text>
                <TextInput style={[styles.input, { backgroundColor: theme.border }]} value={form.gun} editable={false} placeholder="Otomatik hesaplanır" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Belge (PDF/Resim)</Text>
                <Pressable style={styles.uploadBtn} onPress={handlePickDocument}>
                  <MaterialCommunityIcons name="cloud-upload-outline" size={24} color={theme.primary} />
                  <Text style={styles.uploadBtnText}>
                    {form.file ? form.file.name : 'Dosya Seç (İsteğe Bağlı)'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Ek Açıklama (İsteğe Bağlı)</Text>
                <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} multiline value={form.aciklama} onChangeText={t => setForm({...form, aciklama: t})} />
              </View>
            </ScrollView>

            <Pressable style={styles.saveBtn} onPress={handleCreateRapor} disabled={submitLoading}>
              {submitLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Raporu Kaydet</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={showUserSelect} animationType="fade" transparent onRequestClose={() => setShowUserSelect(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowUserSelect(false)}>
          <View style={[styles.modalBox, { maxHeight: '60%' }]}>
            <Text style={styles.modalTitle}>Personel Seç</Text>
            <FlatList
              data={usersList}
              keyExtractor={item => item.username}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.userOption}
                  onPress={() => {
                    setForm(prev => ({...prev, username: item.username}));
                    setShowUserSelect(false);
                  }}
                >
                  <Text style={styles.userOptionText}>{item.first_name || item.firstName} {item.last_name || item.lastName} ({item.rank})</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </Pressable>
      </Modal>

      <Modal visible={!!showCalendar} animationType="fade" transparent onRequestClose={() => setShowCalendar(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowCalendar(null)}>
          <View style={[styles.modalBox, { padding: 0, overflow: 'hidden' }]}>
            <Calendar
              minDate={getMinDateForBitis()}
              onDayPress={(day) => {
                const [year, month, d] = day.dateString.split('-');
                const formatted = `${d}.${month}.${year}`;
                setForm(prev => ({ ...prev, [showCalendar]: formatted }));
                setShowCalendar(null);
              }}
              theme={{
                todayTextColor: theme.primary,
                arrowColor: theme.primary,
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.headerBackground, paddingVertical: 16, paddingHorizontal: 20, paddingTop: 40 },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: theme.headerText },
  addButton: { padding: 4 },
  listContent: { padding: 16 },
  emptyText: { textAlign: 'center', color: theme.textSecondary, marginTop: 20 },
  
  card: { backgroundColor: theme.surface, borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: theme.text },
  cardDetail: { fontSize: 14, color: theme.textSecondary, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: theme.textSecondary, fontStyle: 'italic', marginTop: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: 'bold' },
  statusSuccess: { backgroundColor: '#d1fae5' },
  statusTextSuccess: { color: '#059669' },
  docBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 12, padding: 8, backgroundColor: theme.background, borderRadius: 8, alignSelf: 'flex-start', borderWidth: 1, borderColor: theme.border },
  docBtnText: { fontSize: 12, fontWeight: 'bold', marginLeft: 4 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: theme.surface, borderRadius: 16, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text, marginBottom: 12 },
  
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, color: theme.textSecondary, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 12, color: theme.text, backgroundColor: theme.background },
  dateInputRow: { flexDirection: 'row', alignItems: 'center' },
  calendarIcon: { padding: 12, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, marginLeft: 8 },
  
  pickerBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 12, backgroundColor: theme.background },
  pickerBoxText: { fontSize: 14, color: theme.text },

  uploadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.primary, borderStyle: 'dashed', borderRadius: 8, padding: 16, backgroundColor: theme.primary + '10' },
  uploadBtnText: { color: theme.primary, marginLeft: 8, fontWeight: 'bold' },

  saveBtn: { backgroundColor: theme.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 10, flexDirection: 'row', justifyContent: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  userOption: { paddingVertical: 14, borderBottomWidth: 1, borderColor: theme.border },
  userOptionText: { fontSize: 15, color: theme.text }
});
