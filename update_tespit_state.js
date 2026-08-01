const fs = require('fs');

let content = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf8');

if (!content.includes('iller-ilceler')) {
  content = content.replace(
    "import { uploadFileToSupabase } from '../utils/storageHelper';",
    "import { uploadFileToSupabase } from '../utils/storageHelper';\nimport { iller, ilceler } from '../utils/iller-ilceler';"
  );
}

const statePattern = /const \[formData, setFormData\] = useState\(\{[\s\S]*?zabita2_birim: 'Zabıta Müdürlüğü',\s*\}\);/;
const newState = `const [formData, setFormData] = useState({
    tutanakNo: '',
    tarih: '',
    saat: '',
    yer: '',
    tespitKonusu: '',
    tespitDetay: '',
    kanunMaddesi: '',
    durum: '',
    aciklama: '',
    sucluAdi: '',
    sucluEvAdres: '',
    sucluIsAdres: '',
    sucluBabaAdi: '',
    sucluAnneAdi: '',
    sucluDogumYeri: '',
    sucluDogumTarihi: '',
    sucluIl: '',
    sucluIlce: '',
    sucluMahalle: '',
    sucluTCKN: '',
    sucluVergiNo: '',
    sucluFaaliyet: '',
    sucluTelefon: '',
    zabita1_ad: user?.firstName + ' ' + user?.lastName || '',
    zabita1_rutbe: user?.rank || '',
    zabita1_sicil: user?.sicil || '',
    zabita1_birim: 'Zabıta Müdürlüğü',
    zabita2_ad: '',
    zabita2_rutbe: '',
    zabita2_sicil: '',
    zabita2_birim: 'Zabıta Müdürlüğü',
  });`;
content = content.replace(statePattern, newState);

const focusPattern = /if \(recordToEdit\) \{[\s\S]*?setFormData\(\{[\s\S]*?zabita2_birim: recordToEdit\.detaylar\?\.zabita2_birim \|\| 'Zabıta Müdürlüğü',\s*\}\);[\s\S]*?\} else \{[\s\S]*?setFormData\(\{[\s\S]*?zabita2_birim: 'Zabıta Müdürlüğü',\s*\}\);[\s\S]*?\}/;
const newFocus = `if (recordToEdit) {
        setSeriNo(recordToEdit.seri_no);
        setFormData({
          tutanakNo: recordToEdit.detaylar?.tutanakNo || '',
          tarih: recordToEdit.detaylar?.tarih || '',
          saat: recordToEdit.detaylar?.saat || '',
          yer: recordToEdit.detaylar?.yer || '',
          tespitKonusu: recordToEdit.detaylar?.tespitKonusu || '',
          tespitDetay: recordToEdit.detaylar?.tespitDetay || '',
          kanunMaddesi: recordToEdit.detaylar?.kanunMaddesi || '',
          durum: recordToEdit.detaylar?.durum || '', 
          aciklama: recordToEdit.detaylar?.aciklama || '',
          sucluAdi: recordToEdit.detaylar?.sucluAdi || '',
          sucluEvAdres: recordToEdit.detaylar?.sucluEvAdres || '',
          sucluIsAdres: recordToEdit.detaylar?.sucluIsAdres || '',
          sucluBabaAdi: recordToEdit.detaylar?.sucluBabaAdi || '',
          sucluAnneAdi: recordToEdit.detaylar?.sucluAnneAdi || '',
          sucluDogumYeri: recordToEdit.detaylar?.sucluDogumYeri || '',
          sucluDogumTarihi: recordToEdit.detaylar?.sucluDogumTarihi || '',
          sucluIl: recordToEdit.detaylar?.sucluIl || '',
          sucluIlce: recordToEdit.detaylar?.sucluIlce || '',
          sucluMahalle: recordToEdit.detaylar?.sucluMahalle || '',
          sucluTCKN: recordToEdit.detaylar?.sucluTCKN || '',
          sucluVergiNo: recordToEdit.detaylar?.sucluVergiNo || '',
          sucluFaaliyet: recordToEdit.detaylar?.sucluFaaliyet || '',
          sucluTelefon: recordToEdit.detaylar?.sucluTelefon || '',
          zabita1_ad: recordToEdit.detaylar?.zabita1_ad || user ? (user.firstName + ' ' + user.lastName) : '',
          zabita1_rutbe: recordToEdit.detaylar?.zabita1_rutbe || user?.rank || '',
          zabita1_sicil: recordToEdit.detaylar?.zabita1_sicil || user?.sicil || '',
          zabita1_birim: recordToEdit.detaylar?.zabita1_birim || 'Zabıta Müdürlüğü',
          zabita2_ad: recordToEdit.detaylar?.zabita2_ad || '',
          zabita2_rutbe: recordToEdit.detaylar?.zabita2_rutbe || '',
          zabita2_sicil: recordToEdit.detaylar?.zabita2_sicil || '',
          zabita2_birim: recordToEdit.detaylar?.zabita2_birim || 'Zabıta Müdürlüğü',
        });
      } else {
        sonSeriNoGetir();
        setFormData({
          tutanakNo: '',
          tarih: new Date().toLocaleDateString('tr-TR'),
          saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          yer: '', tespitKonusu: '', tespitDetay: '', kanunMaddesi: '', durum: '', aciklama: '',
          sucluAdi: '', sucluEvAdres: '', sucluIsAdres: '', sucluBabaAdi: '', sucluAnneAdi: '',
          sucluDogumYeri: '', sucluDogumTarihi: '', sucluIl: '', sucluIlce: '', sucluMahalle: '',
          sucluTCKN: '', sucluVergiNo: '', sucluFaaliyet: '', sucluTelefon: '',
          zabita1_ad: user ? (user.firstName + ' ' + user.lastName) : '',
          zabita1_rutbe: user?.rank || '', zabita1_sicil: user?.sicil || '', zabita1_birim: 'Zabıta Müdürlüğü',
          zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: 'Zabıta Müdürlüğü',
        });
      }`;
content = content.replace(focusPattern, newFocus);

fs.writeFileSync('src/screens/TespitTutanagiScreen.js', content);
console.log('State updated successfully');
