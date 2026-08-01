import { supabase } from '../config/supabase';

/**
 * Verilen TC Kimlik numarasına sahip daha önceki tutanakları arar
 * ve o kişiye ait adres, anne-baba adı, telefon gibi bilgileri döndürür.
 * 
 * @param {string} tcKimlik - Aranacak TC Kimlik Numarası
 * @returns {object|null} - Bulunan geçmiş detaylar veya bulunamadıysa null
 */
export const fetchPastDataByTC = async (identNo) => {
  if (!identNo || (identNo.length !== 11 && identNo.length !== 10)) return null;

  try {
    const { data, error } = await supabase
      .from('tutanaklar')
      .select('detaylar')
      .or(`detaylar->>tcKimlikNo.eq.${identNo},detaylar->>tcKimlik.eq.${identNo},detaylar->>sucluTCKN.eq.${identNo},detaylar->>muhatapTc.eq.${identNo},detaylar->>isyeriSahibiTc.eq.${identNo},detaylar->>sahibiTcKimlik.eq.${identNo},detaylar->>muhurlenenTCKN.eq.${identNo},detaylar->>tebellugTc.eq.${identNo},detaylar->>tebellugEdenTc.eq.${identNo},detaylar->>vergiNo.eq.${identNo},detaylar->>sucluVergiNo.eq.${identNo},detaylar->>vergi_no.eq.${identNo}`)
      .order('eklenme_tarihi', { ascending: false })
      .limit(10);

    if (error) {
      console.warn("Geçmiş veri aranırken hata:", error);
      return null;
    }

    if (data && data.length > 0) {
      let mergedDetaylar = {};
      data.reverse().forEach(kayit => {
         const detay = kayit.detaylar || {};
         for (const key in detay) {
            if (detay[key] !== null && detay[key] !== undefined && detay[key] !== '') {
               mergedDetaylar[key] = detay[key];
            }
         }
      });
      return mergedDetaylar;
    }

    return null;
  } catch (e) {
    console.warn("Geçmiş veri fonksiyonunda hata:", e);
    return null;
  }
};
