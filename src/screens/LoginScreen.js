import { useTheme } from '../context/ThemeContext';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable, Alert, KeyboardAvoidingView, Platform, Image, ImageBackground, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function LoginScreen({ navigation, users, onLogin }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const previewUser = useMemo(
    () => {
      const normalizedInput = username.trim().toLowerCase();
      if (!normalizedInput || !users) return null;
      return users.find((user) => user?.username?.toLowerCase() === normalizedInput);
    },
    [username, users]
  );

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (isLoading) return; // prevent double clicks
    
    if (!username.trim() || !password) {
      Alert.alert('Eksik Bilgi', 'Lütfen kullanıcı adı ve şifre girin.');
      return;
    }

    setIsLoading(true);
    const result = await onLogin(username.trim(), password);
    setIsLoading(false);
    
    if (result === false || (result && result.success === false)) {
      Alert.alert('Giriş Hatası', result.message || 'Kullanıcı adı veya şifre hatalı.');
      return;
    }
  };

  return (
    <ImageBackground 
      source={require('../../kullanıcı_arka_plan.png')} 
      style={styles.backgroundImage}
      resizeMode="cover"
      imageStyle={{ transform: [{ scale: 1.3 }, { translateX: -90 }] }}
    >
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

          <View style={styles.forgotPasswordContainer}>
            <Pressable onPress={() => Alert.alert('Şifre Yenileme', 'Lütfen şifrenizi öğrenmek veya sıfırlamak için Sistem Yöneticisi (Admin) ile iletişime geçiniz.')}>
              <Text style={styles.forgotPasswordText}>Şifremi Unuttum</Text>
            </Pressable>
          </View>

          <View style={styles.checkboxRow}>
            <View style={[styles.checkbox, previewUser?.admin && styles.checkboxChecked]}>
              {previewUser?.admin ? (
                <MaterialCommunityIcons name="check" size={18} color="#fff" />
              ) : null}
            </View>
            <Text style={styles.checkboxLabel}>Yönetici</Text>
          </View>

          <Pressable style={styles.button} onPress={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator style={{ height: 19 }} color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Giriş Yap</Text>
            )}
          </Pressable>

          <Text style={styles.note}>
            Bu uygulama sadece Mudanya Belediyesi Zabıta personeli içindir. Lütfen kullanıcı adınızı ve şifrenizi güvenli bir şekilde saklayın. Herhangi bir sorun yaşarsanız, Bilgi İşlem departmanıyla iletişime geçin.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    maxWidth: 420,
    width: '100%',
  },
  avatar: {
    alignSelf: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.primary,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    color: '#3d576f',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
    fontSize: 13,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    color: '#556977',
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f8fc',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#d8e2ed',
    color: '#12233d',
    fontSize: 14,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 16,
    marginTop: -4,
  },
  forgotPasswordText: {
    color: theme.primary,
    fontSize: 13,
    fontWeight: '600',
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
    backgroundColor: theme.primary,
    borderColor: '#103d7d',
  },
  checkboxLabel: {
    color: '#24364d',
    fontFamily: 'Roboto-Medium',
  },
  button: {
    backgroundColor: theme.primary,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  buttonText: {
    color: '#fff',
    fontFamily: 'Roboto-Bold',
    fontSize: 16,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 14,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 16,
  },
  helperText: {
    color: '#8695a8',
    fontSize: 13,
    marginTop: 6,
  },
  note: {
    color: '#6a7d8f',
    textAlign: 'center',
    lineHeight: 18,
    fontSize: 12,
  },
});
