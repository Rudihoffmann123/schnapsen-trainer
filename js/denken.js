/* Schickt Rechenaufträge an den Hintergrund. Geht das am Gerät nicht, wird direkt gerechnet.
   Benutzung: const zuege = await Denken.fragen('bewerten', stand, 0, { ms: 250 }) */
const Denken = (() => {
  const offen = new Map();
  let arbeiter = null, nr = 0;

  function direkt() {
    arbeiter = null;
    offen.forEach(({ fertig, art, args }) => fertig(D[art](...args)));
    offen.clear();
  }
  try {
    arbeiter = new Worker('js/arbeiter.js');
    arbeiter.onmessage = e => {
      offen.get(e.data.id)?.fertig(e.data.ergebnis);
      offen.delete(e.data.id);
    };
    arbeiter.onerror = direkt;
  } catch { arbeiter = null; }

  const fragen = (art, ...args) => new Promise(fertig => {
    offen.set(++nr, { fertig, art, args });
    if (arbeiter) arbeiter.postMessage({ id: nr, art, args });
    else setTimeout(direkt, 0);
  });
  return { fragen };
})();
