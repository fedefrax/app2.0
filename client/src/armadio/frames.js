// @ts-nocheck
/**
 * Dal video ai fotogrammi: gira tutto sul dispositivo, il video non viene mai caricato.
 * Si campiona il video, si tengono i momenti più nitidi e si saltano quelli quasi uguali.
 */
export const MAX_SECONDS = 120;
export const MAX_FRAMES = 15;
const wait = (el, ev, ms) => new Promise((ok, ko) => {
  const done = (f, v) => { clearTimeout(t); el.removeEventListener(ev, y); el.removeEventListener('error', n); f(v); };
  const y = () => done(ok), n = () => done(ko, new Error('formato')), t = setTimeout(() => done(ko, new Error('tempo')), ms);
  el.addEventListener(ev, y); el.addEventListener('error', n);
});
/** Impronta 16x16 in grigio e nitidezza (variazione tra pixel vicini). */
function look(ctx, n) {
  const d = ctx.getImageData(0, 0, n, n).data, g = new Float32Array(n * n); let s = 0, lum = 0;
  for (let i = 0; i < g.length; i++) { g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; lum += g[i]; }
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - n] - g[i + n]; s += l * l; }
  const sig = new Float32Array(256), k = n / 16;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sig[Math.floor(y / k) * 16 + Math.floor(x / k)] += g[y * n + x] / (k * k);
  return { sharp: s / g.length, sig, lum: lum / g.length };
}
const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

export async function videoFrames(file, { max = 900, onProgress = () => {}, stopped = () => false } = {}) {
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const ready = wait(v, 'loadeddata', 20000); v.src = url; v.load(); await ready;
    // Alcuni telefoni disegnano solo dopo un avvio, anche brevissimo
    await v.play().then(() => v.pause()).catch(() => {});
    const seek = async (t) => { const w = wait(v, 'seeked', 6000); v.currentTime = t; await w; };
    if (!Number.isFinite(v.duration)) await seek(1e7).catch(() => {});
    const dur = Number.isFinite(v.duration) ? v.duration : v.currentTime;
    if (!(dur > 0) || !v.videoWidth) throw new Error('formato');
    if (dur > MAX_SECONDS + 1) throw new Error('lungo');
    const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
    const step = Math.max(.35, dur / 70), list = [];
    for (let t = Math.min(.1, dur / 2); t < dur; t += step) {
      if (stopped()) return [];
      await seek(t); x.drawImage(v, 0, 0, n, n); list.push({ t, ...look(x, n) }); onProgress(Math.min(1, t / dur));
    }
    // Il migliore di ogni tratto del video, scartando quelli quasi uguali al precedente
    const parts = Math.min(MAX_FRAMES, Math.max(1, Math.ceil(dur / 1.2))), best = [];
    for (let p = 0; p < parts; p++) {
      const seg = list.filter((f) => f.t >= (dur * p) / parts && f.t < (dur * (p + 1)) / parts && f.lum > 12);
      if (!seg.length) continue;
      const b = seg.reduce((a, f) => (f.sharp > a.sharp ? f : a)), last = best[best.length - 1];
      if (last && diff(last.sig, b.sig) < 2.5) { if (b.sharp > last.sharp) best[best.length - 1] = b; continue; }
      best.push(b);
    }
    // Via i fotogrammi mossi: molto meno nitidi della media degli altri
    const mid = best.map((b) => b.sharp).sort((a, b) => a - b)[Math.floor(best.length / 2)] || 0, keep = best.filter((b) => b.sharp >= mid * .2);
    const s = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)), o = document.createElement('canvas');
    o.width = Math.round(v.videoWidth * s); o.height = Math.round(v.videoHeight * s); const ox = o.getContext('2d'), out = [];
    for (const b of keep) { if (stopped()) return []; await seek(b.t); ox.drawImage(v, 0, 0, o.width, o.height); out.push({ data: o.toDataURL('image/jpeg', .78), w: o.width, h: o.height }); }
    return out;
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}

export async function photoFrame(file, max = 900) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = () => ko(new Error('formato')); img.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL('image/jpeg', .78), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}

/** Ritaglia un capo dal fotogramma. box: [x0, y0, x1, y1] da 0 a 1000; null = fotogramma intero. */
export async function cropFrame(f, box, max = 420) {
  const img = new Image(); await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = f.data; });
  let x = 0, y = 0, w = img.width, h = img.height;
  if (box) {
    const [a, b, c, d] = box.map((n) => n / 1000), px = (c - a) * .1, py = (d - b) * .1;
    x = Math.max(0, a - px) * w; y = Math.max(0, b - py) * h; const x1 = Math.min(1, c + px) * w, y1 = Math.min(1, d + py) * h; w = x1 - x; h = y1 - y;
  }
  const s = Math.min(1, max / Math.max(w, h)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w * s)); o.height = Math.max(1, Math.round(h * s));
  o.getContext('2d').drawImage(img, x, y, w, h, 0, 0, o.width, o.height);
  return o.toDataURL('image/jpeg', .75);
}
