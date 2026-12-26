/* Schnapsen-Regeln (zu zweit, 20 Karten, weiche Talonsperre). Reine Logik ohne Oberfläche.
   Karte = Farbe * 5 + Rang. Rang: 0 Unter, 1 Ober, 2 König, 3 Zehner, 4 Ass.
   Hände sind Bitmasken: Bit k gesetzt = Karte k in der Hand. */
const R = (() => {
  const WERT = [2, 3, 4, 10, 11];
  const farbe = k => (k / 5) | 0;
  const rang = k => k % 5;
  const wert = k => WERT[k % 5];
  const farbMaske = f => 31 << (5 * f);

  function liste(maske) {
    const l = [];
    for (let m = maske; m; m &= m - 1) l.push(31 - Math.clz32(m & -m));
    return l;
  }

  function mischen(karten, zufall = Math.random) {
    for (let i = karten.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      [karten[i], karten[j]] = [karten[j], karten[i]];
    }
    return karten;
  }

  // Geben: 3 an die Vorhand, 3 an den Geber, Trumpf aufdecken, 2 und 2, Rest ist Talon.
  function neuesSpiel(geber, zufall = Math.random) {
    const k = mischen([...Array(20).keys()], zufall);
    const vorhand = 1 - geber;
    const hand = [0, 0];
    [0, 1, 2, 7, 8].forEach(i => { hand[vorhand] |= 1 << k[i]; });
    [3, 4, 5, 9, 10].forEach(i => { hand[geber] |= 1 << k[i]; });
    return {
      geber, trumpf: farbe(k[6]), offen: k[6], hand,
      talon: [...k.slice(11), k[6]], // die offene Trumpfkarte wird zuletzt gezogen
      augen: [0, 0], warte: [0, 0], stiche: [0, 0],
      am: vorhand, tisch: -1, ansage: 0, gespielt: 0, bekannt: [0, 0],
      zu: -1, zuWert: 0, zuStrafe: 0, verlauf: [],
    };
  }

  const streng = z => z.zu >= 0 || z.talon.length === 0;
  const dran = z => (z.tisch < 0 ? z.am : 1 - z.am);
  const fertig = z => z.tisch < 0 && !z.hand[0] && !z.hand[1];

  // Farb- und Stichzwang: höher bedienen, sonst bedienen, sonst Trumpf, sonst beliebig.
  function antworten(hand, gespielt, trumpf) {
    const gleiche = hand & farbMaske(farbe(gespielt));
    if (gleiche) return (gleiche & ~((2 << gespielt) - 1)) || gleiche;
    return (hand & farbMaske(trumpf)) || hand;
  }

  function erlaubt(z) {
    const hand = z.hand[dran(z)];
    return z.tisch >= 0 && streng(z) ? antworten(hand, z.tisch, z.trumpf) : hand;
  }

  function sticht(zweite, erste, trumpf) {
    if (farbe(zweite) === farbe(erste)) return zweite > erste;
    return farbe(zweite) === trumpf;
  }

  function ansageWert(hand, k, trumpf) {
    const r = rang(k);
    if (r !== 1 && r !== 2) return 0;
    if (!(hand & (1 << (r === 1 ? k + 1 : k - 1)))) return 0;
    return farbe(k) === trumpf ? 40 : 20;
  }

  const kannTauschen = z => z.tisch < 0 && z.zu < 0 && z.talon.length >= 2 &&
    !!(z.hand[z.am] & (1 << (z.trumpf * 5)));
  const kannZudrehen = z => z.tisch < 0 && z.zu < 0 && z.talon.length > 2;

  function tauschen(z) {
    const unter = z.trumpf * 5;
    z.hand[z.am] = (z.hand[z.am] & ~(1 << unter)) | (1 << z.offen);
    z.bekannt[z.am] |= 1 << z.offen;
    z.talon[z.talon.length - 1] = unter;
    z.offen = unter;
  }

  const stufe = (stiche, augen) => (stiche === 0 ? 3 : augen < 33 ? 2 : 1);

  function zudrehen(z) {
    const gegner = 1 - z.am;
    z.zu = z.am;
    z.zuWert = stufe(z.stiche[gegner], z.augen[gegner]);
    z.zuStrafe = z.stiche[gegner] === 0 ? 3 : 2;
  }

  // Punkte, die Spieler p bekommt, wenn er jetzt zu Recht ausmeldet.
  function siegWert(z, p) {
    if (z.zu === p) return z.zuWert;
    if (z.zu === 1 - p) return z.zuStrafe;
    return stufe(z.stiche[1 - p], z.augen[1 - p]);
  }

  const hat66 = (z, p) => z.stiche[p] > 0 && z.augen[p] >= 66;

  // Ausmelden: richtig = Sieg, falsch = Gegner bekommt 2 (3, wenn er noch keinen Stich hat).
  function ausmelden(z, p) {
    if (hat66(z, p)) return { sieger: p, punkte: siegWert(z, p), art: 'ausgemeldet' };
    return { sieger: 1 - p, punkte: z.stiche[1 - p] === 0 ? 3 : 2, art: 'falsch' };
  }

  // Alle Karten gespielt: letzter Stich gewinnt, bei zugedrehtem Talon zählt nur 66.
  function abschluss(z) {
    if (z.zu < 0) return { sieger: z.am, punkte: 1, art: 'letzter' };
    if (hat66(z, z.zu)) return { sieger: z.zu, punkte: z.zuWert, art: 'ausgemeldet' };
    return { sieger: 1 - z.zu, punkte: z.zuStrafe, art: 'verfehlt' };
  }

  // Spielt eine Karte. Rückgabe: null nach dem Ausspielen, sonst der fertige Stich.
  function zug(z, k) {
    const p = dran(z);
    if (z.tisch < 0) {
      const a = ansageWert(z.hand[p], k, z.trumpf);
      if (a) {
        if (z.stiche[p]) z.augen[p] += a; else z.warte[p] += a;
        z.bekannt[p] |= 1 << (rang(k) === 1 ? k + 1 : k - 1);
      }
      z.hand[p] &= ~(1 << k);
      z.bekannt[p] &= ~(1 << k);
      z.tisch = k;
      z.ansage = a;
      return null;
    }
    const erste = z.tisch, von = z.am;
    const gewinner = sticht(k, erste, z.trumpf) ? p : von;
    z.hand[p] &= ~(1 << k);
    z.bekannt[p] &= ~(1 << k);
    z.gespielt |= (1 << k) | (1 << erste);
    z.stiche[gewinner]++;
    z.augen[gewinner] += wert(k) + wert(erste) + z.warte[gewinner];
    z.warte[gewinner] = 0;
    const stich = { von, erste, zweite: k, gewinner, ansage: z.ansage };
    if (z.verlauf) z.verlauf.push(stich);
    if (z.zu < 0 && z.talon.length) {
      z.hand[gewinner] |= 1 << z.talon.shift();
      const letzte = z.talon.shift();
      z.hand[1 - gewinner] |= 1 << letzte;
      if (!z.talon.length) z.bekannt[1 - gewinner] |= 1 << letzte;
    }
    z.am = gewinner;
    z.tisch = -1;
    z.ansage = 0;
    return stich;
  }

  function kopie(z) {
    return {
      ...z, hand: z.hand.slice(), talon: z.talon.slice(), augen: z.augen.slice(),
      warte: z.warte.slice(), stiche: z.stiche.slice(), bekannt: z.bekannt.slice(), verlauf: null,
    };
  }

  return {
    WERT, farbe, rang, wert, farbMaske, liste, mischen, neuesSpiel, streng, dran, fertig, antworten, erlaubt,
    sticht, ansageWert, kannTauschen, kannZudrehen, tauschen, zudrehen, siegWert, hat66, ausmelden, abschluss, zug, kopie,
  };
})();
if (typeof module !== 'undefined') module.exports = R;
