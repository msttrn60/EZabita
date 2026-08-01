import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../config/supabase';

const USERS_CACHE_KEY = 'OFFLINE_USERS_CACHE';

/**
 * Kullanıcı listesini internet varsa Supabase'den çeker ve önbelleğe kaydeder.
 * İnternet yoksa önbellekten okur.
 * Dropdown (seçici) listelerde offline destek sağlamak için kullanılır.
 */
export const getUsersWithCache = async () => {
  try {
    const netInfo = await NetInfo.fetch();
    
    // İnternet var ise Supabase'den çek ve kaydet
    if (netInfo.isConnected) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('first_name');
        
      if (!error && data) {
        await AsyncStorage.setItem(USERS_CACHE_KEY, JSON.stringify(data));
        return data;
      }
    }
  } catch (error) {
    console.warn('[userCache] İnternetten kullanıcı çekilirken hata:', error);
  }

  // İnternet yoksa veya Supabase hataya düşerse önbelleği kontrol et
  try {
    const cachedUsersJson = await AsyncStorage.getItem(USERS_CACHE_KEY);
    if (cachedUsersJson) {
      const cachedUsers = JSON.parse(cachedUsersJson);
      console.log(`[userCache] İnternet yok. Önbellekten ${cachedUsers.length} kullanıcı getirildi.`);
      return cachedUsers;
    }
  } catch (error) {
    console.warn('[userCache] Önbellekten kullanıcı okunurken hata:', error);
  }

  return [];
};
