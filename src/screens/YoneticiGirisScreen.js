import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function YoneticiGirisScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Yönetici Girişi</Text>
        <Text style={styles.description}>
          Yönetici girişi ekranı, güvenli yönetici erişimi için kullanılacaktır. Burada yönetim işlemleri için kimlik doğrulama yer alacak.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#103d7d',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#3d576f',
  },
});
