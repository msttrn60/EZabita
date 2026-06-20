import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

const roleOptions = [ // Kullanıcı rolü seçenekleri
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

export default function UserManagementScreen({ currentUser, users, addUser, deleteUser }) {
  const [localUsers, setLocalUsers] = useState(users || []);
  const [form, setForm] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'user',
    rank: 'Zabıta Memuru',
    sicil: '',
    canSendMessage: true, // Mesaj gönderme yetkisi
  });
  const [openRoleDropdown, setOpenRoleDropdown] = useState(false);
  const [openRankDropdown, setOpenRankDropdown] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null); // Düzenlenen kullanıcının ID'si

  useEffect(() => { // `users` prop'u değiştiğinde `localUsers` state'ini güncelle
    setLocalUsers(users || []);
  }, [users]);

  const usernameExists = useMemo(
    () => users?.some((item) => item.username.toLowerCase() === form.username.toLowerCase()),
    [form.username, users]
    // `users` prop'u değiştiğinde `usernameExists` yeniden hesaplanacak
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
    console.log('addUser result:', result);
    if (result.success) {
      Alert.alert('Başarılı', 'Yeni kullanıcı tanımlandı.');
      setForm({ username: '', password: '', firstName: '', lastName: '', role: 'user', rank: 'Zabıta Memuru', sicil: '', canSendMessage: true });
      setOpenRoleDropdown(false);
      setOpenRankDropdown(false);
      // setLocalUsers burada doğrudan güncellenmiyor, App.js'ten gelen `users` prop'u ile `useEffect` güncelleyecek.
    } else {
      Alert.alert('Kayıt Hatası', result.message || 'Bir sorun oluştu.');
    }
  };

  // Bir kullanıcıyı düzenlemek için formu doldur
  const handleEditUser = (userToEdit) => {
    setForm({
      username: userToEdit.username,
      password: '', // Şifre düzenlenemez, boş bırakılır
      firstName: userToEdit.firstName,
      lastName: userToEdit.lastName,
      role: userToEdit.admin ? 'admin' : 'user',
      rank: userToEdit.rank,
      sicil: userToEdit.sicil,
      canSendMessage: userToEdit.canSendMessage,
    });
    setEditingUserId(userToEdit.id);
  };

  const toggleMessagePermission = async (userToUpdate) => {
    if (userToUpdate.id && userToUpdate.id.toString().startsWith('mock-')) {
      Alert.alert('Hata', 'Varsayılan sistem kullanıcılarının yetkileri değiştirilemez.');
      return;
    }

    try {
      const newStatus = userToUpdate.canSendMessage === false ? true : false;
      const { error } = await supabase
        .from('users')
        .update({ can_send_message: newStatus })
        .eq('id', userToUpdate.id);

      if (error) {
        throw error;
      }

      setLocalUsers(prev => prev.map(u => u.id === userToUpdate.id ? { ...u, canSendMessage: newStatus } : u));
      
      Alert.alert(
        'Başarılı', 
        `${userToUpdate.firstName} ${userToUpdate.lastName} için mesaj yazma yetkisi ${newStatus ? 'açıldı' : 'kapatıldı'}.`
      );
    } catch (err) {
      console.error('Mesaj yetkisi güncellenirken hata:', err);
      Alert.alert('Hata', `Mesaj yetkisi güncellenemedi: ${err.message || err}`);
    }
  };

  const confirmDelete = (usernameToDelete) => {
    if (usernameToDelete === currentUser.username) {
      Alert.alert('Hata', 'Kendi oturumunuzu silemezsiniz.');
      return;
    }

    Alert.alert(
      'Kullanıcı Silme',
      `${usernameToDelete} kullanıcısını silmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: async () => {
            console.log('Delete confirmed for:', usernameToDelete);
            const result = await deleteUser(usernameToDelete);
            if (!result.success) {
              Alert.alert('Hata', result.message);
            } else {
              Alert.alert('Başarılı', `${usernameToDelete} kullanıcısı silindi.`);
            }
          }
        }
      ]
    );
  };

  const handleMigrateSeriNo = async () => {
    Alert.alert(
      'Seri No Güncelleme',
      'Tüm Belediye Ücret Tarifesi kayıtlarının seri numaralarını yeni kurumsal formata (MUD-YYYY/0001) dönüştürmek üzeresiniz. Bu işlem geri alınamaz. Devam edilsin mi?',
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Evet, Güncelle', 
          onPress: async () => {
            try {
              const { data: tutanaklar, error } = await supabase
                .from('tutanaklar')
                .select('*')
                .eq('turu', 'Belediye Ücret Tarifesi');
              
              if (!tutanaklar || tutanaklar.length === 0) {
                Alert.alert('Bilgi', 'Güncellenecek kayıt bulunamadı.');
                return;
              }

              const groupedByYear = {};
              tutanaklar.forEach(item => {
                const year = item.tarih ? item.tarih.split('.')[2] : new Date().getFullYear().toString();
                if (!groupedByYear[year]) groupedByYear[year] = [];
                groupedByYear[year].push(item);
              });

              for (const year of Object.keys(groupedByYear)) {
                for (const [index, item] of groupedByYear[year].entries()) {
                  const seq = (index + 1).toString().padStart(4, '0');
                  const newNo = `MUD-${year}/${seq}`;
                  await supabase
                    .from('tutanaklar')
                    .update({ seri_no: newNo })
                    .eq('id', item.id);
                }
              }

              Alert.alert('Başarılı', 'Tüm kayıtlar yeni formata başarıyla dönüştürüldü.');
            } catch (err) {
              console.error('Migration error:', err);
              Alert.alert('Hata', 'Güncelleme sırasında bir hata oluştu: ' + err.message);
            }
          }
        }
      ]
    );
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

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Mesaj Yazma Yetkisi</Text>
            <Pressable
              style={[styles.dropdown, { backgroundColor: form.canSendMessage ? '#d1fae5' : '#fee2e2' }]}
              onPress={() => setForm(prev => ({ ...prev, canSendMessage: !prev.canSendMessage }))}
            >
              <Text style={[styles.dropdownText, { color: form.canSendMessage ? '#059669' : '#dc2626', fontWeight: 'bold' }]}>
                {form.canSendMessage ? 'Yetki Var (Açık)' : 'Yetki Yok (Engelli)'}
              </Text>
              <MaterialCommunityIcons 
                name={form.canSendMessage ? "message-text" : "message-off"} 
                size={20} 
                color={form.canSendMessage ? "#059669" : "#dc2626"} 
              />
            </Pressable>
          </View>

          <Pressable
            style={[styles.button, usernameExists && styles.buttonDisabled]}
            onPress={handleCreateUser}
            disabled={usernameExists}
          >
            <Text style={styles.buttonText}>Yeni Kullanıcı Tanımla</Text>
          </Pressable>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Sistem Araçları</Text>
          <Text style={styles.subtitle}>Eski kayıtları yeni seri no formatına (MUD-2026/0001) otomatik olarak dönüştürür.</Text>
          <Pressable
            style={[styles.button, { backgroundColor: '#6f42c1', marginTop: 15 }]}
            onPress={handleMigrateSeriNo}
          >
            <Text style={styles.buttonText}>Seri No Formatını Güncelle</Text>
          </Pressable>
        </View>

        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Kayıtlı Kullanıcılar</Text>
          {localUsers.map((item) => ( // item.id'yi key olarak kullan
            <View key={item.username} style={styles.userRow}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.firstName} {item.lastName}</Text>
                <Text style={styles.userMeta}>{item.username} • {item.admin ? 'Yönetici' : 'Kullanıcı'} • {item.rank}</Text>
              </View>

              {!item.admin && (
                <Pressable
                  style={styles.permissionBadge}
                  onPress={() => toggleMessagePermission(item)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <MaterialCommunityIcons 
                    name={item.canSendMessage !== false ? "message-text" : "message-off"} 
                    size={22} 
                    color={item.canSendMessage !== false ? "#059669" : "#dc2626"} 
                  />
                </Pressable>
              )}

              <Pressable 
                style={styles.deleteButton} 
                onPress={() => confirmDelete(item.username)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={24} color="#dc2626" />
              </Pressable>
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
  permissionBadge: {
    padding: 8,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});