/* Zeichnet die Karten als SVG und kennt ihre Namen, doppeldeutsch oder französisch. */
const K = (() => {
  const BLATT = {
    deutsch: {
      farben: ['Herz', 'Schell', 'Laub', 'Eichel'], raenge: ['Unter', 'Ober', 'König', 'Zehner', 'Ass'],
      kurz: ['U', 'O', 'K', '10', 'A'], tinte: ['#b3202a', '#9a6200', '#2f6b34', '#6b4420'], zeichen: ['herz', 'schell', 'laub', 'eichel'],
    },
    franz: {
      farben: ['Herz', 'Karo', 'Pik', 'Treff'], raenge: ['Bub', 'Dame', 'König', 'Zehner', 'Ass'],
      kurz: ['B', 'D', 'K', '10', 'A'], tinte: ['#b3202a', '#b3202a', '#1d2226', '#1d2226'], zeichen: ['herz', 'karo', 'pik', 'treff'],
    },
  };
  let blatt = BLATT.deutsch;
  const waehle = name => { blatt = BLATT[name] || BLATT.deutsch; };

  // Farbzeichen in einem Feld von 100 x 100
  const ZEICHEN = {
    herz: '<path fill="#c3272b" d="M50 92C8 60 4 34 20 18C34 6 48 16 50 30C52 16 66 6 80 18C96 34 92 60 50 92Z"/>',
    karo: '<path fill="#c3272b" d="M50 4L86 50L50 96L14 50Z"/>',
    pik: '<path fill="#1d2226" d="M50 4C58 24 92 38 88 62C85 80 64 80 55 68L62 95H38L45 68C36 80 15 80 12 62C8 38 42 24 50 4Z"/>',
    treff: '<path fill="#1d2226" d="M50 4A21 21 0 0 1 66 39A21 21 0 1 1 56 69L62 95H38L44 69A21 21 0 1 1 34 39A21 21 0 0 1 50 4Z"/>',
    schell: '<circle cx="50" cy="50" r="42" fill="#e3ab35" stroke="#8a5a00" stroke-width="5"/><path d="M9 42H91M9 56H91" stroke="#8a5a00" stroke-width="5"/>' +
      '<path d="M50 60V80" stroke="#8a5a00" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="80" r="7" fill="#8a5a00"/><path d="M26 28Q34 18 46 16" stroke="#fbe6ae" stroke-width="6" fill="none" stroke-linecap="round"/>',
    laub: '<path fill="#3f8a45" stroke="#25552a" stroke-width="4" d="M50 5C76 20 92 42 82 64C74 80 58 78 50 72C42 78 26 80 18 64C8 42 24 20 50 5Z"/>' +
      '<path d="M50 20V72Q50 88 62 95" stroke="#25552a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M50 42L68 32M50 42L32 32M50 60L72 50M50 60L28 50" stroke="#25552a" stroke-width="4"/>',
    eichel: '<path fill="#d9a653" stroke="#6b4420" stroke-width="4" d="M24 48C22 76 40 88 50 96C60 88 78 76 76 48Z"/>' +
      '<path fill="#8b5a2b" stroke="#5a3716" stroke-width="4" d="M14 50C12 28 30 18 50 18C70 18 88 28 86 50Z"/><path d="M50 18V4" stroke="#5a3716" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M30 25L46 48M50 20L70 48M70 25L54 48M50 20L30 48" stroke="#5a3716" stroke-width="3"/>',
  };

  const zeichen = (f, x, y, g) => `<svg x="${x}" y="${y}" width="${g}" height="${g}" viewBox="0 0 100 100">${ZEICHEN[blatt.zeichen[f]]}</svg>`;

  // Brustbild: König mit Krone, Ober/Dame mit Federhut, Unter/Bub mit Kappe
  function figur(r, f) {
    const tinte = blatt.tinte[f];
    const kopf = `<path d="M14 80C14 56 28 50 40 50S66 56 66 80Z" fill="${tinte}"/><path d="M34 46H46V56L40 62L34 56Z" fill="#e9bd94"/>` +
      '<ellipse cx="40" cy="35" rx="13" ry="15" fill="#f0c9a2"/><path d="M34 35h1M45 35h1" stroke="#3a2a1c" stroke-width="3" stroke-linecap="round"/>';
    const oben = [
      `<path d="M25 30C25 14 55 14 55 30L58 32H22Z" fill="${tinte}"/><circle cx="40" cy="16" r="3.5" fill="#e3ab35"/><path d="M36 42q4 3 8 0" stroke="#3a2a1c" stroke-width="2" fill="none"/>`,
      `<path d="M18 28Q40 18 62 28L58 32Q40 25 22 32Z" fill="${tinte}"/><path d="M28 25C28 10 52 10 52 25Z" fill="${tinte}"/><path d="M50 22C58 16 60 6 70 4C70 14 64 24 52 26Z" fill="#e3ab35"/><path d="M36 42q4 3 8 0" stroke="#3a2a1c" stroke-width="2" fill="none"/>`,
      '<path d="M24 27L22 8L32 16L40 4L48 16L58 8L56 27Z" fill="#e3ab35" stroke="#8a5a00" stroke-width="2"/><path d="M28 38C28 58 52 58 52 38C48 44 32 44 28 38Z" fill="#7b5b3c"/>',
    ][r];
    return kopf + oben;
  }

  function mitte(k) {
    const f = R.farbe(k), r = R.rang(k);
    if (r === 4) return zeichen(f, 24, 62, 64);
    if (r === 3) {
      return [[34, 40], [66, 40], [34, 66], [66, 66], [34, 92], [66, 92], [34, 118], [66, 118], [50, 53], [50, 105]]
        .map(([x, y]) => zeichen(f, x - 2, y - 2, 20)).join('');
    }
    // Wie auf echten Karten: Beim Ober steht das Farbzeichen oben, beim Unter unten.
    const bildY = r === 0 ? 34 : 68;
    const farbZeichen = r === 0 ? zeichen(f, 52, 112, 36) : r === 1 ? zeichen(f, 52, 24, 36) : zeichen(f, 54, 14, 34);
    return `<svg x="12" y="${bildY}" width="78" height="80" viewBox="0 0 80 82">${figur(r, f)}</svg>${farbZeichen}`;
  }

  const name = k => `${blatt.farben[R.farbe(k)]}-${blatt.raenge[R.rang(k)]}`;
  const farbName = f => blatt.farben[f];
  const rangName = r => blatt.raenge[r];

  function bild(k) {
    const f = R.farbe(k), t = blatt.kurz[R.rang(k)];
    return `<svg class="kartenbild" viewBox="0 0 100 156" role="img" aria-label="${name(k)}">` +
      '<rect x="1" y="1" width="98" height="154" rx="10" fill="#fbf7ec" stroke="#b9ae93" stroke-width="2"/>' +
      `<text x="${t.length > 1 ? 5 : 9}" y="33" font-size="33" font-weight="800" fill="${blatt.tinte[f]}" letter-spacing="${t.length > 1 ? -2 : 0}">${t}</text>` +
      `${R.rang(k) === 3 ? '' : zeichen(f, 8, 39, 21)}${mitte(k)}</svg>`;
  }

  const ruecken = () => '<svg class="kartenbild" viewBox="0 0 100 156" role="img" aria-label="verdeckte Karte">' +
    '<rect x="1" y="1" width="98" height="154" rx="10" fill="#fbf7ec" stroke="#b9ae93" stroke-width="2"/><rect x="8" y="8" width="84" height="140" rx="6" fill="#8f2029"/>' +
    '<path d="M8 43L50 8L92 43M8 78L50 43L92 78M8 113L50 78L92 113M8 148L50 113L92 148M8 8L50 43L92 8M8 43L50 78L92 43M8 78L50 113L92 78M8 113L50 148L92 113" stroke="#d98f7f" stroke-width="2.5" fill="none"/></svg>';

  const farbBild = f => `<svg class="farbbild" viewBox="0 0 100 100" role="img" aria-label="${farbName(f)}">${ZEICHEN[blatt.zeichen[f]]}</svg>`;

  // Reihenfolge in der Hand: nach Farben, Trumpf ganz rechts, hohe Karten zuerst
  const sortiert = (maske, trumpf) => R.liste(maske).sort((a, b) =>
    (R.farbe(a) === trumpf) - (R.farbe(b) === trumpf) || R.farbe(a) - R.farbe(b) || b - a);

  return { waehle, bild, ruecken, farbBild, name, farbName, rangName, sortiert };
})();
