/* Maschera dello sfondo con l'AI nel dispositivo (public/ai/worker.js).
 * aiMask(canvas, onMsg) dà una maschera 320x320 (0-255) oppure null: in quel caso l'app usa il metodo a colori.
 * Il modello (55 MB) si scarica una volta sola e resta nella memoria del dispositivo. */
const N = 320, KEY = 'armadio_bgai';
const get = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
const set = v => { try { v ? localStorage.setItem(KEY, String(v)) : localStorage.removeItem(KEY); } catch {} };
let W = null, off = false, busy = false, idle = 0;
const close = () => { clearTimeout(idle); if (W) W.terminate(); W = null; };
export async function aiMask(canvas, onMsg = () => {}) {
  // due chiusure improvvise durante il calcolo: il telefono non ce la fa, non si riprova più
  if (off || busy || get() >= 2 || typeof Worker !== 'function' || (navigator.connection && navigator.connection.saveData)) return null;
  busy = true; clearTimeout(idle);
  const n0 = get();
  try {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, N, N);
    const px = x.getImageData(0, 0, N, N).data;
    W ??= new Worker(`${import.meta.env.BASE_URL}ai/worker.js`);
    const mask = await new Promise((ok, no) => {
      let timer; const wait = ms => { clearTimeout(timer); timer = setTimeout(() => no(new Error('lento')), ms); };
      wait(30000); // senza notizie per 30 secondi durante il download, 60 durante il calcolo
      W.onerror = () => { clearTimeout(timer); no(new Error('worker')); };
      W.onmessage = ({data}) => {
        if (data.t === 'load') { wait(30000); onMsg(`Scarico l’AI, solo la prima volta: ${Math.round(data.got / 1e6)} di ${Math.round(data.tot / 1e6)} MB`); }
        else if (data.t === 'start') { wait(60000); set(n0 + 1); onMsg('Tolgo lo sfondo…'); }
        else { clearTimeout(timer); data.t === 'mask' ? ok(data.m) : no(new Error(data.e)); }
      };
      W.postMessage({px});
    });
    set(0); idle = setTimeout(close, 90000); // dopo un po' libera la memoria
    return mask;
  } catch (e) {
    console.warn('[Sfondo] AI non disponibile, uso il metodo a colori:', e.message);
    set(n0); close(); if (e.message !== 'vuota' && e.message !== 'download') off = true;
    return null;
  } finally { busy = false; }
}
