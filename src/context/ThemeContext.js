import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ThemeContext = createContext();

export const lightTheme = {
  mode: 'light',
  background: '#ffffff',
  surface: '#f8fafc',
  text: '#1e293b',
  textSecondary: '#64748b',
  primary: '#103d7d',
  border: '#e2e8f0',
  inputBackground: '#ffffff',
  cardBackground: '#ffffff',
  headerBackground: '#103d7d',
  headerText: '#ffffff',
  status: 'dark-content', // StatusBar content
};

export const darkTheme = {
  mode: 'dark',
  background: '#0f172a',
  surface: '#1e293b',
  text: '#f8fafc',
  textSecondary: '#94a3b8',
  primary: '#38bdf8',
  border: '#334155',
  inputBackground: '#1e293b',
  cardBackground: '#1e293b',
  headerBackground: '#0f172a',
  headerText: '#f8fafc',
  status: 'light-content', // StatusBar content
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const storedTheme = await AsyncStorage.getItem('appTheme');
      if (storedTheme === 'dark') {
        setIsDarkMode(true);
      }
    } catch (e) {
      console.error('Tema yüklenirken hata:', e);
    } finally {
      setIsThemeLoaded(true);
    }
  };

  const toggleDarkMode = async () => {
    try {
      const newMode = !isDarkMode;
      setIsDarkMode(newMode);
      await AsyncStorage.setItem('appTheme', newMode ? 'dark' : 'light');
    } catch (e) {
      console.error('Tema kaydedilirken hata:', e);
    }
  };

  const theme = isDarkMode ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, theme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
