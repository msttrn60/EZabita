import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../config/supabase';
import { uploadFileToSupabase } from '../utils/storageHelper';

const QUEUE_KEY = 'OFFLINE_TUTANAK_QUEUE';

export const OfflineSyncService = {
  // Kaydı kuyruğa ekle
  saveToQueue: async (syncTask) => {
    try {
      const existingQueueJson = await AsyncStorage.getItem(QUEUE_KEY);
      const queue = existingQueueJson ? JSON.parse(existingQueueJson) : [];

      // Geçici dosyaları kalıcı dizine kopyala ki uygulama kapanırsa silinmesin
      const permanentFiles = [];
      for (const file of syncTask.filesToUpload) {
        if (!file.localUri) continue;
        
        // Zaten kalıcı dizindeyse (veya http ise) kopyalama
        if (file.localUri.startsWith('http')) {
          permanentFiles.push(file);
          continue;
        }

        const fileName = file.localUri.split('/').pop();
        const destUri = FileSystem.documentDirectory + fileName;
        
        try {
          await FileSystem.copyAsync({ from: file.localUri, to: destUri });
          permanentFiles.push({ ...file, localUri: destUri });
        } catch (e) {
          console.warn("Dosya kopyalanamadı, orijinal path kullanılacak:", e);
          permanentFiles.push(file);
        }
      }

      syncTask.filesToUpload = permanentFiles;
      syncTask.id = Date.now().toString();
      syncTask.createdAt = new Date().toISOString();

      queue.push(syncTask);
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      
      console.log(`[OfflineSyncService] Tutanak kuyruğa eklendi. (ID: ${syncTask.id})`);
      return true;
    } catch (error) {
      console.error("[OfflineSyncService] Kuyruğa eklenirken hata:", error);
      return false;
    }
  },

  // Kuyruktaki kayıtları senkronize et
  syncOfflineRecords: async () => {
    console.log("[OfflineSyncService] Senkronizasyon başlatılıyor...");
    try {
      const existingQueueJson = await AsyncStorage.getItem(QUEUE_KEY);
      if (!existingQueueJson) {
        console.log("[OfflineSyncService] Kuyruk boş.");
        return;
      }

      let queue = JSON.parse(existingQueueJson);
      if (queue.length === 0) {
        console.log("[OfflineSyncService] Kuyruk boş.");
        return;
      }

      const updatedQueue = [];

      for (const task of queue) {
        console.log(`[OfflineSyncService] İşleniyor: ${task.yeniKayit.seri_no} (${task.turu})`);
        let uploadSuccess = true;
        const mappedUrls = {};

        // 1. Dosyaları yükle
        for (const file of task.filesToUpload) {
          if (!file.localUri) continue;
          
          if (file.localUri.startsWith('http')) {
            // Zaten upload edilmiş
            if (file.isArray) {
              if (!mappedUrls[file.dbField]) mappedUrls[file.dbField] = [];
              mappedUrls[file.dbField][file.index] = file.localUri;
            } else {
              mappedUrls[file.dbField] = file.localUri;
            }
            continue;
          }

          try {
            const url = await uploadFileToSupabase(
              'tutanaklar',
              file.dosyaAdi,
              file.localUri,
              file.mimeType
            );

            if (url) {
              if (file.isArray) {
                if (!mappedUrls[file.dbField]) mappedUrls[file.dbField] = [];
                mappedUrls[file.dbField][file.index] = url;
              } else {
                mappedUrls[file.dbField] = url;
              }
            } else {
              throw new Error("URL dönmedi");
            }
          } catch (uploadErr) {
            console.error(`[OfflineSyncService] Dosya yüklenemedi: ${file.dosyaAdi}`, uploadErr);
            uploadSuccess = false;
            break; // Bir dosya bile hata verirse bu task'ı atla
          }
        }

        if (!uploadSuccess) {
          console.log(`[OfflineSyncService] Yükleme hatası nedeniyle task atlandı: ${task.id}`);
          updatedQueue.push(task); // Kuyrukta tut
          continue;
        }

        // 2. URL'leri yeniKayit objesine yerleştir
        const finalKayit = { ...task.yeniKayit };
        
        for (const [key, value] of Object.entries(mappedUrls)) {
          // Eğer dbField 'detaylar.medya_urlleri' gibi dot notation içeriyorsa
          if (key.includes('.')) {
            const parts = key.split('.');
            if (!finalKayit[parts[0]]) finalKayit[parts[0]] = {};
            finalKayit[parts[0]][parts[1]] = value;
          } else {
            finalKayit[key] = value;
          }
        }

        // Geriye dönük uyumluluk: Eski çevrimdışı kayıtlarda kalan 'fotograflar' sütununu detaylar içine taşı (Supabase tablo hatasını önlemek için)
        if (finalKayit.fotograflar) {
          if (!finalKayit.detaylar) finalKayit.detaylar = {};
          finalKayit.detaylar.fotograflar = finalKayit.fotograflar;
          delete finalKayit.fotograflar;
        }

        // 3. Supabase insert
        try {
          const { error } = await supabase.from('tutanaklar').insert([finalKayit]);
          if (error) {
             console.error(`[OfflineSyncService] DB Insert hatası:`, error);
             updatedQueue.push(task); // Kuyrukta tut
          } else {
             console.log(`[OfflineSyncService] Başarıyla senkronize edildi: ${task.yeniKayit.seri_no}`);
             
             // Opsiyonel: Yerel dosyaları sil
             for (const file of task.filesToUpload) {
                if (file.localUri && !file.localUri.startsWith('http')) {
                   FileSystem.deleteAsync(file.localUri, { idempotent: true }).catch(e => console.log(e));
                }
             }
          }
        } catch (dbErr) {
          console.error(`[OfflineSyncService] Veritabanına yazılamadı:`, dbErr);
          updatedQueue.push(task);
        }
      }

      // 4. Kuyruğu güncelle
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(updatedQueue));
      console.log(`[OfflineSyncService] Senkronizasyon tamamlandı. Kuyrukta kalan: ${updatedQueue.length}`);
    } catch (error) {
      console.error("[OfflineSyncService] Senkronizasyon sırasında genel hata:", error);
    }
  },

  // Kuyruktaki sayıyı getir (Görsel uyarılar için kullanılabilir)
  getQueueCount: async () => {
    try {
      const existingQueueJson = await AsyncStorage.getItem(QUEUE_KEY);
      if (!existingQueueJson) return 0;
      const queue = JSON.parse(existingQueueJson);
      return queue.length;
    } catch (error) {
      return 0;
    }
  }
};
