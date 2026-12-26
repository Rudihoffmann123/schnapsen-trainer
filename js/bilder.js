/* Gezeichnete Bilder: die Wirtsstube auf der Startseite und die drei Gegner mit wechselnder Miene. */
const Bilder = (() => {
  const GEGNER = {
    leicht: { name: 'Lehrbub', sprueche: { 20: 'Zwanzig!', 40: 'Vierzig, bitte!', zu: 'Ich dreh zu!', tausch: 'Ich tausch.', sieg: 'Hab ich echt 66?', pech: 'Na geh!' } },
    mittel: { name: 'Stammgast', sprueche: { 20: 'Zwanzig!', 40: 'Vierzig!', zu: 'Zugedreht!', tausch: 'Den nehm ich.', sieg: 'Ausgemeldet!', pech: 'Sakra!' } },
    stark: { name: 'Wirtin', sprueche: { 20: 'Zwanzig.', 40: 'Vierzig, mein Lieber!', zu: 'Zu ist!', tausch: 'Danke schön.', sieg: 'So geht das!', pech: 'Gut gespielt!' } },
  };
  const AUGE = '#2b1a0e';

  // miene: 'ruhig' | 'froh' | 'grantig'
  function miene(art) {
    const brauen = { ruhig: 'M33 42Q38 39 43 42M57 42Q62 39 67 42', froh: 'M33 40Q38 35 43 39M57 39Q62 35 67 40', grantig: 'M33 39L44 43M56 43L67 39' }[art];
    const mund = { ruhig: 'M43 65Q50 68 57 65', froh: 'M40 62Q50 75 60 62Z', grantig: 'M42 68Q50 62 58 68' }[art];
    return `<g class="augen"><ellipse cx="38" cy="48" rx="3" ry="3.6" fill="${AUGE}"/><ellipse cx="62" cy="48" rx="3" ry="3.6" fill="${AUGE}"/><circle cx="37" cy="46.8" r="1" fill="#fff"/><circle cx="61" cy="46.8" r="1" fill="#fff"/></g>
      <path d="${brauen}" stroke="${AUGE}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="${mund}" stroke="#8c2f22" stroke-width="2.6" fill="${art === 'froh' ? '#fff' : 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const kopf = '<path d="M42 70H58V84H42Z" fill="#d39a6c"/><path d="M27 46C27 26 73 26 73 46C73 64 62 77 50 77S27 64 27 46Z" fill="#f3c9a2"/><path d="M60 31C68 34 73 39 73 46C73 64 62 77 50 77C64 68 68 48 60 31Z" fill="#dba377"/><circle cx="33" cy="58" r="5" fill="#e98a6c" opacity=".5"/><circle cx="66" cy="58" r="5" fill="#cf6d4e" opacity=".5"/><path d="M50 49L47 58Q50 60 53 58.4" stroke="#b1714a" stroke-width="2" fill="none" stroke-linecap="round"/>';

  const FIGUR = {
    leicht: art => `<path d="M8 100C10 84 28 80 42 78H58C72 80 90 84 92 100Z" fill="#fff6e4"/><path d="M28 80L38 100H62L72 80L62 78L50 90L38 78Z" fill="#3f6f95"/>
      <path d="M25 46C20 22 80 22 75 46C72 36 66 34 50 35S28 36 25 46Z" fill="#c9772b"/>${kopf}<g fill="#c07a4c"><circle cx="42" cy="56" r="1.1"/><circle cx="38" cy="59" r="1.1"/><circle cx="58" cy="56" r="1.1"/><circle cx="62" cy="59" r="1.1"/></g>
      ${miene(art)}<path d="M26 40C28 30 38 32 44 31L36 38Z" fill="#c9772b"/><path d="M22 34C20 12 78 10 77 32C60 25 40 26 22 34Z" fill="#3f6f95"/><path d="M58 14C72 16 78 23 77 32C72 29 66 28 60 27C66 23 64 17 58 14Z" fill="#294d6b"/><path d="M22 34C40 25 62 25 84 35C64 32 42 32 22 34Z" fill="#1d3a53"/>`,
    mittel: art => `<path d="M6 100C8 84 28 80 42 78H58C72 80 92 84 94 100Z" fill="#6a6f5c"/><path d="M58 78C72 80 92 84 94 100H66Z" fill="#4d5243"/><path d="M36 79L50 96L64 79L58 77H42Z" fill="#fff6e4"/><path d="M34 80L46 100H30Z" fill="#2f5a3d"/><path d="M66 80L54 100H70Z" fill="#214330"/>
      <path d="M25 50C24 36 30 32 50 32S76 36 75 50L72 58L70 42H30L28 58Z" fill="#b9b3a6"/>${kopf}${miene(art)}
      <path d="M50 58C42 55 34 58 27 66C34 69 44 68 50 63C56 68 66 69 73 66C66 58 58 55 50 58Z" fill="#cfc9bb"/><path d="M50 58C58 55 66 58 73 66C66 69 56 68 50 63Z" fill="#a39d8e"/>
      <path d="M28 34C28 12 46 8 52 12C64 8 72 16 72 34Z" fill="#3b6b48"/><path d="M52 12C64 8 72 16 72 34H58C62 26 60 16 52 12Z" fill="#274b31"/><path d="M28 30H72V35H28Z" fill="#d9a441"/><path d="M10 37C22 29 78 29 90 37C78 42 22 42 10 37Z" fill="#2f5a3d"/><path d="M66 31C72 20 80 12 90 8C90 20 82 30 70 34Z" fill="#fff6e4"/><path d="M68 32Q78 22 88 10" stroke="#a89c80" stroke-width="1.4" fill="none"/>`,
    stark: art => `<path d="M8 100C10 86 28 82 42 78H58C72 82 90 86 92 100Z" fill="#fffaf0"/><path d="M30 84Q50 102 70 84L74 100H26Z" fill="#a8262c"/><path d="M56 92Q64 89 70 84L74 100H56Z" fill="#7c151c"/><path d="M44 78Q50 86 56 78L62 83Q50 97 38 83Z" fill="#f3c9a2"/>
      <circle cx="50" cy="15" r="13" fill="#5b3216"/><path d="M56 4C66 10 64 24 54 27C60 20 60 10 56 4Z" fill="#3a1d0a"/><path d="M23 54C18 22 82 22 77 54C74 40 66 36 50 36S26 40 23 54Z" fill="#5b3216"/>${kopf}
      <path d="M26 46C28 30 44 28 54 28C52 36 38 40 26 46Z" fill="#6d3d1a"/><path d="M54 28C66 28 74 36 74 46C68 38 58 38 54 28Z" fill="#4a270f"/>${miene(art)}<circle cx="26.5" cy="60" r="2.6" fill="#e8ab2e"/><circle cx="73.5" cy="60" r="2.6" fill="#e8ab2e"/><path d="M40 86Q50 94 60 86" stroke="#e8ab2e" stroke-width="2" fill="none"/>`,
  };
  const gegner = (staerke, art = 'ruhig') => `<svg class="gesicht" viewBox="0 0 100 100" role="img" aria-label="${GEGNER[staerke].name}"><circle cx="50" cy="50" r="50" fill="#d9a35c"/><path d="M50 0A50 50 0 0 1 50 100A70 70 0 0 0 50 0Z" fill="#c18a45"/><g clip-path="url(#rund)">${FIGUR[staerke](art)}</g><circle cx="50" cy="50" r="48" fill="none" stroke="#f4dfb4" stroke-width="4"/></svg>`;

  // Startbild: Stube am Abend, Berge im Fenster, Lampe über dem Tisch, Krügerl und Kreidetafel
  function stube(stand) {
    const bretter = Array.from({ length: 11 }, (_, i) => `<path d="M${i * 52} 0V230" stroke="#4a2814" stroke-width="2.5"/><path d="M${i * 52 + 2.5} 0V230" stroke="#8d5730" stroke-width="1"/>`).join('');
    const karo = (x, w) => `<svg x="${x}" y="34" width="${w}" height="150" viewBox="0 0 ${w} 150"><path d="M0 0H${w}Q${w - 6} 80 ${w > 30 ? 8 : 6} 150H0Z" fill="#fff4e2"/>${[8, 28, 48, 68, 88, 108, 128].map(y => `<path d="M0 ${y}H${Math.max(12, w - y * 0.18)}" stroke="#c9252c" stroke-width="8" opacity=".75"/>`).join('')}<path d="M8 0V150M24 0V90" stroke="#c9252c" stroke-width="7" opacity=".5"/></svg>`;
    return `<svg class="stube" viewBox="0 0 520 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="himmel" x2="0" y2="1"><stop stop-color="#4c5b92"/><stop offset=".55" stop-color="#e58a6c"/><stop offset="1" stop-color="#fbc777"/></linearGradient>
        <linearGradient id="bier" x2="1"><stop stop-color="#f7bd3b"/><stop offset="1" stop-color="#d98213"/></linearGradient>
        <linearGradient id="platte" x2="0" y2="1"><stop stop-color="#b9763f"/><stop offset="1" stop-color="#8a4f26"/></linearGradient>
        <radialGradient id="schein"><stop stop-color="#ffe2a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>
      <rect width="520" height="240" fill="#713f20"/>${bretter}<ellipse cx="270" cy="110" rx="270" ry="150" fill="url(#schein)"/>
      <svg x="62" y="38" width="150" height="138" viewBox="0 0 150 138"><rect width="150" height="138" fill="url(#himmel)"/><circle cx="112" cy="78" r="13" fill="#ffe9b0"/>
        <path d="M0 96L28 52L46 74L74 30L104 78L122 58L150 92V138H0Z" fill="#6c6391"/><path d="M74 30L88 52L78 50L72 58L64 46ZM28 52L36 62L28 60L22 62Z" fill="#fff3ea"/>
        <path d="M0 108Q40 84 78 104T150 98V138H0Z" fill="#3f6148"/><path d="M0 122Q50 104 150 120V138H0Z" fill="#2c4a37"/>
        <path d="M36 112V92H46V112Z" fill="#fff3e2"/><path d="M35 92C35 86 40 86 40 80L41 74L42 80C42 86 47 86 47 92Z" fill="#8e1219"/><path d="M46 112V101L58 96L68 101V112Z" fill="#fff3e2"/><path d="M44 102L57 93L71 102Z" fill="#8e1219"/><path d="M52 104h4v4h-4zM60 104h4v4h-4zM39.500 97h3v5h-3z" fill="#fbc04a"/></svg>
      <path d="M62 38H212V176H62Z" fill="none" stroke="#e2b070" stroke-width="9"/><path d="M137 38V176M62 100H212" stroke="#e2b070" stroke-width="6"/><path d="M50 181H224V192H50Z" fill="#e2b070"/><path d="M50 189H224V192H50Z" fill="#a8743c"/>
      ${karo(56, 40)}<g transform="translate(274 0) scale(-1 1)">${karo(56, 40)}</g><path d="M46 30H228" stroke="#d9a441" stroke-width="5" stroke-linecap="round"/>
      <path d="M282 0V34" stroke="#26180d" stroke-width="3"/><path d="M246 66C248 42 264 34 282 34S316 42 318 66Z" fill="#2f6b4c"/><path d="M290 34C306 37 316 46 318 66H298C302 52 298 40 290 34Z" fill="#1d4a33"/><path d="M244 64H320V70H244Z" fill="#e8d9b4"/><ellipse cx="282" cy="71" rx="17" ry="7" fill="#fff6d5"/>
      <path d="M246 70L150 246H414L318 70Z" fill="#ffe2a0" opacity=".16"/>
      <g transform="translate(366 48)"><rect width="112" height="92" rx="3" fill="#b9763f"/><rect x="7" y="7" width="98" height="78" fill="#23292c"/><path d="M56 13V79M13 30H99" stroke="#e9ece4" stroke-width="1.6" opacity=".8"/>
        <text x="32" y="25" class="kreide klein">Du</text><text x="80" y="25" class="kreide klein">Gegner</text><text x="32" y="66" class="kreide">${stand[0]}</text><text x="80" y="66" class="kreide">${stand[1]}</text><path d="M50 -14L20 0M50 -14L92 0" stroke="#26180d" stroke-width="2"/></g>
      <path d="M0 226H520V320H0Z" fill="url(#platte)"/><path d="M0 226H520V233H0Z" fill="#dba063"/><path d="M0 262Q140 256 260 263T520 259M0 296Q180 288 330 297T520 291" stroke="#70401d" stroke-width="2" fill="none" opacity=".6"/>
      <ellipse cx="446" cy="286" rx="52" ry="9" fill="#5f3416" opacity=".6"/>
      <path d="M466 196H484C500 196 500 252 484 254H466V244H480C487 242 487 208 480 206H466Z" fill="#e8f0ee" opacity=".85"/><path d="M404 182H470L466 284Q437 291 408 284Z" fill="url(#bier)"/><path d="M414 190L416 278M430 190V281M446 190V281M460 190L458 278" stroke="#fff3c4" stroke-width="3" opacity=".45"/>
      <g class="blasen" fill="#fff3c4"><circle cx="423" cy="272" r="2.4"/><circle cx="438" cy="276" r="1.9"/><circle cx="453" cy="270" r="2.4"/></g>
      <path d="M398 186C392 172 406 164 414 169C418 158 434 158 440 166C450 158 464 162 464 171C476 170 480 182 472 188C470 196 460 192 456 190C452 202 444 200 442 191C430 197 408 197 398 186Z" fill="#fffaf0"/><path d="M464 171C476 170 480 182 472 188C470 196 460 192 456 190C452 202 444 200 442 191C456 188 466 182 464 171Z" fill="#e6dcc4"/>
    </svg>`;
  }

  const lautsprecher = an => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H8L13 5V19L8 15H4Z" fill="currentColor"/>${an ? '<path d="M16 8.500Q18.500 12 16 15.500M18.500 6Q22.500 12 18.500 18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<path d="M16 9.500L21 14.500M21 9.500L16 14.500" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;

  return { GEGNER, gegner, stube, lautsprecher };
})();
