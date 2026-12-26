/* Prüft, ob sw.js alle Dateien kennt und die Version stimmt: node test/pwa-test.js [--setzen] */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const wurzel = path.join(__dirname, '..');
const lesen = d => fs.readFileSync(path.join(wurzel, d));

let sw = lesen('sw.js').toString();
const dateien = [...sw.match(/DATEIEN = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(d => d !== './');
const html = lesen('index.html').toString();
const manifest = JSON.parse(lesen('manifest.webmanifest'));
const css = lesen('css/stil.css').toString();
const gebraucht = ['js/arbeiter.js', ...[...css.matchAll(/url\("\.\.\/([^"]+)"\)/g)].map(m => m[1]), ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]), ...manifest.icons.map(i => i.src)];
gebraucht.forEach(d => assert.ok(dateien.includes(d), `${d} fehlt in sw.js`));

const summe = crypto.createHash('sha256');
dateien.forEach(d => summe.update(d).update(/\.(png|webp|woff2)$/.test(d) ? lesen(d) : lesen(d).toString().replace(/\r\n/g, '\n')));
const version = summe.digest('hex').slice(0, 10);
if (process.argv.includes('--setzen')) {
  sw = sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`);
  fs.writeFileSync(path.join(wurzel, 'sw.js'), sw);
}
assert.equal(sw.match(/const VERSION = '([^']*)'/)[1], version, 'Version veraltet: node test/pwa-test.js --setzen');
console.log('PWA in Ordnung, Version', version);
