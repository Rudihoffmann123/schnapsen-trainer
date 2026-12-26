/* Spielstärke und Rechenzeit: node test/staerke-test.js [Spiele] [Spieler A] [Spieler B] */
const R = require('../js/regeln.js');
const D = require('../js/denker.js');
const [n = 200, a = 'stark', b = 'mittel'] = process.argv.slice(2);
let siege = 0, punkte = 0, zuege = 0, zeit = 0, max = 0, zugedreht = 0;
for (let i = 0; i < n; i++) {
  const z = R.neuesSpiel(i % 2);
  let e = null;
  while (!e) {
    const p = R.dran(z);
    if (z.tisch < 0 && R.hat66(z, p)) { e = R.ausmelden(z, p); break; }
    if (R.fertig(z)) { e = R.abschluss(z); break; }
    const t = Date.now();
    const zug = D.gegnerZug(z, p === 0 ? a : b, { welten: 60, ms: 400 });
    if (p === 0) { zuege++; zeit += Date.now() - t; max = Math.max(max, Date.now() - t); }
    if (zug.tauschen) R.tauschen(z);
    if (zug.zudrehen) { R.zudrehen(z); if (p === 0) zugedreht++; }
    R.zug(z, zug.k);
    if (z.tisch >= 0 && R.hat66(z, p)) e = R.ausmelden(z, p);
  }
  if (e.sieger === 0) { siege++; punkte += e.punkte; } else punkte -= e.punkte;
}
console.log(`${a} gegen ${b}: ${n} Spiele, ${(100 * siege / n).toFixed(1)} % gewonnen, ${(punkte / n).toFixed(2)} Punkte je Spiel, ` +
  `${(zeit / zuege).toFixed(0)} ms je Zug (höchstens ${max}), zugedreht ${zugedreht}`);
