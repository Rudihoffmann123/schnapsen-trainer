// Töne, unveränderte Kopie aus dem BlackjackTrainer (nicht hier ändern). Alles wird im Browser erzeugt, es gibt keine Klangdateien.
// Benutzung: TON.spiel('karte', { links: -0.5, stufe: 2, tempo: 1, spaeter: 100 })
const TON = (() => {
let ctx = null, trocken = null, hall = null, rauschen = null;

// ---------- Mischpult: alles läuft über einen Begrenzer, ein Teil zusätzlich durch den Raumhall ----------
function bereit() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const grenze = ctx.createDynamicsCompressor();
  grenze.threshold.value = -14; grenze.ratio.value = 5; grenze.attack.value = 0.002; grenze.release.value = 0.16;
  grenze.connect(ctx.destination);
  trocken = ctx.createGain();
  trocken.connect(grenze);
  rauschen = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const r = rauschen.getChannelData(0);
  for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
  // Hall: kurzes, ausklingendes Rauschen, links und rechts verschieden, klingt wie ein kleiner Saal
  const raum = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.3), ctx.sampleRate);
  for (let seite = 0; seite < 2; seite++) {
    const d = raum.getChannelData(seite);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
  }
  const falt = ctx.createConvolver();
  falt.buffer = raum;
  hall = ctx.createGain();
  hall.gain.value = 1.8;
  hall.connect(falt).connect(grenze);
}

// ---------- Bausteine ----------
// Gleicht die Klänge untereinander aus, damit Karten und Chips neben den großen Effekten hörbar bleiben
const PEGEL = { klick: 3, karte: 1.4, abraeumen: 1.5, mischen: 1.4, chip: 2, chipflug: 1.5, kassieren: 1.5, teilen: 1.8, gewinn: 1.4, verloren: 1.8, remis: 1.4, ueberkauft: 0.75, level: 0.75 };
let pegel = 1;
// Lautstärkekurve für einen Klang. links: -1 = ganz links, 1 = ganz rechts. raum: Anteil im Hall.
function kurve(t, dauer, laut, { an = 0.003, raum = 0.2, links = 0 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut * pegel, t + an);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dauer, an + 0.01));
  let ende = g;
  if (links && ctx.createStereoPanner) { ende = ctx.createStereoPanner(); ende.pan.value = links; g.connect(ende); }
  ende.connect(trocken);
  if (raum) { const s = ctx.createGain(); s.gain.value = raum; ende.connect(s).connect(hall); }
  return g;
}
// Ein Ton; mit nach gleitet er zu einer anderen Höhe.
function note(hz, t, dauer, laut, opt = {}) {
  const o = ctx.createOscillator();
  o.type = opt.form || 'sine';
  o.frequency.setValueAtTime(hz, t);
  if (opt.nach) o.frequency.exponentialRampToValueAtTime(opt.nach, t + dauer);
  o.connect(kurve(t, dauer, laut, opt));
  o.start(t); o.stop(t + dauer + 0.02);
}
// Glocke: Grundton mit schnell verklingenden Obertönen
const glocke = (hz, t, dauer, laut, opt) => [[1, 1, 1], [2.01, 0.45, 0.6], [3.03, 0.22, 0.35], [5.1, 0.1, 0.18]]
  .forEach(([mal, anteil, lang]) => note(hz * mal, t, dauer * lang, laut * anteil, { raum: 0.45, ...opt }));
