import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../config/supabase';

/**
 * Dosyayı Base64 formatında okuyup Supabase'e güvenli bir şekilde (Network request failed hatası olmadan) yükler.
 * @param {string} bucket - Supabase storage bucket adı (örn: 'tutanaklar')
 * @param {string} fileName - Yüklenecek dosya adı
 * @param {string} fileUri - Dosyanın yerel URI'si
 * @param {string} mimeType - Dosya tipi (örn: 'image/jpeg', 'application/pdf')
 * @returns {Promise<string>} - Yüklenen dosyanın açık (public) URL'si
 */
export const uploadFileToSupabase = async (bucket, fileName, fileUri, mimeType) => {
  try {
    // 1. Dosyayı Base64 string olarak oku
    const base64Str = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // 2. Base64'ü ArrayBuffer'a çevir (React Native fetch hatasını bypass etmek için)
    const arrayBuffer = decode(base64Str);

    // 3. Supabase'e ArrayBuffer olarak yükle
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, arrayBuffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    // 4. Dosyanın açık linkini al
    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  } catch (error) {
    console.error(`[storageHelper] Dosya yükleme hatası (${fileName}):`, error);
    throw error;
  }
};
