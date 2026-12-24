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

/* Verso di ripresa scritto nel video (box tkhd), in gradi orari. Alcuni telefoni lo ignorano
   quando disegnano il fotogramma: in quel caso lo applichiamo noi. */
function tkhdRotation(buf) {
  const d = new DataView(buf), u8 = new Uint8Array(buf);
  for (let i = 4; i + 92 < u8.length; i++) {
    if (u8[i] !== 0x74 || u8[i + 1] !== 0x6b || u8[i + 2] !== 0x68 || u8[i + 3] !== 0x64) continue; // 'tkhd'
    const ver = u8[i + 4], m = i + 8 + (ver === 1 ? 32 : 20) + 16;
    if (m + 44 > u8.length) continue;
    const a = d.getInt32(m) / 65536, b = d.getInt32(m + 4) / 65536, w = d.getUint32(m + 36) / 65536, h = d.getUint32(m + 40) / 65536;
    if (!w || !h) continue; // traccia audio
    return (Math.round(Math.atan2(b, a) * 180 / Math.PI / 90) * 90 + 360) % 360;
  }
  return 0;
}
export async function videoRotation(file) {
  try {
    const head = await file.slice(0, 2 << 20).arrayBuffer(); let r = tkhdRotation(head);
    if (!r && file.size > 2 << 20) r = tkhdRotation(await file.slice(Math.max(0, file.size - (8 << 20))).arrayBuffer());
    return r;
  } catch { return 0; }
}
// Video di prova di 32x32 px, rosso sopra e blu sotto, con verso 180°: se disegnato resta rosso in alto, il browser ignora il verso
const ROT_TEST = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAL9bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAAMgAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAid0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAAMgAAAAAAAAAAAAAAAAAAAAA//8AAAAAAAAAAAAAAAAAAP//AAAAAAAAAAAAAAAAAABAAAAAACAAAAAgAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAADIAAAAAAABAAAAAAGfbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAACABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABSm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAQpzdGJsAAAApnN0c2QAAAAAAAAAAQAAAJZhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAACAAIABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALGF2Y0MBQsAK/+EAFWdCwAraJaEAAAMAAQAAAwAKDxImoAEABGjOPIAAAAAUYnRydAAAAAAAAGyYAABsmAAAABhzdHRzAAAAAAAAAAEAAAABAAAIAAAAABxzdHNjAAAAAAAAAAEAAAABAAAAAQAAAAEAAAAUc3RzegAAAAAAAAK3AAAAAQAAABRzdGNvAAAAAAAAAAEAAAMtAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2MC4xNi4xMDAAAAAIZnJlZQAAAr9tZGF0AAACegYF//923EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTAgcmVmPTEgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MToweDEgbWU9aGV4IHN1Ym1lPTIgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MCBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTAgOHg4ZGN0PTAgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9MCB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIHN0aXRjaGFibGU9MSBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MCB3ZWlnaHRwPTAga2V5aW50PTI1MCBrZXlpbnRfbWluPTUgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD0xMCByYz1jcmYgbWJ0cmVlPTEgY3JmPTMwLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAwAIAAAAA1ZYiEf///BXFAAO+OAAIBccAAQYuXS7m02jFrsJhfj//wVxQAHxwABB8jgACDzfr97NZvavA=';
let rotIgn = null;
export function rotationIgnored() {
  return rotIgn || (rotIgn = (async () => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    try {
      const ready = wait(v, 'loadeddata', 5000); v.src = ROT_TEST; v.load(); await ready;
      await v.play().then(() => v.pause()).catch(() => {});
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(v, 0, 0, 32, 32); const [r, , b] = x.getImageData(16, 5, 1, 1).data;
      return r > b + 60;
    } catch { return false; } finally { v.removeAttribute('src'); v.load(); }
  })());
}
/** Ruota un fotogramma di 90° in senso orario (per il pulsante Ruota). */
export async function rotateFrame(f, deg = 90) {
  const img = new Image(); await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = f.data; });
  const q = deg % 180 !== 0, o = document.createElement('canvas'); o.width = q ? img.height : img.width; o.height = q ? img.width : img.height;
  const x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(deg * Math.PI / 180); x.drawImage(img, -img.width / 2, -img.height / 2);
  return { data: o.toDataURL('image/jpeg', .8), w: o.width, h: o.height };
}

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
    // Verso di ripresa: lo applichiamo noi solo se il browser lo ignora
    const rot = (await videoRotation(file)) && (await rotationIgnored()) ? await videoRotation(file) : 0, q = rot % 180 !== 0;
    const s = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)), W = Math.round(v.videoWidth * s), H = Math.round(v.videoHeight * s), o = document.createElement('canvas');
    o.width = q ? H : W; o.height = q ? W : H; const ox = o.getContext('2d'), out = [];
    ox.translate(o.width / 2, o.height / 2); ox.rotate(rot * Math.PI / 180);
    for (const b of keep) { if (stopped()) return []; await seek(b.t); ox.drawImage(v, -W / 2, -H / 2, W, H); out.push({ data: o.toDataURL('image/jpeg', .78), w: o.width, h: o.height }); }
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
