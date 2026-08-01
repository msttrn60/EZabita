import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  Image,
  ActivityIndicator
} from 'react-native';
import { supabase } from '../config/supabase';
import ChoiceDropdown from '../components/ChoiceDropdown';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { OfflineSyncService } from '../services/OfflineSyncService';

export default function IhtarnameEkleScreen({ navigation, route, user }) {
  // Sabit metinler dışındaki tüm kalemle yazılan dinamik veri giriş alanları
  const currentYearStr = new Date().getFullYear().toString();
  const [tarih, setTarih] = useState(new Date().toLocaleDateString('tr-TR'));
  const [cilt, setCilt] = useState('A');
  const [siraNo, setSiraNo] = useState('Oto.'); // Kaydet butonuna basıldığında atanacak
  const [yukleniyor, setYukleniyor] = useState(false);
  
  const [adiSoyadi, setAdiSoyadi] = useState('');
  const [tcKimlik, setTcKimlik] = useState('');
  const [babaAdi, setBabaAdi] = useState('');
  const [isAdresi, setIsAdresi] = useState('');
  const [evAdresi, setEvAdresi] = useState('');
  const [telefon, setTelefon] = useState('');
  const [ihtarNedenleri, setIhtarNedenleri] = useState('');
  const [sureGun, setSureGun] = useState('3');
  
  const [tebellugEden, setTebellugEden] = useState('');
  const [tebellugEdenUnvan, setTebellugEdenUnvan] = useState('');
  const [tebellugEdenTc, setTebellugEdenTc] = useState('');
  
  const [tebligEden1, setTebligEden1] = useState('');
  const [sicilNo1, setSicilNo1] = useState('');
  const [rutbe1, setRutbe1] = useState('');
  
  const [tebligEden2, setTebligEden2] = useState('');
  const [sicilNo2, setSicilNo2] = useState('');
  const [rutbe2, setRutbe2] = useState('');
  
  const [kullanicilar, setKullanicilar] = useState([]);
  const [medyalar, setMedyalar] = useState([]);

  const { recordToEdit } = route.params || {};

  React.useEffect(() => {
    if (recordToEdit) {
      setTarih(recordToEdit.tarih || new Date().toLocaleDateString('tr-TR'));
      setSiraNo(recordToEdit.seri_no || 'Oto.');
      setAdiSoyadi(recordToEdit.adi_soyadi || '');
      
      const det = recordToEdit.detaylar || {};
      setCilt(det.cilt || 'A');
      setTcKimlik(det.tcKimlik || '');
      setBabaAdi(det.babaAdi || '');
      setIsAdresi(det.isAdresi || '');
      setEvAdresi(det.evAdresi || '');
      setTelefon(det.telefon || '');
      setIhtarNedenleri(det.ihtarNedenleri || '');
      setSureGun(det.sureGun || '3');
      
      setTebellugEden(det.tebellugEden || '');
      setTebellugEdenUnvan(det.tebellugEdenUnvan || '');
      setTebellugEdenTc(det.tebellugEdenTc || '');
      
      if (det.tebligEden1) {
        setTebligEden1(det.tebligEden1);
        setSicilNo1(det.sicilNo1 || '');
        setRutbe1(det.rutbe1 || '');
      } else if (user) {
        setTebligEden1(`${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim());
        setSicilNo1(user?.sicil || '');
        setRutbe1(user?.rank || '');
      }
      
      if (det.tebligEden2) {
        setTebligEden2(det.tebligEden2);
        setSicilNo2(det.sicilNo2 || '');
        setRutbe2(det.rutbe2 || '');
      }
      if (det.medya_urlleri) setMedyalar(det.medya_urlleri);
    } else if (user) {
      setTebligEden1(`${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim());
      setSicilNo1(user?.sicil || '');
      setRutbe1(user?.rank || '');
    }
    const fetchUsers = async () => {
      try {
        const { data } = await supabase.from('users').select('*');
        if (data) setKullanicilar(data);
      } catch (err) {}
    };
    fetchUsers();
  }, [user, recordToEdit]);

  const generateSiraNo = async () => {
    const currentYear = new Date().getFullYear();
    const prefix = `${currentYear}/`;
    try {
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'İhtarname')
        .ilike('seri_no', `${prefix}%`)
        .order('seri_no', { ascending: false })
        .limit(1);

      if (error) throw error;

      let nextSequence = 1;
      if (data && data.length > 0 && data[0].seri_no) {
        const numPart = data[0].seri_no.split('/')[1];
        if (numPart && !isNaN(numPart) && !numPart.includes('OFF')) {
          nextSequence = parseInt(numPart, 10) + 1;
        }
      }
      return `${prefix}${nextSequence.toString().padStart(6, '0')}`;
    } catch (err) {
      const randomPart = Math.floor(100000 + Math.random() * 900000);
      return `${prefix}OFF-${randomPart}`;
    }
  };

  const pickMedia = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Reddedildi', 'Medya galerisine erişim izni gereklidir.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 0.5,
        allowsMultipleSelection: true,
      });
      if (!result.canceled && result.assets) {
        setMedyalar(prev => [...prev, ...result.assets.map(a => a.uri)]);
      }
    } catch (error) {
      console.warn("Medya seçilirken hata:", error);
    }
  };

  const handleKaydet = async () => {
    if (!adiSoyadi || !ihtarNedenleri) {
      Alert.alert("Hata", "Lütfen Adı Soyadı ve İhtar Nedenleri alanlarını doldurun.");
      return;
    }
    
    setYukleniyor(true);
    try {
      let finalSeriNo = recordToEdit ? recordToEdit.seri_no : await generateSiraNo();
      
      // Çakışma kontrolü (Eğer offline değilse ve yeni kayıtsa)
      if (!recordToEdit && !finalSeriNo.includes('OFF-')) {
        let isUnique = false;
        let retries = 0;
        while (!isUnique && retries < 5) {
          const { data } = await supabase
            .from('tutanaklar')
            .select('id')
            .eq('turu', 'İhtarname')
            .eq('seri_no', finalSeriNo)
            .limit(1);
            
          if (data && data.length > 0) {
            const prefix = `${new Date().getFullYear()}/`;
            const numPart = finalSeriNo.split('/')[1];
            const nextSequence = parseInt(numPart, 10) + 1;
            finalSeriNo = `${prefix}${nextSequence.toString().padStart(6, '0')}`;
            retries++;
            await new Promise(res => setTimeout(res, Math.random() * 400 + 200));
          } else {
            isUnique = true;
          }
        }
      }

      let uploadedMedyalar = [...medyalar];
      let filesToUpload = [];
      for (let i = 0; i < uploadedMedyalar.length; i++) {
        if (!uploadedMedyalar[i].startsWith('http')) {
          const actualExt = uploadedMedyalar[i].endsWith('.mp4') || uploadedMedyalar[i].includes('video') ? 'mp4' : 'jpg';
          const actualMime = actualExt === 'mp4' ? 'video/mp4' : 'image/jpeg';
          const actualFileName = `Ihtarname_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}_${i}.${actualExt}`;
          filesToUpload.push({
            localUri: uploadedMedyalar[i],
            dosyaAdi: actualFileName,
            mimeType: actualMime,
            dbField: 'detaylar.medya_urlleri',
            isArray: true,
            index: i
          });
        }
      }

      try {
        let isUploadError = false;
        for (let file of filesToUpload) {
          try {
             const url = await uploadFileToSupabase('tutanaklar', file.dosyaAdi, file.localUri, file.mimeType);
             if (url) uploadedMedyalar[file.index] = url;
          } catch(err) {
             isUploadError = true;
             break;
          }
        }
        
        if (isUploadError) throw new Error("Dosya Yükleme Hatası - Çevrimdışı moda geçiliyor");

        const yeniKayit = {
          seri_no: finalSeriNo,
          turu: 'İhtarname',
          adi_soyadi: adiSoyadi,
          tarih: tarih,
          detaylar: {
            ...(recordToEdit ? recordToEdit.detaylar : {}),
            cilt, tcKimlik, babaAdi, isAdresi, evAdresi, telefon, ihtarNedenleri, sureGun,
            tebellugEden, tebellugEdenUnvan, tebellugEdenTc, tebligEden1, sicilNo1, rutbe1, tebligEden2, sicilNo2, rutbe2, medya_urlleri: uploadedMedyalar
          }
        };

        if (recordToEdit) {
          const { error } = await supabase.from('tutanaklar').update(yeniKayit).eq('id', recordToEdit.id);
          if (error) throw error;
          Alert.alert(
            "Başarılı", 
            `İhtarname başarıyla güncellendi.`,
            [{ text: "Tamam", onPress: () => navigation.navigate('YazilanCezalar') }]
          );
        } else {
          const { error } = await supabase.from('tutanaklar').insert([yeniKayit]);
          if (error) throw error;
          setSiraNo(finalSeriNo);
          Alert.alert(
            "Başarılı", 
            `İhtarname kaydı başarıyla oluşturuldu.\nSeri No: ${finalSeriNo}`,
            [{ text: "Tamam", onPress: () => navigation.navigate('YazilanCezalar') }]
          );
        }
      } catch (error) {
        console.log("Online kayıt başarısız, kuyruğa alınıyor: ", error);
        
        if (recordToEdit) {
           Alert.alert('Hata', 'Güncelleme işlemi çevrimdışı yapılamaz. Lütfen internet bağlantınızı kontrol edin.');
           setYukleniyor(false);
           return;
        }
        
        const offlineKayit = {
          seri_no: finalSeriNo,
          turu: 'İhtarname',
          adi_soyadi: adiSoyadi,
          tarih: tarih,
          yazan_kullanici: user?.username,
          detaylar: {
            cilt, tcKimlik, babaAdi, isAdresi, evAdresi, telefon, ihtarNedenleri, sureGun,
            tebellugEden, tebellugEdenUnvan, tebellugEdenTc, tebligEden1, sicilNo1, rutbe1, tebligEden2, sicilNo2, rutbe2, medya_urlleri: medyalar
          }
        };
        
        const syncTask = {
           turu: 'İhtarname',
           yeniKayit: offlineKayit,
           filesToUpload: filesToUpload
        };
        
        await OfflineSyncService.saveToQueue(syncTask);
        setSiraNo(finalSeriNo);
        Alert.alert(
          "Çevrimdışı Kaydedildi", 
          "İnternet bağlantısı kurulamadı. Kaydınız cihaza kaydedildi, internet geldiğinde otomatik yüklenecektir.",
          [{ text: "Tamam", onPress: () => navigation.navigate('YazilanCezalar') }]
        );
      }
    } catch (generalError) {
      console.error(generalError);
      Alert.alert("Hata", "Beklenmeyen bir hata oluştu.");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.formCard}>
        
        {/* ÜST BAŞLIK VE LOGO ALANI */}
        <View style={styles.headerRow}>
          <View style={{alignItems: 'center', width: 80}}>
            <Image source={require('../../assets/mudanyabelediyelogo.png')} style={{width: 70, height: 70, resizeMode: 'contain'}} />
            <Text style={{fontSize: 9, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', marginTop: 2, width: 80}}>MUDANYA{'\n'}BELEDİYESİ</Text>
          </View>
          
          <View style={styles.centerTitleCol}>
            <Text style={styles.mainTitle}>ZABITA MÜDÜRLÜĞÜ</Text>
            <Text style={styles.subTitle} adjustsFontSizeToFit numberOfLines={1}>İHTARNAME</Text>
          </View>
          
          <View style={styles.rightInfoCol}>
            <TextInput 
              style={[styles.inputUnderline, styles.textRight, styles.boldText]}
              value={tarih}
              onChangeText={setTih => setTarih(tih)}
              placeholder="GG/AA/YYYY"
            />
            <View style={styles.inlineRow}>
              <Text style={styles.labelFixed}>CİLT : </Text>
              <TextInput 
                style={[styles.inputUnderline, styles.flex1, styles.boldText, {color: 'red'}]}
                value={cilt}
                onChangeText={setCilt}
              />
            </View>
            <View style={styles.inlineRow}>
              <Text style={styles.labelFixed}>SIRA No : </Text>
              <TextInput 
                style={[styles.inputUnderline, styles.flex1, styles.boldText, {color: 'red'}]}
                value={siraNo}
                onChangeText={setSiraNo}
              />
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* FORM GİRİŞ ALANLARI */}
        <View style={styles.formBody}>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>ADI SOYADI / ÜNVANI :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={adiSoyadi} 
              onChangeText={setAdiSoyadi}
              placeholder="Yazınız..."
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>T.C. KİMLİK NO :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={tcKimlik} 
              onChangeText={(val) => setTcKimlik(val.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              maxLength={11}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>BABA ADI :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={babaAdi} 
              onChangeText={setBabaAdi}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>İŞ ADRESİ :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={isAdresi} 
              onChangeText={setIsAdresi}
              multiline
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>EV ADRESİ :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={evAdresi} 
              onChangeText={setEvAdresi}
              multiline
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>TELEFON :</Text>
            <TextInput 
              style={styles.inputUnderline} 
              value={telefon} 
              onChangeText={(text) => {
                const cleaned = text.replace(/\D/g, '');
                let formatted = cleaned;
                if (cleaned.length > 10) {
                  formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7,9)} ${cleaned.slice(9,11)}`;
                } else if (cleaned.length > 9) {
                  formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7,9)} ${cleaned.slice(9)}`;
                } else if (cleaned.length > 7) {
                  formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)} ${cleaned.slice(7)}`;
                } else if (cleaned.length > 4) {
                  formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1,4)}) ${cleaned.slice(4)}`;
                } else if (cleaned.length > 1) {
                  formatted = `${cleaned.slice(0,1)} (${cleaned.slice(1)}`;
                }
                setTelefon(formatted);
              }}
              keyboardType="phone-pad"
              maxLength={17}
              placeholder="0 (5XX) XXX XX XX"
            />
          </View>

          <View style={[styles.inputGroup, { alignItems: 'center' }]}>
            <Text style={styles.label}>İHTAR NEDENLERİ :</Text>
            <TextInput 
              style={[styles.inputUnderline, styles.multilineInput]} 
              value={ihtarNedenleri} 
              onChangeText={setIhtarNedenleri}
              multiline
              numberOfLines={4}
              placeholder="Size verilen süre içerisinde mülkünüzün karşısında bulunan..."
            />
            <TouchableOpacity style={{ margin: 5, backgroundColor: '#103d7d', padding: 8, borderRadius: 5, flexDirection: 'row', alignItems: 'center' }} onPress={pickMedia}>
              <MaterialCommunityIcons name="camera-plus" size={16} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 10, marginLeft: 4 }}>Medya</Text>
            </TouchableOpacity>
          </View>
          
          {medyalar.length > 0 && (
            <View style={[{ flexDirection: 'row', marginBottom: 12 }, { padding: 5, backgroundColor: '#f9f9f9' }]}>
              <Text style={{ fontSize: 10, fontWeight: 'bold', marginRight: 10, marginTop: 10 }}>Seçilen Medyalar:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {medyalar.map((uri, index) => (
                  <View key={index} style={{ marginRight: 10, position: 'relative', marginTop: 5 }}>
                    <Image source={{ uri }} style={{ width: 40, height: 40, borderRadius: 4 }} />
                    <TouchableOpacity 
                      style={{ position: 'absolute', top: -5, right: -5, backgroundColor: 'red', borderRadius: 10, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}
                      onPress={() => setMedyalar(prev => prev.filter((_, i) => i !== index))}
                    >
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>X</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* BİLGİLENDİRME VE GÜN SÜRESİ PARAGRAFI */}
          <View style={styles.infoParagraphBox}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
              <Text style={styles.infoText}>
                Yukarıda maddeler halinde belirtilen ve tarafımızdan tespit edilen husus / hususların 
              </Text>
              <TextInput 
                style={styles.inlineInput} 
                value={sureGun} 
                onChangeText={setSureGun}
                keyboardType="numeric"
              />
              <Text style={styles.infoText}>
                gün içerisinde giderilmesi, aksi halde ikinci bir ihtara gerek duyulmadan hakkınızda cezai işlemlerin tatbik edileceği tarafınıza ihbar / tebliğ olunur.
              </Text>
            </View>
          </View>

          {/* İMZA ALANLARI (ÜÇ SÜTUNLU ALT BÖLÜM) */}
          <View style={styles.signatureSection}>
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>Tebellüğ Eden</Text>
              <TextInput style={styles.inputUnderlineCenter} value={tebellugEden} onChangeText={setTebellugEden} placeholder="Adı Soyadı" />
              <TextInput style={styles.inputUnderlineCenter} value={tebellugEdenUnvan} onChangeText={setTebellugEdenUnvan} placeholder="Unvanı" />
              <TextInput style={styles.inputUnderlineCenter} value={tebellugEdenTc} onChangeText={(val) => setTebellugEdenTc(val.replace(/[^0-9]/g, ''))} placeholder="T.C. Kimlik No" keyboardType="numeric" maxLength={11} />
            </View>
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>TEBLİĞ EDEN (Siz)</Text>
              <View style={styles.readOnlySigBox}>
                <Text style={styles.readOnlySigText}>{tebligEden1}</Text>
                <Text style={styles.readOnlySigText}>{rutbe1}</Text>
                <Text style={styles.readOnlySigText}>{sicilNo1}</Text>
              </View>
            </View>
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>TEBLİĞ EDEN (Seçiniz)</Text>
              <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5, justifyContent: 'center', height: 40}}>
                {kullanicilar.length > 0 ? (
                  <ChoiceDropdown
                    value={tebligEden2}
                    placeholder="Memur Seçin..."
                    options={kullanicilar.map(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim())}
                    onChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim() === itemValue);
                        if (secilen) {
                          setTebligEden2(itemValue);
                          setSicilNo2(secilen.sicil || '');
                          setRutbe2(secilen.rank || '');
                        }
                      } else { setTebligEden2(''); setSicilNo2(''); setRutbe2(''); }
                    }}
                  />
                ) : (
                  <Text style={{color: '#103d7d', fontSize: 12, paddingVertical: 6}}>Yükleniyor...</Text>
                )}
              </View>
              <TextInput style={styles.inputUnderlineCenter} value={rutbe2} onChangeText={setRutbe2} placeholder="Unvanı" editable={false} />
              <TextInput style={styles.inputUnderlineCenter} value={sicilNo2} onChangeText={setSicilNo2} placeholder="Sicil No" editable={false} />
            </View>
          </View>

        </View>

        {/* KAYDETME BUTONU */}
        <TouchableOpacity style={[styles.saveButton, yukleniyor && {opacity: 0.7}]} onPress={handleKaydet} disabled={yukleniyor}>
          {yukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>KAYDET VE YAZDIR</Text>}
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  contentContainer: {
    padding: 15,
  },
  formCard: {
    backgroundColor: '#EBF4F9',
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#103d7d',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  centerTitleCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#103d7d',
    textAlign: 'center',
  },
  subTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#103d7d',
    textAlign: 'center',
    marginTop: 4,
    width: '100%',
  },
  rightInfoCol: {
    width: 110,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  labelFixed: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#103d7d',
  },
  textRight: {
    textAlign: 'right',
  },
  flex1: {
    flex: 1,
  },
  divider: {
    height: 2,
    backgroundColor: '#103d7d',
    marginVertical: 15,
  },
  formBody: {
    flex: 1,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    width: 140,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#103d7d',
    marginTop: 5,
  },
  inputUnderline: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#103d7d',
    fontSize: 14,
    color: '#103d7d',
    paddingBottom: 2,
    paddingTop: 4,
  },
  inputUnderlineCenter: {
    borderBottomWidth: 1,
    borderBottomColor: '#103d7d',
    fontSize: 13,
    color: '#103d7d',
    textAlign: 'center',
    width: '100%',
    paddingBottom: 2,
  },
  multilineInput: {
    textAlignVertical: 'top',
    minHeight: 60,
  },
  boldText: {
    fontWeight: 'bold',
  },
  infoParagraphBox: {
    marginTop: 20,
    paddingHorizontal: 10,
  },
  infoText: {
    fontSize: 13,
    color: '#103d7d',
    lineHeight: 22,
    textAlign: 'justify',
  },
  inlineInput: {
    borderBottomWidth: 1,
    borderBottomColor: '#103d7d',
    minWidth: 40,
    textAlign: 'center',
    color: '#103d7d',
    fontWeight: 'bold',
    marginHorizontal: 5,
  },
  signatureSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 40,
  },
  signatureCol: {
    width: '30%',
    alignItems: 'center',
  },
  sigTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#103d7d',
    marginBottom: 20,
    textAlign: 'center',
  },
  sigSubLabel: {
    fontSize: 10,
    color: '#103d7d',
    marginTop: 8,
  },
  sicilRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
  },
  fixedLabelMini: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#103d7d',
    marginRight: 4,
  },
  saveButton: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    padding: 15,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  readOnlySigBox: {
    width: '100%',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#103d7d',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  readOnlySigText: {
    fontSize: 13,
    color: '#103d7d',
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
});
