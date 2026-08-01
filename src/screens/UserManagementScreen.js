import { useTheme } from '../context/ThemeContext';
import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, TextInput, Alert, Modal, Switch } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';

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

// Uygulamadaki tüm yetkiler
const PERMISSIONS = [
  { key: 'viewTutanaklar', label: 'Tutanaklar Sayfasına Erişim', icon: 'file-document-outline' },
  { key: 'viewAllTutanak', label: 'Yazılan Tutanakları Görme', icon: 'file-eye-outline' },
  { key: 'canManageYonetmelik', label: 'Yönetmelik Ekleme', icon: 'book-plus' },
  { key: 'canCreateSikayet', label: 'Şikayet Oluşturma', icon: 'alert-plus-outline' },
  { key: 'viewSikayetDurum', label: 'Şikayet Durum Sayılarını Görme', icon: 'chart-pie' },
  { key: 'viewTakip', label: 'Takip Edilecek İşler Sayfasını Görme', icon: 'clipboard-list-outline' },
  { key: 'viewMesaj', label: 'Mesajlar Sayfasını Görme', icon: 'message-outline' },
  { key: 'canSendMessage', label: 'Mesaj Yazma', icon: 'message-text-outline' },
  { key: 'canSendTeblig', label: 'Tebliğ Evrakı Ekleme', icon: 'email-plus-outline' },
  { key: 'viewSikayetHarita', label: 'Şikayet Haritası Görüntüleme', icon: 'map-outline' },
  { key: 'viewCanliTakip', label: 'Canlı Takip Görüntüleme', icon: 'crosshairs-gps' },
  { key: 'viewUserManagement', label: 'Kullanıcı Yönetimi Sayfası', icon: 'account-group-outline' },
  { key: 'canSendNotification', label: 'Bildirim Gönderme', icon: 'bell-ring-outline' },
  { key: 'canAddUser', label: 'Kullanıcı Ekleme', icon: 'account-plus-outline' },
  { key: 'canAssignPermissions', label: 'Yetki Atama', icon: 'shield-account-outline' },
  { key: 'canDeactivateUser', label: 'Kullanıcı Hesabı Pasife Alma', icon: 'account-off-outline' },
  { key: 'canAssignAdmin', label: 'Yönetici Atama', icon: 'security' },
  { key: 'canDeleteUser', label: 'Kullanıcı Silme', icon: 'trash-can-outline' },
  { key: 'canViewReports', label: 'Analiz ve Raporlama Görüntüleme', icon: 'chart-bar' },
  { key: 'canBackupSystem', label: 'Yedek Alma', icon: 'database-export' },
  { key: 'canUpdateUser', label: 'Kullanıcı Bilgilerini Güncelleme', icon: 'account-edit-outline' },
  { key: 'canGiveExtraTime', label: 'Ek Süre Verme', icon: 'clock-plus-outline' },
  { key: 'canAssignSikayet', label: 'Şikayet Atama', icon: 'account-arrow-right-outline' },
  { key: 'canCancelTutanak', label: 'Tutanak İptal Etme', icon: 'file-cancel-outline' },
  { key: 'canManageDilekce', label: 'Dilekçeleri Görme ve Onaylama', icon: 'file-check-outline' },
  { key: 'canManageIzin', label: 'Personel İzin Onaylama ve Şema Yönetimi', icon: 'account-cog-outline' },
  { key: 'canManageBolgeTelsiz', label: 'Bölge ve Telsiz Yönetimi', icon: 'map-marker-plus' }
];

