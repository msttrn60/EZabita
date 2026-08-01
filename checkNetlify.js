const https = require('https');
https.get('https://ezabita.netlify.app/', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const scripts = data.match(/src="([^"]+\.js)"/g);
    if (!scripts) return console.log('No scripts found');
    const url = scripts[0].replace('src="', 'https://ezabita.netlify.app').replace('"', '');
    console.log('Downloading', url);
    https.get(url, (res) => {
      let jsData = '';
      res.on('data', chunk => jsData += chunk);
      res.on('end', () => {
        console.log('custom-web-fonts found:', jsData.includes('custom-web-fonts'));
      });
    });
  });
});
