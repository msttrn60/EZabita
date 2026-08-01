const fs = require('fs');
const path = 'C:/Users/Mesutt/.gemini/antigravity/brain/68744428-efc3-4d33-a300-a9c7614ac94f/.system_generated/logs/transcript_full.jsonl';
const lines = fs.readFileSync(path, 'utf8').split('\n');
let contentStr = '';
for (let i = lines.length - 1; i >= 0; i--) {
  if (!lines[i].trim()) continue;
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.type === 'TOOL_RESPONSE' && obj.content) {
      if (obj.content.includes('import React, { useState, useCallback, useEffect } from') && obj.content.includes('const getStyles = (theme, isDarkMode) => StyleSheet.create({')) {
        contentStr = obj.content;
        break;
      }
    }
  } catch (e) {}
}

if (!contentStr) {
  console.log('Could not find the 622-line file in transcript.');
  process.exit(1);
}

const fileLines = [];
const linesOfOutput = contentStr.split('\n');
for (const line of linesOfOutput) {
  const match = line.match(/^(\d+): (.*)$/);
  if (match) {
    fileLines.push(match[2]);
  }
}

if (fileLines.length >= 600) {
  fs.writeFileSync('src/screens/HomeScreen.js', fileLines.join('\n'));
  console.log('Successfully recovered HomeScreen.js with ' + fileLines.length + ' lines!');
} else {
  console.log('Failed to extract enough lines: ' + fileLines.length);
}
