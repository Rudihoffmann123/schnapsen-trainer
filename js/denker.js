/* Rechnet die Züge durch: Das Ende wird exakt gelöst, vorher werden viele mögliche
   Verteilungen der unbekannten Karten durchgespielt. Dient dem Gegner und dem Coach. */
if (typeof module !== 'undefined') globalThis.R = require('./regeln.js');
const D = (() => {
  const { WERT, wert, rang, farbe, farbMaske, liste } = R;

  /* ---- Exakter Löser für die Zeit mit Farb- und Stichzwang ----
     zu: 0 niemand hat zugedreht, 1 der Ausspieler, -1 der andere. Ergebnis in Punkten aus Sicht des Ausspielers. */
  let trumpf = 0, zuWert = 0, zuStrafe = 0;

  function sieg(zu, gStiche, gAugen) {
    if (zu === 1) return zuWert;
    if (zu === -1) return zuStrafe;
    return gStiche === 0 ? 3 : gAugen < 33 ? 2 : 1;
  }

  function ausspielen(ich, er, a, b, wa, wb, sa, sb, zu, alpha, beta) {
    if (sa && a >= 66) return sieg(zu, sb, b);
    if (!ich) return zu === 0 ? 1 : zu === 1 ? -zuStrafe : zuStrafe;
    let best = -4;
    for (let m = ich; m;) {
      const k = 31 - Math.clz32(m);
      m &= ~(1 << k);
      const an = R.ansageWert(ich, k, trumpf);
      let na = a, nwa = wa;
      if (an) { if (sa) na += an; else nwa += an; }
      const v = sa && na >= 66 ? sieg(zu, sb, b)
        : zugeben(ich & ~(1 << k), er, k, na, b, nwa, wb, sa, sb, zu, Math.max(alpha, best), beta);
      if (v > best) best = v;
      if (best >= beta) break;
    }
    return best;
  }

  function zugeben(ich, er, k, a, b, wa, wb, sa, sb, zu, alpha, beta) {
    let best = 4;
    const fk = farbe(k), wk = WERT[k % 5];
    for (let m = R.antworten(er, k, trumpf); m;) {
      const d = 31 - Math.clz32(m & -m);
      m &= m - 1;
      const fd = farbe(d), augen = wk + WERT[d % 5];
      const ersticht = fd === fk ? d > k : fd === trumpf;
      const rest = er & ~(1 << d);
      const v = ersticht
        ? -ausspielen(rest, ich, b + augen + wb, a, 0, wa, sb + 1, sa, -zu, -Math.min(beta, best), -alpha)
        : ausspielen(ich, rest, a + augen + wa, b, 0, wb, sa + 1, sb, zu, alpha, Math.min(beta, best));
      if (v < best) best = v;
      if (best <= alpha) break;
    }
    return best;
  }

  // Exakter Wert eines Stands mit Farbzwang aus Sicht von Spieler p.
  function endwert(z, p) {
    trumpf = z.trumpf; zuWert = z.zuWert; zuStrafe = z.zuStrafe;
    const i = z.am, j = 1 - i;
    const zu = z.zu < 0 ? 0 : z.zu === i ? 1 : -1;
    const v = z.tisch < 0
      ? ausspielen(z.hand[i], z.hand[j], z.augen[i], z.augen[j], z.warte[i], z.warte[j], z.stiche[i], z.stiche[j], zu, -4, 4)
      : zugeben(z.hand[i], z.hand[j], z.tisch, z.augen[i], z.augen[j], z.warte[i], z.warte[j], z.stiche[i], z.stiche[j], zu, -4, 4);
    return i === p ? v : -v;
  }

  /* ---- Faustregeln: spielen die Partien in der Vorschau weiter und steuern den leichteren Gegner ---- */

  // Kann aus diesem König oder dieser Dame noch ein Zwanziger werden?
  function paarMoeglich(z, p, k) {
    const r = rang(k);
    if (r !== 1 && r !== 2) return false;
    const partner = r === 1 ? k + 1 : k - 1;
    return !((z.gespielt >> partner) & 1) && z.tisch !== partner && !((z.bekannt[1 - p] >> partner) & 1);
  }

  function behaltewert(z, p, k) {
    if (R.ansageWert(z.hand[p], k, z.trumpf)) return 18;
    const paar = paarMoeglich(z, p, k) ? 3 : 0;
    if (farbe(k) === z.trumpf) return 8 + rang(k) * 1.5 + paar;
    return rang(k) === 4 ? 9 : rang(k) === 3 ? 3 : paar;
  }

  function faustAusspielen(z) {
    const p = z.am;
    let ansage = -1;
    for (const k of liste(z.hand[p])) {
      const a = R.ansageWert(z.hand[p], k, z.trumpf);
      if (a === 40) return k;
      if (a && ansage < 0) ansage = k;
    }
    if (ansage >= 0) return ansage;
    let best = -1, kosten = 99;
    for (const k of liste(z.hand[p])) {
      const c = wert(k) + behaltewert(z, p, k);
      if (c < kosten) { kosten = c; best = k; }
    }
    return best;
  }

  function faustZugeben(z) {
    const p = 1 - z.am, erste = z.tisch;
    let best = -1, nutzen = -999;
    for (const k of liste(R.erlaubt(z))) {
      const augen = wert(k) + wert(erste);
      const sticht = R.sticht(k, erste, z.trumpf);
      let n = (sticht ? augen : -augen) - behaltewert(z, p, k);
      if (sticht && z.augen[p] + z.warte[p] + augen >= 66) n += 500;
      if (n > nutzen) { nutzen = n; best = k; }
    }
    return best;
  }

  // Zudrehen, wenn sichere Stiche und Ansagen ungefähr bis 66 reichen.
  function faustZudrehen(z) {
    const p = z.am, hand = z.hand[p];
    const fremd = 0xfffff & ~hand & ~z.gespielt & ~(1 << z.offen);
    let summe = z.augen[p] + z.warte[p], truempfe = 0;
    for (let k = z.trumpf * 5 + 4; k >= z.trumpf * 5; k--) {
      if ((fremd >> k) & 1) break;
      if ((hand >> k) & 1) { summe += wert(k) + 3; truempfe++; }
    }
    for (const k of liste(hand)) {
      if (rang(k) === 4 && farbe(k) !== z.trumpf) summe += 14;
      if (rang(k) === 3 && farbe(k) !== z.trumpf && !((fremd >> (k + 1)) & 1)) summe += 12;
      if (rang(k) === 1) summe += R.ansageWert(hand, k, z.trumpf);
    }
    return truempfe >= 1 && summe >= 66;
  }

  // Spielt einen Stand mit bekannten Karten zu Ende und gibt die Punkte für p zurück.
  function weiterspielen(z, p) {
    for (;;) {
      if (R.streng(z)) return endwert(z, p);
      if (z.tisch < 0) {
        const am = z.am, vz = am === p ? 1 : -1;
        if (R.hat66(z, am)) return vz * R.siegWert(z, am);
        if (R.kannTauschen(z)) R.tauschen(z);
        if (R.kannZudrehen(z) && faustZudrehen(z)) { R.zudrehen(z); continue; }
        R.zug(z, faustAusspielen(z));
        if (R.hat66(z, am)) return vz * R.siegWert(z, am);
      } else {
        R.zug(z, faustZugeben(z));
      }
    }
  }

  // Verteilt die für p unsichtbaren Karten zufällig, passend zu allem, was p weiß.
  function verteilen(z, p, zufall) {
    const w = R.kopie(z), g = 1 - p;
    const talonOffen = z.talon.length > 0;
    let unsichtbar = 0xfffff & ~z.hand[p] & ~z.gespielt & ~z.bekannt[g];
    if (z.tisch >= 0) unsichtbar &= ~(1 << z.tisch);
    if (talonOffen) unsichtbar &= ~(1 << z.offen);
    const karten = R.mischen(liste(unsichtbar), zufall);
    let hand = z.bekannt[g];
    for (let fehlen = liste(z.hand[g]).length - liste(hand).length; fehlen > 0; fehlen--) hand |= 1 << karten.pop();
    w.hand[g] = hand;
    w.talon = talonOffen ? [...karten, z.offen] : [];
    return w;
  }

  /* Bewertet alle Züge von p. Jeder Zug wird in denselben Verteilungen geprüft, dadurch sind die Zahlen gut vergleichbar.
     Ergebnis, bester Zug zuerst: { k, zu, punkte (Schnitt), sieg (0..1), werte } */
  function bewerten(z, p, { ms = 500, welten = 160, zufall = Math.random } = {}) {
    const zuege = [];
    for (const k of liste(R.erlaubt(z))) {
      zuege.push({ k, zu: false, werte: [] });
      if (R.kannZudrehen(z)) zuege.push({ k, zu: true, werte: [] });
    }
    const ende = Date.now() + ms;
    const allesBekannt = z.talon.length === 0;
    for (let n = 0; n < (allesBekannt ? 1 : welten); n++) {
      if (n >= 12 && Date.now() > ende) break;
      const welt = verteilen(z, p, zufall);
      for (const zug of zuege) {
        const w = R.kopie(welt);
        if (zug.zu) R.zudrehen(w);
        const allein = w.tisch < 0;
        R.zug(w, zug.k);
        zug.werte.push(allein && R.hat66(w, p) ? R.siegWert(w, p) : weiterspielen(w, p));
      }
    }
    for (const zug of zuege) {
      zug.punkte = zug.werte.reduce((s, v) => s + v, 0) / zug.werte.length;
      zug.sieg = zug.werte.filter(v => v > 0).length / zug.werte.length;
    }
    return zuege.sort((a, b) => b.punkte - a.punkte || b.sieg - a.sieg);
  }

  // Abstand zweier Züge in Punkten; "sicher" heißt: nicht bloß Zufall der Stichprobe.
  function abstand(besser, zug) {
    const d = besser.werte.map((v, i) => v - zug.werte[i]);
    const m = d.reduce((s, v) => s + v, 0) / d.length;
    if (d.length === 1) return { punkte: m, sicher: m > 0 };
    const streuung = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / (d.length - 1) / d.length);
    return { punkte: m, sicher: m > 2 * streuung };
  }

  // Zug des Computers. staerke: 'leicht' | 'mittel' | 'stark'
  function gegnerZug(z, staerke, optionen = {}) {
    const zufall = optionen.zufall || Math.random;
    const w = R.kopie(z), p = R.dran(w);
    const tauschen = R.kannTauschen(w);
    if (tauschen) R.tauschen(w);
    if (staerke === 'stark' || (staerke === 'mittel' && R.streng(w))) {
      const b = bewerten(w, p, staerke === 'stark' ? optionen : { ...optionen, welten: 12 })[0];
      return { tauschen, zudrehen: b.zu, k: b.k };
    }
    if (staerke === 'leicht' && zufall() < 0.35) {
      const l = liste(R.erlaubt(w));
      return { tauschen, zudrehen: false, k: l[Math.floor(zufall() * l.length)] };
    }
    const zu = staerke === 'mittel' && R.kannZudrehen(w) && faustZudrehen(w);
    if (zu) {
      R.zudrehen(w);
      return { tauschen, zudrehen: true, k: bewerten(w, p, { ...optionen, welten: 12 })[0].k };
    }
    return { tauschen, zudrehen: false, k: w.tisch < 0 ? faustAusspielen(w) : faustZugeben(w) };
  }

  /* ---- Aufgaben für die Übungen ---- */

  // Spielt ein zufälliges Spiel mit den Faustregeln, bis halt(z) zutrifft; null, wenn es vorher endet.
  function vorspielen(halt, zufall) {
    const z = R.neuesSpiel(zufall() < 0.5 ? 0 : 1, zufall);
    while (!R.fertig(z)) {
      if (z.tisch < 0) {
        if (R.hat66(z, z.am)) return null;
        if (R.kannTauschen(z)) R.tauschen(z);
        if (halt(z)) return z;
        R.zug(z, R.streng(z) ? R.liste(z.hand[z.am])[0] : faustAusspielen(z));
        if (R.hat66(z, z.am)) return null;
      } else R.zug(z, faustZugeben(z));
    }
    return null;
  }

  // Stand, in dem Zudrehen klar richtig oder klar falsch ist.
  function aufgabeZudrehen(zufall = Math.random) {
    const wunsch = zufall() < 0.5;
    let ersatz = null;
    const ende = Date.now() + 6000;
    while (Date.now() < ende || !ersatz) {
      const nach = Math.floor(zufall() * 4);
      const z = vorspielen(s => s.am === 0 && s.verlauf.length >= nach && R.kannZudrehen(s), zufall);
      if (!z) continue;
      const grob = bewerten(z, 0, { welten: 14, ms: 9999, zufall });
      const vorab = grob.find(b => b.zu).punkte - grob.find(b => !b.zu).punkte;
      // Zu eindeutige Nein-Fälle sind langweilig: Zudrehen soll wenigstens verlockend aussehen.
      if (Math.abs(vorab) < 0.4 || (vorab < 0 && grob.find(b => b.zu).sieg < 0.15)) continue;
      const b = bewerten(z, 0, { welten: 120, ms: 9999, zufall });
      const zu = b.find(x => x.zu), offen = b.find(x => !x.zu);
      const a = zu.punkte >= offen.punkte ? abstand(zu, offen) : abstand(offen, zu);
      if (a.punkte < 0.4 || !a.sicher) continue;
      const aufgabe = { z, richtig: zu.punkte > offen.punkte, zu: ohneWerte(zu), offen: ohneWerte(offen) };
      if (aufgabe.richtig === wunsch) return aufgabe;
      ersatz = aufgabe;
    }
    return ersatz;
  }

  // Talon ist weg, du spielst aus und genau eine Karte gewinnt.
  function aufgabeEndspiel(karten, zufall = Math.random) {
    for (;;) {
      const z = vorspielen(s => s.am === 0 && s.talon.length === 0 && R.liste(s.hand[0]).length === karten, zufall);
      if (!z) continue;
      const b = bewerten(z, 0, { zufall });
      if (b.filter(x => x.punkte > 0).length === 1) return { z, zuege: b.map(ohneWerte), linie: linie(z, b[0].k) };
    }
  }

  // Beste Fortsetzung ab der ersten Karte, beide spielen fehlerfrei.
  function linie(z, k) {
    const w = R.kopie(z);
    w.verlauf = [];
    R.zug(w, k);
    while (!R.fertig(w) && !R.hat66(w, w.am)) R.zug(w, bewerten(w, R.dran(w))[0].k);
    const offen = w.tisch >= 0 ? { erste: w.tisch, ansage: w.ansage } : null;
    return { stiche: w.verlauf, offen, augen: w.augen, ausgemeldet: R.hat66(w, w.am) };
  }

  const ohneWerte = ({ k, zu, punkte, sieg }) => ({ k, zu, punkte, sieg });

  return { endwert, bewerten, abstand, gegnerZug, vorspielen, aufgabeZudrehen, aufgabeEndspiel, faustAusspielen, faustZugeben, paarMoeglich };
})();
if (typeof module !== 'undefined') module.exports = D;
