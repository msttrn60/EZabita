const fs = require('fs');
let code = fs.readFileSync('src/screens/HomeScreen.js', 'utf8');

code = code.replace(
  /\{\(user\?\.admin \|\| user\?\.rank === 'Zab.*ta M.d.r.' \|\| user\?\.permissions\?\.canAssignPermissions\) && \(/g,
  '{(user?.admin || user?.rank?.toLowerCase().includes(\"müdür\) || user?.permissions?.canAssignPermissions || user?.permissions?.vekalet_durumu?.active) && ('
);

code = code.replace(
  /<Text style=\{\[styles\.cardText, \{ color: theme\.text \}\]\}>Kullan.c. Y.netimi<\/Text>\s*<\/Pressable>\s*\)}/g,
  \<Text style={[styles.cardText, { color: theme.text }]}>Kullanıcı Yönetimi</Text>
            </Pressable>
          )}

          {/* Analiz ve Raporlama Butonu (Sadece Müdür, Admin veya Yetki verilenler) */}
          {(user?.admin || user?.rank?.toLowerCase().includes("müdür") || user?.permissions?.vekalet_durumu?.active || user?.permissions?.canViewReports) && (
            <Pressable
              style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate("ReportScreen")}
            >
              <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? "#0f172a" : "#f1f5f9" }]}>
                <MaterialCommunityIcons name="chart-box-outline" size={32} color={theme.primary} />
              </View>
              <Text style={[styles.cardText, { color: theme.text }]}>Analiz ve Raporlama</Text>
            </Pressable>
          )}\
);

fs.writeFileSync('src/screens/HomeScreen.js', code, 'utf8');
