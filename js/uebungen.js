/* Die vier Übungen. Spieler 0 bist immer du. */
const Uebungen = (() => {
  const karten = (liste, klasse = '') => `<div class="kartenreihe ${klasse}">${liste.map(k => `<span>${K.bild(k)}</span>`).join('')}</div>`;
  const hand = z => karten(K.sortiert(z.hand[0], z.trumpf));
  const schwierigkeit = id => Math.min(4, Math.floor((App.daten.stat.uebung[id]?.serie || 0) / 3));

  // Gemeinsamer Rahmen: Titel, Aufgabe, danach Auflösung mit „Nächste Aufgabe“.
  function rahmen(feld, titel, html) {
    feld.innerHTML = App.kopf(titel) + `<div class="uebung">${html}</div>`;
    window.scrollTo(0, 0);
  }

  function aufloesen(feld, id, richtig, text, nochmal) {
    const u = App.ergebnisMerken(id, richtig);
    const box = feld.querySelector('.antworten');
    App.ton(richtig ? 'richtig' : 'falsch', { stufe: u.serie - 1 });
    if (richtig) FX.funken(box); else FX.ruck(box);
    box.innerHTML = `<div class="urteil ${richtig ? 'gut' : 'schlecht'}"><b>${richtig ? 'Richtig.' : 'Leider nein.'}</b> ${text}</div>
      <p class="leise">${u.richtig} von ${u.gesamt} richtig, ${u.serie} in Folge.</p><button class="knopf haupt">Nächste Aufgabe</button>`;
    box.querySelector('button').onclick = nochmal;
    box.scrollIntoView({ block: 'nearest' });
  }

  // Zeigt gespielte Stiche einzeln und ruft danach fragen() auf.
  function sticheZeigen(feld, titel, z, fragen) {
    let i = 0;
    const zeigen = () => {
      App.ton('karte');
      if (i === z.verlauf.length) return fragen();
      const s = z.verlauf[i++];
      const wer = p => (p === 0 ? 'Du' : 'Gegner');
      rahmen(feld, titel, `<p class="schritt">Stich ${i} von ${z.verlauf.length}, Trumpf ist ${K.farbName(z.trumpf)} ${K.farbBild(z.trumpf)}</p>
        <div class="stichpaar"><figure>${K.bild(s.erste)}<figcaption>${wer(s.von)}</figcaption></figure>
        <figure>${K.bild(s.zweite)}<figcaption>${wer(1 - s.von)}</figcaption></figure></div>
        <p class="ansagezeile">${s.ansage ? `${s.von === 0 ? 'Du sagst' : 'Der Gegner sagt'} ${s.ansage} an.` : ''}</p>
        <p class="gewinner ${s.gewinner === 0 ? 'mein' : 'sein'}">${s.gewinner === 0 ? 'Dein Stich' : 'Stich für den Gegner'}</p>
        <button class="knopf haupt">${i === z.verlauf.length ? 'Zur Frage' : 'Nächster Stich'}</button>`);
      feld.querySelector('.uebung .knopf').onclick = zeigen;
    };
    zeigen();
  }

  function standNachStichen(n) {
    let z = null;
    while (!z) z = D.vorspielen(s => s.verlauf.length === n, Math.random);
    return z;
  }

  /* ---- Augen mitzählen ---- */
  function zaehlen(feld) {
    const titel = 'Augen mitzählen', stufe = schwierigkeit('zaehlen');
    const z = standNachStichen(2 + stufe);
    const wen = stufe >= 1 && Math.random() < 0.5 ? 1 : 0;
    const richtig = z.augen[wen];
    sticheZeigen(feld, titel, z, () => {
      const auswahl = new Set([richtig]);
      while (auswahl.size < 4) {
        const x = richtig + (Math.random() < 0.5 ? -1 : 1) * [1, 2, 3, 4, 7, 10, 11, 20][Math.floor(Math.random() * 8)];
        if (x >= 0) auswahl.add(x);
      }
      rahmen(feld, titel, `<h2>Wie viele Augen ${wen === 0 ? 'hast du' : 'hat der Gegner'}?</h2>
        <div class="antworten zahlen">${[...auswahl].sort((a, b) => a - b).map(x => `<button class="knopf" data-x="${x}">${x}</button>`).join('')}</div>`);
      feld.querySelectorAll('[data-x]').forEach(b => {
        b.onclick = () => aufloesen(feld, 'zaehlen', +b.dataset.x === richtig, rechnung(z, wen), () => zaehlen(feld));
      });
    });
  }

  function rechnung(z, wen) {
    const teile = z.verlauf.filter(s => s.gewinner === wen).map(s => `${R.wert(s.erste)} + ${R.wert(s.zweite)}`);
    const ansagen = z.verlauf.filter(s => s.von === wen && s.ansage).map(s => s.ansage);
    const wer = wen === 0 ? 'Du hast' : 'Der Gegner hat';
    if (!teile.length) return `${wer} noch keinen Stich, also 0 Augen.${ansagen.length ? ' Die Ansage zählt erst mit dem ersten Stich.' : ''}`;
    return `${wer} ${z.augen[wen]} Augen: ${teile.join(', dann ')}${ansagen.length ? `, dazu ${ansagen.join(' und ')} angesagt` : ''}.`;
  }

  /* ---- Was ist noch draußen? ---- */
  function merken(feld) {
    const titel = 'Was ist noch draußen?', stufe = schwierigkeit('merken');
    const z = standNachStichen(2 + Math.min(3, stufe));
    const f = stufe === 0 ? z.trumpf : Math.floor(Math.random() * 4);
    let gesehen = z.hand[0] | z.gespielt;
    if (z.talon.length) gesehen |= 1 << z.offen;
    const richtig = R.farbMaske(f) & ~gesehen;
    sticheZeigen(feld, titel, z, () => {
      let wahl = 0;
      rahmen(feld, titel, `<h2>Welche ${K.farbName(f)}-Karten hast du noch nicht gesehen?</h2>
        <div class="kartenreihe waehlbar">${[4, 3, 2, 1, 0].map(r => `<button aria-pressed="false" data-k="${f * 5 + r}">${K.bild(f * 5 + r)}</button>`).join('')}</div>
        <p class="leise">Tipp alle an, die beim Gegner oder im Talon sind. Es können auch keine sein.</p>
        <div class="antworten"><button class="knopf haupt">Fertig</button></div>
        <h3>Deine Karten jetzt</h3>${hand(z)}${z.talon.length ? `<h3>Offene Trumpfkarte</h3>${karten([z.offen])}` : ''}`);
      const knoepfe = feld.querySelectorAll('[data-k]');
      knoepfe.forEach(b => {
        b.onclick = () => { App.ton('klick'); wahl ^= 1 << b.dataset.k; b.setAttribute('aria-pressed', String(!!(wahl >> b.dataset.k & 1))); };
      });
      feld.querySelector('.antworten .knopf').onclick = () => {
        knoepfe.forEach(b => { b.disabled = true; });
        const namen = R.liste(richtig).reverse().map(K.name).join(', ');
        aufloesen(feld, 'merken', wahl === richtig, namen ? `Noch draußen: ${namen}.` : `Von ${K.farbName(f)} ist nichts mehr draußen.`, () => merken(feld));
      };
    });
  }

  /* ---- Zudrehen oder nicht? ---- */
  function zudrehen(feld) {
    rahmen(feld, 'Zudrehen oder nicht?', '<p class="leise">Aufgabe wird gesucht …</p>');
    setTimeout(() => {
      if (!feld.querySelector('.uebung') || location.hash !== '#zudrehen') return;
      const a = D.aufgabeZudrehen(), z = a.z;
      const stiche = n => (n === 0 ? 'keinen Stich' : n === 1 ? '1 Stich' : `${n} Stiche`);
      const warte = p => (z.warte[p] ? ` und ${z.warte[p]} angesagt` : '');
      rahmen(feld, 'Zudrehen oder nicht?', `<p>Du spielst aus. Du hast <b>${z.augen[0]} Augen</b> (${stiche(z.stiche[0])}${warte(0)}), der Gegner <b>${z.augen[1]}</b> (${stiche(z.stiche[1])}${warte(1)}).</p>
        <h3>Trumpf, noch ${z.talon.length} Karten im Talon</h3>${karten([z.offen])}
        <h3>Deine Karten</h3>${hand(z)}
        ${z.gespielt ? `<h3>Schon gespielt</h3>${karten(K.sortiert(z.gespielt, z.trumpf), 'klein')}` : ''}
        <div class="antworten zwei"><button class="knopf" data-zu="1">Zudrehen</button><button class="knopf" data-zu="">Offen lassen</button></div>`);
      feld.querySelectorAll('[data-zu]').forEach(b => {
        b.onclick = () => aufloesen(feld, 'zudrehen', !!b.dataset.zu === a.richtig, zudrehenText(a), () => zudrehen(feld));
      });
    }, 30);
  }

  function zudrehenText(a) {
    const p = x => `${Math.round(100 * x.sieg)} von 100`;
    const schnitt = x => `${x.punkte >= 0 ? '+' : '−'}${Math.abs(x.punkte).toFixed(1).replace('.', ',')}`;
    return `${a.richtig ? 'Zudrehen ist besser' : 'Offen lassen ist besser'}, am besten mit ${K.name((a.richtig ? a.zu : a.offen).k)}.
      Zugedreht gewinnst du ${p(a.zu)} Spielen (${schnitt(a.zu)} Punkte im Schnitt), offen ${p(a.offen)} (${schnitt(a.offen)}).`;
  }

  /* ---- Endspiel ---- */
  function endspiel(feld) {
    const { z, zuege, linie } = D.aufgabeEndspiel(3 + Math.min(2, schwierigkeit('endspiel')));
    rahmen(feld, 'Endspiel gewinnen', `<p>Der Talon ist weg, es gilt Farb- und Stichzwang. Du spielst aus. Du hast <b>${z.augen[0]}</b> Augen, der Gegner <b>${z.augen[1]}</b>. Nur eine Karte gewinnt.</p>
      <p class="schritt">Trumpf ist ${K.farbName(z.trumpf)} ${K.farbBild(z.trumpf)}</p>
      <h3>Karten vom Gegner</h3>${karten(K.sortiert(z.hand[1], z.trumpf))}
      <p class="leise">Die kannst du wissen: Es ist alles, was noch nicht gefallen ist.</p>
      <h3>Welche spielst du aus?</h3>
      <div class="kartenreihe waehlbar">${K.sortiert(z.hand[0], z.trumpf).map(k => `<button data-k="${k}">${K.bild(k)}</button>`).join('')}</div>
      <div class="antworten"></div>`);
    const knoepfe = feld.querySelectorAll('[data-k]');
    knoepfe.forEach(b => {
      b.onclick = () => {
        knoepfe.forEach(x => { x.disabled = true; x.classList.toggle('richtig', +x.dataset.k === zuege[0].k); });
        aufloesen(feld, 'endspiel', +b.dataset.k === zuege[0].k, linieText(linie, zuege[0]), () => endspiel(feld));
      };
    });
  }

  function linieText(l, best) {
    const zeilen = l.stiche.map(s => `<li>${s.von === 0 ? 'Du' : 'Gegner'}: ${K.name(s.erste)}${s.ansage ? ` (${s.ansage} angesagt)` : ''}, ${s.von === 0 ? 'Gegner' : 'du'}: ${K.name(s.zweite)}. ${s.gewinner === 0 ? 'Dein Stich.' : 'Stich für den Gegner.'}</li>`);
    if (l.offen) zeilen.push(`<li>Du: ${K.name(l.offen.erste)}, ${l.offen.ansage} angesagt.</li>`);
    const schluss = l.ausgemeldet ? `Du hast ${l.augen[0]} Augen und meldest aus.` : 'Der letzte Stich gehört dir.';
    return `${K.name(best.k)} gewinnt. So läuft es, wenn beide richtig spielen:<ol>${zeilen.join('')}</ol>${schluss}`;
  }

  return { zaehlen, merken, zudrehen, endspiel };
})();
