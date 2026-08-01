import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { useTheme } from '../context/ThemeContext';
import { Picker } from '@react-native-picker/picker';

const CLOTHING_TYPES = [
  { key: 'sapka', label: 'Şapka Bedeni' },
  { key: 'mont', label: 'Mont Bedeni' },
  { key: 'gomlek', label: 'Gömlek Bedeni' },
  { key: 'pantolon', label: 'Pantolon Bedeni' },
  { key: 'ayakkabi', label: 'Ayakkabı Numarası' },
];

const rankOptions = [
  'Zabıta Müdürü',
  'Zabıta Amiri',
  'Zabıta Komiseri',
  'Zabıta Memuru',
  'Memur',
  'İşçi',
];

export default function UpdateUserScreen({ navigation, route }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const { data, error } = await supabase.from('users').select('*').order('first_name', { ascending: true });
      if (error) throw error;
      setUsers(data || []);
    } catch (e) {
      Alert.alert("Hata", "Kullanıcılar yüklenemedi.");
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUserSelect = (username) => {
    if (!username) {
      setSelectedUser(null);
      setProfile(null);
      return;
    }
    const user = users.find(u => u.username === username);
    setSelectedUser(username);
    
    if (user) {
      setProfile({
        id: user.id,
        username: user.username || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        rank: user.rank || '',
        sicil: user.sicil || '',
        admin: user.admin || false,
        can_send_message: user.can_send_message !== false,
        tc_no: user.tc_no || '',
        baba_adi: user.baba_adi || '',
        anne_adi: user.anne_adi || '',
        email: user.email || '',
        telefon: user.telefon || '',
        acil_yakini: user.acil_yakini || '',
        acil_telefon: user.acil_telefon || '',
        password: user.password || '',
        clothing_sizes: user.clothing_sizes || user.permissions?.clothing_sizes || {},
      });
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    
    if (!profile.username || !profile.password || !profile.first_name || !profile.last_name) {
      Alert.alert("Eksik Bilgi", "Lütfen Kullanıcı Adı, Şifre, Ad ve Soyad alanlarını doldurun.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          username: profile.username,
          password: profile.password,
          first_name: profile.first_name,
          last_name: profile.last_name,
          rank: profile.rank,
          sicil: profile.sicil,
          admin: profile.admin,
          can_send_message: profile.can_send_message,
          tc_no: profile.tc_no,
          baba_adi: profile.baba_adi,
          anne_adi: profile.anne_adi,
          email: profile.email,
          telefon: profile.telefon,
          acil_yakini: profile.acil_yakini,
          acil_telefon: profile.acil_telefon,
          clothing_sizes: profile.clothing_sizes
        })
        .eq('id', profile.id);

      if (error) throw error;
      Alert.alert("Başarılı", "Kullanıcı bilgileri güncellendi.");
      navigation.goBack();
    } catch (error) {
      console.error("Kaydetme hatası:", error);
      Alert.alert("Hata", "Bilgiler kaydedilemedi: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const updateClothingSize = (key, value) => {
    setProfile(prev => ({
      ...prev,
      clothing_sizes: {
        ...prev.clothing_sizes,
        [key]: value
      }
    }));
  };

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Personel Bilgilerini Güncelle</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loadingUsers ? (
          <ActivityIndicator size="large" color={theme.primary} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Kullanıcı Seçimi</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedUser}
                  onValueChange={(val) => handleUserSelect(val)}
                  style={styles.picker}
                >
                  <Picker.Item label="Güncellenecek Kullanıcıyı Seçin..." value="" />
                  {users.map(u => (
                    <Picker.Item key={u.id} label={`${u.first_name} ${u.last_name} (${u.username})`} value={u.username} />
                  ))}
                </Picker>
              </View>
            </View>

            {profile && (
              <>
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Temel Bilgiler</Text>
                  
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Kullanıcı Adı (Sisteme Giriş Adı)</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.username}
                      onChangeText={(t) => setProfile(prev => ({ ...prev, username: t }))}
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Şifre</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.password}
                      onChangeText={(t) => setProfile(prev => ({ ...prev, password: t }))}
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>Adı</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.first_name}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, first_name: t }))}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Soyadı</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.last_name}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, last_name: t }))}
                      />
                    </View>
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>Rütbe</Text>
                      <View style={[styles.pickerContainer, { height: 46 }]}>
                        <Picker
                          selectedValue={profile.rank}
                          onValueChange={(t) => setProfile(prev => ({ ...prev, rank: t }))}
                          style={{ height: 46 }}
                        >
                          {rankOptions.map(r => <Picker.Item key={r} label={r} value={r} />)}
                        </Picker>
                      </View>
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Sicil No</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.sicil}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, sicil: t }))}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Kullanıcı Tipi</Text>
                    <View style={[styles.pickerContainer, { height: 46 }]}>
                      <Picker
                        selectedValue={profile.admin ? 'admin' : 'user'}
                        onValueChange={(t) => setProfile(prev => ({ ...prev, admin: t === 'admin' }))}
                        style={{ height: 46 }}
                      >
                        <Picker.Item label="Standart Kullanıcı" value="user" />
                        <Picker.Item label="Yönetici (Admin)" value="admin" />
                      </Picker>
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Kişisel ve İletişim Bilgileri</Text>
                  
                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>TC Kimlik No</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.tc_no}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, tc_no: t }))}
                        keyboardType="numeric"
                        maxLength={11}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Telefon</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.telefon}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, telefon: t }))}
                        keyboardType="phone-pad"
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>E-Posta</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.email}
                      onChangeText={(t) => setProfile(prev => ({ ...prev, email: t }))}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>Baba Adı</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.baba_adi}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, baba_adi: t }))}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Anne Adı</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.anne_adi}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, anne_adi: t }))}
                      />
                    </View>
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>Acil Durum Yakını</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.acil_yakini}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, acil_yakini: t }))}
                        placeholder="Örn: Eşi - Ayşe Yılmaz"
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Acil Yakını Telefonu</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.acil_telefon}
                        onChangeText={(t) => setProfile(prev => ({ ...prev, acil_telefon: t }))}
                        keyboardType="phone-pad"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Kıyafet Bedenleri</Text>
                  
                  {CLOTHING_TYPES.map(type => (
                    <View key={type.key} style={styles.inputGroup}>
                      <Text style={styles.label}>{type.label}</Text>
                      <TextInput
                        style={styles.input}
                        value={profile.clothing_sizes?.[type.key] || ''}
                        onChangeText={(val) => updateClothingSize(type.key, val)}
                        placeholder={`${type.label} girin (örn: L, 42)`}
                      />
                    </View>
                  ))}
                </View>

                <Pressable 
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]} 
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="content-save" size={20} color="#fff" />
                      <Text style={styles.saveBtnText}>Tüm Bilgileri Güncelle</Text>
                    </>
                  )}
                </Pressable>
                <View style={{ height: 40 }} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  backBtn: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.text,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.primary,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    backgroundColor: theme.background,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    color: theme.text,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.textSecondary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: theme.text,
    backgroundColor: theme.background,
  },
  saveBtn: {
    backgroundColor: theme.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  }
});
