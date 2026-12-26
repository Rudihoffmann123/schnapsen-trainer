/* Coach: vergleicht deine Karte mit der besten und sagt in einfachen Worten, warum. */
const Coach = (() => {
  const prozent = x => Math.round(100 * x);
  const mal = zug => `${prozent(zug.sieg)} von 100`;

  // z ist der Stand vor dem Zug, zuege das Ergebnis von D.bewerten, gespielt = { k, zu }
  function urteil(z, zuege, gespielt) {
    const best = zuege[0];
    const mein = zuege.find(b => b.k === gespielt.k && b.zu === gespielt.zu);
    const a = D.abstand(best, mein);
    if (R.kannTauschen(z)) {
      return { art: 'mittel', text: `Du hättest den ${K.name(z.trumpf * 5)}en gegen ${K.name(z.offen)} tauschen können. Das zahlt sich fast immer aus.` };
    }
    if (!a.sicher || a.punkte < 0.15) return { art: 'gut', text: 'Gut gespielt.' };
    const besser = `Besser: ${zugName(best, mein)}. `, warum = grund(z, mein, best), zahlen = vergleich(z, mein, best);
    // Am Tisch ist wenig Platz: dort nur der Grund, die Zahlen kommen in der Übersicht nach dem Spiel dazu.
    return { art: a.punkte < 0.5 ? 'mittel' : 'schlecht', text: besser + warum + zahlen, kurz: besser + (warum || zahlen) };
  }

  function zugName(best, mein) {
    if (best.zu && !mein.zu) return `zudrehen und ${K.name(best.k)}`;
    if (!best.zu && mein.zu) return `offen lassen und ${K.name(best.k)}`;
    return K.name(best.k);
  }

  function vergleich(z, mein, best) {
    if (best.werte.length === 1) {
      if (best.punkte > 0 && mein.punkte < 0) return 'Damit hättest du sicher gewonnen.';
      return best.punkte > 0 ? 'Damit wären mehr Punkte drin gewesen.' : 'Damit hättest du weniger Punkte verloren.';
    }
    if (prozent(best.sieg) > prozent(mein.sieg)) return `Das gewinnt ${mal(best)} Spielen statt ${prozent(mein.sieg)}.`;
    return 'Das bringt im Schnitt mehr Punkte.';
  }

  function grund(z, mein, best) {
    const p = R.dran(z), hand = z.hand[p];
    if (best.zu !== mein.zu) return best.zu ? 'Dein Blatt ist stark genug zum Zudrehen. ' : 'Zum Zudrehen ist das Blatt zu schwach. ';
    if (z.tisch < 0) {
      if (R.ansageWert(hand, best.k, z.trumpf) && !R.ansageWert(hand, mein.k, z.trumpf)) return 'Du hast eine Ansage liegen lassen. ';
      if (R.ansageWert(hand, mein.k, z.trumpf)) return '';
      if (D.paarMoeglich(z, p, mein.k) && !D.paarMoeglich(z, p, best.k)) return 'Aus deiner Karte hätte noch ein Paar werden können. ';
      const ass = mein.k + 1;
      if (R.rang(mein.k) === 3 && !((hand | z.gespielt) >> ass & 1) && !R.streng(z)) return 'Das Ass ist noch draußen und sticht deinen Zehner. ';
      if (R.farbe(mein.k) === z.trumpf && R.farbe(best.k) !== z.trumpf && !R.streng(z)) return 'Trumpf brauchst du später noch, wenn Farbzwang gilt. ';
      return '';
    }
    const meinStich = R.sticht(mein.k, z.tisch, z.trumpf), bestStich = R.sticht(best.k, z.tisch, z.trumpf);
    if (bestStich && !meinStich) return `Der Stich hätte dir ${R.wert(z.tisch) + R.wert(best.k)} Augen gebracht. `;
    if (meinStich && !bestStich) return 'Für diesen Stich war die Karte zu schade. ';
    if (!meinStich && R.wert(mein.k) > R.wert(best.k)) return `Du hast dem Gegner ${R.wert(mein.k)} Augen dazugegeben. `;
    if (D.paarMoeglich(z, p, mein.k) && !D.paarMoeglich(z, p, best.k)) return 'Aus deiner Karte hätte noch ein Paar werden können. ';
    return '';
  }

  // Alle Möglichkeiten mit Balken, für den Knopf „Tipp“
  function tippHtml(z, zuege) {
    const best = zuege[0];
    const sicher = best.werte.length === 1;
    const zeilen = zuege.slice(0, 6).map(b => `
      <li><span class="mini">${K.bild(b.k)}</span>
        <span class="tipptext"><b>${K.name(b.k)}${b.zu ? ', zugedreht' : ''}</b>
        <span class="balken"><i style="width:${prozent(b.sieg)}%"></i></span></span>
        <span class="tippzahl">${sicher ? (b.punkte > 0 ? `+${b.punkte}` : b.punkte) : prozent(b.sieg) + ' %'}</span></li>`).join('');
    const satz = sicher
      ? 'Der Talon ist weg, darum lässt sich alles genau ausrechnen. Die Zahl zeigt, wie viele Punkte die Karte bringt.'
      : 'Die Zahl zeigt, wie oft du mit dieser Karte gewinnst. Gereiht ist nach Punkten im Schnitt.';
    const verloren = zuege.every(b => b.sieg < 0.03) ? '<p><b>Das Spiel ist kaum mehr zu gewinnen.</b> Jetzt geht es darum, möglichst wenig Punkte zu verlieren.</p>' : '';
    return `<h2>${best.zu ? 'Zudrehen und ' : ''}${K.name(best.k)} ${z.tisch < 0 ? 'ausspielen' : 'zugeben'}</h2>
      ${R.kannTauschen(z) ? `<p><b>Zuerst den ${K.name(z.trumpf * 5)}en tauschen.</b></p>` : ''}
      ${verloren}<p class="leise">${satz}</p><ul class="tippliste">${zeilen}</ul>`;
  }

  return { urteil, tippHtml };
})();
