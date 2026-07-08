const fs = require('fs');

const html = fs.readFileSync('postman_homepage_node.html', 'utf-8');

// Match all src="..."
const srcRegex = /src="([^"]+)"/g;
let match;
const srcs = new Set();
while ((match = srcRegex.exec(html)) !== null) {
  srcs.add(match[1]);
}

// Match all background-image: url(...)
const bgRegex = /url\(['"]?([^'"\)]+)['"]?\)/g;
while ((match = bgRegex.exec(html)) !== null) {
  srcs.add(match[1]);
}

console.log('Extracted URLs:');
for (const url of srcs) {
  if (url.includes('.js') || url.includes('.css')) continue;
  console.log(url);
}
