const fs = require('fs');
const content = fs.readFileSync('raw_view.txt', 'utf8');
const lines = content.split('\n');

const cleaned = [];
let capture = false;
for (const line of lines) {
    if (line.includes('The following code has been modified')) {
        capture = true;
        continue;
    }
    if (line.includes('The above content shows the entire')) {
        capture = false;
        continue;
    }
    if (capture) {
        // match line numbers like "1: ", "10: ", "100: "
        const match = line.match(/^\d+:\s(.*)/);
        if (match) {
            cleaned.push(match[1]);
        }
    }
}
fs.writeFileSync('src/screens/MuhurlemeTebligatiScreen.js', cleaned.join('\n'), 'utf8');
