const fs = require('fs');
const readline = require('readline');

async function processLineByLine() {
  const fileStream = fs.createReadStream('C:\\Users\\Mesutt\\.gemini\\antigravity\\brain\\68744428-efc3-4d33-a300-a9c7614ac94f\\.system_generated\\logs\\transcript_full.jsonl');

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let latestView = "";

  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      if (obj.content && obj.content.includes('MuhurlemeTebligatiScreen.js') && obj.content.includes('The following code has been modified to include a line number before every line')) {
         latestView = obj.content;
      }
    } catch(e) {}
  }
  
  if (latestView) {
     fs.writeFileSync('raw_view.txt', latestView, 'utf8');
     console.log('Success!');
  } else {
     console.log('Not found!');
  }
}

processLineByLine();