// Gefiltertes Rauschen; mit nach wandert der Filter (Wischen, Zischen)
function zisch(t, dauer, laut, hz, opt = {}) {
  const q = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  q.buffer = rauschen;
  f.type = opt.filter || 'bandpass'; f.Q.value = opt.eng || 0.9;
  f.frequency.setValueAtTime(hz, t);
  if (opt.nach) f.frequency.exponentialRampToValueAtTime(opt.nach, t + dauer);
  q.connect(f).connect(kurve(t, dauer, laut, opt));
  q.start(t, Math.random()); q.stop(t + dauer + 0.02);
}
// Bläserklang: zwei leicht verstimmte Sägezähne, der Filter geht auf
function blaeser(hz, t, dauer, laut) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.Q.value = 2;
  f.frequency.setValueAtTime(hz * 1.5, t);
  f.frequency.exponentialRampToValueAtTime(hz * 6, t + 0.07);
  f.frequency.exponentialRampToValueAtTime(hz * 2, t + dauer);
  f.connect(kurve(t, dauer, laut, { an: 0.02, raum: 0.4 }));
  for (const schief of [-7, 7]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = schief;
    o.connect(f); o.start(t); o.stop(t + dauer + 0.02);
  }
}
const bumm = (t, laut, von = 150, bis = 42, dauer = 0.32, opt) => note(von, t, dauer, laut, { nach: bis, raum: 0.15, ...opt });
// Ein Spielchip schlägt auf einen anderen: harte, schiefe Obertöne und ein kurzer Knacks
function klack(t, laut, links = 0) {
  const h = 1 + (Math.random() - 0.5) * 0.16, o = { links, raum: 0.12, an: 0.001 };
  note(2350 * h, t, 0.055, laut, o); note(3890 * h, t, 0.04, laut * 0.7, o); note(6270 * h, t, 0.025, laut * 0.4, o);
  zisch(t, 0.014, laut * 1.3, 5200, o);
}
// Karte liegt auf dem Filz
const tapp = (t, laut, links) => { zisch(t, 0.035, laut, 1300, { links, raum: 0.1, an: 0.001 }); bumm(t, laut * 0.5, 190, 90, 0.06, { links, raum: 0 }); };
const funkeln = (t, anzahl, laut) => { for (let i = 0; i < anzahl; i++) note(2100 + Math.random() * 3600, t + i * 0.045 + Math.random() * 0.03, 0.16, laut, { raum: 0.6, links: Math.random() * 1.6 - 0.8 }); };
const LEITER = [0, 2, 4, 7, 9, 12, 14, 16]; // Fünftonleiter in Halbtönen, klingt immer sauber
const hoeher = (hz, halbtoene) => hz * 2 ** (halbtoene / 12);

