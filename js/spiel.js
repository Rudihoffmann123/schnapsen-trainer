/* Der Spieltisch: Ablauf eines Bummerls gegen den Computer. Spieler 0 bist du, 1 ist der Computer. */
const Spiel = (() => {
  const { daten, speichern } = App;
  const PAUSE = { gegner: 750, stich: 1300 };
  let S = null;            // laufende Partie, wird in daten.partie gespeichert
  let feld = null;         // DOM-Element der Ansicht
  let uhr = 0;             // laufender Zeitgeber
  let gelegt = -1;         // zweite Karte des Stichs, solange er noch am Tisch liegt
  let analyse = null;      // Bewertung aller Züge für deinen aktuellen Stand
  let zudrehenFragen = false;
  let zugedreht = false;   // du hast vor dieser Karte zugedreht
  let ansagePause = false; // nach deiner Ansage auf „Ausmelden“ oder „Weiter“ warten

  const selbstZaehlen = () => daten.einst.augen === 'selbst';

  function neuePartie() {
    S = { stand: [7, 7], z: R.neuesSpiel(1), ende: null, meldung: '', urteil: null, fehler: [] };
    S.meldung = 'Du spielst aus.';
  }

  function zeigen(element) {
    feld = element;
    S = daten.partie;
    if (!S) neuePartie();
    gelegt = -1;
    analyse = null;
    zudrehenFragen = zugedreht = false;
    ansagePause = !S.ende && S.z.tisch >= 0 && S.z.am === 0 && S.z.ansage > 0 && selbstZaehlen();
    feld.onclick = klick;
    document.getElementById('dialog').onclick = dialogKlick;
    weiter();
  }

  function anhalten() {
    clearTimeout(uhr);
    if (feld) feld.onclick = null;
    feld = null;
  }

  const spaeter = (tun, ms) => { clearTimeout(uhr); uhr = setTimeout(tun, ms); };

  /* ---- Ablauf ---- */
  function weiter() {
    if (S.ende) { malen(); return endeZeigen(); }
    const z = S.z, p = R.dran(z);
    if (z.tisch < 0 && R.hat66(z, p) && (p === 1 || !selbstZaehlen())) return beenden(R.ausmelden(z, p));
    if (R.fertig(z)) return beenden(R.abschluss(z));
    daten.partie = S;
    speichern();
    malen();
    if (ansagePause) return;
    if (p === 1) spaeter(gegnerZieht, PAUSE.gegner);
    else spaeter(rechnen, 60);
  }

  function rechnen() {
    if (!analyse) analyse = D.bewerten(S.z, 0, { ms: 250, welten: 250 });
    return analyse;
  }

  function gegnerZieht() {
    const z = S.z;
    const zug = D.gegnerZug(z, daten.einst.gegner, { ms: 250, welten: 250 });
    const text = [];
    if (zug.tauschen) { const karte = K.name(z.offen); R.tauschen(z); text.push(`Der Gegner tauscht und nimmt ${karte}.`); }
    if (zug.zudrehen) { R.zudrehen(z); text.push('Der Gegner dreht zu. Jetzt gilt Farb- und Stichzwang.'); }
    S.meldung = text.join(' ');
    legen(zug.k);
  }

  function legen(k) {
    const z = S.z, p = R.dran(z);
    if (z.tisch < 0) {
      R.zug(z, k);
      if (z.ansage) S.meldung += ` ${p ? 'Der Gegner sagt' : 'Du sagst'} ${z.ansage} an.`;
      else if (p === 1 && !S.meldung) S.meldung = 'Du gibst zu.';
      if (R.hat66(z, p) && (p === 1 || !selbstZaehlen())) return beenden(R.ausmelden(z, p));
      ansagePause = p === 0 && z.ansage > 0 && selbstZaehlen();
      return weiter();
    }
    const gewinner = R.sticht(k, z.tisch, z.trumpf) ? p : z.am;
    const augen = R.wert(k) + R.wert(z.tisch);
    S.meldung = (gewinner === 0 ? 'Dein Stich' : 'Stich für den Gegner') + (selbstZaehlen() ? '.' : `, ${augen} Augen.`);
    gelegt = k;
    malen();
    spaeter(() => {
      R.zug(z, k);
      gelegt = -1;
      weiter();
    }, PAUSE.stich);
  }

  function spielen(k) {
    const z = S.z;
    if (gelegt >= 0 || ansagePause || S.ende || R.dran(z) !== 0) return;
    if (!((R.erlaubt(z) >> k) & 1)) {
      S.meldung = verbotText(z);
      return malen();
    }
    clearTimeout(uhr);
    urteilen(k);
    analyse = null;
    zudrehenFragen = zugedreht = false;
    S.meldung = '';
    legen(k);
  }

  function verbotText(z) {
    const f = R.farbe(z.tisch);
    if (!(z.hand[0] & R.farbMaske(f))) return `${K.farbName(f)} hast du nicht, also musst du Trumpf geben.`;
    return `Du musst ${K.farbName(f)} bedienen, und zwar höher, wenn es geht.`;
  }

  // Nach dem Zudrehen wird mit den Zügen vor dem Zudrehen verglichen, sonst bliebe zu frühes Zudrehen unbemerkt.
  function urteilen(k) {
    const vorher = zugedreht || S.z;
    const u = Coach.urteil(vorher, rechnen(), { k, zu: !!zugedreht });
    daten.stat.zuege++;
    if (u.art === 'gut') daten.stat.gute++;
    else S.fehler.push({ k, text: u.text });
    S.urteil = daten.einst.coach === 'an' ? u : null;
  }

  function beenden(ergebnis) {
    const { sieger, punkte } = ergebnis;
    clearTimeout(uhr);
    ansagePause = false;
    S.stand[sieger] = Math.max(0, S.stand[sieger] - punkte);
    S.ende = ergebnis;
    daten.stat.spiele++;
    if (sieger === 0) daten.stat.siege++;
    if (S.stand[sieger] === 0) daten.stat.bummerl[sieger] += S.stand[1 - sieger] === 7 ? 2 : 1;
    daten.partie = S;
    speichern();
    malen();
    spaeter(endeZeigen, 900);
  }

  function naechstesSpiel() {
    const geber = 1 - S.z.geber;
    if (S.stand.includes(0)) S.stand = [7, 7];
    S = { stand: S.stand, z: R.neuesSpiel(geber), ende: null, urteil: null, fehler: [], meldung: geber ? 'Du spielst aus.' : 'Der Gegner spielt aus.' };
    analyse = null;
    App.dialogZu();
    weiter();
  }

  /* ---- Eingaben ---- */
  function klick(e) {
    const ziel = e.target.closest('[data-karte],[data-tun]');
    if (!ziel) return;
    if (ziel.dataset.karte) return spielen(+ziel.dataset.karte);
    TUN[ziel.dataset.tun]();
  }
  function dialogKlick(e) {
    const ziel = e.target.closest('[data-tun]');
    if (ziel) TUN[ziel.dataset.tun]();
  }

  const TUN = {
    tipp() { App.dialogAuf(Coach.tippHtml(S.z, zugedreht ? D.bewerten(S.z, 0, { ms: 250 }) : rechnen()) + '<button class="knopf haupt" data-tun="schliessen">Passt</button>'); },
    schliessen() { App.dialogZu(); },
    tauschen() {
      const karte = K.name(S.z.offen);
      R.tauschen(S.z);
      analyse = null;
      zudrehenFragen = false;
      S.meldung = `Getauscht: ${karte} gehört dir.`;
      weiter();
    },
    zudrehen() {
      if (!zudrehenFragen) {
        zudrehenFragen = true;
        S.meldung = 'Noch einmal tippen, dann ist der Talon zu.';
        return malen();
      }
      rechnen();
      zugedreht = R.kopie(S.z);
      R.zudrehen(S.z);
      zudrehenFragen = false;
      S.meldung = 'Zugedreht. Spiel aus, du brauchst 66.';
      malen();
    },
    ausmelden() { beenden(R.ausmelden(S.z, 0)); },
    weiter() { ansagePause = false; weiter(); },
    naechstes: naechstesSpiel,
    ansehen() { App.dialogZu(); },
    ende: endeZeigen,
  };

  /* ---- Anzeige ---- */
  function malen() {
    if (!feld) return;
    const z = S.z, dran = !S.ende && gelegt < 0 && !ansagePause && R.dran(z) === 0;
    const erlaubt = dran ? R.erlaubt(z) : 0;
    const legtDu = gelegt >= 0 && R.dran(z) === 0;
    const meine = z.hand[0] & ~(legtDu ? 1 << gelegt : 0);
    const seine = R.liste(z.hand[1]).length - (gelegt >= 0 && !legtDu ? 1 : 0);
    const zahl = p => `${z.stiche[p]} ${z.stiche[p] === 1 ? 'Stich' : 'Stiche'}` + (selbstZaehlen() && !S.ende ? '' : `, <b>${z.augen[p]}</b> Augen` + (z.warte[p] ? ` (+${z.warte[p]} mit Stich)` : ''));
    feld.innerHTML = `
      <div class="tisch">
        <header class="tafel"><a class="zurueck" href="#start" aria-label="Zurück zur Startseite">‹</a>
          <span class="stand">Du <b>${S.stand[0]}</b></span><span class="stand">Gegner <b>${S.stand[1]}</b></span></header>
        <div class="gegner"><div class="verdeckt">${`<span>${K.ruecken()}</span>`.repeat(seine)}</div><p>Gegner: ${zahl(1)}</p></div>
        <div class="mitte">${talonHtml(z)}<div class="stich">${stichHtml(z)}</div></div>
        <div class="meldung" aria-live="polite"><p>${S.meldung || (dran ? (z.tisch < 0 ? 'Du spielst aus.' : 'Du gibst zu.') : '')}</p>
          ${S.urteil ? `<p class="urteil ${S.urteil.art}">${S.urteil.kurz || S.urteil.text}</p>` : ''}</div>
        <div class="knoepfe">${knoepfeHtml(z, dran)}</div>
        <p class="meine">Du: ${zahl(0)}</p>
        <div class="hand">${K.sortiert(meine, z.trumpf).map(k =>
          `<button class="karte${dran && !((erlaubt >> k) & 1) ? ' gesperrt' : ''}" data-karte="${k}">${K.bild(k)}</button>`).join('')}</div>
      </div>`;
  }

  function talonHtml(z) {
    const f = `<p class="trumpf">Trumpf ${K.farbBild(z.trumpf)}</p>`;
    if (!z.talon.length) return `<div class="talon leer">${f}</div>`;
    const zu = z.zu >= 0;
    const text = zu ? `Zu, von ${z.zu === 0 ? 'dir' : 'ihm'}` : `${z.talon.length} Karten`;
    return `<div class="talon${zu ? ' zu' : ''}"><div class="stapel"><span class="offen">${zu ? K.ruecken() : K.bild(z.offen)}</span>
      ${z.talon.length > 1 ? `<span class="pack">${K.ruecken()}</span>` : ''}</div>${f}<p class="rest">${text}</p></div>`;
  }

  function stichHtml(z) {
    if (z.tisch < 0) return '';
    const lage = (k, p) => `<span class="${p === 0 ? 'von-mir' : 'von-ihm'}">${K.bild(k)}</span>`;
    const paar = z.ansage ? `<span class="ansage">${z.ansage}</span>` : '';
    return lage(z.tisch, z.am) + (gelegt >= 0 ? lage(gelegt, 1 - z.am) : '') + paar;
  }

  function knoepfeHtml(z, dran) {
    const knopf = (tun, text, art = '') => `<button class="knopf ${art}" data-tun="${tun}">${text}</button>`;
    if (S.ende) return knopf('ende', 'Ergebnis', 'haupt');
    if (ansagePause) return knopf('ausmelden', 'Ausmelden') + knopf('weiter', 'Weiter', 'haupt');
    if (!dran) return '';
    return knopf('tipp', 'Tipp') +
      (R.kannTauschen(z) ? knopf('tauschen', 'Tauschen', 'haupt') : '') +
      (R.kannZudrehen(z) ? knopf('zudrehen', zudrehenFragen ? 'Wirklich?' : 'Zudrehen', zudrehenFragen ? 'warnung' : '') : '') +
      (z.tisch < 0 && selbstZaehlen() ? knopf('ausmelden', 'Ausmelden') : '');
  }

  function endeZeigen() {
    const { sieger, punkte, art } = S.ende, z = S.z, ich = sieger === 0;
    const wer = ich ? 'Du' : 'Der Gegner';
    const gruende = {
      ausgemeldet: `${wer} ${ich ? 'hast' : 'hat'} 66 und ${ich ? 'meldest' : 'meldet'} aus.`,
      falsch: `Du hast ausgemeldet, aber nur ${z.augen[0]} Augen gehabt.`,
      letzter: `${wer} ${ich ? 'machst' : 'macht'} den letzten Stich.`,
      verfehlt: `${ich ? 'Der Gegner hat' : 'Du hast'} zugedreht und 66 nicht erreicht.`,
    };
    const bummerl = S.stand[sieger] === 0;
    const schneider = bummerl && S.stand[1 - sieger] === 7;
    App.dialogAuf(`<h2>${ich ? 'Gewonnen' : 'Verloren'}: ${punkte} ${punkte === 1 ? 'Punkt' : 'Punkte'}</h2>
      <p>${gruende[art]} Augen: du ${z.augen[0]}, Gegner ${z.augen[1]}.</p>
      ${bummerl ? `<p class="bummerl">${ich ? 'Das Bummerl gehört dir!' : 'Das Bummerl geht an den Gegner.'}${schneider ? ' Schneider, zählt doppelt.' : ''}</p>` : ''}
      <div class="tafel gross"><span class="stand">Du <b>${S.stand[0]}</b></span><span class="stand">Gegner <b>${S.stand[1]}</b></span></div>
      ${S.fehler.length ? `<h3>Das wäre besser gegangen</h3><ul class="fehler">${S.fehler.map(f =>
        `<li><span class="mini">${K.bild(f.k)}</span><span>${f.text}</span></li>`).join('')}</ul>` : '<p>Keine Fehler in diesem Spiel.</p>'}
      <button class="knopf haupt" data-tun="naechstes">${bummerl ? 'Neues Bummerl' : 'Nächstes Spiel'}</button>`);
  }

  return { zeigen, anhalten };
})();
