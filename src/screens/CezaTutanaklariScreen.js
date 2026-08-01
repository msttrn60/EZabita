import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView, StyleSheet, Text, View, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function CezaTutanaklariScreen({ navigation }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const handleNavigation = (screenName) => {
    console.log('Navigating to:', screenName);
    console.log('Available screens:', ['IdariYaptirimKararTutanagi', 'TespitTutanagi', 'Ihtarname', 'MuhurlemeTutanagi', 'MuhurFekkiTutanagi', 'MuhurAcmaTutanagi', 'ElTutanagi']);
    try {
      navigation.navigate(screenName);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Hata', `${screenName} sayfasına yönlendirilemedi: ${error.message}`);
    }
  };

  const menuItems = [
    { id: 1, title: 'IdariYaptirimKararTutanagi', icon: 'file-document-outline', color: theme.primary },
    { id: 2, title: 'TespitTutanagi', icon: 'magnify', color: '#28a745' },
    { id: 3, title: 'Ihtarname', icon: 'alert-circle-outline', color: '#ffc107' },
    { id: 4, title: 'MuhurlemeTutanagi', icon: 'package-up', color: '#17a2b8' },
    { id: 5, title: 'MuhurFekkiTutanagi', icon: 'package-variant-closed', color: '#6f42c1' },
    { id: 6, title: 'MuhurAcmaTutanagi', icon: 'package-variant', color: '#e83e8c' },
    { id: 7, title: 'ElTutanagi', icon: 'hand-back-left', color: '#fd7e14' },
    { id: 8, title: 'BelediyeUcretTarifesi', icon: 'currency-try', color: '#6f42c1' },
    { id: 9, title: 'ExcelVeriGirisi', icon: 'table-edit', color: theme.primary }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Zabıta Tutanağı Menüsü</Text>
        <Text style={styles.subtitle}>Mudanya Belediyesi</Text>
      </View>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.menuItem, { borderLeftColor: item.color }]}
              onPress={() => handleNavigation(item.title)}
            >
              <View style={styles.menuItemContent}>
                <MaterialCommunityIcons 
                  name={item.icon} 
                  size={28} 
                  color={item.color} 
                  style={styles.menuIcon}
                />
                <View style={styles.menuTextContainer}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuDescription}>
                    {item.title} oluşturmak için tıklayın
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons 
                name="chevron-right" 
                size={24} 
                color="#ccc" 
                style={styles.arrowIcon}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef2f8',
  },
  scrollView: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: theme.primary,
    padding: 25,
    paddingTop: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#ffffff',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  menuContainer: {
    padding: 20,
  },
  menuItem: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    marginBottom: 15,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#103d7d',
  },
  menuItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    marginRight: 15,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.text,
    marginBottom: 3,
  },
  menuDescription: {
    fontSize: 14,
    color: theme.textSecondary,
  },
  arrowIcon: {
    marginLeft: 10,
  },
});
