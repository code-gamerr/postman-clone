const https = require('https');
const fs = require('fs');
const path = require('path');

const urls = [
  'https://voyager.postman.com/icon/postman-agent-mode-icon-2.svg',
  'https://voyager.postman.com/icon/local-mock-servers-icon-2.svg',
  'https://voyager.postman.com/icon/api-client-2.svg',
  'https://voyager.postman.com/icon/workspaces-icon-2.svg',
  'https://voyager.postman.com/icon/insights-icon-2.svg',
  'https://voyager.postman.com/icon/postman-cli-icon-2.svg',
  'https://voyager.postman.com/icon/api-catalog-2.svg',
];

const destDir = path.join(__dirname, 'frontend', 'public', 'icons');
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

urls.forEach((url) => {
  const filename = path.basename(new URL(url).pathname);
  const dest = path.join(destDir, filename);
  const file = fs.createWriteStream(dest);

  https.get(url, (response) => {
    response.pipe(file);
    file.on('finish', () => {
      file.close();
      console.log(`Downloaded ${filename}`);
    });
  }).on('error', (err) => {
    fs.unlink(dest, () => {});
    console.error(`Error downloading ${url}:`, err.message);
  });
});
