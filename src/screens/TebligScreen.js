import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { 
  SafeAreaView, StyleSheet, Text, View, ScrollView, 
  Pressable, ActivityIndicator, Alert, Modal, TextInput 
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getFontSize } from '../utils/responsive';
import { supabase } from '../config/supabase';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import ChoiceDropdown from '../components/ChoiceDropdown';
import { uploadFileToSupabase } from '../utils/storageHelper';

export default function TebligScreen({ user, route, navigation }) {
  // Ensure we get the user from either props or route params
  const currentUser = user || route?.params?.user;
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  
  const [loading, setLoading] = useState(true);
  const [tebligler, setTebligler] = useState([]);
  
  // Ekleme Modalı State
  const [modalVisible, setModalVisible] = useState(false);
  const [baslik, setBaslik] = useState('');
  const [hedefKitle, setHedefKitle] = useState('Tümü'); // Tümü, Yöneticiler, Bireysel
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [dosyaUri, setDosyaUri] = useState(null);
  const [dosyaAdi, setDosyaAdi] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Okuyanları Görme Modalı
  const [readersModalVisible, setReadersModalVisible] = useState(false);
  const [currentReaders, setCurrentReaders] = useState([]);

  useEffect(() => {
    fetchTebligler();
    if (currentUser?.admin) {
      fetchAllUsers();
    }
  }, []);

  const fetchAllUsers = async () => {
    try {
      const { data, error } = await supabase.from('users').select('username, first_name, last_name, rank');
      if (data) setAllUsers(data);
    } catch (e) {
      console.log('Kullanıcılar alınamadı');
    }
  };

  const fetchTebligler = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'Tebliğ')
        .order('eklenme_tarihi', { ascending: false });

      if (error) throw error;

      // Filtreleme: Adminler hepsini görür (veya kendilerine hitap edenleri)
      // Normal kullanıcılar: Hedef kitle 'Tümü' ise, 'Yöneticiler' ise (sadece yöneticiler), 
      // 'Bireysel' ise array içinde username'i geçiyorsa.
      const filteredData = data.filter(item => {
        if (currentUser?.admin) return true; // Yöneticiler her tebliği görüp kontrol edebilir (kimlerin okuduğuna bakmak için)
        
        const hk = item.detaylar?.hedefKitle;
        const hkArr = item.detaylar?.hedefKullanicilar || [];
        
        if (hk === 'Tümü') return true;
        if (hk === 'Yöneticiler' && currentUser?.admin) return true;
        if (hk === 'Bireysel' && hkArr.includes(currentUser?.username)) return true;
        
        return false;
      });

      setTebligler(filteredData);
    } catch (e) {
      Alert.alert('Hata', 'Tebliğ evrakları yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        
        // 5MB Limit Check
        if (file.size && file.size > 10 * 1024 * 1024) {
          Alert.alert('Uyarı', 'Seçilen dosya boyutu 10 MB limitini aşıyor. Lütfen daha küçük bir dosya seçin.');
          return;
        }

        setDosyaUri(file.uri);
        setDosyaAdi(file.name);
      }
    } catch (err) {
      console.log('Dosya seçme hatası:', err);
    }
  };

  const handleCreate = async () => {
    if (!baslik.trim()) return Alert.alert('Uyarı', 'Başlık zorunludur.');
    if (!dosyaUri) return Alert.alert('Uyarı', 'Lütfen bir belge yükleyin.');
    if (hedefKitle === 'Bireysel' && selectedUsers.length === 0) return Alert.alert('Uyarı', 'Lütfen hedef kullanıcıları seçin.');

    setIsSubmitting(true);
    try {
      // Mime type tahmini
      let ext = dosyaAdi.split('.').pop().toLowerCase();
      let mimeType = 'application/octet-stream';
      if (ext === 'pdf') mimeType = 'application/pdf';
      else if (['jpg', 'jpeg'].includes(ext)) mimeType = 'image/jpeg';
      else if (ext === 'png') mimeType = 'image/png';
      else if (['doc', 'docx'].includes(ext)) mimeType = 'application/msword';
      else if (['xls', 'xlsx'].includes(ext)) mimeType = 'application/vnd.ms-excel';

      // Supabase Storage'a Yükle
      const uniqueFileName = `teblig_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const dataUri = await uploadFileToSupabase('tutanaklar', uniqueFileName, dosyaUri, mimeType);

      const detaylar = {
        baslik: baslik.trim(),
        hedefKitle,
        hedefKullanicilar: selectedUsers,
        dosyaAdi,
        dosyaUrl: dataUri,
        okuyanlar: [],
      };

      const { error } = await supabase.from('tutanaklar').insert([{
        turu: 'Tebliğ',
        seri_no: `TB-${Date.now()}`,
        yazan_kullanici: currentUser?.username,
        detaylar,
        tarih: new Date().toLocaleDateString('tr-TR')
      }]);

      if (error) throw error;

      // Bildirim Gönder
      let alici = null;
      if (hedefKitle === 'Yöneticiler') alici = 'Yöneticiler';
      else if (hedefKitle === 'Bireysel') alici = selectedUsers; // Array
      
      await supabase.from('tutanaklar').insert([{
        turu: 'Bildirim',
        seri_no: `BL-${Date.now()}`,
        yazan_kullanici: currentUser?.username,
        detaylar: {
          baslik: 'Yeni Tebliğ Edildi',
          mesaj: `Tarafınıza yeni bir evrak tebliğ edilmiştir: ${baslik.trim()}`,
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          gonderen: currentUser?.username,
          okuyanlar: [],
          alici_kullanici: alici
        }
      }]);

      Alert.alert('Başarılı', 'Evrak başarıyla tebliğ edildi.');
      setModalVisible(false);
      resetForm();
      fetchTebligler();

    } catch (err) {
      console.log('Tebliğ ekleme hatası:', err);
      Alert.alert('Hata', 'Hata detayı: ' + (err.message || 'Bilinmeyen Hata'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setBaslik('');
    setHedefKitle('Tümü');
    setSelectedUsers([]);
    setDosyaUri(null);
    setDosyaAdi('');
  };

  const toggleUserSelect = (username) => {
    if (selectedUsers.includes(username)) {
      setSelectedUsers(selectedUsers.filter(u => u !== username));
    } else {
      setSelectedUsers([...selectedUsers, username]);
    }
  };

  const handleOpenDocument = async (item) => {
    const d = item.detaylar;
    if (!d || !d.dosyaUrl) return Alert.alert('Hata', 'Dosya bulunamadı.');

    // Eğer kullanıcı daha önce okumadıysa ve yönetici değilse (ya da yönetici de kendi adına tebliğ edildiyse), okundu olarak işaretle
    const hasRead = d.okuyanlar?.some(u => u.username === currentUser?.username);
    
    // Yalnızca hedef kitlenin içindeyse okundu yap (Örneğin Admin kendisi yüklediyse ve hedef kitlesi Tümüyse okudu saysın, ama değilse saymasın)
    let isTarget = false;
    if (d.hedefKitle === 'Tümü') isTarget = true;
    if (d.hedefKitle === 'Yöneticiler' && currentUser?.admin) isTarget = true;
    if (d.hedefKitle === 'Bireysel' && d.hedefKullanicilar?.includes(currentUser?.username)) isTarget = true;

    if (!hasRead && isTarget) {
      try {
        const newOkuyanlar = [...(d.okuyanlar || []), { 
          username: currentUser?.username, 
          adSoyad: `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim(),
          tarih: new Date().toISOString() 
        }];
        
        await supabase.from('tutanaklar').update({
          detaylar: { ...d, okuyanlar: newOkuyanlar }
        }).eq('id', item.id);
        
        // Lokal state'i de güncelle
        setTebligler(prev => prev.map(p => {
          if (p.id === item.id) {
            return { ...p, detaylar: { ...p.detaylar, okuyanlar: newOkuyanlar } };
          }
          return p;
        }));
      } catch (e) {
        console.log('Okundu işaretleme hatası:', e);
      }
    }

    // Dosyayı önizleme ekranına yönlendir
    const isImage = d.dosyaAdi?.toLowerCase().match(/\.(jpg|jpeg|png|gif)$/);
    const isPdf = d.dosyaAdi?.toLowerCase().endsWith('.pdf');
    
    if (isImage) {
      navigation.navigate('ResimGoruntuleme', {
        imageUrl: d.dosyaUrl,
        baslik: d.baslik,
        isTextDocument: false
      });
    } else if (isPdf) {
      navigation.navigate('PDFGoruntuleme', {
        dosyaUri: d.dosyaUrl,
        baslik: d.baslik,
        dosyaAdi: d.dosyaAdi
      });
    } else {
      // Word/Excel/vs. için indirme uyarısı veya expo-intent-launcher (uygulama destekliyorsa)
      Alert.alert('Bilgi', 'Bu dosya türü cihazınızın uygulamalarıyla açılacaktır.');
    }
  };

  const renderTebligItem = (item) => {
    const d = item.detaylar || {};
    const hasRead = d.okuyanlar?.some(u => u.username === currentUser?.username);
    
    let isTarget = false;
    if (d.hedefKitle === 'Tümü') isTarget = true;
    if (d.hedefKitle === 'Yöneticiler' && currentUser?.admin) isTarget = true;
    if (d.hedefKitle === 'Bireysel' && d.hedefKullanicilar?.includes(currentUser?.username)) isTarget = true;

    // Yükleyen kişi admin ise hepsi için "Tebliğ Edilenler" görebilir
    const isOwnerOrAdmin = currentUser?.admin;

    return (
      <View key={item.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{d.baslik}</Text>
            <Text style={styles.cardSubtitle}>Yükleyen: {item.yazan_kullanici} | Tarih: {new Date(item.eklenme_tarihi).toLocaleDateString('tr-TR')}</Text>
            <Text style={styles.cardSubtitle}>Hedef: {d.hedefKitle === 'Bireysel' ? 'Seçili Kişiler' : d.hedefKitle}</Text>
          </View>
          {isTarget && (
            <View style={[styles.statusBadge, { backgroundColor: hasRead ? '#dcfce7' : '#fee2e2' }]}>
              <MaterialCommunityIcons name={hasRead ? 'check-all' : 'eye-off'} size={16} color={hasRead ? '#16a34a' : '#ef4444'} />
              <Text style={[styles.statusText, { color: hasRead ? '#16a34a' : '#ef4444' }]}>
                {hasRead ? 'Tebliğ Alındı' : 'Okunmadı'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.cardActions}>
          <Pressable style={[styles.actionBtn, { backgroundColor: theme.primary }]} onPress={() => handleOpenDocument(item)}>
            <MaterialCommunityIcons name="folder-open" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Belgeyi Aç / İndir</Text>
          </Pressable>

          {isOwnerOrAdmin && (
            <Pressable 
              style={[styles.actionBtn, { backgroundColor: '#475569', marginLeft: 8 }]} 
              onPress={() => {
                setCurrentReaders(d.okuyanlar || []);
                setReadersModalVisible(true);
              }}
            >
              <MaterialCommunityIcons name="format-list-checks" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Kimler Okudu?</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Tebliğ Evrakları</Text>
          <Text style={styles.subtitle}>Tebliğ edilen resmi evrakları ve duyuruları görüntüleyin.</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
        ) : tebligler.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-document-outline" size={64} color="#94a3b8" />
            <Text style={styles.emptyTitle}>Henüz tebliğ evrakı bulunmuyor</Text>
            <Text style={styles.emptySubtitle}>Tebligat süreci başlayan evraklar burada yer alacaktır.</Text>
          </View>
        ) : (
          tebligler.map(renderTebligItem)
        )}
      </ScrollView>

      {/* FAB - Yöneticiler veya Yetkililer Yeni Tebliğ Ekleyebilir */}
      {(currentUser?.admin || currentUser?.permissions?.canSendTeblig) && (
        <Pressable style={[styles.fab, { backgroundColor: theme.primary }]} onPress={() => setModalVisible(true)}>
          <MaterialCommunityIcons name="plus" size={28} color="#fff" />
        </Pressable>
      )}

      {/* Tebliğ Ekleme Modalı */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Yeni Tebliğ Yükle</Text>
                <Pressable onPress={() => setModalVisible(false)}>
                  <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
                </Pressable>
              </View>

              <Text style={[styles.label, { color: theme.textSecondary }]}>Evrak Başlığı</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDarkMode ? '#1e293b' : '#fff', color: theme.text, borderColor: theme.border }]} 
                value={baslik}
                onChangeText={setBaslik}
                placeholder="Örn: 2026 Tatil Düzenlemesi"
                placeholderTextColor={theme.textSecondary}
              />

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>Hedef Kitle</Text>
              <ChoiceDropdown
                label=""
                value={hedefKitle}
                options={['Tümü', 'Yöneticiler', 'Bireysel']}
                onChange={setHedefKitle}
              />

              {hedefKitle === 'Bireysel' && (
                <ScrollView style={[styles.userListContainer, { borderColor: theme.border, backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc', maxHeight: 180 }]} nestedScrollEnabled={true}>
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 8 }]}>Kullanıcı Seç (Çoklu Seçim)</Text>
                  {allUsers.map(u => {
                    const isSelected = selectedUsers.includes(u.username);
                    return (
                      <Pressable 
                        key={u.username} 
                        style={styles.userListItem} 
                        onPress={() => toggleUserSelect(u.username)}
                      >
                        <MaterialCommunityIcons 
                          name={isSelected ? 'checkbox-marked' : 'checkbox-blank-outline'} 
                          size={24} 
                          color={isSelected ? theme.primary : theme.textSecondary} 
                        />
                        <Text style={[styles.userListItemText, { color: theme.text }]}>
                          {u.first_name} {u.last_name} ({u.username})
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 16 }]}>Belge Seç (PDF, Word, Excel, Resim)</Text>
              <Pressable style={[styles.uploadBox, { borderColor: theme.primary }]} onPress={pickDocument}>
                <MaterialCommunityIcons name={dosyaUri ? "file-check" : "upload"} size={32} color={theme.primary} />
                <Text style={[styles.uploadBoxText, { color: theme.primary }]}>
                  {dosyaAdi ? dosyaAdi : 'Dosya Seçmek İçin Tıklayın'}
                </Text>
              </Pressable>
              <Text style={{ fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 4 }}>Maksimum Boyut: 10 MB</Text>

              <Pressable 
                style={[styles.saveBtn, { backgroundColor: theme.primary, marginTop: 24, opacity: isSubmitting ? 0.7 : 1 }]} 
                onPress={handleCreate}
                disabled={isSubmitting}
              >
                {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Tebliğ Et</Text>}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Okuyanlar Listesi Modalı */}
      <Modal visible={readersModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, maxHeight: '70%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Tebliğ Edilenler</Text>
              <Pressable onPress={() => setReadersModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            
            {currentReaders.length === 0 ? (
              <Text style={{ color: theme.textSecondary, textAlign: 'center', padding: 20 }}>Henüz kimse tebliğ almamış (okumamış).</Text>
            ) : (
              <ScrollView>
                {currentReaders.map((r, i) => (
                  <View key={i} style={[styles.readerItem, { borderBottomColor: theme.border }]}>
                    <MaterialCommunityIcons name="check-circle" size={20} color="#16a34a" />
                    <View style={{ marginLeft: 12 }}>
                      <Text style={[styles.readerName, { color: theme.text }]}>{r.adSoyad || r.username}</Text>
                      <Text style={styles.readerTime}>{new Date(r.tarih).toLocaleString('tr-TR')}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  scrollContainer: { padding: 16, paddingBottom: 80 },
  header: { marginBottom: 20, paddingTop: 10 },
  title: { fontSize: getFontSize(24), fontWeight: '700', color: theme.primary },
  subtitle: { marginTop: 6, color: '#5d7a9c', fontSize: getFontSize(14) },
  
  card: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: '#64748b', marginBottom: 2 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: 'bold', marginLeft: 4 },
  cardActions: { flexDirection: 'row', marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 8 },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold', marginLeft: 6 },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: getFontSize(18), fontWeight: '600', color: '#64748b', marginTop: 16, textAlign: 'center' },
  emptySubtitle: { fontSize: getFontSize(14), color: '#94a3b8', marginTop: 8, textAlign: 'center', lineHeight: 20 },
  
  fab: { position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 5 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { borderRadius: 16, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  
  label: { fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
  
  userListContainer: { borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 12, maxHeight: 150 },
  userListItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  userListItemText: { marginLeft: 10, fontSize: 14 },
  
  uploadBox: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: 20, alignItems: 'center', backgroundColor: 'rgba(16, 61, 125, 0.05)' },
  uploadBoxText: { marginTop: 10, fontSize: 14, fontWeight: 'bold', textAlign: 'center' },
  
  saveBtn: { padding: 16, borderRadius: 8, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  
  readerItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  readerName: { fontSize: 15, fontWeight: '600' },
  readerTime: { fontSize: 12, color: '#64748b', marginTop: 2 }
});