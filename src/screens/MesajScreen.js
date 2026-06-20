import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  SafeAreaView, StyleSheet, Text, View, FlatList, 
  TextInput, TouchableOpacity, KeyboardAvoidingView, 
  Platform, Image, Alert, Modal, Pressable
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  SafeAreaView, StyleSheet, Text, View, FlatList, 
  TextInput, TouchableOpacity, KeyboardAvoidingView, 
  Platform, Image, Alert, Modal, Pressable
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Supabase
import { supabase } from '../config/supabase';

import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { getFontSize } from '../utils/responsive';
import { uploadFileToSupabase } from '../utils/storageHelper';

const MESSAGES_KEY = '@ezabita_messages';
const REACTION_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

export default function MesajScreen({ user, users, navigation }) {

  console.log("MesajScreen user prop:", JSON.stringify(user));
  console.log("canSendMessage check:", user?.canSendMessage, "can_send_message:", user?.can_send_message);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editMessageId, setEditMessageId] = useState(null);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [firstUnreadId, setFirstUnreadId] = useState(null);
  const [showUnreadBanner, setShowUnreadBanner] = useState(false); // Yeni state
  const flatListRef = useRef(null);
  const hasInitialScroll = useRef(false);
  const prevMsgCount = useRef(0);

  // Okundu bilgisini güncelle
  const markAsRead = useCallback(async (currentMessages) => {
    if (!user?.username || !currentMessages.length) return;

    const unreadMessagesForMe = currentMessages.filter(m => 
      m.sender?.username !== user.username && 
      (!m.read_by || !m.read_by.includes(user.username))
    );

    if (unreadMessagesForMe.length === 0) return;

    // Supabase istemcisi array_append fonksiyonunu update içinde doğrudan desteklemediği için
    // her bir mesajı güncel okuma listesiyle birlikte paralel olarak güncelliyoruz.
    try {
      const updates = unreadMessagesForMe.map(m => 
        supabase
          .from('messages')
          .update({ read_by: [...(m.read_by || []), user.username] })
          .eq('id', m.id)
      );
      await Promise.all(updates);
    } catch (error) {
      console.error("Mesajları okundu olarak işaretlerken hata:", error);
    }
  }, [user]); // user bağımlılık olarak eklendi

  // Supabase'den mesajları getir ve anlık dinle
  useEffect(() => {
    if (!user) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error("Mesaj yükleme hatası:", error);
        return;
      }

      // Kendisinden silen kullanıcıları filtrele
      const msgs = (data || []).filter(m => !m.deleted_for || !m.deleted_for.includes(user.username));
      
      setMessages(msgs);
      
      // İlk okunmamış mesajı bul
      const firstUnread = msgs.find(m => 
        m.sender?.username !== user.username && 
        (!m.read_by || !m.read_by.includes(user.username))
      );
      setFirstUnreadId(firstUnread ? firstUnread.id : null);
      setShowUnreadBanner(!!firstUnread); // Okunmamış mesaj varsa banner'ı göster

      // İlk açılışta konumlandırma mantığı
      if (!hasInitialScroll.current && msgs.length > 0) {
        const firstUnreadIndex = firstUnread ? msgs.indexOf(firstUnread) : -1;

        setTimeout(() => {
          if (firstUnreadIndex !== -1) {
            // Okunmamış mesaj varsa ona odaklan (en üstte görünecek şekilde)
            flatListRef.current?.scrollToIndex({
              index: firstUnreadIndex,
              animated: false,
              viewPosition: 0
            });
            // Banner'ı göster
            setShowUnreadBanner(true);
          } else {
            // Hepsi okunmuşsa en sona git
            flatListRef.current?.scrollToEnd({ animated: false });
            setShowUnreadBanner(false);
          }
        }, 500);
        hasInitialScroll.current = true;
      } 
      // Sayfa açıkken yeni mesaj gelirse en alta kaydır
      else if (hasInitialScroll.current && msgs.length > prevMsgCount.current) {
        flatListRef.current?.scrollToEnd({ animated: true });
      }

            prevMsgCount.current = msgs.length; // Bu satırın yeri değişti
      markAsRead(msgs); // Yeni mesajlar geldiğinde okunmamış olanları işaretle
    };

    fetchMessages();

    // Realtime Kanalı Oluşturma
    const channel = supabase
      .channel(`public:messages:mesajscreen_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        console.log('Değişiklik algılandı:', payload);
        fetchMessages();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, markAsRead]); // markAsRead bağımlılık olarak eklendi

  const handleCopyMessage = async (content) => {
    if (!content) return;
    await Clipboard.setStringAsync(content);
    setShowActionMenu(false);
  };

  const confirmDelete = (message) => {
    if (!message) return;
    const isMe = message.sender?.username === user.username;
    
    Alert.alert(
      'Mesajı Sil',
      'Bu mesajı nasıl silmek istersiniz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { 
          text: 'Sadece Benden Sil', 
          onPress: () => handleDeleteMessage(message.id, 'me') 
        },
        ...(isMe ? [{ 
          text: 'Herkesten Sil', 
          style: 'destructive', 
          onPress: () => handleDeleteMessage(message.id, 'everyone') 
        }] : []),
      ]
    );
  };

  const handleDeleteMessage = async (id, mode) => {
    try {
      if (mode === 'everyone') {
        const { error } = await supabase.from('messages').delete().eq('id', id);
        if (error) throw error;
      } else {
        // Sadece benden sil (Veritabanındaki deleted_for dizisine ekle)
        const msg = messages.find(m => m.id === id);
        const newDeletedFor = [...(msg?.deleted_for || []), user.username];
        const { error } = await supabase
          .from('messages')
          .update({ deleted_for: newDeletedFor })
          .eq('id', id);
        if (error) throw error;
      }
      setShowActionMenu(false);
    } catch (e) {
      console.error("Mesaj silinemedi:", e);
      Alert.alert("Hata", "Mesaj silinemedi.");
    }
  };

  const handleStartEdit = (message) => {
    if (!message.content) return;
    setInputText(message.content);
    setIsEditing(true);
    setEditMessageId(message.id);
    setShowActionMenu(false);
  };

  const handleSend = async (text, attachment = null) => {
    if (!text.trim() && !attachment) return;

    if (isEditing && editMessageId) {
      try {
        const { error } = await supabase
          .from('messages')
          .update({ content: text.trim() })
          .eq('id', editMessageId);
        if (error) throw error;
        setIsEditing(false);
        setEditMessageId(null);
        setInputText('');
      } catch (e) {
        console.error("Mesaj güncellenemedi:", e);
        Alert.alert("Hata", "Mesaj güncellenemedi.");
      }
      return;
    }

    const newMessage = {
      content: text.trim(),
      sender: {
        username: user.username,
        fullName: `${user.firstName} ${user.lastName}`,
      },
      attachment: attachment,
      read_by: [user.username],
    };
    
    try {
      const { error } = await supabase.from('messages').insert([newMessage]);
      if (error) throw error;
      setInputText(''); // Sadece başarı durumunda temizle
    } catch (e) {
      console.error("Mesaj gönderilemedi:", e);
      Alert.alert("Hata", "Mesaj gönderilemedi.");
    }
  };

  // Mesaj Tepki Fonksiyonu
  const handleReaction = async (messageId, emoji) => {
    if (!user?.username) return;
    const msg = messages.find(m => m.id === messageId);
    if (!msg) return;

    const reactions = msg.reactions || [];
    const existingIdx = reactions.findIndex(r => r.username === user.username && r.emoji === emoji);
    
    let newReactions;
    if (existingIdx > -1) {
      // Eğer zaten bu tepkiyi verdiyse kaldır (toggle)
      newReactions = reactions.filter((_, i) => i !== existingIdx);
    } else {
      // Yeni tepki ekle (timestamp ile)
      newReactions = [...reactions, { emoji, username: user.username, timestamp: new Date().toISOString() }];
    }

    try {
      const { error } = await supabase.from('messages').update({ reactions: newReactions }).eq('id', messageId);
      if (error) throw error;
      setShowActionMenu(false);
    } catch (e) {
      console.error("Tepki kaydedilemedi:", e);
      Alert.alert("Hata", "Tepki gönderilemedi.");
    }
  };

  const showMessageInfo = (item) => {
    if (!item) return;
    if (!user?.username) return;
    setShowActionMenu(false);
    // Sadece kendi gönderdiğimiz mesajların okundu bilgisini gösterelim
    const readers = item.read_by && item.sender?.username === user.username ? item.read_by.filter(u => u !== item?.sender?.username).join(', ') : '';
    Alert.alert('Mesaj Bilgisi', readers ? `Okuyanlar: ${readers}` : 'Henüz kimse okumadı.');
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const fileName = `${Date.now()}_${asset.name || 'file'}`;

        // Supabase Storage'a Yükle
        const downloadURL = await uploadFileToSupabase(
          'mesaj_ekleri',
          fileName,
          asset.uri,
          asset.mimeType || 'application/octet-stream'
        );

        const type = asset.mimeType?.startsWith('image/') ? 'image' : 'pdf';
        
        handleSend('', {
          uri: downloadURL, // Artık yerel yol yerine bulut URL'si gönderiyoruz
          name: asset.name,
          type: type,
        });
      }
    } catch (err) {
      Alert.alert('Hata', 'Dosya yüklenirken bir hata oluştu: ' + err.message);
    }
  };

      const renderMessage = ({ item, index }) => {
    const isMe = item.sender?.username === user.username;
    const isReadByOthers = item.read_by && item.read_by.length > 1;
    const isFirstUnread = item.id === firstUnreadId;

    let isFirstFromSender = true;
    if (index > 0 && messages && messages[index - 1]) {
      const prevMessage = messages[index - 1];
      if (prevMessage.sender?.username === item.sender?.username) {
        isFirstFromSender = false;
      }
    }

    const getProfilePic = (username) => {
      if (!users) return null;
      const foundUser = users.find(u => u.username === username);
      return foundUser?.profile_picture || null;
    };
    
    const profilePic = getProfilePic(item.sender?.username);

    // Tepkileri grupla
    const reactionCounts = (item.reactions || []).reduce((acc, curr) => {
      acc[curr.emoji] = (acc[curr.emoji] || 0) + 1;
      return acc;
    }, {});

    // Zaman damgasını işle
    const getDisplayTime = (ts) => {
      if (!ts) return "--:--";
      const date = new Date(ts);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
      <View>
        {isFirstUnread && (
          <View style={styles.unreadDivider} key={`divider-${item.id}`}>
            <Text style={styles.dividerText}>Buradan sonrası yeni mesajlar</Text>
          </View>
        )}
        <View style={[
          styles.messageWrapper, 
          isMe ? [styles.myMessageWrapper, { flexDirection: 'row', alignItems: 'flex-start' }] : [styles.otherMessageWrapper, { flexDirection: 'row', alignItems: 'flex-start' }],
          { marginTop: isFirstFromSender ? 16 : 2 }
        ]}>
          
          {/* Sol Avatar (!isMe) */}
          {!isMe && (
            <View style={{ marginRight: 8, paddingTop: isFirstFromSender ? 2 : 0 }}>
              {isFirstFromSender ? (
                profilePic ? (
                  <Image source={{ uri: profilePic }} style={{ width: 28, height: 28, borderRadius: 14 }} />
                ) : (
                  <MaterialCommunityIcons name="account-circle" size={28} color="#075e54" />
                )
              ) : (
                <View style={{ width: 28 }} />
              )}
            </View>
          )}

          <View style={{ flex: 1, alignItems: isMe ? 'flex-end' : 'flex-start' }}>
            {/* Üstte İsim */}
            {isFirstFromSender && (
              <Text style={[
                styles.senderName, 
                { marginBottom: 4, marginLeft: isMe ? 0 : 4, marginRight: isMe ? 4 : 0, fontSize: 12, color: isMe ? '#475569' : '#075e54', fontWeight: 'bold' }
              ]}>
                {item.sender?.fullName || 'Sen'}
              </Text>
            )}

            {/* Bubble Container */}
            <View style={styles.bubbleContainer}>
              <TouchableOpacity 
                activeOpacity={0.9}
                onLongPress={() => {
                  setSelectedMessage(item);
                  setShowActionMenu(true);
                }}
                style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}
              >
                {item.attachment && (
                  <TouchableOpacity 
                    onPress={() => {
                      if (item.attachment.type === 'image') {
                        navigation.navigate('ResimGoruntuleme', {
                          imageUrl: item.attachment.uri,
                          baslik: item.attachment.name || 'Mesaj Görseli',
                        });
                      } else if (item.attachment.type === 'pdf') {
                        navigation.navigate('PDFGoruntuleme', {
                          dosyaUri: item.attachment.uri,
                          baslik: item.attachment.name || 'Mesaj Belgesi',
                          dosyaAdi: item.attachment.name
                        });
                      }
                    }}
                    style={styles.attachmentContainer}
                  >
                    {item.attachment.type === 'image' ? (
                      <Image source={{ uri: item.attachment.uri }} style={styles.imageAttachment} />
                    ) : (
                      <View style={styles.fileAttachment}>
                        <MaterialCommunityIcons name="file-pdf-box" size={32} color="#dc2626" />
                        <Text style={styles.fileName} numberOfLines={1}>{item.attachment.name}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                )}
                
                {item.content ? (
                  <Text style={[styles.messageText, isMe ? styles.myText : styles.otherText]}>
                    {item.content}
                  </Text>
                ) : null}
                
                <View style={styles.messageFooter}>
                  <Text style={[styles.timestamp, isMe ? styles.myTimestamp : styles.otherTimestamp]}>
                    {getDisplayTime(item.created_at)}
                  </Text>
                  {isMe && (
                    <MaterialCommunityIcons 
                      name="check-all" 
                      size={16} 
                      color={isReadByOthers ? "#34b7f1" : "#8695a8"} 
                      style={styles.readIcon} 
                    />
                  )}
                </View>

                {item.reactions && item.reactions.length > 0 && (
                  <View style={[styles.reactionsContainer, isMe ? styles.myReactions : styles.otherReactions]}>
                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                      <View key={emoji} style={styles.reactionBadge}>
                        <Text style={styles.reactionEmoji}>{emoji}</Text>
                        {count > 1 && <Text style={styles.reactionCount}>{count}</Text>}
                      </View>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
              {isMe ? <View style={styles.rightTail} /> : <View style={styles.leftTail} />}
            </View>
          </View>

          {/* Sağ Avatar (isMe) */}
          {isMe && (
            <View style={{ marginLeft: 8, paddingTop: isFirstFromSender ? 2 : 0 }}>
              {isFirstFromSender ? (
                profilePic ? (
                  <Image source={{ uri: profilePic }} style={{ width: 28, height: 28, borderRadius: 14 }} />
                ) : (
                  <MaterialCommunityIcons name="account-circle" size={28} color="#075e54" />
                )
              ) : (
                <View style={{ width: 28 }} />
              )}
            </View>
          )}

        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior="padding"
        keyboardVerticalOffset={90}
        style={styles.container}
      >
        <FlatList
          ListHeaderComponent={() => showUnreadBanner && firstUnreadId ? (
            <Pressable 
              style={styles.unreadBanner} 
              onPress={() => {
                const index = messages.findIndex(m => m.id === firstUnreadId);
                if (index !== -1) {
                  flatListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
                }
                setShowUnreadBanner(false); // Banner'ı gizle
              }}
            >
              <Text style={styles.unreadBannerText}>Okunmayan mesajları görmek için tıklayın</Text>
            </Pressable>
          ) : null}
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          // Klavye açıldığında son mesajın klavyenin üzerinde görünmesini sağlar
          // Yeni mesaj geldiğinde otomatik olarak en alta kaydırır
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onScrollToIndexFailed={(info) => {
            // Yükseklikler dinamik olduğu için scroll başarısız olursa telafi et
            setTimeout(() => {
              flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
            }, 100);
          }}
        />

        {/* Emoji ve Aksiyon Menüsü */}
        <Modal
          transparent
          visible={showActionMenu}
          animationType="fade"
          onRequestClose={() => setShowActionMenu(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowActionMenu(false)}>
            <View style={styles.menuContent}>
              <View style={styles.emojiRow}>
                {REACTION_EMOJIS.map(emoji => (
                  <TouchableOpacity 
                    key={emoji} 
                    style={styles.emojiButton}
                    onPress={() => selectedMessage && handleReaction(selectedMessage.id, emoji)}
                  >
                    <Text style={styles.emojiText}>{emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.menuActions}>
                <TouchableOpacity 
                  style={styles.menuItem} 
                  onPress={() => selectedMessage && handleCopyMessage(selectedMessage.content)}
                >
                  <MaterialCommunityIcons name="content-copy" size={24} color="#103d7d" />
                  <Text style={styles.menuItemText}>Kopyala</Text>
                </TouchableOpacity>

                {selectedMessage?.sender?.username === user.username && selectedMessage?.content && (
                  <TouchableOpacity 
                    style={styles.menuItem} 
                    onPress={() => handleStartEdit(selectedMessage)}
                  >
                    <MaterialCommunityIcons name="pencil-outline" size={24} color="#103d7d" />
                    <Text style={styles.menuItemText}>Düzenle</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  style={styles.menuItem} 
                  onPress={() => selectedMessage && confirmDelete(selectedMessage)}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={24} color="#dc2626" />
                  <Text style={[styles.menuItemText, {color: '#dc2626'}]}>Sil</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.menuItem} 
                  onPress={() => selectedMessage && showMessageInfo(selectedMessage)}
                >
                  <MaterialCommunityIcons name="information-outline" size={24} color="#103d7d" />
                  <Text style={styles.menuItemText}>Mesaj Bilgisi</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.menuItem, styles.menuItemLast, { borderTopWidth: 1, borderTopColor: '#eee' }]} onPress={() => setShowActionMenu(false)}>
                  <MaterialCommunityIcons name="close" size={24} color="#dc2626" />
                  <Text style={[styles.menuItemText, {color: '#dc2626'}]}>Kapat</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Modal>

        {isEditing && (
          <View style={styles.editingBanner}>
            <View style={styles.editingInfo}>
              <MaterialCommunityIcons name="pencil" size={16} color="#103d7d" />
              <Text style={styles.editingText}>Mesajı düzenliyorsunuz...</Text>
            </View>
            <TouchableOpacity onPress={() => { setIsEditing(false); setInputText(''); setEditMessageId(null); }}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#dc2626" />
            </TouchableOpacity>
          </View>
        )}

        {(user?.canSendMessage !== false && user?.can_send_message !== false) ? (
          <View style={styles.inputArea}>
            <TouchableOpacity onPress={handlePickDocument} style={styles.attachButton}>
              <MaterialCommunityIcons name="plus" size={28} color="#103d7d" />
            </TouchableOpacity>
            
            <TextInput
              style={styles.input}
              placeholder="Mesaj yazın..."
              value={inputText}
              onChangeText={setInputText}
              multiline
              placeholderTextColor="#8695a8"
            />
            
            <TouchableOpacity 
              onPress={() => handleSend(inputText)} 
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              disabled={!inputText.trim()}
            >
              <MaterialCommunityIcons name="send" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.inputArea, { justifyContent: 'center', backgroundColor: '#f8d7da' }]}>
            <MaterialCommunityIcons name="message-lock" size={20} color="#721c24" />
            <Text style={{ color: '#721c24', marginLeft: 8, fontWeight: 'bold' }}>
              Mesaj gönderme yetkiniz bulunmamaktadır.
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff', // Beyaz Arka Plan
  },
  listContent: {
    padding: 10,
    paddingBottom: 20,
  },
  messageWrapper: {
    marginBottom: 12,
    maxWidth: '85%',
  },
  myMessageWrapper: {
    alignSelf: 'flex-end',
  },
  otherMessageWrapper: {
    alignSelf: 'flex-start',
  },
  senderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    marginBottom: 4,
  },
  senderAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 6,
  },
  senderAvatarIcon: {
    marginRight: 4,
  },
  senderName: {
    fontSize: 11,
    color: '#075e54',
    fontFamily: 'Roboto-Bold',
  },
  bubble: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 1 },
  },
  myBubble: {
    backgroundColor: '#dcf8c6', // WhatsApp Benim Mesajım Rengi
    borderTopRightRadius: 0,
  },
  otherBubble: {
    backgroundColor: '#f0f0f0', // Beyaz zeminde belli olması için açık gri
    borderTopLeftRadius: 0,
  },
  messageText: {
    fontSize: getFontSize(13.5),
    lineHeight: getFontSize(18),
    fontFamily: 'Roboto-Regular', // Font ailesi sabitlendi
    includeFontPadding: true, // Android'de y harflerinin kesilmesini önlemek için true yapıldı
    paddingBottom: Platform.OS === 'android' ? 2 : 0, // Alt padding descenders için eklendi
    marginBottom: 4,
  },
  myText: { color: '#000' },
  otherText: { color: '#000' },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  timestamp: {
    fontSize: 9,
  },
  myTimestamp: { color: '#667781' },
  otherTimestamp: { color: '#667781' },
  readIcon: {
    marginLeft: 3,
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'android' ? 20 : 8, // Android'de biraz daha yukarı taşıyoruz
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    textAlignVertical: 'top', // Android'de metnin yukarıdan başlaması sağlandı
    fontSize: 16,
    maxHeight: 100,
    color: '#000',
  },
  attachButton: {
    padding: 4,
  },
  sendButton: {
    backgroundColor: '#103d7d',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#a0a0a0',
  },
  attachmentContainer: {
    marginBottom: 6,
  },
  imageAttachment: {
    width: 240,
    height: 240,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  fileAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 10,
    borderRadius: 8,
    width: 240,
  },
  fileName: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  bubbleContainer: {
    position: 'relative',
  },
  leftTail: {
    position: 'absolute',
    top: 0,
    left: -8,
    width: 0,
    height: 0,
    borderTopWidth: 0,
    borderRightWidth: 10,
    borderBottomWidth: 10,
    borderLeftWidth: 0,
    borderTopColor: 'transparent',
    borderRightColor: '#f0f0f0',
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  rightTail: {
    position: 'absolute',
    top: 0,
    right: -8,
    width: 0,
    height: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 10,
    borderLeftWidth: 10,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#dcf8c6',
  },
  reactionsContainer: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: -15,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 4,
    paddingVertical: 2,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  myReactions: { right: 8 },
  otherReactions: { left: 8 },
  reactionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  reactionEmoji: { fontSize: 12 },
  reactionCount: {
    fontSize: 10,
    color: '#667781',
    marginLeft: 2,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '80%',
    overflow: 'hidden',
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  emojiButton: {
    padding: 4,
  },
  emojiText: {
    fontSize: 28,
  },
  menuActions: {
    padding: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemText: {
    fontSize: 16,
    color: '#103d7d',
    marginLeft: 12,
    fontWeight: '500',
  },
  unreadDivider: {
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerText: {
    backgroundColor: '#e0f2f1',
    color: '#00796b',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '700',
  },
  unreadBanner: {
    backgroundColor: 'rgba(16, 61, 125, 0.8)', // Yarı saydam mavi
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginHorizontal: 10,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBannerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  editingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#f0f4f8',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  editingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editingText: {
    fontSize: 12,
    color: '#103d7d',
    marginLeft: 5,
    fontStyle: 'italic',
  },
});
