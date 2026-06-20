const fs = require('fs');
const readline = require('readline');
const path = require('path');

async function searchLog() {
  const fileStream = fs.createReadStream('C:\\Users\\Mesutt\\.gemini\\antigravity\\brain\\e34e782b-d247-49c5-b49a-df5812a265a8\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let found = false;
  let count = 0;
  for await (const line of rl) {
    if (line.includes('BelediyeUcretTarifesiScreen.js') && line.includes('supabase')) {
      console.log('Found supabase in BelediyeUcretTarifesiScreen.js log!');
      count++;
    }
  }
  console.log(`Total mentions of supabase + BelediyeUcretTarifesiScreen: ${count}`);
}
searchLog();
