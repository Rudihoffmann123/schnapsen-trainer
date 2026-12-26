/* Der Spieltisch: Ablauf eines Bummerls gegen den Computer. Spieler 0 bist du, 1 ist der Computer. */
const Spiel = (() => {
  const { daten, speichern } = App;
  const PAUSE = { gegner: 800, stich: 1250, einsammeln: 400, ansage: 1300, zeigen: 1000 };
  let S = null;            // laufende Partie, wird in daten.partie gespeichert
  let feld = null;         // DOM-Element der Ansicht
  let uhr = 0;             // laufender Zeitgeber
  let gelegt = -1;         // zweite Karte des Stichs, solange er noch am Tisch liegt
  let analyse = null;      // Bewertung aller Züge für deinen aktuellen Stand
  let zudrehenFragen = false;
  let zuKarte = '';        // Bild der Trumpfkarte, die beim Zudrehen umgedreht wird
  let zugedreht = false;   // du hast vor dieser Karte zugedreht
  let verzug = 0;          // Wartezeit, bis Geben oder Ansage fertig gezeigt sind
  let ansagePause = false; // nach deiner Ansage auf „Ausmelden“ oder „Weiter“ warten

  const selbstZaehlen = () => daten.einst.augen === 'selbst';
  const gegner = () => Bilder.GEGNER[daten.einst.gegner];
  const sagt = was => FX.spruch(gegner().sprueche[was], feld?.querySelector('.portrait'));

  const spielstand = (stand, notiz, geber) => ({ stand, notiz, z: R.neuesSpiel(geber), ende: null, neu: true, urteil: null, fehler: [], meldung: geber ? 'Du spielst aus.' : 'Der Gegner spielt aus.' });

  function neuePartie() {
    S = spielstand([7, 7], [[7], [7]], 1);
  }

  function zeigen(element) {
    feld = element;
    S = daten.partie;
    if (!S) neuePartie();
    S.notiz ||= S.stand.map(n => (n === 7 ? [7] : [7, n])); // Partien aus der ersten Fassung
    verzug = 0;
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
    if (p === 1) spaeter(gegnerZieht, PAUSE.gegner + verzug);
    else spaeter(rechnen, 450 + verzug);
    verzug = 0;
  }

  function rechnen() {
    if (!analyse) analyse = D.bewerten(S.z, 0, { ms: 250, welten: 250 });
    return analyse;
  }

  // Der Computer tauscht, dreht zu und spielt, jedes für sich sichtbar.
  function gegnerZieht() {
    const z = S.z;
    const zug = D.gegnerZug(z, daten.einst.gegner, { ms: 250, welten: 250 });
    const schritte = [];
    S.meldung = '';
    if (zug.tauschen) schritte.push(() => {
      S.meldung = `Der Gegner tauscht und nimmt ${K.name(z.offen)}.`;
      R.tauschen(z);
      malen();
      App.ton('karte');
      sagt('tausch');
    });
    if (zug.zudrehen) schritte.push(() => {
      S.meldung = 'Der Gegner dreht zu. Jetzt gilt Farb- und Stichzwang.';
      zuKarte = K.bild(z.offen);
      R.zudrehen(z);
      malen();
      App.ton('abraeumen');
      sagt('zu');
    });
    const weiterMit = () => {
      const schritt = schritte.shift();
      if (!schritt) return legen(zug.k);
      schritt();
      spaeter(weiterMit, PAUSE.zeigen);
    };
    weiterMit();
  }

  function legen(k) {
    const z = S.z, p = R.dran(z);
    App.ton('karte', { links: p ? 0.2 : -0.2 });
    if (z.tisch < 0) {
      R.zug(z, k);
      const partner = z.ansage ? k + (R.rang(k) === 1 ? 1 : -1) : -1;
      if (z.ansage) {
        S.meldung += ` ${p ? 'Der Gegner sagt' : 'Du sagst'} ${z.ansage} an.`;
        verzug = PAUSE.ansage;
      } else if (p === 1 && !S.meldung) S.meldung = 'Du gibst zu.';
      ansagePause = p === 0 && z.ansage > 0 && selbstZaehlen();
      const wert = z.ansage;
      if (R.hat66(z, p) && (p === 1 || !selbstZaehlen())) beenden(R.ausmelden(z, p));
      else weiter();
      if (wert) ansageZeigen(p, k, partner, wert);
      return;
    }
    const gewinner = R.sticht(k, z.tisch, z.trumpf) ? p : z.am;
    const augen = R.wert(k) + R.wert(z.tisch);
    S.meldung = (gewinner === 0 ? 'Dein Stich' : 'Stich für den Gegner') + (selbstZaehlen() ? '.' : `, ${augen} Augen.`);
    gelegt = k;
    malen();
    spaeter(() => {
      FX.einsammeln(feld, gewinner, K.ruecken());
      App.ton('abraeumen');
      if (!selbstZaehlen()) FX.schweb('+' + augen, feld.querySelector(`[data-ort=haufen${gewinner}]`));
      spaeter(() => {
        R.zug(z, k);
        gelegt = -1;
        weiter();
      }, PAUSE.einsammeln);
    }, PAUSE.stich);
  }

  function ansageZeigen(p, k, partner, wert) {
    if (!feld) return;
    FX.ansage(feld, [K.bild(k), K.bild(partner)], wert);
    App.ton('richtig', { stufe: wert === 40 ? 6 : 2 });
    if (p === 1) sagt(wert);
  }

  function spielen(k) {
    const z = S.z;
    if (gelegt >= 0 || ansagePause || S.ende || R.dran(z) !== 0) return;
    if (!((R.erlaubt(z) >> k) & 1)) {
      S.meldung = verbotText(z);
      malen();
      return FX.ruck(feld.querySelector(`[data-id=k${k}]`));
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
    S.notiz[sieger].push(S.stand[sieger]);
    S.ende = ergebnis;
    daten.stat.spiele++;
    if (sieger === 0) daten.stat.siege++;
    if (S.stand[sieger] === 0) daten.stat.bummerl[sieger] += S.stand[1 - sieger] === 7 ? 2 : 1;
    daten.partie = S;
    speichern();
    malen();
    schlussbild(sieger === 0, S.stand[sieger] === 0);
    spaeter(endeZeigen, 1900);
  }

  function schlussbild(ich, bummerl) {
    if (!feld) return;
    FX.stempel(ich ? (bummerl ? 'Bummerl!' : 'Gewonnen') : 'Verloren', ich ? 'sieg' : 'pech', feld);
    App.ton(ich ? (bummerl ? 'level' : 'gewinn') : 'verloren');
    if (ich) FX.regen(K.alleZeichen(), bummerl ? 60 : 28);
    sagt(ich ? 'pech' : 'sieg');
  }

  function naechstesSpiel() {
    const geber = 1 - S.z.geber, vorbei = S.stand.includes(0);
    S = spielstand(vorbei ? [7, 7] : S.stand, vorbei ? [[7], [7]] : S.notiz, geber);
    analyse = null;
    App.dialogZu();
    FX.leeren();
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
      App.ton('karte');
      weiter();
    },
    zudrehen() {
      if (!zudrehenFragen) {
        zudrehenFragen = true;
        S.meldung = 'Noch einmal tippen, dann ist der Talon zu.';
        App.ton('klick');
        return malen();
      }
      rechnen();
      zugedreht = R.kopie(S.z);
      zuKarte = K.bild(S.z.offen);
      R.zudrehen(S.z);
      App.ton('abraeumen');
      zudrehenFragen = false;
      S.meldung = 'Zugedreht. Spiel aus, du brauchst 66.';
      malen();
    },
    ausmelden() { beenden(R.ausmelden(S.z, 0)); },
    weiter() { ansagePause = false; weiter(); },
    naechstes: naechstesSpiel,
    ansehen() { App.dialogZu(); },
    ende: endeZeigen,
    ton() {
      daten.einst.ton = daten.einst.ton === 'an' ? 'aus' : 'an';
      speichern();
      App.ton('klick');
      malen();
    },
  };

  /* ---- Anzeige ---- */
  // Zeichnet den Tisch neu und lässt dann alles, was den Platz gewechselt hat, dorthin fliegen.
  function malen() {
    if (!feld) return;
    const z = S.z, dran = !S.ende && gelegt < 0 && !ansagePause && R.dran(z) === 0;
    const erlaubt = dran ? R.erlaubt(z) : 0;
    const legtDu = gelegt >= 0 && R.dran(z) === 0;
    const meine = z.hand[0] & ~(legtDu ? 1 << gelegt : 0);
    const vorher = FX.merken(feld);
    feld.innerHTML = `
      <div class="tisch">
        <header class="tafel"><a class="zurueck" href="#start" aria-label="Zurück zur Startseite">‹</a>${tafelHtml(2)}
          <button class="ton" data-tun="ton" aria-label="${daten.einst.ton === 'an' ? 'Ton ausschalten' : 'Ton einschalten'}">${Bilder.lautsprecher(daten.einst.ton === 'an')}</button></header>
        <div class="platz gegner"><span class="portrait${!S.ende && R.dran(z) === 1 && gelegt < 0 ? ' denkt' : ''}">${Bilder.gegner(daten.einst.gegner, !S.ende ? 'ruhig' : S.ende.sieger === 0 ? 'grantig' : 'froh')}</span>
          <p><b>${gegner().name}</b>${standText(z, 1)}</p>${gegnerHand(z, legtDu)}${haufenHtml(z, 1)}</div>
        <div class="mitte">${talonHtml(z)}<div class="stich">${stichHtml(z)}</div></div>
        <div class="meldung" aria-live="polite"><p>${S.meldung || (dran ? (z.tisch < 0 ? 'Du spielst aus.' : 'Du gibst zu.') : '')}</p>
          ${S.urteil ? `<p class="urteil ${S.urteil.art}">${S.urteil.kurz || S.urteil.text}</p>` : ''}</div>
        <div class="knoepfe">${knoepfeHtml(z, dran)}</div>
        <div class="platz ich"><p><b>Du</b>${standText(z, 0)}</p>${haufenHtml(z, 0)}</div>
        <div class="hand${dran ? ' dran' : ''}">${K.sortiert(meine, z.trumpf).map(k =>
          `<button class="karte${dran && !((erlaubt >> k) & 1) ? ' gesperrt' : ''}" data-karte="${k}" data-id="k${k}">${K.bild(k)}</button>`).join('')}</div>
      </div>`;
    if (S.neu) {
      S.neu = false;
      verzug = FX.geben(feld, z.am, K.ruecken(), spaet => App.ton('karte', { spaeter: spaet }));
    } else FX.nachziehen(feld, vorher, { ruecken: K.ruecken(), zieht: z.am, zuKarte });
  }

  // Kreidetafel: der alte Stand wird durchgestrichen, der neue daneben geschrieben.
  function tafelHtml(wieviele) {
    const zahlen = p => S.notiz[p].slice(-wieviele).map((n, i, l) => (i === l.length - 1 ? `<b>${n}</b>` : `<s>${n}</s>`)).join('');
    return `<span class="stand"><i>Du</i>${zahlen(0)}</span><span class="stand"><i>Gegner</i>${zahlen(1)}</span>`;
  }

  function standText(z, p) {
    if (selbstZaehlen() && !S.ende) return `<span>${z.stiche[p]} ${z.stiche[p] === 1 ? 'Stich' : 'Stiche'}</span>`;
    return `<span>${z.augen[p]} Augen${z.warte[p] ? ` (+${z.warte[p]})` : ''}</span>`;
  }

  // Am Ende werden die Karten des Gegners aufgedeckt.
  function gegnerHand(z, legtDu) {
    const anzahl = R.liste(z.hand[1]).length - (gelegt >= 0 && !legtDu ? 1 : 0);
    const karten = S.ende ? K.sortiert(z.hand[1], z.trumpf).map(k => ['k' + k, K.bild(k)]) : Array.from({ length: anzahl }, (_, i) => ['g' + i, K.ruecken()]);
    return `<div class="verdeckt${S.ende ? ' offenhand' : ''}" data-ort="gegner">${karten.map(([id, b]) => `<span data-id="${id}">${b}</span>`).join('')}</div>`;
  }

  const haufenHtml = (z, p) => `<div class="haufen" data-ort="haufen${p}" aria-label="${z.stiche[p]} Stiche">${`<span>${K.ruecken()}</span>`.repeat(Math.min(5, z.stiche[p]))}</div>`;

  function talonHtml(z) {
    const f = `<p class="trumpf">Trumpf ${K.farbBild(z.trumpf)}</p>`;
    if (!z.talon.length) return `<div class="talon leer"><div class="stapel" data-ort="talon"></div>${f}</div>`;
    const zu = z.zu >= 0;
    const text = zu ? (z.zu === 0 ? 'Du hast zugedreht' : 'Gegner hat zugedreht') : `${z.talon.length} Karten`;
    const lagen = Math.min(4, Math.ceil((z.talon.length - 1) / 2));
    return `<div class="talon${zu ? ' zu' : ''}"><div class="stapel"><span class="offen" data-id="${zu ? 'zu' : 'k' + z.offen}">${zu ? K.ruecken() : K.bild(z.offen)}</span>
      <div class="pack" data-ort="talon">${`<span>${K.ruecken()}</span>`.repeat(lagen)}</div></div>${f}<p class="rest">${text}</p></div>`;
  }

  function stichHtml(z) {
    if (z.tisch < 0) return '';
    const lage = (k, p) => `<span class="${p === 0 ? 'von-mir' : 'von-ihm'}" data-id="k${k}" style="rotate:${(k * 37) % 13 - 6}deg">${K.bild(k)}</span>`;
    return lage(z.tisch, z.am) + (gelegt >= 0 ? lage(gelegt, 1 - z.am) : '');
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
    App.dialogAuf(`<div class="schlusskopf">${Bilder.gegner(daten.einst.gegner, ich ? 'grantig' : 'froh')}<h2>${ich ? 'Gewonnen' : 'Verloren'}: ${punkte} ${punkte === 1 ? 'Punkt' : 'Punkte'}</h2></div>
      <p>${gruende[art]} Augen: du ${z.augen[0]}, Gegner ${z.augen[1]}.</p>
      ${bummerl ? `<p class="bummerl">${ich ? 'Das Bummerl gehört dir!' : 'Das Bummerl geht an den Gegner.'}${schneider ? ' Schneider, zählt doppelt.' : ''}</p>` : ''}
      <div class="tafel gross">${tafelHtml(9)}</div>
      ${S.fehler.length ? `<h3>Das wäre besser gegangen</h3><ul class="fehler">${S.fehler.map(f =>
        `<li><span class="mini">${K.bild(f.k)}</span><span>${f.text}</span></li>`).join('')}</ul>` : '<p>Keine Fehler in diesem Spiel.</p>'}
      <button class="knopf haupt" data-tun="naechstes">${bummerl ? 'Neues Bummerl' : 'Nächstes Spiel'}</button>`);
  }

  return { zeigen, anhalten };
})();
