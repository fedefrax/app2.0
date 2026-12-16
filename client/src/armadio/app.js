// @ts-nocheck
/**
 * Armadio: l'app vera e propria (Oggi, Armadio, Per te, Outfit, Obiettivi, Profilo).
 * È un modulo JavaScript senza framework, montato da ArmadioApp.tsx dopo l'accesso.
 * I dati stanno sul server (/api/docs), l'AI e i negozi passano dalle API del server.
 */
import "./armadio.css";

let started = false;

export function startArmadio(root, user) {
  if (started) return;
  started = true;
  root.innerHTML = '<div id="app"><p class="muted" style="padding-top:40vh;text-align:center">Apro il tuo armadio…</p></div>'
    + '<nav class="nav" id="nav" hidden></nav><div id="layer"></div><div class="toast" id="toast" role="status"></div>';
  const USER = { name: (user && user.displayName) || "", email: (user && user.email) || "" };

/* ---------- utilità ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return ymd(d); };
const daysAgo = s => Math.round((parse(today()) - parse(s)) / 864e5);
const eur = n => typeof valHidden === 'function' && valHidden() ? '••••' : (Math.round(n * 100) / 100).toLocaleString('it-IT', {style: 'currency', currency: 'EUR'});
const fmtDay = (s, o={weekday:'long', day:'numeric', month:'long'}) => parse(s).toLocaleDateString('it-IT', o);
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), m.length > 40 ? 3800 : 2200); };

/* ---------- icone ---------- */
const P = {
 home:'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z', moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', lock:'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', hanger:'M12 7a2 2 0 1 1 2-2M12 7v2L3 16.5A1.5 1.5 0 0 0 4 19h16a1.5 1.5 0 0 0 1-2.5L12 9',
 layers:'M12 3 2 8l10 5 10-5zM2 12.5l10 5 10-5M2 17l10 5 10-5', cal:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
 user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', plus:'M12 5v14M5 12h14',
 search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5', spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
 shuffle:'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5', sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
 cloud:'M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z', rain:'M7 14h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 5.5 4.25 4.25 0 0 0 7 14zM8 21l1-3M12 21l1-3M16 21l1-3',
 snow:'M12 2v20M3.5 7l17 10M20.5 7l-17 10', heart:'M12 20s-8-4.6-8-10.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.4 12 20 12 20z',
 bag:'M4 8h16v12H4zM9 8V5h6v3M9 12v4M15 12v4', chart:'M4 20V10M10 20V4M16 20v-7M22 20H2', ruler:'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
 cam:'M4 8h3l2-3h6l2 3h3v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', mic:'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM19 11a7 7 0 0 1-14 0M12 18v3',
 check:'M5 12.5l4.5 4.5L19 7', x:'M6 6l12 12M18 6 6 18', filter:'M4 6h16M7 12h10M10 18h4', eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', eyeoff:'M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 4M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2', star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z', flame:'M12 3c2 3.5 6 5.5 6 10a6 6 0 0 1-12 0c0-2.6 1.4-4.4 3-5.5 0 2 1 3.5 2.5 3.5C11 8.5 10.5 6 12 3Z', share:'M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5', down:'M12 4v11M7 10l5 5 5-5M5 20h14', lasso:'M12 5c4.4 0 8 2.2 8 5s-3.6 5-8 5-8-2.2-8-5 3.6-5 8-5ZM6 14.5c-1 1.2-1.2 2.8-.2 3.8 1.2 1.2 3 .6 3.4-.8', trim:'M5 5h14v14H5ZM8.5 8.5h7v7h-7Z', cut:'M3.5 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3.5 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M8 7.5 20 17M8 16.5 20 7', pin:'M9 3h6l-1 6 4 4H6l4-4ZM12 13v8', dice:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8.5 8.5h.01M15.5 15.5h.01M15.5 8.5h.01M8.5 15.5h.01M12 12h.01', ring:'M7 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9.5 6h5L12 9.5Z', drop:'M12 3c3.5 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.5 6-11Z', wash:'M5 3h14v18H5ZM5 7h14M8 5h1M12 10a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z', note:'M6 3h9l4 4v14H6ZM14 3v5h5M9 13h7M9 17h5', temp:'M10 4a2 2 0 0 1 4 0v10.5a4 4 0 1 1-4 0Z', expand:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', folder:'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z', left:'M15 6l-6 6 6 6', right:'M9 6l6 6-6 6',
 trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', edit:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', copy:'M8 8h12v12H8zM4 16V4h12', target:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01', minus:'M5 12h14',
 recycle:'M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5', nobag:'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2M3 3l18 18',
 tag:'M3 12V3h9l9 9-9 9zM7.5 7.5h.01', calcheck:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15.5l2 2 4-4', coin:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 8.8a3.8 3.8 0 1 0 0 6.4M7.5 11h6M7.5 13.5h6',
 flag:'M5 21V4M5 4h11l-2 4 2 4H5', shopbag:'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', heartf:'M12 20s-8-4.6-8-10.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.4 12 20 12 20z', ext:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', refresh:'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', trophy:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6'
};
const ic = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---------- catalogo ---------- */
const CATS = {vestiti:'Vestiti', scarpe:'Scarpe', accessori:'Accessori'};
const SUBS = {
 vestiti:[['tshirt','Magliette'],['body','Body e top'],['camicie','Camicie'],['maglioni','Maglioni e felpe'],['giacche','Giacche e cappotti'],['abiti','Abiti'],['pantaloni','Pantaloni'],['jeans','Jeans'],['gonne','Gonne'],['shorts','Pantaloncini']],
 scarpe:[['sneakers','Sneakers'],['stivali','Stivali'],['eleganti','Eleganti'],['sandali','Sandali']],
 accessori:[['borse','Borse'],['cinture','Cinture'],['collane','Collane e catene'],['bracciali','Bracciali'],['anelli','Anelli'],['orecchini','Orecchini'],['gioielli','Altri gioielli'],['orologi','Orologi'],['calze','Calzini e calze'],['cappelli','Cappelli'],['occhiali','Occhiali'],['sciarpe','Sciarpe'],['profumi','Profumi']]
};
const SUBL = Object.fromEntries(Object.values(SUBS).flat());
const catOf = sub => Object.keys(SUBS).find(c => SUBS[c].some(s => s[0] === sub)) || 'accessori';
const SLOT = {tshirt:'top',body:'top',camicie:'top',maglioni:'top',abiti:'top',giacche:'outer',pantaloni:'bottom',jeans:'bottom',gonne:'bottom',shorts:'bottom',sneakers:'shoes',stivali:'shoes',eleganti:'shoes',sandali:'shoes'};
const slot = s => SLOT[s] || 'acc';
const FORMAL = {collane:1,bracciali:1,anelli:1,orecchini:1,cinture:1,calze:0,body:1,camicie:2,giacche:2,abiti:2,pantaloni:2,eleganti:2,gonne:1,maglioni:1,orologi:2,gioielli:1,borse:1,tshirt:0,jeans:0,sneakers:0,shorts:-1,sandali:0,stivali:1,cappelli:0,occhiali:0,sciarpe:1,profumi:1};
const WARM = {body:-1,maglioni:2,giacche:2,stivali:1,sciarpe:2,shorts:-2,sandali:-2,tshirt:-1,gonne:-.5};
const COLORS = [['nero','#1f1d1b',1],['bianco','#f4f1ea',1],['grigio','#9a9692',1],['beige','#d8c7a6',1],['cammello','#b88a55',1],['marrone','#6e4a32',1],['blu navy','#24324f',1],['denim','#4a6a92',1],['azzurro','#9cc0de',0],['verde oliva','#6f7449',0],['verde','#3f7d5a',0],['rosso','#b8322b',0],['bordeaux','#6e2233',0],['rosa','#e6aab4',0],['giallo','#e8c64a',0],['arancio','#d9773a',0],['viola','#6c4f8a',0]];
const HEX = Object.fromEntries(COLORS.map(c => [c[0], c[1]]));
const NEUTRAL = new Set(COLORS.filter(c => c[2]).map(c => c[0]));
const OCC = [['casual','Casual'],['lavoro','Lavoro'],['cena','Cena fuori'],['festa','Festa'],['matrimonio','Matrimonio'],['evento','Evento formale'],['sport','Sport e viaggio']];
const OCCF = {casual:0,sport:-1,lavoro:1.3,cena:1,festa:1,matrimonio:2,evento:2};
const STYLES = ['Minimal','Classico','Casual','Streetwear','Romantico','Sportivo','Boho','Business'];
const FITS = ['Aderente','Regolare','Oversize'];
const SEASONS = ['Primavera','Estate','Autunno','Inverno'];
const seasonNow = (d = new Date()) => { const m = d.getMonth(); return m >= 2 && m <= 4 ? 'Primavera' : m >= 5 && m <= 7 ? 'Estate' : m >= 8 && m <= 10 ? 'Autunno' : 'Inverno'; };
const effSeasons = i => (i.seasons || []).length ? i.seasons : (WARM[i.sub] || 0) >= 1 ? ['Autunno', 'Inverno'] : (WARM[i.sub] || 0) <= -1 ? ['Primavera', 'Estate'] : SEASONS;
const tNum = v => v === '' || v == null || isNaN(Number(v)) ? null : Math.max(-30, Math.min(50, Math.round(Number(v))));
const tRange = i => i.tmin != null && i.tmax != null ? `tra ${i.tmin}° e ${i.tmax}°` : i.tmin != null ? `da ${i.tmin}° in su` : i.tmax != null ? `fino a ${i.tmax}°` : '';
const tOk = (i, t) => isNaN(t) || ((i.tmin == null || t >= i.tmin) && (i.tmax == null || t <= i.tmax));
/* bucato: un capo è da lavare se segnato a mano o se ha superato gli utilizzi scelti */
const wearsSinceWash = i => (i.wears || []).filter(d => !i.washed || d > i.washed).length;
const isDirty = i => !!i.dirty || (Number(i.washEvery) > 0 && wearsSinceWash(i) >= Number(i.washEvery));
const TAG_SUG = ['lunga', 'corta', 'oversize', 'aderente', 'preferito', 'da stirare', 'lavare a mano'];
const normTag = v => String(v || '').toLowerCase().replace(/^#+/, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const COND = [['sole','Sole','sun'],['nuvoloso','Nuvoloso','cloud'],['pioggia','Pioggia','rain'],['neve','Neve','snow']];

/* silhouette disegnate per i capi senza foto */
const SH = {
 tshirt:'M30 20 42 15Q50 22 58 15L70 20 84 34 74 42 70 38V85H30V38L26 42 16 34Z',
 body:'M37 12H42Q44 26 50 26 56 26 58 12H63V30Q70 36 70 48V72L58 86H42L30 72V48Q30 36 37 30Z',
 camicie:'M31 18 42 13 50 22 58 13 69 18 82 30 86 80 76 82 70 42V87H30V42L24 82 14 80 18 30ZM50 22V87',
 maglioni:'M32 18 44 14Q50 20 56 14L68 18 80 30 86 78 76 80 70 42V86H30V42L24 80 14 78 20 30Z',
 giacche:'M31 16 42 12 50 40 58 12 69 16 82 28 86 84 76 86 71 44V90H29V44L24 86 14 84 18 28ZM50 40V90',
 abiti:'M40 12H60L62 30 56 40 76 88H24L44 40 38 30Z', pantaloni:'M30 12H70L74 88H56L50 36 44 88H26Z',
 jeans:'M30 12H70L74 88H56L50 36 44 88H26ZM30 20H70', gonne:'M34 22H66L78 80H22Z', shorts:'M28 26H72L76 64H54L50 44 46 64H24Z',
 sneakers:'M12 62Q14 46 26 44L40 48Q52 54 66 54L84 58Q90 60 90 68V72H12ZM12 66H90', stivali:'M34 14H56V58L80 64Q86 66 86 74V80H34Z',
 eleganti:'M10 64Q20 52 36 54 56 58 72 56 88 56 90 66V70H10ZM14 70H22V76H14Z', sandali:'M14 66H86V72H14ZM30 66 40 50M60 66 52 50M40 50H52',
 borse:'M22 42H78L84 86H16ZM36 42Q36 22 50 22 64 22 64 42', cappelli:'M14 66Q50 74 86 66 82 60 70 60 68 36 50 36 32 36 30 60 18 60 14 66Z',
 occhiali:'M18 52A12 12 0 1 0 42 52 12 12 0 1 0 18 52ZM58 52A12 12 0 1 0 82 52 12 12 0 1 0 58 52ZM42 50Q50 44 58 50',
 orologi:'M38 14H62V34H38ZM38 66H62V86H38ZM32 50A18 18 0 1 0 68 50 18 18 0 1 0 32 50Z',
 gioielli:'M24 22Q50 70 76 22M44 64H56L50 78Z',
 collane:'M22 20Q50 78 78 20L72 20Q50 66 28 20ZM44 64H56L50 80Z', bracciali:'M20 50A30 18 0 1 0 80 50A30 18 0 1 0 20 50ZM28 50A22 11 0 1 1 72 50A22 11 0 1 1 28 50Z',
 anelli:'M30 60A20 20 0 1 0 70 60A20 20 0 1 0 30 60ZM37 60A13 13 0 1 1 63 60A13 13 0 1 1 37 60ZM41 41L50 26 59 41Z', orecchini:'M28 18H34V28H28ZM31 28L21 56Q31 72 41 56ZM66 18H72V28H66ZM69 28L59 56Q69 72 79 56Z',
 cinture:'M8 43H62V57H8ZM62 39H86V61H62ZM68 45V55H80V45Z', calze:'M38 12H60V58L74 66Q84 72 80 82 76 90 64 86L40 76Q34 72 36 64Z', sciarpe:'M26 24H74V38H58V86H44V38H26Z', profumi:'M30 38H70V86H30ZM42 24H58V38H42Z'
};
const shape = (sub, color) => `<svg class="it" viewBox="0 0 100 100" aria-hidden="true"><path d="${SH[sub] || SH.borse}" fill="${HEX[color] || '#9a9692'}" stroke="rgba(0,0,0,.22)" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const pic = it => it.photo ? `<img src="${esc(it.photo)}" alt="">` : shape(it.sub, it.color);

/* ---------- archivio: documenti dell'utente sul server ---------- */
const S = {items:[], outfits:[], plans:{}, wish:[], trips:[], goals:[], recs:null, profile:null};
const KIND = {items:'i', outfits:'o', wish:'w', trips:'t', goals:'g'};
let mode = 'db';
let CONFIG = {ai: false, shop: false, weather: true};
async function api(method, url, body) {
  const r = await fetch(url, {method, credentials: 'same-origin', headers: body !== undefined ? {'Content-Type': 'application/json'} : {}, body: body !== undefined ? JSON.stringify(body) : undefined});
  if (r.status === 401) { location.reload(); throw new Error('Sessione scaduta'); }
  if (!r.ok) { let e = {}; try { e = await r.json(); } catch {} const err = new Error(e.error || 'Errore di rete'); err.status = r.status; err.code = e.error; throw err; }
  return r.status === 204 ? null : r.json();
}
async function put(key, data) { try { await api('PUT', '/api/docs/' + encodeURIComponent(key), {value: data}); if (/^(profile|[iogp]_)/.test(key) && typeof rewardsLater === 'function') rewardsLater(); } catch (e) { toast(e.status === 413 ? 'Foto troppo grande: prova con un\'altra' : 'Non riesco a salvare: riprova'); } }
async function drop(key) { try { await api('DELETE', '/api/docs/' + encodeURIComponent(key)); if (typeof rewardsLater === 'function') rewardsLater(); } catch {} }
const saveRec = (list, rec) => { const a = S[list], i = a.findIndex(x => x.id === rec.id); i < 0 ? a.unshift(rec) : a[i] = rec; return put(KIND[list] + '_' + rec.id, rec); };
const delRec = (list, id) => { S[list] = S[list].filter(x => x.id !== id); return drop(KIND[list] + '_' + id); };
const savePlan = d => S.plans[d] ? put('p_' + d, S.plans[d]) : drop('p_' + d);
const saveProfile = () => put('profile', S.profile);

function ingest(key, rec) {
  if (key === 'profile') S.profile = rec;
  else if (key.startsWith('p_')) S.plans[key.slice(2)] = normPlan(rec);
  else if (key === 'recs') S.recs = rec;
  else { const list = Object.keys(KIND).find(k => key.startsWith(KIND[k] + '_')); if (list) S[list].push(rec); }
}
async function load() {
  const [{docs}, cfg] = await Promise.all([api('GET', '/api/docs'), api('GET', '/api/config').catch(() => null)]);
  if (cfg) CONFIG = cfg;
  for (const d of docs) { try { ingest(d.key, d.value); } catch {} }
  S.items.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  if (typeof applyTheme === 'function') { applyTheme(themeNow()); applyA11y(); applyAccent(); }
  if (S.profile) { AWAY = S.profile.lastSeen ? between(S.profile.lastSeen, today()) : 0; if (S.profile.lastSeen !== today()) { S.profile.lastSeen = today(); saveProfile(); } }
  S.outfits.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  await giftSync();
  await rewardsSync();
}

/* ---------- AI (sul server) e dettatura (nel browser) ---------- */
const aiOn = () => !!CONFIG.ai;
const aiErr = e => toast((e && e.message) || 'L\'AI non ha risposto: riprova');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let dict = SR ? {} : null, dictRec = null, dictTarget = null;

/* ---------- logica: abbinamenti, statistiche ---------- */
const itemById = id => S.items.find(i => i.id === id);
const lastWorn = it => (it.wears || []).slice().sort().pop();
const cpw = it => it.price ? it.price / Math.max((it.wears || []).length, 1) : null;
const W = () => S.profile && S.profile.weather || {temp: 15, cond: 'nuvoloso', city: ''};
const wxFor = d => { const w = W(); if (!d || d === today()) return w; const f = (w.days || []).find(x => x.date === d); return f ? {temp: f.max, cond: f.cond, city: w.city, rain: f.rain, fc: true} : w; };
let wxBusy = false;
async function refreshWx(force) {
  const w = S.profile && S.profile.weather; if (!w || !w.loc || w.auto === false || wxBusy) return;
  if (!force && w.at && Date.now() - w.at < 30 * 60e3) return;
  wxBusy = true;
  try {
    const f = await api('GET', `/api/weather?lat=${w.loc.lat}&lon=${w.loc.lon}`);
    Object.assign(w, {temp: f.temp, cond: f.cond, phrase: f.phrase, feel: f.feel, at: Date.now(), err: false, days: f.days});
    TODAY.ids = null; await saveProfile();
  } catch (e) { w.err = true; }
  wxBusy = false; render(); reSheet();
}

const SEAT = {Primavera: [18, 'nuvoloso'], Estate: [29, 'sole'], Autunno: [13, 'nuvoloso'], Inverno: [5, 'nuvoloso']};
const seaArt = x => x === 'Primavera' ? 'la primavera' : "l'" + x.toLowerCase();
const seaChips = (cur, act) => chipsHtml([['', 'Automatica'], ...SEASONS.map(x => [x, x])], cur || '', act);
/* accessori da aggiungere al look */
function suggestAcc(ids, sk, sea) {
  const cur = ids.map(itemById).filter(Boolean), st = STY[sk], ar = armoOn();
  const loud = cur.filter(i => slot(i.sub) !== 'acc').map(i => i.color).filter(c => !NEUTRAL.has(c));
  const have = new Set(cur.filter(i => slot(i.sub) === 'acc').map(i => i.sub));
  const bottom = cur.find(i => slot(i.sub) === 'bottom'), shoes = cur.find(i => slot(i.sub) === 'shoes');
  const warm = sea ? sea === 'Estate' || sea === 'Primavera' : Number(W().temp) > 14;
  const sc = i => { let s = 0;
    if (st) s += (st.subs[i.sub] || 0) * 1.2;
    s += NEUTRAL.has(i.color) ? .8 : loud.includes(i.color) ? 1.2 : loud.length ? -1 : .3;
    if (i.sub === 'cinture') s += bottom && ['pantaloni', 'jeans', 'shorts'].includes(bottom.sub) ? 1.5 : -.5;
    if (i.sub === 'calze') s += shoes && shoes.sub !== 'sandali' ? .4 : -6;
    if (i.sub === 'sciarpe' && warm) s -= 5;
    if (ar && nearFace(i)) s += armoFit(i, ar) * 1.2;
    return s + Math.random() * .8; };
  const out = [];
  S.items.filter(i => slot(i.sub) === 'acc' && i.sub !== 'profumi' && !isDirty(i) && !ids.includes(i.id)).map(i => [sc(i), i]).sort((a, b) => b[0] - a[0])
    .forEach(([v, i]) => { if (out.length + have.size >= 3 || v < -1 || have.has(i.sub) || out.some(o => o.sub === i.sub)) return; out.push(i); });
  return out.map(i => i.id);
}
function accPanel(ids, act, P) {
  const accs = S.items.filter(i => slot(i.sub) === 'acc' && i.sub !== 'profumi');
  const n = ids.map(itemById).filter(i => i && slot(i.sub) === 'acc').length;
  const subs = SUBS.accessori.filter(([k]) => accs.some(i => i.sub === k));
  const list = accs.filter(i => !P.accF || i.sub === P.accF).sort((a, b) => ids.includes(b.id) - ids.includes(a.id));
  return `<div class="accbox"><div class="row between" style="gap:8px"><p class="over" style="margin:0">Accessori${n ? ' · ' + n : ''}</p>
  ${accs.length ? `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm2" data-act="${act}Auto">${ic('shuffle')}Suggeriscimi</button><button class="btn sm2" data-act="${act}Open">${P.accOpen ? 'Fatto' : ic('plus') + 'Scegli'}</button></div>` : ''}</div>
  ${!accs.length ? `<p class="muted sm" style="margin:6px 0 0">Aggiungi al tuo armadio collane, bracciali, anelli, cinture, calzini… e potrai inserirli nei look.</p>` : ''}
  ${P.accOpen && accs.length ? `<div class="chips" style="margin-top:8px">${chipsHtml([['', 'Tutti'], ...subs], P.accF || '', act + 'F')}</div><div class="grid c4" style="margin-top:8px">${list.map(i => tileItem(i, ids.includes(i.id)).replace('data-act="pick"', `data-act="${act}"`)).join('')}</div>` : ''}</div>`;
}
const accToggle = (P, id) => { P.ids = P.ids.includes(id) ? P.ids.filter(x => x !== id) : [...P.ids, id]; };
function dressMe(occ = 'casual', w = W(), lock, sk, sea) {
  if (sea && SEAT[sea]) w = {...w, temp: SEAT[sea][0], cond: SEAT[sea][1]};
  const st = STY[sk], f = st ? (occ === 'casual' ? st.f : ((OCCF[occ] ?? 0) + st.f) / 2) : (OCCF[occ] ?? 0), t = Number(w.temp);
  const sc = it => {
    let s = -Math.abs((FORMAL[it.sub] ?? 0) - f) * 1.2;
    const wm = WARM[it.sub] || 0; if (t < 12) s += wm; else if (t > 24) s -= wm;
    if (w.cond === 'pioggia' || w.cond === 'neve') { if (it.sub === 'sandali' || it.sub === 'shorts') s -= 5; if (it.sub === 'stivali') s += 1.5; }
    if (occ === 'sport' && (it.sub === 'sneakers' || it.sub === 'tshirt')) s += 1.5;
    const lw = lastWorn(it); if (lw && daysAgo(lw) < 3) s -= 1.5;
    if ((it.seasons || []).length && !it.seasons.includes(sea || seasonNow())) s -= 2;
    const ar = armoOn(); if (ar) { const k = armoFit(it, ar); s += nearFace(it) ? (k > 0 ? 1.6 : k < 0 ? -2.2 : 0) : (k > 0 ? .3 : 0); }
    if (st) { s += (st.subs[it.sub] || 0) * 1.3; s += st.pal.includes(it.color) ? 1.2 : NEUTRAL.has(it.color) && !st.strict ? 0 : st.strict ? -3 : -.8; }
    return s + Math.random() * 1.8;
  };
  const pick = (sl, pred = () => true) => { let c = S.items.filter(i => slot(i.sub) === sl && pred(i) && tOk(i, t) && !isDirty(i)); if (sea) { const cs = c.filter(i => effSeasons(i).includes(sea)); if (cs.length) c = cs; } if (!c.length) return null; return c.map(i => [sc(i), i]).sort((a, b) => b[0] - a[0])[0][1]; };
  const out = [];
  const top = lock && slot(lock.sub) === 'top' ? lock : pick('top'); if (top) out.push(top);
  const loud = top && !NEUTRAL.has(top.color);
  if (!top || top.sub !== 'abiti') { const b = lock && slot(lock.sub) === 'bottom' ? lock : (pick('bottom', i => !loud || NEUTRAL.has(i.color)) || pick('bottom')); if (b) out.push(b); }
  if (t < 17 || f >= 2) { const o = lock && slot(lock.sub) === 'outer' ? lock : pick('outer', i => NEUTRAL.has(i.color) || !out.some(x => !NEUTRAL.has(x.color))); if (o) out.push(o); }
  const sh = lock && slot(lock.sub) === 'shoes' ? lock : pick('shoes'); if (sh) out.push(sh);
  if (Math.random() < (st ? st.acc : .7) || (lock && slot(lock.sub) === 'acc')) { const a = lock && slot(lock.sub) === 'acc' ? lock : pick('acc', i => (i.sub !== 'sciarpe' || t < 12) && i.sub !== 'calze' && i.sub !== 'cinture'); if (a) out.push(a); }
  if (lock && !out.includes(lock)) out.push(lock);
  return out.map(i => i.id);
}
/* ---------- stili da ottenere: guidano abbinamenti e consigli ---------- */
const STY = {
  romantico: {l: 'Romantico', d: 'morbido e delicato', f: 1, acc: 1, subs: {collane: 1.5, orecchini: 1.5, bracciali: 1, body: 2, abiti: 3, gonne: 2.5, camicie: 1.5, maglioni: 1, eleganti: 1.5, sandali: 1, gioielli: 2.5, borse: 1, jeans: -1, sneakers: -1, shorts: -1, cappelli: -.5},
    pal: ['rosa', 'bianco', 'beige', 'bordeaux', 'azzurro', 'cammello'],
    tips: ['Parti da un capo fluido, un abito o una gonna, e tieni il resto semplice.', 'Colori polverosi: rosa, crema, bordeaux. Al massimo un tono acceso.', 'Aggiungi un dettaglio delicato: un gioiello sottile o una borsa piccola.', 'Bilancia i volumi: morbido sopra e asciutto sotto, o il contrario.']},
  casual: {l: 'Casual', d: 'comodo e rilassato', f: 0, acc: .5, subs: {cinture: 1, calze: .5, body: 1, tshirt: 2.5, jeans: 3, maglioni: 2, sneakers: 2.5, giacche: .5, shorts: 1, borse: .5, eleganti: -2, abiti: -.5, camicie: .5},
    pal: ['denim', 'bianco', 'grigio', 'nero', 'blu navy', 'beige', 'verde oliva'],
    tips: ['La base è jeans più t-shirt o felpa: aggiungi un solo capo che dia carattere.', 'Sneakers pulite rendono curato anche il look più semplice.', 'Gioca con gli strati: una giacca aperta o una camicia sopra la t-shirt.', 'Una borsa capiente o a tracolla completa il look da giorno.']},
  elegante: {l: 'Elegante', d: 'curato e raffinato', f: 2, acc: 1, subs: {cinture: 1.5, orecchini: 1.5, collane: 1, anelli: 1, body: 1.5, giacche: 2.5, camicie: 2, pantaloni: 2, abiti: 2.5, eleganti: 3, orologi: 2, gioielli: 1.5, borse: 1.5, gonne: 1, sneakers: -2, shorts: -3, tshirt: -1.5, jeans: -1, maglioni: -.5},
    pal: ['nero', 'bianco', 'blu navy', 'grigio', 'beige', 'cammello', 'bordeaux'],
    tips: ['Scegli tessuti strutturati e linee pulite: capospalla, camicia, pantalone dritto.', 'Resta su 2-3 colori, meglio se scuri o neutri.', 'Le scarpe fanno metà del look: eleganti e in tinta con la borsa.', 'Un accessorio prezioso basta: orologio o gioiello, non entrambi vistosi.']},
  minimal: {l: 'Minimal', d: 'essenziale e pulito', f: 1, acc: .3, strict: true, subs: {cinture: 1, anelli: .5, body: 1, tshirt: 1, camicie: 1.5, pantaloni: 1.5, jeans: .5, giacche: 1.5, maglioni: 1, sneakers: 1, eleganti: 1, borse: .5, gioielli: -1, cappelli: -1, sciarpe: -.5},
    pal: ['nero', 'bianco', 'grigio', 'beige', 'cammello', 'blu navy'],
    tips: ['Solo colori neutri, al massimo tre per look.', 'Pochi capi, ben tagliati: niente stampe né loghi.', 'Gioca con un solo dettaglio: una forma ampia o un tessuto ricco.', 'Accessori ridotti all\'essenziale.']},
  streetwear: {l: 'Streetwear', d: 'urbano e disinvolto', f: -.5, acc: .7, subs: {collane: 1.5, anelli: 1, calze: 1, body: 1.5, maglioni: 2.5, tshirt: 2, jeans: 2, pantaloni: 1, sneakers: 3, cappelli: 2, giacche: 1, eleganti: -3, abiti: -2, gonne: -1, camicie: -1},
    pal: ['nero', 'grigio', 'bianco', 'verde oliva', 'denim', 'arancio'],
    tips: ['Volumi ampi: felpa o t-shirt oversize con pantalone comodo.', 'Le sneakers sono protagoniste: scegli il paio più forte.', 'Un cappellino o una borsa a tracolla chiudono il look.', 'Base scura e un solo colore acceso.']},
  sportivo: {l: 'Sportivo', d: 'dinamico e pratico', f: -1, acc: .3, subs: {calze: 1.5, body: 1, sneakers: 3, tshirt: 2, maglioni: 2, shorts: 1.5, pantaloni: 1, giacche: .5, eleganti: -3, abiti: -2, gonne: -1.5, gioielli: -1, camicie: -1},
    pal: ['bianco', 'nero', 'grigio', 'blu navy', 'azzurro', 'verde', 'arancio'],
    tips: ['Comodità prima di tutto: tessuti morbidi e sneakers.', 'Abbina pezzi tecnici con un capo casual per uscire anche dopo.', 'Colori puliti e contrasti netti, per esempio bianco e blu.', 'Pochi accessori: uno zaino o un cappellino.']},
  boho: {l: 'Boho', d: 'libero e naturale', f: 0, acc: 1, subs: {collane: 2, bracciali: 2, anelli: 1.5, orecchini: 1.5, body: 1, abiti: 2.5, gonne: 2.5, camicie: 1.5, sandali: 2, stivali: 2, cappelli: 2, gioielli: 2, sciarpe: 1.5, borse: 1, sneakers: -1, eleganti: -1, giacche: .5},
    pal: ['cammello', 'marrone', 'beige', 'verde oliva', 'arancio', 'bordeaux', 'bianco'],
    tips: ['Toni della terra: cammello, oliva, ruggine, crema.', 'Linee lunghe e morbide: gonne e abiti fluidi.', 'Stratifica gli accessori: collane, cappello a tesa larga, borsa in materiale naturale.', 'Stivali o sandali in cuoio completano il look.']},
  business: {l: 'Business', d: 'professionale e autorevole', f: 2, acc: 1, subs: {cinture: 2, orecchini: 1, body: 0.5, giacche: 3, camicie: 2.5, pantaloni: 2.5, eleganti: 2.5, orologi: 2, borse: 1.5, maglioni: .5, gonne: 1, jeans: -1.5, sneakers: -1.5, shorts: -3, tshirt: -1},
    pal: ['blu navy', 'grigio', 'nero', 'bianco', 'azzurro', 'beige'],
    tips: ['La giacca strutturata è il centro del look.', 'Camicia chiara e pantalone sartoriale scuro: non si sbaglia.', 'Scarpe eleganti e borsa strutturata, in tinta tra loro.', 'Un orologio sobrio dà ordine all\'insieme.']},
  classico: {l: 'Classico', d: 'senza tempo', f: 1.3, acc: .8, subs: {cinture: 1.5, collane: .5, body: 0.5, camicie: 2, maglioni: 2, pantaloni: 2, giacche: 2, eleganti: 2, stivali: 1, orologi: 1.5, borse: 1, jeans: .5, sneakers: -.5, shorts: -1},
    pal: ['blu navy', 'beige', 'cammello', 'bianco', 'bordeaux', 'marrone', 'grigio'],
    tips: ['Capi intramontabili: camicia, maglione girocollo, pantalone dritto, trench.', 'Palette sobria: blu, cammello, bianco, un tocco di bordeaux.', 'Pelle di qualità per scarpe, cintura e borsa.', 'Proporzioni equilibrate: niente di troppo largo né di troppo aderente.']}
};
const STYLE_IDS = Object.keys(STY);
const styleChips = (cur, act) => chipsHtml([['', 'Qualsiasi'], ...STYLE_IDS.map(k => [k, STY[k].l])], cur || '', act);
function styleAdvice(ids, sk, compact) {
  const st = STY[sk]; if (!st) return '';
  const its = ids.map(itemById).filter(Boolean);
  const good = its.filter(i => (st.subs[i.sub] || 0) > 0 && (st.pal.includes(i.color) || NEUTRAL.has(i.color)));
  const off = its.filter(i => (st.subs[i.sub] || 0) < 0 || (st.strict && !st.pal.includes(i.color)));
  const miss = Object.entries(st.subs).filter(([sub, v]) => v >= 2 && !S.items.some(i => i.sub === sub)).map(([sub]) => SUBL[sub].toLowerCase());
  const tips = compact ? st.tips.slice(0, 2) : st.tips;
  return `<div class="styleBox"><p class="over">Come ottenere il look ${esc(st.l.toLowerCase())} · ${esc(st.d)}</p>
  <ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="row" style="gap:6px">${st.pal.map(c => `<span class="sw" title="${esc(c)}" style="width:20px;height:20px;cursor:default;background:${HEX[c]}"></span>`).join('')}<span class="xs muted">palette dello stile</span></div>
  ${good.length ? `<p class="sm" style="margin:8px 0 0"><b>Funzionano:</b> ${esc(good.map(i => i.name).join(', '))}.</p>` : ''}
  ${off.length ? `<p class="sm" style="margin:4px 0 0"><b>Da cambiare se vuoi lo stile pieno:</b> ${esc(off.map(i => i.name).join(', '))}.</p>` : ''}
  ${miss.length ? `<p class="sm" style="margin:4px 0 0"><b>Ti mancano per questo stile:</b> ${esc(miss.slice(0, 3).join(', '))}.</p>` : ''}</div>`;
}
const styledName = (ids, sk) => STY[sk] ? `Look ${STY[sk].l.toLowerCase()}` : outfitName(ids);
const outfitName = ids => { const it = ids.map(itemById).filter(Boolean); const c = it.find(i => !NEUTRAL.has(i.color)) || it[0]; return c ? `Look ${c.color}` : 'Nuovo look'; };

function stats() {
  const it = S.items, now = today();
  const value = it.reduce((s, i) => s + (Number(i.price) || 0), 0);
  const worn30 = it.filter(i => (i.wears || []).some(d => daysAgo(d) <= 30)).length;
  const sleeping = it.filter(i => { const l = lastWorn(i); return !l || daysAgo(l) > 60; }).sort((a, b) => (lastWorn(a) || '').localeCompare(lastWorn(b) || ''));
  const withCpw = it.filter(i => i.price && (i.wears || []).length).sort((a, b) => cpw(a) - cpw(b));
  const colors = {}; it.forEach(i => colors[i.color] = (colors[i.color] || 0) + 1);
  const cats = {}; it.forEach(i => { const s = slot(i.sub); cats[s] = (cats[s] || 0) + 1; });
  const yr = now.slice(0, 4), intake = it.filter(i => (i.bought || '').startsWith(yr));
  return {value, worn30, rate: it.length ? Math.round(worn30 / it.length * 100) : 0, sleeping, withCpw, colors, cats, intakeNew: intake.filter(i => !i.second).length, intakeSecond: intake.filter(i => i.second).length};
}

/* ---------- dati di esempio (salvati solo se scelti all'inizio) ---------- */
function sampleData() {
  const t = today(), w = (...a) => a.map(n => addDays(t, -n));
  const I = (name, sub, color, price, brand, wears, extra = {}) => ({id: uid(), name, cat: catOf(sub), sub, color, price, brand, wears, bought: addDays(t, -(200 + wears.length * 9)), second: false, seasons: [], photo: null, created: new Date(Date.now() - 40 * 864e5 - Math.random() * 1e9).toISOString(), ...extra});
  const items = [
    I('T-shirt bianca', 'tshirt', 'bianco', 19, 'Uniqlo', w(2, 9, 16, 23, 30, 41, 55, 70, 88, 101)),
    I('T-shirt nera', 'tshirt', 'nero', 19, 'Uniqlo', w(5, 19, 33, 61)),
    I('Cintura in pelle', 'cinture', 'marrone', 45, 'Levi\'s', w(4, 18, 40)),
    I('Collana a catena', 'collane', 'giallo', 35, 'Pandora', w(7, 30)),
    I('Bracciale rigido', 'bracciali', 'grigio', 25, '', w(12)),
    I('Calzini a coste', 'calze', 'bianco', 9, 'Calzedonia', w(3, 10, 17)),
    I('Camicia oxford azzurra', 'camicie', 'azzurro', 45, 'COS', w(4, 18, 39, 74)),
    I('Camicia di lino', 'camicie', 'beige', 59, 'Massimo Dutti', w(120), {second: true}),
    I('Maglione a coste', 'maglioni', 'cammello', 79, 'Arket', w(1, 8, 15, 22, 36)),
    I('Felpa grigia', 'maglioni', 'grigio', 35, 'Champion', w(3, 11, 26)),
    I('Trench', 'giacche', 'beige', 160, 'Vintage', w(6, 13, 27, 48), {second: true, bought: addDays(t, -40)}),
    I('Blazer blu', 'giacche', 'blu navy', 129, 'Zara', w(18, 74)),
    I('Abito midi', 'abiti', 'bordeaux', 89, 'Vinted', w(95), {second: true, bought: addDays(t, -30)}),
    I('Jeans dritti', 'jeans', 'denim', 69, "Levi's", w(1, 3, 6, 10, 13, 17, 21, 26, 30, 44, 58)),
    I('Pantaloni sartoriali', 'pantaloni', 'nero', 75, 'COS', w(4, 18, 32)),
    I('Gonna plissé', 'gonne', 'verde oliva', 49, 'Mango', []),
    I('Sneakers bianche', 'sneakers', 'bianco', 110, 'Veja', w(1, 2, 3, 6, 9, 10, 13, 16, 20, 23, 29, 35)),
    I('Stivaletti in pelle', 'stivali', 'marrone', 140, 'Dr. Martens', w(5, 11, 27)),
    I('Mocassini', 'eleganti', 'nero', 120, 'Sebago', w(18, 74)),
    I('Borsa a tracolla', 'borse', 'cammello', 95, 'Vintage', w(1, 4, 8, 15), {second: true}),
    I('Sciarpa di lana', 'sciarpe', 'rosso', 39, 'Acne', w(2, 7)),
    I('Occhiali da sole', 'occhiali', 'nero', 150, 'Ray-Ban', w(130))
  ];
  const byN = n => items.find(i => i.name === n).id;
  const O = (name, names, occ, lb) => ({id: uid(), name, items: names.map(byN), occ, lookbook: lb, created: new Date().toISOString()});
  const outfits = [
    O('Ufficio morbido', ['Camicia oxford azzurra', 'Pantaloni sartoriali', 'Trench', 'Mocassini'], 'lavoro', 'Lavoro'),
    O('Weekend in città', ['Maglione a coste', 'Jeans dritti', 'Sneakers bianche', 'Borsa a tracolla'], 'casual', 'Weekend'),
    O('Cena di venerdì', ['Abito midi', 'Stivaletti in pelle', 'Borsa a tracolla'], 'cena', 'Sera')
  ];
  const plans = {[addDays(t, 1)]: {outfit: outfits[0].id, note: 'Riunione con il cliente'}, [addDays(t, 3)]: {outfit: outfits[2].id, note: 'Cena da Sara'}};
  const wish = [{id: uid(), name: 'Cardigan in mohair', sub: 'maglioni', color: 'verde', price: 120, link: '', note: 'Per dare colore ai neutri', created: t}];
  const ca = new Date(Date.now() - 12 * 864e5).toISOString();
  const goals = [{id: uid(), type: 'revive', target: 4, days: 30, start: addDays(t, -10), createdAt: ca, count: 0}, {id: uid(), type: 'nobuy', target: 30, days: 30, start: addDays(t, -12), createdAt: ca, count: 0}];
  return {items, outfits, plans, wish, goals};
}

/* ---------- navigazione ---------- */
const TABS = [['oggi', 'Oggi', 'home'], ['armadio', 'Armadio', 'hanger'], ['outfit', 'Outfit', 'layers'], ['obiettivi', 'Obiettivi', 'target'], ['profilo', 'Tu', 'user']];
const SUBV = {personalizza: 'profilo', anno: 'oggi', armocromia: 'oggi', agenda: 'oggi', stats: 'oggi', wishlist: 'oggi', valigia: 'oggi', consulente: 'oggi', taglie: 'oggi'};
/* categorie personalizzate: salvate nel profilo, un capo può stare in più categorie */
const ucats = () => (S.profile && Array.isArray(S.profile.cats)) ? S.profile.cats : [];
const ucat = id => ucats().find(c => c.id === id);
const inUcat = (i, id) => (i.groups || []).includes(id);
const catChoices = () => [['tutto', 'Tutto'], ...Object.entries(CATS), ...ucats().map(c => ['u:' + c.id, c.n])];
async function saveCats(list) { if (!S.profile) S.profile = {}; S.profile.cats = list; await saveProfile(); }
const UI = {cat: 'tutto', sub: '', q: '', sort: 'recenti', lb: 'tutti', month: today().slice(0, 7), trip: null, cols: 3, fs: '', tags: [], fn: false, fw: '', fopen: false, oq: ''};
const allTags = () => [...new Set(S.items.flatMap(i => i.tags || []))].sort((a, b) => a.localeCompare(b, 'it'));
try { const c = Number(localStorage.getItem('armadio_cols')); if ([2, 3, 4].includes(c)) UI.cols = c; } catch {}
const gridGlyph = n => { const g = 2, w = (16 - g * (n - 1)) / n; let r = ''; for (let y = 0; y < 2; y++) for (let x = 0; x < n; x++) r += `<rect x="${x * (w + g)}" y="${y * 9}" width="${w}" height="7" rx="1.5"/>`; return `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">${r}</svg>`; };
const gridSeg = () => `<div class="gseg" role="group" aria-label="Dimensione griglia">${[[2, 'Grande'], [3, 'Media'], [4, 'Piccola']].map(([n, l]) => `<button class="${UI.cols === n ? 'on' : ''}" data-act="gridSize" data-v="${n}" aria-pressed="${UI.cols === n}" title="${l}" aria-label="Griglia ${l.toLowerCase()}">${gridGlyph(n)}</button>`).join('')}</div>`;
const route = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'oggi'; };
const go = h => { if (location.hash.slice(1) === h) render(); else location.hash = h; window.scrollTo(0, 0); };
let FROMTAB = null, LASTR = null; /* da quale scheda della barra si è aperta una pagina interna */
window.addEventListener('hashchange', () => { const nr = route(); if (!SUBV[nr]) FROMTAB = null; else if (LASTR && !SUBV[LASTR]) FROMTAB = LASTR; LASTR = nr; closeSheet(); render(); window.scrollTo(0, 0); });

function render() {
  if (!S.profile) { $('#nav').hidden = true; $('#app').innerHTML = vOnboard(); return; }
  const r = route(), tab = SUBV[r] ? (FROMTAB || SUBV[r]) : r; if (!LASTR) LASTR = r;
  $('#nav').hidden = false;
  $('#nav').innerHTML = TABS.map(([id, l, i]) => `<button class="${tab === id ? 'on' : ''}" data-act="go" data-to="${id}" aria-label="${l}">${ic(i)}${l}</button>`).join('');
  $('#app').innerHTML = VIEWS[r]();
  if (S.goals && S.goals.length) setTimeout(checkGoals, 0);
  if (S.profile) setTimeout(checkLevel, 0);
  if (S.profile) setTimeout(giftCheck, 0);
}
const uName = () => ((S.profile && S.profile.name) || '').trim() || ACCT.trim().split(/\s+/)[0] || '';
const valHidden = () => !!(S.profile && S.profile.hideValue);
/* foto profilo o avatar */
const AVC = [['clay', '#E0703F'], ['blush', '#EBC4B8'], ['butter', '#F2D98B'], ['sage', '#A9B89A'], ['lilac', '#C9B6E4'], ['denim', '#8FB0D6'], ['ink', '#1A1714']];
const AVI = ['wear', 'heart', 'ai', 'palette', 'year', 'layers'];
const avOf = () => (S.profile && S.profile.av) || {type: 'initial', color: 'clay'};
function avatarHtml(size = 44) {
  const a = avOf(), col = (AVC.find(c => c[0] === a.color) || AVC[0])[1], dark = a.color === 'ink';
  const inner = a.type === 'photo' && a.photo ? `<img src="${a.photo}" alt="">` : a.type === 'icon' ? cic(a.icon || 'heart', Math.round(size * .62)) : `<b style="font-size:${Math.round(size * .44)}px;color:${dark ? '#FFFDFA' : '#1A1714'}">${esc((uName() || '?').slice(0, 1).toUpperCase())}</b>`;
  let av = `<span class="avatar" style="width:${size}px;height:${size}px;background:${a.type === 'photo' && a.photo ? 'var(--sunken)' : col}">${inner}</span>`;
  const lm = S.profile ? S.profile.lvMax || 1 : 1;
  return lm >= 5 ? `<span class="avw">${av}<span class="avstar" style="width:${Math.max(16, Math.round(size * .36))}px;height:${Math.max(16, Math.round(size * .36))}px" title="Livello Icona"><svg viewBox="0 0 24 24" width="70%" height="70%"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8Z" fill="#fff"/></svg></span></span>` : av;
}
async function squareImg(file, n = 320) {
  const url = URL.createObjectURL(file), img = new Image();
  await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = url; });
  const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', .82);
}
const backBtn = to => `<button class="back" data-act="go" data-to="${SUBV[route()] && FROMTAB ? FROMTAB : to}">${ic('left')}Indietro</button>`;
const chipsHtml = (list, cur, act, extra = '') => list.map(([id, l]) => `<button class="chip ${cur === id ? 'on' : ''}" data-act="${act}" data-v="${esc(id)}" ${extra}>${esc(l)}</button>`).join('');
const collage = ids => { const its = ids.map(itemById).filter(Boolean).slice(0, 9); if (!its.length) return `<div class="collage c1"><div class="muted sm">Nessun capo</div></div>`; return `<div class="collage c${its.length}">${its.map(i => `<div>${pic(i)}</div>`).join('')}</div>`; };
const tileItem = (it, sel) => { const n = (it.wears || []).length, c = cpw(it); return `<button class="tile ${sel ? 'sel' : ''}" data-act="${sel === undefined ? 'item' : 'pick'}" data-id="${it.id}"><div class="ph" style="--tint:${HEX[it.color] || 'transparent'}">${pic(it)}${n ? `<span class="wcount">${ic('flame')}${n}</span>` : ''}${it.second ? '<span class="badge">2ª mano</span>' : ''}${isDirty(it) ? `<span class="wbadge" title="Da lavare">${ic('wash')}</span>` : ''}${sel ? `<span class="tick">${ic('check')}</span>` : ''}</div><div class="nm">${esc(it.name)}</div><div class="mt"><i class="cdot" style="background:${HEX[it.color] || 'var(--line)'}"></i>${c != null ? eur(c) + '/uso' : n + '×'}</div></button>`; };
const lookIds = L => !L ? [] : L.outfit ? ((S.outfits.find(o => o.id === L.outfit) || {}).items || []) : (L.items || []);
/* un giorno può avere più outfit (looks); i campi outfit/items/worn restano come copia del primo, per compatibilità */
function normPlan(p) {
  if (!p) return p;
  if (!Array.isArray(p.looks)) p.looks = (p.outfit || (p.items || []).length) ? [{id: 'l1', label: '', time: '', outfit: p.outfit || null, items: p.items || [], worn: !!p.worn}] : [];
  const f = p.looks[0]; p.outfit = f ? f.outfit || null : null; p.items = f ? f.items || [] : []; p.worn = p.looks.some(l => l.worn);
  return p;
}
const looksOf = d => S.plans[d] ? normPlan(S.plans[d]).looks : [];
const planIds = p => { if (!p) return []; normPlan(p); return [...new Set(p.looks.flatMap(lookIds))]; };
const lookName = (L, k, n) => L.label || (n > 1 ? `Outfit ${k + 1}` : 'Outfit del giorno');
const WK0 = () => 1; /* la settimana inizia di lunedì */
const weekDays = () => { const d = parse(today()), k = (d.getDay() - WK0() + 7) % 7; return [...Array(7)].map((_, i) => addDays(today(), i - k)); };

/* ---------- viste ---------- */
const ACCT = USER.name || '';
const OB = {name: USER.name || '', styles: [], occ: [], fit: 'Regolare', sample: false};
function vOnboard() {
  const tg = (k, list) => list.map(v => `<button class="chip ${OB[k].includes(v) ? 'on' : ''}" data-act="obT" data-k="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('');
  return `<div class="stack" style="padding-top:32px">
  <div class="gap8"><p class="over">${({f: 'Benvenuta', m: 'Benvenuto', n: 'Ti diamo il benvenuto'})[OB.form || 'f']} in Armadio</p><h1>Mettiamo in ordine il tuo stile.</h1><p class="muted">Due minuti per conoscerti: così gli abbinamenti partono dai tuoi gusti.</p></div>
  <label class="f"><span>Come ti chiami?</span><input type="text" id="ob-name" data-ob="name" value="${esc(OB.name)}" placeholder="Il tuo nome" autocomplete="given-name"></label>
  <div class="gap8"><p class="over">Come preferisci che l’app ti parli?</p><div class="chips">${chipsHtml([['f', 'Al femminile'], ['m', 'Al maschile'], ['n', 'In modo neutro']], OB.form || 'f', 'obForm')}</div></div>
  <div class="gap8"><p class="over">Il tuo stile</p><div class="chips wrap">${tg('styles', STYLES)}</div></div>
  <div class="gap8"><p class="over">Per cosa ti vesti più spesso</p><div class="chips wrap">${tg('occ', OCC.map(o => o[1]))}</div></div>
  <div class="gap8"><p class="over">Vestibilità preferita</p><div class="chips wrap">${FITS.map(f => `<button class="chip ${OB.fit === f ? 'on' : ''}" data-act="obF" data-v="${f}">${f}</button>`).join('')}</div></div>
  <button class="ck ${OB.sample ? 'on' : ''}" data-act="obS" style="border:0"><span class="bx">${OB.sample ? ic('check') : ''}</span><span>Parti con un armadio di esempio (18 capi, 3 outfit). Potrai cancellarlo quando vuoi.</span></button>
  <button class="btn pri full" data-act="obGo">Apri il mio armadio</button></div>`;
}

let TODAY = {ids: null, occ: 'casual', style: '', sea: ''};
function vOggi() {
  const p = S.profile, w = W(), t = today(), plan = S.plans[t], h = new Date().getHours();
  const hi = h < 5 ? 'Buonasera' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const ci = (COND.find(c => c[0] === w.cond) || COND[1]);
  if (!TODAY.ids || TODAY.ids.some(id => !itemById(id))) TODAY.ids = dressMe(TODAY.occ, w, null, TODAY.style, TODAY.sea);
  const st = stats(), pids = planIds(plan);
  const TL = looksOf(t), nw = TL.findIndex(l => !l.worn), li = TL.length ? Math.min(TL.length - 1, TODAY.li ?? (nw === -1 ? TL.length - 1 : nw)) : 0, CL = TL[li];
  const todayCard = TL.length ? `<div class="card gap16"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><p class="over">${TL.length > 1 ? `Oggi · ${TL.length} outfit` : 'Pianificato per oggi'}</p><h3>${esc((CL.outfit && (S.outfits.find(o => o.id === CL.outfit) || {}).name) || lookName(CL, li, TL.length))}</h3>${plan.note ? `<p class="muted sm">${esc(plan.note)}</p>` : ''}</div></div>
    ${TL.length > 1 ? `<div class="chips">${TL.map((l, k) => `<button class="chip ${k === li ? 'on' : ''}" data-act="todayLook" data-v="${k}">${l.worn ? ic('check') : ''}${esc(lookName(l, k, TL.length))}${l.time ? ' · ' + esc(l.time) : ''}</button>`).join('')}</div>` : ''}${collage(lookIds(CL))}
    <div class="row">${CL.worn ? `<span class="btn" style="cursor:default">${ic('check')}Indossato</span>` : `<button class="btn pri" data-act="wearLook" data-d="${t}" data-l="${CL.id}">${ic('check')}L'ho indossato</button>`}<button class="btn" data-act="day" data-d="${t}">${TL.length > 1 ? 'Gestisci' : 'Cambia o aggiungi'}</button></div></div>`
  : `<div class="card gap16 dmcard"><div class="row between"><div><p class="over">Dress me · suggerimento per oggi</p><h3>${esc(styledName(TODAY.ids, TODAY.style))}</h3></div><button class="btn ib" data-act="shuffle" aria-label="Mescola">${ic('shuffle')}</button></div>
    <div class="gap8"><p class="over">Occasione</p><div class="chips">${chipsHtml(OCC, TODAY.occ, 'todayOcc')}</div><p class="over">Stile che vuoi ottenere</p><div class="chips">${styleChips(TODAY.style, 'todayStyle')}</div><p class="over">Stagione${TODAY.sea ? ` · <span style="text-transform:none;letter-spacing:0;font-weight:500">outfit pensato per ${seaArt(TODAY.sea)}, non per il meteo di oggi</span>` : ''}</p><div class="chips">${seaChips(TODAY.sea, 'todaySea')}</div></div>
    ${S.items.length ? collage(TODAY.ids) + accPanel(TODAY.ids, 'accT', TODAY) + styleAdvice(TODAY.ids, TODAY.style, true) : `<div class="empty">Aggiungi qualche capo e ti propongo un outfit ogni mattina.</div>`}
    <div class="row"><button class="btn pri" data-act="planToday">Lo metto oggi</button><button class="btn" data-act="saveSug">Salva outfit</button><button class="btn ai" data-act="stylist">${ic('spark')}Stylist AI</button></div></div>`;
  return `<div class="stack"><div class="top ohero" data-tod="${h < 5 || h >= 21 ? 'notte' : h < 12 ? 'mattina' : h < 18 ? 'giorno' : 'sera'}" style="position:relative"><button class="avtop" data-act="go" data-to="profilo" aria-label="Il tuo profilo">${avatarHtml(44)}</button><div style="padding-right:56px"><p class="odate">${ic(h < 5 || h >= 21 ? 'moon' : 'sun')}${esc(fmtDay(t))}</p><h1>${isBday() ? 'Buon compleanno' : hi}${uName() ? ', ' + esc(uName()) : ''}${isBday() ? '!' : '.'}</h1>${greetLine() ? `<p class="greet">${esc(greetLine())}</p>` : ''}${isBday() ? `<button class="chip" style="margin-top:8px" data-act="bdayCard">${ic('share')}La tua card di auguri</button>` : ''}${p.noQuote ? '' : `<p class="quote">${esc(quoteOfDay())}</p>`}${uName() ? '' : `<button class="btn ghost" style="min-height:0;padding:4px 0;font-size:14px;text-decoration:underline" data-act="askName">Come ti chiami?</button>`}</div></div>
  ${giftBand()}
  ${starterTile()}
  <div class="gap8"><div class="row between"><p class="over oh" style="--oc:#4F7DF0">${ic('cal')}Questa settimana</p><button class="btn ghost sm" data-act="go" data-to="agenda">Agenda ${ic('right')}</button></div>
  <div class="week">${weekDays().map(d => `<button class="day ${d === t ? 'today' : ''}" data-act="day" data-d="${d}"><span class="xs">${parse(d).toLocaleDateString('it-IT', {weekday: 'short'}).replace('.', '')}</span><b>${parse(d).getDate()}</b>${S.plans[d] ? '<i class="dot"></i>' : ''}</button>`).join('')}</div></div>
  <button class="wx" data-c="${esc(w.cond)}" data-act="weather"><span class="wxi">${ic(ci[2])}</span><span class="t">${esc(w.temp)}°</span><span><b>${esc(w.phrase && w.auto !== false ? w.phrase : ci[1])}${w.city ? ' a ' + esc(w.city) : ''}</b><br><span class="sm">${w.loc && w.auto !== false && w.at ? `${w.feel != null && !isNaN(w.feel) ? 'Percepiti ' + esc(w.feel) + '° · ' : ''}Open-Meteo, aggiornato alle ${new Date(w.at).toLocaleTimeString('it-IT', {hour: '2-digit', minute: '2-digit'})}${w.alert ? '<br>' + esc(w.alert) : ''}` : w.err ? 'Meteo automatico non raggiungibile: tocca per riprovare o inserirlo a mano.' : CONFIG.weather ? 'Tocca per scegliere la tua città: il meteo si aggiorna da solo.' : 'Tocca per scegliere la tua città: il meteo si aggiorna da solo.'}</span></span></button>
  ${w.days && w.days.length > 1 && w.auto !== false ? `<div class="fc">${w.days.slice(1, 8).map(d => `<div><span class="r" style="text-transform:capitalize">${parse(d.date).toLocaleDateString('it-IT', {weekday: 'short'}).replace('.', '')}</span>${ic((COND.find(c => c[0] === d.cond) || COND[1])[2])}<b>${d.max}°</b> <span class="r">${d.min}°</span></div>`).join('')}</div>` : ''}
  ${todayCard}
  ${memoryCard()}${recapBanner()}${momentCard()}
  ${activeGoals().length ? `<div class="gap8"><div class="row between"><p class="over oh" style="--oc:#3FB37A">${ic('target')}I tuoi obiettivi</p><button class="btn ghost sm" data-act="go" data-to="obiettivi">Tutti ${ic('right')}</button></div><div class="card gap16">${activeGoals().slice(0, 2).map(g => goalMini(g)).join('')}</div></div>` : ''}
  ${st.sleeping.length && S.items.length ? `<button class="card row" style="width:100%;text-align:left;cursor:pointer;gap:14px" data-act="go" data-to="stats"><div class="ph" style="width:56px;aspect-ratio:4/5;flex:none">${pic(st.sleeping[0])}</div><div style="flex:1"><b>${st.sleeping.length} capi riposano da più di 2 mesi</b><div class="muted sm">Rimettili in circolo o valuta di donarli.</div></div>${ic('right')}</button>` : ''}
  <div class="gap8"><p class="over oh" style="--oc:#8B5CF6">${ic('spark')}Strumenti</p><div class="tools">
   <button class="tool wide" style="background:linear-gradient(110deg,color-mix(in srgb,var(--blush) 60%,var(--surface)),color-mix(in srgb,var(--butter) 60%,var(--surface)))" data-act="go" data-to="armocromia">${cic('palette', 36)}<div><b>${armo() ? 'Armocromia · ' + esc(armo().l) : 'Scopri la tua armocromia'}</b><br><span>${armo() ? 'I tuoi colori migliori e come usarli' : 'I colori che ti valorizzano, con un selfie'}</span></div>${armo() ? `<span class="tpal">${armo().pal.slice(0, 6).map(([, h]) => `<i style="background:${h}"></i>`).join('')}</span>` : ''}</button>
   <button class="tool" style="--tc:var(--sage)" data-act="go" data-to="stats">${cic('stats', 34)}<div><b>Statistiche</b><br><span>Costo per uso, colori, abitudini</span></div></button>
   <button class="tool ai" style="--tc:var(--lilac)" data-act="go" data-to="consulente"><span class="aitag">AI</span>${cic('ai', 34)}<div><b>Consulente stile</b><br><span>Una foto, un parere AI</span></div></button>
   <button class="tool" style="--tc:var(--butter)" data-act="go" data-to="valigia">${cic('trip', 34)}<div><b>Valigia</b><br><span>Liste per i viaggi</span></div></button>
   <button class="tool" style="--tc:var(--blush)" data-act="go" data-to="wishlist">${cic('heart', 34)}<div><b>Wishlist</b><br><span>${S.wish.length} ${S.wish.length === 1 ? "desiderio" : "desideri"}</span></div></button>
   <button class="tool" style="--tc:color-mix(in srgb,var(--clay) 55%,var(--surface))" data-act="go" data-to="agenda">${cic('plan', 34)}<div><b>Agenda</b><br><span>Outfit ed eventi della settimana</span></div></button>
   <button class="tool" style="--tc:var(--lilac)" data-act="go" data-to="taglie">${cic('tape', 34)}<div><b>Taglie</b><br><span>Trova la taglia giusta</span></div></button>
  </div></div></div>`;
}

function vArmadio() {
  const q = UI.q.trim().toLowerCase();
  if (UI.cat.startsWith('u:') && !ucat(UI.cat.slice(2))) UI.cat = 'tutto';
  const uc = UI.cat.startsWith('u:') ? ucat(UI.cat.slice(2)) : null;
  let list = S.items.filter(i => (UI.cat === 'tutto' || (uc ? inUcat(i, uc.id) : i.cat === UI.cat)) && (!UI.sub || i.sub === UI.sub) && (!q || [i.name, i.brand, i.color, SUBL[i.sub], ...(i.groups || []).map(g => (ucat(g) || {}).n || ''), ...(i.tags || []), i.note || ''].join(' ').toLowerCase().includes(q)));
  const fsea = UI.fs === 'ora' ? seasonNow() : UI.fs;
  UI.tags = UI.tags.filter(t => S.items.some(i => (i.tags || []).includes(t)));
  list = list.filter(i => (!fsea || effSeasons(i).includes(fsea)) && UI.tags.every(t => (i.tags || []).includes(t)) && (!UI.fn || (i.note || '').trim()) && (!UI.fw || (UI.fw === 'sporchi') === isDirty(i)));
  const nf = (UI.fs ? 1 : 0) + UI.tags.length + (UI.fn ? 1 : 0) + (UI.fw ? 1 : 0), tg = allTags(), dirty = S.items.filter(isDirty);
  const by = {recenti: (a, b) => (b.created || '').localeCompare(a.created || ''), piu: (a, b) => (b.wears || []).length - (a.wears || []).length, meno: (a, b) => (a.wears || []).length - (b.wears || []).length,
    ultimo: (a, b) => (lastWorn(a) || '').localeCompare(lastWorn(b) || ''), cpw: (a, b) => (cpw(a) ?? 1e9) - (cpw(b) ?? 1e9)};
  list = list.sort(by[UI.sort]);
  const val = S.items.reduce((s, i) => s + (Number(i.price) || 0), 0);
  return `<div class="stack"><div class="top"><div><p class="over valrow">Il tuo guardaroba<button class="valeye" data-act="valToggle" aria-label="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}" title="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}">${ic(valHidden() ? 'eye' : 'eyeoff')}</button></p><h1>Armadio</h1></div><button class="btn pri" data-act="addItem">${ic('plus')}Aggiungi</button></div>
  ${S.items.length ? (() => { const top = [...S.items].sort((a, b) => (b.wears || []).length - (a.wears || []).length)[0], sec = S.items.filter(i => i.second).length;
    return `<div class="astats"><div style="--c:#4F7DF0">${ic('hanger')}<b>${S.items.length}</b><span>capi</span></div><div style="--c:#3FB37A">${ic('recycle')}<b>${sec}</b><span>di 2ª mano</span></div><div style="--c:#F0643A">${ic('flame')}<b>${esc(top.name)}</b><span>il più usato</span></div></div>`; })() : ''}
  <div class="gap8"><div class="srch">${ic('search')}<input type="search" id="q" data-in="q" value="${esc(UI.q)}" placeholder="Cerca per nome, marca, colore" aria-label="Cerca"></div>
  <div class="chips catchips">${chipsHtml(catChoices(), UI.cat, 'cat')}<button class="chip addc" data-act="newCat">${ic('plus')}Nuova categoria</button></div>
  ${uc ? `<div class="row between ucbar"><span class="sm">${ic('folder')}<b>${esc(uc.n)}</b> · la tua categoria</span><button class="btn sm" data-act="editCat" data-id="${uc.id}">${ic('edit')}Gestisci</button></div>` : UI.cat !== 'tutto' ? `<div class="chips">${chipsHtml([['', 'Tutti'], ...SUBS[UI.cat]], UI.sub, 'sub')}</div>` : ''}
  ${dirty.length ? `<div class="washbar"><span>${ic('wash')}<b>${dirty.length} ${dirty.length === 1 ? 'capo da lavare' : 'capi da lavare'}</b></span><span class="row" style="gap:6px;flex-wrap:nowrap">${UI.fw !== 'sporchi' ? `<button class="btn" data-act="washShow">Vedi</button>` : ''}<button class="btn" data-act="washAll">Tutto lavato</button></span></div>` : ''}
  ${UI.fopen ? `<div class="fpanel gap8"><p class="over">Stagione</p><div class="chips">${chipsHtml([['', 'Tutte'], ['ora', 'Di stagione ora · ' + seasonNow()], ...SEASONS.map(x => [x, x])], UI.fs, 'fSeason')}</div>
  <p class="over">Etichette</p>${tg.length ? `<div class="chips wrap">${tg.map(t => `<button class="chip ${UI.tags.includes(t) ? 'on' : ''}" data-act="fTagF" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : `<p class="muted sm" style="margin:0">Nessuna etichetta ancora: aggiungile da Modifica nella scheda di un capo.</p>`}
  <p class="over">Bucato</p><div class="chips">${chipsHtml([['', 'Tutti'], ['puliti', 'Puliti'], ['sporchi', 'Da lavare']], UI.fw, 'fWash')}</div>
  <div class="row between"><button class="chip ${UI.fn ? 'on' : ''}" data-act="fNote">${ic('note')}Solo capi con note</button>${nf ? `<button class="btn ghost" style="min-height:34px;padding:0 6px;font-size:14px;text-decoration:underline" data-act="fReset">Azzera filtri</button>` : ''}</div>
  <p class="muted xs" style="margin:0">Se un capo non ha stagioni indicate, le deduciamo dal tipo: puoi correggerle da Modifica.</p></div>` : ''}
  <div class="row between" style="gap:8px"><div class="row" style="gap:8px"><button class="btn fbtn ${nf ? 'on' : ''}" data-act="fToggle" aria-expanded="${UI.fopen}">${ic('filter')}Filtri${nf ? ' · ' + nf : ''}</button><span class="muted sm">${list.length} ${list.length === 1 ? 'capo' : 'capi'}</span></div><div class="row" style="gap:8px">${gridSeg()}<select style="width:auto;min-height:38px;padding:6px 12px;font-size:14px" data-in="sort" aria-label="Ordina">${[['recenti', 'Aggiunti di recente'], ['piu', 'Più indossati'], ['meno', 'Meno indossati'], ['ultimo', 'Indossati da più tempo'], ['cpw', 'Costo per uso più basso']].map(([v, l]) => `<option value="${v}" ${UI.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div></div>
  ${list.length ? `<div class="grid c${UI.cols}">${list.map(i => tileItem(i)).join('')}</div>` : uc && !q ? `<div class="empty"><h3>${esc(uc.n)} è ancora vuota</h3><p>Scegli quali capi metterci: restano anche nelle loro categorie normali.</p><button class="btn pri" data-act="editCat" data-id="${uc.id}">${ic('plus')}Aggiungi capi</button></div>` : `<div class="empty"><h3>Qui è ancora vuoto</h3><p>Fotografa un capo: l'AI lo riconosce e compila i dettagli.</p><button class="btn pri" data-act="addItem">${ic('cam')}Aggiungi un capo</button></div>`}</div>`;
}

function vOutfit() {
  const lbs = ['tutti', ...new Set(S.outfits.map(o => o.lookbook).filter(Boolean))];
  const oq = UI.oq.trim().toLowerCase();
  const oHay = o => [o.name, o.lookbook, STY[o.style] ? STY[o.style].l : '', (OCC.find(x => x[0] === o.occ) || [, ''])[1], ...(o.items || []).map(id => (itemById(id) || {}).name || '')].join(' ').toLowerCase();
  const list = S.outfits.filter(o => (UI.lb === 'tutti' || o.lookbook === UI.lb) && (!oq || oq.split(/\s+/).every(w => oHay(o).includes(w))))
    .sort((a, b) => oq ? ((b.name || '').toLowerCase().includes(oq) - (a.name || '').toLowerCase().includes(oq)) : 0);
  return `<div class="stack"><div class="top"><div><p class="over">${S.outfits.length} outfit salvati</p><h1>Outfit</h1></div><button class="btn pri" data-act="maker">${ic('plus')}Crea</button></div>
  <div class="oacts"><button class="oact dm" data-act="dressMe"><span class="oai">${ic('shuffle')}</span><b>Dress me</b><span>Un look a caso con i tuoi capi</span></button><button class="oact sa" data-act="stylist"><span class="oai">${ic('spark')}</span><b>Stylist AI</b><span>L’AI ti propone un look</span></button></div>
  ${S.outfits.length ? `<div class="srch">${ic('search')}<input type="search" id="oq" data-in="oq" value="${esc(UI.oq)}" placeholder="Cerca un outfit per nome" aria-label="Cerca outfit"></div>` : ''}
  ${lbs.length > 1 ? `<div class="gap8"><p class="over oh" style="--oc:#E2457E">${ic('folder')}Lookbook</p><div class="chips catchips">${chipsHtml(lbs.map(l => [l, l === 'tutti' ? 'Tutti' : l]), UI.lb, 'lb')}</div></div>` : ''}
  <div class="row between"><span class="muted sm">${list.length} outfit${oq ? ` per “${esc(UI.oq.trim())}”` : ''}</span>${list.length ? gridSeg() : ''}</div>
  ${list.length ? `<div class="ogrid c${UI.cols}">${list.map(o => { const cs = (o.items || []).map(itemById).filter(Boolean).map(i => HEX[i.color]).filter(Boolean), n = (o.items || []).filter(itemById).length, tags = [...new Set([STY[o.style] ? STY[o.style].l : '', (OCC.find(x => x[0] === o.occ) || [, ''])[1], o.season || ''].filter(Boolean))].filter(t => t !== o.lookbook).slice(0, o.lookbook ? 1 : 2);
    return `<button class="tile otile" style="--g1:${cs[0] || 'transparent'};--g2:${cs[1] || cs[0] || 'transparent'}" data-act="outfit" data-id="${o.id}"><div class="ocw">${collage(o.items)}</div><div class="nm">${esc(o.name)}</div>${tags.length || o.lookbook ? `<div class="otags">${o.lookbook ? `<span class="lb">${esc(o.lookbook)}</span>` : ''}${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}<div class="odots">${cs.slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('')}<span>${n} ${n === 1 ? 'capo' : 'capi'}</span></div></button>`; }).join('')}</div>` : `${oq ? `<div class="empty"><h3>Nessun outfit trovato</h3><p>Prova con un'altra parola: cerco nel nome, nel lookbook, nello stile e nei capi.</p><button class="btn" data-act="oqClear">Mostra tutti</button></div>` : ''}${oq ? '' : `<div class="empty"><h3>Nessun outfit ancora</h3><p>Componine uno a mano, chiedi allo stylist o lascia fare a Dress me.</p></div>`}`}</div>`;
}

function vAgenda() {
  const [y, m] = UI.month.split('-').map(Number), first = new Date(y, m - 1, 1), k = (first.getDay() - WK0() + 7) % 7, t = today();
  const days = [...Array(42)].map((_, i) => ymd(new Date(y, m - 1, 1 - k + i)));
  const title = first.toLocaleDateString('it-IT', {month: 'long', year: 'numeric'});
  const up = Object.keys(S.plans).filter(d => d >= t).sort().slice(0, 6);
  return `<div class="stack">${backBtn('oggi')}<div class="top" style="padding-top:0"><div><p class="over">Pianifica i tuoi look</p><h1 style="text-transform:capitalize">${title}</h1></div><div class="row"><button class="btn ib" data-act="mon" data-v="-1" aria-label="Mese precedente">${ic('left')}</button><button class="btn ib" data-act="mon" data-v="1" aria-label="Mese successivo">${ic('right')}</button></div></div>
  <div class="month">${(WK0() === 0 ? ['D', 'L', 'M', 'M', 'G', 'V', 'S'] : ['L', 'M', 'M', 'G', 'V', 'S', 'D']).map(d => `<div class="h">${d}</div>`).join('')}${days.map(d => { const p = S.plans[d], its = planIds(p).map(itemById).filter(Boolean).slice(0, 3);
    return `<button class="md ${d.slice(0, 7) !== UI.month ? 'out' : ''} ${d === t ? 'today' : ''} ${p ? 'planned' : ''}" data-act="day" data-d="${d}" aria-label="${fmtDay(d)}">${parse(d).getDate()}${its.length ? `<span class="cs">${its.map(i => `<i style="background:${HEX[i.color] || '#999'}"></i>`).join('')}</span>` : ''}</button>`; }).join('')}</div>
  <div class="gap8"><p class="over">In arrivo</p>${up.length ? `<div class="card" style="padding:4px 16px">${up.map(d => { const p = S.plans[d], o = S.outfits.find(x => x.id === p.outfit), f = planIds(p).map(itemById).filter(Boolean)[0];
    return `<button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;cursor:pointer;text-align:left" data-act="day" data-d="${d}"><div class="mini">${f ? pic(f) : ''}</div><div class="gr"><b style="text-transform:capitalize">${esc(fmtDay(d))}</b><div class="muted sm">${esc(o ? o.name : 'Outfit libero')}${looksOf(d).length > 1 ? ' + altri ' + (looksOf(d).length - 1) : ''}${p.note ? ' · ' + esc(p.note) : ''}</div></div>${ic('right')}</button>`; }).join('')}</div>` : `<p class="muted">Niente in programma. Tocca un giorno per assegnare un outfit o un evento.</p>`}</div></div>`;
}

function vPersonalizza() {
  const p = S.profile || {};
  return `<div class="stack">${backBtn('profilo')}<div><p class="over">Il tuo profilo</p><h1>Personalizza profilo</h1><p class="muted">Come ti chiami, come ti parla l’app e come appare.</p></div>
  <div class="gap8"><div class="row between"><p class="over">Foto o avatar</p></div><div class="row" style="gap:14px;flex-wrap:nowrap;align-items:center">${avatarHtml(84)}<div class="gap8" style="flex:1">
    <div class="chips">${chipsHtml([['initial', 'Iniziale'], ['icon', 'Icona'], ['photo', 'Foto']], avOf().type, 'avType')}</div>
    ${avOf().type === 'photo' ? `<div class="row" style="gap:8px"><label class="btn" style="cursor:pointer">${ic('cam')}${avOf().photo ? 'Cambia foto' : 'Scegli una foto'}<input type="file" accept="image/*" data-file="avatar" hidden></label>${avOf().photo ? `<button class="btn ghost" data-act="avDel">Togli</button>` : ''}</div><p class="muted xs" style="margin:0">Visibile solo a te. Viene ritagliata al centro.</p>` : ''}</div></div>
    ${avOf().type === 'icon' ? `<div class="avpick">${AVI.map(n => `<button class="${avOf().icon === n ? 'on' : ''}" data-act="avIcon" data-v="${n}" aria-label="Icona ${n}">${cic(n, 30)}</button>`).join('')}</div>` : ''}
    ${avOf().type !== 'photo' ? `<div class="avcol">${AVC.map(([k, h]) => `<button class="${avOf().color === k ? 'on' : ''}" style="background:${h}" data-act="avColor" data-v="${k}" aria-label="Colore ${k}"></button>`).join('')}</div>` : ''}</div>
  <label class="f"><span>Nome</span><input type="text" data-in="pname" value="${esc(p.name || '')}"></label>
  <label class="f"><span>Il tuo motto di stile · facoltativo</span><input type="text" data-in="pmotto" maxlength="60" value="${esc(p.motto || '')}" placeholder="Es. Meno ma meglio"></label>
  <div class="gap8"><p class="over">Come ti parla l’app</p><div class="chips">${chipsHtml([['f', 'Al femminile'], ['m', 'Al maschile'], ['n', 'In modo neutro']], p.form || 'f', 'pForm')}</div></div>
  <div class="gap8"><p class="over">Il tuo compleanno · facoltativo</p><div class="row" style="flex-wrap:nowrap;gap:8px"><select data-in="bdD" aria-label="Giorno">${['', ...Array.from({length: 31}, (_, i) => String(i + 1).padStart(2, '0'))].map(v => `<option value="${v}" ${(p.bday || '').slice(3) === v ? 'selected' : ''}>${v ? +v : 'Giorno'}</option>`).join('')}</select><select data-in="bdM" aria-label="Mese">${['', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'].map((m, i) => `<option value="${i ? String(i).padStart(2, '0') : ''}" ${i && (p.bday || '').slice(0, 2) === String(i).padStart(2, '0') ? 'selected' : ''}>${m || 'Mese'}</option>`).join('')}</select></div><p class="muted xs" style="margin:0">Solo giorno e mese, per farti gli auguri.</p></div>
  <div class="gap8"><p class="over">Tema dell’app</p><div class="accents">${THEMES.map(([k, l, a, g]) => `<button class="acc ${accentNow() === k ? 'on' : ''}" data-act="pAccent" data-v="${k}" aria-pressed="${accentNow() === k}"><span class="accp" style="background:${g}"><i style="background:${a}"></i><i></i><i></i></span><b>${l}</b>${thTag(k)}</button>`).join('')}
    ${(() => { const A = armo(), on = accentNow() === 'armo', x = A ? armoAccent() : null;
      return `<button class="acc armo-t ${on ? 'on' : ''}" data-act="pAccent" data-v="armo" aria-pressed="${on}">
      <span class="armo-bg" style="background:${A ? `linear-gradient(120deg,${A.pal.slice(0, 6).map(c => c[1]).join(',')})` : 'linear-gradient(120deg,#F2A27A,#E58FA8,#8FB0D6,#A9B89A,#C49A6C)'}"></span>
      <span class="armo-in"><span class="armo-prev" style="${x ? `--pa:${x.acc};--pt:color-mix(in srgb,${x.tint} 22%,#FBF8F4)` : ''}"><i></i><i></i><i></i><u></u></span>
      <span class="armo-tx"><b>La mia armocromia</b><span class="xs">${A ? esc(A.l) : 'Scopri prima la tua stagione'}</span>
      ${A ? `<span class="armo-dots">${A.pal.slice(0, 8).map(c => `<i style="background:${c[1]}"></i>`).join('')}</span>` : ''}</span>
      ${thTag('armo')}</span></button>`; })()}</div>
    <p class="muted xs" style="margin:0">${armo() ? `Il tema “La mia armocromia” usa la palette ${esc(armo().l)}.` : 'Per il tema “La mia armocromia” scopri prima la tua armocromia.'} Funzionano anche in modalità scura.</p></div>
    ${armo() ? `<div class="row between" style="flex-wrap:nowrap;gap:10px;margin-top:4px"><span class="gr"><b class="sm">Intensità del tema “La mia armocromia”</b><span class="muted xs" style="display:block">${armoInt() === 'sobria' ? 'Toni profondi: blu, verdi, cammello. Rosa e fucsia solo nei dettagli.' : 'Tutti i colori della tua palette, pieni e luminosi.'}</span></span><div class="chips" style="flex:none;flex-wrap:nowrap">${[['vivace', 'Vivace'], ['sobria', 'Sobria']].map(([k, l]) => `<button class="chip ${armoInt() === k ? 'on' : ''}" data-act="armoInt" data-v="${k}">${l}</button>`).join('')}</div></div>` : ''}
  <div class="gap8"><p class="over">Stile delle icone</p><div class="themes">${[['soft', 'Morbide', 'Linee e colori pieni'], ['glass', 'Vetro', 'Trasparenze e sfumature'], ['pixel', 'Pixel', 'Stile 8 bit']].map(([k, l, d]) => `<button class="thm ${iconStyle() === k ? 'on' : ''}${icLocked(k) ? ' lk' : ''}" data-act="iconStyle" data-v="${k}" aria-pressed="${iconStyle() === k}"><span class="row" style="gap:6px;flex-wrap:nowrap">${['heart', 'stats', 'trip'].map(n => k === 'glass' ? glSvg(n, 30) : k === 'pixel' ? pxSvg(n, 32) : `<svg class="cic" viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="#1A1714" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${CI[n]}</svg>`).join('')}</span><b>${l}</b><span class="xs muted">${d}</span>${icTag(k)}</button>`).join('')}</div></div>
  <div class="gap8"><p class="over">Aspetto</p><div class="row between ck" style="border:0;cursor:default;padding:0"><span class="gr"><b>Frase del giorno</b><span class="muted sm" style="display:block">Un pensiero di stile sotto il saluto, in Oggi</span></span><button class="chip ${p.noQuote ? '' : 'on'}" data-act="qToggle">${p.noQuote ? 'Spenta' : 'Attiva'}</button></div>
  ${p.noQuote ? '' : hasLv(3) ? `<div class="chips">${QSETS.map(([k, l]) => `<button class="chip ${qSet() === k ? 'on' : ''}" data-act="qSet" data-v="${k}">${l}</button>`).join('')}</div>` : `<p class="muted xs" style="margin:0">${ic('lock')} Al livello 3 si sbloccano i consigli pratici e le curiosità di moda.</p>`}<div class="themes" role="radiogroup" aria-label="Aspetto">${[['auto', 'Automatico', 'Come il telefono'], ['light', 'Chiaro', 'Sempre chiaro'], ['dark', 'Scuro', 'Sempre scuro']].map(([k, l, d]) => `<button class="thm ${themeNow() === k ? 'on' : ''}" data-act="theme" data-v="${k}" role="radio" aria-checked="${themeNow() === k}"><span class="thp ${k}"><i></i><i></i></span><b>${l}</b><span class="xs muted">${d}</span></button>`).join('')}</div></div>
  <div class="gap8"><p class="over">Lettura e movimento</p>
    <div class="card gap8 prefs">
      <div class="gap8"><b>Dimensione del testo</b><div class="chips">${chipsHtml([['n', 'Normale'], ['l', 'Grande'], ['xl', 'Molto grande']], p.textSize || 'n', 'pText')}</div></div>
      <div class="row between" style="flex-wrap:nowrap"><span><b>Riduci le animazioni</b><span class="muted sm" style="display:block">Niente coriandoli, rotazioni e transizioni</span></span><button class="chip ${p.calm ? 'on' : ''}" data-act="pCalm">${p.calm ? 'Attivo' : 'Spento'}</button></div>
    </div></div>
  </div>`;
}
function vProfilo() {
  const p = S.profile, tg = (k, list) => list.map(v => `<button class="chip ${(p[k] || []).includes(v) ? 'on' : ''}" data-act="pT" data-k="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('');
  const lv = levelInfo(), stk = streakInfo();
  return `<div class="stack"><div class="tuhero" style="--g1:${LVCOL[lv.n - 1][0]};--g2:${LVCOL[lv.n - 1][1]}">
    <div class="tuband"></div>
    <div class="tuin"><button class="avbig" data-act="go" data-to="personalizza" aria-label="Cambia foto o avatar">${avatarHtml(84)}<span class="aved">${ic('edit')}</span></button>
    <p class="over" style="margin-top:10px">Il tuo profilo</p><h1>${esc(p.name || 'Tu')}</h1>${p.motto ? `<p class="motto">“${esc(p.motto)}”</p>` : ''}
    <div class="tupills"><button class="tupill lv" data-act="go" data-to="obiettivi" style="background:${lvGrad(lv.n)}">${ic(LVICO[lv.n - 1])}Livello ${lv.n} · ${esc(lv.name)}</button><button class="tupill stk" data-act="go" data-to="obiettivi">${ic('flame')}${stk.cur} gg di fila</button></div>
    <div class="tustats"><div><b>${S.items.length}</b><span>capi</span></div><div><b>${S.outfits.length}</b><span>outfit</span></div><div><b>${wornDays().size}</b><span>giorni segnati</span></div><div><b>${Object.keys(MEDALS).filter(k => wonCount(k)).length}</b><span>medaglie</span></div></div></div></div>
  <div class="gap8"><p class="over oh" style="--oc:#E2457E">${ic('spark')}Il tuo stile</p><div class="chips wrap">${tg('styles', STYLES)}</div></div>
  <div class="gap8"><p class="over oh" style="--oc:#4F7DF0">${ic('cal')}Occasioni</p><div class="chips wrap">${tg('occ', OCC.map(o => o[1]))}</div></div>
  <div class="gap8"><p class="over oh" style="--oc:#3FB37A">${ic('ruler')}Vestibilità</p><div class="chips wrap">${FITS.map(f => `<button class="chip ${p.fit === f ? 'on' : ''}" data-act="pF" data-v="${f}">${f}</button>`).join('')}</div></div>
  <div class="card tumenu" style="padding:4px 16px">${[['personalizza', 'wear', 'Personalizza profilo', 'Foto, nome, temi e icone', '#E2457E'], ['anno', 'year', `Il tuo ${recapYear()} nell’armadio`, 'Il riepilogo del tuo anno', '#E0A22A'], ['stats', 'stats', 'Statistiche', 'Costo per uso, colori, abitudini', '#3FB37A'], ['wishlist', 'heart', 'Wishlist', 'I capi che desideri', '#F0643A'], ['valigia', 'trip', 'Valigia', 'Liste per i viaggi', '#4F7DF0'], ['armocromia', 'palette', 'Armocromia', 'I colori che ti valorizzano', '#8B5CF6']].map(([to, i, l, d, c]) => `<button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;cursor:pointer;text-align:left;min-height:64px" data-act="go" data-to="${to}"><span class="tumi" style="--c:${c}">${cic(i, 28)}</span><span class="gr"><b>${l}</b><span class="muted xs" style="display:block">${d}</span></span>${ic('right')}</button>`).join('')}</div>
  <div class="gap8"><p class="over">Account e dati</p>
  <p class="note">I tuoi dati sono salvati nel tuo account${USER.email ? ' (' + esc(USER.email) + ')' : ''}: li vedi solo tu, da qualsiasi dispositivo.</p>
  <div class="row"><a class="btn" href="/api/auth/export" download="armadio-dati.json">${ic('copy')}Scarica i miei dati</a><button class="btn" data-act="logout">Esci</button></div>
  <div class="row"><button class="btn danger" data-act="wipe">${ic('trash')}Svuota l'armadio</button><button class="btn ghost danger" data-act="delAcc">Elimina account</button></div>
  <p class="muted xs"><a href="/privacy">Privacy</a> · <a href="/terms">Termini di servizio</a></p></div></div>`;
}
function vStats() {
  const s = stats(), n = S.items.length || 1;
  const colors = Object.entries(s.colors).sort((a, b) => b[1] - a[1]);
  const max = colors.length ? colors[0][1] : 1;
  const missing = ['top', 'bottom', 'outer', 'shoes'].filter(k => !s.cats[k]).map(k => ({top: 'maglie o camicie', bottom: 'pantaloni o gonne', outer: 'un capospalla', shoes: 'scarpe'}[k]));
  const brights = colors.filter(c => !NEUTRAL.has(c[0])).length;
  const li = (i, right) => `<button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;cursor:pointer;text-align:left" data-act="item" data-id="${i.id}"><div class="mini">${pic(i)}</div><div class="gr"><b>${esc(i.name)}</b><div class="muted sm">${(i.wears || []).length} utilizzi${lastWorn(i) ? ' · ultimo ' + daysAgo(lastWorn(i)) + ' giorni fa' : ' · mai indossato'}</div></div><span class="num">${right}</span></button>`;
  return `<div class="stack">${backBtn('oggi')}<div><p class="over">Come ti vesti davvero</p><h1>Statistiche</h1></div>
  <div class="kpis"><div class="kpi"><span class="over">Capi</span><b>${S.items.length}</b></div><div class="kpi"><span class="over valrow">Valore<button class="valeye" data-act="valToggle" aria-label="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}">${ic(valHidden() ? 'eye' : 'eyeoff')}</button></span><b>${eur(s.value).replace(',00', '')}</b></div>
  <div class="kpi" style="background:var(--sage);color:#1A1714;border-color:var(--sage)"><span class="over" style="color:inherit">Usati in 30 giorni</span><b>${s.rate}%</b></div>
  <div class="kpi"><span class="over">Acquisti ${today().slice(0, 4)}</span><b>${s.intakeNew + s.intakeSecond}</b><span class="xs muted">${s.intakeSecond} di seconda mano</span></div></div>
  <div class="card gap8"><h3>Costo per utilizzo</h3><p class="muted sm">Prezzo diviso per le volte che l'hai indossato. Più è basso, più quel capo ti ha ripagato.</p>
  ${s.withCpw.length ? s.withCpw.slice(0, 4).map(i => li(i, eur(cpw(i)))).join('') + (s.withCpw.length > 4 ? `<p class="over" style="padding-top:12px">Da sfruttare di più</p>` + s.withCpw.slice(-3).reverse().map(i => li(i, eur(cpw(i)))).join('') : '') : '<p class="muted">Aggiungi prezzi e segna quando indossi i capi.</p>'}</div>
  <div class="card gap8"><h3>La tua palette</h3>${colors.map(([c, k]) => `<div class="bar"><span style="text-transform:capitalize">${esc(c)}</span><span class="tr"><i style="width:${k / max * 100}%;background:${HEX[c] || '#999'}"></i></span><span class="num">${Math.round(k / n * 100)}%</span></div>`).join('')}
  <p class="muted sm" style="padding-top:8px">${brights === 0 ? 'Solo neutri: un capo colorato renderebbe più vari gli abbinamenti.' : brights > colors.length / 2 ? 'Tanti colori accesi: qualche neutro in più rende tutto più facile da abbinare.' : 'Buon equilibrio fra neutri e colori.'}${missing.length ? ' Manca ' + missing.join(', ') + '.' : ''}</p></div>
  <div class="card gap8"><h3>Riposano da tempo</h3><p class="muted sm">Non indossati da oltre 60 giorni.</p>${s.sleeping.length ? s.sleeping.slice(0, 8).map(i => li(i, `<span class="btn" style="min-height:34px;padding:0 12px;font-size:13px">Abbina</span>`).replace('data-act="item"', 'data-act="styleWith"')).join('') : '<p class="muted">Usi tutto il tuo armadio. Ottimo.</p>'}</div></div>`;
}

function vWishlist() {
  const match = w => S.items.filter(i => slot(i.sub) !== slot(w.sub) && (NEUTRAL.has(i.color) || NEUTRAL.has(w.color) || i.color === w.color)).length;
  return `<div class="stack">${backBtn('oggi')}<div class="top" style="padding-top:0"><div><p class="over">Prima di comprare</p><h1>Wishlist</h1></div><button class="btn pri" data-act="wishForm">${ic('plus')}Aggiungi</button></div>
  ${S.wish.length ? `<div class="card" style="padding:4px 16px">${S.wish.map(w => { const m = match(w), same = S.items.filter(i => i.sub === w.sub && i.color === w.color);
    return `<div class="li"><div class="mini">${shape(w.sub, w.color)}</div><div class="gr"><b>${esc(w.name)}</b><div class="muted sm">${w.price ? eur(w.price) + ' · ' : ''}si abbina con ${m} tuoi capi${same.length ? ` · <b style="color:var(--danger)">hai già ${same.length} simile</b>` : ''}</div>${w.link && /^https:\/\//.test(w.link) ? `<a class="sm" href="${esc(w.link)}" target="_blank" rel="noopener">Apri il negozio</a>` : ''}</div>
    <div class="row" style="flex-wrap:nowrap"><button class="btn ib" data-act="wishBuy" data-id="${w.id}" aria-label="Comprato: sposta nell'armadio">${ic('check')}</button><button class="btn ib" data-act="wishDel" data-id="${w.id}" aria-label="Rimuovi">${ic('x')}</button></div></div>`; }).join('')}</div>` : `<div class="empty"><h3>Nessun desiderio</h3><p>Salva qui quello che ti piace: ti dico con quanti capi si abbina e se hai già qualcosa di simile.</p></div>`}
  <p class="note">Il segno di spunta sposta il capo nell'armadio come nuovo acquisto.</p></div>`;
}

function packList(tr) {
  const n = Math.max(1, Math.round((parse(tr.to) - parse(tr.from)) / 864e5) + 1);
  const ok = i => !(tr.climate === 'caldo' && (WARM[i.sub] || 0) > 0) && !(tr.climate === 'freddo' && (WARM[i.sub] || 0) < 0);
  const by = sl => S.items.filter(i => slot(i.sub) === sl && ok(i)).sort((a, b) => (b.wears || []).length - (a.wears || []).length);
  const take = (sl, k) => by(sl).slice(0, k).map(i => i.id);
  return [...take('top', Math.min(n, 7)), ...take('bottom', Math.min(Math.ceil(n / 2), 4)), ...(tr.climate !== 'caldo' ? take('outer', 1) : []), ...take('shoes', n > 3 ? 2 : 1), ...take('acc', 2)];
}
const ESS = ['Documenti e carte', 'Caricabatterie', 'Spazzolino e dentifricio', 'Medicine', 'Biancheria', 'Pigiama', 'Occhiali o lenti'];
function vValigia() {
  if (UI.trip) { const tr = S.trips.find(x => x.id === UI.trip); if (tr) return vTrip(tr); }
  return `<div class="stack">${backBtn('oggi')}<div class="top" style="padding-top:0"><div><p class="over">Viaggia leggero</p><h1>Valigia</h1></div><button class="btn pri" data-act="tripForm">${ic('plus')}Nuovo viaggio</button></div>
  ${S.trips.length ? S.trips.map(t => { const tot = t.items.length + t.ess.length, done = t.items.filter(i => t.packed[i]).length + t.ess.filter(e => e.done).length;
    return `<button class="card" style="width:100%;text-align:left;cursor:pointer;display:block" data-act="trip" data-id="${t.id}"><div class="row between"><div><h3>${esc(t.dest)}</h3><p class="muted sm">${esc(fmtDay(t.from, {day: 'numeric', month: 'short'}))} – ${esc(fmtDay(t.to, {day: 'numeric', month: 'short'}))} · ${esc(t.climate)}</p></div><span class="num"><b>${done}/${tot}</b></span></div><div class="bar" style="grid-template-columns:1fr;margin-top:10px"><span class="tr"><i style="width:${tot ? done / tot * 100 : 0}%;background:var(--butter)"></i></span></div></button>`; }).join('') : `<div class="empty"><h3>Nessun viaggio</h3><p>Indica meta, date e clima: preparo la lista dei capi dal tuo armadio, senza esagerare.</p></div>`}</div>`;
}
function vTrip(t) {
  const row = (on, label, act, k, extra = '') => `<button class="ck ${on ? 'on' : ''}" data-act="${act}" data-k="${esc(k)}"><span class="bx">${on ? ic('check') : ''}</span>${extra}<span class="tx">${esc(label)}</span></button>`;
  return `<div class="stack"><button class="back" data-act="tripBack">${ic('left')}Viaggi</button><div><p class="over">${esc(fmtDay(t.from, {day: 'numeric', month: 'long'}))} – ${esc(fmtDay(t.to, {day: 'numeric', month: 'long'}))}</p><h1>${esc(t.dest)}</h1>${t.wx ? `<p class="muted sm" style="margin-top:8px">${esc(t.wx)}</p>` : ''}</div>
  <div class="card"><p class="over">Capi (${t.items.length})</p>${t.items.map(id => { const i = itemById(id); return i ? row(t.packed[id], i.name, 'pack', id, `<span class="mini" style="width:36px;height:42px;border-radius:8px;background:var(--paper);display:grid;place-items:center;overflow:hidden">${pic(i)}</span>`) : ''; }).join('')}</div>
  <div class="card"><p class="over">Essenziali</p>${t.ess.map((e, k) => row(e.done, e.t, 'ess', k)).join('')}
  <div class="row" style="margin-top:10px;flex-wrap:nowrap"><input type="text" id="essIn" placeholder="Aggiungi un essenziale"><button class="btn" data-act="essAdd">${ic('plus')}</button></div></div>
  <div class="row"><button class="btn" data-act="tripRegen">${ic('shuffle')}Rigenera lista capi</button><button class="btn danger" data-act="tripDel">${ic('trash')}Elimina viaggio</button></div></div>`;
}

let CONS = {photo: null, blob: null, out: ''};
function vConsulente() {
  return `<div class="stack">${backBtn('oggi')}<div><p class="over">Con l'AI</p><h1>Consulente stile</h1><p class="muted">Carica una tua foto vestito/a: ricevi un parere su forme e colori che ti valorizzano e su quali capi del tuo armadio puntare.</p></div>
  <label class="drop">${CONS.photo ? `<img src="${esc(CONS.photo)}" alt="">` : `${ic('cam')}<b>Scegli una foto</b><span class="muted sm">Figura intera, luce naturale</span>`}<input type="file" accept="image/*" data-file="cons"></label>
  <label class="f"><span>Cosa vuoi sapere? (facoltativo)</span><textarea id="consQ" placeholder="Es. che colori mi stanno meglio per un colloquio?"></textarea></label>
  ${aiOn() ? `<button class="btn ai full" data-act="consGo" ${CONS.data ? '' : 'disabled'}>${ic('spark')}Analizza il mio stile</button>` : `<p class="note">L'AI non è attiva su questo server.</p>`}
  <div id="consOut" class="card aiout" ${CONS.out ? '' : 'hidden'}>${esc(CONS.out)}</div></div>`;
}

let SZ = {g: 'donna', h: 168, w: 60, f: 24.5};
function sizes() {
  const bmi = SZ.w / (SZ.h / 100) ** 2, idx = bmi < 18.5 ? 0 : bmi < 21 ? 1 : bmi < 24 ? 2 : bmi < 27 ? 3 : bmi < 30 ? 4 : 5;
  const L = ['XS', 'S', 'M', 'L', 'XL', 'XXL'][idx], d = SZ.g === 'donna';
  const eu = (d ? [36, 38, 42, 44, 46, 48] : [44, 46, 50, 52, 54, 56])[idx], us = (d ? ['2', '4–6', '8–10', '12', '14', '16'] : ['XS', 'S', 'M', 'L', 'XL', 'XXL'])[idx];
  const se = Math.round(1.5 * (Number(SZ.f) + 1.5) * 2) / 2;
  return {L, eu, us, se, sus: Math.round((se - (d ? 31 : 33)) * 2) / 2};
}
function vTaglie() {
  const s = sizes();
  return `<div class="stack">${backBtn('oggi')}<div><p class="over">Indicativo</p><h1>Calcola la tua taglia</h1></div>
  <div class="chips">${chipsHtml([['donna', 'Taglie donna'], ['uomo', 'Taglie uomo']], SZ.g, 'szG')}</div>
  <div class="two"><label class="f"><span>Altezza (cm)</span><input type="number" inputmode="numeric" data-in="szh" value="${SZ.h}"></label><label class="f"><span>Peso (kg)</span><input type="number" inputmode="numeric" data-in="szw" value="${SZ.w}"></label></div>
  <label class="f"><span>Lunghezza del piede (cm)</span><input type="number" step="0.5" inputmode="decimal" data-in="szf" value="${SZ.f}"></label>
  <div class="kpis" id="szOut">${szOut(s)}</div>
  <p class="note">Una stima basata su altezza e peso: le taglie cambiano molto da marca a marca. Controlla sempre la tabella del negozio.</p></div>`;
}
const szOut = s => `<div class="kpi" style="background:var(--butter);color:#1A1714;border-color:var(--butter)"><span class="over" style="color:inherit">Taglia</span><b>${s.L}</b></div><div class="kpi"><span class="over">EU / IT</span><b>${s.eu}</b></div><div class="kpi"><span class="over">US</span><b>${s.us}</b></div><div class="kpi"><span class="over">Scarpe EU · US</span><b>${s.se} · ${s.sus}</b></div>`;

/* ---------- obiettivi ---------- */
const between = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const inR = (d, a, b) => d >= a && d <= b;
const GT = {
  wear: {t: 'Usa il tuo armadio', d: 'Indossa almeno una volta una buona parte dei tuoi capi.', unit: '%', def: 70, days: 30, max: 100, lab: g => `Indossa il ${g.target}% dei capi in ${g.days} giorni`},
  revive: {t: 'Rimetti in circolo i dimenticati', d: 'Torna a mettere capi fermi da più di 2 mesi.', unit: 'capi', def: 5, days: 30, lab: g => `Indossa ${g.target} capi dimenticati in ${g.days} giorni`},
  nobuy: {t: 'Pausa acquisti', d: 'Nessun capo nuovo: l\'usato è permesso.', unit: 'giorni', def: 30, lab: g => `${g.target} giorni senza comprare capi nuovi`},
  second: {t: 'Solo seconda mano', d: 'Se compri, compri usato.', unit: 'giorni', def: 90, lab: g => `Per ${g.target} giorni compra solo di seconda mano`},
  outfits: {t: 'Nuove combinazioni', d: 'Inventa abbinamenti con quello che hai già.', unit: 'outfit', def: 5, days: 30, lab: g => `Crea ${g.target} outfit nuovi in ${g.days} giorni`},
  plan: {t: 'Settimana pianificata', d: 'Meno decisioni la mattina.', unit: 'outfit', def: 4, max: 7, lab: g => `Pianifica ${g.target} outfit ogni settimana`},
  cpw: {t: 'Costo per utilizzo', d: 'Fai rendere di più quello che hai pagato.', unit: '€', def: 10, lab: g => `Porta il costo medio per utilizzo sotto ${eur(g.target)}`},
  custom: {t: 'Obiettivo libero', d: 'Scrivilo tu e segna i progressi a mano.', unit: 'volte', def: 10, days: 30, lab: g => g.text || 'Obiettivo libero'}
};
/* icone a colori, disegnate per Armadio */
const CK = {c: '#D9643A', s: '#A9B89A', b: '#F2D98B', p: '#EBC4B8', w: '#FFFDFA', l: '#C9B6E4', d: '#7E9CC4'};
const CI = {
  stats: `<rect x="5" y="17" width="5.5" height="10" rx="1.5" fill="${CK.s}"/><rect x="13.25" y="10" width="5.5" height="17" rx="1.5" fill="${CK.b}"/><rect x="21.5" y="5" width="5.5" height="22" rx="1.5" fill="${CK.c}"/><path d="M3 27.5h26"/>`,
  ai: `<path d="M15 3.5l2.6 7.4 7.4 2.6-7.4 2.6L15 23.5l-2.6-7.4-7.4-2.6 7.4-2.6Z" fill="${CK.b}"/><path d="M25 19.5l1.1 2.9 2.9 1.1-2.9 1.1L25 27.5l-1.1-2.9-2.9-1.1 2.9-1.1Z" fill="${CK.c}"/><circle cx="7" cy="25.5" r="2.5" fill="${CK.l}"/>`,
  trip: `<rect x="4" y="10" width="24" height="17" rx="3" fill="${CK.c}"/><path d="M10.5 10.8v15.4M21.5 10.8v15.4" stroke="${CK.b}" stroke-width="2.6"/><rect x="4" y="10" width="24" height="17" rx="3"/><path d="M12 10V7.5A2.5 2.5 0 0 1 14.5 5h3A2.5 2.5 0 0 1 20 7.5V10"/>`,
  heart: `<path d="M16 27S4 20.2 4 11.8a6 6 0 0 1 12-2.4 6 6 0 0 1 12 2.4C28 20.2 16 27 16 27Z" fill="${CK.p}"/><path d="M8.6 12a3.4 3.4 0 0 1 3-3.3" stroke="#fff" stroke-width="2"/>`,
  palette: `<circle cx="12" cy="12.5" r="7" fill="${CK.c}"/><circle cx="20" cy="12.5" r="7" fill="${CK.b}" fill-opacity=".92"/><circle cx="16" cy="19.5" r="7" fill="${CK.s}" fill-opacity=".9"/>`,
  tape: `<rect x="4" y="8" width="17" height="17" rx="8.5" fill="${CK.b}"/><circle cx="12.5" cy="16.5" r="3.2" fill="${CK.w}"/><path d="M19 21h9v4.5H12.5" fill="${CK.c}"/><path d="M22.5 21v2M25.5 21v2"/>`,
  wear: `<path d="M16 9.5V8a2 2 0 1 1 2-2"/><path d="M7 14l9-4.5 9 4.5"/><path d="M8 14.5h16l3 4-4 1.3V27H9v-7.2L5 18.5Z" fill="${CK.s}"/>`,
  revive: `<path d="M24.5 12A9.5 9.5 0 0 0 8.4 10" stroke="${CK.c}" stroke-width="2.8"/><path d="M7.5 20a9.5 9.5 0 0 0 16.1 2" stroke="${CK.s}" stroke-width="2.8"/><path d="M6 5.5v6h6Z" fill="${CK.c}"/><path d="M26 26.5v-6h-6Z" fill="${CK.s}"/>`,
  nobuy: `<path d="M7 11h18l-1.6 16H8.6Z" fill="${CK.p}"/><path d="M12 11V9.5a4 4 0 0 1 8 0V11"/><path d="M5 5l22 22" stroke="${CK.c}" stroke-width="2.8"/>`,
  second: `<path d="M4.5 15.5V6.5a2 2 0 0 1 2-2h9l12.5 12.5-11 11Z" fill="${CK.b}"/><circle cx="10" cy="10" r="2.2" fill="${CK.w}"/><path d="M13.5 20.5l7-7M16.5 23.5l7-7" stroke="${CK.s}" stroke-width="2.2"/>`,
  layers: `<path d="M4 21.5l12-6 12 6-12 6Z" fill="${CK.s}"/><path d="M4 16l12-6 12 6-12 6Z" fill="${CK.b}"/><path d="M4 10.5l12-6 12 6-12 6Z" fill="${CK.c}"/>`,
  plan: `<rect x="5" y="7" width="22" height="20" rx="3" fill="${CK.w}"/><path d="M5 10a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v3H5Z" fill="${CK.c}"/><path d="M11 4.5v5M21 4.5v5"/><path d="M11 20l3 3 6.5-6.5" stroke="${CK.s}" stroke-width="2.6"/>`,
  coin: `<circle cx="16" cy="16" r="11" fill="${CK.b}"/><circle cx="16" cy="16" r="7.8" stroke-opacity=".35"/><path d="M19.5 12.2a4.2 4.2 0 1 0 0 7.6M10.8 14.8h6.4M10.8 17.4h6.4"/>`,
  year: `<path d="M11 19l-3.5 9.5 4.2-1.4 2.6 3.6 2.4-8.4" fill="${CK.c}"/><path d="M21 19l3.5 9.5-4.2-1.4-2.6 3.6-2.4-8.4" fill="${CK.p}"/><circle cx="16" cy="13" r="9" fill="${CK.b}"/><path d="M16 8.3l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z" fill="${CK.c}"/>`,
  flag: `<path d="M8 28V4.5"/><path d="M8 6h15.5l-3.6 5 3.6 5H8Z" fill="${CK.c}"/><circle cx="8" cy="28" r="1.4" fill="#1A1714"/>`
};
const PXP = {"k": "#2B211B", "c": "#E0703F", "C": "#A8442A", "s": "#B5C4A4", "S": "#6E8460", "b": "#F5DC8C", "B": "#D9A73A", "p": "#F2C9BD", "P": "#D98C99", "w": "#FFFDFA", "g": "#D9D2C8", "G": "#A39A8E", "l": "#D3C2EC", "L": "#9B83C4", "d": "#8FB0D6", "D": "#4E6E9A", "h": "#FFFFFF", "o": "#F29A4A"};
const PXI = {
  stats: '................|................|...........kkkk.|...........kcck.|...........kcCk.|......kkkk.kcCk.|......kbbk.kcCk.|......kbBk.kcCk.|.kkkk.kbBk.kcCk.|.kssk.kbBk.kcCk.|.ksSk.kbBk.kcCk.|.ksSk.kbBk.kcCk.|.ksSk.kbBk.kcCk.|kkkkkkkkkkkkkkkk|................|................',
  ai: '................|......k.........|.....kbk........|.....kbk........|....kbbbk.......|.kkkbbhbbkkk....|kbbbbhbbbbbBk...|.kkkbbbbBkkk....|....kbbBk...k...|.....kBk...kck..|.....kBk..kcCck.|......k....kck..|...kk.......k...|..kllk..........|..kLLk..........|...kk...........',
  trip: '................|.....kkkkkk.....|....kk....kk....|....k......k....|.kkkkkkkkkkkkkk.|kcccbccccccbccck|kchcbccccccbccCk|kcccbccccccbccCk|kcccbccccccbccCk|kcccbccccccbccCk|kcccbccccccbccCk|kcccbccccccbccCk|kCCCbCCCCCCbCCCk|.kkkkkkkkkkkkkk.|..kk........kk..|................',
  heart: '................|................|..kkkk....kkkk..|.kpppPk..kppPPk.|kphhppPkkpppPPPk|kphpppppppppPPPk|kpppppppppppPPPk|kppppppppppPPPPk|.kpppppppppPPPk.|..kpppppppPPPk..|...kpppppPPPk...|....kpppPPPk....|.....kppPPk.....|......kPPk......|.......kk.......|................',
  palette: '................|.....kkkkkk.....|...kkwwwwwwkk...|..kwwccwwwwwwk..|.kwwcCcwwbbwwwk.|.kwwwccwwbBbwwk.|kwwwwwwwwwbbwwwk|kwssswwwwwwwwwwk|kwsSsswwwwkkwwwk|kwwsswwwwk..kwwk|.kwwwwwwwk..kwk.|.kwwddwwwwkkwwk.|..kwdDdwwwwwwk..|...kkddwwwwkk...|.....kkkkkk.....|................',
  tape: '................|................|....kkkkkk......|..kkbbbbbbkk....|.kbbbbbbbbbbk...|.kbbbkkkkbbbk...|kbbbkwwwwkbbbk..|kbbbkwkkwkbbbk..|kbbbkwkkwkbbbk..|kbbbkwwwwkbbbk..|.kbbbkkkkbbbBkkk|.kbbbbbbbbBBccck|..kkbbbbbBkcCcCk|....kkkkkk.kkkkk|................|................',
  wear: '................|.......kk.......|......k..k......|.........k......|........k.......|.......k........|....kkkkkkkk....|..kkssskksssskk.|.kssssskksssssk.|kssksssssssskssk|.kkksssssssskkk.|...ksssssssSk...|...ksssssssSk...|...ksssssssSk...|...kSSSSSSSSk...|....kkkkkkkk....',
  revive: '................|.....kkkkkk.....|...kkcccccckk...|..kcckk..kkcck..|.kcck......kkkkk|.kck........kcck|kcck.......kccck|kkkkk.......kkkk|kkkk.......kkkkk|kssk.......kssk.|ksssk......kssk.|kkkkk......kssk.|.kkssk....kkssk.|..ksskkkkkssk...|...kkssssssk....|.....kkkkkk.....',
  nobuy: '................|.kk.............|.kck..kkkk......|..kck.k..k......|...kck...k......|.kkkkckkkkkkk...|.kppppckpppppk..|.kpppppckppppk..|.kppppppckpppk..|.kpppppppckppk..|.kppppppppckpk..|.kpppppppppckk..|.kPPPPPPPPPPck..|..kkkkkkkkkkkck.|.............kk.|................',
  second: '................|..kkkkkkk.......|.kbbbbbbbk......|.kbkkbbbbbk.....|.kbkwkbbbbbk....|.kbbkkbbbbbbk...|.kbbbbbbbbbbbk..|..kbbbbbsbbbbbk.|...kbbbsbbsbbBk.|....kbsbbsbbBk..|.....kbbsbbBk...|......kbbbBk....|.......kbBk.....|........kk......|................|................',
  layers: '................|.......kk.......|.....kkcckk.....|...kkcccccckk...|.kkcccchcccccck.|..kkCcccccccCkk.|.kbkkkCCCCCkkkbk|kbbbbbkkkkkbbbbk|.kkBbbbbbbbbBkk.|.kskkkBBBBBkkksk|kssssskkkkkssssk|.kkSssssssssSkk.|...kkSSsssSSkk..|.....kkSSSkk....|.......kkk......|................',
  plan: '................|...kk.....kk....|..kGGk...kGGk...|.kkkkkkkkkkkkkk.|.kccccccccccccck|.kcCcCcccCcCcCck|.kkkkkkkkkkkkkkk|.kwwwwwwwwwwwwwk|.kwgwgwgwgwwwswk|.kwwwwwwwwwwsswk|.kwgwgwswgwssgwk|.kwwwwwsssswwwwk|.kwgwgwwsswgwgwk|.kwwwwwwwwwwwwwk|.kkkkkkkkkkkkkkk|................',
  coin: '................|.....kkkkkk.....|...kkbbbbbbkk...|..kbbhbbbbbbBk..|.kbhbbBBBBbbbBk.|.kbbbBbbbbBbbBk.|kbbbBbbbbbbbbbBk|kbbBBBBBbbbbbbBk|kbbbBbbbbbbbbbBk|kbbBBBBBbbbbbbBk|kbbbBbbbbbBbbbBk|.kbbbBBBBBbbbBk.|.kBbbbbbbbbbBBk.|..kBBbbbbbbBBk..|...kkBBBBBBkk...|.....kkkkkk.....',
  year: '................|.....kkkkkk.....|....kbbbbbbk....|...kbbbkkbbbk...|..kbbbkcckbbbk..|..kbkkkcckkkbk..|..kbkccchcckbk..|..kbbkcccckbbk..|..kbbkckkckbbk..|...kbkkbbkkbk...|....kbbbbbbk....|....kckkkkpk....|...kcck..kppk...|...kcCk..kpPk...|..kcCk....kpPk..|..kkk......kkk..',
  flag: '................|..kk............|..kGkkkkkkkkk...|..kGkccccccck...|..kGkchccccck...|..kGkccccccck...|..kGkcccccck....|..kGkCcccck.....|..kGkCCcccck....|..kGkCCCcccck...|..kGkkkkkkkkk...|..kGk...........|..kGk...........|..kGk...........|.kkkkk..........|................'
};
const PXC = {};
function pxSvg(n, s) {
  if (!PXC[n]) { const rows = (PXI[n] || '').split('|'); let r = '';
    rows.forEach((row, y) => { let x = 0; while (x < 16) { const ch = row[x]; if (ch === '.' || !ch) { x++; continue; } let e = x; while (e < 16 && row[e] === ch) e++; r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${PXP[ch]}"/>`; x = e; } });
    PXC[n] = r; }
  return `<svg class="cic px" viewBox="0 0 16 16" width="${s}" height="${s}" aria-hidden="true" shape-rendering="crispEdges">${PXC[n]}</svg>`;
}
/* icone "vetro": forma colorata dietro, lastra smerigliata davanti */
const GLC = {o: ['#FFC37A', '#F0643A'], p: ['#FF9CC0', '#E2457E'], v: ['#D2A8FF', '#8B5CF6'], b: ['#9CCBFF', '#4F7DF0'], y: ['#FFE88A', '#F5AE2E'], g: ['#B4EDB9', '#3FB37A'], r: ['#FFB0A0', '#E85A4F']};
const GLI = {
  stats: {g: ['g', 'y', 'o'], back: '<rect x="7" y="18" width="7" height="15" rx="3" fill="{0}"/><rect x="16.5" y="11" width="7" height="22" rx="3" fill="{1}"/><rect x="26" y="5" width="7" height="28" rx="3" fill="{2}"/>', front: '<rect x="4" y="23" width="32" height="12" rx="5"/>'},
  ai: {g: ['y', 'v'], back: '<path d="M17 3l3.6 9.4L30 16l-9.4 3.6L17 29l-3.6-9.4L4 16l9.4-3.6Z" fill="{0}"/><circle cx="29" cy="29" r="7" fill="{1}"/>', front: '<circle cx="27" cy="27" r="8"/>', glyph: '<path d="M27 22.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3Z" fill="#fff"/>'},
  trip: {g: ['o'], back: '<rect x="5" y="9" width="30" height="24" rx="6" fill="{0}"/><path d="M15 9V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2" fill="none" stroke="{0}" stroke-width="2.6"/>', front: '<rect x="5" y="19" width="30" height="16" rx="6"/>', glyph: '<path d="M13 22v10M27 22v10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>'},
  heart: {g: ['p'], back: '<path d="M22 32S8 24 8 14a7 7 0 0 1 14-2.8A7 7 0 0 1 36 14c0 10-14 18-14 18Z" fill="{0}"/>', front: '<path d="M17 36S4 28.5 4 19.5a6.5 6.5 0 0 1 13-2.6 6.5 6.5 0 0 1 13 2.6C30 28.5 17 36 17 36Z"/>'},
  palette: {g: ['p', 'y', 'b'], back: '<circle cx="14" cy="14" r="9" fill="{0}"/><circle cx="26" cy="14" r="9" fill="{1}"/><circle cx="20" cy="25" r="9" fill="{2}"/>', front: '<path d="M20 15c4.5 5.4 8 9.2 8 13.4a8 8 0 0 1-16 0c0-4.2 3.5-8 8-13.4Z"/>', glyph: '<path d="M16.5 28.5a3.6 3.6 0 0 0 2.6 3.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'},
  tape: {g: ['y', 'o'], back: '<circle cx="18" cy="18" r="13" fill="{0}"/><path d="M24 26h12v7H20Z" fill="{1}"/>', front: '<circle cx="18" cy="20" r="10"/>', glyph: '<circle cx="18" cy="20" r="3.4" fill="none" stroke="#fff" stroke-width="2"/>'},
  plan: {g: ['b', 'o'], back: '<rect x="11" y="4" width="25" height="25" rx="6" fill="{0}"/>', front: '<rect x="4" y="10" width="26" height="26" rx="6"/>', glyph: '<path d="M4 16a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v1H4Z" fill="{1}"/><path d="M11 25.5l3.6 3.6L23 21" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'},
  wear: {g: ['g'], back: '<path d="M8 12l7-4h10l7 4 4 7-5 2.5V33H9V21.5L4 19Z" fill="{0}"/>', front: '<path d="M12 18h16l4 5-3.5 1.6V36h-17V24.6L8 23Z"/>', glyph: '<path d="M20 4.5a2 2 0 1 1 2 2c-1 0-2 .7-2 1.7" fill="none" stroke="{0}" stroke-width="1.8" stroke-linecap="round"/>'},
  revive: {g: ['g', 'o'], back: '<path d="M8 20a12 12 0 0 1 21.5-7.4L33 9v11H22l4.4-4.4A8 8 0 0 0 12 20Z" fill="{1}"/><path d="M32 20a12 12 0 0 1-21.5 7.4L7 31V20h11l-4.4 4.4A8 8 0 0 0 28 20Z" fill="{0}"/>', front: '<circle cx="20" cy="20" r="7"/>'},
  nobuy: {g: ['p', 'r'], back: '<path d="M10 13h22l-2 21H12Z" fill="{0}"/><path d="M15 13v-2a6 6 0 0 1 12 0v2" fill="none" stroke="{0}" stroke-width="2.6"/>', front: '<path d="M6 19h20l-1.6 17H7.6Z"/>', glyph: '<path d="M6 6l28 28" stroke="{1}" stroke-width="3.2" stroke-linecap="round"/>'},
  second: {g: ['y', 'g'], back: '<path d="M8 6h13l14 14-12 12L8 18Z" fill="{0}"/>', front: '<path d="M4 13h12l12 12-10 10L4 23Z"/>', glyph: '<circle cx="9" cy="18" r="2" fill="#fff"/><path d="M15 26l5-5" stroke="{1}" stroke-width="2.4" stroke-linecap="round"/>'},
  layers: {g: ['g', 'y', 'o'], back: '<path d="M5 27l15-7 15 7-15 7Z" fill="{0}"/><path d="M5 20l15-7 15 7-15 7Z" fill="{1}"/>', front: '<path d="M5 13l15-7 15 7-15 7Z"/>'},
  coin: {g: ['y'], back: '<circle cx="23" cy="18" r="13" fill="{0}"/>', front: '<circle cx="17" cy="23" r="12"/>', glyph: '<path d="M21 18.6a5 5 0 1 0 0 8.8M12 21.6h7M12 24.6h7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'},
  year: {g: ['y', 'o', 'p'], back: '<path d="M13 22l-4 13 5-2 3 4 3-11" fill="{1}"/><path d="M27 22l4 13-5-2-3 4-3-11" fill="{2}"/><path d="M20 3l4 8 9 1.3-6.5 6.3 1.5 9-8-4.2-8 4.2 1.5-9L7 12.3l9-1.3Z" fill="{0}"/>', front: '<circle cx="20" cy="17" r="8"/>'},
  flag: {g: ['o', 'r'], back: '<path d="M14 5h20l-4.5 7 4.5 7H14Z" fill="{0}"/>', front: '<path d="M8 11h18l-4 6.5 4 6.5H8Z"/>', glyph: '<rect x="6" y="6" width="3" height="30" rx="1.5" fill="{1}"/>'}
};
let GLN = 0;
function glSvg(n, s) {
  const I = GLI[n]; if (!I) return '';
  const u = 'gl' + (++GLN), ids = I.g.map((_, k) => `${u}g${k}`);
  const fill = str => str.replace(/\{(\d)\}/g, (_, k) => `url(#${ids[+k]})`);
  const back = fill(I.back), front = I.front, glyph = fill(I.glyph || '');
  return `<svg class="cic gl" viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>
    ${I.g.map((c, k) => `<linearGradient id="${ids[k]}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GLC[c][0]}"/><stop offset="1" stop-color="${GLC[c][1]}"/></linearGradient>`).join('')}
    <linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".78"/><stop offset="1" stop-color="#fff" stop-opacity=".38"/></linearGradient>
    <filter id="${u}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>
    <filter id="${u}s" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <clipPath id="${u}c">${front}</clipPath></defs>
    <g filter="url(#${u}s)" opacity=".35" transform="translate(0 2.5)">${back}</g>${back}
    <g clip-path="url(#${u}c)"><g filter="url(#${u}b)">${back}</g></g>
    <g fill="url(#${u}w)" stroke="#fff" stroke-opacity=".9" stroke-width=".8">${front}</g>${glyph}</svg>`;
}
const iconStyle = () => (S.profile && S.profile.icons) || 'soft';
const cic = (n, s = 28) => iconStyle() === 'glass' && GLI[n] ? glSvg(n, Math.round(s * 1.15)) : iconStyle() === 'pixel' && PXI[n] ? pxSvg(n, Math.max(16, Math.round(s / 16) * 16)) : `<svg class="cic" viewBox="0 0 32 32" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="#1A1714" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${CI[n] || ''}</svg>`;
const GCI = {wear: 'wear', revive: 'revive', nobuy: 'nobuy', second: 'second', outfits: 'layers', plan: 'plan', cpw: 'coin', custom: 'flag'};
const GI = {wear: ['hanger', 'sage'], revive: ['recycle', 'butter'], nobuy: ['nobag', 'blush'], second: ['tag', 'sage'], outfits: ['layers', 'clay'], plan: ['calcheck', 'butter'], cpw: ['coin', 'sage'], custom: ['flag', 'blush']};
const gIcon = (type, st, small) => { const [i, c] = GI[type] || GI.custom, done = st === 'done' || st === 'week';
  return `<span class="gi ${small ? 's' : ''}" style="background:color-mix(in srgb,var(--${c}) 45%,var(--surface))${st === 'broken' || st === 'expired' ? ';opacity:.55' : ''}">${cic(GCI[type] || 'flag', small ? 22 : 30)}${done ? `<span class="ok">${ic('check')}</span>` : ''}</span>`; };
const lastBefore = (it, d) => (it.wears || []).filter(x => x < d).sort().pop();
function gProg(g) {
  const t = today(), end = g.days ? addDays(g.start, g.days - 1) : null, left = end ? between(t, end) : null;
  let cur = 0, pct = 0, state = 'on', note = '', shown = '';
  const fin = () => { pct = Math.max(0, Math.min(100, pct)); if (pct >= 100 && state === 'on') state = 'done'; else if (end && t > end && state === 'on') state = 'expired'; };
  if (g.type === 'wear') { const n = S.items.length, w = S.items.filter(i => (i.wears || []).some(d => inR(d, g.start, end))).length; cur = n ? Math.round(w / n * 100) : 0; pct = cur / g.target * 100; shown = `${cur}%`; note = `${w} capi su ${n} indossati da quando hai iniziato`; }
  else if (g.type === 'revive') { const cand = S.items.filter(i => (i.created || '').slice(0, 10) < g.start && (() => { const l = lastBefore(i, g.start); return !l || between(l, g.start) > 60; })()); const done = cand.filter(i => (i.wears || []).some(d => inR(d, g.start, end))); cur = done.length; pct = cur / g.target * 100; shown = `${cur}/${g.target}`; note = cand.length ? `${cand.length - cur} dimenticati ancora da rimettere` : 'Nessun capo dimenticato: ottimo'; }
  else if (g.type === 'nobuy' || g.type === 'second') { const br = S.items.filter(i => !i.second && i.bought && i.bought >= g.start && (i.created || '') >= g.createdAt).sort((a, b) => a.bought.localeCompare(b.bought))[0];
    cur = Math.min(g.target, between(g.start, t) + 1); pct = cur / g.target * 100; shown = `${cur}/${g.target} gg`;
    if (br) { state = 'broken'; note = `Interrotto il ${fmtDay(br.bought, {day: 'numeric', month: 'short'})}: ${br.name}`; }
    else { const sh = S.items.filter(i => i.second && i.bought >= g.start && (i.created || '') >= g.createdAt).length; note = g.type === 'second' ? `${sh} acquisti usati finora` : `Mancano ${g.target - cur} giorni`; } }
  else if (g.type === 'outfits') { cur = S.outfits.filter(o => inR((o.created || '').slice(0, 10), g.start, end) && (o.created || '') >= g.createdAt).length; pct = cur / g.target * 100; shown = `${cur}/${g.target}`; }
  else if (g.type === 'plan') { const wk = weekDays(); cur = wk.filter(d => S.plans[d]).length; pct = cur / g.target * 100; shown = `${cur}/${g.target}`; note = 'Questa settimana · si azzera ogni lunedì'; }
  else if (g.type === 'cpw') { const pr = S.items.filter(i => i.price); const avg = pr.length ? pr.reduce((a, i) => a + cpw(i), 0) / pr.length : 0; cur = avg; pct = avg ? (avg <= g.target ? 100 : g.target / avg * 100) : 0; shown = avg ? eur(avg) : '—'; note = avg ? (avg <= g.target ? 'Sotto la soglia' : `Ti mancano ${eur(avg - g.target)} di media`) : 'Aggiungi i prezzi dei capi'; }
  else { cur = g.count || 0; pct = cur / g.target * 100; shown = `${cur}/${g.target}`; }
  fin();
  if (g.type === 'plan' && state === 'done') state = 'week';
  return {cur, pct, state, note, shown, left, end};
}
const activeGoals = () => (S.goals || []).filter(g => !g.archived && ['on', 'week'].includes(gProg(g).state));
const gBar = (pct, st) => `<span class="tr" style="display:block;height:10px;background:var(--sunken);border-radius:999px;overflow:hidden"><i style="display:block;height:100%;width:${pct}%;border-radius:999px;background:${st === 'broken' ? 'var(--blush)' : st === 'done' || st === 'week' ? 'var(--ink)' : 'var(--sage)'}"></i></span>`;
const goalMini = g => { const r = gProg(g); return `<div class="row" style="flex-wrap:nowrap;gap:12px">${gIcon(g.type, r.state, true)}<div class="gap8" style="flex:1"><div class="row between" style="flex-wrap:nowrap"><b class="sm">${esc(GT[g.type].lab(g))}</b><span class="num sm">${esc(r.shown)}</span></div>${gBar(r.pct, r.state)}</div></div>`; };
function vObiettivi() {
  const all = S.goals || [], live = all.filter(g => !g.archived), arch = all.filter(g => g.archived);
  const card = g => { const r = gProg(g), T = GT[g.type];
    const tag = {on: r.left != null ? (r.left === 0 ? 'Ultimo giorno' : `${r.left} giorni rimasti`) : 'In corso', done: 'Raggiunto', week: 'Fatto questa settimana', expired: 'Scaduto', broken: 'Interrotto'}[r.state];
    return `<div class="card gap16"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px">${gIcon(g.type, r.state)}<div style="flex:1"><p class="over">${esc(T.t)} · ${tag}</p><h3 style="margin-top:4px">${esc(T.lab(g))}</h3></div><b class="num" style="flex:none;font-family:var(--serif);font-weight:400;font-size:26px;line-height:1.1">${esc(r.shown)}</b></div>
    ${gBar(r.pct, r.state)}${r.note ? `<p class="muted sm">${esc(r.note)}</p>` : ''}${goalVerifyNote(g, r)}
    <div class="row">${g.type === 'custom' && r.state === 'on' ? `<button class="btn ib" data-act="gDec" data-id="${g.id}" aria-label="Meno uno">${ic('minus')}</button><button class="btn pri" data-act="gInc" data-id="${g.id}">${ic('plus')}Segna un passo</button>` : ''}
    ${['broken', 'expired'].includes(r.state) ? `<button class="btn pri" data-act="gRestart" data-id="${g.id}">Ricomincia da oggi</button>` : ''}
    ${r.state === 'done' || r.state === 'week' ? `<button class="btn pri" data-act="rwCeleb" data-id="${g.id}">${ic('trophy')}Bilancio e condivisione</button>` : ''}
    ${['done', 'broken', 'expired'].includes(r.state) ? `<button class="btn" data-act="gArch" data-id="${g.id}">Archivia</button>` : ''}
    ${g.type === 'revive' && r.state === 'on' ? `<button class="btn" data-act="go" data-to="stats">Vedi i dimenticati</button>` : ''}
    <button class="btn ghost danger" data-act="gDel" data-id="${g.id}">${DELC === g.id ? 'Conferma eliminazione' : 'Elimina'}</button></div></div>`; };
  const sug = ['revive', 'nobuy', 'wear', 'plan'].filter(k => !live.some(g => g.type === k));
  return `<div class="stack"><div class="top"><div><p class="over">Usa di più, compra meno</p><h1>Obiettivi</h1></div><button class="btn pri" data-act="gForm">${ic('plus')}Nuovo</button></div>
  ${starterCard()}
  ${rewardsCard()}
  ${live.length ? live.map(card).join('') : `<div class="empty"><h3>Nessun obiettivo ancora</h3><p>Scegline uno: il progresso si aggiorna da solo quando segni cosa indossi, cosa compri e cosa pianifichi.</p></div>`}
  ${sug.length ? `<div class="gap8"><p class="over">Da provare</p><div class="tools">${sug.map(k => `<button class="tool" style="background:var(--surface);border:1px solid var(--line);color:var(--ink)" data-act="gQuick" data-v="${k}">${gIcon(k, 'on', true)}<div><b>${esc(GT[k].lab({...GT[k], target: GT[k].def, days: GT[k].days}))}</b><br><span>${esc(GT[k].d)}</span></div></button>`).join('')}</div></div>` : ''}
  ${arch.length ? `<div class="gap8"><p class="over">Archivio</p><div class="card" style="padding:4px 16px">${arch.map(g => { const r = gProg(g); return `<div class="li">${gIcon(g.type, g.doneAt ? 'done' : r.state, true)}<span class="gr"><b class="sm">${esc(GT[g.type].lab(g))}</b><div class="muted xs">${r.state === 'done' || g.doneAt ? 'Raggiunto' : r.state === 'broken' ? 'Interrotto' : 'Non completato'} · iniziato il ${esc(fmtDay(g.start, {day: 'numeric', month: 'short'}))}</div></span><button class="btn ib" data-act="gDel" data-id="${g.id}" aria-label="Elimina">${ic(DELC === g.id ? 'check' : 'x')}</button></div>`; }).join('')}</div></div>` : ''}</div>`;
}
let GF = null;
function shGoal(type) {
  GF = {type: type || 'revive', target: '', days: '', text: ''};
  openSheet(() => { const T = GT[GF.type];
    return `${shTop('Nuovo obiettivo')}<div class="gap16"><div class="gap8">${Object.entries(GT).map(([k, v]) => `<button class="ck ${GF.type === k ? 'on' : ''}" data-act="gType" data-v="${k}"><span class="bx">${GF.type === k ? ic('check') : ''}</span>${gIcon(k, 'on', true)}<span><b>${esc(v.t)}</b><br><span class="muted sm">${esc(v.d)}</span></span></button>`).join('')}</div>
    ${GF.type === 'custom' ? `<label class="f"><span>Il tuo obiettivo</span><input type="text" data-g="text" value="${esc(GF.text)}" placeholder="Es. Riparare 3 capi invece di ricomprarli"></label>` : ''}
    <div class="two"><label class="f"><span>Traguardo (${esc(T.unit)})</span><input type="number" inputmode="decimal" data-g="target" value="${esc(GF.target || T.def)}"></label>
    ${T.days ? `<label class="f"><span>Durata (giorni)</span><input type="number" inputmode="numeric" data-g="days" value="${esc(GF.days || T.days)}"></label>` : '<span></span>'}</div>
    <button class="btn pri full" data-act="gSave">Inizia da oggi</button></div>`; });
}
async function addGoal(type, target, days, text) {
  const T = GT[type]; let tg = Number(target) || T.def; if (T.max) tg = Math.min(tg, T.max); tg = Math.max(type === 'cpw' ? .5 : 1, tg);
  const g = {id: uid(), type, target: type === 'cpw' ? tg : Math.round(tg), days: T.days ? Math.max(1, Math.round(Number(days) || T.days)) : (type === 'nobuy' || type === 'second' ? Math.round(tg) : null), text: String(text || '').trim().slice(0, 80), start: today(), createdAt: new Date().toISOString(), count: 0};
  if (!g.days) delete g.days;
  await saveRec('goals', g); return g;
}
/* ---------- ricompense: medaglie, livelli, serie, bilancio e card da condividere ---------- */
const MEDALS = {
  wear: ['Armadio vivo', 'Indossa una buona parte dei tuoi capi'], revive: ['Riscoperta', 'Rimetti in circolo i capi dimenticati'],
  nobuy: ['Mano ferma', 'Completa una pausa acquisti'], second: ['Seconda vita', 'Compra solo di seconda mano per un periodo'],
  outfits: ['Mix & match', 'Crea nuovi outfit con quello che hai'], plan: ['Regia', 'Pianifica la settimana'],
  cpw: ['Buon investimento', 'Abbassa il costo per utilizzo'], custom: ['Parola data', 'Completa un obiettivo tuo']
};
const TIERS = [[1, 'Bronzo', '#C98B5A'], [3, 'Argento', '#AEB4BB'], [5, 'Oro', '#E2B649']];
const LEVELS = [[0, 'Curiosità'], [150, 'Scoperta'], [400, 'Passione'], [800, 'Stile'], [1500, 'Musa']];
const wonCount = type => (S.goals || []).reduce((n, g) => n + (g.type !== type ? 0 : RS ? (type === 'plan' ? RS.weeks[g.id] || 0 : RS.goals[g.id] && RS.goals[g.id].ok ? 1 : 0) : type === 'plan' ? (g.weeks || []).length : g.doneAt ? 1 : 0), 0);
const tierOf = n => { let t = null; for (const x of TIERS) if (n >= x[0]) t = x; return t; };
const nextTier = n => TIERS.find(x => n < x[0]);
function wornDays() { const D = new Set(); for (const i of S.items) for (const d of i.wears || []) D.add(d); for (const [d, p] of Object.entries(S.plans || {})) if (p && p.worn) D.add(d); return D; }
const monday = d => { const x = parse(d), k = (x.getDay() + 6) % 7; return addDays(d, -k); };
function streakInfo() {
  const D = wornDays(); if (!D.size) return {cur: 0, best: 0, today: false};
  const run = (from, back) => { let d = from, n = 0; const grace = new Set();
    for (let k = 0; k < 4000; k++) { if (D.has(d)) n++; else { const w = monday(d); if (n === 0 || grace.has(w)) break; grace.add(w); } d = addDays(d, back ? -1 : 1); if (!back && d > today()) break; }
    return n; };
  const t = today(), cur = run(D.has(t) ? t : addDays(t, -1), true);
  const days = [...D].sort(); let best = 0;
  for (let i = 0; i < days.length; i++) if (i === 0 || between(days[i - 1], days[i]) > 1) best = Math.max(best, run(days[i], false));
  return {cur, best: Math.max(best, cur), today: D.has(t)};
}
/* punti e obiettivi confermati dal server (vedi server/rewards.ts) */
let RS = null, RS_T = null;
async function rewardsSync() { try { const r = await api('GET', '/api/rewards/status'); const ch = JSON.stringify(r) !== JSON.stringify(RS); RS = r; return ch; } catch { return false; } }
const rewardsLater = () => { clearTimeout(RS_T); RS_T = setTimeout(async () => { if (await rewardsSync()) render(); }, 1200); };
const goalVerifyNote = (g, r) => { if (!RS || !['done', 'week'].includes(r.state)) return ''; const v = RS.goals[g.id]; if (!v || v.ok) return '';
  return `<p class="note sm" style="margin:0">${v.why === 'limite' ? `Obiettivo raggiunto! Hai già ${RS.limits.goalsPer30d} obiettivi premiati negli ultimi 30 giorni: questo non dà punti.` : v.why === 'presto' ? 'Punti in arrivo: il server conferma l’obiettivo quando è passato il tempo minimo (24 ore dall’inizio, o la durata della pausa).' : 'In verifica: alcuni dati non sono stati confermati, ad esempio capi segnati come indossati più di 2 giorni dopo.'}</p>`; };
function points() {
  if (RS) return RS.points;
  let p = 0; for (const g of S.goals || []) { if (g.type === 'plan') p += (g.weeks || []).length * 30; else if (g.doneAt) p += g.type === 'custom' ? 60 : 100; }
  return p + wornDays().size * 2 + starterPts();
}
function levelInfo() { const p = points(); let i = 0; LEVELS.forEach((l, k) => { if (p >= l[0]) i = k; });
  const nx = LEVELS[i + 1]; return {p, n: i + 1, name: LEVELS[i][1], next: nx ? nx[0] : null, nextName: nx ? nx[1] : '', pct: nx ? (p - LEVELS[i][0]) / (nx[0] - LEVELS[i][0]) * 100 : 100}; }
function goalImpact(g) {
  const r = gProg(g), L = [], end = g.doneAt || today();
  if (g.type === 'revive') { const n = S.items.filter(i => (i.wears || []).some(d => inR(d, g.start, end)) && (() => { const l = lastBefore(i, g.start); return !l || between(l, g.start) > 60; })()).length; L.push(`Hai riportato in vita ${n} ${n === 1 ? 'capo dimenticato' : 'capi dimenticati'}`); }
  if (g.type === 'wear') L.push(`Hai indossato il ${Math.round(r.cur)}% del tuo armadio in ${g.days} giorni`);
  if (g.type === 'nobuy' || g.type === 'second') {
    const from = addDays(g.start, -180), spent = S.items.filter(i => !i.second && i.price && i.bought && i.bought >= from && i.bought < g.start).reduce((s, i) => s + Number(i.price), 0);
    L.push(`${g.target} giorni senza capi nuovi`);
    if (spent > 0) L.push(`Circa ${eur(spent / 180 * g.target)} di acquisti evitati, stimati sulle tue spese dei 6 mesi prima`);
    if (g.type === 'second') { const sh = S.items.filter(i => i.second && i.bought >= g.start && i.bought <= end); if (sh.length) L.push(`${sh.length} ${sh.length === 1 ? 'acquisto usato' : 'acquisti usati'}: una seconda vita per ogni capo`); }
  }
  if (g.type === 'outfits') L.push(`${Math.round(r.cur)} outfit nuovi creati con quello che avevi già`);
  if (g.type === 'plan') L.push(`${(g.weeks || []).length} ${(g.weeks || []).length === 1 ? 'settimana pianificata' : 'settimane pianificate'}: meno decisioni la mattina`);
  if (g.type === 'cpw') { L.push(`Costo medio per utilizzo sceso a ${r.shown}`); const best = S.items.filter(i => i.price && cpw(i) != null).sort((a, b) => cpw(a) - cpw(b))[0]; if (best) L.push(`Il capo che rende di più: ${best.name}, ${eur(cpw(best))} a utilizzo`); }
  if (g.type === 'custom') L.push(`${g.count || g.target} passi segnati: obiettivo mantenuto`);
  return L;
}
const medalSvg = (type, tier, size = 56) => { const c = tier ? tier[2] : 'var(--line)';
  return `<span class="medal ${tier ? '' : 'off'}" style="width:${size}px;height:${size}px;--mc:${c}">${cic(GCI[type] || 'flag', Math.round(size * .5))}${tier ? `<em style="background:${tier[2]}">${tier[1][0]}</em>` : ''}</span>`; };
const LVCOL = [['#9CCBFF', '#4F7DF0'], ['#B4EDB9', '#3FB37A'], ['#FFC37A', '#F0643A'], ['#FF9CC0', '#E2457E'], ['#D2A8FF', '#8B5CF6'], ['#FFE88A', '#E0A22A']];
const LVICO = ['search', 'spark', 'heartf', 'star', 'ring', 'trophy'];
const lvGrad = n => { const c = LVCOL[Math.max(0, Math.min(5, n - 1))]; return `linear-gradient(135deg,${c[0]},${c[1]})`; };
function rewardsCard() {
  const lv = levelInfo(), st = streakInfo(), D = wornDays(), t = today();
  const week = [...Array(7)].map((_, k) => addDays(t, k - 6));
  const nextC = LVCOL[Math.min(5, lv.n)], curC = LVCOL[lv.n - 1];
  return `<div class="card gap16 rwd">
    <div class="lvhead" style="--g1:${curC[0]};--g2:${curC[1]}">
      <span class="lvbadge" style="background:${lvGrad(lv.n)}">${ic(LVICO[lv.n - 1])}<b>${lv.n}</b></span>
      <div class="gr"><p class="over">Il tuo livello</p><h3>${esc(lv.name)}</h3><p class="xs" style="margin:2px 0 0"><b>${lv.p}</b> punti</p></div>
      <button class="btn ib" data-act="rwShareLevel" aria-label="Condividi il livello">${ic('share')}</button></div>
    <div class="gap8"><div class="lvbar"><i style="width:${lv.pct}%;background:linear-gradient(90deg,${curC[1]},${nextC[1]})"></i></div>
      <p class="muted xs" style="margin:0">${lv.next ? `Ancora <b style="color:var(--ink)">${lv.next - lv.p} punti</b> per ${esc(lv.nextName)}` : 'Hai raggiunto il livello massimo'}</p></div>
    <div class="lvpath">${LEVELS.map((l, k) => { const n = k + 1, st2 = n < lv.n ? 'done' : n === lv.n ? 'cur' : ''; return `<div class="lvn ${st2}"><span style="${n <= lv.n ? `background:${lvGrad(n)}` : ''}">${n <= lv.n ? ic(LVICO[k]) : `<small>${n}</small>`}</span><em>${esc(l[1])}</em></div>`; }).join('')}</div>
    <div class="streak2"><span class="flm ${st.cur ? 'on' : ''}">${ic('flame')}</span><div class="gr"><b>${st.cur} ${st.cur === 1 ? 'giorno' : 'giorni'} di fila</b><span class="muted xs" style="display:block">${st.today ? 'Oggi è segnato.' : st.cur ? 'Segna cosa indossi oggi per continuare.' : 'Segna cosa indossi per iniziare una serie.'} Record: ${st.best}</span>
      <div class="wk">${week.map(d => `<span class="${D.has(d) ? 'on' : ''} ${d === t ? 'td' : ''}"><i>${D.has(d) ? ic('check') : ''}</i><small>${parse(d).toLocaleDateString('it-IT', {weekday: 'narrow'})}</small></span>`).join('')}</div></div></div>
    <div class="gap8"><div class="row between"><p class="over">Medaglie</p><span class="muted xs">${Object.keys(MEDALS).filter(k => wonCount(k)).length} di ${Object.keys(MEDALS).length}</span></div><div class="medals">${Object.keys(MEDALS).map(k => { const n = wonCount(k), tr = tierOf(n); return `<button class="mdl" data-act="rwMedal" data-v="${k}">${medalSvg(k, tr, 52)}<span>${esc(MEDALS[k][0])}</span></button>`; }).join('')}</div></div>
    ${lvRewardsHtml()}
    <div class="gap8"><p class="over">Come guadagni punti</p><div class="ptchips">
      <span style="--c:#3FB37A">${ic('check')}<b>+10</b> primo passo</span><span style="--c:#E0A22A">${ic('trophy')}<b>+100</b> obiettivo</span>
      <span style="--c:#4F7DF0">${ic('calcheck')}<b>+30</b> settimana pianificata</span><span style="--c:#F0643A">${ic('hanger')}<b>+2</b> al giorno, se segni cosa indossi</span></div></div></div>`;
}
function shMedal(type) { openSheet(() => { const n = wonCount(type), t = tierOf(n), nx = nextTier(n), [name, how] = MEDALS[type];
  return `${shTop(esc(name), t ? 'Medaglia · ' + t[1] : 'Medaglia da conquistare')}<div class="gap16" style="text-align:center"><div style="display:grid;place-items:center">${medalSvg(type, t, 120)}</div>
  <p class="muted" style="margin:0">${esc(how)}. ${type === 'plan' ? `Settimane completate: ${n}` : `Obiettivi raggiunti: ${n}`}.</p>
  <div class="tiers">${TIERS.map(x => `<span class="${n >= x[0] ? 'on' : ''}" style="--mc:${x[2]}"><i></i>${x[1]} · ${x[0]}</span>`).join('')}</div>
  ${nx ? `<p class="sm" style="margin:0">Ancora ${nx[0] - n} per il ${nx[1].toLowerCase()}.</p>` : `<p class="sm" style="margin:0">Hai la medaglia d’oro. ${G('Bravissima', 'Bravissimo', 'Ottimo lavoro')}!</p>`}
  ${t ? `<button class="btn pri full" data-act="rwShareMedal" data-v="${type}">${ic('share')}Condividi nelle storie</button>` : `<button class="btn pri full" data-act="gQuick" data-v="${type}">Inizia un obiettivo</button>`}</div>`; }); }
function shCelebrate(id) { const g = (S.goals || []).find(x => x.id === id); if (!g) return; const n = wonCount(g.type), t = tierOf(n), lv = levelInfo(), gain = g.type === 'plan' ? 30 : g.type === 'custom' ? 60 : 100;
  openSheet(() => `${shTop('Obiettivo raggiunto!', esc(GT[g.type].t))}<div class="gap16 celeb"><div class="confetti" aria-hidden="true">${[...Array(18)].map((_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * .12}s;--c:var(--${['clay', 'sage', 'butter', 'blush'][k % 4]})"></i>`).join('')}</div>
  <div style="display:grid;place-items:center">${medalSvg(g.type, t || TIERS[0], 110)}</div>
  <h3 style="text-align:center;margin:0">${esc(GT[g.type].lab(g))}</h3>
  <p style="text-align:center;margin:0" class="sm"><b>+${gain} punti</b> · ${t ? `medaglia ${esc(MEDALS[g.type][0])} (${t[1].toLowerCase()})` : esc(MEDALS[g.type][0])} · livello ${lv.n}, ${esc(lv.name)}</p>
  <div class="card gap8"><p class="over">Il tuo bilancio</p><ul class="tips" style="margin:0">${goalImpact(g).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <button class="btn pri full" data-act="rwShareGoal" data-id="${g.id}">${ic('share')}Condividi nelle storie</button><button class="btn full" data-act="close">Continua</button></div>`); }

/* card 1080x1920 per le storie */
async function storyCard(o) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'), T = CARDST[o.st] || CARDST.classico;
  try { await document.fonts.ready; } catch {}
  const serif = '"Instrument Serif", Georgia, serif', sans = 'Manrope, "Helvetica Neue", Arial, sans-serif';
  const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, T.bg[0]); g.addColorStop(.55, T.bg[1]); g.addColorStop(1, T.bg[2]); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = T.blob; x.beginPath(); x.arc(900, 260, 260, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(140, 1650, 220, 0, Math.PI * 2); x.fill();
  x.fillStyle = T.ink; x.textAlign = 'center';
  x.font = `600 40px ${sans}`; x.fillText((o.over || '').toUpperCase(), 540, 420);
  /* medaglia */
  const cx = 540, cy = 760, R = 210; x.fillStyle = o.color || '#E2B649'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, R - 26, 0, Math.PI * 2); x.stroke();
  if (o.icon && P[o.icon]) { x.save(); x.translate(cx - 120, cy - 120); x.scale(10, 10); x.strokeStyle = '#1A1714'; x.lineWidth = 1.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(P[o.icon])); x.restore(); }
  else if (o.big) { x.fillStyle = '#1A1714'; x.font = `400 220px ${serif}`; x.fillText(o.big, cx, cy + 78); }
  const wrap = (t, y, size, font, max = 900, lh = 1.15) => { x.font = `${font} ${size}px ${font.includes('400') ? serif : sans}`; const w = String(t).split(' '); let line = '', lines = [];
    for (const v of w) { const tt = line ? line + ' ' + v : v; if (x.measureText(tt).width > max && line) { lines.push(line); line = v; } else line = tt; } if (line) lines.push(line);
    lines.forEach((l, k) => x.fillText(l, 540, y + k * size * lh)); return y + lines.length * size * lh; };
  x.fillStyle = T.ink; let y = wrap(o.title, 1150, 96, '400');
  x.fillStyle = T.sub; y = wrap(o.sub || '', y + 30, 44, '500', 860, 1.35);
  (o.lines || []).slice(0, 2).forEach(l => { y = wrap('· ' + l, y + 24, 38, '500', 860, 1.35); });
  x.fillStyle = T.ink; x.font = `400 76px ${serif}`; x.fillText('Armadio', 540, 1790); x.font = `600 30px ${sans}`; x.fillStyle = T.sub; x.fillText('usa di più, compra meno', 540, 1840);
  return c.toDataURL('image/png');
}
let SHARE = null;
async function shareStory(o, fname) {
  toast('Preparo l’immagine…');
  const url = await storyCard({...o, st: cardSt()}); SHARE = {url, fname, o};
  openSheet(() => `${shTop('Condividi', 'Formato storia 9:16')}<div class="gap16"><img class="story" src="${SHARE.url}" alt="Anteprima della card da condividere">
  ${hasLv(2) ? `<div class="chips">${Object.entries(CARDST).map(([k, v]) => `<button class="chip ${cardSt() === k ? 'on' : ''}" data-act="cardSt" data-v="${k}">${v.l}</button>`).join('')}</div>` : `<p class="muted xs" style="margin:0">${ic('lock')} Altri stili grafici si sbloccano al livello 2.</p>`}
  <div class="row" style="gap:8px">${navigator.share ? `<button class="btn pri" data-act="rwNativeShare">${ic('share')}Condividi</button>` : ''}<a class="btn ${navigator.share ? '' : 'pri'}" href="${SHARE.url}" download="${esc(fname)}">${ic('down')}Scarica</a></div>
  <p class="muted xs" style="margin:0">Dal telefono puoi anche tenere premuto sull’immagine per salvarla. Poi aggiungila alla tua storia.</p></div>`);
}
async function checkGoals() {
  for (const g of S.goals || []) {
    if (g.archived) continue;
    const st = gProg(g).state;
    if (g.type === 'plan' && st === 'week') { const w = monday(today()); g.weeks = g.weeks || []; if (!g.weeks.includes(w)) { g.weeks.push(w); await saveRec('goals', g); if (!SHEET) shCelebrate(g.id); else toast('Settimana pianificata: +30 punti'); } continue; }
    if (g.doneAt) continue;
    if (st === 'done') { g.doneAt = today(); await saveRec('goals', g); if (!SHEET) shCelebrate(g.id); else toast('Obiettivo raggiunto: ' + GT[g.type].t); }
  }
}

/* ---------- per te: consigli personalizzati ---------- */
const STYLE_PICKS = {
  Minimal: [['Camicia bianca ampia', 'camicie', 'bianco'], ['Pantaloni dritti in lana', 'pantaloni', 'grigio'], ['Maglione girocollo', 'maglioni', 'beige'], ['Sneakers in pelle', 'sneakers', 'bianco'], ['Borsa a secchiello', 'borse', 'nero'], ['Cappotto lungo', 'giacche', 'cammello']],
  Classico: [['Blazer sfoderato', 'giacche', 'blu navy'], ['Camicia oxford', 'camicie', 'azzurro'], ['Mocassini in pelle', 'eleganti', 'marrone'], ['Trench', 'giacche', 'beige'], ['Pantaloni chino', 'pantaloni', 'beige'], ['Orologio con cinturino in pelle', 'orologi', 'marrone']],
  Casual: [['Felpa girocollo', 'maglioni', 'grigio'], ['Jeans a gamba dritta', 'jeans', 'denim'], ['T-shirt a righe', 'tshirt', 'blu navy'], ['Sneakers basse', 'sneakers', 'bianco'], ['Giacca in jeans', 'giacche', 'denim'], ['Borsa in tela', 'borse', 'beige']],
  Streetwear: [['Felpa con cappuccio oversize', 'maglioni', 'nero'], ['Pantaloni cargo', 'pantaloni', 'verde oliva'], ['Sneakers chunky', 'sneakers', 'bianco'], ['Cappellino', 'cappelli', 'nero'], ['Bomber', 'giacche', 'verde oliva'], ['T-shirt oversize', 'tshirt', 'grigio']],
  Romantico: [['Abito midi a fiori', 'abiti', 'rosa'], ['Cardigan corto', 'maglioni', 'beige'], ['Gonna plissé', 'gonne', 'rosa'], ['Ballerine', 'eleganti', 'bordeaux'], ['Orecchini di perle', 'gioielli', 'bianco'], ['Camicetta con fiocco', 'camicie', 'bianco']],
  Sportivo: [['Felpa tecnica', 'maglioni', 'grigio'], ['Pantaloni da tuta', 'pantaloni', 'nero'], ['Sneakers da corsa', 'sneakers', 'azzurro'], ['Giacca a vento', 'giacche', 'arancio'], ['Zaino', 'borse', 'nero'], ['T-shirt tecnica', 'tshirt', 'bianco']],
  Boho: [['Abito lungo', 'abiti', 'arancio'], ['Gilet in suede', 'giacche', 'cammello'], ['Sandali in cuoio', 'sandali', 'marrone'], ['Gonna lunga', 'gonne', 'verde oliva'], ['Cappello a tesa larga', 'cappelli', 'beige'], ['Collana lunga', 'gioielli', 'giallo']],
  Business: [['Blazer doppiopetto', 'giacche', 'grigio'], ['Camicia in seta', 'camicie', 'bianco'], ['Pantaloni sartoriali', 'pantaloni', 'blu navy'], ['Décolleté', 'eleganti', 'nero'], ['Borsa strutturata', 'borse', 'cammello'], ['Maglione in cashmere', 'maglioni', 'grigio']]
};
const GAP_PICKS = {top: ['T-shirt in cotone pesante', 'tshirt', 'bianco'], bottom: ['Jeans dritti', 'jeans', 'denim'], outer: ['Giacca leggera', 'giacche', 'beige'], shoes: ['Sneakers bianche', 'sneakers', 'bianco'], acc: ['Borsa a tracolla', 'borse', 'nero']};
const SLOTL = {top: 'parti sopra', bottom: 'pantaloni o gonne', outer: 'capispalla', shoes: 'scarpe', acc: 'accessori'};
const ACCENTS = [['Maglione colorato', 'maglioni', 'verde'], ['Camicia a righe', 'camicie', 'azzurro'], ['Sciarpa', 'sciarpe', 'bordeaux'], ['Cardigan', 'maglioni', 'giallo']];
const pairsOf = r => S.items.filter(i => slot(i.sub) !== slot(r.sub) && (NEUTRAL.has(i.color) || NEUTRAL.has(r.color) || i.color === r.color)).sort((a, b) => (b.wears || []).length - (a.wears || []).length);
const recId = r => (r.name + '|' + r.sub + '|' + r.color).toLowerCase();
const owned = r => S.items.some(i => i.sub === r.sub && i.color === r.color);
const wished = r => S.wish.some(w => w.name.toLowerCase() === r.name.toLowerCase() && w.sub === r.sub);
const hidden = () => (S.profile && S.profile.hiddenRecs) || [];
function ruleRecs() {
  const ar0 = armoOn(), ok = r => !owned(r) && !hidden().includes(recId(r)) && !(ar0 && nearFace(r) && ar0.bad.includes(r.color));
  const mk = (a, why) => ({name: a[0], sub: a[1], color: a[2], why});
  const st = stats(), gaps = [];
  ['top', 'bottom', 'shoes', 'outer', 'acc'].forEach(k => { if ((st.cats[k] || 0) < 2) gaps.push(mk(GAP_PICKS[k], (st.cats[k] ? 'Hai solo un capo tra ' : 'Non hai ancora ') + SLOTL[k])); });
  if (!Object.keys(st.colors).some(c => !NEUTRAL.has(c))) ACCENTS.slice(0, 2).forEach(a => gaps.push(mk(a, 'Un tocco di colore tra i tuoi neutri')));
  const styles = (S.profile.styles || []).filter(x => STYLE_PICKS[x]); if (!styles.length) styles.push('Minimal', 'Casual');
  const sty = []; styles.forEach(x => STYLE_PICKS[x].forEach(a => sty.push(mk(a, 'Stile ' + x.toLowerCase()))));
  const favs = S.items.slice().sort((a, b) => (b.wears || []).length - (a.wears || []).length).slice(0, 3);
  const pool = [...sty, ...ACCENTS.map(a => mk(a, ''))];
  const fav = []; favs.forEach(f => { const c = pool.filter(r => slot(r.sub) !== slot(f.sub) && slot(r.sub) !== 'acc' && (NEUTRAL.has(r.color) || NEUTRAL.has(f.color)) && ok(r) && !fav.some(x => recId(x) === recId(r)))[0]; if (c) fav.push({...c, why: 'Con il preferito: ' + f.name}); });
  const uniq = a => a.filter((r, i) => ok(r) && a.findIndex(x => recId(x) === recId(r)) === i);
  const AN = {maglioni: 'Maglione', camicie: 'Camicia', tshirt: 'T-shirt', body: 'Top', sciarpe: 'Sciarpa', giacche: 'Giacca'};
  const arm = ar0 ? ar0.top.flatMap((c, j) => [['maglioni', 'camicie', 'body', 'sciarpe', 'tshirt', 'giacche'][j % 6]].map(sub => ({name: `${AN[sub]} ${c}`, sub, color: c, why: 'Nei tuoi colori · ' + ar0.l}))) : [];
  return [...(arm.length ? [{title: 'Nei colori della tua armocromia', items: uniq(arm).slice(0, 8)}] : []), {title: 'Scelti per il tuo stile', items: uniq(sty).sort((a, b) => pairsOf(b).length - pairsOf(a).length).filter(r => !fav.some(x => recId(x) === recId(r))).slice(0, 8)},
    {title: 'Completano il tuo armadio', items: uniq(gaps).slice(0, 6)}, {title: 'Valorizzano i tuoi preferiti', items: uniq(fav)}].filter(x => x.items.length);
}
const feed = () => { const seen = new Set(); return (S.recs && S.recs.sections ? S.recs.sections : ruleRecs()).map(x => ({...x, items: x.items.filter(r => { const k = recId(r); if (hidden().includes(k) || seen.has(k)) return false; seen.add(k); return true; })})).filter(x => x.items.length); };
let RB = false;
async function aiRecs() {
  if (!aiOn()) return toast('L\'AI non è attiva su questo server');
  RB = true; render();
  try { S.recs = await api('POST', '/api/ai/recs', {}); } catch (e) { aiErr(e); }
  RB = false; render();
}
const RX = {};
const SHOPC = {};
let SHOPF = 'tutti', SHOPL = 4;
const httpsUrl = u => typeof u === 'string' && /^https:\/\//.test(u) ? u : '';
/* Foto dal CDN di Shopify, caricate al momento e solo accanto al loro prodotto (regole Shopify Catalog). */
const cdnImg = (u, w) => { const h = httpsUrl(u); if (!h) return ''; try { const x = new URL(h); x.searchParams.set('width', String(w)); return x.toString(); } catch { return ''; } };
const prodPic = (x, r) => x.img ? `<img src="${esc(cdnImg(x.img, 160))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : shape(r.sub, r.color);
async function shopSearch(r, cond) {
  const key = recId(r) + '|' + cond + '|' + SHOPL; if (SHOPC[key] && Date.now() - SHOPC[key].at < 10 * 60e3) return SHOPC[key].list;
  const c = cond === 'tutti' ? 'any' : cond;
  const res = await api('GET', `/api/shop/search?q=${encodeURIComponent(r.name + ' ' + r.color)}&cond=${c}&limit=${SHOPL}`);
  const list = (res.products || []).map(p => ({title: String(p.title || '').slice(0, 120), seller: String(p.seller || '').slice(0, 60), price: Number(p.price), cur: String(p.currency || 'EUR'),
    list: p.listPrice ? Number(p.listPrice) : null, url: httpsUrl(p.url), img: httpsUrl(p.image), rating: p.rating, count: p.ratingCount || 0, used: !!p.used, freeShip: !!p.freeShipping}))
    .filter(x => x.title && x.url && isFinite(x.price));
  SHOPC[key] = {at: Date.now(), list}; return list;
}
const shopList = (r) => (SHOPC[recId(r) + '|' + SHOPF + '|' + SHOPL] || {}).list || [];
const money = (n, c) => { try { return n.toLocaleString('it-IT', {style: 'currency', currency: c}); } catch { return n.toFixed(2) + ' ' + c; } };
function syncQueue() {}
const prodRows = (r, k, list) => list.map((x, i) => `<div class="pr"><span class="mini">${prodPic(x, r)}</span><div style="flex:1"><div class="t">${esc(x.title)}</div><div class="muted xs">${esc(x.seller)}${x.rating ? ` · ★ ${esc(Number(x.rating).toFixed(1))} (${esc(x.count)})` : ''}${x.used ? ' · usato' : ''}${x.freeShip ? ' · spedizione gratis' : ''}</div>
      <div style="margin-top:4px"><span class="pz">${esc(money(x.price, x.cur))}</span>${x.list && x.list > x.price ? `<s>${esc(money(x.list, x.cur))}</s><span class="off">-${Math.round((1 - x.price / x.list) * 100)}%</span>` : ''}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px"><a class="btn" style="min-height:38px;padding:0 14px" href="${esc(x.url)}" target="_blank" rel="noopener">Vedi</a><button class="btn ib" style="min-height:38px;height:38px;width:44px" data-act="shopWish" data-k="${esc(k)}" data-i="${i}" aria-label="Salva in wishlist">${ic('heart')}</button></div></div>`).join('');
async function loadShop(k) {
  const r = RX[k], box = $('#shopBox'); if (!r || !box) return;
  const cond = SHOPF;
  box.innerHTML = `<span class="aiwork" style="color:var(--muted)"><i class="spin"></i>Cerco nei negozi…</span>`;
  try {
    const list = await shopSearch(r, cond); if (SHOPF !== cond || !$('#shopBox')) return;
    $('#shopBox').innerHTML = list.length ? prodRows(r, k, list) : `<p class="muted sm">Nessun prodotto trovato${cond === 'secondhand' ? ' di seconda mano' : ''}. Prova con i link qui sotto.</p>`;
    if (list.length && SHOPL < 8) $('#shopBox').insertAdjacentHTML('beforeend', `<div style="padding:10px 0"><button class="btn" data-act="shopMore" data-k="${esc(k)}">Mostra altri</button></div>`);
  } catch (e) {
    const b = $('#shopBox'); if (!b) return;
    if (e.status === 503) { CONFIG.shop = false; b.closest('.shopSec')?.remove(); return; }
    b.innerHTML = `<div style="padding:10px 0"><p class="sm" style="margin:0 0 10px">${esc(e.message || 'Il catalogo dei negozi non risponde.')}</p><button class="btn" data-act="shopRetry" data-k="${esc(k)}">${ic('refresh')}Riprova</button></div>`;
  }
}
function recCard(r) { const k = recId(r); RX[k] = r; const w = wished(r), n = pairsOf(r).length;
  return `<div class="rc"><button class="tile" data-act="rec" data-k="${esc(k)}"><div class="ph">${shape(r.sub, r.color)}</div><div class="nm">${esc(r.name)}</div><div class="mt">Si abbina con ${n} tuoi capi</div>${r.why ? `<span class="why">${esc(r.why)}</span>` : ''}</button>
  <button class="hb ${w ? 'on' : ''}" data-act="recWish" data-k="${esc(k)}" aria-label="${w ? 'Già in wishlist' : 'Aggiungi alla wishlist'}">${ic('heart')}</button></div>`; }
function vPerTe() {
  const p = S.profile, secs = feed(); syncQueue(secs); const pause = activeGoals().find(g => g.type === 'nobuy' || g.type === 'second');
  return `<div class="stack"><div class="top"><div><p class="over">Scelti in base ai tuoi gusti</p><h1>Per te</h1></div>
  ${aiOn() ? `<button class="btn ai" data-act="recAI" ${RB ? 'disabled' : ''}>${RB ? '<i class="spin"></i>Scelgo…' : ic('spark') + (S.recs ? 'Rinnova' : 'Con l\'AI')}</button>` : ''}</div>
  <div class="chips">${[...(p.styles || []), p.fit, S.items.length + ' capi'].filter(Boolean).map(x => `<span class="chip" style="cursor:default">${esc(x)}</span>`).join('')}<button class="chip" data-act="go" data-to="profilo">Modifica gusti</button></div>
  ${pause ? `<div class="note" style="display:flex;gap:10px;align-items:center">${gIcon(pause.type, 'on', true)}<span>Hai un obiettivo "${esc(GT[pause.type].t)}" in corso: salva quello che ti piace in wishlist${pause.type === 'second' ? ' e cercalo usato' : ' e decidi alla fine della pausa'}.</span></div>` : ''}
  ${S.recs ? `<p class="muted xs">Consigli dell'AI del ${esc(new Date(S.recs.at).toLocaleDateString('it-IT', {day: 'numeric', month: 'long'}))} · <button class="btn ghost xs" style="min-height:0;padding:0;font-size:12px;text-decoration:underline" data-act="recRule">torna ai consigli automatici</button></p>` : ''}
  ${secs.length ? secs.map(x => `<div class="gap8"><h3>${esc(x.title)}</h3><div class="rail">${x.items.map(recCard).join('')}</div></div>`).join('') : `<div class="empty"><h3>Per ora è tutto</h3><p>Hai scartato o hai già tutti i capi che ti avrei proposto. Prova a cambiare i tuoi gusti nel profilo${aiOn() ? ' o chiedi all\'AI' : ''}.</p></div>`}
  <p class="note">Il cuore aggiunge il capo alla wishlist. Più dici cosa ti piace e cosa no, più i consigli diventano tuoi.</p></div>`;
}
function shRec(k) { const r = RX[k]; if (!r) return; openSheet(() => { const w = wished(r), pr = (r.pairs && r.pairs.length ? r.pairs.map(itemById).filter(Boolean) : pairsOf(r)).slice(0, 6);
  const q = encodeURIComponent(`${r.name} ${r.color}`);
  return `${shTop(esc(r.name), esc(SUBL[r.sub] + ' · ' + r.color))}<div class="big">${shape(r.sub, r.color)}</div>
  ${r.why ? `<p style="margin:14px 0 0"><span class="why" style="font-size:13px">${esc(r.why)}</span></p>` : ''}
  <div class="gap8" style="margin-top:16px"><p class="over">Lo abbini con</p>${pr.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${pr.map(i => tileItem(i)).join('')}</div>` : '<p class="muted sm">Ancora nessun capo adatto nel tuo armadio.</p>'}</div>
  ${CONFIG.shop ? `<div class="gap8 shopSec" style="margin-top:20px"><div class="row between"><p class="over">Nei negozi</p><div class="chips">${chipsHtml([['tutti', 'Tutti'], ['new', 'Nuovo'], ['secondhand', 'Usato']], SHOPF, 'shopF', `data-k="${esc(k)}"`)}</div></div>
    <div class="card" style="padding:4px 14px" id="shopBox"></div><p class="muted xs">Prodotti dal catalogo Shopify, aggiornati in tempo reale. Prezzo e disponibilità finali sul sito del negozio.</p></div>` : ''}
  <div class="row" style="margin-top:16px"><button class="btn ${w ? '' : 'pri'}" data-act="recWish" data-k="${esc(k)}" ${w ? 'disabled' : ''}>${ic('heart')}${w ? 'Già in wishlist' : 'Mi piace: in wishlist'}</button>
  <a class="btn" href="https://www.google.com/search?tbm=shop&q=${q}" target="_blank" rel="noopener">${ic('ext')}Cerca nei negozi</a>
  <a class="btn" href="https://www.vinted.it/catalog?search_text=${q}" target="_blank" rel="noopener">${ic('tag')}Cerca usato</a>
  <button class="btn ghost" data-act="recHide" data-k="${esc(k)}">Non fa per me</button></div>`; }); }

const VIEWS = {obiettivi: vObiettivi, oggi: vOggi, armadio: vArmadio, outfit: vOutfit, agenda: vAgenda, profilo: vProfilo, stats: vStats, wishlist: vWishlist, valigia: vValigia, consulente: vConsulente, armocromia: vArmo, anno: vAnno, taglie: vTaglie, personalizza: vPersonalizza};
/* ---------- fogli (bottom sheet) ---------- */
let SHEET = null;
function openSheet(fn) { SHEET = fn; $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><div id="shc">${fn()}</div></div></div>`; }
function reSheet() { const c = $('#shc'); if (SHEET && c) c.innerHTML = SHEET(); }
function closeSheet() { SHEET = null; $('#layer').innerHTML = ''; if (dictRec && dictOn) dictRec.stop(); }
const shTop = (t, sub = '') => `<div class="sh-top"><div>${sub ? `<p class="over">${sub}</p>` : ''}<h2>${t}</h2></div><button class="btn ib" data-act="close" aria-label="Chiudi">${ic('x')}</button></div>`;
const after = () => { reSheet(); render(); };

/* scheda capo */
let DELC = null;
function shItem(id) { DELC = null; openSheet(() => { const i = itemById(id); if (!i) return shTop('Capo eliminato');
  const n = (i.wears || []).length, l = lastWorn(i), c = cpw(i);
  const gs = (i.groups || []).map(ucat).filter(Boolean);
  return `${shTop(esc(i.name), esc(SUBL[i.sub] || ''))}<button class="big zoomable" data-act="zoom" data-id="${i.id}" aria-label="Apri a schermo intero">${pic(i)}<span class="zIco">${ic('expand')}</span></button>
  ${gs.length ? `<div class="chips wrap" style="margin-top:12px">${gs.map(c => `<button class="chip" data-act="goCat" data-id="${c.id}">${ic('folder')}${esc(c.n)}</button>`).join('')}</div>` : ''}
  ${(i.tags || []).length ? `<div class="chips wrap" style="margin-top:8px">${i.tags.map(t => `<button class="chip" data-act="goTag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
  ${i.note ? `<div class="notebox">${ic('note')}<p>${esc(i.note)}</p></div>` : ''}
  ${tRange(i) ? `<p class="sm trow">${ic('temp')}Da indossare ${tRange(i)}</p>` : ''}
  ${armo() && nearFace(i) ? `<p class="sm trow">${ic('drop')}${armoFit(i) > 0 ? `Nei tuoi colori (${esc(armo().l)}): ti valorizza vicino al viso` : armoFit(i) < 0 ? `Per la tua armocromia è meglio lontano dal viso: abbinalo a una sciarpa o un gioiello nei tuoi colori` : `Colore neutro per la tua armocromia`}</p>` : ''}
  <div class="washrow ${isDirty(i) ? 'dirty' : ''}"><span>${ic('wash')}<span><b>${isDirty(i) ? 'Da lavare' : 'Pulito'}</b><span class="xs muted" style="display:block">${wearsSinceWash(i) ? `Indossato ${wearsSinceWash(i)} ${wearsSinceWash(i) === 1 ? 'volta' : 'volte'} ${i.washed ? 'dall\'ultimo lavaggio' : ''}` : i.washed ? 'Lavato il ' + fmtDay(i.washed, {day: 'numeric', month: 'short'}) : 'Nessun utilizzo dall\'ultimo lavaggio'}${Number(i.washEvery) > 0 ? ` · da lavare ogni ${i.washEvery} utilizzi` : ''}</span></span></span>
  <button class="btn" data-act="${isDirty(i) ? 'washed' : 'toWash'}" data-id="${i.id}">${isDirty(i) ? `${ic('check')}Lavato` : 'Da lavare'}</button></div>
  <div class="kpis" style="margin-top:16px"><div class="kpi"><span class="over">Indossato</span><b>${n}×</b></div><div class="kpi"><span class="over">Ultima volta</span><b>${l ? (daysAgo(l) === 0 ? 'oggi' : daysAgo(l) + ' gg') : '—'}</b></div><div class="kpi"><span class="over">Costo per uso</span><b>${c != null ? eur(c) : '—'}</b></div></div>
  <p class="muted sm" style="margin:12px 0">${[i.brand, i.color, i.price ? eur(i.price) : '', i.bought ? 'preso il ' + fmtDay(i.bought, {day: 'numeric', month: 'short', year: 'numeric'}) : '', i.second ? 'seconda mano' : '', (i.seasons || []).join(', ')].filter(Boolean).map(esc).join(' · ')}</p>
  <div class="row"><button class="btn pri" data-act="wearItem" data-id="${i.id}" ${(i.wears || []).includes(today()) ? 'disabled' : ''}>${ic('check')}${(i.wears || []).includes(today()) ? 'Indossato oggi' : "L'ho messo oggi"}</button><button class="btn" data-act="styleWith" data-id="${i.id}">${ic('shuffle')}Abbinalo</button><button class="btn" data-act="editItem" data-id="${i.id}">${ic('edit')}Modifica</button>
  <button class="btn danger" data-act="delItem" data-id="${i.id}">${ic('trash')}${DELC === i.id ? 'Conferma eliminazione' : 'Elimina'}</button></div>`; }); }

/* gestione categoria personalizzata */
let CT = null;
function shCat(id) {
  const c = id ? ucat(id) : null;
  CT = {id: c ? c.id : null, n: c ? c.n : '', sel: new Set(S.items.filter(i => c && inUcat(i, c.id)).map(i => i.id)), del: false, f: 'tutto'};
  openSheet(() => `${shTop(CT.id ? 'Gestisci categoria' : 'Nuova categoria', 'Le tue categorie')}<div class="gap16">
  <label class="f"><span>Nome</span><input type="text" id="catName" maxlength="24" value="${esc(CT.n)}" placeholder="Es. Palestra, Costumi, Montagna"></label>
  ${CT.id ? '' : `<div class="chips wrap">${['Palestra', 'Costumi', 'Montagna', 'Lavoro', 'Cerimonie', 'Casa'].filter(x => !ucats().some(c => c.n.toLowerCase() === x.toLowerCase())).map(x => `<button class="chip" data-act="catSug" data-v="${x}">${x}</button>`).join('')}</div>`}
  <div class="gap8"><p class="over">Capi in questa categoria · ${CT.sel.size}</p><div class="chips">${chipsHtml([['tutto', 'Tutto'], ...Object.entries(CATS)], CT.f, 'catF')}</div>
  <div class="grid c4">${S.items.filter(i => CT.f === 'tutto' || i.cat === CT.f).map(i => tileItem(i, CT.sel.has(i.id)).replace('data-act="pick"', 'data-act="catPick"')).join('') || '<p class="muted">Nessun capo.</p>'}</div></div>
  <button class="btn pri full" data-act="catSave">${CT.id ? 'Salva' : 'Crea categoria'}</button>
  ${CT.id ? `<button class="btn danger full" data-act="catDel">${ic('trash')}${CT.del ? 'Conferma: elimina la categoria (i capi restano)' : 'Elimina categoria'}</button>` : ''}</div>`);
}
const catKeepName = () => { const el = $('#catName'); if (el && CT) CT.n = el.value; };

/* ---------- armocromia: 12 sottogruppi, palette e uso negli abbinamenti ---------- */
const ARMO = {
  'primavera-chiara': {l: 'Primavera Chiara', s: 'Primavera', c: ['Calda', 'Chiara', 'Luminosa'], d: 'Colori chiari, caldi e luminosi: come una mattina di primavera.',
    pal: [['Pesca', '#F6B99A'], ['Corallo chiaro', '#F59E8B'], ['Giallo burro', '#F5DE8E'], ['Verde menta', '#A8D8B0'], ['Acqua', '#8FD3D1'], ['Azzurro cielo', '#9CC9EC'], ['Rosa salmone', '#F4A88F'], ['Lilla caldo', '#C9A9D6'], ['Avorio', '#F6EEDC'], ['Cammello chiaro', '#D7B284']],
    neu: ['avorio', 'beige', 'cammello chiaro', 'grigio caldo chiaro'], av: [['Nero', '#111111'], ['Bordeaux', '#6E2233'], ['Grigio antracite', '#3A3D42'], ['Marrone scuro', '#4A2C1D']],
    met: 'Oro chiaro e oro rosa', top: ['beige', 'cammello', 'azzurro', 'rosa', 'giallo', 'bianco'], bad: ['nero', 'bordeaux', 'marrone', 'viola', 'grigio'],
    tips: ['Sostituisci il nero con blu navy chiaro, cammello o grigio caldo.', 'Avorio e panna al posto del bianco ottico vicino al viso.', 'Toni pastello caldi: pesca, menta, giallo burro.']},
  'primavera-calda': {l: 'Primavera Calda', s: 'Primavera', c: ['Calda', 'Media', 'Luminosa'], d: 'Il sottotono dorato domina: colori caldi, vivaci e solari.',
    pal: [['Corallo', '#FF7F50'], ['Papaya', '#FF9A52'], ['Giallo oro', '#F2C14E'], ['Verde prato', '#7CB342'], ['Turchese caldo', '#1FB5A8'], ['Rosso pomodoro', '#E8442E'], ['Pesca', '#FFB38A'], ['Cammello', '#C19A6B'], ['Marrone dorato', '#A0703A'], ['Avorio', '#FFF4DE']],
    neu: ['cammello', 'avorio', 'marrone dorato', 'beige caldo'], av: [['Nero', '#111111'], ['Grigio freddo', '#8A8F98'], ['Viola', '#5B2A86'], ['Rosa ghiaccio', '#F3D3E0']],
    met: 'Oro giallo e ottone', top: ['cammello', 'beige', 'arancio', 'giallo', 'verde', 'rosso'], bad: ['nero', 'grigio', 'viola', 'bordeaux'],
    tips: ['I tuoi neutri sono cammello, avorio e marrone dorato, non nero e grigio.', 'Il corallo è il tuo rossetto e il tuo colore jolly.', 'Gioielli dorati: illuminano subito il viso.']},
  'primavera-brillante': {l: 'Primavera Brillante', s: 'Primavera', c: ['Calda', 'Media', 'Brillante'], d: 'Contrasto vivace e colori puliti e saturi: ti valorizza l’intensità.',
    pal: [['Rosso corallo', '#F2463C'], ['Fucsia caldo', '#F0428A'], ['Turchese', '#00B5AD'], ['Verde smeraldo chiaro', '#22B573'], ['Giallo limone', '#F7D52B'], ['Blu reale', '#2F6FD6'], ['Arancio', '#FF7A2F'], ['Acqua', '#3FD0D4'], ['Navy luminoso', '#233F8A'], ['Avorio luminoso', '#FFF8E7']],
    neu: ['avorio', 'blu navy', 'cammello', 'grigio chiaro caldo'], av: [['Marrone spento', '#7A6352'], ['Grigio medio', '#9A9692'], ['Verde oliva', '#6F7449'], ['Rosa antico', '#C99BA3']],
    met: 'Oro lucido', top: ['rosso', 'arancio', 'giallo', 'verde', 'azzurro', 'rosa', 'blu navy'], bad: ['marrone', 'grigio', 'verde oliva', 'beige'],
    tips: ['Scegli colori puri e saturi: i toni polverosi ti spengono.', 'Abbina due colori vivaci con un neutro luminoso come l’avorio.', 'Blu navy al posto del nero per i capi scuri.']},
  'estate-chiara': {l: 'Estate Chiara', s: 'Estate', c: ['Fredda', 'Chiara', 'Morbida'], d: 'Colori chiari, freschi e delicati, come un cielo d’estate.',
    pal: [['Lavanda', '#C8B6E2'], ['Rosa cipria', '#EDB9C4'], ['Azzurro polvere', '#A9C8E8'], ['Menta fredda', '#B5DCCB'], ['Grigio perla', '#D3D5DA'], ['Celeste', '#BFD9F2'], ['Malva chiaro', '#C9A3B9'], ['Pervinca', '#8FA2D8'], ['Rosa confetto', '#F4C6D0'], ['Bianco latte', '#F7F5F0']],
    neu: ['grigio perla', 'bianco latte', 'blu grigio', 'beige rosato'], av: [['Nero', '#111111'], ['Arancio', '#D9773A'], ['Marrone', '#6E4A32'], ['Senape', '#D4A017']],
    met: 'Argento e oro bianco', top: ['azzurro', 'rosa', 'grigio', 'bianco', 'viola', 'denim'], bad: ['nero', 'arancio', 'marrone', 'verde oliva', 'giallo', 'cammello'],
    tips: ['Al posto del nero usa grigio medio o blu grigio.', 'Pastelli freddi vicino al viso: lavanda, cipria, celeste.', 'Bassi contrasti: abbina toni vicini tra loro.']},
  'estate-fredda': {l: 'Estate Fredda', s: 'Estate', c: ['Fredda', 'Media', 'Morbida'], d: 'Il sottotono rosato domina: blu, rosa e frutti di bosco freddi.',
    pal: [['Fiordaliso', '#6495ED'], ['Lampone', '#B83B6B'], ['Ciliegia fredda', '#9E2B48'], ['Prugna', '#7B3F61'], ['Verde acqua freddo', '#5FA8A0'], ['Navy morbido', '#2E3F66'], ['Ardesia', '#6B7B8C'], ['Rosa fragola', '#E07A9A'], ['Lavanda', '#A895C9'], ['Bianco ghiaccio', '#F2F5F8']],
    neu: ['blu navy morbido', 'grigio ardesia', 'bianco ghiaccio', 'grigio rosato'], av: [['Arancio', '#D9773A'], ['Giallo oro', '#F2C14E'], ['Cammello', '#B88A55'], ['Verde oliva', '#6F7449']],
    met: 'Argento', top: ['blu navy', 'azzurro', 'grigio', 'rosa', 'viola', 'bordeaux', 'denim'], bad: ['arancio', 'giallo', 'cammello', 'marrone', 'verde oliva'],
    tips: ['Blu navy e ardesia sono i tuoi neutri scuri, più morbidi del nero.', 'Rosa e lampone ti danno subito un’aria riposata.', 'Argento invece dell’oro.']},
  'estate-soft': {l: 'Estate Soft', s: 'Estate', c: ['Fredda', 'Media', 'Polverosa'], d: 'Colori smorzati e polverosi, eleganti e mai urlati.',
    pal: [['Rosa antico', '#C99BA3'], ['Malva', '#A57C96'], ['Salvia', '#9FAE9A'], ['Blu polvere', '#7F9BB5'], ['Tortora', '#A59D95'], ['Petrolio spento', '#4F7C7A'], ['Prugna polverosa', '#7D5A6E'], ['Avena', '#CFC4B3'], ['Jeans slavato', '#6F86A3'], ['Lavanda grigia', '#A9A3C4']],
    neu: ['tortora', 'grigio medio', 'avena', 'blu polvere'], av: [['Nero', '#111111'], ['Bianco ottico', '#FFFFFF'], ['Arancio', '#D9773A'], ['Rosso acceso', '#E3000F']],
    met: 'Argento satinato e oro rosa', top: ['grigio', 'rosa', 'azzurro', 'denim', 'beige', 'viola'], bad: ['nero', 'arancio', 'giallo', 'rosso', 'bianco'],
    tips: ['Cerca colori “con un velo di grigio”: salvia, malva, tortora.', 'Look tono su tono: ti stanno meglio dei contrasti forti.', 'Panna o grigio chiaro al posto del bianco ottico.']},
  'autunno-soft': {l: 'Autunno Soft', s: 'Autunno', c: ['Calda', 'Media', 'Polverosa'], d: 'Toni caldi e smorzati della natura: salvia, cammello, terracotta.',
    pal: [['Cammello', '#B89A72'], ['Salvia', '#9CA585'], ['Terracotta spenta', '#B9785E'], ['Verde muschio', '#7A7B53'], ['Tortora', '#A2958A'], ['Rosa antico caldo', '#C79A8A'], ['Ottanio spento', '#4E7A78'], ['Cioccolato al latte', '#8A6A50'], ['Avena', '#D8C9B0'], ['Senape spento', '#C9A65A']],
    neu: ['cammello', 'tortora', 'avena', 'cioccolato al latte'], av: [['Nero', '#111111'], ['Bianco ottico', '#FFFFFF'], ['Fucsia', '#FF1F8E'], ['Blu elettrico', '#0047FF']],
    met: 'Oro opaco e bronzo', top: ['beige', 'cammello', 'verde oliva', 'marrone', 'rosa', 'denim'], bad: ['nero', 'bianco', 'viola', 'giallo', 'rosso'],
    tips: ['Evita i contrasti netti: meglio sfumature vicine.', 'Cammello e salvia sono i tuoi colori base.', 'Oro opaco, niente metalli troppo lucidi.']},
  'autunno-caldo': {l: 'Autunno Caldo', s: 'Autunno', c: ['Calda', 'Media', 'Ricca'], d: 'Il sottotono dorato domina: i colori del bosco in autunno.',
    pal: [['Ruggine', '#B7472A'], ['Senape', '#D4A017'], ['Zucca', '#E07B39'], ['Verde oliva', '#6B7C3A'], ['Cammello', '#C19A6B'], ['Cioccolato', '#6B4226'], ['Terracotta', '#C66B45'], ['Verde bosco', '#3E5E3A'], ['Ottanio', '#1F6F78'], ['Crema', '#F3E5C8']],
    neu: ['cammello', 'cioccolato', 'crema', 'verde oliva'], av: [['Nero', '#111111'], ['Grigio freddo', '#8A8F98'], ['Rosa ghiaccio', '#F3D3E0'], ['Azzurro ghiaccio', '#D6ECF7']],
    met: 'Oro antico e rame', top: ['cammello', 'marrone', 'verde oliva', 'arancio', 'beige', 'giallo'], bad: ['nero', 'grigio', 'bianco', 'rosa', 'viola', 'azzurro'],
    tips: ['Marrone cioccolato al posto del nero.', 'Crema al posto del bianco: il bianco ottico ti spegne.', 'Senape, ruggine e oliva sono i tuoi colori forti.']},
  'autunno-profondo': {l: 'Autunno Profondo', s: 'Autunno', c: ['Calda', 'Scura', 'Ricca'], d: 'Colori caldi, scuri e intensi: profondità e calore insieme.',
    pal: [['Cioccolato fondente', '#4A2C1D'], ['Bordeaux caldo', '#7A1F2B'], ['Verde bottiglia', '#1F4D3A'], ['Petrolio', '#134B5F'], ['Melanzana calda', '#4E2A3A'], ['Ruggine scuro', '#8C3B1E'], ['Oliva scuro', '#4E5A2A'], ['Senape scuro', '#B8860B'], ['Cammello scuro', '#9A7347'], ['Crema calda', '#EADBC0']],
    neu: ['cioccolato fondente', 'cammello scuro', 'crema calda', 'verde bottiglia'], av: [['Rosa confetto', '#F4C6D0'], ['Azzurro polvere', '#A9C8E8'], ['Grigio perla', '#D3D5DA'], ['Bianco ottico', '#FFFFFF']],
    met: 'Oro antico e bronzo', top: ['marrone', 'bordeaux', 'verde oliva', 'verde', 'cammello', 'arancio'], bad: ['rosa', 'azzurro', 'bianco', 'grigio', 'viola'],
    tips: ['I colori scuri caldi sono il tuo punto di forza: bordeaux, bottiglia, cioccolato.', 'Evita i pastelli freddi vicino al viso.', 'Il nero va bene se lo spezzi con oro o un colore caldo.']},
  'inverno-freddo': {l: 'Inverno Freddo', s: 'Inverno', c: ['Fredda', 'Media', 'Brillante'], d: 'Il sottotono freddo domina: colori puri, ghiaccio e gioiello.',
    pal: [['Bianco ottico', '#FFFFFF'], ['Nero', '#111111'], ['Blu reale', '#1F3FA8'], ['Fucsia', '#D6267A'], ['Rosso ciliegia', '#B0122C'], ['Viola', '#5B2A86'], ['Smeraldo', '#00875A'], ['Rosa ghiaccio', '#F3D3E0'], ['Azzurro ghiaccio', '#D6ECF7'], ['Antracite', '#3A3D42']],
    neu: ['nero', 'bianco ottico', 'antracite', 'blu navy'], av: [['Arancio', '#D9773A'], ['Cammello', '#B88A55'], ['Senape', '#D4A017'], ['Verde oliva', '#6F7449']],
    met: 'Argento e platino', top: ['nero', 'bianco', 'blu navy', 'grigio', 'bordeaux', 'viola', 'rosa', 'azzurro'], bad: ['arancio', 'cammello', 'beige', 'marrone', 'verde oliva', 'giallo'],
    tips: ['Bianco ottico e nero ti stanno benissimo, anche insieme.', 'Colori gioiello freddi: fucsia, blu reale, smeraldo.', 'Evita i toni terrosi e dorati vicino al viso.']},
  'inverno-profondo': {l: 'Inverno Profondo', s: 'Inverno', c: ['Fredda', 'Scura', 'Intensa'], d: 'Colori scuri, freddi e intensi: il nero è il tuo alleato.',
    pal: [['Nero', '#0E0E10'], ['Bordeaux', '#6D0F24'], ['Verde pino', '#0F4D3C'], ['Blu notte', '#142850'], ['Melanzana', '#3E1F47'], ['Rubino', '#9B111E'], ['Petrolio', '#0B4F5C'], ['Antracite', '#2F3136'], ['Smeraldo', '#0B7A55'], ['Bianco ottico', '#FAFAFA']],
    neu: ['nero', 'blu notte', 'antracite', 'bianco ottico'], av: [['Beige', '#D8C7A6'], ['Cammello', '#B88A55'], ['Pesca', '#F6B99A'], ['Giallo burro', '#F5DE8E']],
    met: 'Argento e oro bianco', top: ['nero', 'bianco', 'blu navy', 'bordeaux', 'verde', 'viola', 'rosso', 'grigio'], bad: ['beige', 'cammello', 'arancio', 'giallo', 'rosa'],
    tips: ['Nero, blu notte e bordeaux sono la tua base.', 'Aggiungi un colore gioiello scuro: rubino, smeraldo, melanzana.', 'Evita pastelli e beige vicino al viso: ti sbiadiscono.']},
  'inverno-brillante': {l: 'Inverno Brillante', s: 'Inverno', c: ['Fredda', 'Media', 'Brillantissima'], d: 'Forte contrasto naturale: colori accesi, puri e luminosi.',
    pal: [['Rosso puro', '#E3000F'], ['Fucsia', '#FF1F8E'], ['Blu elettrico', '#0047FF'], ['Smeraldo', '#00A86B'], ['Giallo ghiaccio', '#F5F05A'], ['Viola acceso', '#7A1FA2'], ['Turchese freddo', '#00B3C6'], ['Rosa shocking', '#FF5FA2'], ['Bianco ottico', '#FFFFFF'], ['Nero', '#000000']],
    neu: ['nero', 'bianco ottico', 'blu navy', 'grigio antracite'], av: [['Beige', '#D8C7A6'], ['Cammello', '#B88A55'], ['Marrone', '#6E4A32'], ['Verde oliva', '#6F7449']],
    met: 'Argento lucido', top: ['nero', 'bianco', 'rosso', 'rosa', 'viola', 'azzurro', 'verde', 'blu navy'], bad: ['beige', 'cammello', 'marrone', 'verde oliva', 'arancio'],
    tips: ['Più contrasto metti, meglio stai: bianco e nero, nero e rosso.', 'Colori accesi e puri, mai polverosi.', 'Argento lucido e accessori decisi.']}
};
const ARMO_IDS = Object.keys(ARMO);
const ARMO_SEASONS = ['Primavera', 'Estate', 'Autunno', 'Inverno'];
const armo = () => { const a = S.profile && S.profile.armo; return a && ARMO[a.id] ? {...ARMO[a.id], id: a.id, on: a.on !== false, src: a.src, at: a.at} : null; };
const armoOn = () => { const a = armo(); return a && a.on ? a : null; };
const nearFace = i => ['top', 'outer'].includes(slot(i.sub)) || ['sciarpe', 'cappelli', 'gioielli', 'collane', 'orecchini'].includes(i.sub);
const armoFit = (i, a = armo()) => !a ? 0 : a.top.includes(i.color) ? 1 : a.bad.includes(i.color) ? -1 : 0;
async function setArmo(id, src) {
  setTimeout(() => applyAccent(), 0);
  if (!S.profile) S.profile = {};
  const a = ARMO[id];
  S.profile.armo = {id, src, at: new Date().toISOString(), on: true, label: a.l, best: a.top, avoid: a.bad};
  await saveProfile();
}

/* test guidato */
const AQS = [
  {q: 'Guarda le vene all’interno del polso, alla luce del giorno. Di che colore sembrano?', o: [['Verdi o verde oliva', {T: 2}], ['Blu o viola', {T: -2}], ['Non saprei, un misto', {}]]},
  {q: 'Quali gioielli ti illuminano di più il viso?', o: [['Oro', {T: 2}], ['Argento', {T: -2}], ['Mi stanno bene entrambi', {}]]},
  {q: 'Al sole, la tua pelle di solito…', o: [['Si abbronza facilmente, con un tono dorato', {T: 1}], ['Si arrossa o si scotta prima di abbronzarsi', {T: -1}], ['Un po’ tutte e due', {}]]},
  {q: 'Quanto sono chiari i tuoi colori naturali, capelli e occhi?', o: [['Molto chiari (biondi, occhi chiari)', {V: 2}], ['Medi', {}], ['Scuri (castano scuro o nero, occhi scuri)', {V: -2}]]},
  {q: 'Che contrasto c’è tra pelle, capelli e occhi?', o: [['Forte, per esempio pelle chiara e capelli scuri', {C: 2, V: -.5}], ['Medio', {}], ['Basso, tutto sfumato e simile', {C: -2}]]},
  {q: () => G('Con quali colori ti senti più luminosa?', 'Con quali colori ti senti più luminoso?', 'Con quali colori il tuo viso sembra più luminoso?'), o: [['Vivaci e puliti', {C: 2}], ['Morbidi e polverosi', {C: -2}], ['Scuri e intensi', {V: -1.5, C: .5}], ['Chiari e delicati', {V: 1.5, C: -.5}]]},
  {q: 'Il nero vicino al viso…', o: [['Mi sta bene, mi dà luce', {C: 1, V: -1, T: -.5}], [() => G('Mi indurisce o mi fa sembrare stanca', 'Mi indurisce o mi fa sembrare stanco', 'Mi indurisce i lineamenti o mi dà un’aria stanca'), {C: -1, V: .5}], ['Non saprei', {}]]},
  {q: 'Tra bianco ottico e panna, cosa ti sta meglio?', o: [['Bianco ottico', {T: -1, C: 1}], ['Panna o avorio', {T: 1}], ['Non vedo differenza', {}]]}
];
function armoFromScores({T = 0, V = 0, C = 0}) {
  const warm = T >= 0;
  if (warm) {
    if (V + C >= 0) { const m = Math.max(T, V, C); return m === V ? 'primavera-chiara' : m === C ? 'primavera-brillante' : 'primavera-calda'; }
    const m = Math.max(T, -V, -C); return m === -V ? 'autunno-profondo' : m === -C ? 'autunno-soft' : 'autunno-caldo';
  }
  if (C - V > 0) { const m = Math.max(-T, -V, C); return m === -V ? 'inverno-profondo' : m === C ? 'inverno-brillante' : 'inverno-freddo'; }
  const m = Math.max(-T, V, -C); return m === V ? 'estate-chiara' : m === -C ? 'estate-soft' : 'estate-fredda';
}
let AQ = null;
function shArmoQuiz() {
  AQ = {k: 0, ans: []};
  openSheet(() => { const q = AQS[AQ.k];
    return `${shTop('Test armocromia', `Domanda ${AQ.k + 1} di ${AQS.length}`)}<div class="gap16">
    <div class="aqbar"><i style="width:${(AQ.k / AQS.length) * 100}%"></i></div>
    <h3 style="font-size:19px;line-height:1.35">${esc(typeof q.q === 'function' ? q.q() : q.q)}</h3>
    <div class="gap8">${q.o.map(([l], j) => `<button class="aqo ${AQ.ans[AQ.k] === j ? 'on' : ''}" data-act="aqPick" data-v="${j}">${esc(typeof l === 'function' ? l() : l)}</button>`).join('')}</div>
    <div class="row between">${AQ.k ? `<button class="btn ghost" data-act="aqBack">${ic('left')}Indietro</button>` : '<span></span>'}<span class="muted xs">Meglio senza trucco e con luce naturale</span></div></div>`; });
}

/* foto */
let AR = {photo: null, blob: null, data: null, busy: false, why: ''};

function vArmo() {
  const a = armo(), its = S.items.filter(nearFace);
  const good = a ? its.filter(i => armoFit(i, a) > 0) : [], bad = a ? its.filter(i => armoFit(i, a) < 0) : [];
  const pct = its.length ? Math.round(good.length / its.length * 100) : 0;
  const ways = `<div class="gap8"><p class="over">${a ? 'Rifai o cambia' : 'Scoprila'}</p>
    <div class="card gap8"><div class="row" style="gap:14px"><span class="ag" style="background:var(--clay)">${ic('cam')}</span><span class="gr"><b>Con un selfie</b> <span class="ptag">Premium</span><span class="muted sm" style="display:block">Luce naturale, senza trucco, capelli visibili. La foto non viene salvata.</span></span></div>
    <label class="drop" style="aspect-ratio:16/9">${AR.photo ? `<img src="${AR.photo}" alt="">` : `${ic('cam')}<b>Scegli un selfie</b>`}<input type="file" accept="image/*" data-file="armo"></label>
    ${aiOn() ? `<button class="btn ai full" data-act="armoAI" ${AR.photo && !AR.busy ? '' : 'disabled'}>${AR.busy ? '<i class="spin"></i>Analizzo…' : ic('spark') + 'Analizza la mia armocromia'}</button>` : `<p class="note">L'AI non è disponibile qui: se conosci già la tua stagione puoi sceglierla qui sotto.</p>`}</div>
    <details class="card"><summary style="cursor:pointer;font-weight:600">Conosco già la mia stagione <span class="ptag">Premium</span></summary><div class="gap8" style="margin-top:12px">${ARMO_SEASONS.map(s => `<p class="over">${s}</p><div class="chips wrap">${ARMO_IDS.filter(k => ARMO[k].s === s).map(k => `<button class="chip ${a && a.id === k ? 'on' : ''}" data-act="armoSet" data-v="${k}">${esc(ARMO[k].l)}</button>`).join('')}</div>`).join('')}</div></details></div>`;
  if (!a) return `<div class="stack">${backBtn('oggi')}
  <div class="ahero intro"><div class="aq">${ARMO_SEASONS.map(se => { const ids = ARMO_IDS.filter(k => ARMO[k].s === se); return `<div style="background:linear-gradient(135deg,${ids.map(k => ARMO[k].pal[0][1]).join(',')})"><b>${se}</b></div>`; }).join('')}</div>
    <div class="aglass"><p class="over">I colori giusti per te</p><h1>Armocromia</h1><p class="sm" style="margin:6px 0 0">Scopri la tua stagione tra le 12 dell’armocromia. L’app la userà per consigliarti i colori che ti valorizzano vicino al viso, negli abbinamenti e nei capi da comprare.</p></div></div>${ways}</div>`;
  const src = {quiz: 'dal test', foto: 'dall’analisi della foto', manuale: 'scelta da te'}[a.src] || '';
  const cicon = {Calda: 'sun', Fredda: 'snow', Chiara: 'sun', Media: 'drop', Profonda: 'drop', Brillante: 'spark', Polverosa: 'cloud', Morbida: 'cloud', Intensa: 'spark', Neutra: 'drop', Scura: 'drop', Luminosa: 'sun', Brillantissima: 'spark'};
  return `<div class="stack">${backBtn('oggi')}
  <div class="ahero" style="background:linear-gradient(135deg,${a.pal.slice(0, 5).map(x => x[1]).join(',')})">
    <div class="aglass"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start;gap:10px"><div><p class="over">La tua armocromia${src ? ' · ' + src : ''}</p><h1>${esc(a.l)}</h1></div>${armoWheel(a.id, 76)}</div>
      <p class="sm" style="margin:2px 0 0">${esc(a.d)}</p>
      <div class="atraits">${a.c.map(x => `<span>${ic(cicon[x] || 'drop')}${esc(x)}</span>`).join('')}<span class="ptag" style="margin:0">Premium</span></div></div></div>
  ${AR.why && a.src === 'foto' ? `<p class="note">${esc(AR.why)}</p>` : ''}
  <div class="card gap16"><div><p class="over">La tua palette</p><h3>I colori che ti illuminano</h3></div>
    <div class="achips">${a.pal.map(([n, h]) => `<div><span style="--c:${h}"></span><small>${esc(n)}</small></div>`).join('')}</div>
    <div class="aside"><div><p class="over">Neutri</p><div class="aneu">${a.neu.map(n => `<span><i style="background:${neuHex(n)}"></i>${esc(n)}</span>`).join('')}</div></div>
      <div><p class="over">Metalli</p><span class="ametal" style="background:${metalGrad(a.met)}">${esc(a.met)}</span></div></div></div>
  <div class="card gap16"><div><p class="over">Da usare lontano dal viso</p><h3>Colori che ti spengono</h3></div>
    <div class="achips no">${a.av.map(([n, h]) => `<div><span style="--c:${h}"></span><small>${esc(n)}</small></div>`).join('')}</div>
    <p class="muted sm" style="margin:0">Non devi buttarli: usali per pantaloni, gonne, scarpe e borse.</p></div>
  <div class="card gap16"><div><p class="over">Consigli</p><h3>Come usarla ogni giorno</h3></div>
    <ol class="atips">${a.tips.map((t, k) => `<li><b>${k + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol></div>
  <div class="card gap16"><div class="row" style="flex-wrap:nowrap;gap:16px;align-items:center"><span class="aring" style="--p:${pct};--c:${a.pal[0][1]}"><b>${pct}%</b></span><div><p class="over">Il tuo armadio</p><h3 style="margin-top:2px">Nei tuoi colori</h3><p class="muted sm" style="margin:4px 0 0">${its.length ? `${good.length} dei ${its.length} capi che porti vicino al viso ti valorizzano.` : 'Aggiungi qualche capo per vedere quanto il tuo armadio è nei tuoi colori.'}</p></div></div>
    ${good.length ? `<p class="over">Ti valorizzano</p><div class="grid c4">${good.slice(0, 12).map(i => tileItem(i)).join('')}</div>` : ''}
    ${bad.length ? `<p class="over">Meglio lontano dal viso</p><div class="grid c4">${bad.slice(0, 12).map(i => tileItem(i)).join('')}</div><p class="muted xs" style="margin:0">Se li indossi, aggiungi vicino al viso una sciarpa, un colletto o un gioiello nei tuoi colori.</p>` : ''}
    <div class="ck" style="border:0;border-top:1px solid var(--line);border-radius:0;cursor:default;padding:14px 0 0"><span class="gr"><b>Usala negli abbinamenti</b><span class="muted sm" style="display:block">Dress me e Stylist AI preferiscono i tuoi colori vicino al viso</span></span><button class="chip ${a.on ? 'on' : ''}" data-act="armoToggle">${a.on ? 'Attiva' : 'Spenta'}</button></div></div>
  ${ways}
  <p class="muted xs">L’armocromia è un’indicazione di stile, non una regola: se un colore ti piace e ti fa sentire bene, indossalo.</p></div>`;
}
/* ruota delle 12 stagioni, con la tua evidenziata */
function armoWheel(id, size) {
  const c = 50, r1 = 46, r0 = 24, n = ARMO_IDS.length, pt = (r, a) => [c + r * Math.sin(a), c - r * Math.cos(a)];
  const seg = ARMO_IDS.map((k, i) => { const a0 = i / n * Math.PI * 2 + .02, a1 = (i + 1) / n * Math.PI * 2 - .02, me = k === id, R = me ? r1 + 3 : r1;
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z" fill="${ARMO[k].pal[0][1]}" ${me ? 'stroke="#fff" stroke-width="2.5"' : 'opacity=".55"'}/>`; }).join('');
  return `<svg class="awheel" viewBox="-4 -4 108 108" width="${size}" height="${size}" aria-label="La tua stagione tra le 12">${seg}<circle cx="50" cy="50" r="20" fill="rgba(255,255,255,.85)"/><text x="50" y="54" text-anchor="middle" font-size="11" font-weight="700" fill="#1A1714">${esc(ARMO[id].s.slice(0, 3).toUpperCase())}</text></svg>`;
}
function neuHex(n) { const t = String(n).toLowerCase(), C = COLORS.find(x => x[0] === t) || COLORS.filter(x => t.includes(x[0])).sort((p, q) => q[0].length - p[0].length)[0];
  const extra = {avorio: '#F3EBD8', crema: '#F2E6CC', panna: '#F4EDDC', tortora: '#A8998A', ardesia: '#6E7882', antracite: '#3A3D42', cioccolato: '#5A3825', ghiaccio: '#EEF3F6', ottico: '#FFFFFF', notte: '#1C2541', navy: '#22355F', rosato: '#CDB3AE', caldo: '#A39A8E', 'blu': '#2E4A7D'};
  const k = Object.keys(extra).find(x => t.includes(x)); return k ? extra[k] : C ? C[1] : '#CFC7BC'; }
function metalGrad(m) { const t = String(m).toLowerCase();
  if (t.includes('rame') || t.includes('bronzo')) return 'linear-gradient(135deg,#E9B48A,#B8734A 45%,#F2C9A5 70%,#9C5B36)';
  if (t.includes('argento') || t.includes('platino') || t.includes('bianco')) return 'linear-gradient(135deg,#F4F6F8,#B9C0C8 45%,#FFFFFF 70%,#9AA2AC)';
  return 'linear-gradient(135deg,#F6DE9A,#C9962E 45%,#FFF1C2 70%,#B07F22)'; }

/* foto a schermo intero, con zoom e confronto tra capi simili */
let ZM = null;
function openZoom(id) {
  const it = itemById(id); if (!it) return;
  ZM = {id, s: 1, x: 0, y: 0, sim: S.items.filter(i => i.sub === it.sub).map(i => i.id), pts: new Map(), tap: 0};
  let z = $('#zoom');
  if (!z) { z = document.createElement('div'); z.id = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); document.body.appendChild(z); zoomBind(z); }
  drawZoom();
}
function drawZoom() {
  const z = $('#zoom'), it = itemById(ZM.id); if (!z || !it) return;
  const k = ZM.sim.indexOf(ZM.id), n = ZM.sim.length;
  z.innerHTML = `<div class="zm-top"><div><b>${esc(it.name)}</b><span>${esc([it.brand, it.color, SUBL[it.sub]].filter(Boolean).join(' · '))}</span></div><button class="zb" data-act="zClose" aria-label="Chiudi">${ic('x')}</button></div>
  <div class="zm-stage"><div class="zm-img${it.photo ? '' : ' paper'}">${pic(it)}</div></div>
  <div class="zm-bar">${n > 1 ? `<button class="zb" data-act="zNav" data-d="-1" aria-label="Capo simile precedente">${ic('left')}</button>` : ''}<button class="zb" data-act="zZoom" data-d="-1" aria-label="Riduci">${ic('minus')}</button><span class="zm-lv"></span><button class="zb" data-act="zZoom" data-d="1" aria-label="Ingrandisci">${ic('plus')}</button>${n > 1 ? `<button class="zb" data-act="zNav" data-d="1" aria-label="Capo simile successivo">${ic('right')}</button>` : ''}</div>
  <p class="zm-hint">${n > 1 ? `${k + 1} di ${n} ${esc((SUBL[it.sub] || '').toLowerCase())} · scorri o usa le frecce per confrontarli` : 'Pizzica, usa la rotella o tocca due volte per ingrandire'}</p>`;
  zApply();
}
function zApply() {
  const z = $('#zoom'); if (!z || !ZM) return;
  const st = z.querySelector('.zm-stage'), im = z.querySelector('.zm-img'); if (!st || !im) return;
  ZM.s = Math.min(5, Math.max(1, ZM.s));
  if (ZM.s === 1) { ZM.x = 0; ZM.y = 0; }
  const mx = (ZM.s - 1) * im.offsetWidth / 2 + 40, my = (ZM.s - 1) * im.offsetHeight / 2 + 40;
  ZM.x = Math.max(-mx, Math.min(mx, ZM.x)); ZM.y = Math.max(-my, Math.min(my, ZM.y));
  im.style.transform = `translate(${ZM.x}px,${ZM.y}px) scale(${ZM.s})`;
  st.style.cursor = ZM.s > 1 ? 'grab' : 'zoom-in';
  const lv = z.querySelector('.zm-lv'); if (lv) lv.textContent = Math.round(ZM.s * 100) + '%';
}
function zoomBind(z) {
  let start = null;
  const dist = () => { const [a, b] = [...ZM.pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  z.addEventListener('pointerdown', ev => {
    if (!ZM || !ev.target.closest('.zm-stage')) return;
    ev.target.closest('.zm-stage').setPointerCapture(ev.pointerId);
    ZM.pts.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
    start = {s: ZM.s, x: ZM.x, y: ZM.y, cx: ev.clientX, cy: ev.clientY, d: ZM.pts.size === 2 ? dist() : 0, moved: false, t: Date.now()};
  });
  z.addEventListener('pointermove', ev => {
    if (!ZM || !start || !ZM.pts.has(ev.pointerId)) return;
    ZM.pts.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
    if (ZM.pts.size === 2 && start.d) { ZM.s = start.s * dist() / start.d; start.moved = true; }
    else if (ZM.pts.size === 1) {
      const dx = ev.clientX - start.cx, dy = ev.clientY - start.cy;
      if (Math.abs(dx) + Math.abs(dy) > 6) start.moved = true;
      if (ZM.s > 1) { ZM.x = start.x + dx; ZM.y = start.y + dy; }
    }
    zApply();
  });
  const end = ev => {
    if (!ZM || !ZM.pts.has(ev.pointerId)) return;
    ZM.pts.delete(ev.pointerId);
    if (ZM.pts.size === 1) { const [q] = [...ZM.pts.values()]; start = {s: ZM.s, x: ZM.x, y: ZM.y, cx: q.x, cy: q.y, d: 0, moved: true, t: Date.now()}; return; }
    if (!start) return;
    const dx = ev.clientX - start.cx, dy = ev.clientY - start.cy;
    if (start.moved && start.s === 1 && ZM.s <= 1.02 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && ZM.sim.length > 1) A.zNav({dataset: {d: dx < 0 ? 1 : -1}});
    else if (!start.moved) {
      const now = Date.now();
      if (now - ZM.tap < 320) { ZM.s = ZM.s > 1 ? 1 : 2.5; ZM.tap = 0; zApply(); } else ZM.tap = now;
    }
    start = null;
  };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  z.addEventListener('wheel', ev => { if (!ZM || !ev.target.closest('.zm-stage')) return; ev.preventDefault(); ZM.s *= Math.exp(-ev.deltaY * .0025); zApply(); }, {passive: false});
}
document.addEventListener('keydown', ev => {
  if (!$('#zoom') || !ZM) return;
  if (ev.key === 'Escape') { ev.stopImmediatePropagation(); A.zClose(); }
  else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); A.zNav({dataset: {d: ev.key === 'ArrowRight' ? 1 : -1}}); }
  else if (ev.key === '+' || ev.key === '=') A.zZoom({dataset: {d: 1}}); else if (ev.key === '-') A.zZoom({dataset: {d: -1}});
}, true);
window.addEventListener('resize', () => zApply());

/* scontorno nel dispositivo: trova lo sfondo partendo dai bordi e lo rende trasparente */
const loadImg = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
async function cutMask(src, level = 1) {
  const img = await loadImg(src);
  const sc = Math.min(1, 640 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data, n = w * h;
  const bs = []; for (let i = 0; i < w; i++) bs.push(i, (h - 1) * w + i); for (let j = 1; j < h - 1; j++) bs.push(j * w, j * w + w - 1);
  /* colori dello sfondo: raggruppo i pixel del bordo (muro, battiscopa, pavimento…) */
  const dd = (r, g, b) => Math.sqrt(2 * r * r + 4 * g * g + 3 * b * b) / 3;
  const dist = (p, q) => dd(d[p] - d[q], d[p + 1] - d[q + 1], d[p + 2] - d[q + 2]);
  const K = 4; let cen = [...Array(K)].map((_, k) => { const p = bs[Math.floor((k + .5) / K * bs.length)] * 4; return [d[p], d[p + 1], d[p + 2]]; });
  let lab = new Uint8Array(bs.length);
  for (let it = 0; it < 10; it++) {
    const sum = cen.map(() => [0, 0, 0, 0]);
    bs.forEach((p, i) => { const o = p * 4; let bk = 0, bv = 1e9; cen.forEach((c, k) => { const v = dd(d[o] - c[0], d[o + 1] - c[1], d[o + 2] - c[2]); if (v < bv) { bv = v; bk = k; } }); lab[i] = bk; const S = sum[bk]; S[0] += d[o]; S[1] += d[o + 1]; S[2] += d[o + 2]; S[3]++; });
    cen = cen.map((c, k) => sum[k][3] ? [sum[k][0] / sum[k][3], sum[k][1] / sum[k][3], sum[k][2] / sum[k][3]] : c);
  }
  const base = [24, 34, 48][level];
  const cl = cen.map((c, k) => { const ds = []; bs.forEach((p, i) => { if (lab[i] === k) { const o = p * 4; ds.push(dd(d[o] - c[0], d[o + 1] - c[1], d[o + 2] - c[2])); } }); ds.sort((a, b) => a - b); return {c, share: ds.length / bs.length, G: base + Math.min(36, ds.length ? ds[Math.floor(ds.length * .85)] : 0)}; }).filter(x => x.share >= .08);
  const inBg = o => cl.some(({c, G}) => dd(d[o] - c[0], d[o + 1] - c[1], d[o + 2] - c[2]) < G);
  const L = [6, 9, 13][level];
  const bgm = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0;
  for (const p of bs) if (!bgm[p] && inBg(p * 4)) { bgm[p] = 1; q[qt++] = p; }
  while (qh < qt) {
    const p = q[qh++], px = p % w, py = (p / w) | 0;
    for (const m of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1]) {
      if (m < 0 || bgm[m]) continue;
      if (dist(m * 4, p * 4) < L && inBg(m * 4)) { bgm[m] = 1; q[qt++] = m; }
    }
  }
  if (qt < n * .03) throw new Error('nobg');
  if (qt > n * .97) throw new Error('allbg');
  /* tolgo i puntini isolati rimasti nello sfondo */
  const seen = new Uint8Array(n), minIsland = Math.max(30, n * .004), comps = [];
  for (let s = 0; s < n; s++) {
    if (bgm[s] || seen[s]) continue;
    let a = 0, b = 0; q[b++] = s; seen[s] = 1;
    while (a < b) { const p = q[a++], px = p % w, py = (p / w) | 0;
      for (const m of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1]) if (m >= 0 && !bgm[m] && !seen[m]) { seen[m] = 1; q[b++] = m; } }
    if (b < minIsland) for (let k = 0; k < b; k++) bgm[q[k]] = 1; else comps.push(q.slice(0, b));
  }
  /* tengo il capo (o le due scarpe) e scarto i pezzi di sfondo rimasti, molto più piccoli */
  const big = Math.max(0, ...comps.map(c => c.length));
  for (const c of comps) if (c.length < big * .15) for (const p of c) bgm[p] = 1;
  /* bordi morbidi: alfa dalla media 3x3 della maschera */
  const a = new Uint8ClampedArray(n);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    let f = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = xx + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && !bgm[Y * w + X]) f++; }
    const v = f / 9; a[y * w + xx] = v < .4 ? 0 : Math.round((v - .4) / .6 * 255);
  }
  return {c, w, h, a, px: new Uint8ClampedArray(d)};
}
async function cutSource(src) {
  const img = await loadImg(src), sc = Math.min(1, 640 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, w, h);
  return {c, w, h, a: new Uint8ClampedArray(w * h).fill(255), px: new Uint8ClampedArray(x.getImageData(0, 0, w, h).data)};
}
function encodeCut(M) {
  const {w, h, a, px} = M, id = new ImageData(new Uint8ClampedArray(px), w, h), d = id.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[y * w + x]; d[(y * w + x) * 4 + 3] = v; if (v > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) throw new Error('allbg');
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(id, 0, 0);
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * .04);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  let side = 480, out = '';
  for (let k = 0; k < 4; k++) {
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, s2 = Math.min(1, side / Math.max(cw, ch));
    const o = document.createElement('canvas'); o.width = Math.round(cw * s2); o.height = Math.round(ch * s2);
    o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
    out = o.toDataURL('image/webp', .86); if (!out.startsWith('data:image/webp')) out = o.toDataURL('image/png');
    if (out.length < 270000) break; side = Math.round(side * .78);
  }
  return out;
}
async function cutout(src, level = 1) { return encodeCut(await cutMask(src, level)); }

/* ritocco a mano: bacchetta, gomma e ripristina */
let CE = null;
function openCutEditor(M, tool = 'wand') {
  CE = {M, a0: new Uint8ClampedArray(M.a), hist: [], tool, size: 26, drag: null, path: null};
  let z = $('#cuted'); if (!z) { z = document.createElement('div'); z.id = 'cuted'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', 'Ritocca lo scontorno'); document.body.appendChild(z); }
  drawCutEditor();
}
function drawCutEditor() {
  const z = $('#cuted'); if (!z || !CE) return;
  const T = [['lasso', 'lasso', 'Contorna', 'Disegna con il dito tutto intorno al capo: tolgo quello che resta fuori'], ['wand', 'spark', 'Bacchetta', 'Tocca una zona di sfondo: la tolgo insieme ai colori simili vicini'], ['erase', 'cut', 'Gomma', 'Passa il dito su quello che vuoi cancellare'], ['restore', 'edit', 'Ripristina', 'Passa il dito sulle parti del capo da rimettere']];
  const t = T.find(x => x[0] === CE.tool);
  z.innerHTML = `<div class="cp-top"><button class="btn ghost" data-act="ceCancel">Annulla</button><b>Ritocca</b><button class="btn pri" data-act="ceDone">Fatto</button></div>
  <p class="ce-hint">${esc(t[3])}</p>
  <div class="ce-stage"><canvas id="ceCv" width="${CE.M.w}" height="${CE.M.h}"></canvas></div>
  <div class="ce-tools"><div class="cp-seg">${T.map(([k, i, l]) => `<button class="cp-l ${CE.tool === k ? 'on' : ''}" data-act="ceTool" data-v="${k}" aria-pressed="${CE.tool === k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>
  <button class="cp-l cp-acc" data-act="ceTrim" title="Assottiglia il bordo di 1 pixel per togliere l'alone">${ic('trim')}<span>Bordo</span></button><button class="cp-l cp-acc" data-act="ceUndo" ${CE.hist.length ? '' : 'disabled'}>${ic('left')}<span>Indietro</span></button></div>
  <details class="ce-tips"><summary>Consigli per uno scontorno automatico perfetto</summary>${cutTips()}</details>
  ${CE.tool === 'erase' || CE.tool === 'restore' ? `<label class="ce-size"><span class="muted sm">Pennello</span><input type="range" min="8" max="70" value="${CE.size}" data-ce="size" aria-label="Dimensione pennello"></label>` : ''}`;
  ceBind(); ceRender();
}
function ceRender() {
  const cv = $('#ceCv'); if (!cv || !CE) return;
  const {w, h, a, px} = CE.M, id = new ImageData(new Uint8ClampedArray(px), w, h);
  for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = a[i];
  const g = cv.getContext('2d'); g.putImageData(id, 0, 0);
  if (CE.path && CE.path.length > 1) { g.save(); g.lineWidth = Math.max(2, w / 160); g.strokeStyle = '#D9643A'; g.setLineDash([g.lineWidth * 3, g.lineWidth * 2]); g.beginPath(); CE.path.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.restore(); }
}
function ceBind() {
  const cv = $('#ceCv'); if (!cv) return;
  const pt = ev => { const r = cv.getBoundingClientRect(); return {x: (ev.clientX - r.left) * CE.M.w / r.width, y: (ev.clientY - r.top) * CE.M.h / r.height, k: CE.M.w / r.width}; };
  const paint = (p, prev) => { const {w, h, a} = CE.M, rad = CE.size / 2 * p.k, v = CE.tool === 'erase' ? 0 : 255;
    const steps = prev ? Math.max(1, Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / (rad / 2))) : 1;
    for (let s = 1; s <= steps; s++) { const cx = prev ? prev.x + (p.x - prev.x) * s / steps : p.x, cy = prev ? prev.y + (p.y - prev.y) * s / steps : p.y;
      for (let y = Math.max(0, Math.floor(cy - rad)); y <= Math.min(h - 1, Math.ceil(cy + rad)); y++) for (let x = Math.max(0, Math.floor(cx - rad)); x <= Math.min(w - 1, Math.ceil(cx + rad)); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) a[y * w + x] = v; }
    requestAnimationFrame(ceRender); };
  cv.addEventListener('pointerdown', ev => { ev.preventDefault(); cv.setPointerCapture(ev.pointerId); CE.hist.push(new Uint8ClampedArray(CE.M.a)); if (CE.hist.length > 20) CE.hist.shift(); const p = pt(ev); CE.drag = p;
    if (CE.tool === 'lasso') { CE.path = [p]; ceRender(); } else if (CE.tool === 'wand') ceWand(p); else paint(p); });
  cv.addEventListener('pointermove', ev => { if (!CE || !CE.drag || CE.tool === 'wand') return; const p = pt(ev);
    if (CE.tool === 'lasso') { const l = CE.path[CE.path.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 2) { CE.path.push(p); requestAnimationFrame(ceRender); } return; }
    paint(p, CE.drag); CE.drag = p; });
  const up = () => { if (!CE) return; if (CE.tool === 'lasso' && CE.path) { if (CE.path.length > 8) ceLasso(CE.path); else { CE.hist.pop(); toast('Disegna tutto intorno al capo, senza staccare il dito'); } CE.path = null; ceRender(); }
    CE.drag = null; const u = $('#cuted [data-act=ceUndo]'); if (u) u.disabled = !CE.hist.length; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function ceLasso(path) {
  const {w, h, a} = CE.M, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.beginPath(); path.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fillStyle = '#000'; g.fill();
  g.lineWidth = 1.5; g.strokeStyle = '#000'; g.stroke();
  const m = g.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) { const k = m[i * 4 + 3]; if (k < 255) a[i] = Math.round(a[i] * k / 255); }
}
function ceTrimEdge() {
  const {w, h, a} = CE.M, b = new Uint8ClampedArray(a);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!a[i]) continue;
    if ((x > 0 && !a[i - 1]) || (x < w - 1 && !a[i + 1]) || (y > 0 && !a[i - w]) || (y < h - 1 && !a[i + w]) || x === 0 || y === 0 || x === w - 1 || y === h - 1) b[i] = a[i] > 160 ? 110 : 0; }
  CE.M.a = b;
}
const cutTips = () => `<ul class="tips">
  <li><b>Un fondo solo, liscio e di un colore</b>: pavimento, lenzuolo o muro. Evita muro e pavimento insieme nella stessa foto.</li>
  <li><b>Contrasto</b>: capo scuro su fondo chiaro, capo chiaro su fondo scuro. Per i capi bianchi usa un fondo colorato.</li>
  <li><b>Dall'alto</b>: stendi il capo a terra o sul letto e scatta in verticale sopra di lui. Per le scarpe va benissimo il pavimento.</li>
  <li><b>Luce morbida</b>: vicino a una finestra, senza flash e senza sole diretto, così non ci sono ombre nette.</li>
  <li><b>Spazio intorno</b>: il capo non deve toccare i bordi della foto.</li>
  <li><b>Ben disteso</b>: maniche e gambe aperte, lacci dentro le scarpe, niente oggetti vicino.</li>
  <li>Se resta qualcosa: prova <b>Delicata</b> o <b>Forte</b>, poi <b>Ritocca a mano</b>.</li></ul>`;
function cutCheck(M) {
  const {w, h, a} = M; let edge = 0, tot = 0;
  for (let x = 0; x < w; x++) { tot += 2; if (a[x] > 40) edge++; if (a[(h - 1) * w + x] > 40) edge++; }
  for (let y = 0; y < h; y++) { tot += 2; if (a[y * w] > 40) edge++; if (a[y * w + w - 1] > 40) edge++; }
  return edge / tot > .12 ? 'Il capo tocca i bordi della foto: la prossima volta lascia un po\' di spazio intorno. Ora puoi usare Contorna in Ritocca a mano.' : '';
}
function ceWand(p) {
  const {w, h, a, px} = CE.M, sx = Math.round(p.x), sy = Math.round(p.y); if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
  const s0 = (sy * w + sx) * 4, seed = [px[s0], px[s0 + 1], px[s0 + 2]];
  const dd = (o, c) => { const r = px[o] - c[0], g = px[o + 1] - c[1], b = px[o + 2] - c[2]; return Math.sqrt(2 * r * r + 4 * g * g + 3 * b * b) / 3; };
  const seen = new Uint8Array(w * h), q = new Int32Array(w * h); let qh = 0, qt = 0; q[qt++] = sy * w + sx; seen[sy * w + sx] = 1;
  while (qh < qt) { const p2 = q[qh++], x = p2 % w, y = (p2 / w) | 0; a[p2] = 0;
    for (const m of [x > 0 ? p2 - 1 : -1, x < w - 1 ? p2 + 1 : -1, y > 0 ? p2 - w : -1, y < h - 1 ? p2 + w : -1]) {
      if (m < 0 || seen[m]) continue; seen[m] = 1;
      if (dd(m * 4, [px[p2 * 4], px[p2 * 4 + 1], px[p2 * 4 + 2]]) < 10 && dd(m * 4, seed) < 34) q[qt++] = m; } }
  /* ammorbidisco il bordo della zona tolta */
  for (let i = 0; i < qt; i++) { const p2 = q[i], x = p2 % w, y = (p2 / w) | 0; for (const m of [x > 0 ? p2 - 1 : -1, x < w - 1 ? p2 + 1 : -1, y > 0 ? p2 - w : -1, y < h - 1 ? p2 + w : -1]) if (m >= 0 && a[m] === 255 && !seen[m]) a[m] = 150; }
  ceRender();
}
async function runCut() {
  F.orig = F.orig || F.src || F.photo; if (!F.cut) F.before = F.photo;
  F.cutBusy = true; reSheet();
  try { F.mask = await cutMask(F.orig, F.cutLv ?? 1); F.photo = encodeCut(F.mask); F.cut = true; F.cutFail = false; const tip = cutCheck(F.mask); if (tip) toast(tip); }
  catch (e) { F.cutFail = true; toast(e.message === 'nobg' ? 'Sfondo troppo vario: contorna il capo a mano' : e.message === 'allbg' ? 'Il capo si confonde con lo sfondo: contorna il capo a mano' : 'Non riesco a scontornare questa foto: contornala a mano'); }
  if (F) { F.cutBusy = false; reSheet(); }
}
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && CE) { ev.stopImmediatePropagation(); A.ceCancel(); } }, true);

/* modulo capo */
let F = null;
function shForm(item, fromWish) {
  F = item ? {...item, seasons: [...(item.seasons || [])], groups: [...(item.groups || [])], tags: [...(item.tags || [])], note: item.note || '', tmin: item.tmin ?? '', tmax: item.tmax ?? ''} : {id: null, name: '', cat: 'vestiti', sub: 'tshirt', color: 'nero', seasons: [], tags: [], note: '', tmin: '', tmax: '', groups: UI.cat.startsWith('u:') && ucat(UI.cat.slice(2)) ? [UI.cat.slice(2)] : [], brand: '', price: '', bought: today(), second: false, photo: null};
  F.fromWish = fromWish || null; F.busy = false; F.aiNote = '';
  openSheet(() => `${shTop(F.id ? 'Modifica capo' : 'Nuovo capo')}<div class="gap16">
  <label class="drop ${F.cut ? 'cut' : ''}" style="aspect-ratio:16/10">${F.cutBusy ? '<span class="cutwork"><i class="spin"></i>Tolgo lo sfondo…</span>' : ''}${F.photo ? `<img src="${esc(F.photo)}" alt="">` : `${ic('cam')}<b>Aggiungi una foto</b><span class="muted sm">${aiOn() ? "L'AI riconosce tipo, colore e stagione" : 'Facoltativa: senza foto usiamo un disegno'}</span>`}<input type="file" accept="image/*" data-file="item"></label>
  ${F.photo ? `<div class="cutbar"><div class="row" style="gap:8px"><button class="btn" data-act="fCut" ${F.cutBusy ? 'disabled' : ''}>${ic('cut')}${F.cut ? 'Rifai' : 'Rimuovi sfondo'}</button><button class="btn" data-act="fCutEdit" ${F.cutBusy ? 'disabled' : ''}>${ic('edit')}Ritocca a mano</button>${F.cut ? `<button class="btn ghost" data-act="fCutUndo">Annulla</button>` : ''}</div>
  ${F.cut ? `<div class="row" style="gap:8px;align-items:center"><span class="muted sm">Sensibilità</span><div class="chips">${chipsHtml([['0', 'Delicata'], ['1', 'Media'], ['2', 'Forte']], String(F.cutLv ?? 1), 'fCutLv')}</div></div>` : `<p class="muted xs" style="margin:0">Avviene tutto sul tuo dispositivo. Se il risultato non ti convince, con Ritocca a mano puoi contornare il capo con il dito.</p>`}
  <details class="ce-tips in-form" ${F.cutFail ? 'open' : ''}><summary>Come fotografare per uno scontorno automatico perfetto</summary>${cutTips()}</details></div>` : ''}
  ${F.busy ? `<span class="aiwork"><i class="spin"></i>L'AI sta guardando il capo…</span>` : F.aiNote ? `<span class="aiwork">${ic('spark')}${esc(F.aiNote)}</span>` : ''}
  <label class="f"><span>Nome</span><input type="text" data-f="name" value="${esc(F.name)}" placeholder="Es. Camicia di lino"></label>
  <div class="gap8"><p class="over">Categoria</p><div class="chips">${chipsHtml(Object.entries(CATS), F.cat, 'fCat')}</div><div class="chips wrap">${chipsHtml(SUBS[F.cat], F.sub, 'fSub')}</div></div>
  <div class="gap8"><p class="over">Le tue categorie</p>${ucats().length ? `<div class="chips wrap">${ucats().map(c => `<button class="chip ${F.groups.includes(c.id) ? 'on' : ''}" data-act="fGrp" data-v="${c.id}">${esc(c.n)}</button>`).join('')}</div>` : `<p class="muted sm" style="margin:0">Crea categorie tue, come Palestra o Costumi: un capo può stare in più di una.</p>`}
  <div class="row" style="flex-wrap:nowrap"><input type="text" id="fNewCat" maxlength="24" placeholder="Nuova categoria, es. Palestra" aria-label="Nuova categoria"><button class="btn" data-act="fAddGrp">${ic('plus')}Crea</button></div></div>
  <div class="gap8"><p class="over">Etichette</p><div class="chips wrap">${[...new Set([...allTags(), ...F.tags, ...(allTags().length < 5 ? TAG_SUG : [])])].map(t => `<button class="chip ${F.tags.includes(t) ? 'on' : ''}" data-act="fTag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>
  <div class="row" style="flex-wrap:nowrap"><input type="text" id="fNewTag" maxlength="20" placeholder="Nuova etichetta, es. vita alta" aria-label="Nuova etichetta"><button class="btn" data-act="fAddTag">${ic('plus')}Aggiungi</button></div></div>
  <label class="f"><span>Note personali</span><textarea data-f="note" rows="3" maxlength="300" placeholder="Es. Non usare sopra i 30°, copre i fianchi, lavare a 30°">${esc(F.note)}</textarea></label>
  <div class="gap8"><p class="over">Temperature adatte · facoltativo</p><div class="two"><label class="f"><span>Da (°C)</span><input type="number" inputmode="numeric" data-f="tmin" value="${esc(F.tmin)}" placeholder="es. 5"></label><label class="f"><span>A (°C)</span><input type="number" inputmode="numeric" data-f="tmax" value="${esc(F.tmax)}" placeholder="es. 28"></label></div><p class="muted xs" style="margin:0">Fuori da queste temperature Dress me e lo stylist non lo propongono.</p></div>
  <label class="f"><span>Da lavare ogni quanti utilizzi · facoltativo</span><input type="number" inputmode="numeric" min="1" max="30" data-f="washEvery" value="${esc(F.washEvery ?? '')}" placeholder="Es. 1 per le t-shirt, 5 per i jeans"></label>
  <div class="gap8"><p class="over">Colore · ${esc(F.color)}${armo() ? ` <span style="text-transform:none;letter-spacing:0;font-weight:500">· il puntino indica i tuoi colori</span>` : ''}</p><div class="row">${COLORS.map(([n, h]) => `<button class="sw ${F.color === n ? 'on' : ''} ${armo() && armo().top.includes(n) ? 'mine' : ''}" style="background:${h}" data-act="fCol" data-v="${n}" aria-label="${n}${armo() && armo().top.includes(n) ? ', nei tuoi colori' : ''}"></button>`).join('')}</div></div>
  <div class="gap8"><p class="over">Stagioni</p><div class="chips wrap">${SEASONS.map(s => `<button class="chip ${F.seasons.includes(s) ? 'on' : ''}" data-act="fSea" data-v="${s}">${s}</button>`).join('')}</div></div>
  <div class="two"><label class="f"><span>Marca</span><input type="text" data-f="brand" value="${esc(F.brand)}"></label><label class="f"><span>Prezzo (€)</span><input type="number" inputmode="decimal" data-f="price" value="${esc(F.price)}"></label></div>
  <div class="two"><label class="f"><span>Data d'acquisto</span><input type="date" data-f="bought" value="${esc(F.bought)}"></label><div class="f"><span style="display:block;margin-bottom:6px;font-size:13px;font-weight:600">Provenienza</span><div class="chips">${chipsHtml([['0', 'Nuovo'], ['1', '2ª mano']], F.second ? '1' : '0', 'fSec')}</div></div></div>
  <button class="btn pri full" data-act="saveItem">${F.id ? 'Salva modifiche' : 'Aggiungi all\'armadio'}</button></div>`);
}
async function analyze(image) {
  F.busy = true; reSheet();
  try {
    const r = await api('POST', '/api/ai/item-photo', {image});
    if (!F) return;
    if (r.name && !F.name) F.name = r.name;
    if (r.sub && SUBL[r.sub]) { F.sub = r.sub; F.cat = catOf(r.sub); }
    if (r.color && HEX[r.color]) F.color = r.color;
    if (Array.isArray(r.seasons)) F.seasons = r.seasons.filter(s => SEASONS.includes(s));
    if (r.brand && !F.brand) F.brand = r.brand;
    F.aiNote = 'Compilato dall\'AI: controlla e correggi se serve';
  } catch (e) { aiErr(e); }
  if (F) { F.busy = false; reSheet(); }
}

/* scheda outfit */
function shOutfit(id) { DELC = null; openSheet(() => { const o = S.outfits.find(x => x.id === id); if (!o) return shTop('Outfit eliminato');
  return `${shTop(esc(o.name), esc([(OCC.find(x => x[0] === o.occ) || [, ''])[1], o.lookbook].filter(Boolean).join(' · ')))}${collage(o.items)}
  <div class="grid" style="margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${o.items.map(itemById).filter(Boolean).map(i => tileItem(i)).join('')}</div>
  <div class="row" style="margin-top:16px;flex-wrap:nowrap"><input type="date" id="odate" value="${today()}" aria-label="Data"><button class="btn pri" data-act="planOutfit" data-id="${o.id}">Pianifica</button></div>
  <div class="row" style="margin-top:12px"><button class="btn" data-act="wearOutfit" data-id="${o.id}">${ic('check')}Indossato oggi</button><button class="btn" data-act="editOutfit" data-id="${o.id}">${ic('edit')}Modifica</button><button class="btn danger" data-act="delOutfit" data-id="${o.id}">${ic('trash')}${DELC === o.id ? 'Conferma' : 'Elimina'}</button></div>`; }); }

/* creatore outfit */
let MK = null;
/* compositore outfit: righe da scorrere come un camerino */
const CROWS = {
  outer: {l: 'Capospalla', f: i => slot(i.sub) === 'outer', opt: true},
  top: {l: 'Sopra', f: i => slot(i.sub) === 'top' && i.sub !== 'abiti'},
  dress: {l: 'Abiti', f: i => i.sub === 'abiti'},
  bottom: {l: 'Sotto', f: i => slot(i.sub) === 'bottom'},
  shoes: {l: 'Scarpe', f: i => slot(i.sub) === 'shoes'},
  acc: {l: 'Accessori', f: i => slot(i.sub) === 'acc' && i.sub !== 'profumi', opt: true},
  top2: {l: 'Secondo strato', f: i => (slot(i.sub) === 'top' && i.sub !== 'abiti') || slot(i.sub) === 'outer', opt: true},
  top3: {l: 'Terzo strato', f: i => (slot(i.sub) === 'top' && i.sub !== 'abiti') || slot(i.sub) === 'outer', opt: true}
};
const LAYER_PREF = ['maglioni', 'camicie', 'giacche'];
const CLAY = {2: ['dress', 'shoes'], 3: ['top', 'bottom', 'shoes'], 4: ['outer', 'top', 'bottom', 'shoes']};
let CP = null;
const cpRows = () => { const b = [...CLAY[CP.lay]], k = b.includes('top') ? b.indexOf('top') : b.indexOf('dress'); b.splice(k, 0, ...['top3', 'top2'].slice(2 - (CP.layers || 0))); return [...b, ...(CP.acc ? ['acc'] : [])]; };
const cpList = r => S.items.filter(i => CROWS[r].f(i) && (!CP.f.sea || effSeasons(i).includes(CP.f.sea)) && (!CP.f.clean || !isDirty(i) || Object.values(CP.sel).includes(i.id)) && (!CP.f.cat || inUcat(i, CP.f.cat)));
function openComposer(o, date) {
  const its = o ? o.items.map(itemById).filter(Boolean) : [];
  const sel = {}, used = new Set();
  const lay = its.some(i => i.sub === 'abiti') ? 2 : its.some(i => slot(i.sub) === 'outer') ? 4 : 3;
  CP = {o: o || null, date: date || null, lay, acc: its.some(i => CROWS.acc.f(i)), sel, pin: {}, f: {sea: '', clean: true, cat: ''}, fopen: false, extra: []};
  for (const r of Object.keys(CROWS)) { const it = its.find(i => CROWS[r].f(i) && !used.has(i.id)); if (it) { sel[r] = it.id; used.add(it.id); } }
  CP.extra = its.filter(i => !used.has(i.id)).map(i => i.id);
  CP.layers = sel.top3 ? 2 : sel.top2 ? 1 : 0;
  if (!o) cpShuffle(true);
  let z = $('#composer'); if (!z) { z = document.createElement('div'); z.id = 'composer'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', 'Crea outfit'); document.body.appendChild(z); }
  drawComposer();
}
function drawComposer() {
  const z = $('#composer'); if (!z || !CP) return;
  const rows = cpRows(), lays = [[2, 'Abito e scarpe'], [3, 'Sopra, sotto e scarpe'], [4, 'Con capospalla']];
  const nf = (CP.f.sea ? 1 : 0) + (CP.f.cat ? 1 : 0) + (CP.f.clean ? 0 : 1);
  z.innerHTML = `<div class="cp-top"><button class="zb2" data-act="cpClose" aria-label="Chiudi">${ic('x')}</button><div class="cp-tt"><b>${CP.o ? 'Modifica outfit' : 'Crea outfit'}</b><span class="xs muted">${Object.values(CP.sel).filter(Boolean).length + (CP.extra || []).length} capi nel look</span></div><span style="width:44px"></span></div>
  <div class="cp-bar"><button class="cp-f ${nf || CP.fopen ? 'on' : ''}" data-act="cpFilter" aria-expanded="${CP.fopen}" aria-label="Filtri">${ic('filter')}${nf ? `<span>${nf}</span>` : ''}</button><span class="muted xs">Scorri ogni riga · ${ic('pin')} blocca un capo</span><button class="btn pri" data-act="cpSave">Salva</button></div>
  ${CP.fopen ? `<div class="cp-fp"><div class="chips">${chipsHtml([['', 'Tutte le stagioni'], ...SEASONS.map(x => [x, x])], CP.f.sea, 'cpSea')}</div>
    ${ucats().length ? `<div class="chips">${chipsHtml([['', 'Tutte le categorie'], ...ucats().map(c => [c.id, c.n])], CP.f.cat, 'cpCat')}</div>` : ''}
    <div class="chips"><button class="chip ${CP.f.clean ? 'on' : ''}" data-act="cpClean">Nascondi i capi da lavare</button></div></div>` : ''}
  <div class="cp-rows">${rows.map(r => { const list = cpList(r), R = CROWS[r];
    const cards = [...(R.opt ? [`<div class="cpit none ${!CP.sel[r] ? 'cur' : ''}" data-id=""><div class="cpph"><span>Senza ${R.l.toLowerCase()}</span></div></div>`] : []),
      ...list.map(i => `<div class="cpit ${CP.sel[r] === i.id ? 'cur' : ''}" data-id="${i.id}"><button class="cpph" style="--tint:${HEX[i.color] || 'transparent'}" data-act="cpTap" data-r="${r}" data-id="${i.id}" aria-label="${esc(i.name)}">${pic(i)}${isDirty(i) ? `<span class="wbadge">${ic('wash')}</span>` : ''}</button><button class="cppin ${CP.pin[r] && CP.sel[r] === i.id ? 'on' : ''}" data-act="cpPin" data-r="${r}" aria-label="${CP.pin[r] ? 'Sblocca' : 'Blocca'} ${esc(i.name)}">${ic('pin')}</button><span class="cpnm">${esc(i.name)}</span></div>`)];
    const lab = (r === 'top' || r === 'dress') && CP.layers ? (r === 'top' ? 'Sopra · base' : 'Abito · base') : R.l;
    const ctl = (r === 'top' || r === 'dress') && (CP.layers || 0) < 2 ? `<button class="cpadd" data-act="cpLayer">${ic('plus')}strato</button>` : (r === 'top2' && CP.layers === 1) || r === 'top3' ? `<button class="cpadd" data-act="cpLayerDel" aria-label="Togli questo strato">${ic('x')}</button>` : '';
    return `<section class="cprow" data-r="${r}"><span class="cplab"><i style="background:${({top: '#4F7DF0', top2: '#8B5CF6', top3: '#E2457E', dress: '#E2457E', bottom: '#3FB37A', shoes: '#8B5E3C', outer: '#E0A22A', acc: '#F0643A'})[r] || 'var(--clay)'}"></i>${lab}${ctl}</span>${list.length || R.opt ? `<div class="cpcar" data-r="${r}">${cards.join('')}</div>` : `<div class="cpempty">Nessun capo qui${nf ? ' con questi filtri' : ''}${r === 'dress' ? ': prova la vista con 3 righe' : ''}.</div>`}</section>`; }).join('')}</div>
  <div class="cp-dock"><div class="cp-seg" role="group" aria-label="Righe">${[[2, 'Abito', 'abiti', 'Abito e scarpe'], [3, 'Base', 'tshirt', 'Sopra, sotto e scarpe'], [4, 'Strati', 'giacche', 'Con capospalla']].map(([n, l, sub, t]) => `<button class="cp-l ${CP.lay === n ? 'on' : ''}" data-act="cpLay" data-v="${n}" aria-pressed="${CP.lay === n}" title="${t}">${miniSil(sub)}<span>${l}</span></button>`).join('')}</div><button class="cp-l cp-acc ${CP.acc ? 'on' : ''}" data-act="cpAcc" aria-pressed="${CP.acc}" title="Aggiungi la riga degli accessori">${miniSil('borse')}<span>Accessori</span></button><button class="cp-mix" data-act="cpDice">${ic('shuffle')}<span>Mescola</span></button></div>`;
  z.querySelectorAll('.cpcar').forEach(car => { const cur = car.querySelector('.cpit.cur') || car.querySelector('.cpit'); if (cur) { car.scrollLeft = cur.offsetLeft - (car.clientWidth - cur.offsetWidth) / 2; if (!cur.classList.contains('cur')) cpPick(car); }
    let tm; car.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => cpPick(car), 90); }, {passive: true}); });
}
const miniSil = sub => `<svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true"><path d="${SH[sub]}" fill="currentColor"/></svg>`;
const layGlyph = n => { const h = 16 / n; let r = ''; for (let k = 0; k < n; k++) r += `<rect x="3" y="${4 + k * h + .8}" width="18" height="${h - 1.6}" rx="1.5"/>`; return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${r}</svg>`; };
function cpPick(car) {
  const mid = car.scrollLeft + car.clientWidth / 2; let best = null, bd = 1e9;
  car.querySelectorAll('.cpit').forEach(el => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = el; } });
  if (!best) return; const r = car.dataset.r, id = best.dataset.id || null;
  if (CP.sel[r] !== id && CP.pin[r]) CP.pin[r] = false;
  CP.sel[r] = id; car.querySelectorAll('.cpit').forEach(el => el.classList.toggle('cur', el === best));
  car.querySelectorAll('.cppin').forEach(b => b.classList.toggle('on', !!CP.pin[r] && b.closest('.cpit') === best));
}
function cpScrollTo(r, id, smooth = true) {
  const car = $(`#composer .cpcar[data-r="${r}"]`); if (!car) return;
  const el = [...car.querySelectorAll('.cpit')].find(x => (x.dataset.id || null) === (id || null)); if (!el) return;
  car.scrollTo({left: el.offsetLeft - (car.clientWidth - el.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto'});
  car.querySelectorAll('.cpit').forEach(x => x.classList.toggle('cur', x === el));
}
function cpShuffle(silent) {
  const rows = cpRows(), lock = rows.filter(r => CP.pin[r] && CP.sel[r]).map(r => itemById(CP.sel[r]))[0];
  const sug = dressMe(TODAY.occ || 'casual', W(), lock, TODAY.style, CP.f.sea || TODAY.sea).map(itemById).filter(Boolean);
  for (const r of rows) {
    if (CP.pin[r] && (CP.sel[r] || CROWS[r].opt)) continue;
    const list = cpList(r); if (!list.length) { CP.sel[r] = null; continue; }
    if (r === 'top2' || r === 'top3') {
      const taken = new Set(rows.filter(x => x !== r).map(x => CP.sel[x]));
      const pool = list.filter(i => !taken.has(i.id)), pref = pool.filter(i => LAYER_PREF.includes(i.sub) && (r === 'top3' ? slot(i.sub) === 'outer' || i.sub === 'giacche' : true));
      const use = pref.length ? pref : pool; CP.sel[r] = use.length ? use[Math.floor(Math.random() * use.length)].id : null;
      if (!silent) cpScrollTo(r, CP.sel[r]); continue;
    }
    const base = r === 'top' && CP.layers ? list.filter(i => ['tshirt', 'body', 'camicie'].includes(i.sub)) : [];
    const s = base.length ? base[Math.floor(Math.random() * base.length)] : Math.random() < .3 ? null : sug.find(i => CROWS[r].f(i) && list.includes(i));
    const others = list.filter(i => i.id !== CP.sel[r]);
    CP.sel[r] = CROWS[r].opt ? (s ? s.id : r === 'acc' && others.length && Math.random() < .5 ? others[Math.floor(Math.random() * others.length)].id : r === 'outer' && Number(W().temp) < 17 && others.length ? others[Math.floor(Math.random() * others.length)].id : null) : (s || others[Math.floor(Math.random() * others.length)] || list[0]).id;
    if (!silent) cpScrollTo(r, CP.sel[r]);
  }
}
function closeComposer() { const z = $('#composer'); if (z) z.remove(); CP = null; }
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && CP && !$('#zoom')) { ev.stopImmediatePropagation(); closeComposer(); } }, true);
function shMaker(o, date) { openComposer(o, date); }
function shMakerDetails(o, date, items) {
  MK = o ? {id: o.id, items: [...items], name: o.name, occ: o.occ || 'casual', lookbook: o.lookbook || '', date: date || null, cat: 'vestiti', created: o.created, style: o.style, season: o.season} : {id: null, items: [...items], name: '', occ: TODAY.occ || 'casual', lookbook: '', date: date || null, cat: 'vestiti'};
  const lbs = [...new Set(S.outfits.map(x => x.lookbook).filter(Boolean))];
  openSheet(() => `${shTop(MK.id ? 'Modifica outfit' : 'Crea outfit', MK.date ? 'Per ' + esc(fmtDay(MK.date)) : '')}<div class="gap16">
  ${collage(MK.items)}
  <label class="f"><span>Nome</span><input type="text" data-mk="name" value="${esc(MK.name)}" placeholder="${esc(outfitName(MK.items))}"></label>
  <div class="gap8"><p class="over">Occasione</p><div class="chips">${chipsHtml(OCC, MK.occ, 'mkOcc')}</div></div>
  <label class="f"><span>Lookbook</span><input type="text" data-mk="lookbook" value="${esc(MK.lookbook)}" list="lbs" placeholder="Es. Lavoro, Weekend, Viaggio a Lisbona"><datalist id="lbs">${lbs.map(l => `<option value="${esc(l)}">`).join('')}</datalist></label>
  <button class="btn full" data-act="mkBack">${ic('left')}Cambia i capi</button>
  <button class="btn pri full" data-act="saveOutfit" ${MK.items.length ? '' : 'disabled'}>Salva outfit${MK.date ? ' e pianifica' : ''}</button></div>`);
}

/* suggerimenti: Dress me e stylist AI */
const wxSG = () => { const w = wxFor(SG.date); return SG.tdelta ? {...w, temp: Math.round(Number(w.temp) + SG.tdelta)} : w; };
const lookKeep = () => { if (DLP && DLP.mode === 'add') { const l = val('#lkLab'), t = val('#lkTime'); if (l !== '' || $('#lkLab')) DLP.label = l.trim().slice(0, 24); DLP.time = t; } };
let SG = null, dictOn = false;
function shSuggest(o = {}) {
  SG = {occ: o.occ || TODAY.occ || 'casual', style: o.style ?? TODAY.style ?? '', sea: o.sea ?? TODAY.sea ?? '', tdelta: DLP && DLP.mode === 'add' && /sera|cena|notte|aperitivo/i.test(DLP.label || '') || (DLP && DLP.time >= '19') ? -4 : 0, ids: o.ids || null, why: '', name: '', ai: !!o.ai, lock: o.lock || null, note: '', busy: false, date: o.date || null};
  if (!SG.ids && !SG.ai) SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea);
  openSheet(() => { const w = wxSG();
    return `${shTop(SG.ai ? 'Stylist AI' : 'Dress me', `${esc(w.temp)}° · ${esc((COND.find(c => c[0] === w.cond) || COND[1])[1])}${SG.lock ? ' · con ' + esc((itemById(SG.lock) || {}).name || '') : ''}`)}<div class="gap16">
    <div class="gap8"><p class="over">Occasione</p><div class="chips">${chipsHtml(OCC, SG.occ, 'sgOcc')}</div><p class="over">Stile che vuoi ottenere</p><div class="chips">${styleChips(SG.style, 'sgStyle')}</div><p class="over">Stagione${SG.sea ? ` · <span style="text-transform:none;letter-spacing:0;font-weight:500">outfit per ${seaArt(SG.sea)}, senza guardare il meteo</span>` : ''}</p><div class="chips">${seaChips(SG.sea, 'sgSea')}</div></div>
    ${SG.ai ? (aiOn() ? `<label class="f"><span>Dettagli (facoltativo)</span><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><textarea id="sgNote" data-sg="note" placeholder="Es. aperitivo all'aperto, voglio qualcosa di rilassato ma curato">${esc(SG.note)}</textarea>${dict ? `<button class="btn ib mic ${dictOn ? 'on' : ''}" data-act="mic" aria-label="Detta">${ic('mic')}</button>` : ''}</div></label>
      <button class="btn ai full" data-act="sgAsk" ${SG.busy ? 'disabled' : ''}>${SG.busy ? '<i class="spin"></i>Sto componendo…' : ic('spark') + (SG.ids ? 'Proponine un altro' : 'Proponi un outfit')}</button>`
      : `<p class="note">L'AI non è attiva su questo server: uso gli abbinamenti automatici.</p>`) : ''}
    ${SG.ids ? `${SG.name ? `<h3>${esc(SG.name)}</h3>` : ''}${collage(SG.ids)}${accPanel(SG.ids, 'accS', SG)}${SG.why ? `<p class="aiout">${esc(SG.why)}</p>` : ''}${styleAdvice(SG.ids, SG.style)}
      <div class="row">${!SG.ai || !aiOn() ? `<button class="btn" data-act="sgShuffle">${ic('shuffle')}Mescola</button>` : ''}<button class="btn" data-act="sgSave">Salva outfit</button><button class="btn pri" data-act="sgPlan">${SG.date ? 'Pianifica per ' + esc(fmtDay(SG.date, {day: 'numeric', month: 'short'})) : 'Lo metto oggi'}</button></div>` : ''}</div>`; });
  if (SG.ai && !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), null, SG.style, SG.sea); reSheet(); }
}
async function stylistAsk() {
  if (!S.items.length) return toast('Aggiungi prima qualche capo');
  SG.busy = true; reSheet();
  const w = wxSG();
  try {
    const r = await api('POST', '/api/ai/stylist', {occ: SG.occ, style: SG.style || undefined, season: SG.sea || undefined, weather: {temp: Number(w.temp) || 0, cond: String(w.cond || ''), city: w.city || undefined, rain: w.rain || undefined},
      when: SG.date && SG.date !== today() ? fmtDay(SG.date) : undefined, note: SG.note || undefined, exclude: SG.ids || undefined});
    Object.assign(SG, {ids: r.items.filter(id => itemById(id)), name: r.name, why: r.why});
  } catch (e) { aiErr(e); }
  SG.busy = false; reSheet();
}

/* meteo, giorno, wishlist, viaggio */
let WS = {res: null, busy: false};
function shWeather() { const w = {...W()}; WS = {res: null, busy: false}; openSheet(() => `${shTop('Meteo')}<div class="gap16">
  ${CONFIG.weather ? `<div class="gap8"><p class="over">Meteo automatico</p>${W().loc ? `<p class="sm">Città attuale: <b>${esc(W().city)}</b>${W().auto === false ? ' (in pausa: stai usando il meteo manuale)' : ''}</p><button class="btn pri" data-act="wRefresh">${W().auto === false ? 'Torna al meteo automatico' : 'Aggiorna ora'}</button>` : ''}
   <div class="row" style="flex-wrap:nowrap"><input type="search" id="wQ" placeholder="Cerca la tua città" aria-label="Città"><button class="btn ib" data-act="wGeo" aria-label="Usa la mia posizione">${ic('target')}</button><button class="btn" data-act="wFind" ${WS.busy ? 'disabled' : ''}>${WS.busy ? '<i class="spin"></i>' : ic('search')}</button></div>
   ${WS.res ? (WS.res.length ? WS.res.map((r, k) => `<button class="res" data-act="wLoc" data-k="${k}">${esc(r.label)}</button>`).join('') : '<p class="muted sm">Nessuna città trovata.</p>') : ''}</div>
   <p class="over" style="padding-top:8px">Oppure inseriscilo a mano</p>` : `<p class="muted sm">Inseriscilo tu: gli abbinamenti si adattano a temperatura e pioggia.</p>`}
  <div class="two"><label class="f"><span>Temperatura (°C)</span><input type="number" id="wT" value="${esc(w.temp)}"></label><label class="f"><span>Città</span><input type="text" id="wC" value="${esc(w.city)}"></label></div>
  <div class="chips">${COND.map(([v, l, i]) => `<button class="chip ${w.cond === v ? 'on' : ''}" data-act="wCond" data-v="${v}">${l}</button>`).join('')}</div>
  <button class="btn ${CONFIG.weather ? '' : 'pri'} full" data-act="wSave">Usa questi valori</button></div>`); SHEET.w = w; }

let DAY = null;
function shDay(d) { DAY = d; if (DLP && DLP.d !== d) DLP = null; DELC = null; openSheet(() => { const p = S.plans[d], L = looksOf(d), n = L.length;
  const fw = wxFor(d), hasF = d === today() ? !!W().at : !!fw.fc, pick = !n || (DLP && (DLP.mode === 'add' || DLP.mode === 'change'));
  const labChips = cur => chipsHtml([['Mattina', 'Mattina'], ['Pomeriggio', 'Pomeriggio'], ['Sera', 'Sera'], ['Palestra', 'Palestra'], ['Cena', 'Cena']], cur, 'lookLab');
  const editor = () => `<div class="card gap8 lkedit"><p class="over">${DLP.mode === 'add' ? 'Nuovo outfit per questo giorno' : 'Nome e orario'}</p><div class="chips">${labChips(DLP.label)}</div>
    <div class="two"><label class="f"><span>Nome</span><input type="text" id="lkLab" maxlength="24" value="${esc(DLP.label || '')}" placeholder="Es. Cena da Sara"></label><label class="f"><span>Orario · facoltativo</span><input type="time" id="lkTime" value="${esc(DLP.time || '')}"></label></div>
    ${DLP.mode === 'meta' ? `<div class="row"><button class="btn pri" data-act="lookSaveMeta">Salva</button><button class="btn ghost" data-act="lookCancel">Annulla</button></div>` : `<div class="row" style="justify-content:space-between"><span class="muted sm">Ora scegli l’outfit qui sotto.</span><button class="btn ghost" data-act="lookCancel">Annulla</button></div>`}</div>`;
  return `${shTop(`<span style="text-transform:capitalize">${esc(fmtDay(d))}</span>`, (n ? (n > 1 ? `${n} outfit` : 'Pianificato') : 'Giorno libero') + (hasF ? ` · ${esc(fw.temp)}° ${esc((COND.find(c => c[0] === fw.cond) || COND[1])[1].toLowerCase())}${fw.rain ? ', pioggia ' + esc(fw.rain) + '%' : ''}` : ''))}<div class="gap16">
  ${L.map((l, k) => { const o = l.outfit && S.outfits.find(x => x.id === l.outfit), ch = DLP && DLP.mode === 'change' && DLP.id === l.id;
    return `<div class="card gap8 look ${ch ? 'chg' : ''}"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><p class="over" style="margin:0">${esc(lookName(l, k, n))}${l.time ? ' · ' + esc(l.time) : ''}</p>${o ? `<h3 style="margin:2px 0 0">${esc(o.name)}</h3>` : ''}</div><button class="btn ghost" style="min-height:0;padding:4px 6px;font-size:13px" data-act="lookMeta" data-l="${l.id}">${ic('edit')}Nome</button></div>
    ${DLP && DLP.mode === 'meta' && DLP.id === l.id ? editor() : ''}${collage(lookIds(l))}
    <div class="row">${l.worn ? `<span class="btn" style="cursor:default">${ic('check')}Indossato</span>` : d <= today() ? `<button class="btn pri" data-act="wearLook" data-d="${d}" data-l="${l.id}">${ic('check')}L'ho indossato</button>` : ''}<button class="btn" data-act="lookChange" data-l="${l.id}">${ch ? 'Scegli qui sotto…' : 'Cambia'}</button><button class="btn danger" data-act="lookDel" data-l="${l.id}">${ic('trash')}${DELC === 'L' + l.id ? 'Conferma' : 'Togli'}</button></div></div>`; }).join('')}
  ${n && !DLP ? `<button class="btn full" data-act="lookAdd">${ic('plus')}Aggiungi un altro outfit per questo giorno</button>` : ''}
  ${DLP && DLP.mode === 'add' ? editor() : ''}
  ${pick ? `<div class="gap8"><p class="over">${DLP && DLP.mode === 'change' ? 'Scegli il nuovo outfit' : n ? 'Scegli l’outfit da aggiungere' : 'Scegli un outfit salvato'}</p>${S.outfits.length ? `<div class="chips" style="gap:10px">${S.outfits.map(x => `<button class="tile" style="width:110px;flex:none" data-act="dayPick" data-id="${x.id}">${collage(x.items)}<div class="nm xs">${esc(x.name)}</div></button>`).join('')}</div>` : '<p class="muted sm">Nessun outfit salvato.</p>'}</div>
  <div class="row"><button class="btn" data-act="dayMake">${ic('plus')}Crea per questo giorno</button><button class="btn" data-act="dayDress">${ic('shuffle')}Dress me</button>${aiOn() ? `<button class="btn ai" data-act="dayAI">${ic('spark')}Stylist AI</button>` : ''}</div>` : ''}
  <label class="f"><span>Evento o nota del giorno</span><input type="text" id="dNote" value="${esc(p && p.note || '')}" placeholder="Es. Matrimonio di Giulia"></label>
  <button class="btn pri full" data-act="dayNote">Salva nota</button></div>`; }); }

let WF = null;
function shWish() { WF = {name: '', sub: 'maglioni', color: 'nero', price: '', link: '', note: ''}; openSheet(() => `${shTop('Nuovo desiderio')}<div class="gap16">
  <label class="f"><span>Cosa vorresti?</span><input type="text" data-w="name" value="${esc(WF.name)}" placeholder="Es. Cardigan in mohair"></label>
  <label class="f"><span>Tipo</span><select data-w="sub">${Object.entries(SUBS).map(([c, l]) => `<optgroup label="${CATS[c]}">${l.map(([v, t]) => `<option value="${v}" ${WF.sub === v ? 'selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="gap8"><p class="over">Colore · ${esc(WF.color)}</p><div class="row">${COLORS.map(([n, h]) => `<button class="sw ${WF.color === n ? 'on' : ''}" style="background:${h}" data-act="wCol" data-v="${n}" aria-label="${n}"></button>`).join('')}</div></div>
  <div class="two"><label class="f"><span>Prezzo (€)</span><input type="number" data-w="price" value="${esc(WF.price)}"></label><label class="f"><span>Link al negozio</span><input type="url" data-w="link" value="${esc(WF.link)}" placeholder="https://"></label></div>
  <button class="btn pri full" data-act="wishSave">Aggiungi alla wishlist</button></div>`); }

function shTrip() { const t = today(); SHEET_T = {dest: '', from: addDays(t, 7), to: addDays(t, 10), climate: 'mite'}; openSheet(() => `${shTop('Nuovo viaggio')}<div class="gap16">
  <label class="f"><span>Destinazione</span><input type="text" id="tD" value="${esc(SHEET_T.dest)}" placeholder="Es. Lisbona"></label>
  <div class="two"><label class="f"><span>Partenza</span><input type="date" id="tF" value="${SHEET_T.from}"></label><label class="f"><span>Ritorno</span><input type="date" id="tT" value="${SHEET_T.to}"></label></div>
  <div class="gap8"><p class="over">Clima previsto</p><div class="chips">${chipsHtml([['caldo', 'Caldo'], ['mite', 'Mite'], ['freddo', 'Freddo']], SHEET_T.climate, 'tCl')}</div></div>
  ${CONFIG.weather ? '<p class="note">Se il viaggio cade nei prossimi 10 giorni, il clima lo prendo dalle previsioni della meta.</p>' : ''}
  <button class="btn pri full" data-act="tripSave">Prepara la lista</button></div>`); }
let SHEET_T = null;
/* ---------- azioni ---------- */
async function markWorn(ids, d = today()) {
  for (const id of ids) { const i = itemById(id); if (i && !(i.wears || []).includes(d)) { i.wears = [...(i.wears || []), d]; await saveRec('items', i); } }
}
async function plan(d, p) { S.plans[d] = normPlan(p); await savePlan(d); }
let DLP = null; /* scelta in corso dalla scheda del giorno: aggiungere o cambiare un outfit */
async function savePlanM(d) { const p = S.plans[d]; if (p) { normPlan(p); if (!p.looks.length && !p.note) delete S.plans[d]; } await savePlan(d); }
async function assignLook(d, look) {
  const p = normPlan(S.plans[d] || {note: '', looks: []}); S.plans[d] = p;
  const T = DLP && DLP.d === d ? DLP : null, L = p.looks, ids = look.outfit ? lookIds(look) : look.items || [];
  let added = false;
  if (T && T.mode === 'change' && L.find(l => l.id === T.id)) Object.assign(L.find(l => l.id === T.id), {outfit: look.outfit || null, items: look.outfit ? [] : look.items || [], worn: !!look.worn});
  else if (!T && L.some(l => (look.outfit && l.outfit === look.outfit) || (!look.outfit && !l.outfit && l.items.join() === ids.join()))) { const x = L.find(l => (look.outfit && l.outfit === look.outfit) || (!look.outfit && l.items.join() === ids.join())); if (look.worn) x.worn = true; }
  else {
    let label = T && T.mode === 'add' ? T.label : '', time = T ? T.time || '' : '';
    if (T && L.length === 1 && !L[0].label) L[0].label = 'Giorno';
    if (!T && L.length) { if (L.length === 1 && !L[0].label) L[0].label = 'Giorno'; label = L.length === 1 ? 'Sera' : `Outfit ${L.length + 1}`; }
    L.push({id: uid(), label, time, outfit: look.outfit || null, items: look.outfit ? [] : look.items || [], worn: !!look.worn}); added = L.length > 1;
  }
  L.sort((a, b) => (a.time || '') < (b.time || '') ? -1 : (a.time || '') > (b.time || '') ? 1 : 0);
  DLP = null; normPlan(p); await savePlan(d);
  if (added && !T) setTimeout(() => toast(`Aggiunto come ${L.length}° outfit di ${d === today() ? 'oggi' : fmtDay(d, {weekday: 'long'})}: lo trovi in agenda`), 60);
}
async function resize(file, max, q) {
  const url = URL.createObjectURL(file), img = new Image();
  await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = url; });
  const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return {data: c.toDataURL('image/jpeg', q), blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .85))};
}
const val = s => { const e = $(s); return e ? e.value : ''; };

const A = {
  go: e => go(e.dataset.to), close: () => closeSheet(),
  scrim: (e, ev) => { if (ev.target === e) closeSheet(); },
  obT: e => { const k = e.dataset.k, v = e.dataset.v; OB[k] = OB[k].includes(v) ? OB[k].filter(x => x !== v) : [...OB[k], v]; OB.name = val('#ob-name'); render(); },
  obF: e => { OB.fit = e.dataset.v; OB.name = val('#ob-name'); render(); },
  obS: () => { OB.sample = !OB.sample; OB.name = val('#ob-name'); render(); },
  obGo: async () => {
    OB.name = val('#ob-name').trim();
    S.profile = {name: OB.name, form: OB.form || 'f', styles: OB.styles, occ: OB.occ, fit: OB.fit, weather: {temp: 15, cond: 'nuvoloso', city: '', auto: true}, created: new Date().toISOString()};
    const jobs = [saveProfile()];
    if (OB.sample) { const d = sampleData(); Object.assign(S, {items: d.items, outfits: d.outfits, plans: d.plans, wish: d.wish, goals: d.goals}); d.goals.forEach(g => jobs.push(put('g_' + g.id, g)));
      d.items.forEach(i => jobs.push(put('i_' + i.id, i))); d.outfits.forEach(o => jobs.push(put('o_' + o.id, o))); d.wish.forEach(w => jobs.push(put('w_' + w.id, w))); Object.keys(d.plans).forEach(k => jobs.push(put('p_' + k, d.plans[k]))); }
    render(); await Promise.all(jobs);
  },
  cat: e => { UI.cat = e.dataset.v; UI.sub = ''; render(); }, sub: e => { UI.sub = e.dataset.v; render(); },
  lb: e => { UI.lb = e.dataset.v; render(); },
  mon: e => { const [y, m] = UI.month.split('-').map(Number); UI.month = ymd(new Date(y, m - 1 + Number(e.dataset.v), 1)).slice(0, 7); render(); },
  zoom: e => openZoom(e.dataset.id),
  armoAI: async () => {
    if (!AR.data) return; AR.busy = true; render();
    try {
      const r = await api('POST', '/api/ai/armocromia', {image: AR.data});
      if (!ARMO[r.id]) throw new Error('risposta');
      await setArmo(r.id, 'foto'); AR.why = String(r.why || '').slice(0, 400); AR.photo = null; AR.data = null; toast('Ecco la tua armocromia');
    } catch (e) { aiErr(e); }
    AR.busy = false; render(); window.scrollTo(0, 0);
  },
  aqStart: () => shArmoQuiz(),
  aqBack: () => { AQ.k = Math.max(0, AQ.k - 1); reSheet(); },
  aqPick: async e => { AQ.ans[AQ.k] = Number(e.dataset.v);
    if (AQ.k < AQS.length - 1) { AQ.k++; return reSheet(); }
    const sc = {T: 0, V: 0, C: 0}; AQ.ans.forEach((j, k) => { const d = (AQS[k].o[j] || [, {}])[1]; for (const x in d) sc[x] += d[x]; });
    const id = armoFromScores(sc); await setArmo(id, 'quiz'); AR.why = ''; closeSheet(); go('armocromia'); toast('Sei ' + ARMO[id].l); },
  armoSet: async e => { await setArmo(e.dataset.v, 'manuale'); AR.why = ''; render(); window.scrollTo(0, 0); toast('Armocromia: ' + ARMO[e.dataset.v].l); },
  armoToggle: async () => { S.profile.armo.on = S.profile.armo.on === false; await saveProfile(); render(); },
  askName: () => openSheet(() => `${shTop('Come ti chiami?')}<div class="gap16"><label class="f"><span>Nome</span><input type="text" id="nameIn" maxlength="30" value="${esc(uName())}" placeholder="Il tuo nome" autocomplete="given-name"></label><button class="btn pri full" data-act="saveName">Salva</button></div>`),
  saveName: async () => { const v = val('#nameIn').trim().slice(0, 30); if (!v) { toast('Scrivi il tuo nome'); return $('#nameIn').focus(); } if (!S.profile) S.profile = {}; S.profile.name = v; await saveProfile(); closeSheet(); render(); toast('Ciao, ' + v + '!'); },
  theme: async e => { const v = e.dataset.v; try { localStorage.setItem('armadio_theme', v); } catch {} applyTheme(v); if (!S.profile) S.profile = {}; S.profile.theme = v; render(); await saveProfile(); },
  rwMedal: e => shMedal(e.dataset.v),
  rwCeleb: e => shCelebrate(e.dataset.id),
  rwShareGoal: e => { const g = S.goals.find(x => x.id === e.dataset.id); const t = tierOf(wonCount(g.type)) || TIERS[0]; shareStory({over: 'Obiettivo raggiunto', icon: (GI[g.type] || GI.custom)[0], color: t[2], title: GT[g.type].lab(g), sub: `Medaglia ${MEDALS[g.type][0]} · ${t[1]}`, lines: goalImpact(g)}, 'armadio-obiettivo.png'); },
  rwShareMedal: e => { const k = e.dataset.v, t = tierOf(wonCount(k)); shareStory({over: 'Nuova medaglia', icon: (GI[k] || GI.custom)[0], color: t[2], title: MEDALS[k][0], sub: `Medaglia ${t[1].toLowerCase()} · ${MEDALS[k][1]}`}, 'armadio-medaglia.png'); },
  rwShareLevel: () => { const lv = levelInfo(), st = streakInfo(); shareStory({over: 'Il mio livello di stile', big: String(lv.n), color: '#D9643A', title: lv.name, sub: `${lv.p} punti${st.cur ? ` · ${st.cur} giorni di fila` : ''}`, lines: [`${(S.goals || []).filter(g => g.doneAt).length} obiettivi raggiunti`]}, 'armadio-livello.png'); },
  rwNativeShare: async () => { try { const b = await (await fetch(SHARE.url)).blob(), f = new File([b], SHARE.fname, {type: 'image/png'}); if (navigator.canShare && navigator.canShare({files: [f]})) await navigator.share({files: [f], title: 'Armadio'}); else toast('Condivisione non disponibile qui: usa Scarica'); } catch (err) { if (err && err.name !== 'AbortError') toast('Condivisione non disponibile qui: usa Scarica'); } },
  lvQuotes: () => { closeSheet(); go('personalizza'); setTimeout(() => { const el = document.querySelector('[data-act=qSet]'); if (el) el.scrollIntoView({block: 'center'}); }, 80); },
  qSet: async e => { S.profile.qSet = e.dataset.v; render(); await saveProfile(); },
  qToggle: async () => { S.profile.noQuote = !S.profile.noQuote; render(); await saveProfile(); },
  obForm: e => { OB.form = e.dataset.v; render(); },
  pForm: async e => { S.profile.form = e.dataset.v; applyAccent(); render(); await saveProfile(); },
  memHide: async () => { S.profile.memHide = today(); render(); await saveProfile(); },
  memWear: e => { const ids = S.items.filter(i => (i.wears || []).includes(e.dataset.d) && !isDirty(i)).map(i => i.id); if (!ids.length) return toast('Quei capi sono da lavare'); TODAY.ids = ids; render(); window.scrollTo({top: 0, behavior: 'smooth'}); toast('Ecco il look di allora: segnalo se lo rimetti'); },
  momHide: async e => { const m = seasonMoment(); if (m && m.type === 'swap') { S.profile.swapDone = [...(S.profile.swapDone || []), m.k]; } else S.profile.momHide = e.dataset.k; render(); await saveProfile(); },
  momGo: e => { const m = seasonMoment(); if (!m) return; if (m.type === 'swap') shSwap(m); else shSuggest({occ: m.occ, style: m.st}); },
  swapChk: async e => { const k = e.dataset.k, id = e.dataset.id; S.profile.swapChk = S.profile.swapChk || {}; const l = S.profile.swapChk[k] || []; S.profile.swapChk[k] = l.includes(id) ? l.filter(x => x !== id) : [...l, id]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; await saveProfile(); },
  swapDone: async e => { S.profile.swapDone = [...(S.profile.swapDone || []), e.dataset.k]; closeSheet(); render(); toast('Cambio armadio fatto: buona nuova stagione!'); await saveProfile(); },
  recapShare: e => { const c = yearRecap(recapYear())[Number(e.dataset.k)]; shareStory({over: c.over, big: c.big, icon: c.big ? null : (c.icon || null), color: c.color, title: c.title, sub: c.sub}, `armadio-${recapYear()}-${Number(e.dataset.k) + 1}.png`); },
  bdayCard: () => shareStory({over: 'Oggi è il mio compleanno', icon: 'heart', color: '#EBC4B8', title: `Buon compleanno${uName() ? ', ' + uName() : ''}!`, sub: 'Oggi indosso il capo che amo di più.'}, 'armadio-compleanno.png'),
  iconStyle: async e => { const v = e.dataset.v; S.profile.icons = v; render(); await saveProfile(); },
  valToggle: async () => { S.profile.hideValue = !S.profile.hideValue; render(); toast(S.profile.hideValue ? 'Prezzi e valore nascosti' : 'Prezzi e valore visibili'); await saveProfile(); },
  avType: async e => { S.profile.av = {...avOf(), type: e.dataset.v, icon: avOf().icon || 'heart'}; render(); await saveProfile(); },
  avIcon: async e => { S.profile.av = {...avOf(), type: 'icon', icon: e.dataset.v}; render(); await saveProfile(); },
  avColor: async e => { S.profile.av = {...avOf(), color: e.dataset.v}; render(); await saveProfile(); },
  avDel: async () => { const a = {...avOf()}; delete a.photo; a.type = 'initial'; S.profile.av = a; render(); await saveProfile(); },
  pWeek: async e => { S.profile.weekStart = Number(e.dataset.v); render(); await saveProfile(); },
  pPrices: async e => { if ((e.dataset.v === '1') !== valHidden()) await A.valToggle(); },
  pText: async e => { S.profile.textSize = e.dataset.v; applyA11y(); render(); await saveProfile(); },
  pCalm: async () => { S.profile.calm = !S.profile.calm; applyA11y(); render(); await saveProfile(); },
  armoInt: async e => { S.profile.armoInt = e.dataset.v; applyAccent(); render(); await saveProfile(); },
  pAccent: async e => { const v = e.dataset.v; if (v === 'oro' && !hasLv(5)) return toast('Il tema Oro si sblocca al livello 5'); if (v === 'armo' && !armo()) { toast('Prima scopri la tua armocromia'); return go('armocromia'); } S.profile.accent = v; applyAccent(); render(); await saveProfile(); },
  starterHide: async () => { S.profile.starterHide = true; await saveProfile(); render(); },
  cardSt: async e => { S.profile.cardStyle = e.dataset.v; SHARE.url = await storyCard({...SHARE.o, st: e.dataset.v}); reSheet(); await saveProfile(); },
  lvTheme: () => openSheet(() => `${shTop('Il tuo tema per sempre', 'Premio del livello 3')}<div class="gap16"><p class="muted" style="margin:0">Scegline uno: resterà tuo anche senza Premium. La scelta è definitiva.</p><div class="accents">${THEMES.filter(([k]) => k !== 'argilla' && k !== 'oro').map(([k, l, a, g]) => `<button class="acc" data-act="lvThemePick" data-v="${k}"><span class="accp" style="background:${g}"><i style="background:${a}"></i><i></i><i></i></span><b>${l}</b></button>`).join('')}</div></div>`),
  lvThemePick: async e => { if (!hasLv(3) || ftOk()) return closeSheet(); S.profile.freeTheme = e.dataset.v; S.profile.accent = e.dataset.v; applyAccent(); closeSheet(); render(); toast('Tema ' + (THEMES.find(x => x[0] === e.dataset.v) || ['', ''])[1] + ' sbloccato per sempre'); await saveProfile(); },
  lvPrem: () => openSheet(() => `${shTop('1 giorno di Premium', 'Premio del livello 4')}<div class="gap16"><p class="muted" style="margin:0">Dal momento in cui lo attivi hai 24 ore di Premium. Non si può mettere in pausa: attivalo quando pensi di usare l’app.</p><button class="btn pri full" data-act="lvPremGo">Attiva ora</button><button class="btn full" data-act="close">Più tardi</button></div>`),
  lvPremGo: async () => { if (giftState() !== 'none') return closeSheet(); closeSheet(); if (await giftActivate()) { render(); toast('Premium attivo fino al ' + fmtWhen(giftEndAt())); } },
  oqClear: () => { UI.oq = ''; render(); },
  fWash: e => { UI.fw = e.dataset.v; render(); },
  washShow: () => { UI.fw = 'sporchi'; UI.fopen = true; render(); },
  toWash: async e => { const i = itemById(e.dataset.id); await saveRec('items', {...i, dirty: true}); after(); toast('Segnato da lavare'); },
  washed: async e => { const i = itemById(e.dataset.id); await saveRec('items', {...i, dirty: false, washed: today()}); after(); toast('Pulito, torna negli abbinamenti'); },
  washAll: async () => { const d = S.items.filter(isDirty); for (const i of d) await saveRec('items', {...i, dirty: false, washed: today()}); if (UI.fw === 'sporchi') UI.fw = ''; render(); toast(`${d.length} ${d.length === 1 ? 'capo lavato' : 'capi lavati'}`); },
  fToggle: () => { UI.fopen = !UI.fopen; render(); },
  fSeason: e => { UI.fs = e.dataset.v; render(); },
  fTagF: e => { const v = e.dataset.v; UI.tags = UI.tags.includes(v) ? UI.tags.filter(x => x !== v) : [...UI.tags, v]; render(); },
  fNote: () => { UI.fn = !UI.fn; render(); },
  fReset: () => { UI.fs = ''; UI.tags = []; UI.fn = false; UI.fw = ''; render(); },
  goTag: e => { UI.cat = 'tutto'; UI.sub = ''; UI.q = ''; UI.tags = [e.dataset.v]; UI.fopen = true; closeSheet(); go('armadio'); },
  fTag: e => { const v = e.dataset.v; F.tags = F.tags.includes(v) ? F.tags.filter(x => x !== v) : [...F.tags, v]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  fAddTag: () => { const el = $('#fNewTag'), v = normTag(el && el.value); if (!v) { toast('Scrivi l\'etichetta'); return el && el.focus(); } if (F.tags.length >= 12 && !F.tags.includes(v)) return toast('Massimo 12 etichette per capo'); if (!F.tags.includes(v)) F.tags = [...F.tags, v]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  zClose: () => { const z = $('#zoom'); if (z) z.remove(); ZM = null; },
  zZoom: e => { if (!ZM) return; ZM.s = Number(e.dataset.d) > 0 ? ZM.s * 1.5 : ZM.s / 1.5; if (ZM.s < 1.05) ZM.s = 1; zApply(); },
  zNav: e => { if (!ZM || ZM.sim.length < 2) return; const k = ZM.sim.indexOf(ZM.id), n = ZM.sim.length; ZM.id = ZM.sim[(k + Number(e.dataset.d) + n) % n]; ZM.s = 1; ZM.x = 0; ZM.y = 0; drawZoom(); },
  newCat: () => shCat(null),
  editCat: e => shCat(e.dataset.id),
  goCat: e => { UI.cat = 'u:' + e.dataset.id; UI.sub = ''; closeSheet(); go('armadio'); },
  catSug: e => { CT.n = e.dataset.v; reSheet(); },
  catF: e => { catKeepName(); CT.f = e.dataset.v; reSheet(); },
  catPick: e => { catKeepName(); const id = e.dataset.id; CT.sel.has(id) ? CT.sel.delete(id) : CT.sel.add(id); const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  catSave: async () => {
    catKeepName(); const n = CT.n.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!n) { toast('Dai un nome alla categoria'); return $('#catName').focus(); }
    if (ucats().some(c => c.id !== CT.id && c.n.toLowerCase() === n.toLowerCase())) return toast('Hai già una categoria con questo nome');
    if (!CT.id && ucats().length >= 20) return toast('Puoi creare fino a 20 categorie');
    const id = CT.id || uid();
    await saveCats(CT.id ? ucats().map(c => c.id === id ? {...c, n} : c) : [...ucats(), {id, n}]);
    for (const it of S.items) { const has = inUcat(it, id), want = CT.sel.has(it.id); if (has !== want) await saveRec('items', {...it, groups: want ? [...(it.groups || []), id] : (it.groups || []).filter(g => g !== id)}); }
    UI.cat = 'u:' + id; UI.sub = ''; closeSheet(); go('armadio'); toast(CT.id ? 'Categoria aggiornata' : 'Categoria creata');
  },
  catDel: async () => {
    if (!CT.del) { catKeepName(); CT.del = true; return reSheet(); }
    const id = CT.id;
    for (const it of S.items.filter(i => inUcat(i, id))) await saveRec('items', {...it, groups: it.groups.filter(g => g !== id)});
    await saveCats(ucats().filter(c => c.id !== id));
    UI.cat = 'tutto'; closeSheet(); render(); toast('Categoria eliminata, i capi restano nell\'armadio');
  },
  fGrp: e => { const v = e.dataset.v; F.groups = F.groups.includes(v) ? F.groups.filter(x => x !== v) : [...F.groups, v]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  fAddGrp: async () => {
    const el = $('#fNewCat'), n = (el ? el.value : '').trim().replace(/\s+/g, ' ').slice(0, 24); if (!n) { toast('Scrivi il nome della categoria'); return el && el.focus(); }
    let c = ucats().find(x => x.n.toLowerCase() === n.toLowerCase());
    if (!c) { if (ucats().length >= 20) return toast('Puoi creare fino a 20 categorie'); c = {id: uid(), n}; await saveCats([...ucats(), c]); }
    if (!F.groups.includes(c.id)) F.groups = [...F.groups, c.id];
    const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; toast(`Aggiunto a ${c.n}`);
  },
  gridSize: e => { UI.cols = Number(e.dataset.v); try { localStorage.setItem('armadio_cols', UI.cols); } catch {} render(); },
  todayOcc: e => { TODAY.occ = e.dataset.v; TODAY.ids = dressMe(TODAY.occ, W(), null, TODAY.style, TODAY.sea); render(); },
  accT: e => { accToggle(TODAY, e.dataset.id); render(); },
  accTOpen: () => { TODAY.accOpen = !TODAY.accOpen; render(); },
  accTF: e => { TODAY.accF = e.dataset.v; render(); },
  accTAuto: () => { const add = suggestAcc(TODAY.ids, TODAY.style, TODAY.sea); if (!add.length) return toast('Il look ha già i suoi accessori'); TODAY.ids = [...TODAY.ids, ...add]; render(); toast(add.length === 1 ? 'Aggiunto un accessorio' : `Aggiunti ${add.length} accessori`); },
  accS: e => { accToggle(SG, e.dataset.id); const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  accSOpen: () => { SG.accOpen = !SG.accOpen; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  accSF: e => { SG.accF = e.dataset.v; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  accSAuto: () => { const add = suggestAcc(SG.ids || [], SG.style, SG.sea); if (!add.length) return toast('Il look ha già i suoi accessori'); SG.ids = [...(SG.ids || []), ...add]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  todaySea: e => { TODAY.sea = e.dataset.v; TODAY.ids = dressMe(TODAY.occ, W(), null, TODAY.style, TODAY.sea); render(); },
  todayStyle: e => { TODAY.style = e.dataset.v; TODAY.ids = dressMe(TODAY.occ, W(), null, TODAY.style, TODAY.sea); render(); },
  shuffle: () => { TODAY.ids = dressMe(TODAY.occ, W(), null, TODAY.style, TODAY.sea); render(); },
  planToday: async () => { if (!TODAY.ids.length) return; await assignLook(today(), {items: TODAY.ids}); render(); toast('Outfit di oggi pianificato'); },
  saveSug: async () => { if (!TODAY.ids.length) return; await saveRec('outfits', {id: uid(), name: styledName(TODAY.ids, TODAY.style), items: TODAY.ids, occ: TODAY.occ, style: TODAY.style, season: TODAY.sea || null, lookbook: '', created: new Date().toISOString()}); toast('Outfit salvato'); },
  weather: () => shWeather(),
  wCond: e => { SHEET.w.temp = val('#wT'); SHEET.w.city = val('#wC'); SHEET.w.cond = e.dataset.v; reSheet(); },
  wFind: async () => { const q = val('#wQ').trim(); if (!q) return; WS.busy = true; WS.q = q; reSheet(); try { const r = await api('GET', '/api/geo?q=' + encodeURIComponent(q)); WS.res = (r.places || []).map(p => ({name: p.name, label: [p.name, p.region, p.country].filter(Boolean).join(', '), lat: p.lat, lon: p.lon})); } catch { toast('Ricerca città non disponibile: riprova'); } WS.busy = false; reSheet(); const n = $('#wQ'); if (n) n.value = q; },
  wGeo: () => { if (!navigator.geolocation) return toast('Posizione non disponibile'); navigator.geolocation.getCurrentPosition(async p => { Object.assign(S.profile.weather, {loc: {lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'La tua posizione'}, city: S.profile.weather.city || 'La tua posizione', auto: true, at: 0}); closeSheet(); render(); await refreshWx(true); toast('Meteo automatico attivo'); }, () => toast('Non ho il permesso di usare la posizione'), {timeout: 10000}); },
  wLoc: async e => { const r = WS.res[Number(e.dataset.k)]; Object.assign(S.profile.weather, {loc: {lat: r.lat, lon: r.lon, name: r.label}, city: r.name.slice(0, 40), auto: true, at: 0}); closeSheet(); render(); await refreshWx(true); toast('Meteo automatico attivo'); },
  wRefresh: async () => { S.profile.weather.auto = true; closeSheet(); await refreshWx(true); },
  wSave: async () => { const w = SHEET.w, old = S.profile.weather || {}; S.profile.weather = {...old, temp: Number(val('#wT')) || 0, city: val('#wC').trim().slice(0, 40) || old.city || '', cond: w.cond, auto: false, phrase: '', alert: ''}; TODAY.ids = null; await saveProfile(); closeSheet(); render(); },
  addItem: () => shForm(null), item: e => shItem(e.dataset.id), editItem: e => shForm(itemById(e.dataset.id)),
  fCut: () => runCut(),
  fCutLv: e => { F.cutLv = Number(e.dataset.v); runCut(); },
  fCutEdit: async () => { F.orig = F.orig || F.src || F.photo; if (!F.cut) F.before = F.photo; const M = F.cut && F.mask ? F.mask : await cutSource(F.orig); openCutEditor({...M, a: new Uint8ClampedArray(M.a)}, F.cut ? 'wand' : 'lasso'); },
  ceTrim: () => { CE.hist.push(new Uint8ClampedArray(CE.M.a)); ceTrimEdge(); ceRender(); const u = $('#cuted [data-act=ceUndo]'); if (u) u.disabled = false; },
  ceTool: e => { CE.tool = e.dataset.v; drawCutEditor(); },
  ceUndo: () => { if (!CE.hist.length) return; CE.M.a = CE.hist.pop(); drawCutEditor(); },
  ceCancel: () => { const z = $('#cuted'); if (z) z.remove(); CE = null; },
  ceDone: () => { try { const out = encodeCut(CE.M); F.mask = CE.M; F.photo = out; F.cut = true; } catch { return toast('Hai cancellato tutto: rimetti una parte del capo'); } A.ceCancel(); reSheet(); },
  fCutUndo: () => { if (F.before) F.photo = F.before; F.cut = false; reSheet(); },
  fCat: e => { F.cat = e.dataset.v; F.sub = SUBS[F.cat][0][0]; reSheet(); }, fSub: e => { F.sub = e.dataset.v; reSheet(); },
  fCol: e => { F.color = e.dataset.v; reSheet(); }, fSec: e => { F.second = e.dataset.v === '1'; reSheet(); },
  fSea: e => { const v = e.dataset.v; F.seasons = F.seasons.includes(v) ? F.seasons.filter(x => x !== v) : [...F.seasons, v]; reSheet(); },
  saveItem: async () => {
    if (!F.name.trim()) { toast('Dai un nome al capo'); return $('[data-f=name]').focus(); }
    const old = F.id && itemById(F.id);
    const rec = {id: F.id || uid(), name: F.name.trim().slice(0, 60), cat: F.cat, sub: F.sub, color: F.color, seasons: F.seasons, brand: F.brand.trim().slice(0, 40), price: Number(F.price) || 0, bought: F.bought, second: F.second, photo: F.photo, groups: (F.groups || []).filter(ucat), tags: (F.tags || []).map(normTag).filter(Boolean).slice(0, 12), note: String(F.note || '').trim().slice(0, 300), washEvery: Math.max(0, Math.min(30, Math.round(Number(F.washEvery) || 0))) || null, dirty: old ? !!old.dirty : false, washed: old ? old.washed || null : null, ...(() => { let a = tNum(F.tmin), b = tNum(F.tmax); if (a != null && b != null && a > b) [a, b] = [b, a]; return {tmin: a, tmax: b}; })(), wears: old ? old.wears : [], created: old ? old.created : new Date().toISOString()};
    const fw = F.fromWish; await saveRec('items', rec); if (fw) await delRec('wish', fw);
    closeSheet(); render(); toast(old ? 'Modifiche salvate' : 'Aggiunto all\'armadio');
  },
  wearItem: async e => { const pr = wearPraise([e.dataset.id]); await markWorn([e.dataset.id]); after(); toast(pr || 'Segnato come indossato oggi'); },
  delItem: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return reSheet(); }
    for (const o of S.outfits.filter(o => o.items.includes(id))) { o.items = o.items.filter(x => x !== id); await saveRec('outfits', o); }
    await delRec('items', id); closeSheet(); render(); toast('Capo eliminato'); },
  styleWith: e => { closeSheet(); shSuggest({lock: e.dataset.id}); },
  outfit: e => shOutfit(e.dataset.id), maker: () => shMaker(null), editOutfit: e => shMaker(S.outfits.find(o => o.id === e.dataset.id)),
  pick: e => { const id = e.dataset.id; MK.items = MK.items.includes(id) ? MK.items.filter(x => x !== id) : [...MK.items, id]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  mkCat: e => { MK.cat = e.dataset.v; reSheet(); }, mkOcc: e => { MK.occ = e.dataset.v; reSheet(); },
  cpClose: () => closeComposer(),
  cpLay: e => { CP.lay = Number(e.dataset.v); if (CP.lay === 4 && !CP.layers) { CP.layers = 1; const taken = new Set(Object.values(CP.sel)), l = cpList('top2').filter(i => !taken.has(i.id) && slot(i.sub) === 'top'), pref = l.filter(i => LAYER_PREF.includes(i.sub)); CP.sel.top2 = ((pref.length ? pref : l)[0] || {}).id || null; } cpRows().forEach(r => { if (!CP.sel[r] && !CROWS[r].opt) { const l = cpList(r); if (l.length) CP.sel[r] = l[0].id; } }); drawComposer(); },
  cpLayer: () => { CP.layers = Math.min(2, (CP.layers || 0) + 1); const r = CP.layers === 2 ? 'top3' : 'top2', taken = new Set(Object.values(CP.sel)); const l = cpList(r).filter(i => !taken.has(i.id)), pref = l.filter(i => LAYER_PREF.includes(i.sub)); const pick = (pref.length ? pref : l)[0]; CP.sel[r] = pick ? pick.id : null; drawComposer(); },
  cpLayerDel: () => { if (CP.layers === 2) { CP.sel.top3 = null; } else { CP.sel.top2 = null; } CP.layers = Math.max(0, (CP.layers || 0) - 1); drawComposer(); },
  cpAcc: () => { CP.acc = !CP.acc; drawComposer(); },
  cpFilter: () => { CP.fopen = !CP.fopen; drawComposer(); },
  cpSea: e => { CP.f.sea = e.dataset.v; drawComposer(); }, cpCat: e => { CP.f.cat = e.dataset.v; drawComposer(); }, cpClean: () => { CP.f.clean = !CP.f.clean; drawComposer(); },
  cpPin: e => { const r = e.dataset.r, it = e.closest('.cpit'); if (CP.sel[r] !== it.dataset.id) { CP.sel[r] = it.dataset.id; cpScrollTo(r, CP.sel[r]); CP.pin[r] = true; } else CP.pin[r] = !CP.pin[r]; e.closest('.cpcar').querySelectorAll('.cppin').forEach(b => b.classList.toggle('on', CP.pin[r] && b === e)); },
  cpTap: e => { const r = e.dataset.r, id = e.dataset.id; if (CP.sel[r] === id) openZoom(id); else { CP.sel[r] = id; cpScrollTo(r, id); } },
  cpDice: e => { cpShuffle(); const d = $('#composer .cp-mix .icon'); if (d) { d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll'); } },
  cpSave: () => { const rs = cpRows(), ids = [...['outer', 'top', 'top2', 'top3', 'dress', 'bottom', 'shoes', 'acc'].filter(r => rs.includes(r)).map(r => CP.sel[r]).filter(Boolean), ...CP.extra.filter(id => itemById(id))]; if (!ids.length) return toast('Scegli almeno un capo'); const {o, date} = CP; closeComposer(); shMakerDetails(o, date, [...new Set(ids)]); },
  mkBack: () => { const o = MK.id ? {...(S.outfits.find(x => x.id === MK.id) || {}), items: MK.items} : {items: MK.items}; const d = MK.date; closeSheet(); openComposer(o.id ? o : null, d); if (!o.id) { CP.sel = {}; const used = new Set(); for (const r of Object.keys(CROWS)) { const it = MK.items.map(itemById).filter(Boolean).find(i => CROWS[r].f(i) && !used.has(i.id)); if (it) { CP.sel[r] = it.id; used.add(it.id); } } drawComposer(); } },
  saveOutfit: async () => { const rec = {id: MK.id || uid(), name: MK.name.trim() || outfitName(MK.items), items: MK.items, occ: MK.occ, lookbook: MK.lookbook.trim().slice(0, 30), created: MK.created || new Date().toISOString(), ...(MK.style ? {style: MK.style} : {}), ...(MK.season ? {season: MK.season} : {})};
    await saveRec('outfits', rec); if (MK.date) await assignLook(MK.date, {outfit: rec.id});
    closeSheet(); render(); toast(MK.date ? 'Outfit salvato e pianificato' : 'Outfit salvato'); },
  planOutfit: async e => { const d = val('#odate'); if (!d) return; await assignLook(d, {outfit: e.dataset.id}); closeSheet(); render(); toast('Pianificato per ' + fmtDay(d, {day: 'numeric', month: 'long'})); },
  wearOutfit: async e => { const o = S.outfits.find(x => x.id === e.dataset.id), pr = wearPraise(o.items); await markWorn(o.items); await assignLook(today(), {outfit: o.id, worn: true}); closeSheet(); render(); toast(pr || 'Buona giornata!'); },
  delOutfit: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return reSheet(); } await delRec('outfits', id); closeSheet(); render(); toast('Outfit eliminato'); },
  dressMe: () => shSuggest({}), stylist: () => shSuggest({ai: true}),
  sgOcc: e => { SG.occ = e.dataset.v; if (!SG.ai || !aiOn()) SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); reSheet(); },
  sgSea: e => { SG.sea = e.dataset.v; if (!SG.ai || !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); SG.why = ''; SG.name = ''; } reSheet(); },
  sgStyle: e => { SG.style = e.dataset.v; if (!SG.ai || !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); SG.why = ''; SG.name = ''; } reSheet(); },
  sgShuffle: () => { SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); SG.why = ''; SG.name = ''; reSheet(); },
  sgAsk: () => stylistAsk(),
  sgSave: async () => { await saveRec('outfits', {id: uid(), name: SG.name || styledName(SG.ids, SG.style), items: SG.ids, occ: SG.occ, style: SG.style, season: SG.sea || null, lookbook: '', ai: !!(SG.ai && aiOn()), created: new Date().toISOString()}); toast('Outfit salvato'); },
  sgPlan: async () => { const d = SG.date || today(); await assignLook(d, {items: SG.ids}); closeSheet(); render(); toast('Pianificato'); },
  mic: () => { if (!dict) return; if (dictOn && dictRec) { dictRec.stop(); return; }
    dictRec = new SR(); dictRec.lang = 'it-IT'; dictRec.interimResults = false;
    dictRec.onresult = ev => { const text = Array.from(ev.results).map(x => x[0].transcript).join(' '); if (SG) { SG.note = (SG.note ? SG.note + ' ' : '') + text; const n = $('#sgNote'); if (n) n.value = SG.note; } };
    dictRec.onstart = () => { dictOn = true; const b = document.querySelector('.mic'); if (b) b.classList.add('on'); };
    dictRec.onend = () => { dictOn = false; const b = document.querySelector('.mic'); if (b) b.classList.remove('on'); };
    dictRec.onerror = () => toast('Dettatura non disponibile'); try { dictRec.start(); } catch { toast('Dettatura non disponibile'); } },
  day: e => shDay(e.dataset.d),
  dayPick: async e => { lookKeep(); const n = val('#dNote'); await assignLook(DAY, {outfit: e.dataset.id}); if (n) { S.plans[DAY].note = n; await savePlan(DAY); } after(); },
  dayNote: async () => { const n = val('#dNote').trim(); if (S.plans[DAY]) S.plans[DAY].note = n; else if (n) S.plans[DAY] = normPlan({items: [], note: n, looks: []}); else return closeSheet(); await savePlanM(DAY); closeSheet(); render(); },
  dayMake: () => { const d = DAY; lookKeep(); closeSheet(); shMaker(null, d); },
  dayDress: () => { const d = DAY; lookKeep(); closeSheet(); shSuggest({date: d}); },
  dayAI: () => { const d = DAY; lookKeep(); closeSheet(); shSuggest({ai: true, date: d}); },
  unplan: async () => { delete S.plans[DAY]; await savePlan(DAY); after(); },
  wearDay: async e => { const d = e.dataset.d, p = S.plans[d], pr = wearPraise(planIds(p), d); await markWorn(planIds(p), d); normPlan(p).looks.forEach(l => l.worn = true); normPlan(p); await savePlan(d); after(); toast(pr || 'Segnato come indossato'); },
  wearLook: async e => { const d = e.dataset.d, L = looksOf(d).find(l => l.id === e.dataset.l); if (!L) return; const ids = lookIds(L), pr = wearPraise(ids, d); await markWorn(ids, d); L.worn = true; normPlan(S.plans[d]); await savePlan(d); after(); toast(pr || 'Segnato come indossato'); },
  lookAdd: () => { DLP = {d: DAY, mode: 'add', label: looksOf(DAY).length ? 'Sera' : '', time: ''}; reSheet(); },
  lookChange: e => { DLP = {d: DAY, mode: 'change', id: e.dataset.l}; reSheet(); },
  lookMeta: e => { const L = looksOf(DAY).find(l => l.id === e.dataset.l); DLP = {d: DAY, mode: 'meta', id: L.id, label: L.label || '', time: L.time || ''}; reSheet(); },
  lookLab: e => { DLP.time = val('#lkTime'); DLP.label = e.dataset.v; const i = $('#lkLab'); if (i) i.value = DLP.label; reSheet(); },
  lookCancel: () => { DLP = null; reSheet(); },
  lookSaveMeta: async () => { const L = looksOf(DAY).find(l => l.id === DLP.id); if (L) { L.label = val('#lkLab').trim().slice(0, 24); L.time = val('#lkTime'); } DLP = null; looksOf(DAY).sort((a, b) => (a.time || '').localeCompare(b.time || '')); normPlan(S.plans[DAY]); await savePlan(DAY); after(); },
  lookDel: async e => { const p = S.plans[DAY]; if (!p) return; normPlan(p); if (DELC !== 'L' + e.dataset.l) { DELC = 'L' + e.dataset.l; return reSheet(); } p.looks = p.looks.filter(l => l.id !== e.dataset.l); DELC = null; await savePlanM(DAY); after(); },
  todayLook: e => { TODAY.li = Number(e.dataset.v); render(); },
  pT: async e => { const p = S.profile, k = e.dataset.k, v = e.dataset.v; p[k] = (p[k] || []).includes(v) ? p[k].filter(x => x !== v) : [...(p[k] || []), v]; render(); await saveProfile(); },
  pF: async e => { S.profile.fit = e.dataset.v; render(); await saveProfile(); },
  logout: async () => { try { await api('POST', '/api/auth/logout'); } catch {} location.href = '/'; },
  delAcc: () => openSheet(() => `${shTop('Eliminare l\'account?')}<p>Account, capi, outfit e tutti i dati verranno cancellati per sempre.</p><label class="f" style="margin-top:12px"><span>Conferma con la password</span><input type="password" id="delPw" autocomplete="current-password"></label><div class="row" style="margin-top:16px"><button class="btn danger" data-act="delAccGo">${ic('trash')}Elimina definitivamente</button><button class="btn" data-act="close">Annulla</button></div>`),
  delAccGo: async () => { try { await api('DELETE', '/api/auth/account', {password: val('#delPw')}); location.href = '/'; } catch (e) { toast(e.message || 'Eliminazione non riuscita'); } },
  wipe: () => openSheet(() => `${shTop('Svuotare l\'armadio?')}<p>Capi, outfit, agenda, wishlist, viaggi e obiettivi verranno cancellati. L'account resta. Non si può annullare.</p><div class="row" style="margin-top:16px"><button class="btn danger" data-act="wipeGo">${ic('trash')}Sì, elimina tutto</button><button class="btn" data-act="close">Annulla</button></div>`),
  wipeGo: async () => { try { await api('DELETE', '/api/docs'); } catch { return toast('Non riesco a svuotare: riprova'); }
    Object.assign(S, {items: [], outfits: [], plans: {}, wish: [], trips: [], goals: [], recs: null, profile: null}); closeSheet(); render(); },
  wishForm: () => shWish(), wCol: e => { WF.color = e.dataset.v; reSheet(); },
  wishSave: async () => { if (!WF.name.trim()) return toast('Scrivi cosa desideri'); await saveRec('wish', {id: uid(), name: WF.name.trim().slice(0, 60), sub: WF.sub, color: WF.color, price: Number(WF.price) || 0, link: WF.link.trim(), note: '', created: today()}); closeSheet(); render(); },
  wishDel: async e => { await delRec('wish', e.dataset.id); render(); },
  wishBuy: e => { const w = S.wish.find(x => x.id === e.dataset.id); shForm(null, w.id); Object.assign(F, {name: w.name, sub: w.sub, cat: catOf(w.sub), color: w.color, price: w.price || ''}); reSheet(); },
  tripForm: () => shTrip(), trip: e => { UI.trip = e.dataset.id; render(); window.scrollTo(0, 0); }, tripBack: () => { UI.trip = null; render(); },
  tCl: e => { Object.assign(SHEET_T, {dest: val('#tD'), from: val('#tF'), to: val('#tT'), climate: e.dataset.v}); reSheet(); },
  tripSave: async () => { const t = {id: uid(), dest: val('#tD').trim().slice(0, 40) || 'Viaggio', from: val('#tF'), to: val('#tT'), climate: SHEET_T.climate, packed: {}, ess: ESS.map(x => ({t: x, done: false}))};
    if (!t.from || !t.to || t.to < t.from) return toast('Controlla le date');
    if (CONFIG.weather) { const b = $('[data-act=tripSave]'); if (b) { b.disabled = true; b.textContent = 'Controllo le previsioni…'; }
      try { const g = await api('GET', '/api/geo?q=' + encodeURIComponent(t.dest)), loc = g.places && g.places[0];
        if (loc) { const f = await api('GET', `/api/weather?lat=${loc.lat}&lon=${loc.lon}`), days = (f.days || []).filter(x => x.date >= t.from && x.date <= t.to);
          if (days.length) { const avg = days.reduce((a, x) => a + x.max, 0) / days.length, mx = Math.max(...days.map(x => x.max)), mn = Math.min(...days.map(x => x.min)), rn = Math.max(...days.map(x => x.rain));
            t.climate = avg >= 22 ? 'caldo' : avg <= 10 ? 'freddo' : 'mite'; t.wx = `${loc.name}: previsti da ${mn}° a ${mx}°, pioggia fino al ${rn}% (${days.length} giorni su ${Math.round((parse(t.to) - parse(t.from)) / 864e5) + 1})`;
            if (rn >= 40) t.ess.unshift({t: 'Ombrello', done: false}); } } } catch {} }
    t.items = packList(t); await saveRec('trips', t); UI.trip = t.id; closeSheet(); render(); },
  pack: async e => { const t = S.trips.find(x => x.id === UI.trip), k = e.dataset.k; t.packed[k] = !t.packed[k]; render(); await saveRec('trips', t); },
  ess: async e => { const t = S.trips.find(x => x.id === UI.trip), e2 = t.ess[Number(e.dataset.k)]; e2.done = !e2.done; render(); await saveRec('trips', t); },
  essAdd: async () => { const v = val('#essIn').trim(); if (!v) return; const t = S.trips.find(x => x.id === UI.trip); t.ess.push({t: v.slice(0, 50), done: false}); render(); await saveRec('trips', t); },
  tripRegen: async () => { const t = S.trips.find(x => x.id === UI.trip); t.items = packList(t); t.packed = {}; render(); await saveRec('trips', t); },
  tripDel: async () => { await delRec('trips', UI.trip); UI.trip = null; render(); },
  consGo: async () => {
    const out = $('#consOut'); out.hidden = false; out.textContent = 'Sto guardando la foto…';
    const q = val('#consQ').trim();
    try { const r = await api('POST', '/api/ai/consult', {image: CONS.data, question: q || undefined}); CONS.out = r.text; out.textContent = CONS.out; }
    catch (e) { out.textContent = ''; out.hidden = true; aiErr(e); }
  },
  szG: e => { SZ.g = e.dataset.v; render(); },
  rec: e => { const k = e.dataset.k, pause = activeGoals().find(g => g.type === 'second'); SHOPF = pause ? 'secondhand' : 'tutti'; SHOPL = 4; shRec(k); if (CONFIG.shop) loadShop(k); }, recAI: () => aiRecs(),
  shopMore: e => { SHOPL = 8; loadShop(e.dataset.k); },

  shopRetry: e => { const r = RX[e.dataset.k]; if (r) delete SHOPC[recId(r) + '|' + SHOPF + '|' + SHOPL]; loadShop(e.dataset.k); },
  shopF: e => { SHOPF = e.dataset.v; const k = e.dataset.k; reSheet(); loadShop(k); },
  shopWish: async e => { const r = RX[e.dataset.k], x = shopList(r)[Number(e.dataset.i)]; if (!x) return;
    if (S.wish.some(w => w.link === x.url)) return toast('È già nella tua wishlist');
    await saveRec('wish', {id: uid(), name: x.title.slice(0, 60), sub: r.sub, color: r.color, price: 0, link: x.url, note: x.seller, created: today()}); toast('Salvato in wishlist'); },
  recRule: async () => { S.recs = null; await drop('recs'); render(); },
  recWish: async e => { const r = RX[e.dataset.k]; if (!r || wished(r)) return toast('È già nella tua wishlist'); await saveRec('wish', {id: uid(), name: r.name, sub: r.sub, color: r.color, price: 0, link: '', note: r.why || '', created: today()}); render(); reSheet(); if (CONFIG.shop && $('#shopBox')) loadShop(e.dataset.k); toast('Aggiunto alla wishlist'); },
  recHide: async e => { const k = e.dataset.k; S.profile.hiddenRecs = [...hidden(), k].slice(-200); closeSheet(); render(); await saveProfile(); toast('Ok, non te lo propongo più'); },
  gForm: () => shGoal(), gType: e => { GF.type = e.dataset.v; GF.target = ''; GF.days = ''; reSheet(); },
  gSave: async () => { if (GF.type === 'custom' && !GF.text.trim()) return toast('Scrivi il tuo obiettivo'); await addGoal(GF.type, GF.target, GF.days, GF.text); closeSheet(); go('obiettivi'); toast('Obiettivo iniziato'); },
  gQuick: async e => { await addGoal(e.dataset.v); render(); toast('Obiettivo iniziato'); },
  gInc: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.count = (g.count || 0) + 1; render(); await saveRec('goals', g); checkGoals(); },
  gDec: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.count = Math.max(0, (g.count || 0) - 1); render(); await saveRec('goals', g); },
  gRestart: async e => { const g = S.goals.find(x => x.id === e.dataset.id); Object.assign(g, {start: today(), createdAt: new Date().toISOString(), count: 0, doneAt: null}); render(); await saveRec('goals', g); },
  gArch: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.archived = true; render(); await saveRec('goals', g); },
  gDel: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return render(); } DELC = null; await delRec('goals', id); render(); }
};

document.addEventListener('click', ev => { const e = ev.target.closest('[data-act]'); if (!e || !A[e.dataset.act]) return; if (e.dataset.act === 'scrim') return A.scrim(e, ev); ev.preventDefault(); A[e.dataset.act](e, ev); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && SHEET) closeSheet(); if (ev.key === 'Enter' && ev.target.id === 'essIn') A.essAdd(); });
let qT;
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if ((d.in === 'bdD' || d.in === 'bdM') && S.profile) { const D = $('[data-in=bdD]').value, M = $('[data-in=bdM]').value; S.profile.bday = D && M ? M + '-' + D : ''; saveProfile(); return; }
  if (d.ce && CE) CE[d.ce] = Number(t.value);
  else if (d.f && F) F[d.f] = t.value;
  else if (d.mk && MK) MK[d.mk] = t.value;
  else if (d.w && WF) WF[d.w] = t.value;
  else if (d.sg && SG) SG[d.sg] = t.value;
  else if (d.g && GF) GF[d.g] = t.value;
  else if (d.in === 'oq') { UI.oq = t.value; clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; render(); const n = $('#oq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 180); }
  else if (d.in === 'q') { UI.q = t.value; clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }, 180); }
  else if (d.in === 'sort') { UI.sort = t.value; render(); }
  else if (d.in === 'pmotto') { S.profile.motto = t.value.slice(0, 60); clearTimeout(qT); qT = setTimeout(saveProfile, 600); }
  else if (d.in === 'pname') { S.profile.name = t.value.slice(0, 40); clearTimeout(qT); qT = setTimeout(saveProfile, 600); }
  else if (/^sz/.test(d.in || '')) { SZ[d.in[2]] = Number(t.value) || 0; $('#szOut').innerHTML = szOut(sizes()); }
});
document.addEventListener('change', async ev => {
  const t = ev.target; if (!t.dataset.file || !t.files[0]) return;
  const file = t.files[0];
  try {
    if (t.dataset.file === 'item') { const small = await resize(file, 420, .72); F.photo = small.data; F.src = (await resize(file, 1000, .9)).data; F.cut = false; F.cutFail = false; F.orig = null; F.before = null; reSheet(); if (aiOn()) analyze((await resize(file, 768, .8)).data); }
    else if (t.dataset.file === 'avatar') { try { const ph = await squareImg(file); S.profile.av = {...avOf(), type: 'photo', photo: ph}; render(); await saveProfile(); toast('Foto profilo aggiornata'); } catch { toast('Non riesco a leggere questa immagine'); } }
    else if (t.dataset.file === 'armo') { const big = await resize(file, 768, .85); AR = {photo: big.data, blob: big.blob, data: big.data, busy: false, why: ''}; render(); }
    else { const big = await resize(file, 900, .82); CONS.photo = big.data; CONS.data = big.data; CONS.out = ''; render(); }
  } catch { toast('Non riesco a leggere questa immagine'); }
});

/* ---------- frase del giorno: frasi scritte per Armadio, ruotano senza ripetersi ---------- */
const QUOTES = [
  'Il capo più sostenibile è quello che hai già.', 'Lo stile si vede da come abbini, non da quanto compri.', 'Oggi riscopri qualcosa che non metti da tempo.',
  'Un accessorio giusto cambia tutto il look.', 'Vestirsi bene è un modo gentile di iniziare la giornata.', 'Gli abbinamenti migliori nascono dal coraggio di provare.',
  'Un colore in più può cambiarti l’umore.', 'Il tuo armadio ha più idee di quante pensi.', 'Meno capi, più combinazioni.',
  'Indossa ciò che ti fa sentire a casa.', 'Le regole di stile sono fatte per essere piegate, non stirate.', 'Un buon look parte da un capo che ami.',
  'Oggi prova un abbinamento che non hai mai fatto.', 'Bianco e nero sono la base: il colore è la firma.', 'Ogni capo merita la sua occasione.',
  'Arrotolare le maniche è già un gesto di stile.', 'Una cintura può dare un nuovo inizio a un vecchio vestito.', 'Mescola le texture: lana e seta, denim e pizzo.',
  'Un capo ben tenuto dura anni: anche questo è stile.', 'Il tono su tono è la scorciatoia per un look curato.', 'Le scarpe raccontano dove stai andando.',
  'Prima di comprare, chiediti con cosa lo abbineresti.', 'Lo stile personale si costruisce un outfit alla volta.', 'Oggi gioca con le proporzioni: ampio sopra, asciutto sotto.',
  'Una giacca ben scelta fa metà del lavoro.', 'Lo stile è anche ricordarsi di ciò che si ha.', 'Ripetere un outfit che ami non è un errore, è una firma.',
  'Il dettaglio giusto vale più di dieci capi nuovi.', 'Un capo vissuto ha più carattere di uno nuovo.', 'Lascia che oggi sia un colore a guidare l’outfit.',
  'Le cose semplici, indossate bene, si ricordano.', 'Un look comodo può essere anche bellissimo.', 'Il segreto di un armadio felice: usarlo tutto.',
  'Rinnova il look, non l’armadio.', 'Un foulard al collo, sulla borsa o tra i capelli: scegli tu.', 'Oggi prova a mescolare un capo elegante e uno sportivo.',
  'Lo stile non ha taglia: ha personalità.', 'Ogni mattina è una pagina bianca da vestire.', 'I classici esistono perché funzionano.',
  'Le maniche arrotolate rendono casual anche la camicia più seria.', 'Un capo dimenticato è un outfit nuovo che aspetta.', 'Abbina con la testa, indossa con il cuore.',
  'Il tuo colore preferito di oggi decide il resto.', 'Lo stile migliore è quello che ti fa uscire sorridendo.', 'Un bottone slacciato cambia l’aria di tutto il look.',
  'Tre colori al massimo e il look è già armonioso.', 'Il denim va d’accordo con tutti: approfittane.', 'La qualità si sente, soprattutto dopo cento lavaggi.',
  'Riparare è il nuovo comprare.', 'Oggi scegli un capo per come ti fa sentire, non per come appare.', 'Le tendenze cambiano, il tuo modo di abbinare resta.',
  'Gli strati sono un gioco: aggiungi, togli, ricomponi.', 'Un’idea per oggi: un tocco di colore vicino al viso.', 'Gli accessori sono la punteggiatura dell’outfit.',
  'Curare i dettagli è il lusso più accessibile.', 'Il tuo armadio è una tavolozza: oggi dipingi qualcosa di nuovo.', 'Ciò che indossi spesso è ciò che ami davvero.',
  'Un buon outfit non deve essere perfetto, deve essere tuo.', 'Un capo, tre modi di indossarlo: oggi prova il terzo.', 'Sentirsi bene nei propri vestiti è la tendenza più bella.',
  'Un solo capo audace basta a rendere speciale il resto.', 'Il neutro non è noioso: è la tela perfetta.', 'Il colore della borsa può legare tutto l’outfit.', 'La camicia bianca sa stare ovunque, dal lavoro alla cena.', 'Un orlo risvoltato può cambiare la silhouette.', 'Scegli prima le scarpe: il resto verrà da sé.', 'Prendersi cura dei vestiti è prendersi cura di sé.', 'Un capo di seconda mano porta con sé un’altra storia.', 'Lo specchio è un consigliere: ascoltalo, ma decidi tu.', 'Lo stile è fatto di piccole scelte ripetute ogni giorno.', 'Un look monocromo slancia e mette ordine.', 'Mischiare le stagioni è un’arte: prova il lino con la maglia.', 'Un capo che ti fa sentire forte vale doppio.', 'Le cose belle non hanno bisogno di essere nuove.', 'Un capo comprato con cura vale più di dieci presi di fretta.', 'Un capo jolly sta bene con tutto: conosci il tuo?', 'La comodità è il primo ingrediente dell’eleganza.', 'Prova a portare un capo elegante in modo rilassato.', 'Ogni colore ha il suo umore: oggi quale scegli?', 'Il tuo stile è unico perché lo è la tua storia.', 'Una sciarpa annodata in modo nuovo è un outfit nuovo.', 'Prima di dire “non ho niente da mettere”, guarda in fondo all’armadio.', 'Le righe stanno bene con quasi tutto: fidati.', 'Un look curato parte da un capo ben stirato.', 'Ricomponi un outfit che ami con un dettaglio diverso.', 'Le giornate impegnative meritano un outfit che ti dà sicurezza.', 'Meno pensieri sull’outfit, più energia per la giornata.', 'Un tocco di metallo, oro o argento, accende anche il look più semplice.', 'I vestiti più amati sono quelli che conosci meglio.', 'Oggi vestiti per la giornata che vuoi avere.'
];
const QTIPS = [
  'Appendi le camicie abbottonate al primo bottone: il colletto resta in forma.', 'Lava i jeans al rovescio e in acqua fredda: il colore dura di più.',
  'I maglioni si piegano, non si appendono: così non si deformano le spalle.', 'Un rullo levapelucchi in borsa salva più outfit di quanto pensi.',
  'Prepara l’outfit la sera prima: la mattina guadagni dieci minuti.', 'Una sciarpa annodata sulla borsa aggiunge colore senza cambiare look.',
  'Per allungare la figura, scarpe dello stesso colore dei pantaloni.', 'Infila solo il davanti della maglia nei pantaloni: segna la vita senza rigidità.',
  'Le sneakers bianche si puliscono bene con un vecchio spazzolino e un po’ di sapone.', 'Ruota le scarpe: lasciarle riposare un giorno le fa durare di più.',
  'Cambia gli stagionali due volte l’anno: ritrovi capi che avevi dimenticato.', 'Le grucce tutte uguali fanno sembrare l’armadio più ordinato e più grande.',
  'Un maglione infeltrito si salva a volte con acqua tiepida e balsamo per capelli.', 'Stira le camicie ancora un po’ umide: le pieghe vanno via prima.',
  'Arrotola le t-shirt in valigia: occupano meno spazio e si stropicciano meno.', 'Prima di un acquisto, pensa a tre capi che hai già con cui abbinarlo.',
  'Un capo che non metti da un anno merita una prova o una nuova casa.', 'Usa i sacchetti di tela per le borse: le protegge dalla polvere.',
  'Una cintura in vita su un abito ampio cambia completamente la silhouette.', 'Il risvolto ai pantaloni mostra la scarpa e alleggerisce il look.',
  'Per un look da sera, cambia solo scarpe e accessori del look da giorno.', 'Le macchie di deodorante sui capi scuri spariscono strofinando con un collant.',
  'Fai una foto ai look che ami: è il modo più veloce per ripeterli.', 'Due accessori di metalli diversi? Ripeti un metallo per legarli.',
  'Il bucato a 30 gradi basta quasi sempre: risparmi energia e tessuti.', 'Il cappotto si appende su grucce larghe: le spalle restano dritte.',
  'Abbinare la borsa a un dettaglio del look (non alle scarpe) è più moderno.', 'Un capo sgualcito? Appendilo in bagno durante la doccia calda.',
  'Tieni in vista i capi da indossare di più: ciò che non vedi, non lo metti.', 'Le maglie di lana si rinfrescano anche solo prendendo aria.'
];
const QFACTS = [
  'Il trench nasce come impermeabile per gli ufficiali durante la Prima guerra mondiale.', 'La parola “jeans” viene dal nome francese di Genova, Gênes.',
  'Il tessuto denim prende il nome dalla città francese di Nîmes: “de Nîmes”.', 'La t-shirt nasce come maglia da indossare sotto la divisa.',
  'Il cardigan prende il nome da un conte inglese dell’Ottocento.', 'Le righe bretoni erano la divisa dei marinai francesi.',
  'Il blu navy deve il suo nome alle uniformi della marina.', 'I tacchi alti, in origine, li portavano anche gli uomini a cavallo.',
  'La cravatta discende dal fazzoletto annodato dei soldati croati.', 'Il polo nasce per il tennis, non per l’equitazione.',
  'Il bikini prende il nome da un atollo del Pacifico.', 'Il colore “fucsia” deve il nome a un fiore, la fucsia.',
  'Lo smoking si chiama così perché nasce come giacca da indossare per fumare.', 'Il kaki in origine era una tinta per rendere meno visibili le divise.',
  'Il cashmere prende il nome dalla regione del Kashmir.', 'Le cerniere lampo si sono diffuse sui vestiti solo nel Novecento.',
  'Il tartan scozzese ha centinaia di disegni registrati, legati a famiglie e luoghi.', 'L’espadrillas nasce con la suola di corda intrecciata in Spagna e Francia.',
  'Il bomber nasce come giubbotto per i piloti dell’aviazione.', 'Il velluto a coste un tempo era un tessuto da lavoro.'
];
const QSETS = [['base', 'Classiche'], ['tips', 'Consigli pratici'], ['facts', 'Curiosità'], ['mix', 'Tutte']];
const qSet = () => hasLv(3) ? (S.profile && S.profile.qSet) || 'mix' : 'base';
const QCTX = {
  plan: ['Il look di oggi l’hai già scelto: goditelo.', 'Outfit pronto: una decisione in meno stamattina.', 'Hai già pianificato: oggi pensa solo a uscire.'],
  rain: ['Giornata grigia, outfit luminoso.', 'Pioggia fuori, colore addosso.', 'Scarpe giuste e un tocco di colore: la pioggia non vince.'],
  cold: ['Strati morbidi e colori caldi: oggi vince chi si copre con stile.', 'Freddo fuori? Una bella sciarpa scalda anche l’umore.', 'Oggi il cappotto è il protagonista.'],
  hot: ['Tessuti leggeri e colori chiari: la ricetta per il caldo.', 'Con il caldo, meno è meglio.', 'Lino e cotone: oggi sono i tuoi migliori amici.'],
  streak: ['{n} giorni di fila: il tuo armadio ti ringrazia.', '{n} giorni di fila. Continua così!', 'Serie da {n} giorni: stai creando un’abitudine di stile.'],
  goal: ['Ci sei quasi: «{g}» è a un passo.', 'Ancora un piccolo sforzo per «{g}».']
};
const QCOUNT = QUOTES.length + Object.values(QCTX).reduce((n, a) => n + a.length, 0);
/* ordine mescolato una volta sola: ogni frase torna solo dopo che sono passate tutte le altre */
const QORDER = (() => { const o = QUOTES.map((_, i) => i); let s = 20261211; for (let i = o.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; })();
function quoteOfDay() {
  const dn = Math.floor(parse(today()).getTime() / 864e5), pick = a => a[dn % a.length], w = W(), t = Number(w.temp), plan = S.plans[today()];
  if (plan && !plan.worn) return pick(QCTX.plan);
  if (dn % 2 === 0) { if (w.cond === 'pioggia') return pick(QCTX.rain); if (w.cond === 'neve' || t < 6) return pick(QCTX.cold); if (t >= 28) return pick(QCTX.hot); }
  const st = streakInfo(); if ([3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365].includes(st.cur)) return pick(QCTX.streak).replace('{n}', st.cur);
  if (dn % 3 === 0) { const g = activeGoals().find(g => { const r = gProg(g); return r.state === 'on' && r.pct >= 70 && r.pct < 100; }); if (g) return pick(QCTX.goal).replace('{g}', GT[g.type].lab(g)); }
  const qs = qSet(), set = qs === 'mix' ? ['base', 'tips', 'facts'][dn % 3] : qs;
  if (set === 'tips') return QTIPS[Math.floor(dn / (qs === 'mix' ? 3 : 1)) % QTIPS.length];
  if (set === 'facts') return QFACTS[Math.floor(dn / (qs === 'mix' ? 3 : 1)) % QFACTS.length];
  return QUOTES[QORDER[dn % QUOTES.length]];
}

/* ---------- sentirsi a casa: forma, saluto che ricorda, ricordi, complimenti, momenti, anno ---------- */
const G = (f, m, n) => ({f, m, n})[(S.profile && S.profile.form) || 'f'] ?? f;
let AWAY = 0;
const isBday = () => !!(S.profile && S.profile.bday && S.profile.bday === today().slice(5));
function greetLine() {
  const p = S.profile || {}, t = today(), pl = S.plans[t], tm = S.plans[addDays(t, 1)];
  if (isBday()) return 'Oggi festeggia anche il tuo armadio: indossa il capo che ami di più.';
  if (p.created && p.created.slice(5, 10) === t.slice(5) && p.created.slice(0, 4) < t.slice(0, 4)) { const n = +t.slice(0, 4) - +p.created.slice(0, 4); return `${n === 1 ? 'Un anno' : n + ' anni'} insieme! Grazie di vestirti con Armadio.`; }
  if (AWAY >= 5) return `${G('Bentornata!', 'Bentornato!', 'Che bello rivederti!')} Sono passati ${AWAY} giorni${pl ? ': il look di oggi è già pronto.' : ': ti ho preparato un outfit.'}`;
  if (pl && pl.note) return `Oggi: ${pl.note}. ${pl.outfit || (pl.items || []).length ? 'Il look è pronto.' : 'Vuoi un’idea di look?'}`;
  if (tm && tm.note) return `Domani: ${tm.note}. ${tm.outfit || (tm.items || []).length ? 'Il look è già scelto.' : 'Ci pensiamo stasera?'}`;
  return '';
}
/* ricordi dell'armadio */
function memoryOfDay() {
  if (S.profile && S.profile.memHide === today()) return null;
  for (const [off, lab] of [[365, 'Un anno fa'], [182, 'Sei mesi fa'], [91, 'Tre mesi fa'], [30, 'Un mese fa']]) for (const k of [0, -1, 1]) {
    const d = addDays(today(), -off + k), ids = S.items.filter(i => (i.wears || []).includes(d)).map(i => i.id);
    if (ids.length >= 2) return {lab, d, ids};
  }
  return null;
}
const dayArt = d => { const n = parse(d).getDate(), mo = parse(d).toLocaleDateString('it-IT', {month: 'long'}); return n === 1 ? `Il 1° ${mo}` : n === 8 || n === 11 ? `L’${n} ${mo}` : `Il ${n} ${mo}`; };
function memoryCard() { const m = memoryOfDay(); if (!m) return '';
  return `<div class="card gap8 memo"><div class="row between" style="flex-wrap:nowrap"><p class="over" style="margin:0">Ricordi · ${m.lab}</p><button class="btn ghost" style="min-height:0;padding:2px 4px;font-size:13px" data-act="memHide">Nascondi</button></div>
  <h3 style="margin:0">${dayArt(m.d)} indossavi…</h3>
  <div class="memrow">${m.ids.map(itemById).filter(Boolean).map(i => `<button class="mini" data-act="item" data-id="${i.id}" title="${esc(i.name)}">${pic(i)}</button>`).join('')}</div>
  <div class="row"><button class="btn pri" data-act="memWear" data-d="${m.d}">${ic('shuffle')}Rimettilo oggi</button><span class="muted sm">${esc(m.ids.map(itemById).filter(Boolean).map(i => i.name).slice(0, 3).join(', '))}</span></div></div>`; }
/* complimenti quando segni un capo */
function wearPraise(ids, d = today()) {
  const its = ids.map(itemById).filter(i => i && !(i.wears || []).includes(d));
  for (const i of its) { const l = (i.wears || []).filter(x => x < d).sort().pop(); if (l && between(l, d) >= 30) return `${i.name} torna dopo ${between(l, d)} giorni: ottima idea.`; }
  const first = its.find(i => !(i.wears || []).length); if (first) return `Prima volta per ${first.name}: inaugurazione!`;
  for (const i of its) { const n = (i.wears || []).length + 1; if ([5, 10, 20, 30, 50, 100].includes(n) && Number(i.price) && !valHidden()) return `${n}° utilizzo per ${i.name}: ora costa ${eur(i.price / n)} a utilizzo.`; }
  const gen = ['Bella scelta.', 'Ottimo abbinamento.', 'Look segnato: buona giornata!', G('Pronta per uscire.', 'Pronto per uscire.', 'Tutto pronto per uscire.')];
  return gen[(parse(d).getDate() + its.length) % gen.length];
}
/* momenti di stagione e feste */
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`; }
function seasonMoment() {
  const t = today(), y = t.slice(0, 4), md = t.slice(5), p = S.profile || {};
  const swap = md >= '03-20' && md <= '04-30' ? 'pe' : md >= '09-20' && md <= '10-31' ? 'ai' : '';
  if (swap && !(p.swapDone || []).includes(y + swap)) return {k: y + swap, type: 'swap', swap, t: 'È tempo del cambio armadio', s: swap === 'pe' ? 'Via i capi pesanti, fuori quelli leggeri.' : 'Via i capi leggeri, fuori quelli caldi.', b: 'Vediamo cosa spostare'};
  const H = [['natale', y + '-12-25', 14, 'Natale si avvicina', 'Un’idea di look per le feste?', 'festa', 'elegante'], ['capodanno', y + '-12-31', 5, 'Capodanno è vicino', 'Prepara il look della mezzanotte.', 'festa', 'elegante'],
    ['sanvalentino', y + '-02-14', 7, 'San Valentino si avvicina', 'Un look per una cena speciale?', 'cena', 'romantico'], ['pasqua', easter(+y), 7, 'Pasqua è vicina', 'Un look di primavera per il pranzo di festa.', 'cena', 'classico'],
    ['ferragosto', y + '-08-15', 5, 'Arriva Ferragosto', 'Leggero, fresco e pronto per la festa.', 'casual', 'boho'], ['halloween', y + '-10-31', 5, 'Halloween si avvicina', 'Total black o un tocco di arancio?', 'festa', 'streetwear']];
  for (const [k, d, w, ti, s, occ, st] of H) { const n = between(t, d); if (n >= 0 && n <= w && p.momHide !== y + k) return {k: y + k, type: 'fest', t: ti, s: n === 0 ? 'È oggi! ' + s : s, b: 'Proponimi un look', occ, st}; }
  if (md >= '05-01' && md <= '06-30' && (p.occ || []).includes('Matrimonio') && p.momHide !== y + 'nozze') return {k: y + 'nozze', type: 'fest', t: 'È la stagione dei matrimoni', s: 'Un look elegante con quello che hai già.', b: 'Proponimi un look', occ: 'matrimonio', st: 'elegante'};
  return null;
}
function momentCard() { const m = seasonMoment(); if (!m) return '';
  return `<div class="card moment"><div class="row" style="flex-wrap:nowrap;gap:14px;align-items:flex-start">${cic(m.type === 'swap' ? 'trip' : 'ai', 34)}<div style="flex:1"><b>${esc(m.t)}</b><p class="muted sm" style="margin:2px 0 10px">${esc(m.s)}</p>
  <div class="row" style="gap:8px"><button class="btn pri" style="min-height:38px" data-act="momGo" data-k="${m.k}">${esc(m.b)}</button><button class="btn ghost" style="min-height:38px" data-act="momHide" data-k="${m.k}">Non ora</button></div></div></div></div>`; }
function shSwap(m) {
  const now = m.swap === 'pe' ? ['Primavera', 'Estate'] : ['Autunno', 'Inverno'];
  const away = S.items.filter(i => !effSeasons(i).some(s => now.includes(s))), out = S.items.filter(i => effSeasons(i).every(s => now.includes(s)));
  const chk = () => ((S.profile.swapChk || {})[m.k] || []);
  openSheet(() => { const c = chk(), row = i => `<button class="ck" data-act="swapChk" data-k="${m.k}" data-id="${i.id}"><span class="bx">${c.includes(i.id) ? ic('check') : ''}</span><span class="mini">${pic(i)}</span><span class="gr" style="${c.includes(i.id) ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(i.name)}</span></button>`;
    return `${shTop('Cambio armadio', m.swap === 'pe' ? 'Verso primavera ed estate' : 'Verso autunno e inverno')}<div class="gap16">
    <div class="gap8"><p class="over">Da mettere via · ${away.length}</p>${away.map(row).join('') || '<p class="muted sm">Niente da mettere via.</p>'}</div>
    <div class="gap8"><p class="over">Da tirare fuori · ${out.length}</p>${out.map(row).join('') || '<p class="muted sm">Niente da tirare fuori.</p>'}</div>
    <p class="muted xs" style="margin:0">Le stagioni vengono dalla scheda di ogni capo, o dal tipo se non le hai indicate. Approfitta del cambio per lavare, riparare o dare via quello che non metti più.</p>
    <button class="btn pri full" data-act="swapDone" data-k="${m.k}">Cambio fatto</button></div>`; });
}
/* il tuo anno nell'armadio */
const recapYear = () => { const t = today(); return t.slice(5, 7) === '01' ? +t.slice(0, 4) - 1 : +t.slice(0, 4); };
function yearRecap(y) {
  const Y = String(y), inY = d => d && d.slice(0, 4) === Y, cnt = {}, days = new Set(), col = {};
  for (const i of S.items) for (const d of i.wears || []) if (inY(d)) { cnt[i.id] = (cnt[i.id] || 0) + 1; days.add(d); col[i.color] = (col[i.color] || 0) + 1; }
  if (!days.size) return null;
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0], ti = itemById(top[0]);
  const color = Object.entries(col).sort((a, b) => b[1] - a[1])[0];
  const revived = S.items.filter(i => { const w = (i.wears || []).slice().sort(); return w.some((d, k) => inY(d) && k > 0 && between(w[k - 1], d) >= 60); });
  const oc = {}; for (const [d, p] of Object.entries(S.plans || {})) if (inY(d)) for (const l of (normPlan(p).looks || [])) if (l.worn && l.outfit) oc[l.outfit] = (oc[l.outfit] || 0) + 1;
  const fo = Object.entries(oc).sort((a, b) => b[1] - a[1])[0], fav = fo ? S.outfits.find(o => o.id === fo[0]) : null;
  const best = S.items.filter(i => i.price && cpw(i) != null && (i.wears || []).length >= 3).sort((a, b) => cpw(a) - cpw(b))[0];
  const goals = (S.goals || []).filter(g => inY(g.doneAt)).length, never = S.items.filter(i => (i.created || '') < Y + '-07-01' && !(i.wears || []).some(inY)).length;
  const C = [{over: `Il tuo ${y} nell’armadio`, big: String(days.size), color: '#D9643A', title: `${days.size} giorni vestiti con Armadio`, sub: `${Object.keys(cnt).length} capi diversi indossati`}];
  C.push({over: 'Il capo dell’anno', icon: 'hanger', color: HEX[ti.color] || '#E2B649', title: ti.name, sub: `Indossato ${top[1]} volte`, item: ti.id});
  C.push({over: 'Il colore dell’anno', color: HEX[color[0]], title: color[0][0].toUpperCase() + color[0].slice(1), sub: `${Math.round(color[1] / Object.values(col).reduce((a, b) => a + b, 0) * 100)}% di quello che hai indossato`});
  if (fav) C.push({over: 'L’outfit preferito', icon: 'layers', color: '#A9B89A', title: fav.name, sub: `Indossato ${fo[1]} volte`, outfit: fav.id});
  if (revived.length) C.push({over: 'Riportati in vita', big: String(revived.length), color: '#A9B89A', title: `${revived.length} ${revived.length === 1 ? 'capo dimenticato' : 'capi dimenticati'} di nuovo in uso`, sub: revived.slice(0, 3).map(i => i.name).join(', ')});
  if (best) C.push({over: 'L’investimento migliore', icon: 'coin', color: '#F2D98B', title: best.name, sub: `${eur(cpw(best))} a utilizzo`});
  C.push(goals ? {over: 'Traguardi', icon: 'trophy', color: '#E2B649', title: `${goals} ${goals === 1 ? 'obiettivo raggiunto' : 'obiettivi raggiunti'}`, sub: `Livello ${levelInfo().n} · ${levelInfo().name} · record di ${streakInfo().best} giorni di fila`} : {over: 'Il tuo livello', big: String(levelInfo().n), color: '#E2B649', title: levelInfo().name, sub: `Record di ${streakInfo().best} giorni di fila`});
  if (never) C.push({over: 'Per il prossimo anno', icon: 'recycle', color: '#EBC4B8', title: `${never} capi aspettano il loro momento`, sub: 'Rimettili in circolo, oppure regalali a chi li userà'});
  return C;
}
function vAnno() {
  const y = recapYear(), C = yearRecap(y);
  return `<div class="stack">${backBtn('oggi')}<div><p class="over">Il riepilogo</p><h1>Il tuo ${y} nell’armadio</h1><p class="muted">Scorri le card e condividi quelle che ti piacciono.</p></div>
  ${C ? `<div class="recap">${C.map((c, k) => `<div class="rc9" style="--rc:${c.color}"><span class="over">${esc(c.over)}</span>${c.big ? `<b class="rbig">${esc(c.big)}</b>` : c.item ? `<span class="rpic">${pic(itemById(c.item))}</span>` : c.outfit ? `<span class="rpic">${collage((S.outfits.find(o => o.id === c.outfit) || {}).items || [])}</span>` : `<span class="rdot"></span>`}<h3>${esc(c.title)}</h3><p>${esc(c.sub)}</p><button class="btn" data-act="recapShare" data-k="${k}">${ic('share')}Condividi</button></div>`).join('')}</div>` : `<div class="empty"><h3>Ancora niente da raccontare</h3><p>Segna cosa indossi: a fine anno qui trovi il tuo riepilogo.</p></div>`}</div>`;
}
function recapBanner() { const t = today(), md = t.slice(5); if (!(md >= '12-01' || md <= '01-15')) return ''; const y = recapYear(); if (!yearRecap(y) || (S.profile && S.profile.recapHide === String(y))) return '';
  return `<button class="card row recapb" data-act="go" data-to="anno">${cic('year', 34)}<span class="gr"><b>Il tuo ${y} nell’armadio è pronto</b><span class="muted sm" style="display:block">Capo dell’anno, colore dell’anno e molto altro</span></span>${ic('right')}</button>`; }

/* ---------- primi passi: obiettivi base per imparare a usare l'app ---------- */
const STARTER = [
  ['items', 'Carica i primi 5 capi', 'Fotografa o aggiungi 5 capi del tuo armadio', 'addItem', null, () => Math.min(5, S.items.length), 5],
  ['outfit', 'Crea il tuo primo outfit', 'Componi un look con i capi che hai caricato', 'maker', null, () => Math.min(1, S.outfits.length), 1],
  ['ai', 'Crea un outfit con lo Stylist AI', 'Chiedi all’AI un look e salvalo', 'stylist', null, () => S.outfits.some(o => o.ai) ? 1 : 0, 1],
  ['wear', 'Segna cosa indossi', 'Apri un capo e tocca “Indossato oggi”', 'go', 'armadio', () => wornDays().size ? 1 : 0, 1],
  ['plan', 'Pianifica un look in agenda', 'Scegli cosa mettere in un giorno della settimana', 'go', 'agenda', () => Object.values(S.plans || {}).some(Boolean) ? 1 : 0, 1],
  ['weather', 'Imposta la tua città', 'Così gli abbinamenti seguono il meteo', 'weather', null, () => W().city ? 1 : 0, 1],
  ['name', 'Dicci come ti chiami', 'L’app ti saluterà per nome', 'askName', null, () => (S.profile && (S.profile.name || '').trim()) ? 1 : 0, 1],
  ['goal', 'Scegli il tuo primo obiettivo', 'Per esempio rimettere in circolo i capi dimenticati', 'gForm', null, () => (S.goals || []).length ? 1 : 0, 1]
];
function starterInfo() {
  const steps = STARTER.map(([k, t, d, act, to, f, n]) => { const c = f(); return {k, t, d, act, to, c, n, done: c >= n}; });
  const done = steps.filter(x => x.done).length;
  return {steps, done, tot: steps.length, all: done === steps.length};
}
const starterPts = () => { const s = starterInfo(); return s.done * 10 + (s.all ? 50 : 0); };
function starterCheck(s) {
  if (s.all && S.profile && !S.profile.starterAt) { S.profile.starterAt = today(); saveProfile(); setTimeout(() => toast('Primi passi completati: +50 punti'), 400); }
}
function starterCard() {
  const s = starterInfo(); starterCheck(s);
  if (S.profile && S.profile.starterHide) return '';
  const next = s.steps.find(x => !x.done);
  return `<div class="card gap16 starter"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start;gap:12px"><div><p class="over">Per iniziare</p><h3 style="margin-top:4px">${s.all ? 'Primi passi completati' : 'Primi passi'}</h3><p class="muted sm" style="margin:4px 0 0">${s.all ? 'Ora conosci tutte le basi dell’app. Hai guadagnato 50 punti extra.' : 'Piccoli obiettivi per scoprire come funziona l’app. 10 punti per ognuno, 50 in più quando li finisci tutti.'}</p></div><b class="num" style="flex:none;font-family:var(--serif);font-weight:400;font-size:30px">${s.done}/${s.tot}</b></div>
    ${gBar(s.done / s.tot * 100, s.all ? 'done' : 'on')}
    <div class="stl">${s.steps.map(x => `<div class="st ${x.done ? 'ok' : ''}${next === x ? ' nx' : ''}"><span class="sb">${x.done ? ic('check') : ''}</span><span class="gr"><b class="sm">${esc(x.t)}${x.n > 1 && !x.done ? ` <span class="muted">· ${x.c}/${x.n}</span>` : ''}</b>${x.done ? '' : `<span class="muted xs" style="display:block">${esc(x.d)}</span>`}</span>${x.done ? '' : `<button class="btn ${next === x ? 'pri' : ''}" style="min-height:36px;padding:0 14px;flex:none" data-act="${x.act}"${x.to ? ` data-to="${x.to}"` : ''}>${next === x ? 'Inizia' : 'Vai'}</button>`}</div>`).join('')}</div>
    ${s.all ? `<button class="btn ghost sm" data-act="starterHide">Nascondi</button>` : ''}</div>`;
}
function starterTile() {
  const s = starterInfo(); starterCheck(s);
  if (s.all || (S.profile && S.profile.starterHide)) return '';
  const next = s.steps.find(x => !x.done);
  return `<button class="card starter-t" data-act="go" data-to="obiettivi"><span class="ring" style="--p:${s.done / s.tot * 100}"><b>${s.done}/${s.tot}</b></span><span class="gr"><span class="over">Primi passi</span><b style="display:block;margin-top:2px">${esc(next.t)}</b><span class="muted xs">Scopri l’app un passo alla volta</span></span>${ic('right')}</button>`;
}
/* ---------- premi dei livelli: si sbloccano per sempre ---------- */
const LVU = [
  [2, 'Nuovi stili per le card', 'Più grafiche quando condividi livello, medaglie e obiettivi'],
  [3, 'Frasi del giorno speciali', 'Consigli pratici e curiosità di moda nella frase del giorno'],
  [4, '1 giorno di Premium', 'Attivalo quando vuoi: tutte le funzioni Premium per 24 ore'],
  [5, 'Stella dorata e tema Oro', 'Una stella sulla foto profilo e un tema esclusivo']
];
const lvMax = () => Math.max((S.profile && S.profile.lvMax) || 1, levelInfo().n);
const hasLv = n => lvMax() >= n;
/* giorno di Premium: attivato e misurato dal server, che ricalcola anche il livello. Qui contiamo solo il tempo
   trascorso da quando il server ha risposto (performance.now), quindi cambiare l'ora del telefono non cambia nulla */
let PG = null;
async function giftSync() { try { const r = await api('GET', '/api/rewards/premium-gift'); PG = {...r, t0: performance.now()}; } catch {} }
const giftLeft = () => PG && PG.status !== 'none' ? Math.max(0, PG.remainingMs - (performance.now() - PG.t0)) : 0;
const giftState = () => !PG || PG.status === 'none' ? 'none' : giftLeft() > 0 ? 'active' : 'used';
async function giftActivate() { try { const r = await api('POST', '/api/rewards/premium-gift'); PG = {...r, t0: performance.now()}; return true; } catch (e) { toast(e.message || 'Non riesco ad attivarlo: riprova'); await giftSync(); return false; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.profile) giftSync().then(() => render()); });
const giftEndAt = () => Date.now() + giftLeft();
const giftLeftTxt = () => { const m = Math.max(1, Math.round(giftLeft() / 60000)), h = Math.floor(m / 60); return h ? (m % 60 ? `${h} h ${m % 60} min` : `${h} ore`) : `${m} min`; };
const giftBand = () => giftState() !== 'active' ? '' : `<button class="pgband" data-act="go" data-to="obiettivi"><span class="pgi">${ic('spark')}</span><span class="gr"><b>Premium attivo</b><span class="xs" style="display:block">Il tuo regalo del livello 4 · scade tra <span id="pgLeft">${giftLeftTxt()}</span></span></span>${ic('right')}</button>`;
function giftCheck() {
  if (!S.profile || SHEET || giftState() !== 'used' || S.profile.giftEndSeen) return;
  S.profile.giftEndSeen = true; saveProfile();
  openSheet(() => `${shTop('Il tuo giorno di Premium è finito', 'Premio del livello 4')}<div class="gap16"><p class="muted" style="margin:0">Speriamo ti sia piaciuto. Con il Premium avrai sempre:</p>
  <div class="card" style="padding:4px 16px">${[['spark', 'Armocromia con il selfie e tutti i consigli sui colori'], ['drop', 'Il tema “La mia armocromia”'], ['star', 'Le icone Vetro e Pixel'], ['shuffle', 'Lo Stylist AI senza limiti'], ['cam', 'Il consulente di stile con foto']].map(([i, t]) => `<div class="li"><span class="pgi sm">${ic(i)}</span><span class="gr sm">${t}</span></div>`).join('')}</div>
  <p class="muted xs" style="margin:0">L’abbonamento Premium arriverà presto: ti avviseremo appena è disponibile.</p><button class="btn pri full" data-act="close">Va bene</button></div>`);
}
setInterval(() => { const el = document.getElementById('pgLeft'); if (el) { if (giftState() === 'active') el.textContent = giftLeftTxt(); else render(); } }, 30000);
const fmtWhen = t => new Date(t).toLocaleString('it-IT', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
function checkLevel() {
  if (!S.profile) return;
  const n = levelInfo().n, was = S.profile.lvMax || 1; if (n <= was) return;
  S.profile.lvMax = n; saveProfile();
  const u = LVU.filter(x => x[0] > was && x[0] <= n); if (!u.length) return;
  if (!SHEET) shLevelUp(n, u); else toast(`Livello ${n}: hai sbloccato ${u[u.length - 1][1].toLowerCase()}`);
}
function shLevelUp(n, u) {
  openSheet(() => `${shTop('Livello ' + n, LEVELS[n - 1][1])}<div class="gap16"><p class="muted" style="margin:0">Hai sbloccato per sempre:</p>
  <div class="card" style="padding:4px 16px">${u.map(x => `<div class="li"><span class="lvb ok">${ic('check')}</span><span class="gr"><b class="sm">${esc(x[1])}</b><span class="muted xs" style="display:block">${esc(x[2])}</span></span></div>`).join('')}</div>
  ${u.some(x => x[0] === 3) ? `<div class="card gap8" style="background:var(--butter);border:0"><p class="over" style="margin:0">Un assaggio</p><p class="sm" style="margin:0;font-style:italic">“${esc(QFACTS[0])}”</p></div><button class="btn pri full" data-act="lvQuotes">Scegli le frasi</button>` : ''}
  ${u.some(x => x[0] === 4) && giftState() === 'none' ? `<button class="btn pri full" data-act="lvPrem">Attiva il giorno di Premium</button>` : ''}
  <button class="btn full" data-act="close">Più tardi</button></div>`);
}
const LVRC = {2: ['share', 'linear-gradient(135deg,#9CCBFF,#4F7DF0)'], 3: ['note', 'linear-gradient(135deg,#B4EDB9,#3FB37A)'], 4: ['spark', 'linear-gradient(135deg,#D2A8FF,#8B5CF6)'], 5: ['star', 'linear-gradient(135deg,#FFE88A,#E0A22A)'], 6: ['user', 'linear-gradient(135deg,#FF9CC0,#E2457E)']};
function lvRewardsHtml() {
  const row = ([n, t, d]) => { const ok = hasLv(n), p = S.profile || {}; let act = '';
    if (ok && n === 3) act = `<button class="btn" style="min-height:34px;padding:0 12px" data-act="go" data-to="personalizza">Scegli</button>`;
    if (ok && n === 4) act = giftState() === 'none' ? `<button class="btn pri" style="min-height:34px;padding:0 12px" data-act="lvPrem">Attiva</button>` : giftState() === 'active' ? `<span class="muted xs">Fino al ${esc(fmtWhen(giftEndAt()))}</span>` : '<span class="muted xs">Usato</span>';
    if (!ok) act = `<span class="muted xs" style="white-space:nowrap">Livello ${n}</span>`;
    return `<div class="li${ok ? '' : ' lk'}"><span class="lvri" style="background:${LVRC[n][1]}">${ic(LVRC[n][0])}${ok ? `<i class="ok">${ic('check')}</i>` : `<i>${ic('lock')}</i>`}</span><span class="gr"><b class="sm">${esc(t)}</b><span class="muted xs" style="display:block">${esc(d)}</span></span>${act}</div>`; };
  return `<div class="gap8"><p class="over">Premi dei livelli</p><div class="card lvr" style="padding:4px 16px">${LVU.map(row).join('')}</div></div>`;
}
const CARDST = {
  classico: {l: 'Classico', bg: ['#F6F2EC', '#EBC4B8', '#F2D98B'], ink: '#1A1714', sub: '#3D3731', blob: 'rgba(255,255,255,.35)'},
  notte: {l: 'Notte', bg: ['#1B1E2B', '#2A2F45', '#45385A'], ink: '#F6F2EC', sub: '#CFC8DE', blob: 'rgba(255,255,255,.07)'},
  salvia: {l: 'Salvia', bg: ['#F1F5EC', '#CFE0C8', '#A9C29F'], ink: '#1A1714', sub: '#33402F', blob: 'rgba(255,255,255,.4)'},
  cipria: {l: 'Cipria', bg: ['#FCF1F1', '#F4CDD6', '#E7A9BA'], ink: '#1A1714', sub: '#4A3238', blob: 'rgba(255,255,255,.4)'},
  bianco: {l: 'Bianco', bg: ['#FFFFFF', '#FBF9F6', '#F1EDE6'], ink: '#1A1714', sub: '#57504A', blob: 'rgba(0,0,0,.035)'}
};
const cardSt = () => hasLv(2) && S.profile && CARDST[S.profile.cardStyle] ? S.profile.cardStyle : 'classico';
const icLocked = () => false;
const icTag = k => k === 'soft' ? '' : '<span class="ptag">Premium</span>';
const FRAMES = [['oro', 'Oro', '#D4A53C'], ['argilla', 'Argilla', '#D9643A'], ['cipria', 'Cipria', '#E08FA6'], ['notte', 'Notte', '#3E5FA8'], ['inchiostro', 'Inchiostro', '#1A1714']];
const ftOk = () => !!(S.profile && S.profile.freeTheme && THEMES.some(t => t[0] === S.profile.freeTheme));
const thTag = k => k === 'argilla' ? '' : k === 'oro' ? (hasLv(5) ? '<span class="ttag ok">Premio</span>' : '<span class="ttag">Livello 5</span>') : S.profile && S.profile.freeTheme === k ? '<span class="ttag ok">Tuo</span>' : '<span class="ptag">Premium</span>';
/* ---------- aspetto: chiaro, scuro o come il sistema ---------- */
const themeNow = () => { try { return localStorage.getItem('armadio_theme') || (S.profile && S.profile.theme) || 'auto'; } catch { return (S.profile && S.profile.theme) || 'auto'; } };
function applyTheme(v) {
  const r = document.documentElement;
  if (v === 'light' || v === 'dark') r.dataset.theme = v; else delete r.dataset.theme;
  requestAnimationFrame(() => { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', getComputedStyle(document.body).backgroundColor); });
}
applyTheme(themeNow());
const A11Y = {n: 1, l: 1.1, xl: 1.2};
function applyA11y() {
  let a = {}; try { a = JSON.parse(localStorage.getItem('armadio_a11y') || '{}'); } catch {}
  if (S.profile) a = {size: S.profile.textSize || a.size || 'n', calm: S.profile.calm ?? a.calm ?? false};
  const r = document.documentElement; r.style.zoom = A11Y[a.size] && a.size !== 'n' ? A11Y[a.size] : ''; r.classList.toggle('calm', !!a.calm);
  try { localStorage.setItem('armadio_a11y', JSON.stringify(a)); } catch {}
}
applyA11y();
/* temi dell'app: colori d'accento e sfondi */
const THEMES = [['argilla', 'Argilla', '#D9643A', '#F6F2EC'], ['oro', 'Oro', '#C9A13B', '#F8F3E6'],];
const lum = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const accentNow = () => { let v = ''; try { v = localStorage.getItem('armadio_accent') || ''; } catch {} v = (S.profile && S.profile.accent) || v || 'argilla'; return v === 'armo' || THEMES.some(t => t[0] === v) ? v : 'argilla'; };
const satOf = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => v / 255), mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
function armoTint(a, acc) { const t = a.pal[Math.min(a.pal.length - 1, 1)][1]; if (satOf(t) >= .35 && lum(t) > .08) return t;
  return a.pal.map(([, h]) => h).filter(h => h !== acc && lum(h) > .08 && lum(h) < .85).sort((p, q) => satOf(q) - satOf(p))[0] || t; }
const hueOf = h => { const n = parseInt(h.slice(1), 16), [r, g, b] = [n >> 16, n >> 8 & 255, n & 255].map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -1;
  let x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; x *= 60; return x < 0 ? x + 360 : x; };
const isPink = h => { const u = hueOf(h); return u >= 0 && satOf(h) > .25 && lum(h) > .12 && (u >= 290 || u < 12); };
const armoInt = () => { const p = S.profile || {}; return p.armoInt || (p.form === 'm' ? 'sobria' : 'vivace'); };
function armoAccent() { const a = armo(); if (!a) return null; const sob = armoInt() === 'sobria', all = a.pal.map(([, h]) => h), ok = h => !sob || !isPink(h);
  const cands = all.filter(h => { const L = lum(h); return L > .08 && L < .55 && ok(h); }); const acc = cands[0] || all.find(ok) || all[0];
  const rest = all.filter(h => h !== acc && lum(h) > .04 && lum(h) < .8 && ok(h));
  const ns = a.neu.map(neuHex).map(h => [h, lum(h)]), mid = ns.filter(([, L]) => L > .12 && L < .75).sort((p, q) => q[1] - p[1])[0] || ns.sort((p, q) => q[1] - p[1])[0];
  const hi = all.filter(h => h !== acc && lum(h) > .2 && lum(h) < .8).sort((p, q) => lum(q) - lum(p))[0] || a.pal[1][1];
  const deep = all.filter(h => ok(h) && lum(h) > .02 && lum(h) < .4 && h !== acc).sort((p, q) => lum(p) - lum(q))[0] || (mid ? mid[0] : acc);
  const tint = sob ? deep : a.pal[Math.min(a.pal.length - 1, 1)][1];
  return {acc, bg: mid ? mid[0] : '#D8C7A6', hi, tint, sob, m: sob ? [11, 20, 30, 42, 48, 42] : [12, 22, 30, 55, 55, 62], more: [['--sage', rest[1] || acc], ['--blush', rest[2] || acc], ['--lilac', rest[3] || acc]]}; }
function applyAccent() {
  const r = document.documentElement, v = accentNow(), props = ['--ground', '--surface', '--sunken', '--line', '--clay', '--on-ink', '--on-accent', '--butter', '--sage', '--blush', '--lilac'];
  props.forEach(k => r.style.removeProperty(k));
  if (v === 'armo') { const x = typeof armo === 'function' && S.profile ? armoAccent() : null;
    if (x) { r.dataset.accent = 'armo';
      r.style.setProperty('--clay', x.acc); r.style.setProperty('--on-accent', lum(x.acc) > .3 ? '#1A1714' : '#FFFFFF');
      r.style.setProperty('--ground', `light-dark(color-mix(in srgb, ${x.tint} ${x.m[0]}%, #FBF8F4), color-mix(in srgb, ${x.acc} 7%, #161412))`);
      r.style.setProperty('--on-ink', `light-dark(color-mix(in srgb, ${x.tint} ${x.m[0]}%, #FBF8F4), color-mix(in srgb, ${x.acc} 7%, #161412))`);
      r.style.setProperty('--sunken', `light-dark(color-mix(in srgb, ${x.tint} ${x.m[1]}%, #F1ECE5), color-mix(in srgb, ${x.acc} 12%, #2B2723))`);
      r.style.setProperty('--line', `light-dark(color-mix(in srgb, ${x.tint} ${x.m[2]}%, #DDD5CA), color-mix(in srgb, ${x.acc} 18%, #3A3530))`);
      r.style.setProperty('--butter', `light-dark(color-mix(in srgb, ${x.tint} ${x.m[3]}%, #FFFDFA), color-mix(in srgb, ${x.tint} ${x.m[5]}%, #EFE6DD))`);
      x.more.forEach(([k, h]) => r.style.setProperty(k, `light-dark(color-mix(in srgb, ${h} ${x.m[4]}%, #FFFDFA), color-mix(in srgb, ${h} 70%, #2A2622))`));
    } else delete r.dataset.accent;
  } else if (v && v !== 'argilla') r.dataset.accent = v; else delete r.dataset.accent;
  try { localStorage.setItem('armadio_accent', v); } catch {}
  requestAnimationFrame(() => { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', getComputedStyle(document.body).backgroundColor); });
}
applyAccent();
window.matchMedia && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(themeNow()));

/* ---------- avvio ---------- */
(async () => {
  try { await load(); } catch { $('#app').innerHTML = '<p class="muted" style="padding-top:40vh;text-align:center">Non riesco a caricare i tuoi dati. Ricarica la pagina.</p>'; return; }
  render(); refreshWx(); setInterval(() => refreshWx(), 30 * 60e3);
})();

}
