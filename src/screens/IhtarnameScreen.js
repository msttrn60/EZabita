import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  Image
} from 'react-native';

export default function IhtarnameEkleScreen() {
  // Sabit metinler dışındaki tüm kalemle yazılan dinamik veri giriş alanları
  const [tarih, setTarih] = useState('12/06/2026');
  const [cilt, setCilt] = useState('A');
  const [siraNo, setSiraNo] = useState('007748');
  
  const [adiSoyadi, setAdiSoyadi] = useState('');
  const [tcKimlik, setTcKimlik] = useState('');
  const [babaAdi, setBabaAdi] = useState('');
  const [isAdresi, setIsAdresi] = useState('');
  const [evAdresi, setEvAdresi] = useState('');
  const [telefon, setTelefon] = useState('');
  const [ihtarNedenleri, setIhtarNedenleri] = useState('');
  const [sureGun, setSureGun] = useState('3');
  
  const [tebellugEden, setTebellugEden] = useState('');
  const [tebligEden1, setTebligEden1] = useState('');
  const [sicilNo1, setSicilNo1] = useState('');
  const [tebligEden2, setTebligEden2] = useState('');
  const [sicilNo2, setSicilNo2] = useState('');

  const handleKaydet = () => {
    if (!adiSoyadi || !ihtarNedenleri) {
      Alert.alert("Hata", "Lütfen Adı Soyadı ve İhtar Nedenleri alanlarını doldurun.");
      return;
    }
    // Burada Supabase veya yerel kaydetme fonksiyonunuzu tetikleyebilirsiniz.
    Alert.alert("Başarılı", "İhtarname kaydı başarıyla oluşturuldu.");
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.formCard}>
        
        {/* ÜST BAŞLIK VE LOGO ALANI */}
        <View style={styles.headerRow}>
          <View style={styles.logoPlaceholder}>
            {/* Logo entegre edildiğinde Image bileşeni aktif edilebilir */}
            <Text style={styles.logoText}>MUDANYA{'\n'}BELEDİYESİ</Text>
          </View>
          
          <View style={styles.centerTitleCol}>
            <Text style={styles.mainTitle}>ZABITA MÜDÜRLÜĞÜ</Text>
            <Text style={styles.subTitle}>İHTARNAME</Text>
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
              onChangeText={setTcKimlik}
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
              onChangeText={setTelefon}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>İHTAR NEDENLERİ :</Text>
            <TextInput 
              style={[styles.inputUnderline, styles.multilineInput]} 
              value={ihtarNedenleri} 
              onChangeText={setIhtarNedenleri}
              multiline
              numberOfLines={4}
              placeholder="Size verilen süre içerisinde mülkünüzün karşısında bulunan..."
            />
          </View>

          {/* BİLGİLENDİRME VE GÜN SÜRESİ PARAGRAFI */}
          <View style={styles.infoParagraphBox}>
            <Text style={styles.infoText}>
              Yukarıda maddeler halinde belirtilen ve tarafımızdan tespit edilen husus / hususların 
              <TextInput 
                style={styles.inlineInput} 
                value={sureGun} 
                onChangeText={setSureGun}
                keyboardType="numeric"
              />
               gün içerisinde giderilmesi, aksi halde ikinci bir ihtara gerek duyulmadan hakkınızda cezai işlemlerin tatbik edileceği tarafınıza ihbar / tebliğ olunur.
            </Text>
          </View>

          {/* İMZA ALANLARI (ÜÇ SÜTUNLU ALT BÖLÜM) */}
          <View style={styles.signatureSection}>
            
            {/* TEBELLÜĞ EDEN */}
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>Tebellüğ Eden</Text>
              <TextInput 
                style={styles.inputUnderlineCenter} 
                value={tebellugEden} 
                onChangeText={setTebellugEden}
                placeholder="Adı Soyadı"
              />
              <Text style={styles.sigSubLabel}>(İmza)</Text>
            </View>

            {/* TEBLİĞ EDEN 1 */}
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>TEBLİĞ EDEN</Text>
              <TextInput 
                style={styles.inputUnderlineCenter} 
                value={tebligEden1} 
                onChangeText={setTbligEden1}
                placeholder="Görevli Memur"
              />
              <View style={styles.sicilRow}>
                <Text style={styles.fixedLabelMini}>Sicil No:</Text>
                <TextInput 
                  style={[styles.inputUnderlineCenter, {flex: 1}]} 
                  value={sicilNo1} 
                  onChangeText={setSicilNo1}
                />
              </View>
            </View>

            {/* TEBLİĞ EDEN 2 */}
            <View style={styles.signatureCol}>
              <Text style={styles.sigTitle}>TEBLİĞ EDEN</Text>
              <TextInput 
                style={styles.inputUnderlineCenter} 
                value={tebligEden2} 
                onChangeText={setTbligEden2}
                placeholder="Görevli Memur"
              />
              <View style={styles.sicilRow}>
                <Text style={styles.fixedLabelMini}>Sicil No:</Text>
                <TextInput 
                  style={[styles.inputUnderlineCenter, {flex: 1}]} 
                  value={sicilNo2} 
                  onChangeText={setSicilNo2}
                />
              </View>
            </View>

          </View>

        </View>

        {/* KAYDETME BUTONU */}
        <TouchableOpacity style={styles.saveButton} onPress={handleKaydet}>
          <Text style={styles.saveButtonText}>İHTARNAME OLUŞTUR VE YAZDIR</Text>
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
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoPlaceholder: {
    width: 90,
    height: 70,
    borderWidth: 1,
    borderColor: '#CCC',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
  },
  logoText: {
    fontSize: 10,
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#333',
  },
  centerTitleCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A365D',
    letterSpacing: 0.5,
  },
  subTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#2D3748',
    marginTop: 4,
    letterSpacing: 2,
  },
  rightInfoCol: {
    width: 130,
    alignItems: 'flex-end',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  labelFixed: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4A5568',
  },
  textRight: {
    textAlign: 'right',
  },
  flex1: {
    flex: 1,
  },
  divider: {
    height: 2,
    backgroundColor: '#3182CE',
    marginVertical: 15,
  },
  formBody: {
    marginTop: 5,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  label: {
    width: 160,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#2D3748',
  },
  inputUnderline: {
    flex: 1,
    borderBottomWidth: 1,
    borderColor: '#A0AEC0',
    paddingVertical: 2,
    paddingHorizontal: 4,
    fontSize: 14,
    color: '#000',
  },
  inputUnderlineCenter: {
    borderBottomWidth: 1,
    borderColor: '#A0AEC0',
    paddingVertical: 2,
    fontSize: 13,
    color: '#000',
    textAlign: 'center',
    width: '100%',
    marginTop: 5,
  },
  multilineInput: {
    textAlignVertical: 'top',
    minHeight: 60,
  },
  boldText: {
    fontWeight: 'bold',
  },
  infoParagraphBox: {
    backgroundColor: '#EDF2F7',
    padding: 12,
    borderRadius: 6,
    marginVertical: 15,
    borderLeftWidth: 4,
    borderColor: '#3182CE',
  },
  infoText: {
    fontSize: 13,
    color: '#4A5568',
    lineHeight: 22,
  },
  inlineInput: {
    borderBottomWidth: 1,
    borderColor: '#3182CE',
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    width: 30,
    fontSize: 14,
    padding: 0,
  },
  signatureSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 10,
  },
  signatureCol: {
    width: '31%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  sigTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4A5568',
    marginBottom: 5,
    textAlign: 'center',
  },
  sigSubLabel: {
    fontSize: 11,
    color: '#718096',
    marginTop: 8,
  },
  sicilRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  fixedLabelMini: {
    fontSize: 11,
    color: '#4A5568',
  },
  saveButton: {
    backgroundColor: '#3182CE',
    paddingVertical: 14,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 25,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});