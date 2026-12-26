/* Bewegung: Karten fliegen von ihrem alten an ihren neuen Platz. Weiß nichts von den Spielregeln.
   Karten tragen data-id, feste Orte (Talon, Stichhaufen …) tragen data-ort.
   Bei „Animationen aus“ (App oder Gerät) gibt es keine Flüge. */
const FX = (() => {
  let still = false;
  const ebene = document.getElementById('effekte');
  const bremse = p => 1 - (1 - p) ** 2.6;

  function lage(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, dreh: parseFloat(getComputedStyle(el).rotate) || 0 };
  }

  // Merkt sich vor dem Neuzeichnen, wo alles liegt.
  function merken(feld) {
    const orte = new Map();
    feld.querySelectorAll('[data-id]').forEach(el => orte.set(el.dataset.id, lage(el)));
    feld.querySelectorAll('[data-ort]').forEach(el => orte.set('ort-' + el.dataset.ort, lage(el)));
    return orte.size ? orte : null;
  }

  // Lässt el von einem gemerkten Ort hereinfliegen und satt aufsetzen. decke: Bild, das bis zur Hälfte oben liegt (Karte dreht sich um).
  function flug(el, von, { nach = lage(el), verzug = 0, dauer = 430, bogen = 34, decke = '' } = {}) {
    if (still || !von) return;
    const dx = von.x - nach.x, dy = von.y - nach.y, s = von.w / nach.w;
    const weit = Math.hypot(dx, dy);
    if (weit < 2 && Math.abs(s - 1) < 0.02 && !decke) return;
    const zeit = { duration: weit < 30 && !decke ? 220 : dauer, delay: verzug, fill: 'backwards' };
    const hoch = weit < 30 ? 0 : bogen;
    const bilder = Array.from({ length: 11 }, (_, i) => {
      const q = bremse(i / 10), welle = Math.sin(Math.PI * q);
      return { translate: `${dx * (1 - q)}px ${dy * (1 - q) - hoch * welle}px`, scale: s + (1 - s) * q + (hoch ? 0.16 * welle : 0), rotate: `${von.dreh + (nach.dreh - von.dreh) * q}deg`, offset: i / 10 * 0.86 };
    });
    if (hoch) bilder.push({ scale: 0.95, offset: 0.93 });
    bilder.push({ translate: '0px 0px', scale: 1, rotate: `${nach.dreh}deg`, offset: 1 });
    el.style.zIndex = 5;
    const lauf = el.animate(bilder, zeit);
    lauf.onfinish = () => { el.style.zIndex = ''; };
    if (decke) umdrehen(el, decke, zeit);
  }

  function umdrehen(el, decke, zeit) {
    const d = document.createElement('i');
    d.className = 'decke';
    d.innerHTML = decke;
    el.append(d);
    el.animate([{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(90deg)', offset: 0.45 }, { transform: 'perspective(500px) rotateY(0)' }], zeit);
    const lauf = d.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.451 }, { opacity: 0 }], zeit);
    lauf.onfinish = lauf.oncancel = () => d.remove();
  }

  // Nach dem Neuzeichnen: jede Karte fliegt vom alten Platz her, neue kommen vom Talon oder aus der Hand des Gegners.
  function nachziehen(feld, vorher, { ruecken, zieht = 0, zuKarte = '' }) {
    if (!vorher || still) return;
    const talon = vorher.get('ort-talon'), hand = vorher.get('ort-gegner');
    // Zuerst alles messen, dann erst bewegen: abwechselnd würde der Browser jedes Mal neu rechnen.
    const alle = [...feld.querySelectorAll('[data-id]')].map(el => ({ el, id: el.dataset.id, nach: lage(el), ort: el.closest('.hand, .verdeckt')?.classList[0] }));
    alle.forEach(({ el, id, nach, ort }, i) => {
      const alt = vorher.get(id);
      if (alt) return flug(el, alt, { nach });
      if (id === 'zu') return flug(el, nach, { nach, decke: zuKarte, dauer: 520 });
      if (ort === 'hand') return flug(el, talon, { nach, decke: ruecken, verzug: zieht === 0 ? 0 : 170 });
      if (ort === 'verdeckt') return id[0] === 'k' ? flug(el, nach, { nach, decke: ruecken, verzug: 60 * i }) : flug(el, talon, { nach, verzug: zieht === 1 ? 0 : 170 });
      return flug(el, hand, { nach, decke: ruecken, dauer: 480 });
    });
  }

  // Geben wie am Tisch: 3 und 3, Trumpf aufdecken, 2 und 2. Gibt die Dauer zurück.
  function geben(feld, vorhand, ruecken, beiKarte) {
    if (still) return 0;
    const von = lage(feld.querySelector('[data-ort=talon]')), takt = 105;
    const meine = [...feld.querySelectorAll('.hand [data-id]')], seine = [...feld.querySelectorAll('.verdeckt [data-id]')];
    const [erst, dann] = vorhand === 0 ? [meine, seine] : [seine, meine];
    const folge = [...erst.slice(0, 3), ...dann.slice(0, 3), feld.querySelector('.offen'), ...erst.slice(3), ...dann.slice(3)];
    const ziele = folge.map(lage);
    folge.forEach((el, i) => {
      flug(el, von, { nach: ziele[i], verzug: 120 + i * takt, dauer: 480, bogen: 60, decke: seine.includes(el) ? '' : ruecken });
      beiKarte(120 + i * takt);
    });
    return 120 + folge.length * takt + 480;
  }

  // Die stechende Karte hebt sich und leuchtet auf, bevor der Stich eingezogen wird.
  function siegkarte(el) {
    if (still || !el) return;
    const ring = document.createElement('i');
    ring.className = 'ring';
    el.append(ring);
    const zeit = { duration: 620, delay: 470, fill: 'both', easing: 'ease-out' };
    el.style.zIndex = 4;
    el.animate([{ scale: 1 }, { scale: 1.16, offset: 0.35 }, { scale: 1.08 }], { ...zeit, fill: 'forwards' });
    ring.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0.85 }], zeit);
  }

  // Der Stich wandert verdeckt auf den Haufen des Gewinners.
  function einsammeln(feld, wer, ruecken) {
    if (still) return;
    const ziel = lage(feld.querySelector(`[data-ort=haufen${wer}]`));
    const karten = [...feld.querySelectorAll('.stich [data-id]')], lagen = karten.map(lage);
    karten.forEach((el, i) => {
      const von = lagen[i], zeit = { duration: 420, delay: i * 45, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' };
      el.animate([{ translate: '0 0' }, { translate: `${ziel.x - von.x}px ${ziel.y - von.y}px`, scale: ziel.w / von.w, rotate: `${ziel.dreh + 180}deg` }], zeit);
      const d = document.createElement('i');
      d.className = 'decke';
      d.innerHTML = ruecken;
      el.append(d);
      d.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 1 }], zeit);
    });
  }

  // Ein Element, das kurz über der Seite schwebt und dann verschwindet
  function fluechtig(klasse, x, y, inhalt, bilder, zeit) {
    const el = document.createElement('div');
    el.className = klasse;
    el.innerHTML = inhalt;
    el.style.cssText = `left:${x}px;top:${y}px`;
    ebene.append(el);
    const lauf = el.animate(bilder, { fill: 'both', ...zeit });
    lauf.onfinish = lauf.oncancel = () => el.remove();
  }
  const MITTE = 'translate(-50%,-50%)';

  // 20er oder 40er: beide Karten werden gezeigt, der Wert knallt als Stempel darauf.
  function ansage(feld, bilder, wert) {
    const o = lage(feld.querySelector('.mitte'));
    fluechtig('ansagebild' + (wert === 40 ? ' gross' : ''), o.x, o.y, `<span>${bilder[0]}</span><span>${bilder[1]}</span><b>${wert}</b>`,
      [{ opacity: 0, transform: MITTE + ' scale(.6)' }, { opacity: 1, transform: MITTE + ' scale(1.06)', offset: 0.12 }, { opacity: 1, transform: MITTE, offset: 0.2 }, { opacity: 1, transform: MITTE, offset: 0.85 }, { opacity: 0, transform: MITTE + ' scale(.9)' }], { duration: 1500 });
  }
  function spruch(text, el) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    fluechtig('spruch', r.left + 6, r.bottom + 10, text, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.08 }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'none', offset: 0.88 }, { opacity: 0, transform: 'none' }], { duration: 2200 });
  }
  function schweb(text, el) {
    const o = lage(el);
    fluechtig('schweb', Math.min(o.x, innerWidth - 40), Math.max(o.y, 120), text, [{ opacity: 0, transform: MITTE + ' scale(.4)' }, { opacity: 1, transform: MITTE + ' translateY(-22px) scale(1.2)', offset: 0.25 }, { opacity: 1, transform: MITTE + ' translateY(-28px)', offset: 0.7 }, { opacity: 0, transform: MITTE + ' translateY(-50px)' }], { duration: 1300 });
  }
  function stempel(text, art, feld) {
    const o = lage(feld.querySelector('.mitte'));
    fluechtig('stempel ' + art, o.x, o.y, text, still ? [{ opacity: 1 }, { opacity: 1 }]
      : [{ opacity: 0, transform: MITTE + ' rotate(-8deg) scale(2.6)' }, { opacity: 1, transform: MITTE + ' rotate(-8deg) scale(.94)', offset: 0.13 }, { opacity: 1, transform: MITTE + ' rotate(-8deg)', offset: 0.18 }, { opacity: 1, transform: MITTE + ' rotate(-8deg)' }], { duration: 1500 });
  }
  // Farbzeichen regnen herunter, wenn du gewinnst.
  function regen(zeichen, anzahl) {
    if (still) return;
    for (let i = 0; i < anzahl; i++) {
      const seite = (Math.random() - 0.5) * 140, dreh = (Math.random() - 0.5) * 900;
      fluechtig('flocke', Math.random() * innerWidth, -40, zeichen[i % zeichen.length], [{ transform: 'none' }, { transform: `translate(${seite}px,${innerHeight + 90}px) rotate(${dreh}deg)` }],
        { duration: 1500 + Math.random() * 1300, delay: Math.random() * 700, easing: 'cubic-bezier(.35,.1,.8,.8)' });
    }
  }
  function funken(el) {
    if (still || !el) return;
    const o = lage(el);
    for (let i = 0; i < 18; i++) {
      const w = Math.random() * 2 * Math.PI, weit = 50 + Math.random() * 90, x = Math.cos(w) * weit, y = Math.sin(w) * weit * 0.8;
      fluechtig('funke', o.x, o.y, '', [{ transform: 'scale(1.5)', opacity: 1 }, { transform: `translate(${x}px,${y - 14}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * 1.1}px,${y + 40}px) scale(.2)`, opacity: 0 }], { duration: 600 + Math.random() * 400, easing: 'cubic-bezier(.15,.7,.4,1)' });
    }
  }
  function ruck(el, weit = 6) {
    if (still || !el) return;
    el.animate([0, -1, 0.8, -0.5, 0.3, 0].map(f => ({ translate: `${f * weit}px 0` })), { duration: 340, easing: 'ease-out' });
  }
  const leeren = () => { ebene.innerHTML = ''; };

  return { setzStill: x => { still = x; }, lage, merken, flug, siegkarte, nachziehen, geben, einsammeln, ansage, spruch, schweb, stempel, regen, funken, ruck, leeren };
})();
