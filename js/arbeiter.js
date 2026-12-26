/* Rechnet im Hintergrund, damit die Animationen nicht ruckeln. Wird von denken.js gestartet. */
importScripts('regeln.js', 'denker.js');
onmessage = e => {
  const { id, art, args } = e.data;
  postMessage({ id, ergebnis: D[art](...args) });
};
