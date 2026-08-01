export const sayiyiYaziyaCevir = (sayi) => {
  let str = String(sayi).trim();
  str = str.replace(/[^0-9]/g, ''); 
  if (!str) return '';

  const birler = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const onlar = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const binler = ['', 'bin', 'milyon', 'milyar', 'trilyon'];

  let numStr = str;
  let result = '';

  while (numStr.length % 3 !== 0) {
    numStr = '0' + numStr;
  }

  const groups = [];
  for (let i = 0; i < numStr.length; i += 3) {
    groups.push(numStr.substring(i, i + 3));
  }

  let groupCount = groups.length;

  for (let i = 0; i < groupCount; i++) {
    const group = groups[i];
    let yuzlerBasamagi = parseInt(group[0]);
    let onlarBasamagi = parseInt(group[1]);
    let birlerBasamagi = parseInt(group[2]);

    let groupText = '';

    if (yuzlerBasamagi > 0) {
      if (yuzlerBasamagi === 1) {
        groupText += 'yüz';
      } else {
        groupText += birler[yuzlerBasamagi] + 'yüz';
      }
    }

    if (onlarBasamagi > 0) {
      groupText += onlar[onlarBasamagi];
    }

    if (birlerBasamagi > 0) {
      if (groupCount - i === 2 && yuzlerBasamagi === 0 && onlarBasamagi === 0 && birlerBasamagi === 1) {
        // "bir bin" yerine "bin"
      } else {
        groupText += birler[birlerBasamagi];
      }
    }

    if (groupText !== '') {
      result += groupText + binler[groupCount - i - 1];
    } else if (groupCount - i === 2 && yuzlerBasamagi === 0 && onlarBasamagi === 0 && birlerBasamagi === 1) {
      result += binler[groupCount - i - 1];
    }
  }

  // Capitalize first letter optionally, or keep all lowercase.
  // The user wrote: (Binyediyüzotuzdört). We can capitalize the first letter.
  if (result.length > 0) {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }

  return result;
};

export const formatCezaMiktari = (text) => {
  if (!text) return '';
  if (text.startsWith('#') && text.endsWith('#')) return text;

  const match = text.match(/\d+/);
  if (!match) return text;
  const numStr = match[0];
  const words = sayiyiYaziyaCevir(numStr);
  if (words) {
    return `#${numStr}TL(${words})#`;
  }
  return text;
};
