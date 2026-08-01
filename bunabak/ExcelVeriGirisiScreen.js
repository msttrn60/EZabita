import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, View, ScrollView, Alert, TextInput, TouchableOpacity, ActivityIndicator, Platform, KeyboardAvoidingView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { supabase } from '../config/supabase';
import { uploadFileToSupabase } from '../utils/storageHelper';
import { actions, RichEditor, RichToolbar } from "react-native-pell-rich-editor";
import ChoiceDropdown from '../components/ChoiceDropdown';
import { captureRef } from 'react-native-view-shot';

export default function ExcelVeriGirisiScreen({ route, navigation, user }) {
  const [seriNo, setSeriNo] = useState('');
  const [error, setError] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [kullanicilar, setKullanicilar] = useState([]);
  
  const [tutanakBasligi, setTutanakBasligi] = useState('TUTANAK');
  const [tarih, setTarih] = useState(new Date().toLocaleDateString('tr-TR'));
  const [saat, setSaat] = useState(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
  const [yaziBoyutu, setYaziBoyutu] = useState('14');
  const [tutanakMetni, setTutanakMetni] = useState('');
  
  const [zabita1Ad, setZabita1Ad] = useState(user?.firstName ? `${user.firstName} ${user.lastName}` : user?.username || '');
  const [zabita1Sicil, setZabita1Sicil] = useState(user?.sicil || '');
  const [zabita1Rutbe, setZabita1Rutbe] = useState(user?.rank || 'Zabıta Memuru');
  
  const [zabita2Ad, setZabita2Ad] = useState('');
  const [zabita2Sicil, setZabita2Sicil] = useState('');
  const [zabita2Rutbe, setZabita2Rutbe] = useState('');

  const [muhatapAd, setMuhatapAd] = useState('');
  const [muhatapUnvan, setMuhatapUnvan] = useState('');
  const [muhatapTc, setMuhatapTc] = useState('');

  const richText = useRef();
  const formRef = useRef(null);
  
  const { recordToEdit } = route?.params || {};

  // Fetch Users for Dropdown
  const fetchUsers = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('users').select('*');
      if (data) setKullanicilar(data);
    } catch (err) {
      console.warn("Kullanıcılar yüklenemedi", err);
    }
  }, []);

  const sonSeriNoGetir = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `${currentYear}/`;
      const { data, error } = await supabase
        .from('tutanaklar')
        .select('seri_no')
        .eq('turu', 'Excel Veri Girişi');

      let nextSequence = 1;
      if (data && data.length > 0) {
        const sequences = data
          .map(doc => doc.seri_no)
          .filter(no => typeof no === 'string' && no.startsWith(prefix))
          .map(no => parseInt(no.split('/')[1]) || 0);

        if (sequences.length > 0) {
          nextSequence = Math.max(...sequences) + 1;
        }
      }
      setSeriNo(`${prefix}${nextSequence.toString().padStart(6, '0')}`);
    } catch (error) {
      console.error("Seri no hatası:", error);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (recordToEdit) {
      setSeriNo(recordToEdit.seri_no);
      setTutanakBasligi(recordToEdit.detaylar?.tutanakBasligi || recordToEdit.detaylar?.tutanak_basligi || 'TUTANAK');
      setTarih(recordToEdit.detaylar?.tarih || new Date().toLocaleDateString('tr-TR'));
      setSaat(recordToEdit.detaylar?.saat || '');
      setYaziBoyutu(recordToEdit.detaylar?.yaziBoyutu || '14');
      setTutanakMetni(recordToEdit.detaylar?.tutanakMetni || recordToEdit.detaylar?.tutanak_metni || recordToEdit.detaylar?.aciklama || '');
      
      setZabita1Ad(recordToEdit.detaylar?.zabita1Ad || user?.firstName ? `${user.firstName} ${user.lastName}` : user?.username || '');
      setZabita1Sicil(recordToEdit.detaylar?.zabita1Sicil || user?.sicil || '');
      setZabita1Rutbe(recordToEdit.detaylar?.zabita1Rutbe || user?.rank || 'Zabıta Memuru');
      
      setZabita2Ad(recordToEdit.detaylar?.zabita2Ad || '');
      setZabita2Sicil(recordToEdit.detaylar?.zabita2Sicil || '');
      setZabita2Rutbe(recordToEdit.detaylar?.zabita2Rutbe || '');
      
      setMuhatapAd(recordToEdit.detaylar?.muhatapAd || recordToEdit.detaylar?.personel_adi || '');
      setMuhatapUnvan(recordToEdit.detaylar?.muhatapUnvan || '');
      setMuhatapTc(recordToEdit.detaylar?.muhatapTc || '');
    } else {
      sonSeriNoGetir();
    }
  }, [recordToEdit, user, sonSeriNoGetir]);

  const kaydet = async () => {
    setError(null);
    if (!tutanakMetni || tutanakMetni.trim() === '') {
      Alert.alert('Hata', 'Lütfen tutanak metnini doldurun.');
      return;
    }

    setYukleniyor(true);
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { 
              font-family: 'Times New Roman', serif; 
              margin: 40px; 
              line-height: 1.6;
              font-size: ${yaziBoyutu}px;
              color: #000;
            }
            .header-title {
              text-align: center;
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 30px;
            }
            .content {
              text-align: justify;
              margin-bottom: 40px;
            }
            .content p {
              text-indent: 30px;
            }
            .footer-text {
              margin-bottom: 50px;
              text-indent: 30px;
            }
            .signatures-row {
              display: flex;
              justify-content: space-between;
              margin-top: 50px;
              width: 100%;
            }
            .sig-block {
              text-align: center;
              flex: 1;
            }
            .sig-name {
              font-weight: bold;
              margin-bottom: 2px;
            }
          </style>
        </head>
        <body>
          <div class="header-title">${tutanakBasligi}</div>
          
          <div class="content">
            ${tutanakMetni}
          </div>
          
          <div class="footer-text">
            İş bu tutanak tarafımızca tanzim edilerek müştereken imza altına alınmıştır. ${tarih} ${saat ? `Saat:${saat}` : ''}
          </div>
          
          <div class="signatures-row">
            <div class="sig-block">
              ${muhatapAd ? `
                <div class="sig-name">${muhatapAd}</div>
                <div>${muhatapUnvan || 'İşyeri Sahibi / İlgili'}</div>
                ${muhatapTc ? `<div>TC: ${muhatapTc}</div>` : ''}
              ` : ''}
            </div>
            <div class="sig-block">
              <div class="sig-name">${zabita1Ad}</div>
              <div>${zabita1Rutbe}</div>
              <div>${zabita1Sicil}</div>
            </div>
            ${zabita2Ad ? `
              <div class="sig-block">
                <div class="sig-name">${zabita2Ad}</div>
                <div>${zabita2Rutbe}</div>
                <div>${zabita2Sicil}</div>
              </div>
            ` : ''}
          </div>
        </body>
        </html>
      `;

      let pdfUrl = null;
      let printUri = null;
      let imageLocalUri = null;
      let imageUrl = null;

      if (Platform.OS !== 'web') {
        try {
          imageLocalUri = await captureRef(formRef, { format: "jpg", quality: 0.8 });
        } catch (shotErr) {
          console.warn("Ekran resmi yakalanamadı:", shotErr);
        }
      }

      if (Platform.OS !== 'web') {
        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        printUri = uri;
        const finalSeriNo = seriNo || Date.now().toString();
        pdfUrl = await uploadFileToSupabase('tutanaklar', `ElTutanagi_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.pdf`, uri, 'application/pdf');
        if (imageLocalUri) {
          imageUrl = await uploadFileToSupabase('tutanaklar', `onizleme_${finalSeriNo.replace(/\//g, '_')}_${Date.now()}.jpg`, imageLocalUri, 'image/jpeg');
        }
      }

      const kayitData = {
        seri_no: seriNo,
        turu: 'Excel Veri Girişi',
        adi_soyadi: tutanakBasligi,
        tarih: tarih,
        yazan_kullanici: user?.username,
        pdf_uri: pdfUrl,
        onizleme_resmi: imageUrl,
        detaylar: {
          tutanakBasligi, tarih, saat, tutanakMetni, yaziBoyutu,
          zabita1Ad, zabita1Sicil, zabita1Rutbe,
          zabita2Ad, zabita2Sicil, zabita2Rutbe,
          muhatapAd, muhatapUnvan, muhatapTc
        }
      };

      if (recordToEdit) {
        const { error } = await supabase.from('tutanaklar').update(kayitData).eq('id', recordToEdit.id);
        if (error) throw error;
        Alert.alert('Başarılı', 'Tutanak güncellendi.');
      } else {
        const { error } = await supabase.from('tutanaklar').insert([kayitData]);
        if (error) throw error;
        Alert.alert('Başarılı', 'Tutanak oluşturuldu.');
      }

      navigation.replace('YazilanCezalar');
      
      if (Platform.OS !== 'web' && printUri) {
        await Sharing.shareAsync(printUri);
      }
    } catch (error) {
      setError('Kaydetme sırasında hata oluştu: ' + error.message);
      Alert.alert("Hata", "Kaydetme sırasında hata oluştu: " + error.message);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.headerContainer}>
          <MaterialCommunityIcons name="file-document-edit-outline" size={32} color="#fff" style={styles.headerIcon} />
          <Text style={styles.title}>El Tutanağı Düzenleyici</Text>
          <View style={styles.seriNoBox}>
            <Text style={styles.seriNoLabel}>NO: {seriNo}</Text>
          </View>
        </View>
        
        <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled" ref={formRef} collapsable={false}>
          <View style={styles.formContainer}>
            
            <View style={styles.row}>
              <View style={[styles.inputGroup, {flex: 1.5, marginRight: 10}]}>
                <Text style={styles.label}>Tutanak Başlığı :</Text>
                <TextInput style={styles.inputUnderline} value={tutanakBasligi} onChangeText={setTutanakBasligi} placeholder="TUTANAK, TESPİT TUTANAĞI vb." />
              </View>
              <View style={[styles.inputGroup, {flex: 1, marginRight: 10}]}>
                <Text style={styles.label}>Tarih :</Text>
                <TextInput style={styles.inputUnderline} value={tarih} onChangeText={setTarih} placeholder="GG.AA.YYYY" />
              </View>
              <View style={[styles.inputGroup, {flex: 0.8}]}>
                <Text style={styles.label}>Saat :</Text>
                <TextInput style={styles.inputUnderline} value={saat} onChangeText={setSaat} placeholder="SS:DD" />
              </View>
              <View style={[styles.inputGroup, {flex: 0.7, marginLeft: 10}]}>
                <Text style={styles.label}>Yazı :</Text>
                <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', paddingBottom: 2}}>
                  <ChoiceDropdown
                    value={yaziBoyutu}
                    placeholder="14"
                    options={['12', '13', '14', '15', '16', '18']}
                    onChange={(v) => { if(v) setYaziBoyutu(v) }}
                  />
                </View>
              </View>
            </View>

            <Text style={[styles.label, {marginTop: 15}]}>TUTANAK METNİ :</Text>
            <View style={styles.richTextContainer}>
              <RichToolbar
                editor={richText}
                actions={[ actions.setBold, actions.setItalic, actions.setUnderline, actions.alignLeft, actions.alignCenter, actions.alignRight, actions.alignFull, 'insertTab' ]}
                insertTab={() => { richText.current?.insertHTML('&emsp;&emsp;&emsp;'); }}
                iconMap={{
                  [actions.setBold]: ({tintColor}) => (<Text style={[styles.tib, {color: tintColor}]}>B</Text>),
                  [actions.setItalic]: ({tintColor}) => (<Text style={[styles.tib, {color: tintColor, fontStyle: 'italic'}]}>I</Text>),
                  [actions.setUnderline]: ({tintColor}) => (<Text style={[styles.tib, {color: tintColor, textDecorationLine: 'underline'}]}>U</Text>),
                  [actions.alignLeft]: ({tintColor}) => (<MaterialCommunityIcons name="format-align-left" size={20} color={tintColor} />),
                  [actions.alignCenter]: ({tintColor}) => (<MaterialCommunityIcons name="format-align-center" size={20} color={tintColor} />),
                  [actions.alignRight]: ({tintColor}) => (<MaterialCommunityIcons name="format-align-right" size={20} color={tintColor} />),
                  [actions.alignFull]: ({tintColor}) => (<MaterialCommunityIcons name="format-align-justify" size={20} color={tintColor} />),
                  ['insertTab']: ({tintColor}) => (<MaterialCommunityIcons name="keyboard-tab" size={20} color={tintColor} />),
                }}
                style={styles.richBar}
              />
              <ScrollView style={{height: 250}}>
                <RichEditor
                  ref={richText}
                  initialContentHTML={tutanakMetni}
                  onChange={descriptionText => {
                      setTutanakMetni(descriptionText);
                  }}
                  placeholder="Tutanak metninizi buraya yazınız..."
                  style={styles.richEditor}
                  initialHeight={250}
                />
              </ScrollView>
            </View>

            <Text style={[styles.sectionTitle, {marginTop: 20}]}>İMZA BİLGİLERİ</Text>
            
            <View style={styles.signatureRow}>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>MUHATAP (Varsa)</Text>
                <TextInput style={styles.inputUnderlineCenter} value={muhatapAd} onChangeText={setMuhatapAd} placeholder="Adı Soyadı" />
                <TextInput style={styles.inputUnderlineCenter} value={muhatapUnvan} onChangeText={setMuhatapUnvan} placeholder="Unvanı (İşyeri Sahibi vs.)" />
                <TextInput style={styles.inputUnderlineCenter} value={muhatapTc} onChangeText={setMuhatapTc} placeholder="TC Kimlik No" keyboardType="numeric" maxLength={11} />
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>ZABITA MEMURU (Siz)</Text>
                <View style={styles.readOnlySigBox}>
                  <Text style={styles.readOnlySigText}>{zabita1Ad}</Text>
                  <Text style={styles.readOnlySigText}>{zabita1Rutbe}</Text>
                  <Text style={styles.readOnlySigText}>{zabita1Sicil}</Text>
                </View>
              </View>
              <View style={styles.signatureCol}>
                <Text style={styles.sigTitle}>2. ZABITA (Seçiniz)</Text>
                <View style={{borderBottomWidth: 1, borderBottomColor: '#103d7d', width: '100%', marginBottom: 5, justifyContent: 'center', height: 40}}>
                  <ChoiceDropdown
                    value={zabita2Ad}
                    placeholder="Memur Seçin..."
                    options={kullanicilar.map(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim())}
                    onChange={(itemValue) => {
                      if (itemValue) {
                        const secilen = kullanicilar.find(u => `${u.firstName || u.first_name || ''} ${u.lastName || u.last_name || ''}`.trim() === itemValue);
                        if (secilen) {
                          setZabita2Ad(itemValue);
                          setZabita2Sicil(secilen.sicil || '');
                          setZabita2Rutbe(secilen.rank || '');
                        }
                      } else { setZabita2Ad(''); setZabita2Sicil(''); setZabita2Rutbe(''); }
                    }}
                  />
                </View>
                {zabita2Ad ? (
                  <View style={{alignItems: 'center'}}>
                    <Text style={styles.readOnlySigText}>{zabita2Rutbe}</Text>
                    <Text style={styles.readOnlySigText}>{zabita2Sicil}</Text>
                  </View>
                ) : null}
              </View>
            </View>

          </View>
        </ScrollView>
        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={[styles.saveButton, yukleniyor && { opacity: 0.7 }]} 
            onPress={kaydet}
            disabled={yukleniyor}
          >
            {yukleniyor ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="printer" size={24} color="#fff" />
                <Text style={styles.saveButtonText}>{recordToEdit ? "Güncelle ve Yazdır" : "Kaydet ve Yazdır"}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  headerContainer: { backgroundColor: '#103d7d', padding: 20, paddingTop: Platform.OS === 'ios' ? 50 : 20, paddingBottom: 30, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  headerIcon: { position: 'absolute', left: 20, bottom: 25 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginLeft: 30 },
  seriNoBox: { position: 'absolute', right: 20, bottom: 20, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  seriNoLabel: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  scrollView: { flex: 1, padding: 15 },
  formContainer: { backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 12, fontWeight: '700', color: '#103d7d', marginBottom: 4 },
  inputUnderline: { borderBottomWidth: 1, borderBottomColor: '#103d7d', color: '#103d7d', fontSize: 14, paddingVertical: 4, fontStyle: 'italic' },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#dc2626', marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#dc2626', paddingBottom: 5 },
  richTextContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginTop: 5, overflow: 'hidden' },
  richBar: { height: 40, backgroundColor: '#F5FCFF', borderBottomWidth: 1, borderBottomColor: '#ccc' },
  richEditor: { flex: 1, backgroundColor: '#fff' },
  tib: { textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  signatureRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, flexWrap: 'nowrap' },
  signatureCol: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  sigTitle: { fontSize: 10, fontWeight: 'bold', color: '#103d7d', marginBottom: 10, textAlign: 'center', textDecorationLine: 'underline' },
  inputUnderlineCenter: { borderBottomWidth: 1, borderBottomColor: '#103d7d', color: '#103d7d', fontSize: 10, paddingVertical: 4, textAlign: 'center', width: '100%', marginBottom: 5, fontStyle: 'italic' },
  readOnlySigBox: { alignItems: 'center', justifyContent: 'center', height: 70 },
  readOnlySigText: { fontSize: 10, color: '#103d7d', marginBottom: 4 },
  bottomBar: { backgroundColor: '#fff', padding: 15, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingBottom: Platform.OS === 'ios' ? 35 : 60 },
  saveButton: { backgroundColor: '#dc2626', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: 10, gap: 10 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
