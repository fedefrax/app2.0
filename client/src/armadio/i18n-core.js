/* Traduzione dell'interfaccia (italiano → inglese).
 * L'app è scritta in italiano. Con l'inglese attivo, questo modulo traduce al volo i testi che compaiono
 * nella pagina: testi fissi con un dizionario, testi con parti variabili ("Tra {0} giorni") con modelli.
 * Il dizionario (en.json) si rigenera con gli script in scripts/i18n. Non traduce i campi di testo,
 * le aree contrassegnate con data-notr (es. le pagine legali, che hanno la loro versione inglese).
 * Usato sia dal progetto (client/src/i18n.ts) sia dal prototipo (copiato dentro la pagina). */
function armI18n(dict) {
  const dec = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const norm = s => dec(s).replace(/\s+/g, ' ').trim();
  const LET = /[A-Za-zÀ-ÿ]/;
  const exact = new Map(), pats = [], byWord = new Map(), phrases = [];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [k0, en] of Object.entries(dict)) {
    const k = norm(k0);
    if (!/\{\d+\}/.test(k)) {
      exact.set(k, en);
      if (k.includes(' ') && k.length >= 6) phrases.push(k);
      continue;
    }
    // pezzi fissi del modello: servono quando un'icona divide il testo in più nodi
    const ks = k.split(/\{\d+\}/).map(x => x.trim()), es = en.split(/\{\d+\}/).map(x => x.trim());
    if (ks.length === es.length && (k.match(/\{\d+\}/g) || []).join() === (en.match(/\{\d+\}/g) || []).join())
      ks.forEach((c, i) => { if (c.length >= 3 && LET.test(c) && !exact.has(c) && es[i]) exact.set(c, es[i]); });
    const parts = k.split(/(\{\d+\})/), order = [];
    let re = '^', stat = '';
    for (const p of parts) {
      const m = /^\{(\d+)\}$/.exec(p);
      if (m) { order.push(m[1]); re += '(.*?)'; continue; }
      stat += p;
      re += p.split(' ').map(esc).join('\\s+').replace(/^\\s\+/, '\\s*').replace(/\\s\+$/, '\\s*');
    }
    const words = (stat.match(/[A-Za-zÀ-ÿ’']{3,}/g) || []);
    if (!words.length) continue;
    const anchor = words.sort((a, b) => b.length - a.length)[0].toLowerCase();
    const P = {re: new RegExp(re + '$', 's'), en, order, w: stat.length};
    pats.push(P);
    if (!byWord.has(anchor)) byWord.set(anchor, []);
    byWord.get(anchor).push(P);
  }
  for (const l of byWord.values()) l.sort((a, b) => b.w - a.w);
  let phraseRe = null;
  const phraseFix = s => {
    if (!phraseRe) { phrases.sort((a, b) => b.length - a.length); phraseRe = new RegExp('(?<![\\p{L}\\p{N}])(?:' + phrases.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu'); }
    return s.replace(phraseRe, m => exact.get(m) ?? m);
  };
  const SING = {items: 'item', days: 'day', wears: 'wear', times: 'time', months: 'month', weeks: 'week', questions: 'question', years: 'year', hours: 'hour', minutes: 'minute', answers: 'answer', payments: 'payment', products: 'product', creations: 'creation', points: 'point', medals: 'medal'};
  const cache = new Map();
  function core(t, depth) {
    if (!t || !LET.test(t)) return t;
    const e = exact.get(t);
    if (e !== undefined) return e;
    // modelli: prima i più specifici (con più testo fisso)
    const cand = new Set();
    for (const w of (t.match(/[A-Za-zÀ-ÿ’']{3,}/g) || [])) { const list = byWord.get(w.toLowerCase()); if (list) list.forEach(P => cand.add(P)); }
    for (const P of [...cand].sort((a, b) => b.w - a.w)) {
      const m = P.re.exec(t);
      if (!m) continue;
      let out = P.en;
      P.order.forEach((n, i) => { const raw = m[i + 1] || '', v = raw.trim(), lw = raw.match(/^\s*/)[0], tw = raw.slice(lw.length + v.length); out = out.split('{' + n + '}').join(lw + (depth < 3 ? core(v, depth + 1) : v) + tw); });
      return out.replace(/\{\d+\}/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    // "7 capi", "3 giorni": numero e parola
    const num = /^([+\-−]?[\d.,]+%?|\d+\s?[×x]\s?\d+)\s+(.+)$/.exec(t);
    if (num) { const r = core(num[2], depth + 1); if (r !== num[2]) return num[1] + ' ' + (num[1] === '1' ? (SING[r] || r) : r); }
    if (depth === 0) {
      // testi composti: prova a tradurre i pezzi separati da " · ", " — ", ": "
      const segs = t.split(/( · | — | – |: |, |! )/);
      if (segs.length > 1) {
        let ch = false;
        const out = segs.map((s, i) => { if (i % 2) return s; const r = core(s, 1); if (r !== s) ch = true; return r; }).join('');
        if (ch) return phraseFix(out);
      }
      if (phrases.length) { const f = phraseFix(t); if (f !== t) return f; }
    }
    return t;
  }
  function tr(s) {
    if (s == null) return s;
    s = String(s);
    if (!LET.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], t = norm(s);
    const r = core(t, 0), out = r === t ? s : lead + r + trail;
    if (cache.size > 8000) cache.clear();
    cache.set(s, out);
    return out;
  }
  const SKIP = {SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1};
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const skipEl = el => !!(el && el.closest && el.closest('[data-notr],[contenteditable="true"]'));
  function doText(n) { const v = n.data, t = tr(v); if (t !== v) n.data = t; }
  function doAttrs(el) { for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } } }
  function walk(n) {
    if (n.nodeType === 3) { doText(n); return; }
    if (n.nodeType !== 1 || n.hasAttribute('data-notr') || n.getAttribute('contenteditable') === 'true') return;
    if (n.nodeName === 'TEXTAREA' || n.nodeName === 'INPUT') { doAttrs(n); return; }
    if (SKIP[n.nodeName]) return;
    doAttrs(n);
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function start(root = document.documentElement) {
    const run = node => { const el = node.nodeType === 1 ? node : node.parentElement; if (!el || skipEl(el) || (node.nodeType === 3 && SKIP[el.nodeName])) return; walk(node); };
    if (document.body) run(document.body);
    if (document.title) document.title = tr(document.title);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(run);
        else if (m.type === 'characterData') { const p = m.target.parentElement; if (p && !SKIP[p.nodeName] && !skipEl(p)) doText(m.target); }
        else if (m.type === 'attributes' && !skipEl(m.target)) { const v = m.target.getAttribute(m.attributeName); if (v) { const t = tr(v); if (t !== v) m.target.setAttribute(m.attributeName, t); } }
      }
    }).observe(root, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS});
  }
  return {tr, start};
}
/* lingua scelta: salvata nel telefono, altrimenti quella del dispositivo (italiano se è italiano, se no inglese) */
function armLang() {
  try { const v = localStorage.getItem('armadio_lang'); if (v === 'it' || v === 'en') return v; } catch (e) {}
  return /^it\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'it' : 'en';
}
export { armI18n, armLang };
