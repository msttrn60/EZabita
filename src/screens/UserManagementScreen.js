import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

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

export default function UserManagementScreen({ user, users, addUser }) {
  const [localUsers, setLocalUsers] = useState(users || []);
  const [form, setForm] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'user',
    rank: 'Zabıta Memuru',
    sicil: '',
  });
  const [openRoleDropdown, setOpenRoleDropdown] = useState(false);
  const [openRankDropdown, setOpenRankDropdown] = useState(false);

  useEffect(() => {
    setLocalUsers(users || []);
  }, [users]);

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
      admin: form.role === 'admin',
    };

    const success = await addUser(nextUser);
    if (success) {
      Alert.alert('Başarılı', 'Yeni kullanıcı tanımlandı.');
      setForm({ username: '', password: '', firstName: '', lastName: '', role: 'user', rank: 'Zabıta Memuru', sicil: '' });
      setOpenRoleDropdown(false);
      setOpenRankDropdown(false);
      setLocalUsers((prev) => [...prev, nextUser]);
    } else {
      Alert.alert('Hata', 'Bu kullanıcı adı zaten mevcut.');
    }
  };

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.brand}>Kullanıcı Yönetimi</Text>
          <Text style={styles.subtitle}>Yeni kullanıcı ekleyebilir veya mevcut kullanıcıları silebilirsiniz.</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Yeni Kullanıcı Oluştur</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kullanıcı Adı</Text>
            <TextInput
              value={form.username}
              onChangeText={(value) => setForm((prev) => ({ ...prev, username: value }))}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              placeholder="mesut"
              placeholderTextColor="#8695a8"
            />
            {form.username ? (
              usernameExists ? (
                <Text style={styles.usernameError}>Bu kullanıcı mevcut</Text>
              ) : (
                <Text style={styles.usernameOk}>Kullanıcı adı uygundur ✓</Text>
              )
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Şifre</Text>
            <TextInput
              value={form.password}
              onChangeText={(value) => setForm((prev) => ({ ...prev, password: value }))}
              secureTextEntry
              style={styles.input}
              placeholder="1234"
              placeholderTextColor="#8695a8"
            />
          </View>

          <View style={styles.rowGroup}>
            <View style={styles.halfInputGroup}>
              <Text style={styles.inputLabel}>Ad</Text>
              <TextInput
                value={form.firstName}
                onChangeText={(value) => setForm((prev) => ({ ...prev, firstName: value }))}
                style={styles.input}
                placeholder="Mesut"
                placeholderTextColor="#8695a8"
              />
            </View>
            <View style={styles.halfInputGroup}>
              <Text style={styles.inputLabel}>Soyad</Text>
              <TextInput
                value={form.lastName}
                onChangeText={(value) => setForm((prev) => ({ ...prev, lastName: value }))}
                style={styles.input}
                placeholder="Torun"
                placeholderTextColor="#8695a8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kullanıcı Türü</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => {
                setOpenRoleDropdown((prev) => !prev);
                setOpenRankDropdown(false);
              }}
            >
              <Text style={styles.dropdownText}>{roleOptions.find((item) => item.value === form.role)?.label}</Text>
              <MaterialCommunityIcons name={openRoleDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#103d7d" />
            </Pressable>
            {openRoleDropdown ? (
              <View style={styles.dropdownList}>
                {roleOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setForm((prev) => ({ ...prev, role: option.value }));
                      setOpenRoleDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Rütbe</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => {
                setOpenRankDropdown((prev) => !prev);
                setOpenRoleDropdown(false);
              }}
            >
              <Text style={styles.dropdownText}>{form.rank}</Text>
              <MaterialCommunityIcons name={openRankDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#103d7d" />
            </Pressable>
            {openRankDropdown ? (
              <View style={styles.dropdownList}>
                {rankOptions.map((rank) => (
                  <Pressable
                    key={rank}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setForm((prev) => ({ ...prev, rank }));
                      setOpenRankDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{rank}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Sicil</Text>
            <TextInput
              value={form.sicil}
              onChangeText={(value) => setForm((prev) => ({ ...prev, sicil: value }))}
              style={styles.input}
              placeholder="0003"
              placeholderTextColor="#8695a8"
            />
          </View>

          <Pressable
            style={[styles.button, usernameExists && styles.buttonDisabled]}
            onPress={handleCreateUser}
            disabled={usernameExists}
          >
            <Text style={styles.buttonText}>Yeni Kullanıcı Tanımla</Text>
          </Pressable>
        </View>

        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Kayıtlı Kullanıcılar</Text>
          {localUsers.map((item) => (
            <View key={item.username} style={styles.userRow}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.firstName} {item.lastName}</Text>
                <Text style={styles.userMeta}>{item.username} • {item.admin ? 'Yönetici' : 'Kullanıcı'} • {item.rank}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollContainer: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  brand: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
  },
  subtitle: {
    marginTop: 6,
    color: '#3d576f',
    fontSize: 15,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#103d7d',
    marginBottom: 14,
  },
  inputGroup: {
    marginBottom: 14,
  },
  rowGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInputGroup: {
    width: '48%',
  },
  inputLabel: {
    color: '#556977',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
  },
  dropdown: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    color: '#12233d',
  },
  dropdownList: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  dropdownItemText: {
    color: '#103d7d',
  },
  usernameError: {
    marginTop: 6,
    color: '#c92c2c',
    fontWeight: '600',
  },
  usernameOk: {
    marginTop: 6,
    color: '#2f9e44',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: '#7a9dc1',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f8',
  },
  userInfo: {
    flex: 1,
    paddingRight: 10,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#103d7d',
  },
  userMeta: {
    color: '#5d7a9c',
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
});