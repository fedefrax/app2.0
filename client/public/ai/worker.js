/* Scontorno con l'AI, in un processo a parte per non bloccare l'app. Le foto non lasciano il dispositivo. */
importScripts('ort.js');
const CACHE = 'armadio-ai-1', N = 320, MODEL = 44173029, WASM = 11210254;
let ready = null, got = 0;
async function file(name, size) {
  const url = new URL(name, self.location.href).href;
  let store = null; try { store = await caches.open(CACHE); } catch {}
  const hit = store && await store.match(url).catch(() => null);
  if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); if (b.length === size) { got += size; return b; } }
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error('download');
  const rd = r.body.getReader(), out = new Uint8Array(size); let n = 0;
  for (;;) {
    const {done, value} = await rd.read(); if (done) break;
    if (n + value.length > size) throw new Error('download');
    out.set(value, n); n += value.length; got += value.length;
    postMessage({t: 'load', got, tot: MODEL + WASM});
  }
  if (n !== size) throw new Error('download');
  if (store) { try { for (const k of await caches.keys()) if (k.startsWith('armadio-ai-') && k !== CACHE) await caches.delete(k); await store.put(url, new Response(out)); } catch {} }
  return out;
}
async function init() {
  const [model, wasm] = await Promise.all([file('silueta.onnx', MODEL), file('ort-wasm-simd-threaded.wasm', WASM)]);
  postMessage({t: 'start'});
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm.buffer; ort.env.wasm.wasmPaths = {mjs: new URL('ort-wasm-simd-threaded.mjs', self.location.href).href};
  return ort.InferenceSession.create(model, {executionProviders: ['wasm']});
}
/* riceve la foto a 320x320 (RGBA), restituisce la maschera 320x320 da 0 a 255 */
onmessage = async ({data}) => {
  try {
    const S = await (ready ??= init()), d = data.px, T = new Float32Array(3 * N * N), M = [.485, .456, .406], D = [.229, .224, .225];
    postMessage({t: 'start'});
    let mx = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > mx) mx = d[i];
    for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) T[k * N * N + i] = (d[i * 4 + k] / mx - M[k]) / D[k];
    const r = await S.run({[S.inputNames[0]]: new ort.Tensor('float32', T, [1, 3, N, N])}), o = r[S.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < N * N; i++) { if (o[i] < lo) lo = o[i]; if (o[i] > hi) hi = o[i]; }
    if (!(hi > .3)) throw new Error('vuota');
    const m = new Uint8ClampedArray(N * N); for (let i = 0; i < m.length; i++) m[i] = (o[i] - lo) / (hi - lo) * 255;
    postMessage({t: 'mask', m}, [m.buffer]);
  } catch (e) { postMessage({t: 'err', e: String(e && e.message || e)}); }
};
