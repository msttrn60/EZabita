import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, View, Text } from 'react-native';

export default function CanliTakipScreen() {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.messageText}>Canlı takip haritası web platformunda desteklenmemektedir.</Text>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.surface
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  messageText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center'
  }
});
