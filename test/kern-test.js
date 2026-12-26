/* Prüft Regeln und Löser: node test/kern-test.js */
const assert = require('assert');
const R = require('../js/regeln.js');
const D = require('../js/denker.js');

function saat(n) { return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; }
const maske = (...k) => k.reduce((m, x) => m | (1 << x), 0);
const stand = o => ({ geber: 1, trumpf: 0, offen: 0, hand: [0, 0], talon: [], augen: [0, 0], warte: [0, 0], stiche: [0, 0],
  am: 0, tisch: -1, ansage: 0, gespielt: 0, bekannt: [0, 0], zu: -1, zuWert: 0, zuStrafe: 0, verlauf: [], ...o });

// Farb- und Stichzwang (Trumpf = Farbe 0)
assert.deepEqual(R.liste(R.antworten(maske(5, 8, 9, 0), 7, 0)), [8, 9], 'höher bedienen');
assert.deepEqual(R.liste(R.antworten(maske(5, 6, 0), 8, 0)), [5, 6], 'niedriger bedienen');
assert.deepEqual(R.liste(R.antworten(maske(0, 3, 12), 8, 0)), [0, 3], 'trumpfen');
assert.deepEqual(R.liste(R.antworten(maske(12, 17), 8, 0)), [12, 17], 'beliebig');

// Ansage ohne Stich zählt erst mit dem ersten Stich
let z = stand({ hand: [maske(6, 7, 1), maske(9, 8, 5)], talon: [10, 11, 12, 13, 0] });
R.zug(z, 6);
assert.deepEqual([z.augen[0], z.warte[0], z.bekannt[0]], [0, 20, 1 << 7]);
R.zug(z, 9);
assert.deepEqual([z.augen[1], z.warte[0], z.am], [14, 20, 1]);
z = stand({ hand: [maske(1, 2, 9), 0], trumpf: 0 });
R.zug(z, 2);
assert.equal(z.warte[0], 40);

// Tauschen und Zudrehen: Grenzen
assert.ok(R.kannTauschen(stand({ hand: [1, 0], talon: [7, 4], offen: 4 })));
assert.ok(!R.kannZudrehen(stand({ hand: [1, 0], talon: [7, 4], offen: 4 })));
assert.ok(R.kannZudrehen(stand({ hand: [1, 0], talon: [7, 8, 9, 4], offen: 4 })));
z = stand({ hand: [1, 0], talon: [7, 8, 9, 4], offen: 4 });
R.tauschen(z);
assert.deepEqual([z.hand[0], z.offen, z.talon[3]], [1 << 4, 0, 0]);
assert.ok(!R.kannTauschen(z));

// Wertung
const wertung = (stiche, augen, extra) => R.ausmelden(stand({ stiche, augen, ...extra }), 0);
assert.equal(wertung([3, 0], [66, 0]).punkte, 3);
assert.equal(wertung([3, 1], [66, 32]).punkte, 2);
assert.equal(wertung([3, 1], [66, 33]).punkte, 1);
assert.deepEqual(wertung([3, 1], [65, 33]), { sieger: 1, punkte: 2, art: 'falsch' });
assert.equal(wertung([3, 0], [65, 0]).punkte, 3);
z = stand({ stiche: [1, 1], augen: [20, 14], talon: [5, 6, 7, 8] });
R.zudrehen(z);
z.augen = [66, 50];
assert.equal(R.ausmelden(z, 0).punkte, 2, 'Stand beim Zudrehen zählt');
z.augen = [60, 50];
assert.deepEqual([R.abschluss(z).sieger, R.abschluss(z).punkte], [1, 2]);

// Zufallsspiele: Karten bleiben vollständig, Augen stimmen, Verteilungen passen zum Wissen
for (let n = 0; n < 4000; n++) {
  const zf = saat(n + 1);
  const s = R.neuesSpiel(n % 2, zf);
  let ansagen = 0;
  while (!R.fertig(s)) {
    if (s.tisch < 0 && R.kannTauschen(s) && zf() < 0.5) R.tauschen(s);
    if (s.tisch < 0 && R.kannZudrehen(s) && zf() < 0.05) R.zudrehen(s);
    const l = R.liste(R.erlaubt(s));
    if (s.tisch < 0) assert.equal(R.liste(s.hand[0]).length, R.liste(s.hand[1]).length);
    R.zug(s, l[Math.floor(zf() * l.length)]);
    ansagen += s.tisch >= 0 ? s.ansage : 0;
    const alle = [...R.liste(s.hand[0]), ...R.liste(s.hand[1]), ...s.talon, ...R.liste(s.gespielt), ...(s.tisch >= 0 ? [s.tisch] : [])];
    assert.equal(new Set(alle).size, 20);
    assert.equal(alle.length, 20);
    assert.equal(s.bekannt[0] & ~s.hand[0], 0);
    assert.equal(s.bekannt[1] & ~s.hand[1], 0);
  }
  const rest = s.talon.reduce((x, k) => x + R.wert(k), 0);
  assert.equal(s.augen[0] + s.augen[1] + s.warte[0] + s.warte[1], 120 - rest + ansagen);
}

// Löser gegen eine schlichte Vollsuche, die nur die Regeln benutzt
function voll(s, p) {
  if (s.tisch < 0 && R.hat66(s, s.am)) return (s.am === p ? 1 : -1) * R.siegWert(s, s.am);
  if (R.fertig(s)) { const e = R.abschluss(s); return e.sieger === p ? e.punkte : -e.punkte; }
  const d = R.dran(s);
  const werte = R.liste(R.erlaubt(s)).map(k => {
    const w = R.kopie(s);
    R.zug(w, k);
    if (w.tisch >= 0 && R.hat66(w, d)) return (d === p ? 1 : -1) * R.siegWert(w, d);
    return voll(w, p);
  });
  return d === p ? Math.max(...werte) : Math.min(...werte);
}
let geprueft = 0;
for (let n = 0; n < 700; n++) {
  const zf = saat(n + 9000);
  const s = R.neuesSpiel(n % 2, zf);
  const zuNach = n % 3 === 0 ? 99 : Math.floor(zf() * 4);
  while (!R.streng(s)) {
    if (s.tisch < 0 && s.verlauf.length >= zuNach && R.kannZudrehen(s)) { R.zudrehen(s); break; }
    const l = R.liste(R.erlaubt(s));
    R.zug(s, l[Math.floor(zf() * l.length)]);
  }
  if (n % 2) { const l = R.liste(R.erlaubt(s)); if (!R.hat66(s, s.am)) R.zug(s, l[0]); }
  if (s.tisch >= 0 && R.hat66(s, s.am)) continue;
  assert.equal(D.endwert(s, 0), voll(s, 0), 'Löser, Spiel ' + n);
  geprueft++;
}
console.log('Kern in Ordnung. Löser verglichen:', geprueft);
