const fs = require('fs');
const readline = require('readline');

async function extractSub() {
  const fileStream = fs.createReadStream('C:\\Users\\Mesutt\\.gemini\\antigravity\\brain\\9298ac7e-06ee-43dd-9622-504cdfd18e6f\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (line.includes('BelediyeUcretTarifesiScreen.js')) {
      const obj = JSON.parse(line);
      if (obj.tool_calls) {
        for (const call of obj.tool_calls) {
          if (call.function && call.function.arguments) {
            fs.appendFileSync('sub_args.txt', call.function.arguments + '\n');
          }
        }
      }
      if (obj.content) {
        fs.appendFileSync('sub_content.txt', obj.content + '\n');
      }
      if (obj.output) {
        fs.appendFileSync('sub_output.txt', obj.output + '\n');
      }
    }
  }
  console.log('Done scanning subagent log.');
}
extractSub();
