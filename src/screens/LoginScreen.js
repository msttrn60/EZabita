import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function LoginScreen({ navigation, users, onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const previewUser = useMemo(
    () => users?.find((user) => user.username.toLowerCase() === username.toLowerCase()),
    [username, users]
  );

  const handleSubmit = () => {
    if (!username.trim() || !password) {
      Alert.alert('Eksik Bilgi', 'Lütfen kullanıcı adı ve şifre girin.');
      return;
    }

    const success = onLogin(username.trim(), password);
    if (!success) {
      Alert.alert('Giriş Hatası', 'Kullanıcı adı veya şifre hatalı.');
      return;
    }

    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.card}>
          <View style={styles.logoWrapper}>
            <Image source={require('../../assets/mudanya-logo.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.title}>E-Zabıta Girişi</Text>
          <Text style={styles.subtitle}>Kullanıcı adı ve şifreyle giriş yapın.</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kullanıcı Adı</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              placeholder="Kullanıcı Adı Giriniz"
              placeholderTextColor="#8695a8"
            />
            
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Şifre</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
              placeholder="Şifre Giriniz"
              placeholderTextColor="#8695a8"
            />
            
          </View>

          <View style={styles.checkboxRow}>
            <View style={[styles.checkbox, previewUser?.admin && styles.checkboxChecked]}>
              {previewUser?.admin ? (
                <MaterialCommunityIcons name="check" size={18} color="#fff" />
              ) : null}
            </View>
            <Text style={styles.checkboxLabel}>Yönetici</Text>
          </View>

          <Pressable style={styles.button} onPress={handleSubmit}>
            <Text style={styles.buttonText}>Giriş Yap</Text>
          </Pressable>

          <Text style={styles.note}>
            Bu uygulama sadece Mudanya Belediyesi Zabıta personeli içindir. Lütfen kullanıcı adınızı ve şifrenizi güvenli bir şekilde saklayın. Herhangi bir sorun yaşarsanız, Bilgi İşlem departmanıyla iletişime geçin.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#eef2f8',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  avatar: {
    alignSelf: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#103d7d',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    color: '#3d576f',
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 22,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    color: '#556977',
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#103d7d',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: '#103d7d',
    borderColor: '#103d7d',
  },
  checkboxLabel: {
    color: '#24364d',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#103d7d',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 18,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 18,
  },
  helperText: {
    color: '#8695a8',
    fontSize: 13,
    marginTop: 6,
  },
  note: {
    color: '#6a7d8f',
    textAlign: 'center',
    lineHeight: 20,
  },
});
