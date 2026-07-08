const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://voyager.postman.com/icon/starburst-four-point.svg';
const dest = path.join(__dirname, 'frontend', 'public', 'starburst-four-point.svg');

https.get(url, (response) => {
  const file = fs.createWriteStream(dest);
  response.pipe(file);
  file.on('finish', () => {
    file.close();
    console.log('Downloaded starburst-four-point.svg');
  });
}).on('error', (err) => {
  console.error('Error downloading:', err.message);
});
