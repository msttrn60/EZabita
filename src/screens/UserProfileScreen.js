import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import { getFontSize } from '../utils/responsive';
import { Picker } from '@react-native-picker/picker';

const CLOTHING_TYPES = [
  { key: 'sapka', label: 'Şapka Bedeni' },
  { key: 'mont', label: 'Mont Bedeni' },
  { key: 'gomlek', label: 'Gömlek Bedeni' },
  { key: 'pantolon', label: 'Pantolon Bedeni' },
  { key: 'ayakkabi', label: 'Ayakkabı Numarası' },
];

export default function UserProfileScreen({ user, route, navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    username: user?.username || '',
    first_name: user?.firstName || '',
    last_name: user?.lastName || '',
    rank: user?.rank || '',
    sicil: user?.sicil || '',
    admin: user?.admin || false,
    can_send_message: user?.canSendMessage !== false,
    tc_no: '',
    baba_adi: '',
    anne_adi: '',
    email: '',
    telefon: '',
    acil_yakini: '',
    acil_telefon: '',
    profile_picture: null,
    clothing_sizes: {},
    password: '',
    eski_sifre: '',
    yeni_sifre: '',
    yeni_sifre_tekrar: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('username', user.username)
        .single();
      
      if (error) throw error;
      
      if (data) {
        setProfile({
          username: data.username || '',
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          rank: data.rank || '',
          sicil: data.sicil || '',
          admin: data.admin || false,
          can_send_message: data.can_send_message !== false,
          tc_no: data.tc_no || '',
          baba_adi: data.baba_adi || '',
          anne_adi: data.anne_adi || '',
          email: data.email || '',
          telefon: data.telefon || '',
          acil_yakini: data.acil_yakini || '',
          acil_telefon: data.acil_telefon || '',
          password: data.password || '',
          profile_picture: data.profile_picture || null,
          clothing_sizes: data.permissions?.clothing_sizes || data.clothing_sizes || {},
          permissions: data.permissions || {}
        });
      }
    } catch (error) {
      console.error("Profil yüklenemedi:", error);
      Alert.alert("Uyarı", "Profil bilgileri yüklenirken bir sorun oluştu. Veritabanı sütunları eksik olabilir.");
    } finally {
      setLoading(false);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galerinize erişim izni vermeniz gerekiyor.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.2, // Kompresyon
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      const base64Img = `data:image/jpeg;base64,${asset.base64}`;
      setProfile(prev => ({ ...prev, profile_picture: base64Img }));
      
      // Hemen veritabanına kaydet
      try {
        await supabase
          .from('users')
          .update({ profile_picture: base64Img })
          .eq('username', profile.username);
      } catch (e) {
        console.error("Resim anında kaydedilemedi", e);
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          first_name: profile.first_name,
          last_name: profile.last_name,
          rank: profile.rank,
          sicil: profile.sicil,
          tc_no: profile.tc_no,
          baba_adi: profile.baba_adi,
          anne_adi: profile.anne_adi,
          email: profile.email,
          telefon: profile.telefon,
          acil_yakini: profile.acil_yakini,
          acil_telefon: profile.acil_telefon,
          profile_picture: profile.profile_picture,
          clothing_sizes: profile.clothing_sizes
        })
        .eq('username', profile.username);

      if (error) throw error;
      Alert.alert("Başarılı", "Profiliniz güncellendi. (Değişikliklerin her yerde aktif olması için çıkış yapıp tekrar girmeniz gerekebilir.)");
      navigation.goBack();
    } catch (error) {
      console.error("Kaydetme hatası:", error);
      Alert.alert("Hata", "Bilgiler kaydedilemedi. Supabase veritabanında sütunların (tc_no, baba_adi vb.) eklendiğinden emin olun.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!profile.eski_sifre || !profile.yeni_sifre || !profile.yeni_sifre_tekrar) {
      Alert.alert("Uyarı", "Lütfen şifre alanlarını eksiksiz doldurun.");
      return;
    }
    if (profile.eski_sifre !== profile.password) {
      Alert.alert("Hata", "Eski şifreniz yanlış.");
      return;
    }
    if (profile.yeni_sifre !== profile.yeni_sifre_tekrar) {
      Alert.alert("Hata", "Yeni şifre ile yeni şifre tekrarı eşleşmiyor.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ password: profile.yeni_sifre })
        .eq('username', profile.username);
      if (error) throw error;
      Alert.alert("Başarılı", "Şifreniz başarıyla güncellendi.");
      setProfile(prev => ({ ...prev, password: profile.yeni_sifre, eski_sifre: '', yeni_sifre: '', yeni_sifre_tekrar: '' }));
    } catch (error) {
      console.error("Şifre hatası:", error);
      Alert.alert("Hata", "Şifre güncellenemedi.");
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

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#103d7d" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        
        {/* Avatar Alanı */}
        <View style={styles.avatarContainer}>
          <TouchableOpacity onPress={handlePickImage} style={styles.avatarButton}>
            {profile.profile_picture ? (
              <Image source={{ uri: profile.profile_picture }} style={styles.avatarImage} />
            ) : (
              <MaterialCommunityIcons name="account-circle" size={100} color="#103d7d" style={{ backgroundColor: 'transparent' }} />
            )}
            <View style={styles.avatarEditBadge}>
              <MaterialCommunityIcons name="pencil" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userNameText}>{profile.first_name} {profile.last_name}</Text>
          <Text style={styles.userRankText}>{profile.rank}</Text>
        </View>

        {/* Dilekçe Butonu */}
        <TouchableOpacity 
          style={[styles.saveButton, { backgroundColor: '#10b981', marginTop: -10, marginBottom: 20, flexDirection: 'row', justifyContent: 'center' }]} 
          onPress={() => navigation.navigate('Dilekce')}
        >
          <MaterialCommunityIcons name="text-box-edit-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.saveButtonText}>Dilekçe Yaz / Dilekçelerim</Text>
        </TouchableOpacity>

        {/* Temel Bilgiler */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Temel Bilgiler</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ad</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.first_name} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Soyad</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.last_name} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Rütbe / Ünvan</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.rank} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Sicil No</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.sicil} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>TC Kimlik No</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.tc_no} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Baba Adı</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.baba_adi} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Anne Adı</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.anne_adi} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-mail</Text>
            <TextInput style={styles.input} value={profile.email} onChangeText={(v) => setProfile(p => ({...p, email: v}))} keyboardType="email-address" autoCapitalize="none" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Telefon Numarası</Text>
            <TextInput style={styles.input} value={profile.telefon} onChangeText={(v) => setProfile(p => ({...p, telefon: v}))} keyboardType="phone-pad" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Acil Durumlarda Haber Verilecek Yakını</Text>
            <TextInput style={styles.input} value={profile.acil_yakini} onChangeText={(v) => setProfile(p => ({...p, acil_yakini: v}))} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Acil Durum Telefon Numarası</Text>
            <TextInput style={styles.input} value={profile.acil_telefon} onChangeText={(v) => setProfile(p => ({...p, acil_telefon: v}))} keyboardType="phone-pad" />
          </View>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Bilgileri Kaydet</Text>}
          </TouchableOpacity>
        </View>

        {/* Şifre Değiştirme */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Şifre Değiştirme</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Eski Şifre</Text>
            <TextInput
              style={styles.input}
              value={profile.eski_sifre}
              onChangeText={(text) => setProfile({ ...profile, eski_sifre: text })}
              secureTextEntry
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Yeni Şifre</Text>
            <TextInput
              style={styles.input}
              value={profile.yeni_sifre}
              onChangeText={(text) => setProfile({ ...profile, yeni_sifre: text })}
              secureTextEntry
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Yeni Şifre Tekrar</Text>
            <TextInput
              style={styles.input}
              value={profile.yeni_sifre_tekrar}
              onChangeText={(text) => setProfile({ ...profile, yeni_sifre_tekrar: text })}
              secureTextEntry
            />
          </View>
          <TouchableOpacity style={[styles.saveButton, { backgroundColor: '#eab308' }]} onPress={handlePasswordUpdate} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Şifre Güncelle</Text>}
          </TouchableOpacity>
        </View>

        {/* Kıyafet Bedenleri */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kıyafet Bedenleri</Text>
          {CLOTHING_TYPES.map(type => (
            <View key={type.key} style={styles.inputGroup}>
              <Text style={styles.label}>{type.label}</Text>
              <TextInput 
                style={styles.input} 
                value={profile.clothing_sizes?.[type.key] || ''} 
                onChangeText={(v) => updateClothingSize(type.key, v)} 
                placeholder="Örn: M, 42, XXL..."
              />
            </View>
          ))}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Kıyafet Bilgilerini Kaydet</Text>}
          </TouchableOpacity>
        </View>

        {/* Sistem Bilgileri (Read-Only) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sistem İzinleri (Değiştirilemez)</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Kullanıcı Adı (Giriş ID)</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.username} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Yönetici Yetkisi</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.admin ? 'Evet (Yönetici)' : 'Hayır (Standart)'} editable={false} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mesaj Gönderme İzni</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={profile.can_send_message ? 'Açık' : 'Kapalı'} editable={false} />
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContainer: { padding: 15, paddingBottom: 40 },
  avatarContainer: { alignItems: 'center', marginBottom: 20 },
  avatarButton: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center',
    marginBottom: 10, elevation: 3, shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 2 }
  },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#103d7d', justifyContent: 'center', alignItems: 'center' },
  avatarEditBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#dc2626', width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff'
  },
  userNameText: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  userRankText: { fontSize: 14, color: '#64748b', marginTop: 2 },
  section: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 15, elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#103d7d', marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 5 },
  inputGroup: { marginBottom: 12 },
  label: { fontSize: 12, color: '#64748b', marginBottom: 4, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, padding: 10, fontSize: 14, color: '#1e293b', backgroundColor: '#fff' },
  disabledInput: { backgroundColor: '#f1f5f9', color: '#94a3b8' },
  saveButton: { backgroundColor: '#103d7d', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
