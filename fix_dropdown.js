const fs = require('fs');
const path = require('path');

const targetPath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\IdariYaptirimKararTutanagiScreen.js';

let content = fs.readFileSync(targetPath, 'utf8');

// Ensure Picker is imported
if (!content.includes("import { Picker } from '@react-native-picker/picker';")) {
  content = content.replace(
    "import { MaterialCommunityIcons } from '@expo/vector-icons';",
    "import { MaterialCommunityIcons } from '@expo/vector-icons';\nimport { Picker } from '@react-native-picker/picker';"
  );
}

const newChoiceDropdown = `const ChoiceDropdown = memo(({ label, value, placeholder, options, onChange, disabled = false }) => {
  return (
    <View style={styles.dropdownGroup}>
      <Text style={styles.microLabel}>{label}</Text>
      <View style={[styles.dropdownButton, disabled && styles.dropdownButtonDisabled, { paddingHorizontal: 0, overflow: 'hidden' }]}>
        <Picker
          selectedValue={value}
          enabled={!disabled}
          style={{ height: 35, width: '100%', color: value ? '#000' : '#999', backgroundColor: 'transparent' }}
          onValueChange={(itemValue) => {
            if (itemValue !== '') onChange(itemValue);
          }}
        >
          <Picker.Item label={placeholder} value="" color="#999" />
          {options.map((option, index) => (
            <Picker.Item key={\`\${option}-\${index}\`} label={option} value={option} color="#000" />
          ))}
        </Picker>
      </View>
    </View>
  );
});`;

// Replace the old ChoiceDropdown definition
const regex = /const ChoiceDropdown = memo\(\(\{ label, value, placeholder, options, onChange, disabled = false \}\) => \{[^]*?\}\);\s*\n/m;
content = content.replace(regex, newChoiceDropdown + "\n\n");

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Fixed ChoiceDropdown in IdariYaptirimKararTutanagiScreen.js');
