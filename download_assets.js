const https = require('https');
const fs = require('fs');
const path = require('path');

const urls = [
  'https://voyager.postman.com/video/postman-v12-new-postman.mp4',
  'https://voyager.postman.com/uploads/postman-ai-engineer-symbol-homepage-2026-06-02-1023.svg',
  'https://voyager.postman.com/graphics/home/postman-v12-world.svg',
  'https://voyager.postman.com/logo/postman-logo-icon-orange.svg',
  'https://voyager.postman.com/logo/postman-logo-orange-stacked.svg',
];

const destDir = path.join(__dirname, 'frontend', 'public');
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
