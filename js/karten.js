/* Zeichnet die Karten: doppelbildig wie echte Schnapskarten, doppeldeutsch oder französisch.
   Jede Karte wird einmal als SVG gebaut und dann als Bild wiederverwendet, das schont alte Handys. */
const K = (() => {
  const ROT = ['#c9252c', '#8e1219', '#ef6a5e'], GRUEN = ['#3d8b40', '#22592a', '#7cc06b'], GOLD = ['#e8ab2e', '#a8690c', '#ffdf85'],
    BRAUN = ['#8d5527', '#55300f', '#c48a4f'], SCHWARZ = ['#2a2d33', '#101216', '#5d636e'];
  // Beide Blätter heißen gleich: Bub und Dame statt Unter und Ober.
  const RAENGE = ['Bub', 'Dame', 'König', 'Zehner', 'Ass'], KURZ = ['B', 'D', 'K', '10', 'A'];
  const BLATT = {
    deutsch: {
      farben: ['Herz', 'Schell', 'Laub', 'Eichel'],
      ton: [ROT, GOLD, GRUEN, BRAUN], tinte: ['#b81d25', '#a8690c', '#2c6d33', '#6b3d15'], zeichen: ['herz', 'schell', 'laub', 'eichel'],
    },
    franz: {
      farben: ['Herz', 'Karo', 'Pik', 'Treff'],
      ton: [ROT, ROT, SCHWARZ, SCHWARZ], tinte: ['#b81d25', '#b81d25', '#1c1e23', '#1c1e23'], zeichen: ['herz', 'karo', 'pik', 'treff'],
    },
  };
  let blatt = BLATT.deutsch, fertig = {};
  const waehle = name => { blatt = BLATT[name] || BLATT.deutsch; fertig = {}; };

  // Buchstaben als Umrisse (Schrift Grenze), denn Bilder können keine Schrift der Seite benutzen: [Breite, Pfad]
  const GLYPHEN = {
    'K': [101, 'M71.5 100Q69.2 96.2 65.5 90.3Q61.7 84.4 57.5 77.5Q53.3 70.7 49.4 64.5Q45.6 58.2 42.9 53.9V46.1L66.8 14L56.9 10.7V0H99.8V9.5L90.1 12.8L64.6 46.1Q67.1 49.5 71.1 55.1Q75 60.7 79.4 66.9Q83.7 73 87.7 78.4Q91.6 83.7 93.9 86.7L102.6 90.1V100ZM4.8 100V90.5L14.8 86.7V13.3L4.8 9.5V0H49.2V10.7L39.3 14.6V85.4L49.3 88.8V100Z'],
    '10': [146, 'M23.7 100 23.5 22.4 47.5 8.1V100ZM6.2 100V89.5L34 84.5L63.5 90L63.3 100ZM4.3 24.8V12.8L36.7 3L47.5 8.1L38.2 22.4ZM105.9 101.5Q92.1 101.5 83.8 95.5Q75.5 89.5 71.9 78.6Q68.3 67.8 68.3 53.1Q68.3 42.9 70.6 33.9Q72.9 24.8 77.5 18Q82.1 11.2 89.3 7.4Q96.5 3.6 106.2 3.6Q120.1 3.6 128.3 9.5Q136.5 15.5 140.2 26.3Q143.9 37.2 143.9 51.8Q143.9 62 141.6 71.1Q139.3 80.1 134.7 86.9Q130.1 93.8 122.9 97.6Q115.6 101.5 105.9 101.5ZM105.9 89.6Q108.6 89.6 111.3 88.8Q114.1 88 116.1 86.5Q118.3 79.9 118.9 70.7Q119.6 61.5 119.6 52.6Q119.6 45.4 119.2 38.7Q118.8 32.1 117.4 26.8Q116 21.5 113.3 18.5Q110.7 15.5 106.2 15.5Q103.6 15.5 100.8 16.2Q98 16.9 96.1 18.6Q93.9 25.2 93.3 34.3Q92.6 43.4 92.6 52.5Q92.6 59.7 93 66.4Q93.4 73 94.8 78.3Q96.2 83.6 98.8 86.6Q101.5 89.6 105.9 89.6Z'],
    'A': [103, 'M-0.2 100V90.5L10 87.2L37.2 1Q39.6 0.7 43.8 0.2Q47.9 -0.3 52.1 -0.7Q56.3 -1.2 59.2 -1.5Q62.2 -1.8 62.7 -1.8Q63 -1.8 64.1 -1.2Q65.1 -0.7 66 0L93.6 87.2L103.8 90.5V100H56.3V89.3L67.4 86.3L62.8 69.9H35L31.3 86.3L42.6 89.3V100ZM38.3 56.9H59.4L49.8 19.1H48Z'],
    'B': [92, 'M4.8 100V90.5L14.8 86.7V13.3L4.8 9.5V0H58.4Q70.6 0 77.1 5.3Q83.7 10.7 83.7 25.5Q83.7 32.7 80.9 37Q78.1 41.3 74.6 43.6Q71.1 45.9 68.6 47V48.2Q77.5 49.8 83.2 55.8Q89 61.8 89 71.4Q89 82.4 84.9 88.7Q80.8 94.9 74 97.5Q67.3 100 59 100ZM54.3 88.2Q59.2 88.3 61.3 84.1Q63.5 79.9 63.5 69.4Q63.5 64.8 62.7 62.3Q61.8 59.7 60.3 58.6Q58.7 57.4 56.5 57.1Q54.3 56.7 51.5 56.7H39.6V86.3ZM39.6 43.6H47.4Q51.2 43.6 53.6 42.4Q56.1 41.3 57.4 38.2Q58.7 35 58.7 28.9Q58.7 20.1 57.2 15.9Q55.8 11.7 51.6 11.8L39.6 13.3Z'],
    'D': [98, 'M4.8 100V90.5L14.8 86.7V13.3L4.8 9.5V0H59.2Q65.5 0 71.6 2.3Q77.8 4.6 82.8 10.1Q87.8 15.6 90.9 24.7Q93.9 33.7 93.9 47.4Q93.9 74.8 84.6 87.4Q75.3 100 59.2 100ZM55.4 88Q59.5 88 62.3 83.2Q65.1 78.5 66.7 69.7Q68.3 60.9 68.3 48.7Q68.3 38.7 66.7 30.3Q65.1 22 62.3 16.9Q59.5 11.8 55.4 11.8L39.6 13.5V86.2Z'],
  };

  // Farbzeichen in einem Feld von 100 x 100: Grundform, Schattenseite rechts, Licht links oben
  const ZEICHEN = {
    herz: '<path fill="#c9252c" d="M50 94C8 62 3 36 18 19C32 5 47 14 50 29C53 14 68 5 82 19C97 36 92 62 50 94Z"/><path fill="#8e1219" d="M50 94C92 62 97 36 82 19C79 16 75 14 71 13C88 34 78 64 50 94Z"/><path d="M20 40C19 30 25 23 33 23" stroke="#f58d80" stroke-width="7" stroke-linecap="round" fill="none"/>',
    karo: '<path fill="#c9252c" d="M50 3L88 50L50 97L12 50Z"/><path fill="#8e1219" d="M50 3L88 50L50 97L64 50Z"/><path d="M27 48L42 28" stroke="#f58d80" stroke-width="6" stroke-linecap="round"/>',
    pik: '<path fill="#2a2d33" d="M50 3C58 25 93 38 88 63C85 81 64 81 55 69L63 96H37L45 69C36 81 15 81 12 63C7 38 42 25 50 3Z"/><path d="M22 60C22 50 30 43 38 37" stroke="#767d8a" stroke-width="6" stroke-linecap="round" fill="none"/>',
    treff: '<path fill="#2a2d33" d="M50 4A21 21 0 0 1 66 39A21 21 0 1 1 56 69L63 96H37L44 69A21 21 0 1 1 34 39A21 21 0 0 1 50 4Z"/><path d="M39 24A12 12 0 0 1 47 14M17 56A12 12 0 0 1 25 46" stroke="#767d8a" stroke-width="6" stroke-linecap="round" fill="none"/>',
    schell: '<circle cx="50" cy="52" r="43" fill="#e8ab2e"/><path fill="#bd7c12" d="M71 14A43 43 0 0 1 36 93A48 48 0 0 0 71 14Z"/><path d="M7 47Q50 62 93 47M8 59Q50 75 92 59" stroke="#74450a" stroke-width="5" fill="none"/><path d="M50 72V84" stroke="#74450a" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="73" r="6.5" fill="#74450a"/><path d="M42 11Q50 -4 58 11" stroke="#a8690c" stroke-width="7" fill="none"/><path d="M20 38Q25 24 40 19" stroke="#fff0b8" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="50" cy="52" r="43" fill="none" stroke="#74450a" stroke-width="4"/>',
    laub: '<path fill="#3d8b40" d="M50 3C60 17 90 24 88 52C87 72 66 78 53 70L60 97H46L47 70C34 78 13 72 12 52C10 24 40 17 50 3Z"/><path fill="#22592a" d="M50 3C60 17 90 24 88 52C87 72 66 78 53 70L51 60Z"/><path d="M50 20V72M50 38L33 30M50 38L67 30M50 54L27 47M50 54L73 47" stroke="#bfe3a5" stroke-width="3.5" stroke-linecap="round" fill="none"/>',
    eichel: '<path fill="#d9a04a" d="M22 45C20 74 38 86 50 98C62 86 80 74 78 45Z"/><path fill="#a86c20" d="M56 45H78C80 74 62 86 50 98C60 80 64 64 56 45Z"/><path d="M32 54C33 66 37 72 42 78" stroke="#ffe2a0" stroke-width="6" stroke-linecap="round" fill="none"/><path fill="#5f7f35" d="M12 48C9 26 28 16 50 16S91 26 88 48C74 56 26 56 12 48Z"/><path fill="#3d5a1f" d="M62 17C80 21 90 31 88 48C80 53 70 54 62 54C72 42 72 28 62 17Z"/><path d="M50 17Q48 8 55 2" stroke="#5a3716" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M22 28L42 52M38 20L66 53M58 18L82 44M78 26L58 53M62 19L34 53M42 18L16 44" stroke="#2f4716" stroke-width="2.6"/>',
  };
  const zeichenVon = (name, x, y, g) => `<svg x="${x}" y="${y}" width="${g}" height="${g}" viewBox="0 0 100 100">${ZEICHEN[name]}</svg>`;
  const zeichen = (f, x, y, g) => zeichenVon(blatt.zeichen[f], x, y, g);

  /* ---- Figuren: Brustbild in einem Feld von 76 x 80, Licht von links ---- */
  const HAUT = '#f2c79f', HAUT2 = '#d79a6c', DUNKEL = '#33200f';
  const HAAR = [['#6d3d1a', '#462409'], ['#c98d3c', '#93601c'], ['#a5a199', '#77736b'], ['#2f221a', '#171009']];
  const KLEID2 = [GOLD, ROT, ['#8c3b2a', '#5c2115', '#c46a52'], GRUEN];

  function gesicht(alt) {
    return `<path d="M31 46H45V58L38 65L31 58Z" fill="${HAUT2}"/><path d="M25 32C25 21 51 21 51 32C51 45 46 54 38 54S25 45 25 32Z" fill="${HAUT}"/>` +
      `<path d="M43 24C49 25 51 28 51 32C51 45 46 54 38 54C45 47 47 34 43 24Z" fill="${HAUT2}" opacity=".75"/>` +
      `<circle cx="29.5" cy="41" r="3.2" fill="#e8866a" opacity=".5"/><circle cx="46" cy="41" r="3" fill="#cf6a4c" opacity=".5"/>` +
      `<path d="M29 33.6Q32 31.6 35 33.6Q32 35.4 29 33.6ZM41 33.6Q44 31.6 47 33.6Q44 35.4 41 33.6Z" fill="#fff"/><circle cx="32.3" cy="33.6" r="1.5" fill="${DUNKEL}"/><circle cx="44.3" cy="33.6" r="1.5" fill="${DUNKEL}"/>` +
      `<path d="M28 30.6Q31.5 ${alt ? 27.6 : 28.8} 35.4 30.2M40.8 30.2Q44.5 ${alt ? 27.6 : 28.8} 48 30.6" stroke="${DUNKEL}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
      `<path d="M38 33L36.4 40.4Q38 41.8 40 40.6" stroke="#a9683d" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  }
  const mund = '<path d="M34 46.4Q38 49 42 46.4" stroke="#a63b2c" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
  const schultern = ([a, b]) => `<path d="M1 82C1 64 14 57 30 55H46C62 57 75 64 75 82Z" fill="${a}"/><path d="M46 55C62 57 75 64 75 82H52C56 72 54 62 46 55Z" fill="${b}"/>`;
  const locken = ([a, b], lang) => `<path d="M22 30C20 14 56 14 54 30C56 ${lang ? 44 : 38} 58 ${lang ? 54 : 44} 52 ${lang ? 60 : 47}H24C18 ${lang ? 54 : 44} 20 ${lang ? 44 : 38} 22 30Z" fill="${a}"/><path d="M50 22C55 26 54 38 56 46C57 52 55 57 52 ${lang ? 60 : 47}H45Z" fill="${b}"/>`;

  function koenig(f, ton) {
    const h = HAAR[f];
    return locken(h, true) + schultern(ton) +
      '<path d="M9 66C18 58 26 56 38 56S58 58 67 66C60 76 50 79 38 79S16 76 9 66Z" fill="#fffaf0"/><path d="M46 57C56 58 62 61 67 66C61 74 54 78 46 79C52 71 52 64 46 57Z" fill="#dcd2bd"/>' +
      '<path d="M18 66v4M27 70v4M36 73v4M46 72v4M56 68v4M22 61v3M53 61v3" stroke="#33200f" stroke-width="2" stroke-linecap="round"/>' + gesicht(true) +
      `<path d="M25 37C27 45 32 42 38 42S49 45 51 37C53 52 48 66 38 70C28 66 23 52 25 37Z" fill="${h[0]}"/><path d="M42 42C47 43 50 42 51 37C53 52 48 66 38 70C45 62 46 52 42 42Z" fill="${h[1]}"/>` +
      '<path d="M34 47.4Q38 50 42 47.4Q38 45.6 34 47.4Z" fill="#a63b2c"/>' +
      `<path d="M23 24L20 6L29 14L38 2L47 14L56 6L53 24Z" fill="${GOLD[0]}"/><path d="M47 14L56 6L53 24H44Z" fill="${GOLD[1]}"/><path d="M27 20L29 14L38 5L47 14L49 20Z" fill="${ton === GOLD ? ROT[0] : ton[0]}" opacity=".9"/>` +
      `<path d="M22 20Q38 15 54 20L53 27Q38 22 23 27Z" fill="${GOLD[2]}"/><path d="M45 17.6L54 20L53 27L45 24.4Z" fill="${GOLD[0]}"/><circle cx="38" cy="20.6" r="2.4" fill="#c9252c"/><circle cx="29" cy="21.8" r="1.6" fill="#2f6fa8"/><circle cx="47" cy="21.8" r="1.6" fill="#2f6fa8"/>` +
      `<circle cx="20" cy="6" r="2.4" fill="${GOLD[2]}"/><circle cx="38" cy="2.6" r="2.6" fill="${GOLD[2]}"/><circle cx="56" cy="6" r="2.4" fill="${GOLD[2]}"/>`;
  }

  function bub(f, ton) {
    const h = HAAR[f], zwei = KLEID2[f];
    return locken(h, false) + schultern(zwei) + `<path d="M22 57L38 72L54 57L48 55H28Z" fill="#fffaf0"/><path d="M12 62L28 56L36 82H8Z" fill="${ton[0]}"/><path d="M64 62L48 56L40 82H68Z" fill="${ton[1]}"/><path d="M33 72L43 77M43 72L33 77" stroke="${DUNKEL}" stroke-width="1.2"/>` + gesicht(false) + mund +
      `<path d="M25 33C27 24 34 23 40 24C45 24 50 26 51 33C54 22 48 16 38 16S22 22 25 33Z" fill="${h[0]}"/>` +
      `<path d="M16 22C14 8 34 3 46 6C58 9 62 17 57 21C50 16 30 17 16 22Z" fill="${ton[0]}"/><path d="M46 6C58 9 62 17 57 21C53 18 48 17.4 43 17.2C48 14 49 10 46 6Z" fill="${ton[1]}"/><path d="M17 22.6Q36 15.4 57 21.2" stroke="${zwei[2]}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="24" cy="15" r="3.4" fill="${GOLD[0]}"/><circle cx="24" cy="15" r="1.4" fill="${GOLD[1]}"/>`;
  }

  function dame(f, ton) {
    const h = f === 2 ? ['#a9522a', '#743117'] : HAAR[f];
    return `<path d="M20 30C16 10 60 10 56 30C57 46 64 58 58 70H18C12 58 19 46 20 30Z" fill="${h[0]}"/><path d="M50 18C58 24 55 38 58 48C61 58 62 64 58 70H46Z" fill="${h[1]}"/>` + schultern(ton) +
      `<path d="M24 57Q38 78 52 57L46 55H30Z" fill="${HAUT}"/><path d="M42 55H46L52 57Q47 66 40 67Q45 61 42 55Z" fill="${HAUT2}"/><path d="M21 57Q38 82 55 57" stroke="#fffaf0" stroke-width="3.4" fill="none" stroke-dasharray="3 2"/><path d="M29 58Q38 67 47 58" stroke="${GOLD[0]}" stroke-width="2" fill="none"/><circle cx="38" cy="64" r="2.4" fill="${ton === SCHWARZ ? '#c9252c' : '#2f6fa8'}"/>` +
      gesicht(false) + '<path d="M34 46Q36 44.6 38 45.6Q40 44.6 42 46Q38 50 34 46Z" fill="#b8272d"/>' + `<path d="M25 34C26 24 36 22 41 20C46 24 50 27 51 34C55 20 46 15 38 15S21 20 25 34Z" fill="${h[0]}"/>` +
      `<path d="M25 18L23 8L31 13L38 4L45 13L53 8L51 18Q38 13 25 18Z" fill="${GOLD[0]}"/><path d="M45 13L53 8L51 18L44 15.6Z" fill="${GOLD[1]}"/><circle cx="38" cy="4.6" r="2.2" fill="#fffaf0"/><circle cx="23.4" cy="8" r="1.8" fill="#fffaf0"/><circle cx="52.6" cy="8" r="1.8" fill="#fffaf0"/>`;
  }

  /* ---- Asse: großes Farbzeichen im Kranz. Beim deutschen Blatt steht jede Farbe für eine Jahreszeit. ---- */
  const KRANZ = {
    herz: ['<path d="M0 -4C5 -1 5 5 0 9C-5 5 -5 -1 0 -4Z" fill="#7dbb58"/>', [0, 72, 144, 216, 288].map(w => `<ellipse cy="-4" rx="3" ry="4" fill="#f7b3bf" transform="rotate(${w})"/>`).join('') + '<circle r="2.2" fill="#e8ab2e"/>'],
    schell: ['<path d="M0 9V-6" stroke="#a8690c" stroke-width="1.4"/><path d="M0 -9C3 -6 3 -3 0 -1C-3 -3 -3 -6 0 -9ZM0 0C5 -3 6 -6 5 -8C1 -6 0 -4 0 0C0 -4 -1 -6 -5 -8C-6 -6 -5 -3 0 0ZM0 6C5 3 6 0 5 -2C1 0 0 2 0 6C0 2 -1 0 -5 -2C-6 0 -5 3 0 6Z" fill="#e8ab2e"/>', '<path d="M0 -5C2 -3 4 -5 5 -2C3 0 5 2 2 4C0 3 -2 5 -4 3C-3 1 -6 0 -4 -3C-2 -3 -2 -5 0 -5Z" fill="#2f6fa8"/><circle r="1.8" fill="#17395a"/>'],
    laub: ['<path d="M0 -8L3 -3L8 -3L5 1L7 6L1 5L0 10L-1 5L-7 6L-5 1L-8 -3L-3 -3Z" fill="#c4571f"/>', '<g fill="#63356f"><circle cx="-3" cy="-3" r="2.7"/><circle cx="3" cy="-3" r="2.7"/><circle cy="-1" r="2.7"/><circle cx="-1.8" cy="2.4" r="2.7"/><circle cx="2" cy="2.4" r="2.7"/><circle cy="6" r="2.5"/></g>'],
    eichel: ['<path d="M0 9V-8M0 -4L5 -8M0 -4L-5 -8M0 1L6 -3M0 1L-6 -3M0 6L6 2M0 6L-6 2" stroke="#2f6b45" stroke-width="1.9" stroke-linecap="round"/>', '<path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3" stroke="#6aa5cf" stroke-width="1.7" stroke-linecap="round"/><circle r="1.6" fill="#6aa5cf"/>'],
    franz: ['<path d="M0 -7C4 -2 4 3 0 8C-4 3 -4 -2 0 -7Z" fill="#e8ab2e"/>', '<circle r="2.6" fill="#a8690c"/>'],
  };
  function ass(f) {
    const [blattform, bluete] = KRANZ[blatt.zeichen[f]] && blatt === BLATT.deutsch ? KRANZ[blatt.zeichen[f]] : KRANZ.franz;
    const ring = Array.from({ length: 16 }, (_, i) => `<g transform="rotate(${i * 22.5}) translate(0 -36)">${i % 2 ? `<g transform="rotate(90)">${blattform}</g>` : bluete}</g>`).join('');
    return `<g transform="translate(50 78)"><circle r="36" fill="none" stroke="#b79a62" stroke-width="1"/><circle r="29" fill="#fff" stroke="${blatt.tinte[f]}" stroke-width="1.2"/>${ring}</g>${zeichen(f, 28, 56, 44)}`;
  }

  // Zehner: Zeichen in zwei Reihen und Mitte, die untere Hälfte steht auf dem Kopf
  function zehner(f) {
    const halb = [[50, 20], [77, 20], [50, 43], [77, 43], [63.5, 65]].map(([x, y]) => zeichen(f, x - 10.5, y - 10, 21)).join('');
    return `${halb}<g transform="rotate(180 50 78)">${halb}</g>`;
  }

  function ecke(k) {
    const f = R.farbe(k), [w, pfad] = GLYPHEN[KURZ[R.rang(k)]], hoch = 0.25, breit = w > 100 ? 0.19 : 0.25;
    return `<g transform="translate(${w > 100 ? 4 : 5.5} 7) scale(${breit} ${hoch})"><path fill="${blatt.tinte[f]}" d="${pfad}"/></g>${zeichen(f, 7, 35.5, 18)}`;
  }

  function bildfigur(k) {
    const f = R.farbe(k), r = R.rang(k), ton = blatt.ton[f];
    const person = r === 2 ? koenig(f, ton) : r === 0 ? bub(f, ton) : dame(f, ton);
    // Beim Buben sitzt das große Farbzeichen unten, damit er sich von Dame und König unterscheidet.
    const gross = r === 0 ? zeichen(f, 71, 52, 22) : zeichen(f, 73, 8, 21);
    return `<svg x="0" y="0" width="100" height="78" viewBox="0 0 100 78"><g transform="translate(17 7) scale(.93)">${person}</g>${gross}</svg>`;
  }

  function svg(k) {
    const f = R.farbe(k), r = R.rang(k), tinte = blatt.tinte[f];
    let innen;
    if (r === 4) innen = ass(f);
    else if (r === 3) innen = zehner(f);
    else {
      const halb = bildfigur(k);
      innen = `${halb}<g transform="rotate(180 50 78)">${halb}</g><path d="M6 78H94" stroke="${GOLD[0]}" stroke-width="5"/><path d="M6 75.5H94M6 80.5H94" stroke="${tinte}" stroke-width="1"/>` +
        [18, 34, 50, 66, 82].map(x => `<path d="M${x} 75.8L${x + 3.4} 78L${x} 80.2L${x - 3.4} 78Z" fill="${tinte}"/>`).join('');
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="468" viewBox="0 0 100 156"><defs><linearGradient id="p" x2=".3" y2="1"><stop stop-color="#fffdf6"/><stop offset="1" stop-color="#f4ead3"/></linearGradient><clipPath id="r"><rect width="100" height="156" rx="8"/></clipPath></defs>' +
      `<g clip-path="url(#r)"><rect width="100" height="156" fill="url(#p)"/>${innen}${ecke(k)}<g transform="rotate(180 50 78)">${ecke(k)}</g></g><rect x=".6" y=".6" width="98.8" height="154.8" rx="7.6" fill="none" stroke="#c9b88f" stroke-width="1.2"/></svg>`;
  }

  function rueckenSvg() {
    let gitter = '';
    for (let i = -160; i < 160; i += 13) gitter += `M${i} 0L${i + 156} 156M${i + 100} 0L${i - 56} 156`;
    const vier = ['herz', 'laub', 'schell', 'eichel'].map((n, i) => zeichenVon(n, [41, 58, 41, 24][i], [52, 69, 86, 69][i], 18)).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="468" viewBox="0 0 100 156"><defs><clipPath id="r"><rect x="6" y="6" width="88" height="144" rx="5"/></clipPath><linearGradient id="v" x2=".5" y2="1"><stop stop-color="#a8262c"/><stop offset="1" stop-color="#7c151c"/></linearGradient></defs>' +
      '<rect width="100" height="156" rx="8" fill="#fbf5e6"/><rect x="6" y="6" width="88" height="144" rx="5" fill="url(#v)"/>' +
      `<g clip-path="url(#r)"><path d="${gitter}" stroke="#e0a34e" stroke-width="1.1" opacity=".75"/></g><rect x="9.5" y="9.5" width="81" height="137" rx="3" fill="none" stroke="#f0c878" stroke-width="1.2"/>` +
      `<circle cx="50" cy="78" r="33" fill="#7c151c" stroke="#f0c878" stroke-width="1.6"/><circle cx="50" cy="78" r="29.5" fill="#fbf1da"/>${vier}<rect x=".6" y=".6" width="98.8" height="154.8" rx="7.6" fill="none" stroke="#c9b88f" stroke-width="1.2"/></svg>`;
  }

  const alsBild = (schluessel, bauen) => (fertig[schluessel] ||= 'data:image/svg+xml,' + encodeURIComponent(bauen()));

  // Wandelt alle Karten in fertige Pixelbilder um. Die Zeichnungen jedes Mal neu zu malen, bremst Handys.
  const vorrat = []; // hält die Bilder im Speicher, sonst blitzt eine Karte beim ersten Auftauchen
  async function vorzeichnen() {
    const ziel = fertig, namen = [...Array(20).keys(), 'r'];
    const quellen = namen.map(n => alsBild(n, n === 'r' ? rueckenSvg : () => svg(n)));
    vorrat.length = 0;
    for (const [i, n] of namen.entries()) {
      try {
        const gemalt = await geladen(quellen[i]);
        const flaeche = document.createElement('canvas');
        flaeche.width = 300;
        flaeche.height = 468;
        flaeche.getContext('2d').drawImage(gemalt, 0, 0, 300, 468);
        const adresse = URL.createObjectURL(await new Promise(ok => flaeche.toBlob(ok, 'image/webp', 0.92)));
        vorrat.push(await geladen(adresse));
        ziel[n] = adresse;
      } catch { return; /* dann bleiben die Zeichnungen */ }
    }
  }
  async function geladen(adresse) {
    const b = new Image();
    b.src = adresse;
    await b.decode();
    return b;
  }

  const name = k => `${blatt.farben[R.farbe(k)]}-${RAENGE[R.rang(k)]}`;
  const farbName = f => blatt.farben[f];
  const rangName = r => RAENGE[r];
  const bild = k => `<img class="kartenbild" decoding="sync" draggable="false" src="${alsBild(k, () => svg(k))}" alt="${name(k)}">`;
  const ruecken = () => `<img class="kartenbild" decoding="sync" draggable="false" src="${alsBild('r', rueckenSvg)}" alt="verdeckte Karte">`;
  // Ein Bild aus einem bestimmten Blatt, für die Auswahl in den Einstellungen
  function bildAus(welches, k) {
    const jetzt = blatt, gemerkt = fertig;
    waehle(welches);
    const b = bild(k);
    blatt = jetzt;
    fertig = gemerkt;
    return b;
  }
  const farbBild = f => `<svg class="farbbild" viewBox="0 0 100 100" role="img" aria-label="${farbName(f)}">${ZEICHEN[blatt.zeichen[f]]}</svg>`;
  const alleZeichen = () => blatt.zeichen.map(z => `<svg viewBox="0 0 100 100">${ZEICHEN[z]}</svg>`);

  // Reihenfolge in der Hand: nach Farben, Trumpf ganz rechts, hohe Karten zuerst
  const sortiert = (maske, trumpf) => R.liste(maske).sort((a, b) =>
    (R.farbe(a) === trumpf) - (R.farbe(b) === trumpf) || R.farbe(a) - R.farbe(b) || b - a);

  return { waehle, vorzeichnen, bild, bildAus, ruecken, farbBild, alleZeichen, name, farbName, rangName, sortiert };
})();
