/* Der Spieltisch: Ablauf eines Bummerls gegen den Computer. Spieler 0 bist du, 1 ist der Computer. */
const Spiel = (() => {
  const { daten, speichern } = App;
  const PAUSE = { gegner: 800, stich: 1250, einsammeln: 480, ansage: 1300, zeigen: 1000 };
  let S = null;            // laufende Partie, wird in daten.partie gespeichert
  let feld = null;         // DOM-Element der Ansicht
  let uhr = 0;             // laufender Zeitgeber
  let gelegt = -1;         // zweite Karte des Stichs, solange er noch am Tisch liegt
  let analyse = null;      // Versprechen auf die Bewertung aller Züge für deinen aktuellen Stand
  let lauf = 0;            // zählt hoch, sobald alte Hintergrund-Ergebnisse nicht mehr gelten
  let griff = null;        // Karte, die gerade mit dem Finger gezogen wird
  let zuletztGezogen = 0;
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
    lauf++;
    feld.onclick = klick;
    feld.onpointerdown = greifen;
    feld.onpointermove = ziehen;
    feld.onpointerup = loslassen;
    feld.onpointercancel = loslassen;
    document.getElementById('dialog').onclick = dialogKlick;
    weiter();
  }

  function anhalten() {
    clearTimeout(uhr);
    lauf++;
    if (feld) feld.onclick = feld.onpointerdown = feld.onpointermove = feld.onpointerup = feld.onpointercancel = null;
    griff = null;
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
    // Gerechnet wird im Hintergrund, während die Karten noch fliegen.
    if (p === 1) {
      const zug = Denken.fragen('gegnerZug', R.kopie(z), daten.einst.gegner, { ms: 250, welten: 250 }), dieser = ++lauf;
      spaeter(async () => {
        const antwort = await zug;
        if (dieser === lauf) gegnerZieht(antwort);
      }, PAUSE.gegner + verzug);
    } else rechnen();
    verzug = 0;
  }

  function rechnen() {
    return analyse ||= Denken.fragen('bewerten', R.kopie(S.z), 0, { ms: 250, welten: 250 });
  }

  // Der Computer tauscht, dreht zu und spielt, jedes für sich sichtbar.
  function gegnerZieht(zug) {
    const z = S.z;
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
    if (p === 0) App.ruetteln(14);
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
    FX.siegkarte(feld?.querySelector(gewinner === 0 ? '.von-mir' : '.von-ihm'));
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
    App.ruetteln(wert === 40 ? [30, 60, 60] : 30);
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
  // Das Urteil kommt nach, sobald es ausgerechnet ist. Die Karte fliegt sofort.
  async function urteilen(k) {
    const partie = S, vorher = zugedreht || R.kopie(S.z), zu = !!zugedreht;
    const versprechen = rechnen();
    S.urteil = null;
    const u = Coach.urteil(vorher, await versprechen, { k, zu });
    daten.stat.zuege++;
    if (u.art === 'gut') daten.stat.gute++;
    else partie.fehler.push({ k, text: u.text });
    if (partie !== S) return;
    S.urteil = daten.einst.coach === 'an' ? u : null;
    const platz = feld?.querySelector('.meldung');
    if (platz && S.urteil) platz.innerHTML = platz.querySelector('p').outerHTML + urteilHtml();
  }
  const urteilHtml = () => (S.urteil ? `<p class="urteil ${S.urteil.art}">${S.urteil.kurz || S.urteil.text}</p>` : '');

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
    if (ich) FX.regen(K.alleZeichen(), bummerl ? 44 : 24);
    App.ruetteln(ich ? [40, 60, 40, 60, 90] : 120);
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
    if (ziel.dataset.karte) return performance.now() - zuletztGezogen > 120 && spielen(+ziel.dataset.karte);
    TUN[ziel.dataset.tun]();
  }
  // Karte mit dem Finger nehmen und hinaufziehen. Kurz antippen geht weiterhin.
  function greifen(e) {
    const el = e.target.closest('.hand.dran .karte');
    if (el && !griff && e.isPrimary && e.button === 0) griff = { el, x: e.clientX, y: e.clientY, weit: false };
  }
  function ziehen(e) {
    if (!griff || !e.isPrimary) return;
    const dx = e.clientX - griff.x, dy = e.clientY - griff.y, { el } = griff;
    if (!griff.weit && Math.hypot(dx, dy) < 9) return;
    if (!griff.weit) {
      griff.weit = true;
      griff.dreh = FX.lage(el).dreh;
      el.setPointerCapture(e.pointerId);
      el.classList.add('gezogen');
    }
    griff.hoch = dy < -55;
    el.style.translate = `${dx}px ${dy}px`;
    el.style.rotate = `${griff.dreh + Math.max(-14, Math.min(14, dx / 9))}deg`;
    el.classList.toggle('bereit', griff.hoch);
  }
  function loslassen(e) {
    if (!griff || !e.isPrimary) return;
    const { el, weit, hoch } = griff;
    griff = null;
    if (!weit) return;
    zuletztGezogen = performance.now();
    if (hoch && e.type === 'pointerup') return spielen(+el.dataset.karte);
    const von = FX.lage(el);
    el.classList.remove('gezogen', 'bereit');
    el.style.translate = el.style.rotate = '';
    el.style.rotate = el.dataset.dreh + 'deg';
    FX.flug(el, von, { bogen: 0, dauer: 260 });
  }

  function dialogKlick(e) {
    const ziel = e.target.closest('[data-tun]');
    if (ziel) TUN[ziel.dataset.tun]();
  }

  const TUN = {
    async tipp() {
      const stand = R.kopie(S.z), dieser = lauf;
      const zuege = await (zugedreht ? Denken.fragen('bewerten', stand, 0, { ms: 250 }) : rechnen());
      if (feld && dieser === lauf) App.dialogAuf(Coach.tippHtml(stand, zuege) + '<button class="knopf haupt" data-tun="schliessen">Passt</button>');
    },
    schliessen() { App.dialogZu(); },
    tauschen() {
      App.ruetteln(20);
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
      App.ruetteln([25, 40, 45]);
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
    griff = null;
    feld.innerHTML = `
      <div class="tisch">
        <header class="tafel"><a class="zurueck" href="#start" aria-label="Zurück zur Startseite">‹</a>${tafelHtml(2)}
          <button class="ton" data-tun="ton" aria-label="${daten.einst.ton === 'an' ? 'Ton ausschalten' : 'Ton einschalten'}">${Bilder.lautsprecher(daten.einst.ton === 'an')}</button></header>
        <div class="platz gegner"><span class="portrait${!S.ende && R.dran(z) === 1 && gelegt < 0 ? ' denkt' : ''}">${Bilder.gegner(daten.einst.gegner, !S.ende ? 'ruhig' : S.ende.sieger === 0 ? 'grantig' : 'froh')}</span>
          <p><b>${gegner().name}</b>${standText(z, 1)}</p>${gegnerHand(z, legtDu)}${haufenHtml(z, 1)}</div>
        <div class="mitte">${talonHtml(z)}<div class="stich">${stichHtml(z)}</div></div>
        <div class="meldung" aria-live="polite"><p>${S.meldung || (dran ? (z.tisch < 0 ? 'Du spielst aus.' : 'Du gibst zu.') : '')}</p>
          ${urteilHtml()}</div>
        <div class="knoepfe">${knoepfeHtml(z, dran)}</div>
        <div class="platz ich"><p><b>Du</b>${standText(z, 0)}</p>${haufenHtml(z, 0)}</div>
        <div class="hand${dran ? ' dran' : ''}">${K.sortiert(meine, z.trumpf).map((k, i, alle) => handkarte(k, i - (alle.length - 1) / 2, dran && !((erlaubt >> k) & 1))).join('')}</div>
      </div>`;
    if (S.neu) {
      S.neu = false;
      verzug = FX.geben(feld, z.am, K.ruecken(), spaet => App.ton('karte', { spaeter: spaet }));
    } else FX.nachziehen(feld, vorher, { ruecken: K.ruecken(), zieht: z.am, zuKarte });
  }

  // Die Hand liegt leicht gefächert: außen gedreht und etwas tiefer.
  const handkarte = (k, seite, gesperrt) => `<button class="karte${gesperrt ? ' gesperrt' : ''}" data-karte="${k}" data-id="k${k}" data-dreh="${seite * 2.4}" style="rotate:${seite * 2.4}deg;top:${seite * seite * 1.7}px">${K.bild(k)}</button>`;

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
