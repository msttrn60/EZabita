import React, { useState, useMemo } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ChoiceDropdown from '../components/ChoiceDropdown';

const getFontSize = (size) => size;

const roleOptions = [
  { label: 'Standart Kullanıcı', value: 'user' },
  { label: 'Yönetici', value: 'admin' },
];

const rankOptions = [
  'Zabıta Müdürü',
  'Zabıta Amiri',
  'Zabıta Komiseri',
  'Zabıta Memuru',
  'Memur',
  'İşçi',
];

export default function CreateUserScreen({ navigation, users, addUser }) {
  const [form, setForm] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'user',
    rank: 'Zabıta Memuru',
    sicil: '',
    canSendMessage: true,
  });
  
  const [openRoleDropdown, setOpenRoleDropdown] = useState(false);
  const [openRankDropdown, setOpenRankDropdown] = useState(false);

  const usernameExists = useMemo(
    () => users?.some((item) => item.username.toLowerCase() === form.username.toLowerCase()),
    [form.username, users]
  );

  const handleCreateUser = async () => {
    if (!form.username || !form.password || !form.firstName || !form.lastName || !form.rank || !form.sicil) {
      Alert.alert('Eksik Bilgi', 'Lütfen tüm alanları doldurun.');
      return;
    }
    if (usernameExists) {
      Alert.alert('Kullanıcı Mevcut', 'Bu kullanıcı adı zaten kullanılıyor.');
      return;
    }

    const nextUser = {
      username: form.username.trim(),
      password: form.password,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      rank: form.rank,
      sicil: form.sicil.trim(),
      canSendMessage: form.canSendMessage,
      admin: form.role === 'admin',
    };

    const result = await addUser(nextUser);
    if (result && result.success) {
      Alert.alert('Başarılı', 'Yeni kullanıcı tanımlandı.', [
        { text: 'Tamam', onPress: () => navigation.goBack() }
      ]);
    } else {
      Alert.alert('Kayıt Hatası', result?.message || 'Bir sorun oluştu.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.headerTitle}>Yeni Kullanıcı Oluştur</Text>
        <View style={styles.formCard}>
          <Text style={styles.label}>Kullanıcı Adı <Text style={{color: 'red'}}>*</Text></Text>
          <TextInput
            style={[styles.input, usernameExists && { borderColor: '#ef4444', borderWidth: 1 }]}
            value={form.username}
            onChangeText={(txt) => setForm({ ...form, username: txt })}
            placeholder="ornek_kullanici"
            autoCapitalize="none"
          />
          {usernameExists && <Text style={styles.errorText}>Bu kullanıcı adı kullanılıyor.</Text>}

          <Text style={styles.label}>Şifre <Text style={{color: 'red'}}>*</Text></Text>
          <TextInput
            style={styles.input}
            value={form.password}
            onChangeText={(txt) => setForm({ ...form, password: txt })}
            placeholder="Giriş Şifresi"
            secureTextEntry
          />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Adı <Text style={{color: 'red'}}>*</Text></Text>
              <TextInput style={styles.input} value={form.firstName} onChangeText={(txt) => setForm({ ...form, firstName: txt })} placeholder="Adı" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Soyadı <Text style={{color: 'red'}}>*</Text></Text>
              <TextInput style={styles.input} value={form.lastName} onChangeText={(txt) => setForm({ ...form, lastName: txt })} placeholder="Soyadı" />
            </View>
          </View>

          <Text style={styles.label}>Sicil No <Text style={{color: 'red'}}>*</Text></Text>
          <TextInput style={styles.input} value={form.sicil} onChangeText={(txt) => setForm({ ...form, sicil: txt })} placeholder="Örn: 12345" />

          <Text style={styles.label}>Rolü</Text>
          <ChoiceDropdown
            options={roleOptions.map(r => r.label)}
            selectedValue={roleOptions.find(r => r.value === form.role)?.label}
            onSelect={(selectedLabel) => {
              const selectedValue = roleOptions.find(r => r.label === selectedLabel)?.value;
              setForm({ ...form, role: selectedValue });
            }}
            placeholder="Rol Seçin"
            isOpen={openRoleDropdown}
            setIsOpen={(val) => {
              setOpenRoleDropdown(val);
              if(val) setOpenRankDropdown(false);
            }}
          />

          <Text style={[styles.label, {marginTop: 15}]}>Rütbesi/Görevi</Text>
          <ChoiceDropdown
            options={rankOptions}
            selectedValue={form.rank}
            onSelect={(val) => setForm({ ...form, rank: val })}
            placeholder="Rütbe Seçin"
            isOpen={openRankDropdown}
            setIsOpen={(val) => {
              setOpenRankDropdown(val);
              if(val) setOpenRoleDropdown(false);
            }}
          />

          <Pressable style={styles.saveBtn} onPress={handleCreateUser}>
            <Text style={styles.saveBtnText}>Kullanıcıyı Kaydet</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContent: { padding: 16 },
  headerTitle: { fontSize: getFontSize(22), fontWeight: 'bold', color: '#1e293b', marginBottom: 15 },
  formCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, marginBottom: 20 },
  label: { fontSize: getFontSize(14), fontWeight: '600', color: '#475569', marginBottom: 6 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: getFontSize(15), color: '#1e293b', marginBottom: 16 },
  errorText: { color: '#ef4444', fontSize: getFontSize(12), marginTop: -12, marginBottom: 12 },
  saveBtn: { backgroundColor: '#103d7d', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: '#fff', fontSize: getFontSize(16), fontWeight: 'bold' }
});
