import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View, Pressable, ScrollView, Alert, ActivityIndicator, Modal, TouchableOpacity, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';

export default function GunlukYoklamaScreen({ navigation, route }) {
  const { theme, isDarkMode } = useTheme();
  const styles = getStyles(theme, isDarkMode);
  const currentUser = route.params?.user;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [lastLoadedDate, setLastLoadedDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [bolgeler, setBolgeler] = useState([]);
  const [telsizKodlari, setTelsizKodlari] = useState([]);
  const [myUsers, setMyUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  
  const [komiserler, setKomiserler] = useState([]);
  const [selectedKomiserUsername, setSelectedKomiserUsername] = useState(currentUser?.rank?.includes('Komiser') || currentUser?.rank?.toLowerCase().includes('komiser') ? currentUser?.username : null);
  const [vekilKomiserUsername, setVekilKomiserUsername] = useState(null);
  
  const [planId, setPlanId] = useState(null);
  const [ekipler, setEkipler] = useState([]);
  const [nobetciler, setNobetciler] = useState([]);
  const [digerPersonel, setDigerPersonel] = useState({}); // { username: durum }

  // Modals for selection
  const [ekipModalVisible, setEkipModalVisible] = useState(false);
  const [activeEkipId, setActiveEkipId] = useState(null);
  const [selectionType, setSelectionType] = useState(null); // 'bolge', 'telsiz', 'personel', 'durum', 'nobetci'
  const [activeUsername, setActiveUsername] = useState(null);

  const getFormatDate = (d) => {
    return d.toLocaleDateString('tr-TR');
  };

  useEffect(() => {
    fetchInitialData();
  }, [selectedDate, selectedKomiserUsername]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // 1. Ayarları Çek
      const { data: settingsData } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'SistemAyarlari')
        .eq('seri_no', 'BOLGE_TELSIZ')
        .maybeSingle();

      const loadedBolgeler = settingsData?.detaylar?.bolgeler || [];
      const loadedTelsizler = settingsData?.detaylar?.telsizKodlari || [];
      setBolgeler(loadedBolgeler);
      setTelsizKodlari(loadedTelsizler);

      // 2. Kullanıcıları Çek
      const { data: usersData, error: uError } = await supabase.from('users').select('*');
      if (uError) throw uError;
      
      // Sort users in javascript to avoid Postgres casing issues
      usersData.sort((a, b) => ((a.first_name || a.firstName) || '').localeCompare((b.first_name || b.firstName) || ''));
      
      const activeUsers = usersData.filter(u => u.active !== false && u.is_active !== false);
      setAllUsers(activeUsers);
      const izindekiKullanicilar = activeUsers.filter(u => u.izinde_mi).map(u => u.username);
      let raporlular = [];
      if (izindekiKullanicilar.length > 0) {
        const { data: leavesData } = await supabase.from('personel_izinleri').select('*').in('username', izindekiKullanicilar).eq('status', 'Onaylandı');
        if (leavesData) {
          const today = new Date();
          today.setHours(0,0,0,0);
          leavesData.forEach(l => {
            const donus = l.donus_tarihi ? (l.donus_tarihi.includes('.') ? new Date(l.donus_tarihi.split('.').reverse().join('-')) : new Date(l.donus_tarihi)) : null;
            if (donus && donus > today && l.izin_turu === '[Sağlık Raporu]') {
              raporlular.push(l.username);
            }
          });
        }
      }

      
      const foundKomiserler = activeUsers.filter(u => u.rank && (u.rank.includes('Komiser') || u.rank.toLowerCase().includes('komiser') || u.rank.toLocaleLowerCase('tr-TR').includes('komiser')));
      setKomiserler(foundKomiserler);
      
      // 3. O günün planını çek
      const dateStr = getFormatDate(selectedDate);
      const isDateChanged = lastLoadedDate !== dateStr;
      
      const { data: allPlans } = await supabase
        .from('tutanaklar')
        .select('*')
        .eq('turu', 'GunlukCalisma')
        .eq('tarih', dateStr);

      let komiserToLoad = selectedKomiserUsername;

      if (isDateChanged) {
        if (allPlans && allPlans.length > 0) {
          // Günün planı varsa, o planın komiserini otomatik seç
          komiserToLoad = allPlans[0].detaylar?.komiser || null;
        } else {
          // Plan yoksa komiser seçiniz durumuna dön
          komiserToLoad = null;
        }
        setLastLoadedDate(dateStr);
      }

      if (komiserToLoad !== selectedKomiserUsername) {
        setSelectedKomiserUsername(komiserToLoad);
        return; // selectedKomiserUsername değiştiği için useEffect tekrar tetiklenecek
      }

      if (!komiserToLoad) {
        setPlanId(null);
        setEkipler([]);
        setDigerPersonel({});
        setMyUsers([]);
        setLoading(false);
        return;
      }

      let targetUsers = activeUsers.filter(u => u.bagli_oldugu_kisi === komiserToLoad);
      setMyUsers(targetUsers);

      const planData = allPlans?.find(p => p.detaylar?.komiser === komiserToLoad);

      if (planData && planData.detaylar) {
        setPlanId(planData.id);
        const migratedEkipler = (planData.detaylar.ekipler || []).map(e => ({
          ...e,
          personeller: (e.personeller || []).map(p => {
            if (typeof p === 'string') {
              const u = activeUsers.find(au => au.username === p);
              const isMemur = u && u.rank && u.rank.toLowerCase().includes('memur');
              return { username: p, start: '08:00', end: isMemur ? '17:00' : '20:00' };
            }
            return p;
          })
        }));
        setEkipler(migratedEkipler);
        const migratedNobetciler = (planData.detaylar.nobetciler || []).map(p => typeof p === 'string' ? { username: p, start: '17:00', end: '08:00' } : p);
        setNobetciler(migratedNobetciler);
        setDigerPersonel(planData.detaylar.diger_personel || {});
        setVekilKomiserUsername(planData.detaylar.vekil_komiser || null);
      } else {
        setPlanId(null);
        setEkipler([]);
        setNobetciler([]);
        setVekilKomiserUsername(null);
        
        // Default diger personel durumları
        const defaultDiger = {};
        targetUsers.forEach(u => {
          defaultDiger[u.username] = u.izinde_mi ? (raporlular.includes(u.username) ? 'Raporlu' : 'İzinli') : 'Çalışmıyor';
        });
        
        const komUser = activeUsers.find(u => u.username === komiserToLoad);
        if (komUser && komUser.izinde_mi) {
          defaultDiger[komUser.username] = raporlular.includes(komUser.username) ? 'Raporlu' : 'İzinli';
        }
        setDigerPersonel(defaultDiger);
      }

    } catch (e) {
      Alert.alert('Hata', 'Veriler yüklenirken hata oluştu: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const changeDate = (days) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const createNewEkip = () => {
    const newEkip = {
      id: Date.now().toString(),
      bolge: '',
      telsizKodu: '',
      personeller: []
    };
    setEkipler([...ekipler, newEkip]);
  };

  const removeEkip = (id) => {
    setEkipler(ekipler.filter(e => e.id !== id));
  };
  
  const moveEkip = (index, direction) => {
    if (direction === -1 && index === 0) return;
    if (direction === 1 && index === ekipler.length - 1) return;
    const newEkipler = [...ekipler];
    const temp = newEkipler[index];
    newEkipler[index] = newEkipler[index + direction];
    newEkipler[index + direction] = temp;
    setEkipler(newEkipler);
  };

  const updateEkip = (id, key, value) => {
    setEkipler(ekipler.map(e => e.id === id ? { ...e, [key]: value } : e));
  };

  const togglePersonelInEkip = (ekipId, username) => {
    setEkipler(ekipler.map(e => {
      if (e.id === ekipId) {
        let newPersoneller = [...e.personeller];
        if (newPersoneller.find(p => p.username === username)) {
          newPersoneller = newPersoneller.filter(p => p.username !== username);
        } else {
          const user = allUsers.find(u => u.username === username);
          const isMemur = user && user.rank && user.rank.toLowerCase().includes('memur');
          newPersoneller.push({ username, start: '08:00', end: isMemur ? '17:00' : '20:00' });
        }
        return { ...e, personeller: newPersoneller };
      }
      return e;
    }));
  };
  
  const updatePersonelTime = (ekipId, username, isNobetci, key, val) => {
    if (isNobetci) {
       setNobetciler(nobetciler.map(n => n.username === username ? { ...n, [key]: val } : n));
    } else {
       setEkipler(ekipler.map(e => e.id === ekipId ? {
         ...e, personeller: e.personeller.map(p => p.username === username ? { ...p, [key]: val } : p)
       } : e));
    }
  };

  const toggleNobetci = (username) => {
    if (nobetciler.find(n => n.username === username)) {
       setNobetciler(nobetciler.filter(n => n.username !== username));
    } else {
       setNobetciler([...nobetciler, { username, start: '17:00', end: '08:00' }]);
    }
  };

  const openSelectionModal = (ekipId, type) => {
    setActiveEkipId(ekipId);
    setSelectionType(type);
    setEkipModalVisible(true);
  };

  const openKomiserModal = (type) => {
    setSelectionType(type); // 'komiser' veya 'vekil'
    setEkipModalVisible(true);
  };

  const openDurumModal = (username) => {
    setActiveUsername(username);
    setSelectionType('durum');
    setEkipModalVisible(true);
  };

  const handleSavePlan = async () => {
    // Tarih kontrolü
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selDateCopy = new Date(selectedDate);
    selDateCopy.setHours(0, 0, 0, 0);
    
    if (selDateCopy < today) {
      Alert.alert('Hata', 'Geçmiş günlere çalışma planı kaydedilemez.');
      return;
    }

    // Validasyon
    for (const e of ekipler) {
      if (!e.bolge || !e.telsizKodu) {
        Alert.alert('Eksik Bilgi', 'Tüm ekiplerin bölge ve telsiz kodu seçilmiş olmalıdır.');
        return;
      }
      if (e.personeller.length < 1) {
        Alert.alert('Eksik Bilgi', `"${e.bolge}" bölgesindeki ekipte en az 1 personel olmalıdır.`);
        return;
      }
    }

    setSaving(true);
    try {
      const dateStr = getFormatDate(selectedDate);
      
      // Update digerPersonel based on who is NOT in any ekip
      const assignedUsernames = [...ekipler.flatMap(e => e.personeller.map(p=>p.username)), ...nobetciler.map(n=>n.username)];
      const newDigerPersonel = { ...digerPersonel };
      myUsers.forEach(u => {
        if (assignedUsernames.includes(u.username)) {
          delete newDigerPersonel[u.username]; // Ekiplerde olanların diger durumunu sil
        } else {
          if (!newDigerPersonel[u.username]) {
            newDigerPersonel[u.username] = u.izinde_mi ? 'İzinli' : 'Çalışmıyor';
          }
        }
      });
      
      if (selectedKomiserUsername) {
        const kUser = komiserler.find(k => k.username === selectedKomiserUsername);
        if (kUser) {
          const kDurum = newDigerPersonel[kUser.username] || (kUser.izinde_mi ? 'İzinli' : null);
          if (kDurum === 'İzinli' || kDurum === 'Raporlu') {
            newDigerPersonel[kUser.username] = kDurum;
          } else {
            delete newDigerPersonel[kUser.username];
          }
        }
      }

      const payload = {
        turu: 'GunlukCalisma',
        tarih: dateStr,
        olusturan: currentUser?.username,
        seri_no: `GC-${Date.now()}`,
        detaylar: {
          komiser: selectedKomiserUsername,
          vekil_komiser: vekilKomiserUsername,
          ekipler: ekipler,
          nobetciler: nobetciler,
          diger_personel: newDigerPersonel
        }
      };

      if (planId) {
        const { error } = await supabase.from('tutanaklar').update(payload).eq('id', planId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('tutanaklar').insert([payload]).select();
        if (error) throw error;
        if (data && data.length > 0) setPlanId(data[0].id);
      }

      setDigerPersonel(newDigerPersonel);
      Alert.alert('Başarılı', 'Günlük çalışma planı kaydedildi.');
    } catch (e) {
      Alert.alert('Hata', 'Plan kaydedilemedi: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = async () => {
    if (!selectedKomiserUsername) {
      Alert.alert('Uyarı', 'Lütfen önce komiser seçiniz.');
      return;
    }

    try {
      const komiserUser = komiserler.find(k => k.username === selectedKomiserUsername);
      const vekilUser = vekilKomiserUsername ? (myUsers.find(u => u.username === vekilKomiserUsername) || allUsers.find(u => u.username === vekilKomiserUsername)) : null;
      
      let asilAdi = komiserUser ? `${komiserUser.first_name || komiserUser.firstName || ''} ${komiserUser.last_name || komiserUser.lastName || ''}` : '';
      let ustBaslikAdi = asilAdi;
      let imzaAdi = `<strong>${asilAdi}</strong>`;
      
      if (vekilUser) {
        const vAdi = `${vekilUser.first_name || vekilUser.firstName || ''} ${vekilUser.last_name || vekilUser.lastName || ''}`;
        ustBaslikAdi = `${vAdi} (Vekaleten)`;
        imzaAdi = `<strong>${vAdi}</strong><br/><span style="font-size: 12px; color: #555;">(${asilAdi} Yerine)</span>`;
      }

      let ekiplerHtml = '';
      ekipler.forEach((e, index) => {
        let personellerHtml = '';
        e.personeller.forEach(p => {
          const user = allUsers.find(u => u.username === p.username);
          if (user) {
            personellerHtml += `<li>${user.first_name || user.firstName} ${user.last_name || user.lastName} (${user.rank || 'Personel'}) <span style="float:right; font-weight:bold; color:#1e3a8a; padding-right:10px;">[${p.start} - ${p.end}]</span></li>`;
          }
        });

        ekiplerHtml += `
          <div class="ekip">
            <div class="ekip-header">${index + 1}. Ekip</div>
            <div class="ekip-detay"><strong>Bölge:</strong> ${e.bolge || '-'} | <strong>Telsiz:</strong> ${e.telsizKodu || '-'}</div>
            <ul class="personel-list">
              ${personellerHtml || '<li>Personel atanmamış</li>'}
            </ul>
          </div>
        `;
      });

      const unassignedUsers = getUnassignedUsers();
      let nobetcilerHtml = '';
      if (nobetciler.length > 0) {
         let nList = '';
         nobetciler.forEach(n => {
           const user = allUsers.find(u => u.username === n.username);
           if (user) {
             nList += `<li>${user.first_name || user.firstName} ${user.last_name || user.lastName} (${user.rank || 'Personel'}) <span style="float:right; font-weight:bold; color:#1e3a8a; padding-right:10px;">[${n.start} - ${n.end}]</span></li>`;
           }
         });
         nobetcilerHtml = `
          <div class="ekip">
            <div class="ekip-header" style="background-color: #fef08a; border-bottom: 1px solid #facc15;">Nöbetçi Personeller</div>
            <ul class="personel-list">${nList}</ul>
          </div>
         `;
      }

      let izinliHtml = '';
      unassignedUsers.forEach(u => {
        const durum = digerPersonel[u.username] || 'Çalışmıyor';
        if (durum !== 'Çalışmıyor') {
          izinliHtml += `<li>${u.first_name || u.firstName} ${u.last_name || u.lastName} - <strong>${durum}</strong></li>`;
        }
      });

      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <style>
              @page { size: A4 portrait; margin: 0; }
              html, body { margin: 0; padding: 0; height: 100%; box-sizing: border-box; }
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 10px 15px; color: #333; display: flex; flex-direction: column; height: 297mm; overflow: hidden; font-size: 11.5px; }
              h1 { text-align: center; color: #1e3a8a; border-bottom: 2px solid #1e3a8a; padding-bottom: 4px; margin-bottom: 6px; font-size: 17px; }
              .info-row { margin-bottom: 3px; font-size: 12.5px; }
              .content-area { flex-grow: 1; display: flex; flex-direction: column; }
              .ekip { margin-bottom: 5px; border: 1px solid #ccc; border-radius: 4px; overflow: hidden; page-break-inside: avoid; }
              .ekip-header { background-color: #f1f5f9; padding: 4px 8px; font-weight: bold; font-size: 12.5px; border-bottom: 1px solid #ccc; text-align: center; }
              .ekip-detay { padding: 3px 8px; font-size: 11px; color: #475569; border-bottom: 1px dashed #e2e8f0; }
              .personel-list { margin: 0; padding: 4px 8px 4px 20px; }
              .personel-list li { margin-bottom: 2px; font-size: 12px; }
              .stats { margin-top: auto; padding: 8px; background-color: #f8fafc; border-radius: 4px; font-size: 12px; }
              .izinliler { margin-top: 6px; }
              .izinliler h3 { font-size: 13px; margin-bottom: 4px; border-bottom: 1px solid #ef4444; padding-bottom: 2px; color: #ef4444; }
              .izinliler ul { margin: 0; padding-left: 15px; }
              .izinliler li { font-size: 12px; margin-bottom: 2px; }
            </style>
          </head>
          <body>
            <h1>Günlük Çalışma Programı</h1>
            <div class="info-row"><strong>Tarih:</strong> ${getFormatDate(selectedDate)}</div>
            <div class="info-row"><strong>Sorumlu Komiser:</strong> ${ustBaslikAdi}</div>
            
            <div class="content-area">
              <div style="margin-top: 20px;">
                ${ekiplerHtml || '<p>Bu tarihe ait ekip planlaması bulunmamaktadır.</p>'}
                ${nobetcilerHtml}
              </div>

            ${izinliHtml ? `
              <div class="izinliler">
                <h3>İzinli / Raporlu / Diğer Durumdaki Personeller</h3>
                <ul>${izinliHtml}</ul>
              </div>
            ` : ''}

              <div class="stats">
                <strong>Özet İstatistikler:</strong><br/>
                Çalışan Ekip Sayısı: ${ekipler.length}<br/>
                Ekipte Görevli Toplam Personel: ${new Set(ekipler.flatMap(e => e.personeller.map(p => p.username))).size}<br/>
                Nöbetçi Personel Sayısı: ${nobetciler.length}<br/>
                İzinli/Raporlu Personel Sayısı: ${Object.values(digerPersonel).filter(s => s === 'İzinli' || s === 'Raporlu').length}<br/>
              </div>
            </div> <!-- end content-area -->
            
            <div style="margin-top: 15px; text-align: right; padding-right: 40px; margin-bottom: 5px;">
              <div style="font-weight: bold;">İmza</div>
              <div style="height: 35px;"></div>
              <div>${imzaAdi}</div>
            </div>
          </body>
        </html>
      `;

      await Print.printAsync({
        html,
      });
    } catch (error) {
      Alert.alert('Hata', 'Yazdırma işlemi sırasında bir hata oluştu.');
    }
  };

  const getUnassignedUsers = () => {
    const assignedUsernames = [...ekipler.flatMap(e => e.personeller.map(p=>p.username)), ...nobetciler.map(n=>n.username)];
    let unassigned = myUsers.filter(u => !assignedUsernames.includes(u.username));
    
    if (selectedKomiserUsername) {
      const kUser = komiserler.find(k => k.username === selectedKomiserUsername);
      if (kUser) {
        const kDurum = digerPersonel[kUser.username] || (kUser.izinde_mi ? 'İzinli' : null);
        if (kDurum === 'İzinli' || kDurum === 'Raporlu') {
          if (!unassigned.find(u => u.username === kUser.username)) {
            unassigned.unshift(kUser);
          }
        }
      }
    }
    
    return unassigned;
  };

  const renderModalContent = () => {
    if (selectionType === 'bolge') {
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>Bölge Seç</Text>
          {bolgeler.length === 0 && <Text style={{color: theme.textSecondary, padding: 16}}>Tanımlı bölge bulunamadı. Müdürünüzden sisteme bölge eklemesini isteyin.</Text>}
          {bolgeler.map(b => (
            <TouchableOpacity key={b} style={styles.modalOption} onPress={() => { updateEkip(activeEkipId, 'bolge', b); setEkipModalVisible(false); }}>
              <Text style={styles.modalOptionText}>{b}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      );
    }
    
    if (selectionType === 'telsiz') {
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>Telsiz Kodu Seç</Text>
          {telsizKodlari.length === 0 && <Text style={{color: theme.textSecondary, padding: 16}}>Tanımlı telsiz kodu bulunamadı.</Text>}
          {telsizKodlari.map(t => (
            <TouchableOpacity key={t} style={styles.modalOption} onPress={() => { updateEkip(activeEkipId, 'telsizKodu', t); setEkipModalVisible(false); }}>
              <Text style={styles.modalOptionText}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      );
    }

    if (selectionType === 'personel' || selectionType === 'nobetci') {
      const isNobetciModal = selectionType === 'nobetci';
      const activeEkip = isNobetciModal ? null : ekipler.find(e => e.id === activeEkipId);
      const assignedOther = isNobetciModal ? [] : ekipler.filter(e => e.id !== activeEkipId).flatMap(e => e.personeller.map(p=>p.username));
      
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>{isNobetciModal ? 'Nöbetçi Personel Seç' : 'Personel Seç (Çoklu Seçim)'}</Text>
          {myUsers.map(u => {
            const isSelected = isNobetciModal ? nobetciler.some(n=>n.username === u.username) : activeEkip?.personeller.some(p=>p.username === u.username);
            const isAssignedOther = isNobetciModal ? false : assignedOther.includes(u.username);
            const isIzinliOrRaporlu = digerPersonel[u.username] === 'İzinli' || digerPersonel[u.username] === 'Raporlu';
            // Disable if izinli unless they are already selected
            const isDisabled = isIzinliOrRaporlu && !isSelected;
            
            return (
              <TouchableOpacity 
                key={u.username} 
                style={[styles.modalOption, isDisabled && { opacity: 0.5 }]} 
                onPress={() => {
                  if (!isDisabled) {
                    if (isNobetciModal) toggleNobetci(u.username);
                    else togglePersonelInEkip(activeEkipId, u.username);
                  }
                }}
                disabled={isDisabled}
              >
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1}}>
                  <View>
                    <Text style={[styles.modalOptionText, isIzinliOrRaporlu && !isSelected && {color: '#ef4444'}]}>
                      {u.first_name || u.firstName} {u.last_name || u.lastName}
                    </Text>
                    <Text style={{fontSize: 12, color: theme.textSecondary}}>
                      {u.rank} 
                      {isAssignedOther ? ' (Başka ekipte)' : ''}
                      {isIzinliOrRaporlu && !isSelected ? ` (${digerPersonel[u.username]})` : ''}
                    </Text>
                  </View>
                  {isSelected && <MaterialCommunityIcons name="check-circle" size={24} color={theme.primary} />}
                  {!isSelected && <MaterialCommunityIcons name="circle-outline" size={24} color={theme.textSecondary} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      );
    }

    if (selectionType === 'durum') {
      const durumlar = ['Çalışmıyor', 'İzinli', 'Raporlu', 'Görevli', 'Eğitimde'];
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>Durum Belirle</Text>
          {durumlar.map(d => (
            <TouchableOpacity key={d} style={styles.modalOption} onPress={() => { 
              setDigerPersonel(prev => ({...prev, [activeUsername]: d})); 
              setEkipModalVisible(false); 
            }}>
              <Text style={styles.modalOptionText}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      );
    }

    if (selectionType === 'komiser') {
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>Asıl Ekip Komiseri Seç</Text>
          {komiserler.length === 0 && <Text style={{color: theme.textSecondary, padding: 16}}>Sistemde komiser bulunamadı.</Text>}
          {komiserler.map(k => (
            <TouchableOpacity key={k.username} style={styles.modalOption} onPress={() => { setSelectedKomiserUsername(k.username); setVekilKomiserUsername(null); setEkipModalVisible(false); }}>
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1}}>
                <Text style={styles.modalOptionText}>{k.first_name || k.firstName} {k.last_name || k.lastName}</Text>
                {selectedKomiserUsername === k.username && <MaterialCommunityIcons name="check-circle" size={24} color={theme.primary} />}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      );
    }

    if (selectionType === 'vekil') {
      return (
        <ScrollView>
          <Text style={styles.modalTitle}>Vekil Personel Seç (Opsiyonel)</Text>
          <TouchableOpacity style={styles.modalOption} onPress={() => { setVekilKomiserUsername(null); setEkipModalVisible(false); }}>
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1}}>
              <Text style={[styles.modalOptionText, {color: theme.textSecondary}]}>-- Vekil Yok (Asıl Komiser Görevde) --</Text>
              {!vekilKomiserUsername && <MaterialCommunityIcons name="check-circle" size={24} color={theme.primary} />}
            </View>
          </TouchableOpacity>
          {myUsers.length === 0 && <Text style={{color: theme.textSecondary, padding: 16}}>Ekipte personel bulunamadı.</Text>}
          {myUsers.map(u => {
            return (
              <TouchableOpacity key={u.username} style={styles.modalOption} onPress={() => { setVekilKomiserUsername(u.username); setEkipModalVisible(false); }}>
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1}}>
                  <View>
                    <Text style={styles.modalOptionText}>{u.first_name || u.firstName} {u.last_name || u.lastName}</Text>
                    <Text style={{fontSize: 12, color: theme.textSecondary}}>{u.rank}</Text>
                  </View>
                  {vekilKomiserUsername === u.username && <MaterialCommunityIcons name="check-circle" size={24} color={theme.primary} />}
                </View>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.headerText} />
        </Pressable>
        <Text style={styles.title}>Günlük Çalışma</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.dateSelector}>
        <Pressable onPress={() => changeDate(-1)} style={styles.dateBtn}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={theme.primary} />
        </Pressable>
        <Text style={styles.dateText}>{getFormatDate(selectedDate)}</Text>
        <Pressable onPress={() => changeDate(1)} style={styles.dateBtn}>
          <MaterialCommunityIcons name="chevron-right" size={28} color={theme.primary} />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
      ) : komiserler.length === 0 ? (
        <View style={{flex:1, alignItems:'center', justifyContent:'center', padding: 20}}>
          <MaterialCommunityIcons name="shield-account-variant-outline" size={64} color={theme.textSecondary} style={{marginBottom: 16}} />
          <Text style={{fontSize: 18, color: theme.text, textAlign: 'center', fontWeight: 'bold'}}>Komiser Bulunamadı</Text>
          <Text style={{fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 8}}>Lütfen önce kullanıcı yönetiminden rütbesi "Komiser" olan personel tanımlayın.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
            <Pressable style={[styles.komiserCard, { flex: 1, marginBottom: 0 }]} onPress={() => openKomiserModal('komiser')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.komiserTitle}>Asıl Ekip Komiseri</Text>
                <Text style={styles.komiserName} numberOfLines={1}>
                  {selectedKomiserUsername 
                    ? `${komiserler.find(k => k.username === selectedKomiserUsername)?.first_name || komiserler.find(k => k.username === selectedKomiserUsername)?.firstName || ''} ${komiserler.find(k => k.username === selectedKomiserUsername)?.last_name || komiserler.find(k => k.username === selectedKomiserUsername)?.lastName || ''}`
                    : 'Seçiniz'}
                </Text>
              </View>
              <MaterialCommunityIcons name="shield-star" size={24} color="#f59e0b" style={{ opacity: 0.5 }} />
            </Pressable>

            {selectedKomiserUsername && (
              <Pressable style={[styles.komiserCard, { flex: 1, marginBottom: 0, backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: theme.border }]} onPress={() => openKomiserModal('vekil')}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.komiserTitle, { color: theme.textSecondary }]}>Vekil (Personel)</Text>
                  <Text style={[styles.komiserName, { color: theme.primary }]} numberOfLines={1}>
                    {vekilKomiserUsername 
                      ? `${myUsers.find(u => u.username === vekilKomiserUsername)?.first_name || allUsers.find(u => u.username === vekilKomiserUsername)?.first_name || ''} ${myUsers.find(u => u.username === vekilKomiserUsername)?.last_name || allUsers.find(u => u.username === vekilKomiserUsername)?.last_name || ''}`
                      : 'Yok (Opsiyonel)'}
                  </Text>
                </View>
                <MaterialCommunityIcons name="account-tie-hat" size={24} color={theme.primary} style={{ opacity: vekilKomiserUsername ? 1 : 0.3 }} />
              </Pressable>
            )}
          </View>

          {!selectedKomiserUsername ? (
            <View style={{padding: 40, alignItems: 'center'}}>
               <MaterialCommunityIcons name="account-search-outline" size={48} color={theme.border} style={{marginBottom: 16}} />
               <Text style={{color: theme.textSecondary, textAlign: 'center'}}>Lütfen işlem yapmak için yukarıdan bir komiser seçiniz.</Text>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Görevli Ekipler</Text>
                <Pressable style={styles.addEkipBtn} onPress={createNewEkip}>
                  <MaterialCommunityIcons name="plus" size={16} color="#fff" />
                  <Text style={styles.addEkipText}>Yeni Ekip Ekle</Text>
                </Pressable>
              </View>

          {ekipler.length === 0 && (
            <Text style={styles.emptyText}>Henüz bu tarih için ekip oluşturulmamış.</Text>
          )}

          {ekipler.map((ekip, index) => (
            <View key={ekip.id} style={styles.ekipCard}>
              <View style={styles.ekipHeader}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Text style={styles.ekipTitle}>{index + 1}. Ekip</Text>
                  <View style={{flexDirection: 'row', marginLeft: 12}}>
                    <Pressable onPress={() => moveEkip(index, -1)} style={{padding: 4}} disabled={index === 0}>
                      <MaterialCommunityIcons name="arrow-up-circle-outline" size={22} color={index === 0 ? theme.border : theme.primary} />
                    </Pressable>
                    <Pressable onPress={() => moveEkip(index, 1)} style={{padding: 4}} disabled={index === ekipler.length - 1}>
                      <MaterialCommunityIcons name="arrow-down-circle-outline" size={22} color={index === ekipler.length - 1 ? theme.border : theme.primary} />
                    </Pressable>
                  </View>
                </View>
                <Pressable onPress={() => removeEkip(ekip.id)}>
                  <MaterialCommunityIcons name="trash-can-outline" size={22} color="#ef4444" />
                </Pressable>
              </View>

              <View style={styles.ekipRow}>
                <Pressable style={styles.ekipPickerBtn} onPress={() => openSelectionModal(ekip.id, 'bolge')}>
                  <MaterialCommunityIcons name="map-marker-radius" size={20} color={theme.textSecondary} />
                  <Text style={[styles.ekipPickerText, !ekip.bolge && {color: theme.textSecondary}]}>
                    {ekip.bolge || 'Bölge Seç'}
                  </Text>
                </Pressable>

                <Pressable style={styles.ekipPickerBtn} onPress={() => openSelectionModal(ekip.id, 'telsiz')}>
                  <MaterialCommunityIcons name="radio-handheld" size={20} color={theme.textSecondary} />
                  <Text style={[styles.ekipPickerText, !ekip.telsizKodu && {color: theme.textSecondary}]}>
                    {ekip.telsizKodu || 'Telsiz Seç'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.personelSelectBox}>
                <Pressable onPress={() => openSelectionModal(ekip.id, 'personel')} style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                  <Text style={styles.personelSelectLabel}>Personeller ({ekip.personeller.length})</Text>
                  <MaterialCommunityIcons name="plus-circle" size={20} color={theme.primary} />
                </Pressable>
                <View style={{marginTop: 8, gap: 8}}>
                  {ekip.personeller.length === 0 && <Text style={{color: '#ef4444', fontSize: 12}}>* Personel seçmek için tıklayın</Text>}
                  {ekip.personeller.map(pObj => {
                    const usr = myUsers.find(u => u.username === pObj.username) || allUsers.find(u => u.username === pObj.username);
                    return (
                      <View key={pObj.username} style={styles.personelRow}>
                        <Text style={styles.personelRowText} numberOfLines={1}>{usr ? `${usr.first_name || usr.firstName} ${usr.last_name || usr.lastName}` : pObj.username}</Text>
                        <View style={styles.timeInputsRow}>
                          <TextInput style={styles.timeInput} value={pObj.start} onChangeText={(t) => updatePersonelTime(ekip.id, pObj.username, false, 'start', t)} placeholder="08:00" maxLength={5} keyboardType="default" />
                          <Text style={{color: theme.textSecondary}}>-</Text>
                          <TextInput style={styles.timeInput} value={pObj.end} onChangeText={(t) => updatePersonelTime(ekip.id, pObj.username, false, 'end', t)} placeholder="17:00" maxLength={5} keyboardType="default" />
                        </View>
                      </View>
                    )
                  })}
                </View>
              </View>
            </View>
          ))}
          
          <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
            <Text style={styles.sectionTitle}>Nöbetçi Personeller</Text>
            <Pressable style={[styles.addEkipBtn, { backgroundColor: '#eab308' }]} onPress={() => { setSelectionType('nobetci'); setEkipModalVisible(true); }}>
              <MaterialCommunityIcons name="account-clock" size={16} color="#fff" />
              <Text style={styles.addEkipText}>Nöbetçi Seç</Text>
            </Pressable>
          </View>
          
          {nobetciler.length > 0 ? (
             <View style={[styles.personelSelectBox, { marginBottom: 16 }]}>
               <View style={{gap: 8}}>
                 {nobetciler.map(nObj => {
                    const usr = myUsers.find(u => u.username === nObj.username) || allUsers.find(u => u.username === nObj.username);
                    return (
                      <View key={nObj.username} style={styles.personelRow}>
                        <Text style={styles.personelRowText} numberOfLines={1}>{usr ? `${usr.first_name || usr.firstName} ${usr.last_name || usr.lastName}` : nObj.username}</Text>
                        <View style={styles.timeInputsRow}>
                          <TextInput style={styles.timeInput} value={nObj.start} onChangeText={(t) => updatePersonelTime(null, nObj.username, true, 'start', t)} placeholder="17:00" maxLength={5} keyboardType="default" />
                          <Text style={{color: theme.textSecondary}}>-</Text>
                          <TextInput style={styles.timeInput} value={nObj.end} onChangeText={(t) => updatePersonelTime(null, nObj.username, true, 'end', t)} placeholder="08:00" maxLength={5} keyboardType="default" />
                        </View>
                      </View>
                    )
                 })}
               </View>
             </View>
          ) : (
             <Text style={[styles.emptyText, { marginBottom: 16 }]}>Nöbetçi atanmamış.</Text>
          )}

          <View style={[styles.sectionHeaderRow, { marginTop: 24 }]}>
            <Text style={styles.sectionTitle}>Ekiplere Atanmayanlar / İzinliler</Text>
          </View>

          <View style={styles.unassignedList}>
            {getUnassignedUsers().length === 0 ? (
              <Text style={styles.emptyText}>Tüm personel ekiplere atanmış.</Text>
            ) : (
              getUnassignedUsers().map(u => {
                const isIzinli = digerPersonel[u.username] === 'İzinli' || digerPersonel[u.username] === 'Raporlu';
                return (
                  <View key={u.username} style={styles.unassignedRow}>
                    <View>
                      <Text style={[styles.uName, isIzinli && { color: '#ef4444' }]}>{u.first_name || u.firstName} {u.last_name || u.lastName}</Text>
                      <Text style={styles.uRank}>{u.rank}</Text>
                    </View>
                    <Pressable style={styles.durumBtn} onPress={() => openDurumModal(u.username)}>
                      <Text style={[styles.durumText, isIzinli && { color: '#ef4444', fontWeight: 'bold' }]}>
                        {digerPersonel[u.username] || 'Çalışmıyor'}
                      </Text>
                      <MaterialCommunityIcons name="chevron-down" size={16} color={isIzinli ? '#ef4444' : theme.textSecondary} />
                    </Pressable>
                  </View>
                );
              })
            )}
              <View style={[styles.statsContainer, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', marginTop: 24, padding: 16, borderRadius: 12 }]}>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: theme.text, marginBottom: 12 }}>Günlük İstatistikler</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: theme.textSecondary }}>Çalışan Ekip Sayısı:</Text>
                  <Text style={{ fontWeight: 'bold', color: theme.text }}>{ekipler.length}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: theme.textSecondary }}>Ekipte Görevli Personel:</Text>
                  <Text style={{ fontWeight: 'bold', color: theme.text }}>{new Set(ekipler.flatMap(e => e.personeller.map(p => p.username))).size}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: theme.textSecondary }}>İzinli/Raporlu Personel:</Text>
                  <Text style={{ fontWeight: 'bold', color: '#ef4444' }}>{Object.values(digerPersonel).filter(s => s === 'İzinli' || s === 'Raporlu').length}</Text>
                </View>
              </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <Pressable style={[styles.saveBtn, saving && {opacity: 0.7}, { flex: 1 }]} onPress={handleSavePlan} disabled={saving}>
              <MaterialCommunityIcons name="content-save" size={24} color="#fff" />
              <Text style={styles.saveBtnText}>{saving ? 'Kaydediliyor...' : 'Planı Kaydet'}</Text>
            </Pressable>
            
            <Pressable style={[styles.saveBtn, { flex: 1, backgroundColor: '#3b82f6' }]} onPress={handlePrint} disabled={saving}>
              <MaterialCommunityIcons name="printer" size={24} color="#fff" />
              <Text style={styles.saveBtnText}>Yazdır</Text>
            </Pressable>
          </View>

          <View style={{height: 100}} />
          </>
          )}

        </ScrollView>
      )}

      {/* Modal for all selections */}
      <Modal visible={ekipModalVisible} animationType="slide" transparent={true} onRequestClose={() => setEkipModalVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setEkipModalVisible(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: theme.surface }]} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={{width: 24}}/>
              <Pressable onPress={() => setEkipModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>
            {renderModalContent()}
          </Pressable>
        </Pressable>
      </Modal>

    </SafeAreaView>
  );
}

const getStyles = (theme, isDarkMode) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.headerBackground, paddingVertical: 16, paddingHorizontal: 20, paddingTop: 40, elevation: 4 },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: theme.headerText },
  
  dateSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: theme.surface, borderBottomWidth: 1, borderColor: theme.border },
  dateBtn: { padding: 8 },
  dateText: { fontSize: 18, fontWeight: 'bold', color: theme.text },
  
  content: { padding: 16, paddingBottom: 60 },
  
  komiserCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDarkMode ? '#332e20' : '#fef3c7', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#fcd34d', marginBottom: 20 },
  komiserTitle: { fontSize: 12, color: '#b45309', fontWeight: 'bold', textTransform: 'uppercase' },
  komiserName: { fontSize: 18, fontWeight: 'bold', color: '#92400e', marginTop: 2 },
  
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text },
  addEkipBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addEkipText: { color: '#fff', fontWeight: 'bold', marginLeft: 4, fontSize: 13 },
  
  ekipCard: { backgroundColor: theme.surface, borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: theme.border, elevation: 2 },
  ekipHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: theme.border, paddingBottom: 12, marginBottom: 12 },
  ekipTitle: { fontSize: 16, fontWeight: 'bold', color: theme.primary },
  
  ekipRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  ekipPickerBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, padding: 12, borderRadius: 8 },
  ekipPickerText: { marginLeft: 8, color: theme.text, fontSize: 14, flex: 1 },
  
  personelSelectBox: { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 12 },
  personelSelectLabel: { fontSize: 14, fontWeight: 'bold', color: theme.text },
  personelChip: { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  personelChipText: { fontSize: 13, color: theme.text },
  personelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', padding: 8, borderRadius: 8 },
  personelRowText: { fontSize: 14, color: theme.text, flex: 1 },
  timeInputsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeInput: { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, width: 50, textAlign: 'center', color: theme.text, fontSize: 12 },
  
  emptyText: { color: theme.textSecondary, fontStyle: 'italic', textAlign: 'center', padding: 20 },
  
  unassignedList: { backgroundColor: theme.surface, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', marginBottom: 24 },
  unassignedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderColor: theme.border },
  uName: { fontSize: 15, fontWeight: '600', color: theme.text },
  uRank: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  durumBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.background, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: theme.border },
  durumText: { fontSize: 13, color: theme.text, marginRight: 4 },
  
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#10b981', padding: 16, borderRadius: 12, marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: theme.text, marginBottom: 16 },
  modalOption: { paddingVertical: 16, borderBottomWidth: 1, borderColor: theme.border },
  modalOptionText: { fontSize: 16, color: theme.text }
});
