/* Gerüst: Speicher, Ansichten, Startseite, Einstellungen, Regeln, Installation. */
const App = (() => {
  const SCHLUESSEL = 'schnapsen-trainer';
  const VORGABE = {
    einst: { blatt: 'deutsch', gegner: 'mittel', augen: 'zeigen', coach: 'an', ton: 'an', bewegung: 'handy' },
    stat: { spiele: 0, siege: 0, bummerl: [0, 0], zuege: 0, gute: 0, uebung: {} },
    partie: null,
  };
  const daten = laden();
  const inhalt = document.getElementById('inhalt');
  let installieren = null;

  function laden() {
    try {
      const d = JSON.parse(localStorage.getItem(SCHLUESSEL)) || {};
      return {
        einst: { ...VORGABE.einst, ...d.einst },
        stat: { ...structuredClone(VORGABE.stat), ...d.stat },
        partie: d.partie || null,
      };
    } catch { return structuredClone(VORGABE); }
  }
  function speichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch { /* Speicher gesperrt: Spiel läuft trotzdem */ }
  }

  const ANSICHTEN = {
    start, regeln, einstellungen,
    spiel: () => Spiel.zeigen(inhalt),
    zaehlen: () => Uebungen.zaehlen(inhalt),
    merken: () => Uebungen.merken(inhalt),
    zudrehen: () => Uebungen.zudrehen(inhalt),
    endspiel: () => Uebungen.endspiel(inhalt),
  };

  // Die Ansicht steht in der Adresse, damit die Zurück-Taste am Handy funktioniert.
  function zeigen() {
    Spiel.anhalten();
    FX.leeren();
    dialogZu();
    const ziel = location.hash.slice(1);
    const ansicht = Object.hasOwn(ANSICHTEN, ziel) ? ziel : 'start';
    document.body.dataset.ansicht = ansicht;
    inhalt.innerHTML = '';
    ANSICHTEN[ansicht]();
    window.scrollTo(0, 0);
  }

  const ton = (name, optionen) => { if (daten.einst.ton === 'an') TON.spiel(name, optionen); };

  const ruetteln = muster => {
    if (daten.einst.ton !== 'an' || !navigator.userActivation?.hasBeenActive) return;
    try { navigator.vibrate?.(muster); } catch { /* Gerät kann nicht vibrieren */ }
  };

  // Manche Handys melden „keine Animationen“ (Bedienhilfen, Stromsparen). Die eigene Einstellung geht vor.
  const handyWillRuhe = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => daten.einst.bewegung === 'aus' || (daten.einst.bewegung !== 'an' && handyWillRuhe.matches);
  const bewegungSetzen = () => {
    document.body.classList.toggle('still', still());
    FX.setzStill(still());
  };

  const kopf = titel => `<header class="kopf"><a class="zurueck" href="#start" aria-label="Zurück zur Startseite">‹</a><h1>${titel}</h1></header>`;

  function quote(id) {
    const u = daten.stat.uebung[id];
    return u && u.gesamt ? `${u.richtig} von ${u.gesamt} richtig` : 'noch nicht geübt';
  }

  function start() {
    const p = daten.partie, s = daten.stat;
    const zeile = (ziel, titel, text, bilder = []) =>
      `<a class="zeile" href="#${ziel}">${bilder.length ? `<span class="faecher">${bilder.map(b => `<span>${b}</span>`).join('')}</span>` : ''}<span class="zeilentext"><b>${titel}</b><small>${text}</small></span><i aria-hidden="true">›</i></a>`;
    const handy = installieren
      ? '<button class="knopf" id="installieren">Aufs Handy legen</button>'
      : (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone
        ? '<p class="leise">Aufs Handy legen: in Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.</p>' : '');
    inhalt.innerHTML = `
      <div class="titelbild">${Bilder.stube(p ? p.stand : [7, 7])}<div class="blatt" aria-hidden="true">${[4, 17, 6, 13, 10].map(k => `<span>${K.bild(k)}</span>`).join('')}</div><i class="blase"></i><i class="blase"></i><i class="blase"></i></div>
      <h1 class="marke">Schnapsen</h1>
      <a class="knopf haupt" href="#spiel">${p ? 'Weiterspielen' : 'Spielen'}</a>
      <p class="unterzeile">${p ? `Es steht ${p.stand[0]} : ${p.stand[1]}.` : `Ein Bummerl gegen ${{ leicht: 'den Lehrbuben', mittel: 'den Stammgast', stark: 'die Wirtin' }[daten.einst.gegner]}.`}
        ${s.spiele ? `${s.siege} von ${s.spiele} Spielen gewonnen, Bummerl ${s.bummerl[0]} : ${s.bummerl[1]}.` : ''}
        ${s.zuege ? `${Math.round(100 * s.gute / s.zuege)} % gute Züge.` : ''}</p>
      ${still() && daten.einst.bewegung === 'handy' ? '<div class="hinweis"><p>Dein Handy hat Animationen abgeschaltet, darum bewegt sich hier nichts.</p><button class="knopf" id="bewegen">Animationen zeigen</button></div>' : ''}
      <h2>Üben</h2>
      <nav class="liste">
        ${zeile('zaehlen', 'Augen mitzählen', quote('zaehlen'), [K.bild(3), K.bild(9)])}
        ${zeile('merken', 'Was ist noch draußen?', quote('merken'), [K.ruecken(), K.bild(16)])}
        ${zeile('zudrehen', 'Zudrehen oder nicht?', quote('zudrehen'), [K.bild(14), K.ruecken()])}
        ${zeile('endspiel', 'Endspiel gewinnen', quote('endspiel'), [K.bild(2), K.bild(1)])}
      </nav>
      <nav class="liste">
        ${zeile('regeln', 'Regeln und Tipps', 'zum Nachlesen')}
        ${zeile('einstellungen', 'Einstellungen', 'Karten, Gegner, Coach, Ton')}
      </nav>${handy}`;
    const bewegen = document.getElementById('bewegen');
    if (bewegen) bewegen.onclick = () => { daten.einst.bewegung = 'an'; speichern(); bewegungSetzen(); zeigen(); };
    const knopf = document.getElementById('installieren');
    if (knopf) knopf.onclick = async () => { installieren.prompt(); await installieren.userChoice; installieren = null; zeigen(); };
  }

  function einstellungen() {
    const FELDER = [
      ['blatt', 'Karten', [['deutsch', `${K.bildAus('deutsch', 6)}Doppeldeutsch`], ['franz', `${K.bildAus('franz', 6)}Französisch`]], ''],
      ['gegner', 'Gegner', [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['stark', 'Stark']].map(([w, t]) => [w, `${Bilder.gegner(w)}${Bilder.GEGNER[w].name}<small>${t}</small>`]), ''],
      ['augen', 'Augen', [['zeigen', 'Anzeigen'], ['selbst', 'Selber zählen']],
        'Bei „Selber zählen“ siehst du keine Augen und musst selbst ausmelden. Wer falsch ausmeldet, verliert.'],
      ['coach', 'Coach', [['an', 'Sagt was'], ['aus', 'Ist still']], 'Der Coach sagt dir nach jeder Karte, ob es eine bessere gegeben hätte.'],
      ['bewegung', 'Animationen', [['an', 'An'], ['aus', 'Aus']], ''],
      ['ton', 'Ton und Vibrieren', [['an', 'An'], ['aus', 'Aus']], ''],
    ];
    inhalt.innerHTML = kopf('Einstellungen') + FELDER.map(([id, titel, werte, text]) => `
      <fieldset class="wahl"><legend>${titel}</legend><div>
        ${werte.map(([w, t]) => `<label><input type="radio" name="${id}" value="${w}" ${(id === 'bewegung' ? (still() ? 'aus' : 'an') : daten.einst[id]) === w ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      </div>${text ? `<p class="leise">${text}</p>` : ''}</fieldset>`).join('');
    inhalt.onchange = e => {
      if (!(e.target.name in daten.einst)) return;
      daten.einst[e.target.name] = e.target.value;
      if (e.target.name === 'blatt') { K.waehle(daten.einst.blatt); K.vorzeichnen(); }
      bewegungSetzen();
      speichern();
      ton('klick');
    };
  }

  function regeln() {
    const u = K.rangName(0), o = K.rangName(1);
    inhalt.innerHTML = kopf('Regeln und Tipps') + `<div class="text">
      <h2>Worum es geht</h2>
      <p>Wer zuerst 66 Augen hat und ausmeldet, gewinnt das Spiel. Gespielt wird mit 20 Karten:</p>
      <table><tr>${[4, 3, 2, 1, 0].map(r => `<th>${K.rangName(r)}</th>`).join('')}</tr><tr>${[4, 3, 2, 1, 0].map(r => `<td>${R.WERT[r]}</td>`).join('')}</tr></table>
      <h2>Ablauf</h2>
      <p>Jeder hat fünf Karten, eine liegt offen und bestimmt den Trumpf (Atout). Wer nicht gegeben hat, spielt aus. Die höhere Karte der gleichen Farbe sticht, Trumpf sticht alles andere. Wer den Stich macht, zieht zuerst nach und spielt wieder aus.</p>
      <p><b>Solange der Talon offen ist,</b> darfst du jede Karte zugeben.</p>
      <p><b>Ist der Talon weg oder zugedreht,</b> musst du höher bedienen. Geht das nicht, niedriger bedienen. Hast du die Farbe nicht, musst du Trumpf geben. Erst ohne Trumpf ist die Karte frei.</p>
      <h2>Ansagen</h2>
      <p>König und ${o} der gleichen Farbe sind 20 Augen, in Trumpf 40. Das geht nur, wenn du ausspielst, und eine der beiden Karten musst du ausspielen. Die Augen zählen erst, wenn du einen Stich hast. Die App sagt für dich an.</p>
      <h2>Tauschen</h2>
      <p>Mit dem Trumpf-${u}en holst du dir die offene Trumpfkarte, wenn du am Ausspielen bist und der Talon noch offen ist.</p>
      <h2>Zudrehen</h2>
      <p>Wer ausspielt, kann den Talon zudrehen. Dann zieht keiner mehr nach und es gilt Farb- und Stichzwang. Wer zudreht, muss 66 erreichen. Liegen nur mehr zwei Karten, geht es nicht mehr.</p>
      <h2>Punkte</h2>
      <p>Du bekommst 1 Punkt, wenn der Gegner mindestens 33 Augen hat, 2 Punkte darunter und 3 Punkte, wenn er keinen Stich hat. Beim Zudrehen zählt der Stand in dem Moment, in dem zugedreht wurde.</p>
      <p>Schafft es der Zudreher nicht, bekommt der andere 2 Punkte. Es sind 3, wenn er beim Zudrehen noch keinen Stich hatte. Dasselbe gilt für falsches Ausmelden.</p>
      <p>Meldet keiner aus, gewinnt der letzte Stich 1 Punkt. Bei zugedrehtem Talon gilt das nicht.</p>
      <h2>Bummerl</h2>
      <p>Beide fangen bei 7 an und zählen herunter. Wer zuerst auf 0 ist, gewinnt das Bummerl. Steht der andere noch auf 7, ist er Schneider und es zählt doppelt.</p>
      <p class="leise">Am Wirtshaustisch gibt es Abweichungen. Diese App spielt die weiche Talonsperre.</p>
      <h2>Tipps</h2>
      <ul>
        <li>Zähl deine Augen und die vom Gegner mit. Bei 33 ist er aus dem Schneider.</li>
        <li>Spiel am Anfang niedrige Karten aus, die kein Paar werden können.</li>
        <li>Heb König und ${o} auf, solange die zweite Karte noch kommen kann.</li>
        <li>Mit einem Zehner stechen ist gut: Er ist daheim und kann dir nicht mehr genommen werden.</li>
        <li>Spar Trumpf für die Zeit, wo Farbzwang gilt.</li>
        <li>Denk ans Zudrehen, wenn hohe Trümpfe, Asse und Ansagen zusammen bis 66 reichen.</li>
        <li>Kurz vor dem Talonende: Der letzte Stich vor dem Farbzwang bringt das Ausspielen, dafür kriegt der andere die offene Trumpfkarte.</li>
      </ul></div>`;
  }

  /* ---- Dialog von unten ---- */
  const dialog = document.getElementById('dialog');
  function dialogAuf(html) {
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function dialogZu() { if (dialog.open) dialog.close(); }

  function ergebnisMerken(id, richtig) {
    const u = daten.stat.uebung[id] ||= { richtig: 0, gesamt: 0, serie: 0 };
    u.gesamt++;
    if (richtig) { u.richtig++; u.serie++; } else u.serie = 0;
    speichern();
    return u;
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installieren = e;
    if (document.body.dataset.ansicht === 'start') zeigen();
  });
  handyWillRuhe.addEventListener?.('change', bewegungSetzen);
  window.addEventListener('hashchange', zeigen);
  window.addEventListener('DOMContentLoaded', () => {
    K.waehle(daten.einst.blatt);
    bewegungSetzen();
    zeigen();
    setTimeout(K.vorzeichnen, 200);
    // Auf der Artifact-Seite sind Service Worker gesperrt, dort läuft der Trainer nur online.
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  });

  return { daten, speichern, ton, ruetteln, kopf, dialogAuf, dialogZu, ergebnisMerken };
})();
