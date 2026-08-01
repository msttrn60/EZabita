const fs = require('fs');
const readline = require('readline');

async function processLineByLine() {
  const fileStream = fs.createReadStream('C:\\Users\\Mesutt\\.gemini\\antigravity\\brain\\2aa477e9-4084-4216-a142-7e4615cf83e9\\.system_generated\\logs\\transcript_full.jsonl');

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let latestFile = "";

  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      // We are looking for the content of IhtarnameScreen.js, which was read via view_file
      if (obj.content && obj.content.includes('IhtarnameScreen.js') && obj.content.includes('The following code has been modified to include a line number before every line')) {
         latestFile += "\n" + obj.content;
      }
    } catch(e) {}
  }
  
  if (latestFile) {
     fs.writeFileSync('D:\\E-Zabıta\\EZabita\\ihtarname_recovered_raw.txt', latestFile, 'utf8');
     console.log('Success!');
  } else {
     console.log('Not found!');
  }
}

processLineByLine();
