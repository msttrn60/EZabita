const fs = require('fs');

const targetPath = 'D:\\E-Zabıta\\EZabita\\src\\screens\\IdariYaptirimKararTutanagiScreen.js';
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Remove imports
content = content.replace(/import \* as FileSystem from 'expo-file-system(.*?)\n/g, "");
content = content.replace(/import \{ Asset \} from 'expo-asset';\s*\n/g, "");

// 2. Remove useState for logoBase64
content = content.replace(/const \[logoBase64, setLogoBase64\] = useState\(null\);\s*\n/g, "");

// 3. Remove useEffect for loadLogo
const loadLogoRegex = /\s*\/\/ Logo'yu Base64'e dönüştür \(PDF için\)\s*useEffect\(\(\) => \{\s*const loadLogo = async \(\) => \{\s*try \{\s*const asset = Asset\.fromModule\(require\('\.\.\/\.\.\/mudanyabelediyelogo\.png'\)\);\s*await asset\.downloadAsync\(\);\s*const base64 = await FileSystem\.readAsStringAsync\(asset\.localUri \|\| asset\.uri, \{ encoding: 'base64' \}\);\s*setLogoBase64\(\`data:\$\{asset\.type\};base64,\$\{base64\}\`\);\s*\} catch \(error\) \{\s*console\.error\("Logo yüklenirken hata oluştu:", error\);\s*\}\s*\};\s*loadLogo\(\);\s*\}, \[\]\);\s*\n/m;
content = content.replace(loadLogoRegex, "");

// 4. Remove logo from PDF handlePrint HTML
const pdfLogoRegex = /<!-- Logo buraya eklenecek -->\s*\$\{logoBase64 \? `<img src="\$\{logoBase64\}" class="header-logo" \/>` : ''\}/m;
content = content.replace(pdfLogoRegex, "");

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Removed logo logic entirely from IdariYaptirimKararTutanagiScreen.js');
