const fs = require('fs');

const path = 'D:\\E-Zabıta\\EZabita\\src\\screens\\MesajScreen.js';
let content = fs.readFileSync(path, 'utf8');

// Add import
if (!content.includes('useHeaderHeight')) {
  content = content.replace(
    "import { MaterialCommunityIcons } from '@expo/vector-icons';",
    "import { MaterialCommunityIcons } from '@expo/vector-icons';\nimport { useHeaderHeight } from '@react-navigation/elements';"
  );
}

// Add hook
if (!content.includes('const headerHeight = useHeaderHeight();')) {
  content = content.replace(
    "export default function MesajScreen({ user, navigation }) {\n",
    "export default function MesajScreen({ user, navigation }) {\n  const headerHeight = useHeaderHeight();\n"
  );
}

// Replace KeyboardAvoidingView
const oldBehavior = "behavior={Platform.OS === 'ios' ? 'padding' : undefined}\n        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}";
const newBehavior = "behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}\n        keyboardVerticalOffset={headerHeight}";

if (content.includes(oldBehavior)) {
  content = content.replace(oldBehavior, newBehavior);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Fixed KeyboardAvoidingView with useHeaderHeight in MesajScreen.js');
} else {
  console.log('Could not find behavior definition!');
}
