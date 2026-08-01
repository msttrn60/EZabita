import React, { memo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ChoiceDropdown = memo(({ label, value, placeholder, options, onChange, disabled = false, textStyle }) => {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.dropdownGroup}>
      {label ? <Text style={styles.microLabel}>{label}</Text> : null}
      <Pressable
        style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled]}
        onPress={() => {
          if (!disabled) {
            setOpen(true);
          }
        }}
      >
        <Text style={[styles.dropdownButtonText, !value && styles.dropdownPlaceholder, textStyle]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={20} color="#103d7d" />
      </Pressable>

      <Modal visible={open} transparent={true} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOpen(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{label || 'Seçim Yapınız'}</Text>
            <ScrollView style={styles.modalScroll}>
              {options.map((option, index) => (
                <Pressable
                  key={`${option}-${index}`}
                  style={styles.modalItem}
                  onPress={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.modalItemText, value === option && styles.modalItemSelectedText]}>{option}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  dropdownGroup: { width: '100%', position: 'relative' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fcfcfc', borderWidth: 0.5, borderColor: '#ccc', paddingHorizontal: 4, height: 35 },
  dropdownButtonText: { fontSize: 10, color: '#000', flex: 1 },
  dropdownPlaceholder: { color: '#999' },
  dropdownButtonDisabled: { backgroundColor: '#f0f0f0' },
  microLabel: { fontSize: 9, textAlign: 'left', fontWeight: 'bold', color: '#555' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#fff', width: '85%', maxHeight: '70%', borderRadius: 12, overflow: 'hidden', elevation: 5, paddingVertical: 10 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: '#103d7d', textAlign: 'center', paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#eee', marginBottom: 5 },
  modalScroll: { flexGrow: 1 },
  modalItem: { paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  modalItemText: { fontSize: 15, color: '#333' },
  modalItemSelectedText: { color: '#103d7d', fontWeight: 'bold' }
});

export default ChoiceDropdown;
