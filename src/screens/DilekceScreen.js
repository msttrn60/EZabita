import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, FlatList, ActivityIndicator, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';
import { useFocusEffect } from '@react-navigation/native';

const DILEKCE_TURLERI = ['İzin Dilekçesi', 'Talep Dilekçesi', 'Şikayet/Bildirim Dilekçesi', 'Diğer'];

export default function DilekceScreen({ user, navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);

  const canManage = user?.permissions?.canManageDilekce !== undefined 
    ? user.permissions.canManageDilekce 
    : (user?.admin || false);
  
  const [activeTab, setActiveTab] = useState('yeni'); // 'yeni', 'benim', 'gelen'
  const [loading, setLoading] = useState(false);
  const [dilekceler, setDilekceler] = useState([]);
  
  // Yeni Form
  const [formTur, setFormTur] = useState('İzin Dilekçesi');
  const [formKonu, setFormKonu] = useState('');
  const [formIcerik, setFormIcerik] = useState('');
  const [formDropdownOpen, setFormDropdownOpen] = useState(false);

  // Edit Modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Manager Modal
  const [managerModalVisible, setManagerModalVisible] = useState(false);
  const [managingItem, setManagingItem] = useState(null);
  const [yoneticiNotu, setYoneticiNotu] = useState('');

  const fetchDilekceler = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('dilekceler')
        .select('*')
        .order('eklenme_tarihi', { ascending: false });
      
      if (error) throw error;
      setDilekceler(data || []);
    } catch (err) {
      console.log('Dilekçe çekme hatası:', err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDilekceler();
    }, [])
  );

  const createNotification = async (baslik, mesaj, alici) => {
    try {
      const { error } = await supabase.from('tutanaklar').insert([{
        turu: 'Bildirim',
        seri_no: `BLD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        tarih: new Date().toLocaleDateString('tr-TR'),
        detaylar: {
          baslik,
          mesaj,
          alici_kullanici: alici,
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          gonderen: user?.username || 'Sistem',
          gonderen_adi: user ? `${user.firstName} ${user.lastName}` : 'Sistem',
          okuyanlar: []
        }
      }]);
      if (error) console.log('Supabase bildirim ekleme hatası:', error);
    } catch (err) {
      console.log('Bildirim catch hatası:', err);
    }
  };

  const handleSubmit = async () => {
    if (!formKonu.trim() || !formIcerik.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen konu ve içerik alanlarını doldurun.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('dilekceler').insert([{
        kullanici_adi: user.username,
        adi_soyadi: `${user.firstName} ${user.lastName}`,
        dilekce_turu: formTur,
        konu: formKonu,
        icerik: formIcerik,
        durum: 'Beklemede'
      }]);

      if (error) throw error;
      
      await createNotification('Yeni Dilekçe', `${user.firstName} ${user.lastName} tarafından yeni bir dilekçe onaya sunuldu.`, 'Yöneticiler');
      
      Alert.alert('Başarılı', 'Dilekçeniz yönetici onayına sunulmuştur.');
      setFormKonu('');
      setFormIcerik('');
      setActiveTab('benim');
      fetchDilekceler();
    } catch (err) {
      console.log(err);
      Alert.alert('Hata', 'Dilekçe kaydedilemedi. Supabase tablosunun kurulu olduğundan emin olun.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!editingItem.konu.trim() || !editingItem.icerik.trim()) {
      Alert.alert('Hata', 'Alanlar boş bırakılamaz.');
      return;
    }
    
    setLoading(true);
    try {
      const { error } = await supabase.from('dilekceler').update({
        konu: editingItem.konu,
        icerik: editingItem.icerik,
        dilekce_turu: editingItem.dilekce_turu,
        durum: 'Beklemede', // Düzenlenince tekrar bekleme durumuna geçer
        yonetici_aciklamasi: null
      }).eq('id', editingItem.id);

      if (error) throw error;
      
      await createNotification('Dilekçe Güncellendi', `${user.firstName} ${user.lastName} iade edilen dilekçesini güncelleyerek tekrar onaya sundu.`, 'Yöneticiler');
      
      Alert.alert('Başarılı', 'Dilekçeniz güncellendi ve tekrar onaya sunuldu.');
      setEditModalVisible(false);
      fetchDilekceler();
    } catch (err) {
      console.log(err);
      Alert.alert('Hata', 'Güncellenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const handleManagerAction = async (yeniDurum) => {
    if ((yeniDurum === 'Reddedildi' || yeniDurum === 'İade Edildi') && !yoneticiNotu.trim()) {
      Alert.alert('Uyarı', 'Reddetme veya iade etme durumunda lütfen açıklama yazın.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('dilekceler').update({
        durum: yeniDurum,
        yonetici_aciklamasi: yoneticiNotu,
        islem_yapan_yonetici: `${user.firstName} ${user.lastName}`,
        islem_tarihi: new Date().toISOString()
      }).eq('id', managingItem.id);

      if (error) throw error;

      await createNotification(
        `Dilekçeniz ${yeniDurum}`, 
        `Yazdığınız ${managingItem.dilekce_turu} yöneticiniz tarafından "${yeniDurum}" statüsüne alındı.${yoneticiNotu ? ' Not: ' + yoneticiNotu : ''}`, 
        managingItem.kullanici_adi
      );

      Alert.alert('Başarılı', `Dilekçe ${yeniDurum} olarak güncellendi.`);
      setManagerModalVisible(false);
      fetchDilekceler();
    } catch (err) {
      console.log(err);
      Alert.alert('Hata', 'İşlem başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (durum) => {
    switch (durum) {
      case 'Onaylandı': return '#16a34a';
      case 'Reddedildi': return '#dc2626';
      case 'İade Edildi': return '#eab308';
      default: return '#64748b'; // Beklemede
    }
  };

  const renderDilekceItem = ({ item }) => {
    const isMine = item.kullanici_adi === user.username;
    const isManagerView = activeTab === 'gelen';

    return (
      <View style={styles.card}>
        <View style={[styles.cardStatus, { backgroundColor: getStatusColor(item.durum) }]} />
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardType}>{item.dilekce_turu}</Text>
            <Text style={[styles.statusText, { color: getStatusColor(item.durum) }]}>{item.durum}</Text>
          </View>
          <Text style={styles.cardTitle}>{item.konu}</Text>
          <Text style={styles.cardAuthor}>Kimden: {item.adi_soyadi} - {formatDate(item.eklenme_tarihi)}</Text>
          <Text style={styles.cardBody}>{item.icerik}</Text>
          
          {item.yonetici_aciklamasi ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteLabel}>Yönetici Notu ({item.islem_yapan_yonetici}):</Text>
              <Text style={styles.noteText}>{item.yonetici_aciklamasi}</Text>
            </View>
          ) : null}

          {/* Aksiyon Butonları */}
          <View style={styles.actionRow}>
            {isMine && (item.durum === 'Beklemede' || item.durum === 'İade Edildi') && (
              <Pressable style={styles.editBtn} onPress={() => { setEditingItem(item); setEditModalVisible(true); }}>
                <MaterialCommunityIcons name="pencil" size={16} color="#fff" />
                <Text style={styles.editBtnText}>Düzenle</Text>
              </Pressable>
            )}

            {isManagerView && canManage && (
              <Pressable style={styles.manageBtn} onPress={() => { setManagingItem(item); setYoneticiNotu(item.yonetici_aciklamasi || ''); setManagerModalVisible(true); }}>
                <MaterialCommunityIcons name="shield-check" size={16} color="#fff" />
                <Text style={styles.manageBtnText}>İşlem Yap</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  };

  const myDilekceler = dilekceler.filter(d => d.kullanici_adi === user.username);
  const gelenDilekceler = dilekceler.filter(d => d.durum === 'Beklemede' || d.islem_yapan_yonetici); // Yöneticinin gördükleri

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Tabs */}
      <View style={styles.tabContainer}>
        <Pressable style={[styles.tab, activeTab === 'yeni' && styles.tabActive]} onPress={() => setActiveTab('yeni')}>
          <MaterialCommunityIcons name="file-document-edit-outline" size={20} color={activeTab === 'yeni' ? theme.primary : '#64748b'} />
          <Text style={[styles.tabText, activeTab === 'yeni' && { color: theme.primary, fontWeight: 'bold' }]}>Yeni Yaz</Text>
        </Pressable>
        <Pressable style={[styles.tab, activeTab === 'benim' && styles.tabActive]} onPress={() => setActiveTab('benim')}>
          <MaterialCommunityIcons name="folder-account-outline" size={20} color={activeTab === 'benim' ? theme.primary : '#64748b'} />
          <Text style={[styles.tabText, activeTab === 'benim' && { color: theme.primary, fontWeight: 'bold' }]}>Dilekçelerim ({myDilekceler.length})</Text>
        </Pressable>
        {canManage && (
          <Pressable style={[styles.tab, activeTab === 'gelen' && styles.tabActive]} onPress={() => setActiveTab('gelen')}>
            <MaterialCommunityIcons name="inbox-arrow-down" size={20} color={activeTab === 'gelen' ? theme.primary : '#64748b'} />
            <Text style={[styles.tabText, activeTab === 'gelen' && { color: theme.primary, fontWeight: 'bold' }]}>Gelenler ({gelenDilekceler.length})</Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View style={{flex: 1, justifyContent: 'center'}}><ActivityIndicator size="large" color={theme.primary} /></View>
      ) : (
        <>
          {activeTab === 'yeni' && (
            <ScrollView contentContainerStyle={styles.formContainer}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Dilekçe Türü</Text>
              <Pressable style={styles.dropdownToggle} onPress={() => setFormDropdownOpen(!formDropdownOpen)}>
                <Text style={styles.dropdownToggleText}>{formTur}</Text>
                <MaterialCommunityIcons name={formDropdownOpen ? "chevron-up" : "chevron-down"} size={24} color="#64748b" />
              </Pressable>
              {formDropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {DILEKCE_TURLERI.map((tur) => (
                    <Pressable key={tur} style={styles.dropdownItem} onPress={() => { setFormTur(tur); setFormDropdownOpen(false); }}>
                      <Text style={styles.dropdownItemText}>{tur}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 16 }]}>Konu</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
                placeholder="Dilekçenin kısaca konusu..."
                placeholderTextColor={theme.textSecondary}
                value={formKonu}
                onChangeText={setFormKonu}
              />

              <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 16 }]}>İçerik</Text>
              <TextInput
                style={[styles.inputArea, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
                placeholder="Dilekçenizin detaylı metni (Makama sunulacak formata uygun yazınız)..."
                placeholderTextColor={theme.textSecondary}
                value={formIcerik}
                onChangeText={setFormIcerik}
                multiline
                textAlignVertical="top"
              />

              <Pressable style={styles.submitBtn} onPress={handleSubmit}>
                <MaterialCommunityIcons name="send-check" size={20} color="#fff" style={{marginRight: 8}} />
                <Text style={styles.submitBtnText}>Dilekçeyi Gönder</Text>
              </Pressable>
            </ScrollView>
          )}

          {activeTab === 'benim' && (
            <FlatList
              data={myDilekceler}
              keyExtractor={item => item.id}
              renderItem={renderDilekceItem}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={<Text style={styles.emptyText}>Henüz yazdığınız bir dilekçe yok.</Text>}
            />
          )}

          {activeTab === 'gelen' && canManage && (
            <FlatList
              data={gelenDilekceler}
              keyExtractor={item => item.id}
              renderItem={renderDilekceItem}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={<Text style={styles.emptyText}>Bekleyen dilekçe bulunmuyor.</Text>}
            />
          )}
        </>
      )}

      {/* Düzenleme Modalı */}
      <Modal visible={editModalVisible} animationType="slide" transparent={true} onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Dilekçeyi Düzenle</Text>
            {editingItem && (
              <ScrollView>
                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border, marginBottom: 12 }]}
                  value={editingItem.konu}
                  onChangeText={val => setEditingItem({...editingItem, konu: val})}
                  placeholder="Konu"
                />
                <TextInput
                  style={[styles.inputArea, { color: theme.text, borderColor: theme.border, height: 150 }]}
                  value={editingItem.icerik}
                  onChangeText={val => setEditingItem({...editingItem, icerik: val})}
                  multiline
                  textAlignVertical="top"
                />
                <View style={styles.modalActions}>
                  <Pressable style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                    <Text style={styles.cancelBtnText}>İptal</Text>
                  </Pressable>
                  <Pressable style={styles.saveBtn} onPress={handleEditSubmit}>
                    <Text style={styles.saveBtnText}>Güncelle</Text>
                  </Pressable>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Yönetici İşlem Modalı */}
      <Modal visible={managerModalVisible} animationType="fade" transparent={true} onRequestClose={() => setManagerModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Dilekçe İşlemi</Text>
            {managingItem && (
              <View>
                <Text style={{color: theme.text, fontWeight: 'bold', marginBottom: 8}}>{managingItem.adi_soyadi} - {managingItem.dilekce_turu}</Text>
                <Text style={{color: theme.text, marginBottom: 16}} numberOfLines={3}>{managingItem.icerik}</Text>
                
                <TextInput
                  style={[styles.inputArea, { color: theme.text, borderColor: theme.border, height: 100, marginBottom: 16 }]}
                  placeholder="Yönetici Notu / İade-Ret Açıklaması..."
                  placeholderTextColor={theme.textSecondary}
                  value={yoneticiNotu}
                  onChangeText={setYoneticiNotu}
                  multiline
                  textAlignVertical="top"
                />

                <View style={styles.managerActionRow}>
                  <Pressable style={[styles.mBtn, { backgroundColor: '#16a34a' }]} onPress={() => handleManagerAction('Onaylandı')}>
                    <MaterialCommunityIcons name="check" size={16} color="#fff" />
                    <Text style={styles.mBtnText}>Onayla</Text>
                  </Pressable>
                  <Pressable style={[styles.mBtn, { backgroundColor: '#eab308' }]} onPress={() => handleManagerAction('İade Edildi')}>
                    <MaterialCommunityIcons name="refresh" size={16} color="#fff" />
                    <Text style={styles.mBtnText}>İade Et</Text>
                  </Pressable>
                  <Pressable style={[styles.mBtn, { backgroundColor: '#dc2626' }]} onPress={() => handleManagerAction('Reddedildi')}>
                    <MaterialCommunityIcons name="close" size={16} color="#fff" />
                    <Text style={styles.mBtnText}>Reddet</Text>
                  </Pressable>
                </View>
                <Pressable style={[styles.cancelBtn, { marginTop: 16 }]} onPress={() => setManagerModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>Vazgeç</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1 },
  tabContainer: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.border, backgroundColor: theme.surface, elevation: 2 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: theme.primary },
  tabText: { fontSize: 14, color: '#64748b' },
  formContainer: { padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, height: 50, fontSize: 15 },
  inputArea: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingTop: 12, minHeight: 120, fontSize: 15 },
  dropdownToggle: { borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface, borderRadius: 8, paddingHorizontal: 12, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dropdownToggleText: { fontSize: 15, color: theme.text },
  dropdownMenu: { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 8, marginTop: 4, elevation: 3 },
  dropdownItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  dropdownItemText: { fontSize: 15, color: theme.text },
  submitBtn: { backgroundColor: theme.primary, borderRadius: 8, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, elevation: 2 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  listContent: { padding: 16, gap: 16 },
  emptyText: { textAlign: 'center', marginTop: 32, color: theme.textSecondary, fontSize: 15 },
  card: { backgroundColor: theme.surface, borderRadius: 12, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, overflow: 'hidden', flexDirection: 'row' },
  cardStatus: { width: 6 },
  cardContent: { flex: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardType: { fontSize: 13, fontWeight: 'bold', color: theme.primary },
  statusText: { fontSize: 13, fontWeight: 'bold' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: theme.text, marginBottom: 4 },
  cardAuthor: { fontSize: 12, color: theme.textSecondary, marginBottom: 12 },
  cardBody: { fontSize: 14, color: theme.text, lineHeight: 20 },
  noteBox: { backgroundColor: '#fef3c7', padding: 10, borderRadius: 8, marginTop: 12, borderWidth: 1, borderColor: '#fde68a' },
  noteLabel: { fontSize: 12, fontWeight: 'bold', color: '#b45309', marginBottom: 4 },
  noteText: { fontSize: 14, color: '#92400e' },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 8 },
  editBtn: { backgroundColor: theme.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  editBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  manageBtn: { backgroundColor: '#475569', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  manageBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { borderRadius: 16, padding: 20, maxHeight: '90%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 16 },
  cancelBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, backgroundColor: '#e2e8f0' },
  cancelBtnText: { color: '#475569', fontWeight: 'bold' },
  saveBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, backgroundColor: theme.primary },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
  managerActionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  mBtn: { flex: 1, height: 44, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  mBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' }
});
