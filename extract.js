const fs = require('fs');
const readline = require('readline');

async function extractFromSubagent() {
  const fileStream = fs.createReadStream('C:\\Users\\Mesutt\\.gemini\\antigravity\\brain\\9298ac7e-06ee-43dd-9622-504cdfd18e6f\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let found = false;
  for await (const line of rl) {
    if (line.includes('BelediyeUcretTarifesiScreen.js')) {
      const obj = JSON.parse(line);
      // If this is a tool response from view_file containing the file content
      if (obj.tool_calls) {
         // Maybe it's a tool call?
      }
      if (obj.content && obj.content.includes('BelediyeUcretTarifesiScreen')) {
        // Output might contain the file
        if (obj.content.includes('export default')) {
          fs.writeFileSync('extracted_belediye.txt', obj.content, 'utf8');
          console.log('Extracted!');
          return;
        }
      }
    }
  }
  console.log('Not found in subagent log either!');
}
extractFromSubagent();