export default function UserManagementScreen({ currentUser, users, addUser, deleteUser, navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [localUsers, setLocalUsers] = useState(users || []);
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
  const [editingUserId, setEditingUserId] = useState(null);

  // Modals
  const [addUserModalVisible, setAddUserModalVisible] = useState(false);
  const [systemToolsModalVisible, setSystemToolsModalVisible] = useState(false);

  // Yetki paneli
  const [permModalVisible, setPermModalVisible] = useState(false);
  const [selectedUserForPerm, setSelectedUserForPerm] = useState(null);
  const [permLoading, setPermLoading] = useState(false);
  const [tempPerms, setTempPerms] = useState({});

  // Düzenleme paneli
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState(null);
  const [editForm, setEditForm] = useState({ bagli_oldugu_kisi: '', izin_hakki_bu_yil: '20', izin_hakki_devreden: '0', ekip: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [openAmirDropdown, setOpenAmirDropdown] = useState(false);
  const [openEkipDropdown, setOpenEkipDropdown] = useState(false);

  // Supervisor dropdown items
  const supervisorOptions = useMemo(() => {
    return localUsers
      .filter(u => u.rank?.includes('Amir') || u.rank?.includes('Müdür') || u.rank?.includes('Mudur') || u.rank?.includes('Komiser'))
      .map(u => ({ label: `${u.firstName} ${u.lastName} (${u.rank})`, value: u.username }));
  }, [localUsers]);

  useEffect(() => {
    setLocalUsers(users || []);
    if (currentUser?.admin || currentUser?.permissions?.canManageIzin) {
      checkAndRollOverLeaves(users || []);
    }
  }, [users]);

  const checkAndRollOverLeaves = async (allUsers) => {
    const currentYear = new Date().getFullYear();
    let updatesOccurred = false;

    for (const u of allUsers) {
      const guncellemeYili = u.son_izin_guncelleme_yili || currentYear;
      if (guncellemeYili < currentYear) {
        const isIsci = u.rank?.toLowerCase().includes('işçi') || u.rank?.toLowerCase().includes('isci');
        let newDevreden = 0;
        
        if (isIsci) {
          // İşçiler: Önceki devreden + bu yılki unused => Hepsi devrediyor
          newDevreden = (u.izin_hakki_devreden || 0) + (u.izin_hakki_bu_yil || 0);
        } else {
          // Memur: Sadece geçen yılın unused izni devreder. (2 yıl önceki silinir)
          newDevreden = (u.izin_hakki_bu_yil || 0);
        }

        const newBuYil = 20;

        await supabase.from('users').update({
          izin_hakki_devreden: newDevreden,
          izin_hakki_bu_yil: newBuYil,
          son_izin_guncelleme_yili: currentYear
        }).eq('id', u.id);

        updatesOccurred = true;

        try {
          await supabase.from('tutanaklar').insert([{
            turu: 'Bildirim',
            seri_no: `BLD-${Date.now()}-${u.id}`,
            tarih: new Date().toLocaleDateString('tr-TR'),
            detaylar: {
              baslik: 'Yıllık İzin Devri',
              mesaj: `Yeni yıla girildiği için izin haklarınız güncellendi. Devreden İzin: ${newDevreden} gün, Bu Yılki İzin: ${newBuYil} gün.`,
              saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
              gonderen: 'Sistem',
              gonderen_adi: 'Sistem',
              alici_kullanici: u.username
            }
          }]);
        } catch (e) {}
      }
    }

    if (updatesOccurred && typeof window !== 'undefined') {
      // Refresh needed, but we rely on next app restart or real-time for now
    }
  };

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
    if (result.success) {
      Alert.alert('Başarılı', 'Yeni kullanıcı tanımlandı.');
      setForm({ username: '', password: '', firstName: '', lastName: '', role: 'user', rank: 'Zabıta Memuru', sicil: '', canSendMessage: true });
      setOpenRoleDropdown(false);
      setOpenRankDropdown(false);
      setAddUserModalVisible(false);
    } else {
      Alert.alert('Kayıt Hatası', result.message || 'Bir sorun oluştu.');
    }
  };

  const openEditPanel = (userItem) => {
    setSelectedUserForEdit(userItem);
    setEditForm({
      bagli_oldugu_kisi: userItem.bagli_oldugu_kisi || '',
      izin_hakki_bu_yil: (userItem.izin_hakki_bu_yil ?? 20).toString(),
      izin_hakki_devreden: (userItem.izin_hakki_devreden ?? 0).toString(),
      ekip: userItem.permissions?.ekip || ''
    });
    setEditModalVisible(true);
  };

  const saveUserEdits = async () => {
    if (!selectedUserForEdit) return;
    setEditLoading(true);
    try {
      const existingPerms = selectedUserForEdit.permissions || {};
      const newPerms = { ...existingPerms, ekip: editForm.ekip };

      const { error } = await supabase
        .from('users')
        .update({
          bagli_oldugu_kisi: editForm.bagli_oldugu_kisi || null,
          izin_hakki_bu_yil: parseInt(editForm.izin_hakki_bu_yil) || 0,
          izin_hakki_devreden: parseInt(editForm.izin_hakki_devreden) || 0,
          permissions: newPerms
        })
        .eq('id', selectedUserForEdit.id);

      if (error) throw error;

      setLocalUsers(prev => prev.map(u => u.id === selectedUserForEdit.id ? { 
        ...u, 
        bagli_oldugu_kisi: editForm.bagli_oldugu_kisi || null,
        izin_hakki_bu_yil: parseInt(editForm.izin_hakki_bu_yil) || 0,
        izin_hakki_devreden: parseInt(editForm.izin_hakki_devreden) || 0,
        permissions: newPerms
      } : u));

      Alert.alert('Başarılı', 'Kullanıcı bilgileri güncellendi.');
      setEditModalVisible(false);
    } catch (e) {
      Alert.alert('Hata', 'Güncelleme yapılamadı: ' + e.message);
    } finally {
      setEditLoading(false);
    }
  };

  // Yetki panelini aç
  const openPermPanel = (userItem) => {
    setSelectedUserForPerm(userItem);
    // Mevcut yetkileri yükle (permissions sütunundan veya varsayılan)
    const existing = userItem.permissions || {};
    const defaults = {};
    PERMISSIONS.forEach(p => {
      defaults[p.key] = existing[p.key] !== undefined ? existing[p.key] : true;
    });
    setTempPerms(defaults);
    setPermModalVisible(true);
  };

  // Yetkileri kaydet
  const savePermissions = async () => {
    if (!selectedUserForPerm) return;
    setPermLoading(true);
    try {
      const finalPerms = { ...(selectedUserForPerm.permissions || {}), ...tempPerms };
      const { error } = await supabase
        .from('users')
        .update({ permissions: finalPerms, can_send_message: tempPerms.canSendMessage })
        .eq('id', selectedUserForPerm.id);

      if (error) throw error;

      setLocalUsers(prev =>
        prev.map(u => u.id === selectedUserForPerm.id
          ? { ...u, permissions: finalPerms, canSendMessage: tempPerms.canSendMessage }
          : u
        )
      );
      
      // Kullanıcıya bildirim gönder
      try {
        await supabase.from('tutanaklar').insert([{
          turu: 'Bildirim',
          seri_no: `BLD-${Date.now()}`,
          tarih: new Date().toLocaleDateString('tr-TR'),
          detaylar: {
            baslik: 'Yetkileriniz Güncellendi',
            mesaj: 'Hesap yetkileriniz sistem yöneticisi tarafından güncellenmiştir. Değişiklikleri görmek için uygulamayı kapatıp açmanız gerekebilir.',
            saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            gonderen: currentUser?.username || 'Sistem',
            gonderen_adi: 'Sistem Yöneticisi',
            alici_kullanici: selectedUserForPerm.username
          }
        }]);
      } catch (e) { console.log('Bildirim gönderilemedi', e); }

      Alert.alert('Başarılı', `${selectedUserForPerm.firstName} ${selectedUserForPerm.lastName} için yetkiler güncellendi.`);
      setPermModalVisible(false);
    } catch (err) {
      Alert.alert('Hata', 'Yetkiler kaydedilemedi: ' + (err.message || err));
    } finally {
      setPermLoading(false);
    }
  };

  // Yönetici Yetkisi Ver / Al
  const toggleAdmin = async (userItem) => {
    if (userItem.username === currentUser?.username) return;
    try {
      const newAdminStatus = !userItem.admin;
      let updatePayload = { admin: newAdminStatus };
      
      if (!newAdminStatus) {
        let newPermissions = { ...(userItem.permissions || {}) };
        
        PERMISSIONS.forEach(p => {
          if (newPermissions[p.key] !== true) {
            newPermissions[p.key] = false;
          }
        });
        
        const additionalKeys = [
          'canAssignPermissions', 'canCreateSikayet', 'canAssignTakip', 
          'viewCezaIslemleri', 'viewYonetmelik', 'viewSikayet', 'viewTakip', 
          'viewMesaj', 'viewTeblig', 'viewSikayetHarita', 'viewCanliTakip'
        ];
        additionalKeys.forEach(k => {
          if (newPermissions[k] !== true) {
            newPermissions[k] = false;
          }
        });
        
        updatePayload.permissions = newPermissions;
      }

      const { error } = await supabase.from('users').update(updatePayload).eq('id', userItem.id);
      if (error) throw error;
      setLocalUsers(prev => prev.map(u => u.id === userItem.id ? { ...u, ...updatePayload } : u));
      
      // Kullanıcıya bildirim gönder
      try {
        await supabase.from('tutanaklar').insert([{
          turu: 'Bildirim',
          seri_no: `BLD-${Date.now()}`,
          tarih: new Date().toLocaleDateString('tr-TR'),
          detaylar: {
            baslik: 'Yönetici Yetkisi',
            mesaj: `Yönetici yetkiniz ${!userItem.admin ? 'aktif edildi' : 'kaldırıldı'}.`,
            saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            gonderen: currentUser?.username || 'Sistem',
            gonderen_adi: 'Sistem Yöneticisi',
            alici_kullanici: userItem.username
          }
        }]);
      } catch (e) { console.log('Bildirim gönderilemedi', e); }
    } catch (err) {
      Alert.alert('Hata', 'Yönetici yetkisi değiştirilemedi: ' + (err.message || err));
    }
  };

    // Vekalet Ver / Geri Al
    const toggleVekalet = async (userItem) => {
      const isMudur = currentUser?.rank?.toLowerCase().includes('müdür') || currentUser?.rank?.toLowerCase().includes('mudur');
      if (!isMudur) {
        Alert.alert('Yetkisiz İşlem', 'Sadece Müdür rütbesine sahip kullanıcılar vekalet verebilir veya alabilir.');
        return;
      }

      if (userItem.username === currentUser?.username) {
        Alert.alert('Hata', 'Kendinize vekalet veremezsiniz.');
        return;
      }
      
      const isCurrentlyVekil = userItem.permissions?.vekalet_durumu?.active === true;
      const newVekaletDurumu = isCurrentlyVekil 
        ? { active: false } 
        : { asil_mudur: currentUser?.username, active: true };
      
      const newPerms = { ...(userItem.permissions || {}), vekalet_durumu: newVekaletDurumu };

      Alert.alert(
        isCurrentlyVekil ? 'Vekaleti Geri Al' : 'Vekalet Ver',
        `${userItem.firstName} ${userItem.lastName} adlı kullanıcıya ${isCurrentlyVekil ? 'verdiğiniz vekaleti geri almak' : 'vekalet vermek (Müdür yetkileri aktarmak)'} istediğinizden emin misiniz?`,
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Evet', onPress: async () => {
              try {
                const { error } = await supabase
                  .from('users')
                  .update({ permissions: newPerms })
                  .eq('id', userItem.id);
                
                if (error) throw error;
                
                setLocalUsers(prev => prev.map(u => u.id === userItem.id ? { ...u, permissions: newPerms } : u));
                
                // Kullanıcıya bildirim gönder
                try {
                  await supabase.from('tutanaklar').insert([{
                    turu: 'Bildirim',
                    seri_no: `BLD-${Date.now()}`,
                    tarih: new Date().toLocaleDateString('tr-TR'),
                    detaylar: {
                      baslik: 'Vekalet Durumu',
                      mesaj: isCurrentlyVekil 
                        ? 'Size tanımlanan Müdür vekaleti geri alınmıştır.' 
                        : 'Size Müdür vekaleti atanmıştır. Artık müdür işlemlerini yapabilirsiniz.',
                      saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                      gonderen: currentUser?.username || 'Sistem',
                      gonderen_adi: 'Sistem Yöneticisi',
                      alici_kullanici: userItem.username
                    }
                  }]);
                } catch (e) { console.log('Bildirim gönderilemedi', e); }

                Alert.alert('Başarılı', `Vekalet işlemi başarıyla ${isCurrentlyVekil ? 'iptal edildi' : 'tanımlandı'}.`);
              } catch (e) {
                Alert.alert('Hata', 'İşlem sırasında bir hata oluştu: ' + e.message);
              }
            } 
          }
        ]
      );
    };

  // Kullanıcı Aktif / Pasif yapma
  const toggleUserActive = async (userItem) => {
    if (userItem.username === currentUser?.username) {
      Alert.alert('Hata', 'Kendi hesabınızı pasife alamazsınız.');
      return;
    }
    try {
      const newStatus = !userItem.active;
      const { error } = await supabase
        .from('users')
        .update({ active: newStatus })
        .eq('id', userItem.id);

      if (error) throw error;

      setLocalUsers(prev =>
        prev.map(u => u.id === userItem.id ? { ...u, active: newStatus } : u)
      );
    } catch (err) {
      Alert.alert('Hata', 'Durum değiştirilemedi: ' + (err.message || err));
    }
  };

  const confirmDelete = (usernameToDelete) => {
    if (usernameToDelete === currentUser?.username) {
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
      'Tüm Belediye Ücret Tarifesi kayıtlarının seri numaralarını yeni formata dönüştürmek üzeresiniz. Devam edilsin mi?',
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
                  await supabase.from('tutanaklar').update({ seri_no: newNo }).eq('id', item.id);
                }
              }
              Alert.alert('Başarılı', 'Tüm kayıtlar yeni formata başarıyla dönüştürüldü.');
            } catch (err) {
              Alert.alert('Hata', 'Güncelleme sırasında bir hata oluştu: ' + err.message);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.topActionBar}>
        <View>
          <Text style={styles.brand}>Kullanıcı Yönetimi</Text>
          <Text style={styles.subtitle}>Ekip arkadaşlarını ve yetkileri yönet</Text>
        </View>
        <View style={styles.topActionRight}>
          <Pressable style={[styles.topActionBtn, { backgroundColor: '#eab308', marginRight: 8, width: 'auto', paddingHorizontal: 12, borderRadius: 10 }]} onPress={() => navigation.navigate('SendNotificationScreen')}>
            <MaterialCommunityIcons name="bell-ring" size={20} color="#fff" />
            <Text style={[styles.topActionText, { marginLeft: 6 }]}>Bildirim Gönder</Text>
          </Pressable>
          <Pressable style={[styles.topActionBtn, { backgroundColor: '#10b981', marginRight: 8, width: 'auto', paddingHorizontal: 12, borderRadius: 10 }]} onPress={() => navigation.navigate('UpdateUser')}>
            <MaterialCommunityIcons name="account-edit" size={20} color="#fff" />
            <Text style={[styles.topActionText, { marginLeft: 6 }]}>Personel Güncelle</Text>
          </Pressable>
          <Pressable style={[styles.topActionBtn, { marginRight: 8 }]} onPress={() => navigation.navigate('CreateUser')}>
            <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
          </Pressable>
          <Pressable style={[styles.topActionBtn, { backgroundColor: '#64748b' }]} onPress={() => setSystemToolsModalVisible(true)}>
            <MaterialCommunityIcons name="cog" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>


        {/* Kayıtlı Kullanıcılar */}
        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Kayıtlı Kullanıcılar</Text>
          {localUsers.map((item) => (
            <View key={item.username} style={styles.userRow}>
              {/* Sol: İsim & bilgi */}
              <View style={styles.userInfo}>
                <View style={styles.userNameRow}>
                  <Text style={styles.userName}>{item.firstName} {item.lastName}</Text>
                  {/* Aktif / Pasif rozeti */}
                  <View style={[styles.statusBadge, { backgroundColor: item.active === false ? '#fee2e2' : '#d1fae5' }]}>
                    <Text style={[styles.statusText, { color: item.active === false ? '#dc2626' : '#059669' }]}>
                      {item.active === false ? 'Pasif' : 'Aktif'}
                    </Text>
                  </View>
                  {item.admin && (
                    <View style={styles.adminBadge}>
                      <Text style={styles.adminBadgeText}>YÖNETİCİ</Text>
                    </View>
                  )}
                  {item.permissions?.vekalet_durumu?.active && (
                    <View style={[styles.adminBadge, { backgroundColor: '#fef08a' }]}>
                      <Text style={[styles.adminBadgeText, { color: '#854d0e' }]}>VEKİL</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.userMeta}>{item.username} • {item.rank} • Sicil: {item.sicil || '-'}</Text>
              </View>

              {/* Sağ: Butonlar */}
              <View style={styles.actionRow}>
                {item.username !== currentUser?.username && (
                  <>
                    {/* Vekalet Atama (Sadece Müdür Görebilir) */}
                    {(currentUser?.admin || currentUser?.rank?.toLowerCase().includes('müdür') || currentUser?.rank?.toLowerCase().includes('mudur')) && (
                      <Pressable
                        style={[styles.actionBtn, { backgroundColor: item.permissions?.vekalet_durumu?.active ? '#fef08a' : '#f3f4f6' }]}
                        onPress={() => toggleVekalet(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <MaterialCommunityIcons name="star-shooting" size={20} color={item.permissions?.vekalet_durumu?.active ? '#854d0e' : '#9ca3af'} />
                      </Pressable>
                    )}

                    {/* Düzenle / İzin - Amir Atama */}
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: '#e0f2fe' }]}
                      onPress={() => openEditPanel(item)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <MaterialCommunityIcons name="account-edit" size={20} color="#0284c7" />
                    </Pressable>

                    {/* Yetki Atama */}
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: '#ede9fe' }]}
                      onPress={() => openPermPanel(item)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <MaterialCommunityIcons name="shield-account" size={20} color="#7c3aed" />
                    </Pressable>

                    {/* Aktif / Pasif */}
                    {(currentUser?.rank?.toLowerCase().includes('müdür') || currentUser?.admin) && (
                      <Pressable
                        style={[styles.actionBtn, { backgroundColor: item.active === false ? '#d1fae5' : '#fee2e2' }]}
                        onPress={() => toggleUserActive(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <MaterialCommunityIcons
                          name={item.active === false ? 'account-check' : 'account-off'}
                          size={20}
                          color={item.active === false ? '#059669' : '#dc2626'}
                        />
                      </Pressable>
                    )}

                    {/* Yönetici Atama */}
                    {(currentUser?.rank?.toLowerCase().includes('müdür') || currentUser?.admin) && (
                      <Pressable
                        style={[styles.actionBtn, { backgroundColor: item.admin ? '#dbeafe' : '#f3f4f6' }]}
                        onPress={() => toggleAdmin(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <MaterialCommunityIcons name="security" size={20} color={item.admin ? '#1d4ed8' : '#9ca3af'} />
                      </Pressable>
                    )}

                    {/* Sil */}
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: '#fef2f2' }]}
                      onPress={() => confirmDelete(item.username, item.admin)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={20} color="#dc2626" />
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          ))}
        </View>

      </ScrollView>

      {/* KULLANICI DÜZENLEME MODALİ (Bağlı Kişi ve İzin Hakları) */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="account-edit" size={26} color="#0284c7" />
              <Text style={styles.modalTitle}>Kullanıcı Düzenle</Text>
              <Pressable onPress={() => setEditModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            {selectedUserForEdit && (
              <Text style={styles.modalSubtitle}>
                {selectedUserForEdit.firstName} {selectedUserForEdit.lastName} ({selectedUserForEdit.rank})
              </Text>
            )}

            <ScrollView style={{ marginTop: 10 }}>
              {/* Amir Seçimi */}
              <View style={[styles.inputGroup, { zIndex: 50 }]}>
                <Text style={styles.inputLabel}>Bağlı Olduğu Amir / Komiser</Text>
                <Pressable
                  style={[styles.input, { justifyContent: 'center' }]}
                  onPress={() => setOpenAmirDropdown(!openAmirDropdown)}
                >
                  <Text style={{ color: editForm.bagli_oldugu_kisi ? theme.text : '#8695a8' }}>
                    {editForm.bagli_oldugu_kisi 
                      ? (supervisorOptions.find(o => o.value === editForm.bagli_oldugu_kisi)?.label || editForm.bagli_oldugu_kisi)
                      : 'Amir/Komiser Seçin...'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={20} color={theme.textSecondary} style={{ position: 'absolute', right: 15 }} />
                </Pressable>

                {openAmirDropdown && (
                  <View style={styles.dropdownList}>
                    <Pressable
                      style={styles.dropdownItem}
                      onPress={() => { setEditForm({ ...editForm, bagli_oldugu_kisi: '' }); setOpenAmirDropdown(false); }}
                    >
                      <Text style={styles.dropdownItemText}>Yok (En Üst Düzey)</Text>
                    </Pressable>
                    {supervisorOptions.map((opt, i) => (
                      <Pressable
                        key={i}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setEditForm({ ...editForm, bagli_oldugu_kisi: opt.value });
                          setOpenAmirDropdown(false);
                        }}
                      >
                        <Text style={styles.dropdownItemText}>{opt.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              {/* Ekip Seçimi */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Ekip Ataması</Text>
                <Pressable
                  style={styles.dropdownButton}
                  onPress={() => setOpenEkipDropdown(!openEkipDropdown)}
                >
                  <Text style={styles.dropdownButtonText}>
                    {editForm.ekip ? editForm.ekip : 'Ekip Yok'}
                  </Text>
                  <MaterialCommunityIcons name={openEkipDropdown ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
                </Pressable>
                {openEkipDropdown && (
                  <View style={styles.dropdownList}>
                    {['Ekip Yok', 'Ekip 1', 'Ekip 2', 'Ekip 3', 'Ekip 4', 'Ekip 5', 'Mobil Ekip', 'Gece Ekibi'].map((ekipName, i) => {
                      const val = ekipName === 'Ekip Yok' ? '' : ekipName;
                      return (
                        <Pressable
                          key={i}
                          style={styles.dropdownItem}
                          onPress={() => {
                            setEditForm({ ...editForm, ekip: val });
                            setOpenEkipDropdown(false);
                          }}
                        >
                          <Text style={styles.dropdownItemText}>{ekipName}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* İzin Hakları */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Bu Yılki İzin Hakkı (Gün)</Text>
                <TextInput
                  value={editForm.izin_hakki_bu_yil}
                  onChangeText={(val) => setEditForm(prev => ({ ...prev, izin_hakki_bu_yil: val }))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Geçen Yıldan Devreden İzin (Gün)</Text>
                <TextInput
                  value={editForm.izin_hakki_devreden}
                  onChangeText={(val) => setEditForm(prev => ({ ...prev, izin_hakki_devreden: val }))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <Pressable style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={saveUserEdits} disabled={editLoading}>
                <MaterialCommunityIcons name="content-save" size={18} color="#fff" />
                <Text style={styles.saveBtnText}>{editLoading ? 'Kaydediliyor...' : 'Kaydet'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* YETKİ ATAMA MODALİ */}
      <Modal
        visible={permModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPermModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="shield-account" size={26} color="#7c3aed" />
              <Text style={styles.modalTitle}>
                Yetki Atama
              </Text>
              <Pressable onPress={() => setPermModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            {selectedUserForPerm && (
              <Text style={styles.modalSubtitle}>
                {selectedUserForPerm.firstName} {selectedUserForPerm.lastName} ({selectedUserForPerm.rank})
              </Text>
            )}

            <ScrollView style={styles.permList}>
              {PERMISSIONS.map((perm) => (
                <View key={perm.key} style={styles.permRow}>
                  <View style={styles.permInfo}>
                    <MaterialCommunityIcons name={perm.icon} size={22} color={theme.primary} />
                    <Text style={styles.permLabel}>{perm.label}</Text>
                  </View>
                  <Switch
                    value={tempPerms[perm.key] !== false}
                    onValueChange={(val) => setTempPerms(prev => ({ ...prev, [perm.key]: val }))}
                    trackColor={{ false: '#fca5a5', true: '#6ee7b7' }}
                    thumbColor={tempPerms[perm.key] !== false ? '#059669' : '#dc2626'}
                  />
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <Pressable style={styles.cancelBtn} onPress={() => setPermModalVisible(false)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={savePermissions} disabled={permLoading}>
                <MaterialCommunityIcons name="content-save" size={18} color="#fff" />
                <Text style={styles.saveBtnText}>{permLoading ? 'Kaydediliyor...' : 'Kaydet'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* YENİ KULLANICI MODALİ */}
      <Modal visible={addUserModalVisible} transparent animationType="slide" onRequestClose={() => setAddUserModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="account-plus" size={26} color={theme.primary} />
              <Text style={styles.modalTitle}>Yeni Kullanıcı Oluştur</Text>
              <Pressable onPress={() => setAddUserModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ marginTop: 10 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Yeni Kullanıcı Formu */}
        <View style={{ paddingBottom: 20 }}>
          

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kullanıcı Adı</Text>
            <TextInput
              value={form.username}
              onChangeText={(value) => setForm((prev) => ({ ...prev, username: value }))}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              placeholder="kullanici_adi"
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
            <Text style={styles.inputLabel}>Åifre</Text>
            <TextInput
              value={form.password}
              onChangeText={(value) => setForm((prev) => ({ ...prev, password: value }))}
              secureTextEntry
              style={styles.input}
              placeholder="••••••"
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
                placeholder="Ad"
                placeholderTextColor="#8695a8"
              />
            </View>
            <View style={styles.halfInputGroup}>
              <Text style={styles.inputLabel}>Soyad</Text>
              <TextInput
                value={form.lastName}
                onChangeText={(value) => setForm((prev) => ({ ...prev, lastName: value }))}
                style={styles.input}
                placeholder="Soyad"
                placeholderTextColor="#8695a8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kullanıcı Türü</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => { setOpenRoleDropdown((prev) => !prev); setOpenRankDropdown(false); }}
            >
              <Text style={styles.dropdownText}>{roleOptions.find((item) => item.value === form.role)?.label}</Text>
              <MaterialCommunityIcons name={openRoleDropdown ? 'chevron-up' : 'chevron-down'} size={20} color={theme.primary} />
            </Pressable>
            {openRoleDropdown ? (
              <View style={styles.dropdownList}>
                {roleOptions.map((option) => (
                  <Pressable key={option.value} style={styles.dropdownItem}
                    onPress={() => { setForm((prev) => ({ ...prev, role: option.value })); setOpenRoleDropdown(false); }}>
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
              onPress={() => { setOpenRankDropdown((prev) => !prev); setOpenRoleDropdown(false); }}
            >
              <Text style={styles.dropdownText}>{form.rank}</Text>
              <MaterialCommunityIcons name={openRankDropdown ? 'chevron-up' : 'chevron-down'} size={20} color={theme.primary} />
            </Pressable>
            {openRankDropdown ? (
              <View style={styles.dropdownList}>
                {rankOptions.map((rank) => (
                  <Pressable key={rank} style={styles.dropdownItem}
                    onPress={() => { setForm((prev) => ({ ...prev, rank })); setOpenRankDropdown(false); }}>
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
              placeholder="0001"
              placeholderTextColor="#8695a8"
              keyboardType="numeric"
            />
          </View>

          <Pressable
            style={[styles.button, usernameExists && styles.buttonDisabled]}
            onPress={handleCreateUser}
            disabled={usernameExists}
          >
            <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
            <Text style={styles.buttonText}>  Yeni Kullanıcı Tanımla</Text>
          </Pressable>
        </View>


            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* SİSTEM ARAÇLARI MODALİ */}
      <Modal visible={systemToolsModalVisible} transparent animationType="fade" onRequestClose={() => setSystemToolsModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="cog" size={26} color="#64748b" />
              <Text style={styles.modalTitle}>Sistem Araçları</Text>
              <Pressable onPress={() => setSystemToolsModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
        {/* Sistem Araçları */}
        <View style={{ paddingVertical: 10 }}>
          <Text style={styles.sectionTitle}>Sistem Araçları</Text>
          <Text style={styles.subtitle}>Eski kayıtları yeni seri no formatına dönüştürür.</Text>
          <Pressable
            style={[styles.button, { backgroundColor: '#6f42c1', marginTop: 15, flexDirection: 'row', justifyContent: 'center' }]}
            onPress={handleMigrateSeriNo}
          >
            <MaterialCommunityIcons name="database-sync" size={20} color="#fff" />
            <Text style={styles.buttonText}>  Seri No Formatını Güncelle</Text>
          </Pressable>
        </View>

          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.background },
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  topActionRight: {
    flexDirection: 'row',
    gap: 12,
  },
  topActionBtn: {
    backgroundColor: theme.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: theme.primary,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  topActionText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContainer: { padding: 16 },
  header: { marginBottom: 20 },
  brand: { fontSize: 24, fontWeight: '700', color: theme.primary },
  subtitle: { marginTop: 6, color: theme.textSecondary, fontSize: 14 },
  formCard: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: theme.primary, marginBottom: 14 },
  inputGroup: { marginBottom: 12 },
  rowGroup: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInputGroup: { width: '48%' },
  inputLabel: { color: theme.textSecondary, marginBottom: 6, fontWeight: '600', fontSize: 13 },
  input: {
    backgroundColor: isDarkMode ? '#1e293b' : '#f5f8fc',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.border,
    color: theme.text,
    fontSize: 14,
  },
  dropdown: {
    backgroundColor: isDarkMode ? '#1e293b' : '#f5f8fc',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { color: theme.text, fontSize: 14 },
  dropdownList: {
    marginTop: 6,
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    overflow: 'hidden',
  },
  dropdownItem: { paddingVertical: 12, paddingHorizontal: 14 },
  dropdownItemText: { color: theme.primary, fontSize: 14 },
  usernameError: { marginTop: 5, color: '#c92c2c', fontWeight: '600', fontSize: 12 },
  usernameOk: { marginTop: 5, color: '#2f9e44', fontWeight: '600', fontSize: 12 },
  button: {
    backgroundColor: theme.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  buttonDisabled: { backgroundColor: '#7a9dc1' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  listCard: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  userInfo: { flex: 1, marginRight: 8 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  userName: { fontSize: 15, fontWeight: '700', color: theme.text },
  userMeta: { color: theme.textSecondary, marginTop: 3, fontSize: 12 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 11, fontWeight: '700' },
  adminBadge: { backgroundColor: '#dbeafe', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  adminBadgeText: { fontSize: 10, fontWeight: '700', color: '#1d4ed8' },
  actionRow: { flexDirection: 'row', gap: 6 },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: theme.text, marginLeft: 10, flex: 1 },
  modalClose: { padding: 4 },
  modalSubtitle: { color: theme.textSecondary, fontSize: 14, marginBottom: 16 },
  permList: { maxHeight: 360 },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  permInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  permLabel: { fontSize: 14, color: theme.text, fontWeight: '500' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: isDarkMode ? '#334155' : '#f1f5f9',
  },
  cancelBtnText: { color: theme.textSecondary, fontWeight: '600', fontSize: 15 },
  saveBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#7c3aed',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
