const fs = require('fs');

let code = fs.readFileSync('src/screens/UserManagementScreen.js', 'utf8');

// 1. Add states
const stateInjection = `  const [editingUserId, setEditingUserId] = useState(null);\n
  // Modals
  const [addUserModalVisible, setAddUserModalVisible] = useState(false);
  const [systemToolsModalVisible, setSystemToolsModalVisible] = useState(false);`;
code = code.replace(`  const [editingUserId, setEditingUserId] = useState(null);`, stateInjection);

// 2. Add setAddUserModalVisible(false) on success
const successInjection = `      setOpenRoleDropdown(false);
      setOpenRankDropdown(false);
      setAddUserModalVisible(false);`;
code = code.replace(`      setOpenRoleDropdown(false);
      setOpenRankDropdown(false);`, successInjection);

// 3. Reorganize return statement
const returnStartStr = `  return (
    <SafeAreaView style={styles.page}>`;
const returnStartNew = `  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.topActionBar}>
        <View>
          <Text style={styles.brand}>Kullanıcı Yönetimi</Text>
          <Text style={styles.subtitle}>Ekip arkadaşlarını ve yetkileri yönet</Text>
        </View>
        <View style={styles.topActionRight}>
          <Pressable style={styles.topActionBtn} onPress={() => setAddUserModalVisible(true)}>
            <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
          </Pressable>
          <Pressable style={[styles.topActionBtn, { backgroundColor: '#64748b' }]} onPress={() => setSystemToolsModalVisible(true)}>
            <MaterialCommunityIcons name="cog" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>
`;
code = code.replace(returnStartStr, returnStartNew);

// Remove old header
const oldHeader = `        <View style={styles.header}>
          <Text style={styles.brand}>Kullanıcı Yönetimi</Text>
          <Text style={styles.subtitle}>Kullanıcı ekleyebilir, silebilir ve yetki atayabilirsiniz.</Text>
        </View>`;
code = code.replace(oldHeader, '');

// Extract and remove New User Form
const formCardStartIdx = code.indexOf(`        {/* Yeni Kullanıcı Formu */}`);
const listCardStartIdx = code.indexOf(`        {/* Kayıtlı Kullanıcılar */}`);
const newFormContentStr = code.substring(formCardStartIdx, listCardStartIdx);
code = code.replace(newFormContentStr, '');

// Extract and remove System Tools
const systemToolsStartIdx = code.indexOf(`        {/* Sistem Araçları */}`);
const endOfScrollViewIdx = code.indexOf(`      </ScrollView>`, systemToolsStartIdx);
const systemToolsContentStr = code.substring(systemToolsStartIdx, endOfScrollViewIdx);
code = code.replace(systemToolsContentStr, '');

// Build Add User Modal
const addUserModal = `
      {/* YENİ KULLANICI MODALİ */}
      <Modal visible={addUserModalVisible} transparent animationType="slide" onRequestClose={() => setAddUserModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="account-plus" size={26} color={theme.primary} />
              <Text style={styles.modalTitle}>Yeni Kullanıcı Oluştur</Text>
              <Pressable onPress={() => setAddUserModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ marginTop: 10 }} showsVerticalScrollIndicator={false}>
${newFormContentStr.replace(/        /g, '              ').replace(/<View style=\{styles\.formCard\}>\n.*\n/, '').replace(/<\/View>\n$/, '')}
            </ScrollView>
          </View>
        </View>
      </Modal>
`;

// Replace <View style={styles.formCard}> ... </View> wrapper inside the extracted content,
// Wait, the regex replace above handles that roughly. Let's do it safer:
let cleanFormContent = newFormContentStr;
cleanFormContent = cleanFormContent.replace(/<View style=\{styles\.formCard\}>/, '<View style={{ paddingBottom: 20 }}>'); // replace the formCard wrapper

const safeAddUserModal = `
      {/* YENİ KULLANICI MODALİ */}
      <Modal visible={addUserModalVisible} transparent animationType="slide" onRequestClose={() => setAddUserModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="account-plus" size={26} color={theme.primary} />
              <Text style={styles.modalTitle}>Yeni Kullanıcı Oluştur</Text>
              <Pressable onPress={() => setAddUserModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ marginTop: 10 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
${cleanFormContent}
            </ScrollView>
          </View>
        </View>
      </Modal>
`;

// Build System Tools Modal
let cleanSystemTools = systemToolsContentStr;
cleanSystemTools = cleanSystemTools.replace(/<View style=\{styles\.formCard\}>/, '<View style={{ paddingVertical: 10 }}>');

const safeSystemToolsModal = `
      {/* SİSTEM ARAÇLARI MODALİ */}
      <Modal visible={systemToolsModalVisible} transparent animationType="fade" onRequestClose={() => setSystemToolsModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="cog" size={26} color="#64748b" />
              <Text style={styles.modalTitle}>Sistem Araçları</Text>
              <Pressable onPress={() => setSystemToolsModalVisible(false)} style={styles.modalClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
${cleanSystemTools}
          </View>
        </View>
      </Modal>
`;

// Inject modals right after the YETKİ ATAMA MODALİ closes (before </SafeAreaView>)
const endSafeAreaIdx = code.lastIndexOf(`    </SafeAreaView>`);
code = code.substring(0, endSafeAreaIdx) + safeAddUserModal + safeSystemToolsModal + code.substring(endSafeAreaIdx);


// 4. Update Styles
const styleUpdates = `
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  topActionRight: {
    flexDirection: 'row',
    gap: 12,
  },
  topActionBtn: {
    backgroundColor: theme.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: theme.primary,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  topActionText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },`;

code = code.replace(`  page: { flex: 1, backgroundColor: theme.background },`, `  page: { flex: 1, backgroundColor: theme.background },` + styleUpdates);

// Fix "Yeni Kullanıcı Oluştur" text showing up twice now (once in the extracted form, once in my modal header)
code = code.replace(/<Text style=\{styles\.sectionTitle\}>Yeni Kullanıcı Oluştur<\/Text>/, '');

fs.writeFileSync('src/screens/UserManagementScreen.js', code);
console.log("SUCCESS");
