import React, { useState, useEffect } from 'react';
import { 
  SafeAreaView, StyleSheet, Text, View, ScrollView, 
  TextInput, TouchableOpacity, Alert, Picker 
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

const BelediyeUcretTarifesiScreen = ({ navigation }) => {
  const [seriNo, setSeriNo] = useState(1);
  const [form, setForm] = useState({
    adiSoyadi: '', evAdresi: '', isAdresi: '', babaAdi: '', dogumYeri: '', dogumTarihi: '',
    il: '', ilce: '', mahalle: '', tcNo: '', vergiNo: '', vergiDairesi: '', faaliyet: '', tel: '', aciklama: '',
    muhurBedeli: '', muhurZayi: '', isyeriAcma: '', seyyarSatici: '', mesafeOlcum: '',
    zabita1_ad: '', zabita1_rutbe: '', zabita1_sicil: '', zabita1_birim: '',
    zabita2_ad: '', zabita2_rutbe: '', zabita2_sicil: '', zabita2_birim: '',
  });

  const [kisiTuru, setKisiTuru] = useState(null);
  const [seciliMadde, setSeciliMadde] = useState(null);

  // En son kaydedilen seri no'yu getir
  const sonSeriNoGetir = async () => {
    try {
      const mevcutKayitlar = await AsyncStorage.getItem('tutanaklar');
      if (mevcutKayitlar) {
        const parse = JSON.parse(mevcutKayitlar);
        // Sadece bu türe ait son numarayı bul
        const buTureAit = parse.filter(x => x.turu === 'Belediye Ücret Tarifesi');
        if (buTureAit.length > 0) {
          setSeriNo(buTureAit.length + 1);
        }
      }
    } catch (error) {
      console.error("Seri no yükleme hatası:", error);
      Alert.alert("Hata", "Seri no yüklenirken bir hata oluştu: " + error.message);
    }
  };

  useEffect(() => {
    sonSeriNoGetir();
  }, []);

  // Türkiye'deki 81 il
  const iller = [
    'Bursa', 'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin',
    'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis',
    'Bolu', 'Burdur', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır',
    'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun',
    'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş',
    'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli',
    'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir',
    'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas',
    'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van',
    'Yalova', 'Yozgat', 'Zonguldak', 'Aksaray', 'Bayburt', 'Karaman', 'Kırıkkale', 'Batman',
    'Şırnak', 'Bartın', 'Ardahan', 'Iğdır', 'Erzincan', 'Kahramanmaraş', 'Karabük', 'Kilis', 'Osmaniye', 'Düzce'
  ];

  // Türkiye'deki ilçeler (ana ilçeler)
  const ilceler = {
    'Bursa': ['Osmangazi', 'Nilüfer', 'Yıldırım', 'İnegöl', 'Mustafakemalpaşa', 'Gemlik', 'Karacabey', 'Kestel', 'Gürsu', 'Nilüfer', 'Mudanya', 'Orhangazi', 'Yenişehir', 'İznik', 'Orhaneli'],
    'Adana': ['Seyhan', 'Çukurova', 'Yüreğir', 'Sarıçam', 'Karaisalı', 'Pozantı', 'Yumurtalık', 'Tarsus', 'Ceyhan', 'İmamoğlu', 'Karataş', 'Kozan', 'Feke', 'Saimbeyli'],
    'Adıyaman': ['Merkez', 'Besni', 'Çelikhan', 'Gerger', 'Gölbaşı', 'Kahta', 'Samsat', 'Sincik', 'Tut'],
    'Afyonkarahisar': ['Merkez', 'Bolvadin', 'Çay', 'Dazkırı', 'Dinar', 'Emirdağ', 'Evciler', 'Hocalar', 'İhsaniye', 'İscehisar', 'Kızılören', 'Sandıklı', 'Sinanpaşa', 'Sultandağı', 'Şuhut'],
    'Ağrı': ['Merkez', 'Diyadin', 'Doğubayazıt', 'Eleşkirt', 'Hamur', 'Patnos', 'Taşlıçay', 'Tutak'],
    'Amasya': ['Merkez', 'Göynücek', 'Gümüşhacıköy', 'Hamamözü', 'Merzifon', 'Suluova', 'Taşova'],
    'Ankara': ['Çankaya', 'Keçiören', 'Yenimahalle', 'Mamak', 'Sincan', 'Altındağ', 'Etimesgut', 'Pursaklar', 'Polatlı', 'Gölbaşı', 'Beypazarı', 'Haymana', 'Şereflikoçhisar', 'Kızılcahamam', 'Kazan', 'Akyurt', 'Çubuk', 'Elmadağ', 'Nallıhan', 'Bala'],
    'Antalya': ['Muratpaşa', 'Konyaaltı', 'Kepez', 'Aksu', 'Döşemealtı', 'Manavgat', 'Alanya', 'Serik', 'Kumluca', 'Finike', 'Kaş', 'Demre', 'Elmalı', 'Korkuteli', 'Gündoğmuş', 'İbradı', 'Kemer'],
    'Artvin': ['Merkez', 'Ardanuç', 'Arhavi', 'Borçka', 'Hopa', 'Murgul', 'Şavşat', 'Yusufeli'],
    'Aydın': ['Merkez', 'Bozdoğan', 'Buharkent', 'Çine', 'Didim', 'Efeler', 'Germencik', 'İncirliova', 'Karacasu', 'Karpuzlu', 'Koçarlı', 'Köşk', 'Kuşadası', 'Kuyucak', 'Nazilli', 'Söke', 'Sultanhisar', 'Yenipazar', 'Yeniköy'],
    'Balıkesir': ['Merkez', 'Altıeylül', 'Ayvalık', 'Balya', 'Bandırma', 'Bigadiç', 'Burhaniye', 'Dursunbey', 'Edremit', 'Erdek', 'Gömeç', 'Gönen', 'Havran', 'İvrindi', 'Karesi', 'Kepsut', 'Manyas', 'Marmara', 'Savaştepe', 'Susurluk'],
    'Bartın': ['Merkez', 'Amasra', 'Kurucaşile', 'Ulus'],
    'Batman': ['Merkez', 'Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Sason'],
    'Bayburt': ['Merkez', 'Aydıntepe', 'Demirözü'],
    'Bilecik': ['Merkez', 'Bozüyük', 'Gölpazarı', 'İnhisar', 'Osmaneli', 'Pazaryeri', 'Söğüt', 'Yenipazar'],
    'Bingöl': ['Merkez', 'Adaklı', 'Genç', 'Karlıova', 'Kiğı', 'Solhan', 'Yayladere', 'Yedisu'],
    'Bitlis': ['Merkez', 'Adilcevaz', 'Ahlat', 'Güroymak', 'Hizan', 'Mutki', 'Tatvan'],
    'Bolu': ['Merkez', 'Dörtdivan', 'Gerede', 'Göynük', 'Kıbrıscık', 'Mengen', 'Mudurnu', 'Seben', 'Yeniçağa'],
    'Burdur': ['Merkez', 'Ağlasun', 'Altınyayla', 'Bucak', 'Çavdır', 'Çeltikçi', 'Gölhisar', 'Karamanlı', 'Kemer', 'Tefenni', 'Yeşilova'],
    'Çanakkale': ['Merkez', 'Ayvacık', 'Bayramiç', 'Biga', 'Bozcaada', 'Çan', 'Eceabat', 'Ezine', 'Gelibolu', 'Gökçeada', 'Lapseki', 'Yenice'],
    'Çankırı': ['Merkez', 'Atkaracalar', 'Bayramören', 'Çerkeş', 'Eldivan', 'Ilgaz', 'Kızılırmak', 'Korgun', 'Kurşunlu', 'Orta', 'Şabanözü', 'Yapraklı'],
    'Çorum': ['Merkez', 'Alaca', 'Bayat', 'Boğazkale', 'Dodurga', 'İskilip', 'Kargı', 'Laçin', 'Mecitözü', 'Oğuzlar', 'Ortaköy', 'Osmancık', 'Sungurlu', 'Uğurludağ'],
    'Denizli': ['Merkez', 'Acıpayam', 'Babadağ', 'Baklan', 'Bekilli', 'Beyağaç', 'Bozkurt', 'Buldan', 'Çal', 'Çameli', 'Çardak', 'Çivril', 'Güney', 'Honaz', 'Kale', 'Sarayköy', 'Serinhisar', 'Tavas'],
    'Diyarbakır': ['Sur', 'Kayapınar', 'Yenişehir', 'Bağlar', 'Bismil', 'Çermik', 'Çınar', 'Eğil', 'Ergani', 'Hani', 'Hazro', 'Kulp', 'Lice', 'Silvan'],
    'Düzce': ['Merkez', 'Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca'],
    'Edirne': ['Merkez', 'Enez', 'Havsa', 'İpsala', 'Keşan', 'Lalapaşa', 'Meriç', 'Süloğlu', 'Uzunköprü'],
    'Elazığ': ['Merkez', 'Ağın', 'Alacakaya', 'Arıcak', 'Baskil', 'Karakoçan', 'Keban', 'Kovancılar', 'Maden', 'Palu', 'Sivrice'],
    'Erzincan': ['Merkez', 'Çayırlı', 'İliç', 'Kemah', 'Kemaliye', 'Otlukbeli', 'Refahiye', 'Tercan', 'Üzümlü'],
    'Erzurum': ['Yakutiye', 'Palandöken', 'Aziziye', 'Aşkale', 'Çat', 'Hınıs', 'Horasan', 'İspir', 'Karaçoban', 'Karayazı', 'Köprüköy', 'Narman', 'Oltu', 'Olur', 'Pazaryolu', 'Şenkaya', 'Tekman', 'Tortum', 'Uzundere'],
    'Eskişehir': ['Tepebaşı', 'Odunpazarı', 'Alpu', 'Beylikova', 'Çifteler', 'Günyüzü', 'Han', 'İnönü', 'Mahmudiye', 'Mihalgazi', 'Mihalıççık', 'Sarıcakaya', 'Seyitgazi', 'Sivrihisar'],
    'Gaziantep': ['Şahinbey', 'Şehitkamil', 'Araban', 'İslahiye', 'Kargamış', 'Nizip', 'Nurdağı', 'Oğuzeli', 'Şehitkamil', 'Yavuzeli'],
    'Giresun': ['Merkez', 'Alucra', 'Bulancak', 'Çanakçı', 'Çamoluk', 'Çamoluk', 'Dereli', 'Doğankent', 'Espiye', 'Eynesil', 'Görele', 'Güce', 'Keşap', 'Piraziz', 'Şebinkarahisar', 'Tirebolu', 'Yağlıdere'],
    'Gümüşhane': ['Merkez', 'Kelkit', 'Köse', 'Kürtün', 'Şiran', 'Torul'],
    'Hakkari': ['Merkez', 'Çukurca', 'Şemdinli', 'Yüksekova'],
    'Hatay': ['Antakya', 'Altınözü', 'Belen', 'Defne', 'Dörtyol', 'Erzin', 'Hassa', 'İskenderun', 'Kırıkhan', 'Kumlu', 'Reyhanlı', 'Samandağ', 'Yayladağı'],
    'Iğdır': ['Merkez', 'Aralık', 'Karakoyunlu', 'Tuzluca'],
    'Isparta': ['Merkez', 'Aksu', 'Atabey', 'Eğirdir', 'Gelendost', 'Gönen', 'Keçiborlu', 'Senirkent', 'Sütçüler', 'Şarkikaraağaç', 'Uluborlu', 'Yalvaç', 'Yenişarbademli'],
    'İstanbul': ['Adalar', 'Arnavutköy', 'Ataşehir', 'Avcılar', 'Bağcılar', 'Bahçelievler', 'Bakırköy', 'Başakşehir', 'Bayrampaşa', 'Beşiktaş', 'Beykoz', 'Beylikdüzü', 'Beyoğlu', 'Büyükçekmece', 'Çatalca', 'Çekmeköy', 'Esenler', 'Esenyurt', 'Eyüpsultan', 'Fatih', 'Gaziosmanpaşa', 'Güngören', 'Kadıköy', 'Kağıthane', 'Kartal', 'Küçükçekmece', 'Maltepe', 'Pendik', 'Sancaktepe', 'Sarıyer', 'Silivri', 'Sultanbeyli', 'Sultangazi', 'Şile', 'Şişli', 'Tuzla', 'Ümraniye', 'Üsküdar', 'Zeytinburnu'],
    'İzmir': ['Balçova', 'Bayraklı', 'Bornova', 'Buca', 'Çiğli', 'Gaziemir', 'Güzelbahçe', 'Karabağlar', 'Karşıyaka', 'Konak', 'Menderes', 'Narlıdere', 'Seferihisar', 'Selçuk', 'Tire', 'Torbalı', 'Urla', 'Aliağa', 'Bayındır', 'Bergama', 'Beydağ', 'Çeşme', 'Dikili', 'Foça', 'Karaburun', 'Kemalpaşa', 'Kınık', 'Kiraz', 'Menderes', 'Ödemiş', 'Seferihisar', 'Selçuk', 'Tire', 'Torbalı', 'Urla'],
    'Kahramanmaraş': ['Merkez', 'Afşin', 'Andırın', 'Çağlayancerit', 'Ekinözü', 'Elbistan', 'Göksun', 'Nurhak', 'Pazarcık', 'Türkoğlu'],
    'Karabük': ['Merkez', 'Eflani', 'Eskipazar', 'Ovacık', 'Safranbolu', 'Yenice'],
    'Karaman': ['Merkez', 'Ayrancı', 'Başyayla', 'Ermenek', 'Kazımkarabekir', 'Sarıveliler'],
    'Kars': ['Merkez', 'Akyaka', 'Arpaçay', 'Digor', 'Kağızman', 'Selim', 'Susuz'],
    'Kastamonu': ['Merkez', 'Ağlı', 'Araç', 'Azdavay', 'Bozkurt', 'Cide', 'Çatalzeytin', 'Daday', 'Devrekani', 'Doğanyurt', 'Hanönü', 'İhsangazi', 'İnebolu', 'Küre', 'Pınarbaşı', 'Şenpazar', 'Taşköprü', 'Tosya'],
    'Kayseri': ['Melikgazi', 'Kocasinan', 'Hacılar', 'İncesu', 'Özvatan', 'Pınarbaşı', 'Sarıoğlan', 'Sarız', 'Talas', 'Tomarza', 'Yahyalı', 'Yeşilhisar', 'Develi', 'Felahiye', 'Bünyan', 'Kocasinan'],
    'Kırıkkale': ['Merkez', 'Bahşılı', 'Balışeyh', 'Çelebi', 'Delice', 'Karakeçili', 'Keskin', 'Sulakyurt', 'Yahşihan'],
    'Kırklareli': ['Merkez', 'Babaeski', 'Demirköy', 'Kofçaz', 'Lüleburgaz', 'Pehlivanköy', 'Pınarhisar', 'Vize'],
    'Kırşehir': ['Merkez', 'Akçakent', 'Akpınar', 'Boztepe', 'Çiçekdağı', 'Kaman', 'Mucur', 'Seyitgazi'],
    'Kocaeli': ['İzmit', 'Gebze', 'Derince', 'Kandıra', 'Karamürsel', 'Kartepe', 'Körfez', 'Gölcük', 'Başiskele', 'Çayırova', 'Dilovası', 'Darıca'],
    'Konya': ['Selçuklu', 'Karatay', 'Meram', 'Akören', 'Akşehir', 'Altınekin', 'Beyşehir', 'Bozkır', 'Cihanbeyli', 'Çeltik', 'Çumra', 'Derbent', 'Derebucak', 'Derebucak', 'Hadim', 'Halkapınar', 'Hüyük', 'Ilgın', 'Kadınhanı', 'Karapınar', 'Kulu', 'Sarayönü', 'Seydişehir', 'Taşkent', 'Tuzlukçu', 'Yalıhüyük', 'Yunak'],
    'Kütahya': ['Merkez', 'Altıntaş', 'Aslanapa', 'Çavdarhisar', 'Domaniç', 'Dumlupınar', 'Emet', 'Gediz', 'Hisarcık', 'Pazarlar', 'Şaphane', 'Simav', 'Tavşanlı'],
    'Malatya': ['Merkez', 'Akçadağ', 'Arapgir', 'Arguvan', 'Battalgazi', 'Darende', 'Doğanşehir', 'Doğanyol', 'Hekimhan', 'Kale', 'Kuluncak', 'Pütürge', 'Yazıhan', 'Yeşilyurt'],
    'Manisa': ['Şehzadeler', 'Yunusemre', 'Ahmetli', 'Akhisar', 'Alaşehir', 'Demirci', 'Gölmarmara', 'Gördes', 'Kırkağaç', 'Köprübaşı', 'Kula', 'Salihli', 'Sarıgöl', 'Sarıhanlı', 'Selendi', 'Soma', 'Turgutlu', 'Şehzadeler'],
    'Mardin': ['Merkez', 'Dargeçit', 'Derik', 'Kızıltepe', 'Mazıdağı', 'Midyat', 'Nusaybin', 'Ömerli', 'Savur', 'Yeşilli'],
    'Mersin': ['Toroslar', 'Mezitli', 'Yenişehir', 'Akdeniz', 'Anamur', 'Aydıncık', 'Bozyazı', 'Çamlıyayla', 'Erdemli', 'Gülnar', 'Mut', 'Silifke', 'Tarsus'],
    'Muğla': ['Merkez', 'Bodrum', 'Dalaman', 'Datça', 'Fethiye', 'Kavaklıdere', 'Köyceğiz', 'Marmaris', 'Milas', 'Ortaca', 'Ula', 'Yatağan'],
    'Muş': ['Merkez', 'Bulanık', 'Hasköy', 'Korkut', 'Malazgirt', 'Varto'],
    'Nevşehir': ['Merkez', 'Acıgöl', 'Avanos', 'Derinkuyu', 'Gülşehir', 'Hacıbektaş', 'Kozaklı', 'Ürgüp'],
    'Niğde': ['Merkez', 'Altunhisar', 'Bor', 'Çamardı', 'Çiftlik', 'Ulukışla'],
    'Ordu': ['Altınordu', 'Fatsa', 'Gülyalı', 'Gürgentepe', 'İkizce', 'Kabadüz', 'Kabataş', 'Korgan', 'Kumru', 'Mesudiye', 'Perşembe', 'Ulubey', 'Ünye'],
    'Osmaniye': ['Merkez', 'Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Sumbas', 'Toprakkale'],
    'Rize': ['Merkez', 'Ardeşen', 'Çamlıhemşin', 'Çayeli', 'Derepazarı', 'Fındıklı', 'Güneysu', 'Hemşin', 'İkizdere', 'İyidere', 'Kalkandere', 'Pazar'],
    'Sakarya': ['Serdivan', 'Adapazarı', 'Akyazı', 'Arifiye', 'Erenler', 'Ferizli', 'Geyve', 'Hendek', 'Karapürçek', 'Karasu', 'Kaynarca', 'Kocaali', 'Pamukova', 'Sapanca', 'Söğütlü', 'Taraklı'],
    'Samsun': ['İlkadım', 'Canik', 'Atakum', 'Tekkeköy', 'Bafra', 'Çarşamba', 'Havza', 'Kavak', 'Ladik', 'Ondokuzmayıs', 'Salıpazarı', 'Terme', 'Vezirköprü', 'Yakakent'],
    'Siirt': ['Merkez', 'Baykan', 'Eruh', 'Kurtalan', 'Pervari', 'Şirvan', 'Tillo'],
    'Sinop': ['Merkez', 'Ayancık', 'Boyabat', 'Durağan', 'Erfelek', 'Gerze', 'Saraydüzü', 'Türkeli'],
    'Sivas': ['Merkez', 'Akıncılar', 'Altınyayla', 'Divriği', 'Doğanşar', 'Gemerek', 'Gürün', 'Hafik', 'İmranlı', 'Kangal', 'Koyulhisar', 'Suşehri', 'Şarkışla', 'Yıldızeli', 'Zara'],
    'Şanlıurfa': ['Eyyübiye', 'Haliliye', 'Karaköprü', 'Viranşehir', 'Akçakale', 'Birecik', 'Bozova', 'Ceylanpınar', 'Halfeti', 'Hilvan', 'Siverek', 'Suruç'],
    'Şırnak': ['Merkez', 'Beytüşşebap', 'Cizre', 'Güçlükonak', 'İdil', 'Silopi', 'Uludere'],
    'Tekirdağ': ['Süleymanpaşa', 'Çorlu', 'Ergene', 'Hayrabolu', 'Malkara', 'Marmaraereğlisi', 'Muratlı', 'Saray', 'Şarköy'],
    'Tokat': ['Merkez', 'Almus', 'Artova', 'Bashçiflik', 'Erbaa', 'Niksar', 'Reşadiye', 'Sulusaray', 'Turhal', 'Yeşilyurt', 'Zile'],
    'Trabzon': ['Ortahisar', 'Akçaabat', 'Arsin', 'Araklı', 'Beşikdüzü', 'Çarşıbaşı', 'Çaykara', 'Dernekpazarı', 'Düzköy', 'Hayrat', 'Köprübaşı', 'Maçka', 'Of', 'Sürmene', 'Tonya', 'Vakfıkebir', 'Yomra'],
    'Tunceli': ['Merkez', 'Çemişgezek', 'Hozat', 'Mazgirt', 'Nazımiye', 'Ovacık', 'Pertek', 'Pülümür'],
    'Uşak': ['Merkez', 'Banaz', 'Eşme', 'Karahanlı', 'Sivaslı', 'Ulubey'],
    'Van': ['İpekyolu', 'Tuşba', 'Başkale', 'Bahçesaray', 'Çatak', 'Edremit', 'Erciş', 'Gevaş', 'Gürpınar', 'Muradiye', 'Özalp', 'Saray'],
    'Yalova': ['Merkez', 'Altınova', 'Armutlu', 'Çınarcık', 'Termal'],
    'Yozgat': ['Merkez', 'Akdağmadeni', 'Aydıncık', 'Boğazlıyan', 'Çandır', 'Çayıralan', 'Çekerek', 'Kadışehri', 'Sarıkaya', 'Sorgun', 'Şefaatli', 'Yerköy', 'Yenifakılı'],
    'Zonguldak': ['Merkez', 'Alaplı', 'Çaycuma', 'Devrek', 'Gökçebey', 'Kilimli', 'Kozlu'],
    'Aksaray': ['Merkez', 'Ağaçören', 'Eskil', 'Gülağaç', 'Güzelyurt', 'Ortaköy', 'Sarıyahşi'],
    'Ardahan': ['Merkez', 'Çıldır', 'Damal', 'Göle', 'Hanak', 'Posof'],
    'Bartın': ['Merkez', 'Amasra', 'Kurucaşile', 'Ulus'],
    'Batman': ['Merkez', 'Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Sason'],
    'Bayburt': ['Merkez', 'Aydıntepe', 'Demirözü'],
    'Kilis': ['Merkez', 'Elbeyli', 'Musabeyli', 'Polateli'],
    'Osmaniye': ['Merkez', 'Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Sumbas', 'Toprakkale'],
    'Düzce': ['Merkez', 'Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca']
  }; 

  const handleInput = (key, value) => {
    setForm({ ...form, [key]: value });
    
    // İl seçimi değiştiğinde ilçe alanını temizle
    if (key === 'il') {
      setForm(prev => ({ ...prev, ilce: '' }));
    }
    
    // Doğum tarihi alanı için otomatik formatlama
    if (key === 'dogumTarihi' && value.length === 2) {
      // GG formatında nokta ekle
      setForm(prev => ({ ...prev, dogumTarihi: value + '.' }));
    } else if (key === 'dogumTarihi' && value.length === 5) {
      // GG.AA formatında nokta ekle
      setForm(prev => ({ ...prev, dogumTarihi: value + '.' }));
    }
    
    // Telefon numarası alanı için otomatik formatlama
    if (key === 'tel') {
      // Sadece rakamları al
      const cleanedValue = value.replace(/\D/g, '');
      
      // 11 haneyi geçme
      const limitedValue = cleanedValue.slice(0, 11);
      
      // Telefon formatı: 0 (5XX) XXX XX XX
      let formattedValue = limitedValue;
      if (limitedValue.length > 0) {
        formattedValue = limitedValue;
        if (limitedValue.length >= 4) {
          formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4);
        }
        if (limitedValue.length >= 7) {
          formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7);
        }
        if (limitedValue.length >= 9) {
          formattedValue = limitedValue.slice(0, 1) + ' (' + limitedValue.slice(1, 4) + ') ' + limitedValue.slice(4, 7) + ' ' + limitedValue.slice(7, 9) + ' ' + limitedValue.slice(9);
        }
      }
      
      setForm(prev => ({ ...prev, tel: formattedValue }));
    }
  };

  const handleMaddeSecim = (maddeKey) => {
    setSeciliMadde(maddeKey);
    // Diğer maddelerin değerlerini sıfırla
    const tumMaddeler = ['muhurBedeli', 'muhurZayi', 'isyeriAcma', 'seyyarSatici', 'mesafeOlcum'];
    tumMaddeler.forEach(madde => {
      if (madde !== maddeKey) {
        setForm(prev => ({ ...prev, [madde]: '' }));
      }
    });
  };

  const handleSaveAndPrint = () => {
    // Validasyon kontrolleri
    const errors = [];
    
    // 1. Gerçek/Tüzel kişi seçimi kontrolü
    if (!kisiTuru) {
      errors.push("Lütfen Gerçek Kişi veya Tüzel Kişi seçiniz.");
    }
    
    // 2. Adı, Soyadı / Ünvanı kontrolü
    if (!form.adiSoyadi || form.adiSoyadi.trim() === '') {
      errors.push("Adı, Soyadı / Ünvanı alanı zorunludur.");
    }
    
    // 3. Adres kontrolü
    if ((!form.evAdresi || form.evAdresi.trim() === '') && (!form.isAdresi || form.isAdresi.trim() === '')) {
      errors.push("En az bir adres alanı (Ev veya İş) doldurulmalıdır.");
    }
    
    // 4. Doğum Tarihi kontrolü
    if (!form.dogumTarihi || form.dogumTarihi.trim() === '') {
      errors.push("Doğum Tarihi alanı zorunludur.");
    }
    
    // 5. T.C. Kimlik Numarası kontrolü
    if (!form.tcNo || form.tcNo.trim() === '') {
      errors.push("T.C. Kimlik Numarası alanı zorunludur.");
    }
    
    // 6. Vergi Dairesi/Numarası kontrolü
    if ((!form.vergiDairesi || form.vergiDairesi.trim() === '') || (!form.vergiNo || form.vergiNo.trim() === '')) {
      errors.push("Vergi Dairesi ve Vergi Numarası alanları zorunludur.");
    }
    
    // 7. Faaliyet Konusu kontrolü
    if (!form.faaliyet || form.faaliyet.trim() === '') {
      errors.push("Faaliyet Konusu alanı zorunludur.");
    }
    
    // 8. Telefon Numarası kontrolü
    if (!form.tel || form.tel.trim() === '') {
      errors.push("Telefon Numarası alanı zorunludur.");
    }
    
    // 9. Tahakkuk Maddeleri kontrolü
    if (!seciliMadde) {
      errors.push("Lütfen en az bir tahakkuk maddesi seçiniz.");
    }
    
    // 10. Zabıta Görevlileri kontrolü
    for (let i = 1; i <= 2; i++) {
      const ad = form[`zabita${i}_ad`];
      const sicil = form[`zabita${i}_sicil`];
      const rutbe = form[`zabita${i}_rutbe`];
      
      if ((ad && ad.trim() !== '') || (sicil && sicil.trim() !== '')) {
        if (!rutbe || rutbe.trim() === '') {
          errors.push(`${i}. Zabıta görevlisinin Rütbesi seçilmelidir.`);
        }
      }
    }
    
    // Hata varsa göster ve işlemi durdur
    if (errors.length > 0) {
      Alert.alert("Eksik Bilgi", errors.join("\n"));
      return;
    }
    
    // Tüm kontroller başarılı, kaydet ve yazdır
    console.log("Kaydediliyor...", { ...form, seriNo, kisiTuru, seciliMadde });
    
    // Veri tabanına kaydetme işlemi
    const kayitVerisi = {
      seriNo: seriNo,
      kisiTuru: kisiTuru,
      tutanaTuru: 'BelediyeUcretTarifesi',
      formData: form,
      seciliMadde: seciliMadde,
      kayitTarihi: new Date().toISOString(),
      pdfDosyasi: `belediye-ucret-tarifesi-${seriNo}.pdf`
    };
    
    // Burada gerçek veri tabanı kayıt işlemi yapılacak
    // Örnek: AsyncStorage veya API çağrısı
    try {
      console.log("=== handleSaveAndPrint Başladı ===");
      console.log("Seri No:", seriNo);
      console.log("Kişi Türü:", kisiTuru);
      console.log("Form Verileri:", form);
      console.log("Seçili Madde:", seciliMadde);

      // Veri tabanına kaydetme işlemi
      console.log("Kayıt verisi hazırlanıyor:", kayitVerisi);
      await AsyncStorage.setItem(`kayit_${seriNo}`, JSON.stringify(kayitVerisi));
      console.log("Veri tabanına kaydedildi:", `kayit_${seriNo}`);

      // HEMEN KONTROL ET: Veri gerçekten orada mı?
      const kontrolVerisi = await AsyncStorage.getItem(`kayit_${seriNo}`);
      console.log("Veri Tabanındaki Mevcut Kayıt:", JSON.parse(kontrolVerisi));
      
      // Form verilerini PDF olarak kaydetme işlemi
      const pdfData = {
        ...form,
        seriNo: seriNo,
        kisiTuru: kisiTuru,
        seciliMadde: seciliMadde,
        kayitTarihi: new Date().toLocaleString('tr-TR')
      };
      
      // PDF HTML oluştur
      console.log("PDF HTML oluşturuluyor...");
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Belediye Ücret Tarifesi - Seri No ${seriNo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .section { margin-bottom: 15px; }
            .label { font-weight: bold; }
            .value { margin-left: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>T.C. MUDANYA BELEDİYE BAŞKANLIĞI</h2>
            <h3>ZABITA MÜDÜRLÜĞÜ</h3>
            <h4>BELEDİYE ÜCRET TARİFESİ BİLDİRİM TEBLİĞİ</h4>
            <p><strong>Seri No:</strong> ${seriNo}</p>
            <p><strong>Kayıt Tarihi:</strong> ${pdfData.kayitTarihi}</p>
          </div>
          
          <div class="section">
            <p><strong>Kişi Türü:</strong> ${kisiTuru === 'gercek' ? 'Gerçek Kişi' : 'Tüzel Kişi'}</p>
            <p><strong>Adı Soyadı / Ünvanı:</strong> ${form.adiSoyadi}</p>
            <p><strong>Ev Adresi:</strong> ${form.evAdresi}</p>
            <p><strong>İş Adresi:</strong> ${form.isAdresi}</p>
            <p><strong>Baba Adı:</strong> ${form.babaAdi}</p>
            <p><strong>Doğum Yeri:</strong> ${form.dogumYeri}</p>
            <p><strong>Doğum Tarihi:</strong> ${form.dogumTarihi}</p>
          </div>
          
          <div class="section">
            <p><strong>İl:</strong> ${form.il}</p>
            <p><strong>İlçe:</strong> ${form.ilce}</p>
            <p><strong>Mahalle:</strong> ${form.mahalle}</p>
          </div>
          
          <div class="section">
            <p><strong>T.C. Kimlik No:</strong> ${form.tcNo || '-'}</p>
            <p><strong>Vergi No:</strong> ${form.vergiNo || '-'}</p>
            <p><strong>Vergi Dairesi:</strong> ${form.vergiDairesi || '-'}</p>
          </div>
          
          <div class="section">
            <p><strong>Faaliyet Konusu:</strong> ${form.faaliyet}</p>
            <p><strong>Telefon:</strong> ${form.tel}</p>
            <p><strong>Açıklama:</strong> ${form.aciklama || '-'}</p>
          </div>
          
          <div class="section">
            <p><strong>Seçilen Tahakkuk Maddesi:</strong> ${seciliMadde}</p>
          </div>
          
          <div class="section">
            <h4>Zabıta Görevlileri</h4>
            <p><strong>1. Görevli:</strong> ${form.zabita1_ad} - ${form.zabita1_rutbe} - ${form.zabita1_sicil} - ${form.zabita1_birim}</p>
            <p><strong>2. Görevli:</strong> ${form.zabita2_ad} - ${form.zabita2_rutbe} - ${form.zabita2_sicil} - ${form.zabita2_birim}</p>
          </div>
        </body>
        </html>
      `;
      
      // PDF oluştur ve yazdır
      console.log("PDF oluşturuluyor...");
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      console.log("PDF oluşturuldu, geçici URI:", uri);

      const yeniPdfYolu = FileSystem.documentDirectory + `tutanak_${seriNo}.pdf`;
      console.log("PDF taşınacak yol:", yeniPdfYolu);
      await FileSystem.moveAsync({
        from: uri,
        to: yeniPdfYolu
      });
      console.log("PDF taşındı:", yeniPdfYolu);

      // Şimdi bu 'yeniPdfYolu' değerini veri tabanına kaydet.
      kayitVerisi.pdfUri = yeniPdfYolu;
      console.log("Veri tabanı güncelleniyor (pdfUri ile)...");
      await AsyncStorage.setItem(`kayit_${seriNo}`, JSON.stringify(kayitVerisi));
      console.log("Veri tabanı güncellendi");

      // Yazdırma sayfasını aç
      console.log("Yazdırma sayfası açılıyor...");
      await Print.printAsync({ uri });
      console.log("Yazdırma sayfası açıldı");
      
      Alert.alert("Başarılı", `Seri No: ${seriNo} başarıyla kaydedildi ve PDF oluşturuldu.`);
      console.log("Alert gösterildi");
      setSeriNo(prev => prev + 1);
      console.log("Seri no artırıldı:", seriNo + 1);

      // Ceza tutanakları sayfasına yönlendirme
      console.log("Ceza tutanakları sayfasına yönlendiriliyor...");
      navigation.navigate('CezaTutanaklari', { seriNo: seriNo });
      console.log("Yönlendirme tamamlandı");
      
    } catch (error) {
      console.error("Kayıt hatası:", error);
      Alert.alert("Hata", "Kayıt sırasında bir hata oluştu: " + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView horizontal={true} contentContainerStyle={{flexGrow: 1}}>
        <ScrollView style={styles.verticalScroll}>
          <View style={styles.formContainer}>
            
            {/* BAŞLIK (TÜM SATIRLAR EŞİTLENDİ) */}
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }} />
              <View style={styles.headerCenter}>
                <Text style={styles.unifiedHeaderStyle}>T.C.</Text>
                <Text style={styles.unifiedHeaderStyle}>MUDANYA BELEDİYE BAŞKANLIĞI</Text>
                <Text style={styles.unifiedHeaderStyle}>ZABITA MÜDÜRLÜĞÜ</Text>
              </View>
              <View style={styles.seriNoBox}>
                <TextInput
                  style={styles.seriNoInput}
                  value={seriNo.toString()}
                  editable={false}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* KİŞİ TÜRÜ SEÇİMİ */}
            <View style={styles.row}>
              <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#DAEEF3' }]} onPress={() => setKisiTuru('gercek')}>
                <Text style={styles.boldText}>Gerçek Kişi</Text>
                <View style={styles.checkbox}>{kisiTuru === 'gercek' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
              </TouchableOpacity>
              <View style={{ flex: 2, borderRightWidth: 1 }} />
              <TouchableOpacity activeOpacity={1} style={[styles.kisiTurCell, { backgroundColor: '#FDE9D9' }]} onPress={() => setKisiTuru('tuzel')}>
                <Text style={styles.boldText}>Tüzel Kişi</Text>
                <View style={styles.checkbox}>{kisiTuru === 'tuzel' && <MaterialCommunityIcons name="check" size={16} color="black" />}</View>
              </TouchableOpacity>
            </View>

            <View style={styles.subHeader}><Text style={styles.boldText}>Belediye Ücret Tarifesi Bildirim Tebliği</Text></View>

            {/* KİMLİK VE ADRES BİLGİLERİ */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Adı, Soyadı / Ünvanı</Text><TextInput style={styles.input} value={form.adiSoyadi} onChangeText={(v) => handleInput('adiSoyadi', v)} /></View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1, height: 75 }]}>
                <Text style={styles.label}>Adresi</Text>
                <View style={styles.addressRow}><Text style={styles.miniLabel}>Ev</Text><TextInput style={[styles.input, { flex: 1 }]} value={form.evAdresi} onChangeText={(v) => handleInput('evAdresi', v)} /></View>
                <View style={styles.addressRow}><Text style={styles.miniLabel}>İş</Text><TextInput style={[styles.input, { flex: 1 }]} value={form.isAdresi} onChangeText={(v) => handleInput('isAdresi', v)} /></View>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Baba Adı</Text><TextInput style={styles.input} value={form.babaAdi} onChangeText={(v) => handleInput('babaAdi', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Yeri</Text><TextInput style={styles.input} value={form.dogumYeri} onChangeText={(v) => handleInput('dogumYeri', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Doğum Tarihi</Text><TextInput style={styles.input} value={form.dogumTarihi} onChangeText={(v) => handleInput('dogumTarihi', v)} placeholder="GG.AA.YYYY" keyboardType="numeric" maxLength={10} /></View>
            </View>

            {/* NÜFUS KAYIT ALANI */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1.2, backgroundColor: '#f9f9f9' }]}><Text style={styles.boldText}>Nüfusa Kayıtlı Olduğu</Text></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.microLabel}>İl</Text>
                <Picker
                  selectedValue={form.il}
                  style={{ height: 40, width: '100%' }}
                  onValueChange={(itemValue) => handleInput('il', itemValue)}
                >
                  <Picker.Item label="İl Seçiniz..." value="" />
                  {iller.map((il, index) => (
                    <Picker.Item key={index} label={il} value={il} />
                  ))}
                </Picker>
              </View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.microLabel}>İlçe</Text>
                <Picker
                  selectedValue={form.ilce}
                  style={{ height: 40, width: '100%' }}
                  onValueChange={(itemValue) => handleInput('ilce', itemValue)}
                  enabled={form.il !== ''}
                >
                  <Picker.Item label="Önce İl Seçiniz..." value="" />
                  {form.il && ilceler[form.il] && ilceler[form.il].map((ilce, index) => (
                    <Picker.Item key={index} label={ilce} value={ilce} />
                  ))}
                </Picker>
              </View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.microLabel}>Mahalle</Text><TextInput style={styles.input} value={form.mahalle} onChangeText={(v) => handleInput('mahalle', v)} /></View>
            </View>

            {/* EKLENEN YENİ ALAN (GÖRSELDEKİ ORTA KISIM) */}
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>T.C. Kimlik Numarası</Text><TextInput style={styles.input} value={form.tcNo} onChangeText={(v) => handleInput('tcNo', v)} keyboardType="numeric" maxLength={11} /></View>
              <View style={[styles.cell, { flex: 1 }]}>
                <Text style={styles.label}>Vergi Dairesi / Numarası</Text>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  <TextInput 
                    style={[styles.input, { flex: 1 }]} 
                    value={form.vergiDairesi} 
                    onChangeText={(v) => handleInput('vergiDairesi', v)} 
                    placeholder="Vergi Dairesi"
                  />
                  <TextInput 
                    style={[styles.input, { flex: 1 }]} 
                    value={form.vergiNo} 
                    onChangeText={(v) => handleInput('vergiNo', v)} 
                    placeholder="Vergi No"
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Faaliyet Konusu</Text><TextInput style={styles.input} value={form.faaliyet} onChangeText={(v) => handleInput('faaliyet', v)} /></View>
              <View style={[styles.cell, { flex: 1 }]}><Text style={styles.label}>Telefon Numarası</Text><TextInput style={styles.input} value={form.tel} onChangeText={(v) => handleInput('tel', v)} keyboardType="phone-pad" placeholder="0 (5XX) XXX XX XX" maxLength={17} /></View>
            </View>

            {/* TAHAKKUK MADDELERİ */}
            <View style={styles.subHeader}><Text style={styles.boldText}>Tahakkuk Edilecek Maddeler</Text></View>
            {[
              { label: 'S - 14 Mühür Bedeli', key: 'muhurBedeli' },
              { label: 'S - 15 Mühür Zayii Bedeli', key: 'muhurZayi' },
              { label: 'S - 16 İşyeri Açma ve Çalışma Ruhsatlarına tabi işletmelerin Kontrol denetim ve tespit bedeli', key: 'isyeriAcma' },
              { label: 'S - 19 Seyyar Satıcılara ve İşletmelere ait işgale konu ürünlerin kaldırılması ve nakliye bedeli', key: 'seyyarSatici' },
              { label: 'T - 3 Mesafe Ölçüm Bedeli', key: 'mesafeOlcum' },
            ].map((item, idx) => (
              <View key={idx} style={styles.row}>
                <View style={[styles.cell, { flex: 1 }]}><Text style={styles.tableText}>{item.label}</Text></View>
                <View style={[styles.cell, { width: 100, alignItems: 'center', justifyContent: 'center' }]}>
                  <TouchableOpacity 
                    style={styles.checkbox} 
                    onPress={() => handleMaddeSecim(item.key)}
                  >
                    {seciliMadde === item.key && <MaterialCommunityIcons name="check" size={16} color="#6f42c1" />}
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* TEBLİĞ ŞERHİ */}
            <View style={styles.longTextRow}>
              <Text style={styles.tebligatText}>Kişinin huzurunda/gıyabında hazırlanan işbu tutanak yukarıda açık bilgileri belirtilen şahsa/tüzel kişiye ……./……../202…..tarihinde aşağıda isimleri sıralanan Belediye Zabıta görevlileri tarafından tebliğ edilmiştir.</Text>
            </View>

            {/* İMZA VE AÇIKLAMA */}
            <View style={[styles.row, { borderBottomWidth: 1 }]}>
              <View style={{ flex: 1.2, borderRightWidth: 1, alignItems: 'center', padding: 5, paddingTop: 10 }}>
                <Text style={{ fontSize: 11, textAlign: 'center' }}>Tahakkuk İşlemi yapılacak Şahsın/Tüzel Kişinin İmzası</Text>
              </View>
              <View style={{ flex: 2.8 }}>
                <View style={{ padding: 5, borderBottomWidth: 1, backgroundColor: '#f2f2f2', alignItems: 'center' }}><Text style={styles.boldText}>Açıklama</Text></View>
                <View style={{ height: 80, padding: 5 }}><TextInput multiline style={{flex:1, textAlignVertical:'top'}} value={form.aciklama} onChangeText={(v)=>handleInput('aciklama',v)} /></View>
              </View>
            </View>

            {/* ZABITA GÖREVLİLERİ TABLOSU */}
            <View style={styles.subHeader}><Text style={styles.boldText}>İşlemi Yapan Belediye Zabıta Görevlileri</Text></View>
            <View style={styles.row}>
              <View style={[styles.cell, {flex:1.5}]}><Text style={styles.microLabel}>Adı Soyadı</Text></View>
              <View style={[styles.cell, {flex:1.2}]}><Text style={styles.microLabel}>Rütbesi</Text></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>Sicil</Text></View>
              <View style={[styles.cell, {flex:1.2}]}><Text style={styles.microLabel}>Birimi</Text></View>
              <View style={[styles.cell, {flex:1}]}><Text style={styles.microLabel}>İmza</Text></View>
            </View>
            {[1, 2].map((i) => (
              <View key={i} style={styles.row}>
                <View style={[styles.cell, {flex:1.5}]}><TextInput style={styles.input} value={form[`zabita${i}_ad`]} onChangeText={(v) => handleInput(`zabita${i}_ad`, v)} /></View>
                <View style={[styles.cell, {flex:1.2}]}>
                  <Picker
                    selectedValue={form[`zabita${i}_rutbe`]}
                    style={{ height: 40, width: '100%' }}
                    onValueChange={(itemValue) => handleInput(`zabita${i}_rutbe`, itemValue)}
                  >
                    <Picker.Item label="Rütbe Seçiniz..." value="" />
                    <Picker.Item label="Zabıta Müdürü" value="Zabıta Müdürü" />
                    <Picker.Item label="Zabıta Amiri" value="Zabıta Amiri" />
                    <Picker.Item label="Zabıta Komiseri" value="Zabıta Komiseri" />
                    <Picker.Item label="Zabıta Memuru" value="Zabıta Memuru" />
                    <Picker.Item label="Memur" value="Memur" />
                    <Picker.Item label="Kamu Personeli" value="Kamu Personeli" />
                  </Picker>
                </View>
                <View style={[styles.cell, {flex:1}]}><TextInput style={styles.input} value={form[`zabita${i}_sicil`]} onChangeText={(v) => handleInput(`zabita${i}_sicil`, v)} /></View>
                <View style={[styles.cell, {flex:1.2}]}><TextInput style={styles.input} value={form[`zabita${i}_birim`] || 'Zabıta Müdürlüğü'} onChangeText={(v) => handleInput(`zabita${i}_birim`, v)} /></View>
                <View style={[styles.cell, {flex:1}]}></View>
              </View>
            ))}

            {/* TEBLİGAT METNİ */}
            <View style={styles.subHeader}><Text style={styles.boldText}>Tebligat Metni</Text></View>
            <View style={styles.legalNoticeContainer}>
              <Text style={styles.legalNoticeText}>2464 sayılı Belediye Gelirleri Kanununun ilgili maddelerine istinaden hazırlanan ve Belediye Meclisinin almış olduğu kararı ile yürürlüğe giren ………..... yılı Ücret Tarifesi uyarınca; yukarıda/ekte işaretli ücret tarifesinde yer alan kalemler hakkında Mudanya Belediyesi Gelirler Müdürlüğü tarafından tarafınıza tarh ve tahakkuk işlemleri yapılacaktır.</Text>
              <Text style={styles.legalNoticeText}>Tahakkuk ettirilen tutarların, tebliğ tarihinden itibaren yasal süre içerisinde Belediyemiz veznelerine ödenmesi gerekmektedir.</Text>
              <Text style={styles.legalNoticeText}>Süresi içerisinde ödenmeyen alacaklar hakkında 6183 sayılı Amme Alacaklarının Tahsil Usulü Hakkında Kanun hükümleri uygulanacaktır.</Text>
            </View>

            {/* BUTON */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveAndPrint}>
                <MaterialCommunityIcons name="content-save" size={24} color="white" />
                <Text style={styles.buttonText}>KAYDET VE YAZDIR</Text>
              </TouchableOpacity>
            </View>

          </View>
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  verticalScroll: { flex: 1 },
  formContainer: { width: 850, padding: 10, borderWidth: 1.5, borderColor: '#000', margin: 10, alignSelf: 'center', backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1 },
  headerCenter: { flex: 3, alignItems: 'center' },
  unifiedHeaderStyle: { fontSize: 15, fontWeight: 'bold', color: '#000', textAlign: 'center' },
  seriNoBox: { flex: 1, alignItems: 'flex-end', paddingRight: 10 },
  seriNoInput: {
    backgroundColor: '#f5f8fc',
    borderWidth: 1,
    borderColor: '#d8e2ed',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#103d7d',
    textAlign: 'center',
    minWidth: 80,
  },
  subHeader: { backgroundColor: '#f2f2f2', borderBottomWidth: 1, borderTopWidth: 1, padding: 6, alignItems: 'center' },
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  cell: { padding: 5, borderRightWidth: 1, justifyContent: 'center' },
  kisiTurCell: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8 },
  label: { fontSize: 10, fontWeight: 'bold', marginBottom: 2 },
  input: { fontSize: 12, padding: 5, backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc' },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  miniLabel: { fontSize: 9, width: 25, fontWeight: 'bold' },
  microLabel: { fontSize: 9, textAlign: 'center', fontWeight: 'bold' },
  checkbox: { width: 20, height: 20, borderWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  boldText: { fontSize: 11, fontWeight: 'bold' },
  tableText: { fontSize: 11 },
  longTextRow: { padding: 10, borderBottomWidth: 1 },
  tebligatText: { fontSize: 11, lineHeight: 18 },
  legalNoticeContainer: { padding: 10 },
  legalNoticeText: { fontSize: 10, textAlign: 'justify' },
  buttonContainer: { padding: 20, alignItems: 'center' },
  saveButton: { backgroundColor: '#2e7d32', flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold', marginLeft: 10, fontSize: 16 }
});

export default BelediyeUcretTarifesiScreen;