// Estrae i testi italiani visibili: pezzi fissi e "modelli" con {0},{1} al posto delle parti variabili.
const fs = require('fs');
const { parse } = require('@babel/parser');
const P = '\u0001';
const keys = new Map(); // chiave -> fonte
const isItalianish = s => {
  const t = s.replace(/\u0001/g, '').trim();
  if (t.length < 2) return false;
  if (!/[A-Za-zÀ-ÿ]{2}/.test(t)) return false;
  if (/^[\w\-]+$/.test(t) && !/[A-ZÀ-Ú]/.test(t[0]) && !/[àèéìòù]/.test(t)) return false; // identificatori
  if (/^[#.]?[\w\-]+$/.test(t) && !/[A-ZÀ-Ú]/.test(t[0]) && !/[àèéìòù]/.test(t) && !/^(capi|capo|giorni|giorno|utilizzi|utilizzo|volte|volta|mese|mesi|settimane|settimana|domande|domanda|anni|anno|ore|ora|minuti|più|meno|oggi|domani|ieri)$/.test(t)) return false;
  if (/[\w]+[-_][\w]+|\b[a-z]+\d\b|^[.#]/.test(t) && !/[àèéìòù]/.test(t)) return false;
  if (/[{};]/.test(t) && /:/.test(t)) return false; // css
  if (/^(https?:|\/api\/|data:|M\d|\d)/.test(t)) return false;
  if (/=\s*"|="|\w+\(|=>|&&|\|\|/.test(t)) return false;
  return true;
};
function addText(s, src) {
  // s contiene \u0001 al posto delle espressioni. Toglie i tag (anche quelli con espressioni) e prende i pezzi di testo.
  const attrs = [...s.matchAll(/\b(placeholder|aria-label|title|alt)="([^"]*)"/g)].map(m => m[2]);
  for (const a of attrs) if (isItalianish(a)) put(a, src);
  // tag incompleti all'inizio/fine (template spezzati): togli
  let body = s.replace(/<[^>]*>/g, '\u0002').replace(/^[^<\u0002]*?>/, m => (m.includes('"') ? '\u0002' : m)).replace(/<[^>]*$/, '\u0002');
  for (let piece of body.split('\u0002')) {
    piece = piece.replace(/\s+/g, ' ').trim();
    if (!piece || !isItalianish(piece)) continue;
    put(piece, src);
  }
}
function put(piece, src) {
  // normalizza i segnaposto: {0},{1}...
  let i = 0; const k = piece.replace(/\u0001/g, () => `{${i++}}`);
  if (/^(\{\d+\}\s*)+$/.test(k)) return;
  if (!keys.has(k)) keys.set(k, src);
}
function exprText(n) {
  // ricostruisce una concatenazione 'a' + x + 'b' come testo con segnaposto
  if (n.type === 'StringLiteral') return n.value;
  if (n.type === 'TemplateLiteral') return n.quasis.map((q, i) => (q.value.cooked || '') + (i < n.expressions.length ? P : '')).join('');
  if (n.type === 'BinaryExpression' && n.operator === '+') return exprText(n.left) + exprText(n.right);
  return P;
}
function run(file, code, plugins, onlyErrors) {
  const ast = parse(code, { sourceType: 'module', allowReturnOutsideFunction: true, errorRecovery: true, plugins });
  const seenBin = new WeakSet();
  const walk = (n, parent, pkey) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ImportDeclaration') return;
    let take = !onlyErrors || (parent && parent.type === 'ObjectProperty' && ['error', 'message', 'why'].includes(parent.key && (parent.key.name || parent.key.value))) || (parent && parent.type === 'NewExpression') ;
    if (n.type === 'BinaryExpression' && n.operator === '+' && !seenBin.has(n)) {
      const t = exprText(n);
      if (t.replace(/\u0001/g, '').trim() && take) addText(t, file);
      const mark = m => { if (m && m.type === 'BinaryExpression' && m.operator === '+') { seenBin.add(m); mark(m.left); mark(m.right); } };
      mark(n);
    }
    if (n.type === 'TemplateLiteral' && take) addText(exprText(n), file);
    if (n.type === 'JSXText') addText(n.value, file);
    if (n.type === 'JSXAttribute' && n.value && n.value.type === 'StringLiteral' && ['placeholder', 'aria-label', 'title', 'alt'].includes(n.name.name)) { const v = n.value.value; if (isItalianish(v)) put(v, file); return; }
    if (n.type === 'JSXAttribute' && n.value && n.value.type === 'StringLiteral') return;
    if (n.type === 'StringLiteral' && take && !(parent && parent.type === 'ObjectProperty' && parent.key === n)) addText(n.value, file);
    for (const k in n) {
      if (['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments', 'extra'].includes(k)) continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(x => walk(x, n, k)); else if (v && typeof v === 'object' && v.type) walk(v, n, k);
    }
  };
  walk(ast.program, null);
}
const [, , outFile, ...files] = process.argv;
for (const f of files) {
  let code = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) { const m = [...code.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(x => x[1]); code = m.join('\n;\n');
    // testo statico dell'HTML
    addText(fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''), f); }
  const ts = f.endsWith('.ts') || f.endsWith('.tsx');
  run(f, code, ts ? ['typescript', ...(f.endsWith('x') ? ['jsx'] : [])] : [], f.includes('/server/'));
}
fs.writeFileSync(outFile, JSON.stringify(Object.fromEntries(keys), null, 1));
console.log(keys.size);