// ---------- Die Klänge ----------
// o: { links, stufe, tempo }. tempo ist 0.5, wenn der Tisch schnell läuft; Aufschläge passen so zum Bild.
const KLANG = {
  klick: t => { note(880, t, 0.035, 0.07, { form: 'triangle', raum: 0.05 }); zisch(t, 0.012, 0.1, 3200, { raum: 0 }); },
  karte: (t, { links = 0, tempo = 1 }) => {
    zisch(t, 0.24 * tempo, 0.34, 1500, { nach: 5200, links: links * 0.5 + 0.35, an: 0.05 * tempo });
    tapp(t + 0.29 * tempo, 0.55, links);
  },
  drehen: (t, { tempo = 1 }) => {
    zisch(t, 0.3 * tempo, 0.28, 900, { nach: 6000, an: 0.2 * tempo });
    tapp(t + 0.42 * tempo, 0.75, 0);
    glocke(392, t + 0.42 * tempo, 0.5, 0.05);
  },
  abraeumen: t => { zisch(t, 0.3, 0.3, 3800, { nach: 900, links: -0.4, an: 0.04 }); tapp(t + 0.24, 0.4, -0.6); },
  mischen: (t, { tempo = 1 }) => {
    // zwei Mal ineinanderblättern, dann zusammenschieben und aufklopfen
    for (const los of [0, 0.42]) for (let i = 0; i < 22; i++) zisch(t + (los + 0.34 * (i / 22) ** 0.75) * tempo, 0.018, 0.2 + i * 0.008, 2000 + (i % 5) * 420, { links: i % 2 ? 0.5 : 0.2, raum: 0.1, an: 0.001 });
    zisch(t + 0.82 * tempo, 0.22 * tempo, 0.26, 2600, { nach: 900, links: 0.35 });
    tapp(t + 1.06 * tempo, 0.8, 0.35);
  },
  chip: (t, { links = 0 }) => { klack(t, 0.15, links); klack(t + 0.055, 0.08, links); },
  chipflug: (t, { links = 0, tempo = 1, stufe = 3 }) => {
    zisch(t, 0.2 * tempo, 0.1, 1800, { nach: 4200, an: 0.08 * tempo, links });
    for (let i = 0; i < stufe; i++) klack(t + (0.27 + i * 0.045) * tempo, 0.15 - i * 0.008, links);
  },
  kassieren: (t, { tempo = 1 }) => {
    for (let i = 0; i < 12; i++) klack(t + (0.3 + i * 0.034 + Math.random() * 0.012) * tempo, 0.09 + Math.random() * 0.05, Math.random() - 0.5);
    for (let i = 0; i < 6; i++) glocke(hoeher(1047, LEITER[i]), t + (0.32 + i * 0.06) * tempo, 0.25, 0.035);
  },
  // Mit jeder richtigen Antwort in Folge eine Stufe höher
  richtig: (t, { stufe = 0 }) => {
    const hz = hoeher(587, LEITER[Math.min(stufe, LEITER.length - 1)]);
    glocke(hz, t, 0.3, 0.11); glocke(hz * 1.5, t + 0.075, 0.55, 0.11);
    if (stufe >= 4) funkeln(t + 0.12, 5, 0.018);
  },
  falsch: t => { note(208, t, 0.2, 0.17, { nach: 185, form: 'triangle' }); note(156, t + 0.14, 0.34, 0.19, { nach: 124, form: 'triangle' }); bumm(t, 0.22, 110, 50, 0.2); },
  herz: t => { bumm(t, 0.5, 74, 44, 0.16); bumm(t + 0.15, 0.36, 66, 40, 0.18); },
  verdoppeln: t => {
    note(220, t, 0.34, 0.07, { nach: 880, form: 'sawtooth', an: 0.12, raum: 0.3 });
    zisch(t, 0.34, 0.16, 600, { nach: 5500, an: 0.2 });
    bumm(t + 0.32, 0.55, 170, 48, 0.3);
  },
  teilen: t => [-0.7, 0.7].forEach((links, i) => { zisch(t + i * 0.05, 0.22, 0.32, 1400, { nach: 4800, links, an: 0.05 }); note(i ? 784 : 523, t + 0.06 + i * 0.08, 0.3, 0.08, { links, form: 'triangle' }); }),
  ueberkauft: t => {
    note(520, t, 0.42, 0.11, { nach: 88, form: 'sawtooth', raum: 0.25 });
    bumm(t + 0.36, 0.75, 130, 36, 0.42);
    zisch(t + 0.36, 0.28, 0.34, 700, { nach: 180, filter: 'lowpass' });
  },
  dealerbruch: t => {
    bumm(t, 0.8, 170, 38, 0.5);
    zisch(t, 0.5, 0.32, 4200, { nach: 500, raum: 0.5 });
    for (let i = 0; i < 7; i++) klack(t + 0.05 + i * i * 0.011, 0.1, Math.random() * 1.6 - 0.8);
  },
  gewinn: t => {
    [0, 4, 7, 12].forEach((h, i) => glocke(hoeher(523, h), t + i * 0.085, i === 3 ? 0.9 : 0.3, 0.12));
    [0, 4, 7].forEach(h => note(hoeher(262, h), t + 0.25, 0.75, 0.05, { form: 'triangle', an: 0.04, raum: 0.5 }));
    funkeln(t + 0.3, 8, 0.02);
  },
  verloren: t => { note(330, t, 0.3, 0.1, { form: 'triangle', raum: 0.4 }); note(262, t + 0.17, 0.32, 0.1, { form: 'triangle', raum: 0.4 }); note(196, t + 0.34, 0.6, 0.11, { nach: 185, form: 'triangle', raum: 0.5 }); },
  remis: t => [0, 0.13].forEach(d => glocke(440, t + d, 0.35, 0.08)),
  blackjack: t => {
    bumm(t, 0.7, 180, 40, 0.5);
    zisch(t, 1.1, 0.14, 7000, { filter: 'highpass', raum: 0.5 }); // Becken
    [[0, 523], [0.12, 523], [0.24, 523], [0.36, 698]].forEach(([d, hz], i) => [1, 1.26, 1.5].forEach(mal => blaeser(hz * mal, t + d, i === 3 ? 0.95 : 0.11, 0.055)));
    bumm(t + 0.36, 0.6, 180, 40, 0.5);
    funkeln(t + 0.45, 18, 0.028);
  },
  level: t => {
    [0, 4, 7, 12, 16, 19].forEach((h, i) => glocke(hoeher(392, h), t + i * 0.08, 0.5, 0.1));
    [1, 1.26, 1.5, 2].forEach(mal => blaeser(392 * mal, t + 0.5, 1.1, 0.055));
    bumm(t + 0.5, 0.7, 180, 40, 0.5);
    funkeln(t + 0.55, 20, 0.026);
  },
};

function spiel(name, opt = {}) {
  // Vor dem ersten Antippen lässt der Browser keinen Ton zu.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    if (!ctx) bereit();
    if (ctx.state === 'suspended') ctx.resume();
    pegel = PEGEL[name] || 1;
    KLANG[name](ctx.currentTime + 0.01 + (opt.spaeter || 0) / 1000, opt);
  } catch { /* kein Ton verfügbar: stumm weiter */ }
}
return { spiel, namen: Object.keys(KLANG) };
})();
