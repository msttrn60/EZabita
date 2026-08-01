/**
 * OCR Parser
 * ML Kit'ten gelen metin bloklarını anlamlı verilere dönüştürür.
 */

export const parseOcrResult = (textBlocks) => {
  const result = {
    tcKimlikNo: '',
    adSoyad: '',
    plaka: '',
  };

  // Text property is available in ML Kit result blocks
  const allText = textBlocks.map(block => block.text).join('\n');
  
  // Rakamların arasına giren boşlukları temizleyelim ki 11 hane bozulmasın
  const cleanText = allText.replace(/(?<=\d)\s+(?=\d)/g, '');
  
  // 1. TC Kimlik Bulma (Sadece 11 haneli ardışık sayı, etrafında boşluk veya başında sonunda sınır olanlar)
  const tcRegex = /\b([1-9][0-9]{10})\b/g;
  const tcMatches = cleanText.match(tcRegex);
  if (tcMatches) {
    // Genellikle ilk 11 haneli sayı TC'dir
    result.tcKimlikNo = tcMatches[0];
  }

  // Ayrıca yeni nesil kimliklerin arka yüzündeki MRZ'den (Makine Okunabilir Alan) TC çekme (TUR ibaresinden sonraki 11 hane)
  if (!result.tcKimlikNo) {
    const mrzTcMatch = cleanText.match(/TUR([0-9]{11})/);
    if (mrzTcMatch) {
      result.tcKimlikNo = mrzTcMatch[1];
    }
  }

  // 2. Plaka Bulma (Türkiye Formatı: 34ABC123, 06 T 1234, vb.)
  const plakaRegex = /\b(0[1-9]|[1-8][0-9]|9[0-2])[A-Z]{1,3}[0-9]{2,4}\b/gi;
  const plakaMatches = allText.replace(/\s+/g, '').match(plakaRegex);
  if (plakaMatches) {
    result.plaka = plakaMatches[0].toUpperCase();
  }

  // 3. İsim Bulma (Yeni Kimlik Kartlarına Göre "Soyadı / Surname", "Adı / Given Name(s)")
  try {
    let ad = '';
    let soyad = '';
    
    // Satır bazlı arama yapalım (Yeni TC Kimlik Kartlarında etiketler vardır)
    const lines = allText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      
      // Soyadı
      if (line.includes('soyad') || line.includes('surname')) {
        if (i + 1 < lines.length) {
          soyad = lines[i + 1].toUpperCase();
          if (/^[0-9]/.test(soyad)) soyad = '';
        }
      }
      
      // Adı
      if (line.includes('adı') || line.includes('given name')) {
        if (i + 1 < lines.length) {
          ad = lines[i + 1].toUpperCase();
          if (/^[0-9]/.test(ad)) ad = '';
        }
      }
    }

    if (ad || soyad) {
      result.adSoyad = `${ad} ${soyad}`.trim();
    }
  } catch (e) {
    console.log("İsim parse hatası:", e);
  }

  return result;
};
