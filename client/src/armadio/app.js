// @ts-nocheck
/**
 * Armadio: l'app vera e propria (Oggi, Armadio, Outfit, Obiettivi, Profilo).
 * È un modulo JavaScript senza framework, montato da ArmadioApp.tsx dopo l'accesso.
 * I dati stanno sul server (/api/docs), l'AI e i negozi passano dalle API del server.
 */
import "./armadio.css";
import { videoFrames, photoFrame, cropFrame, rotateFrame } from "./frames.js";
import { checkReady, timeline, readyCalendar, toMin, READY_TICKS, READY_STEPS } from "@shared/ready";
import { SELL_CONDS, sellPrice, sellTitle, sellText } from '@shared/sell';
import { ASSIST_ACTS, guideFor, searchGuide } from "@shared/assistant";
import { AIMS, NEVER, TEMPS, ACCS, neverSubs } from "@shared/taste";
import { MK_ZONES, MK_TYPES, MK_SHADES, MK_FIN, MK_PAO, MK_LOOKS, MK_TIMES, mkName, mkEnd, mkState, mkOn, suggestMakeup } from "@shared/makeup";
import { aiMask } from './bgai.js';

let started = false;

export function startArmadio(root, user) {
  if (started) return;
  started = true;
  root.innerHTML = '<div id="app"><p class="muted" style="padding-top:40vh;text-align:center">Apro il tuo armadio…</p></div>'
    + '<button class="asfab" id="asfab" data-act="assist" hidden></button><nav class="nav" id="nav" hidden></nav><div id="layer"></div><div class="toast" id="toast" role="status"></div>';
  const USER = { id: (user && user.id) || "", name: (user && user.displayName) || "", email: (user && user.email) || "", social: !!(user && user.social), verified: !user || user.emailVerified !== false };

/* ---------- utilità ---------- */
const $ = s => document.querySelector(s);
const LANG = window.__armLang === 'en' ? 'en' : 'it', LOC = LANG === 'en' ? 'en-GB' : 'it-IT'; /* lingua dell'interfaccia: vedi i18n-core.js */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return ymd(d); };
const daysAgo = s => Math.round((parse(today()) - parse(s)) / 864e5);
const eur = n => typeof valHidden === 'function' && valHidden() ? '••••' : (Math.round(n * 100) / 100).toLocaleString(LOC, {style: 'currency', currency: 'EUR'});
const fmtDay = (s, o={weekday:'long', day:'numeric', month:'long'}) => parse(s).toLocaleDateString(LOC, o);
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), m.length > 40 ? 3800 : 2200); };

/* ---------- icone ---------- */
const P = {
 play:'M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5z', send:'M5 12h14M13 6l6 6-6 6', bell:'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0', chat:'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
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
const STYLES = ['Minimal','Classico','Elegante','Casual','Streetwear','Romantico','Sportivo','Boho','Business'];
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
const S = {items:[], outfits:[], plans:{}, wish:[], trips:[], goals:[], makeup:[], recs:null, profile:null};
const KIND = {items:'i', outfits:'o', wish:'w', trips:'t', goals:'g', makeup:'b'};
let mode = 'db';
let CONFIG = {ai: false, weather: true, account: true};
async function api(method, url, body) {
  if (method === 'POST' && url.startsWith('/api/ai/')) await aiGate();
  const r = await fetch(url, {method, credentials: 'same-origin', headers: body !== undefined ? {'Content-Type': 'application/json', 'X-Lang': LANG} : {'X-Lang': LANG}, body: body !== undefined ? JSON.stringify(body) : undefined});
  if (r.status === 401) { location.reload(); throw new Error('Sessione scaduta'); }
  if (!r.ok) { let e = {}; try { e = await r.json(); } catch {} const err = new Error(e.error || 'Errore di rete'); err.status = r.status; err.code = e.error; err.premium = !!e.premium; throw err; }
  return r.status === 204 ? null : r.json();
}
/* ---------- uso senza connessione ----------
   Una copia dei dati resta nel telefono (solo per questo account): senza rete l'app si apre lo stesso e le modifiche
   aspettano in coda, poi partono da sole quando torna la connessione. Le foto già viste restano nella cache. */
const OFF = {on: false, told: false};
const CKEY = () => 'armadio_cache_' + USER.id, QKEY = () => 'armadio_queue_' + USER.id;
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const isNetErr = e => !e || !e.status;
function cacheDoc(key, value) { if (!USER.id) return; const c = lsGet(CKEY()) || {docs: {}, at: 0}; if (value === null) delete c.docs[key]; else c.docs[key] = value; c.at = Date.now(); lsSet(CKEY(), c); }
function queueDoc(key, value) { const q = lsGet(QKEY()) || {}; q[key] = value; lsSet(QKEY(), q); offBar(true);
  if (!OFF.told) { OFF.told = true; toast('Sei senza connessione: salvo le modifiche appena torna la rete'); } }
async function flushQueue() {
  const q = lsGet(QKEY()); if (!q || !Object.keys(q).length) return;
  for (const [k, v] of Object.entries(q)) {
    try { if (v === null) await api('DELETE', '/api/docs/' + encodeURIComponent(k)); else await api('PUT', '/api/docs/' + encodeURIComponent(k), {value: v}); delete q[k]; }
    catch (e) { if (isNetErr(e)) break; delete q[k]; }
  }
  lsSet(QKEY(), q);
  if (!Object.keys(q).length) { OFF.on = false; OFF.told = false; offBar(false); toast('Connessione tornata: modifiche salvate'); }
}
function offBar(show) {
  let el = document.getElementById('offbar');
  if (!el) { el = document.createElement('div'); el.id = 'offbar'; el.className = 'offbar'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const n = Object.keys(lsGet(QKEY()) || {}).length;
  el.hidden = !show;
  if (show) el.textContent = n ? `Offline · ${n === 1 ? '1 modifica' : n + ' modifiche'} in attesa` : 'Offline · stai vedendo la copia salvata';
}
if (!window.__armOff) { window.__armOff = 1;
  window.addEventListener('online', () => { flushQueue().then(() => { if (OFF.on && !Object.keys(lsGet(QKEY()) || {}).length) { OFF.on = false; offBar(false); premSync(); } }); });
  window.addEventListener('offline', () => offBar(true)); }

async function put(key, data) { if (/^(profile|p_|t_|i_)/.test(key) && typeof ntSync === 'function') ntSync(); cacheDoc(key, data);
  try { await api('PUT', '/api/docs/' + encodeURIComponent(key), {value: data}); if (/^(profile|[iogp]_)/.test(key) && typeof rewardsLater === 'function') rewardsLater(); }
  catch (e) { if (isNetErr(e)) queueDoc(key, data); else toast(e.status === 413 ? 'Foto troppo grande: prova con un\'altra' : 'Non riesco a salvare: riprova'); } }
async function drop(key) { cacheDoc(key, null); try { await api('DELETE', '/api/docs/' + encodeURIComponent(key)); if (typeof rewardsLater === 'function') rewardsLater(); } catch (e) { if (isNetErr(e)) queueDoc(key, null); } }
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
  let docs, cfg;
  try {
    await flushQueue().catch(() => {});
    [{docs}, cfg] = await Promise.all([api('GET', '/api/docs'), api('GET', '/api/config').catch(() => null)]);
    if (USER.id) lsSet(CKEY(), {docs: Object.fromEntries(docs.map(d => [d.key, d.value])), at: Date.now(), cfg});
  } catch (e) {
    // senza rete: si apre la copia salvata nel telefono (con le modifiche ancora in coda)
    const c = USER.id && lsGet(CKEY());
    if (!isNetErr(e) || !c) throw e;
    const q = lsGet(QKEY()) || {};
    for (const [k, v] of Object.entries(q)) { if (v === null) delete c.docs[k]; else c.docs[k] = v; }
    docs = Object.entries(c.docs).map(([key, value]) => ({key, value})); cfg = c.cfg; OFF.on = true; offBar(true);
  }
  if (cfg) CONFIG = cfg;
  for (const d of docs) { try { ingest(d.key, d.value); } catch {} }
  S.items.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  if (typeof applyTheme === 'function') { applyTheme(themeNow()); applyA11y(); applyAccent(); }
  if (S.profile) { AWAY = S.profile.lastSeen ? between(S.profile.lastSeen, today()) : 0; if (S.profile.lastSeen !== today()) { S.profile.lastSeen = today(); saveProfile(); } }
  S.outfits.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  await giftSync();
  await premSync();
  await rewardsSync();
  setTimeout(() => { try { reviewMaybe('open'); } catch {} }, 4000);
  setTimeout(() => askLoad(), 1500);
  ntSync();
}

/* ---------- AI (sul server) e dettatura (nel browser) ---------- */
const aiOn = () => !!CONFIG.ai;
const aiErr = e => e && e.code === 'ai_consent' ? toast(e.message) : e && e.premium ? goPrem(e.message) : toast((e && e.message) || 'L\'AI non ha risposto: riprova');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let dict = SR ? {} : null, dictRec = null, dictTarget = null;

/* ---------- logica: abbinamenti, statistiche ---------- */
const itemById = id => S.items.find(i => i.id === id);
const onSale = i => !!(i.sale && i.sale.on);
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
    // posizione del telefono: al posto di "La tua posizione" il nome del paese o della città
    if (w.loc.name === 'La tua posizione') { if (f.place) w.loc.name = w.city = f.place; else if (w.city === w.loc.name) w.city = ''; }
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
    const tt = (S.profile && S.profile.taste) || {}; if ((tt.love || []).includes(i.color)) s += 1; if ((tt.avoid || []).includes(i.color)) s -= 4;
    return s + Math.random() * .8; };
  const out = [], TA = (S.profile && S.profile.taste) || {}, no = new Set(neverSubs(TA)), mx = TA.acc === '0' ? 1 : 3;
  S.items.filter(i => slot(i.sub) === 'acc' && i.sub !== 'profumi' && !no.has(i.sub) && !isDirty(i) && !onSale(i) && !ids.includes(i.id)).map(i => [sc(i), i]).sort((a, b) => b[0] - a[0])
    .forEach(([v, i]) => { if (out.length + have.size >= mx || v < -1 || have.has(i.sub) || out.some(o => o.sub === i.sub)) return; out.push(i); });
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
  /* risposte del primo accesso */
  const T = (S.profile && S.profile.taste) || {}, aim = T.aim || [], no = new Set(neverSubs(T)), tf = t + (T.temp === 'freddo' ? -4 : T.temp === 'caldo' ? 4 : 0);
  const mine = st ? [] : ((S.profile && S.profile.styles) || []).map(x => STY[String(x).toLowerCase()]).filter(Boolean);
  const sc = it => {
    let s = -Math.abs((FORMAL[it.sub] ?? 0) - f) * 1.2;
    const wm = WARM[it.sub] || 0; if (tf < 12) s += wm; else if (tf > 24) s -= wm;
    if (mine.length) s += mine.reduce((a, m) => a + (m.subs[it.sub] || 0) * .6 + (m.pal.includes(it.color) ? .6 : 0), 0) / mine.length;
    if ((T.love || []).includes(it.color)) s += 1.4; if ((T.avoid || []).includes(it.color)) s -= 4;
    if (aim.includes('comodo')) s += ({sneakers: 1.2, maglioni: .6, tshirt: .6, jeans: .4, eleganti: -1})[it.sub] || 0;
    if (aim.includes('curato')) s += ({camicie: .8, giacche: .6, pantaloni: .6, eleganti: .6, shorts: -.8})[it.sub] || 0;
    if (aim.includes('notare') && !NEUTRAL.has(it.color)) s += 1;
    if (aim.includes('riuso')) s += lastWorn(it) ? Math.min(daysAgo(lastWorn(it)) / 40, 1.8) : 1.8;
    if (w.cond === 'pioggia' || w.cond === 'neve') { if (it.sub === 'sandali' || it.sub === 'shorts') s -= 5; if (it.sub === 'stivali') s += 1.5; }
    if (occ === 'sport' && (it.sub === 'sneakers' || it.sub === 'tshirt')) s += 1.5;
    const lw = lastWorn(it); if (lw && daysAgo(lw) < 3) s -= 1.5;
    if ((it.seasons || []).length && !it.seasons.includes(sea || seasonNow())) s -= 2;
    const ar = armoOn(); if (ar) { const k = armoFit(it, ar); s += nearFace(it) ? (k > 0 ? 1.6 : k < 0 ? -2.2 : 0) : (k > 0 ? .3 : 0); }
    if (st) { s += (st.subs[it.sub] || 0) * 1.3; s += st.pal.includes(it.color) ? 1.2 : NEUTRAL.has(it.color) && !st.strict ? 0 : st.strict ? -3 : -.8; }
    return s + Math.random() * 1.8;
  };
  const pick = (sl, pred = () => true) => { let c = S.items.filter(i => slot(i.sub) === sl && !no.has(i.sub) && pred(i) && tOk(i, t) && !isDirty(i) && !onSale(i)); if (sea) { const cs = c.filter(i => effSeasons(i).includes(sea)); if (cs.length) c = cs; } if (!c.length) return null; return c.map(i => [sc(i), i]).sort((a, b) => b[0] - a[0])[0][1]; };
  const out = [];
  const top = lock && slot(lock.sub) === 'top' ? lock : pick('top'); if (top) out.push(top);
  const loud = top && !NEUTRAL.has(top.color);
  if (!top || top.sub !== 'abiti') { const b = lock && slot(lock.sub) === 'bottom' ? lock : (pick('bottom', i => !loud || NEUTRAL.has(i.color)) || pick('bottom')); if (b) out.push(b); }
  if (tf < 17 || f >= 2) { const o = lock && slot(lock.sub) === 'outer' ? lock : pick('outer', i => NEUTRAL.has(i.color) || !out.some(x => !NEUTRAL.has(x.color))); if (o) out.push(o); }
  const sh = lock && slot(lock.sub) === 'shoes' ? lock : pick('shoes'); if (sh) out.push(sh);
  const ap = T.acc === '0' ? 0 : T.acc === '2' ? 1 : (st ? st.acc : .7) * (aim.includes('veloce') ? .5 : 1);
  if (Math.random() < ap || (lock && slot(lock.sub) === 'acc')) { const a = lock && slot(lock.sub) === 'acc' ? lock : pick('acc', i => (i.sub !== 'sciarpe' || t < 12) && i.sub !== 'calze' && i.sub !== 'cinture'); if (a) out.push(a); if (a && T.acc === '2') { const b = pick('acc', i => i.sub !== a.sub && (i.sub !== 'sciarpe' || t < 12) && i.sub !== 'calze' && i.sub !== 'cinture'); if (b) out.push(b); } }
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
  ${miss.length ? `<p class="sm" style="margin:4px 0 0"><b>Ti mancano per questo stile:</b> ${esc(miss.slice(0, 3).join(', '))}. <button class="btn ghost sm" style="min-height:0;padding:0;text-decoration:underline" data-act="go" data-to="pezzo">Vedi idee</button></p>` : ''}</div>`;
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
    I('Abito midi', 'abiti', 'bordeaux', 89, 'Vintage', w(95), {second: true, bought: addDays(t, -30)}),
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
const TABS = [['oggi', 'Oggi', 'home'], ['armadio', LANG === 'en' ? 'Wardrobe' : 'Armadio', 'hanger'], ['outfit', 'Outfit', 'layers'], ['pezzo', 'Idee', 'shopbag', 'Il pezzo giusto'], ['profilo', 'Tu', 'user']];
const SUBV = {obiettivi: 'profilo', pareri: 'outfit', premium: 'profilo', incassi: 'profilo', uso: 'profilo', personalizza: 'profilo', anno: 'oggi', armocromia: 'oggi', agenda: 'oggi', stats: 'oggi', wishlist: 'oggi', valigia: 'oggi', consulente: 'oggi', taglie: 'oggi', trucchi: 'armadio'};
/* categorie personalizzate: salvate nel profilo, un capo può stare in più categorie */
const ucats = () => (S.profile && Array.isArray(S.profile.cats)) ? S.profile.cats : [];
const ucat = id => ucats().find(c => c.id === id);
const inUcat = (i, id) => (i.groups || []).includes(id);
const catChoices = () => [['tutto', 'Tutto'], ...Object.entries(CATS), ...ucats().map(c => ['u:' + c.id, c.n])];
async function saveCats(list) { if (!S.profile) S.profile = {}; S.profile.cats = list; await saveProfile(); }
const UI = {cat: 'tutto', sub: '', q: '', sort: 'recenti', lb: 'tutti', month: today().slice(0, 7), trip: null, cols: 3, fs: '', tags: [], fn: false, fw: '', fopen: false, oq: ''};
const allTags = () => [...new Set(S.items.flatMap(i => i.tags || []))].sort((a, b) => a.localeCompare(b, LANG));
try { const c = Number(localStorage.getItem('armadio_cols')); if ([2, 3, 4].includes(c)) UI.cols = c; } catch {}
const gridGlyph = n => { const g = 2, w = (16 - g * (n - 1)) / n; let r = ''; for (let y = 0; y < 2; y++) for (let x = 0; x < n; x++) r += `<rect x="${x * (w + g)}" y="${y * 9}" width="${w}" height="7" rx="1.5"/>`; return `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">${r}</svg>`; };
const gridSeg = () => `<div class="gseg" role="group" aria-label="Dimensione griglia">${[[2, 'Grande'], [3, 'Media'], [4, 'Piccola']].map(([n, l]) => `<button class="${UI.cols === n ? 'on' : ''}" data-act="gridSize" data-v="${n}" aria-pressed="${UI.cols === n}" title="${l}" aria-label="Griglia ${l.toLowerCase()}">${gridGlyph(n)}</button>`).join('')}</div>`;
const route = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'oggi'; };
const go = h => { if (location.hash.slice(1) === h) render(); else location.hash = h; window.scrollTo(0, 0); };
let FROMTAB = null, LASTR = null; /* da quale scheda della barra si è aperta una pagina interna */
window.addEventListener('hashchange', () => { OB.edit = false; const nr = route(); if (!SUBV[nr]) FROMTAB = null; else if (LASTR && !SUBV[LASTR]) FROMTAB = LASTR; LASTR = nr; closeSheet(); render(); window.scrollTo(0, 0); const ap = $('#app'); ap.classList.remove('vin'); void ap.offsetWidth; ap.classList.add('vin'); });

function render() {
  if (!S.profile || OB.edit) { const rb = document.getElementById('rwbar'); if (rb) rb.hidden = true; $('#nav').hidden = true; $('#asfab').hidden = true; $('#app').innerHTML = vOnboard(); return; }
  const r = route(), tab = SUBV[r] ? (FROMTAB || SUBV[r]) : r; if (!LASTR) LASTR = r;
  $('#nav').hidden = false; $('#asfab').hidden = false; $('#asfab').innerHTML = filo(30) + `<span>${esc(askBot())}</span>`; $('#asfab').classList.toggle('mini', r !== 'oggi'); $('#asfab').setAttribute('aria-label', askBot());
  rwBar();
  $('#nav').innerHTML = TABS.map(([id, l, i, full]) => `<button class="${tab === id ? 'on' : ''}" data-act="go" data-to="${id}" aria-label="${full || l}">${ic(i)}${l}</button>`).join('');
  $('#app').innerHTML = VIEWS[r]();
  if (S.goals && S.goals.length) setTimeout(checkGoals, 0);
  if (S.goals && S.profile) setTimeout(autoGoals, 0);
  if (S.profile) setTimeout(checkLevel, 0);
  if (S.profile) setTimeout(giftCheck, 0);
}
const uName = () => ((S.profile && S.profile.name) || '').trim() || ACCT.trim().split(/\s+/)[0] || '';
const valHidden = () => !!(S.profile && S.profile.hideValue);
/* foto profilo o avatar */
const AVC = [['clay', '#D9703F'], ['blush', '#EBC4B8'], ['butter', '#F2D98B'], ['sage', '#A9B89A'], ['lilac', '#C9B6E4'], ['denim', '#8FB0D6'], ['ink', '#1A1714']];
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
const tileItem = (it, sel) => { const n = (it.wears || []).length, c = cpw(it); return `<button class="tile ${sel ? 'sel' : ''}" data-act="${sel === undefined ? 'item' : 'pick'}" data-id="${it.id}"><div class="ph" style="--tint:${HEX[it.color] || 'transparent'}">${pic(it)}${n ? `<span class="wcount">${ic('flame')}${n}</span>` : ''}${onSale(it) ? '<span class="badge">In vendita</span>' : it.second ? '<span class="badge">2ª mano</span>' : ''}${isDirty(it) ? `<span class="wbadge" title="Da lavare">${ic('wash')}</span>` : ''}${sel ? `<span class="tick">${ic('check')}</span>` : ''}</div><div class="nm">${esc(it.name)}</div><div class="mt"><i class="cdot" style="background:${HEX[it.color] || 'var(--line)'}"></i>${c != null ? eur(c) + '/uso' : n + '×'}</div></button>`; };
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
const OBS = ['ciao', 'stile', 'giornate', 'colori', 'dettagli', 'pronto'];
const OB = {name: USER.name || '', form: 'n', styles: [], occ: [], fit: 'Regolare', sample: false, step: 0, shown: '', more: false, edit: false, aim: [], love: [], avoid: [], never: [], temp: 'normale', acc: '1', mk: '', mkt: '10'};
const OBMAX = {styles: 3, aim: 2};
const obTaste = () => ({aim: OB.aim, love: OB.love, avoid: OB.avoid, never: OB.never, temp: OB.temp, acc: OB.acc, mk: OB.mk, mkt: OB.mkt});
/* in modifica si saltano nome e armadio di esempio */
const obSteps = () => OB.edit ? OBS.slice(1, -1) : OBS;
/* un look disegnato per ogni stile: [sopra, sotto, scarpe, accessorio], ognuno [tipo, colore]; con un abito il secondo posto è vuoto */
const OBLOOK = {
  Minimal: ['#E4DDD2', ['maglioni', 'bianco'], ['pantaloni', 'nero'], ['sneakers', 'bianco'], ['borse', 'cammello']],
  Classico: ['#CFD8E3', ['camicie', 'azzurro'], ['pantaloni', 'blu navy'], ['eleganti', 'marrone'], ['orologi', 'cammello']],
  Elegante: ['#DCC8C6', ['abiti', 'nero'], null, ['eleganti', 'nero'], ['borse', 'bordeaux']],
  Casual: ['#D5E1EA', ['tshirt', 'bianco'], ['jeans', 'denim'], ['sneakers', 'rosso'], ['cappelli', 'blu navy']],
  Streetwear: ['#DDDFC9', ['maglioni', 'verde oliva'], ['jeans', 'nero'], ['sneakers', 'arancio'], ['cappelli', 'nero']],
  Romantico: ['#F3D9DD', ['camicie', 'bianco'], ['gonne', 'rosa'], ['sandali', 'cammello'], ['borse', 'bordeaux']],
  Sportivo: ['#CFE3D8', ['tshirt', 'verde'], ['shorts', 'nero'], ['sneakers', 'bianco'], ['cappelli', 'grigio']],
  Boho: ['#EBD6BC', ['abiti', 'arancio'], null, ['stivali', 'marrone'], ['cappelli', 'cammello']],
  Business: ['#D3D3DA', ['giacche', 'blu navy'], ['pantaloni', 'grigio'], ['eleganti', 'nero'], ['borse', 'marrone']]
};
const OBLOOKM = {Elegante: ['#DCC8C6', ['giacche', 'nero'], ['pantaloni', 'nero'], ['eleganti', 'nero'], ['orologi', 'giallo']], Romantico: ['#F3D9DD', ['camicie', 'rosa'], ['pantaloni', 'beige'], ['eleganti', 'cammello'], ['sciarpe', 'bordeaux']], Boho: ['#EBD6BC', ['camicie', 'arancio'], ['pantaloni', 'beige'], ['stivali', 'marrone'], ['cappelli', 'cammello']]};
const obLook = s => (OB.form === 'm' && OBLOOKM[s]) || OBLOOK[s] || OBLOOK.Casual;
function obArt(L) {
  const g = (it, x, y, k, r = 0) => it ? `<path d="${SH[it[0]] || SH.borse}" transform="translate(${x} ${y}) scale(${k}) rotate(${r} 50 50)" fill="${HEX[it[1]]}" stroke="rgba(0,0,0,.2)" stroke-width="1.6" stroke-linejoin="round"/>` : '';
  const [, top, low, sh, ac] = L;
  return `<svg viewBox="0 0 120 124" aria-hidden="true">${low ? g(low, 5, 55, .64) + g(top, 3, 2, .66) : g(top, -8, 8, 1.02)}${g(ac, 70, 12, .44, 6)}${g(sh, 68, 72, .47, -6)}</svg>`;
}
const OBOCC = {casual: ['#D5E1EA', 'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Zm11 1.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2.5M12.5 3v2.5'], lavoro: ['#D3D3DA', 'M4 8h16v11H4Zm5 0V5h6v3M4 13h16'], cena: ['#DCC8C6', 'M7 3h10l-.6 5.5a4.4 4.4 0 0 1-8.8 0ZM12 13v7M8.5 20.5h7'], festa: ['#F2DFA4', 'M12 3l1.9 5.6L19.5 10.5 13.9 12.4 12 18l-1.9-5.6L4.5 10.5l5.6-1.9ZM18.5 16v4M16.5 18h4'], matrimonio: ['#F3D9DD', 'M9 20a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11Zm6 0a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11ZM7 6l2-2.5L11 6'], evento: ['#E4DDD2', 'M10 10 4 7v10l6-3Zm4 0 6-3v10l-6-3ZM10 9.5h4v5h-4Z'], sport: ['#CFE3D8', 'M5 8h14v12H5Zm4 0V4.5h6V8M9 12v4M15 12v4']};
/* palette pronte: un tocco sceglie quattro colori insieme */
const OBPAL = [['Neutri', ['nero', 'bianco', 'grigio', 'beige']], ['Naturali', ['cammello', 'marrone', 'verde oliva', 'beige']], ['Mare', ['blu navy', 'denim', 'azzurro', 'bianco']], ['Delicati', ['rosa', 'azzurro', 'beige', 'bianco']], ['Vivaci', ['rosso', 'giallo', 'arancio', 'verde']], ['Intensi', ['bordeaux', 'viola', 'blu navy', 'nero']]];
const obPalOn = cs => cs.every(c => OB.love.includes(c));
const obDone = k => ({ciao: true, stile: OB.styles.length, giornate: OB.occ.length || OB.aim.length, colori: OB.love.length || OB.avoid.length, dettagli: true, pronto: true})[k];
function vOnboard() {
  const steps = obSteps(), n = Math.min(OB.step, steps.length - 1), k = steps[n], last = n === steps.length - 1, fresh = OB.shown !== k; OB.shown = k;
  const tick = on => `<i class="obk">${on ? ic('check') : ''}</i>`;
  const chips = (key, list) => `<div class="chips wrap">${list.map(([v, t]) => `<button class="chip ${OB[key].includes(v) ? 'on' : ''}" data-act="obT" data-k="${key}" data-v="${esc(v)}" aria-pressed="${OB[key].includes(v)}">${esc(t)}</button>`).join('')}</div>`;
  const one = (key, list) => `<div class="obseg">${list.map(([v, t]) => `<button class="${OB[key] === v ? 'on' : ''}" data-act="obOne" data-k="${key}" data-v="${esc(v)}" aria-pressed="${OB[key] === v}">${esc(t)}</button>`).join('')}</div>`;
  const more = (t, body) => `<div class="obmore"><button data-act="obMore" aria-expanded="${OB.more}">${t}${ic('right')}</button>${OB.more ? `<div class="stack">${body}</div>` : ''}</div>`;
  const Q = {
    ciao: () => ['Partiamo da te.', 'Quattro domande da toccare, meno di un minuto: così gli outfit ti somigliano.',
      `<label class="f"><span>Come ti chiami?</span><input type="text" id="ob-name" data-ob="name" maxlength="30" value="${esc(OB.name)}" placeholder="Il tuo nome" autocomplete="given-name"></label>
      <div class="gap8"><p class="obq">Come preferisci che l’app ti parli?</p>${one('form', [['f', 'Al femminile'], ['m', 'Al maschile'], ['n', 'Neutro']])}</div>`],
    stile: () => ['Quali look metteresti?', 'Tocca quelli che ti piacciono, fino a 3.',
      `<div class="obst">${STYLES.map(s => { const on = OB.styles.includes(s), L = obLook(s); return `<button class="${on ? 'on' : ''}" style="--c:${L[0]}" data-act="obT" data-k="styles" data-v="${s}" aria-pressed="${on}"><span>${obArt(L)}${tick(on)}</span><b>${s}</b></button>`; }).join('')}</div>`],
    giornate: () => ['Per cosa ti vesti di solito?', 'Tocca tutto quello che fa parte della tua vita.',
      `<div class="oboc">${OCC.map(([id, l]) => { const on = OB.occ.includes(l), [c, d] = OBOCC[id]; return `<button class="${on ? 'on' : ''}" style="--c:${c}" data-act="obT" data-k="occ" data-v="${esc(l)}" aria-pressed="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><b>${esc(l)}</b>${tick(on)}</button>`; }).join('')}</div>
      <div class="gap8"><p class="obq">La mattina, cosa conta di più? <span>Fino a 2</span></p>${chips('aim', AIMS)}</div>`],
    colori: () => ['Con quali colori stai bene?', 'Scegli una o più palette.',
      `<div class="obpa">${OBPAL.map(([t, cs], i) => { const on = obPalOn(cs); return `<button class="${on ? 'on' : ''}" data-act="obPal" data-v="${i}" aria-pressed="${on}"><span>${cs.map(c => `<i style="background:${HEX[c]}"></i>`).join('')}</span><b>${t}</b>${tick(on)}</button>`; }).join('')}</div>
      ${more('Scegli colore per colore', `<p class="muted sm" style="margin:0">Un tocco se lo ami, due tocchi se lo eviti, tre per toglierlo.</p><div class="obcol">${COLORS.map(([c, h]) => { const st = OB.love.includes(c) ? 'love' : OB.avoid.includes(c) ? 'avoid' : ''; return `<button class="${st}" data-act="obCol" data-v="${c}" aria-label="${c}${st === 'love' ? ': lo ami' : st === 'avoid' ? ': lo eviti' : ''}"><span style="background:${h}">${st ? `<i>${ic(st === 'love' ? 'heart' : 'x')}</i>` : ''}</span>${c}</button>`; }).join('')}</div>`)}`],
    dettagli: () => ['Come ti piacciono i capi?', 'Ultima cosa, poi si parte.',
      `<div class="obfit">${FITS.map((f, i) => `<button class="${OB.fit === f ? 'on' : ''}" data-act="obOne" data-k="fit" data-v="${f}" aria-pressed="${OB.fit === f}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${SH.tshirt}" transform="translate(50 50) scale(${[.62, .8, 1][i]} ${[.82, .86, .96][i]}) translate(-50 -50)"/></svg><b>${f}</b></button>`).join('')}</div>
      <div class="gap8"><p class="obq">Non indossi mai… <span>Se c’è qualcosa</span></p>${chips('never', NEVER)}</div>
      ${more('Altri dettagli, se ti va', `<div class="gap8"><p class="obq">Caldo o freddo</p>${one('temp', TEMPS)}</div><div class="gap8"><p class="obq">Quanti accessori?</p>${one('acc', ACCS)}</div>
      <div class="gap8"><p class="obq">Consigli sul trucco</p><div class="chips wrap">${MK_LOOKS.map(([v, t]) => `<button class="chip ${OB.mk === v ? 'on' : ''}" data-act="obOne" data-k="mk" data-v="${esc(v)}" aria-pressed="${OB.mk === v}">${esc(t)}</button>`).join('')}</div></div>${OB.mk && OB.mk !== 'no' ? `<div class="gap8"><p class="obq">Quanto tempo ci dedichi?</p>${one('mkt', MK_TIMES)}</div>` : ''}`)}`],
    pronto: () => { const st = OB.styles.length ? OB.styles : ['Casual'], L = obLook(st[0]), pal = (OB.love.length ? OB.love : (STY[st[0].toLowerCase()] || STY.casual).pal).slice(0, 7);
      return [OB.name.trim() ? `Ci siamo, ${esc(OB.name.trim())}.` : 'Ci siamo.', 'Gli outfit partiranno da qui. Puoi cambiare tutto quando vuoi, da Tu.',
      `<div class="obfin" style="--c:${L[0]}"><div class="obfl">${st.map(s => obArt(obLook(s))).join('')}</div><div class="obft"><h2>${OB.styles.length ? st.map(esc).join(' · ') : 'Il tuo stile'}</h2><div class="obdots">${pal.map(c => `<i style="background:${HEX[c]}"></i>`).join('')}</div>${OB.occ.length ? `<p>${OB.occ.map(esc).join(', ')}</p>` : ''}</div></div>
      <button class="ck ${OB.sample ? 'on' : ''}" data-act="obS" aria-pressed="${OB.sample}" style="border:0"><span class="bx">${OB.sample ? ic('check') : ''}</span><span>Parti con un armadio di esempio (22 capi, 3 outfit). Potrai cancellarlo quando vuoi.</span></button>`]; }
  };
  const [h, sub, body] = Q[k]();
  const hero = k === 'ciao' ? `<div class="obhero" aria-hidden="true">${['Casual', 'Romantico', 'Business'].map(s => `<span style="--c:${obLook(s)[0]}">${obArt(obLook(s))}</span>`).join('')}</div>` : '';
  return `<div class="ob ob-${k} ${fresh ? 'obin' : ''}"><div class="obtop"><button class="btn ib ghost" data-act="obBack" aria-label="${OB.edit && !n ? 'Chiudi' : 'Indietro'}" ${!n && !OB.edit ? 'style="visibility:hidden"' : ''}>${ic(OB.edit && !n ? 'x' : 'left')}</button>
    <div class="obbar" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${n + 1}" aria-label="Domanda ${n + 1} di ${steps.length}">${steps.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>${!last && !OB.edit ? `<button class="btn ghost obskip" data-act="obSkip">Salta tutto</button>` : '<span style="width:44px"></span>'}</div>
  <div class="stack">${hero}<div class="gap8"><h1>${h}</h1><p class="muted" style="margin:0">${sub}</p></div>${body}</div>
  <div class="obfoot"><button class="btn pri full" data-act="${last ? 'obGo' : 'obNext'}">${last ? (OB.edit ? 'Salva le risposte' : 'Apri il mio armadio') : k === 'ciao' ? 'Iniziamo' : obDone(k) ? 'Avanti' : 'Salta questa'}</button></div></div>`;
}
const obName = () => { const e = $('#ob-name'); if (e) OB.name = e.value; };

let TODAY = {ids: null, occ: 'casual', style: '', sea: ''};
function vOggi() {
  const p = S.profile, w = W(), t = today(), plan = S.plans[t], h = new Date().getHours();
  const hi = h < 5 ? 'Buonasera' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const ci = (COND.find(c => c[0] === w.cond) || COND[1]);
  if (!TODAY.ids || TODAY.ids.some(id => !itemById(id))) TODAY.ids = dressMe(TODAY.occ, w, null, TODAY.style, TODAY.sea);
  const st = stats(), pids = planIds(plan);
  const SLEEP = st.sleeping.length && S.items.length ? `<button class="card row" style="width:100%;text-align:left;cursor:pointer;gap:14px" data-act="go" data-to="stats"><div class="ph" style="width:56px;aspect-ratio:4/5;flex:none">${pic(st.sleeping[0])}</div><div style="flex:1"><b>${st.sleeping.length} capi riposano da più di 2 mesi</b><div class="muted sm">Rimettili in circolo o valuta di donarli.</div></div>${ic('right')}</button>` : '';
  const TL = looksOf(t), nw = TL.findIndex(l => !l.worn), li = TL.length ? Math.min(TL.length - 1, TODAY.li ?? (nw === -1 ? TL.length - 1 : nw)) : 0, CL = TL[li];
  const todayCard = TL.length ? `<div class="card gap16 tcard"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><p class="tc-tag">${ic(CL.worn ? 'check' : 'cal')}${TL.length > 1 ? `Oggi · ${TL.length} outfit` : CL.worn ? 'Indossato oggi' : 'Il tuo look di oggi'}</p><h3 class="tc-t">${esc((CL.outfit && (S.outfits.find(o => o.id === CL.outfit) || {}).name) || lookName(CL, li, TL.length))}</h3>${plan.note ? `<p class="muted sm">${esc(plan.note)}</p>` : ''}</div></div>
    ${TL.length > 1 ? `<div class="chips">${TL.map((l, k) => `<button class="chip ${k === li ? 'on' : ''}" data-act="todayLook" data-v="${k}">${l.worn ? ic('check') : ''}${esc(lookName(l, k, TL.length))}${l.time ? ' · ' + esc(l.time) : ''}</button>`).join('')}</div>` : ''}<div class="tc-stage">${collage(lookIds(CL))}</div>${mkLook(t, CL)}
    <div class="tc-acts">${CL.worn ? `<span class="btn tc-done" style="cursor:default">${ic('check')}Indossato</span>` : `<button class="btn pri" data-act="wearLook" data-d="${t}" data-l="${CL.id}">${ic('check')}L'ho indossato</button>`}<button class="btn" data-act="day" data-d="${t}">${TL.length > 1 ? 'Gestisci' : 'Cambia o aggiungi'}</button></div></div>`
  : `<div class="card gap16 dmcard tcard"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><p class="tc-tag">${ic('spark')}Dress me · per oggi</p><h3 class="tc-t">${esc(styledName(TODAY.ids, TODAY.style))}</h3></div><button class="btn ib" data-act="shuffle" aria-label="Mescola">${ic('shuffle')}</button></div>
    <div class="gap8 tc-opts"><p class="over">Occasione</p><div class="chips">${chipsHtml(OCC, TODAY.occ, 'todayOcc')}</div><p class="over">Stile che vuoi ottenere</p><div class="chips">${styleChips(TODAY.style, 'todayStyle')}</div><p class="over">Stagione${TODAY.sea ? ` · <span style="text-transform:none;letter-spacing:0;font-weight:500">outfit pensato per ${seaArt(TODAY.sea)}, non per il meteo di oggi</span>` : ''}</p><div class="chips">${seaChips(TODAY.sea, 'todaySea')}</div></div>
    ${S.items.length ? '<div class="tc-stage">' + collage(TODAY.ids) + '</div>' + accPanel(TODAY.ids, 'accT', TODAY) + styleAdvice(TODAY.ids, TODAY.style, true) + mkPanel(TODAY.ids, TODAY.occ, todayMk(), 'today') : `<div class="empty">Aggiungi qualche capo e ti propongo un outfit ogni mattina.</div>`}
    <div class="tc-acts three"><button class="btn pri" data-act="planToday">${ic('check')}Lo metto oggi</button><button class="btn" data-act="saveSug">Salva outfit</button><button class="btn ai" data-act="stylist">${ic('spark')}Stylist AI</button></div></div>`;
  return `<div class="stack oggi">${verifyBanner()}<div class="top ohero" data-tod="${h < 5 || h >= 21 ? 'notte' : h < 12 ? 'mattina' : h < 18 ? 'giorno' : 'sera'}" style="position:relative"><button class="avtop" data-act="go" data-to="profilo" aria-label="Il tuo profilo">${avatarHtml(44)}</button><div style="padding-right:56px"><div class="orow"><p class="odate">${ic(h < 5 || h >= 21 ? 'moon' : 'sun')}${esc(fmtDay(t))}</p><button class="wxchip ${w.alert ? 'al' : ''}" data-c="${esc(w.cond)}" data-act="weather" aria-label="Meteo: ${esc(w.temp)}°, ${esc(w.phrase && w.auto !== false ? w.phrase : ci[1])}. Tocca per i dettagli">${ic(w.alert ? 'temp' : ci[2])}<b>${esc(w.temp)}°</b><span>${esc(w.phrase && w.auto !== false ? w.phrase : ci[1])}</span></button></div><h1>${isBday() ? 'Buon compleanno' : hi}${uName() ? ', ' + esc(uName()) : ''}${isBday() ? '!' : '.'}</h1>${greetLine() ? `<p class="greet">${esc(greetLine())}</p>` : ''}${isBday() ? `<button class="chip" style="margin-top:8px" data-act="bdayCard">${ic('share')}La tua card di auguri</button>` : ''}${p.noQuote ? '' : `<p class="quote">${esc(quoteOfDay())}</p>`}${uName() ? '' : `<button class="btn ghost" style="min-height:0;padding:4px 0;font-size:14px;text-decoration:underline" data-act="askName">Come ti chiami?</button>`}</div></div>
  ${giftBand()}
  <div class="gap8"><div class="row between"><p class="over oh" style="--oc:#4F7DF0">${ic('cal')}Questa settimana</p><button class="btn ghost sm" data-act="go" data-to="agenda">Agenda ${ic('right')}</button></div>
  <div class="week">${weekDays().map(d => `<button class="day ${d === t ? 'today' : d < t ? 'past' : ''}" data-act="day" data-d="${d}"><span class="xs">${parse(d).toLocaleDateString(LOC, {weekday: 'short'}).replace('.', '')}</span><b>${parse(d).getDate()}</b>${wkWx(w, d)}${S.plans[d] ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>${!looksOf(addDays(t, 1)).length || [1, 2, 3, 4, 5, 6].filter(k => looksOf(addDays(t, k)).length).length < 4 ? `<button class="wpband" data-act="wpOpen"><span class="wpb-i">${ic('spark')}</span><span class="gr"><b>Pianifica la settimana con l’AI</b><span>7 outfit diversi, con il meteo e i tuoi impegni</span></span>${isPrem() ? ic('right') : '<span class="ptag">Premium</span>'}</button>` : ''}</div>
  ${todayCard}
  ${perTe([rdCard(), starterTile(), memoryCard(), recapBanner(), momentCard(), SLEEP])}
  ${activeGoals().some(g => gProg(g).pct > 0) ? `<div class="gap8"><div class="row between"><p class="over oh" style="--oc:#3FB37A">${ic('target')}I tuoi obiettivi</p><button class="btn ghost sm" data-act="go" data-to="obiettivi">Tutti ${ic('right')}</button></div><div class="card gap16">${activeGoals().filter(g => gProg(g).pct > 0).slice(0, 2).map(g => goalMini(g)).join('')}</div></div>` : ''}
  <div class="gap8"><div class="row between"><p class="over oh" style="--oc:#8B5CF6">${ic('spark')}Strumenti</p><button class="btn ghost sm" data-act="go" data-to="profilo">Tutti ${ic('right')}</button></div><div class="qtools" role="list">${[['armocromia', 'palette', 'Armocromia', 'var(--blush)'], ['stats', 'stats', 'Statistiche', 'var(--sage)'], ['consulente', 'ai', 'Consulente', 'var(--lilac)'], ['valigia', 'trip', 'Valigia', 'var(--butter)'], ['wishlist', 'heart', 'Wishlist', 'var(--blush)'], ['agenda', 'plan', 'Agenda', 'color-mix(in srgb,var(--clay) 45%,var(--surface))'], ['taglie', 'tape', 'Taglie', 'var(--lilac)']].map(([to, i, l, c]) => `<button class="qt" role="listitem" style="--tc:${c}" data-act="go" data-to="${to}"><span>${cic(i, 30)}</span><b>${l}</b></button>`).join('')}</div></div></div>`;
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
  return `<div class="stack"><div class="top"><div><p class="over valrow">Il tuo guardaroba<button class="valeye" data-act="valToggle" aria-label="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}" title="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}">${ic(valHidden() ? 'eye' : 'eyeoff')}</button></p><h1>${LANG === 'en' ? 'Wardrobe' : 'Armadio'}</h1></div><button class="btn pri" data-act="addItem">${ic('plus')}Aggiungi</button></div>
  ${mkTabs('armadio')}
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
  ${S.items.length < 20 && !uc && !q && !nf ? `<button class="bulkband" data-act="batch" data-v="c"><span class="bb-i">${ic('cam')}</span><span class="gr"><b>Carica tanti capi in una volta</b><span>Scegli fino a 15 foto: lo sfondo si toglie da solo</span><span class="bb-bar"><i style="width:${Math.min(100, S.items.length / 20 * 100)}%"></i></span><span class="xs">${S.items.length} di 20 capi · con 20 gli outfit diventano molto più vari</span></span>${ic('right')}</button>` : ''}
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
  <button class="card akentry" data-act="go" data-to="pareri"><span class="tumi" style="--c:var(--clay)">${ic('chat')}</span><span class="gr"><b>Pareri ricevuti</b>${askBadge()}<span class="muted xs" style="display:block">${ASK.list.length ? `${ASK.list.length} domand${ASK.list.length === 1 ? 'a' : 'e'} · le risposte arrivano qui` : 'Chiedi a un’amica o a un amico come ti sta un outfit'}</span></span>${ic('right')}</button>
  ${S.outfits.length ? `<div class="srch">${ic('search')}<input type="search" id="oq" data-in="oq" value="${esc(UI.oq)}" placeholder="Cerca un outfit per nome" aria-label="Cerca outfit"></div>` : ''}
  ${lbs.length > 1 ? `<div class="gap8"><p class="over oh" style="--oc:#E2457E">${ic('folder')}Lookbook</p><div class="chips catchips">${chipsHtml(lbs.map(l => [l, l === 'tutti' ? 'Tutti' : l]), UI.lb, 'lb')}</div></div>` : ''}
  <div class="row between"><span class="muted sm">${list.length} outfit${oq ? ` per “${esc(UI.oq.trim())}”` : ''}</span>${list.length ? gridSeg() : ''}</div>
  ${list.length ? `<div class="ogrid c${UI.cols}">${list.map(o => { const cs = (o.items || []).map(itemById).filter(Boolean).map(i => HEX[i.color]).filter(Boolean), n = (o.items || []).filter(itemById).length, tags = [...new Set([STY[o.style] ? STY[o.style].l : '', (OCC.find(x => x[0] === o.occ) || [, ''])[1], o.season || ''].filter(Boolean))].filter(t => t !== o.lookbook).slice(0, o.lookbook ? 1 : 2);
    return `<button class="tile otile" style="--g1:${cs[0] || 'transparent'};--g2:${cs[1] || cs[0] || 'transparent'}" data-act="outfit" data-id="${o.id}"><div class="ocw">${collage(o.items)}</div><div class="nm">${esc(o.name)}</div>${tags.length || o.lookbook ? `<div class="otags">${o.lookbook ? `<span class="lb">${esc(o.lookbook)}</span>` : ''}${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}<div class="odots">${cs.slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('')}<span>${n} ${n === 1 ? 'capo' : 'capi'}</span></div></button>`; }).join('')}</div>` : `${oq ? `<div class="empty"><h3>Nessun outfit trovato</h3><p>Prova con un'altra parola: cerco nel nome, nel lookbook, nello stile e nei capi.</p><button class="btn" data-act="oqClear">Mostra tutti</button></div>` : ''}${oq ? '' : `<div class="empty"><h3>Nessun outfit ancora</h3><p>Componine uno a mano, chiedi allo stylist o lascia fare a Dress me.</p></div>`}`}</div>`;
}

const relDay = d => { const n = Math.round((parse(d) - parse(today())) / 864e5); return n === 0 ? 'Oggi' : n === 1 ? 'Domani' : n === -1 ? 'Ieri' : n > 1 ? `Tra ${n} giorni` : `${-n} giorni fa`; };
function vAgenda() {
  const [y, m] = UI.month.split('-').map(Number), first = new Date(y, m - 1, 1), k = (first.getDay() - WK0() + 7) % 7, t = today();
  const days = [...Array(42)].map((_, i) => ymd(new Date(y, m - 1, 1 - k + i)));
  const weeks = days.slice(35).every(d => d.slice(0, 7) !== UI.month) ? days.slice(0, 35) : days;
  const title = first.toLocaleDateString(LOC, {month: 'long'}), year = first.getFullYear();
  const up = Object.keys(S.plans).filter(d => d >= t && looksOf(d).length).sort().slice(0, 6);
  const nMonth = Object.keys(S.plans).filter(d => d.slice(0, 7) === UI.month && looksOf(d).length).length;
  const isNow = UI.month === t.slice(0, 7);
  return `<div class="stack">${backBtn('oggi')}
  <div class="aghead"><div><p class="over">Pianifica i tuoi look</p><h1><span class="agm">${esc(title)}</span> <span class="agy">${year}</span></h1></div>
    <div class="row agnav">${isNow ? '' : `<button class="chip" data-act="monNow">Oggi</button>`}<button class="btn ib" data-act="mon" data-v="-1" aria-label="Mese precedente">${ic('left')}</button><button class="btn ib" data-act="mon" data-v="1" aria-label="Mese successivo">${ic('right')}</button></div></div>
  <button class="wpband" data-act="wpOpen"><span class="wpb-i">${ic('spark')}</span><span class="gr"><b>Pianifica la settimana con l’AI</b><span>7 outfit diversi, con il meteo e i tuoi impegni</span></span>${isPrem() ? ic('right') : '<span class="ptag">Premium</span>'}</button>
  <div class="agsum"><span>${ic('calcheck')}<b>${nMonth}</b> ${nMonth === 1 ? 'giorno pianificato' : 'giorni pianificati'} a ${esc(title)}</span>${up.length ? `<span>${ic('spark')}Prossimo look: <b>${esc(relDay(up[0]).toLowerCase())}</b></span>` : ''}</div>
  <div class="agcal"><div class="month">${(WK0() === 0 ? ['D', 'L', 'M', 'M', 'G', 'V', 'S'] : ['L', 'M', 'M', 'G', 'V', 'S', 'D']).map(d => `<div class="h">${d}</div>`).join('')}${weeks.map(d => { const p = S.plans[d], its = planIds(p).map(itemById).filter(Boolean).slice(0, 3), on = p && looksOf(d).length;
    return `<button class="md ${d.slice(0, 7) !== UI.month ? 'out' : ''} ${d === t ? 'today' : ''} ${on ? 'planned' : ''} ${d < t ? 'past' : ''}" data-act="day" data-d="${d}" aria-label="${esc(fmtDay(d))}${on ? ', look in programma' : ''}"><span class="mdn">${parse(d).getDate()}</span>${its.length ? `<span class="cs">${its.map(i => `<i style="background:${HEX[i.color] || '#999'}"></i>`).join('')}</span>` : ''}</button>`; }).join('')}</div>
    <p class="aghint xs muted">${ic('plus')}Tocca un giorno per scegliere l’outfit o segnare un evento</p></div>
  <div class="gap8"><p class="over">In arrivo</p>${up.length ? `<div class="agtl">${up.map(d => { const p = S.plans[d], L = looksOf(d), o = S.outfits.find(x => x.id === p.outfit), its = planIds(p).map(itemById).filter(Boolean), r = ready(d), dt = parse(d);
    return `<button class="agi ${d === t ? 'now' : ''}" data-act="day" data-d="${d}"><span class="agd"><b>${dt.getDate()}</b><span>${esc(dt.toLocaleDateString(LOC, {month: 'short'}).replace('.', ''))}</span></span>
      <span class="agc"><span class="row between" style="flex-wrap:nowrap;gap:8px"><span class="agrel">${esc(relDay(d))} · ${esc(dt.toLocaleDateString(LOC, {weekday: 'long'}))}</span>${ic('right')}</span>
        <b class="agn">${esc(o ? o.name : 'Outfit libero')}${L.length > 1 ? ` <span class="muted sm">+ altri ${L.length - 1}</span>` : ''}</b>
        ${p.note ? `<span class="agnote sm">${ic('note')}${esc(p.note)}</span>` : ''}
        ${its.length ? `<span class="agpics">${its.slice(0, 5).map(i => `<span>${pic(i)}</span>`).join('')}${its.length > 5 ? `<span class="more">+${its.length - 5}</span>` : ''}</span>` : ''}
        ${L.length && !r.ok ? `<span class="xs rdw">${r.todo.length === 1 ? '1 cosa da sistemare' : r.todo.length + ' cose da sistemare'}</span>` : ''}</span></button>`; }).join('')}</div>`
    : `<div class="agempty">${cic('plan', 40)}<div><b>Niente in programma</b><p class="muted sm" style="margin:4px 0 0">Tocca un giorno del calendario per assegnare un outfit o un evento: la mattina lo trovi già pronto in Oggi.</p></div></div>`}</div></div>`;
}

/* intestazione di sezione con icona e interruttore, usati nelle pagine rinnovate */
const secHd = (icn, c, t, d) => `<div class="sh-h"><span class="sh-i" style="--c:${c}">${ic(icn)}</span><span class="gr"><h3>${t}</h3>${d ? `<p class="muted xs">${d}</p>` : ''}</span></div>`;
const swBtn = (on, act, lab) => `<button class="gsw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${lab}" data-act="${act}"><i></i></button>`;
const segHtml = (list, cur, act, lab) => `<div class="pzseg" role="radiogroup" aria-label="${lab}">${list.map(([k, l, i]) => `<button class="${cur === k ? 'on' : ''}" data-act="${act}" data-v="${k}" role="radio" aria-checked="${cur === k}">${i ? ic(i) : ''}<span>${l}</span></button>`).join('')}</div>`;
function vPersonalizza() {
  const p = S.profile || {}, av = avOf();
  const MESI = ['', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  return `<div class="stack pz">${backBtn('profilo')}<div><p class="over">Il tuo profilo</p><h1>Personalizza</h1><p class="muted">Come ti chiami, come ti parla l’app e come appare.</p></div>
  <section class="pzhero">
    <div class="pzav"><div class="pzav-in">${avatarHtml(96)}</div></div>
    <div class="pzwho"><b>${esc(p.name || 'Il tuo nome')}</b><span>${p.motto ? `“${esc(p.motto)}”` : 'Scegli come apparire nell’app'}</span></div>
    ${segHtml([['initial', 'Iniziale', 'user'], ['icon', 'Icona', 'heart'], ['photo', 'Foto', 'cam']], av.type, 'avType', 'Foto o avatar')}
    ${av.type === 'photo' ? `<div class="pzrow"><label class="btn" style="cursor:pointer">${ic('cam')}${av.photo ? 'Cambia foto' : 'Scegli una foto'}<input type="file" accept="image/*" data-file="avatar" hidden></label>${av.photo ? `<button class="btn ghost" data-act="avDel">Togli</button>` : ''}</div><p class="muted xs" style="margin:0">Visibile solo a te. Viene ritagliata al centro.</p>` : ''}
    ${av.type === 'icon' ? `<div class="avpick">${AVI.map(n => `<button class="${av.icon === n ? 'on' : ''}" data-act="avIcon" data-v="${n}" aria-label="Icona ${n}">${cic(n, 30)}</button>`).join('')}</div>` : ''}
    ${av.type !== 'photo' ? `<div class="avcol">${AVC.map(([k, h]) => `<button class="${av.color === k ? 'on' : ''}" style="background:${h}" data-act="avColor" data-v="${k}" aria-label="Colore ${k}"></button>`).join('')}</div>` : ''}
  </section>
  <section class="card scard">${secHd('user', '#E2457E', 'Chi sei', 'Nome, motto e compleanno')}
    <label class="f"><span>Nome</span><input type="text" data-in="pname" value="${esc(p.name || '')}"></label>
    <label class="f"><span>Il tuo motto di stile · facoltativo</span><input type="text" data-in="pmotto" maxlength="60" value="${esc(p.motto || '')}" placeholder="Es. Meno ma meglio"></label>
    <div class="f"><span>Il tuo compleanno · facoltativo</span><div class="pzbd"><select data-in="bdD" aria-label="Giorno">${['', ...Array.from({length: 31}, (_, i) => String(i + 1).padStart(2, '0'))].map(v => `<option value="${v}" ${(p.bday || '').slice(3) === v ? 'selected' : ''}>${v ? +v : 'Giorno'}</option>`).join('')}</select><select data-in="bdM" aria-label="Mese">${MESI.map((m, i) => `<option value="${i ? String(i).padStart(2, '0') : ''}" ${i && (p.bday || '').slice(0, 2) === String(i).padStart(2, '0') ? 'selected' : ''}>${m || 'Mese'}</option>`).join('')}</select></div><p class="muted xs" style="margin:6px 0 0">Solo giorno e mese, per farti gli auguri.</p></div>
  </section>
  <section class="card scard">${secHd('chat', '#4F7DF0', 'Come ti parla l’app', 'Le frasi dell’app si adattano a te')}
    ${segHtml([['f', 'Al femminile'], ['m', 'Al maschile'], ['n', 'Neutro']], p.form || 'f', 'pForm', 'Come ti parla l’app')}
    <label class="f"><span>Nome del tuo assistente</span><input type="text" data-in="pbot" maxlength="${BOTMAX}" value="${esc(p.botName || '')}" placeholder="${BOT}" autocomplete="off"></label>
  </section>
  <section class="card scard">${secHd('drop', '#C8643E', 'Tema dell’app', 'Il colore di pulsanti e dettagli. Funzionano anche in modalità scura.')}
    <div class="accents">${THEMES.map(([k, l, a, g]) => `<button class="acc ${accentNow() === k ? 'on' : ''}" data-act="pAccent" data-v="${k}" aria-pressed="${accentNow() === k}"><span class="accp" style="background:${g}"><i style="background:${a}"></i><i></i><i></i></span><b>${l}</b>${thTag(k)}</button>`).join('')}
    ${(() => { const A = armo(), on = accentNow() === 'armo', x = A ? armoAccent() : null;
      return `<button class="acc armo-t ${on ? 'on' : ''}" data-act="pAccent" data-v="armo" aria-pressed="${on}">
      <span class="armo-bg" style="background:${A ? `linear-gradient(120deg,${A.pal.slice(0, 6).map(c => c[1]).join(',')})` : 'linear-gradient(120deg,#F2A27A,#E58FA8,#8FB0D6,#A9B89A,#C49A6C)'}"></span>
      <span class="armo-in"><span class="armo-prev" style="${x ? `--pa:${x.acc};--pt:color-mix(in srgb,${x.tint} 22%,#FBF8F4)` : ''}"><i></i><i></i><i></i><u></u></span>
      <span class="armo-tx"><b>La mia armocromia</b><span class="xs">${A ? esc(A.l) : 'Scopri prima la tua stagione'}</span>
      ${A ? `<span class="armo-dots">${A.pal.slice(0, 8).map(c => `<i style="background:${c[1]}"></i>`).join('')}</span>` : ''}</span>
      ${thTag('armo')}</span></button>`; })()}</div>
    ${armo() ? `<div class="pzline"><span class="gr"><b class="sm">Intensità di “La mia armocromia”</b><span class="muted xs" style="display:block">${armoInt() === 'sobria' ? 'Toni profondi: blu, verdi, cammello. Rosa e fucsia solo nei dettagli.' : 'Tutti i colori della tua palette, pieni e luminosi.'}</span></span></div>${segHtml([['vivace', 'Vivace'], ['sobria', 'Sobria']], armoInt(), 'armoInt', 'Intensità del tema')}` : `<p class="muted xs" style="margin:0">Per il tema “La mia armocromia” scopri prima la tua armocromia.</p>`}
  </section>
  <section class="card scard">${secHd('moon', '#8B5CF6', 'Chiaro o scuro', '')}
    <div class="themes" role="radiogroup" aria-label="Aspetto">${[['auto', 'Automatico', 'Come il telefono'], ['light', 'Chiaro', 'Sempre chiaro'], ['dark', 'Scuro', 'Sempre scuro']].map(([k, l, d]) => `<button class="thm ${themeNow() === k ? 'on' : ''}" data-act="theme" data-v="${k}" role="radio" aria-checked="${themeNow() === k}"><span class="thp ${k}"><i></i><i></i></span><b>${l}</b><span class="xs muted">${d}</span></button>`).join('')}</div>
  </section>
  <section class="card scard">${secHd('spark', '#E0A22A', 'Stile delle icone', '')}
    <div class="themes ic4">${[['soft', 'Morbide', 'Linee e colori pieni'], ['glass', 'Vetro', 'Trasparenze e sfumature'], ['pixel', 'Pixel', 'Stile 8 bit'], ['sticker', 'Adesivi', 'Bordo bianco e ombra']].map(([k, l, d]) => `<button class="thm ${iconStyle() === k ? 'on' : ''}${icLocked(k) ? ' lk' : ''}" data-act="iconStyle" data-v="${k}" aria-pressed="${iconStyle() === k}"><span class="row" style="gap:6px;flex-wrap:nowrap">${['heart', 'stats', 'trip'].map(n => k === 'glass' ? glSvg(n, 30) : k === 'pixel' ? pxSvg(n, 32) : k === 'sticker' ? stSvg(n, 32) : `<svg class="cic" viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="#1A1714" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${CI[n]}</svg>`).join('')}</span><b>${l}</b><span class="xs muted">${d}</span>${icTag(k)}</button>`).join('')}</div>
  </section>
  <section class="card scard"><div class="pzline">${secHd('sun', '#E0A22A', 'Frase del giorno', 'Un pensiero di stile sotto il saluto, in Oggi')}${swBtn(!p.noQuote, 'qToggle', 'Frase del giorno')}</div>
    ${p.noQuote ? '' : hasLv(3) ? `<div class="chips">${QSETS.map(([k, l]) => `<button class="chip ${qSet() === k ? 'on' : ''}" data-act="qSet" data-v="${k}">${l}</button>`).join('')}</div>` : `<p class="muted xs pzlock">${ic('lock')}Al livello 3 si sbloccano i consigli pratici e le curiosità di moda.</p>`}
  </section>
  <section class="card scard" data-notr>${secHd('flag', '#3FB37A', 'Lingua · Language', '')}${segHtml([['it', 'Italiano'], ['en', 'English']], LANG, 'setLang', 'Lingua')}</section>
  <section class="card scard">${secHd('eye', '#0F8B8D', 'Lettura e movimento', '')}
    <div class="gap8"><b class="sm">Dimensione del testo</b>${segHtml([['n', 'Normale'], ['l', 'Grande'], ['xl', 'Molto grande']], p.textSize || 'n', 'pText', 'Dimensione del testo')}</div>
    <div class="pzline"><span class="gr"><b class="sm">Riduci le animazioni</b><span class="muted xs" style="display:block">Niente coriandoli, rotazioni e transizioni</span></span>${swBtn(!!p.calm, 'pCalm', 'Riduci le animazioni')}</div>
  </section>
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
  <button class="card row tastec" data-act="tasteEdit">${filo(40)}<span class="gr"><b>${p.taste ? 'Le tue risposte di stile' : 'Aiutaci a conoscerti meglio'}</b><span class="muted sm">${p.taste ? 'Colori, priorità e capi da evitare: tocca per cambiarli' : 'Quattro domande veloci per avere outfit più adatti a te'}</span></span>${ic('right')}</button>
  <button class="card tusum" data-act="prefsOpen"><span class="gr"><span class="over">Il tuo stile</span><span class="tusv">${(p.styles || []).length ? (p.styles || []).map(esc).join(' · ') : 'Scegli i tuoi stili'}</span><span class="tusr"><span>${ic('cal')}${(p.occ || []).length ? (p.occ || []).map(esc).join(', ') : 'Occasioni'}</span><span>${ic('ruler')}${esc(p.fit || 'Vestibilità')}</span></span></span><span class="tused">${ic('edit')}</span></button>
  <div class="card tumenu" style="padding:4px 16px">${[['obiettivi', 'flag', 'Obiettivi e medaglie', 'Sfide, punti e livelli', '#E0A22A'], ...premItems(), ['personalizza', 'wear', 'Personalizza profilo', 'Foto, nome, temi e icone', '#E2457E'], ['anno', 'year', `Il tuo ${recapYear()} nell’armadio`, 'Il riepilogo del tuo anno', '#E0A22A'], ['stats', 'stats', 'Statistiche', 'Costo per uso, colori, abitudini', '#3FB37A'], ['wishlist', 'heart', 'Wishlist', 'I capi che desideri', '#F0643A'], ['valigia', 'trip', 'Valigia', 'Liste per i viaggi', '#4F7DF0'], ['armocromia', 'palette', 'Armocromia', 'I colori che ti valorizzano', '#8B5CF6'], ['consulente', 'ai', 'Consulente stile', 'Una foto, un parere AI', '#E2457E'], ['agenda', 'plan', 'Agenda', 'Outfit ed eventi della settimana', '#C8643E'], ['taglie', 'tape', 'Taglie', 'Trova la taglia giusta', '#0F8B8D']].map(([to, i, l, d, c]) => `<button class="li" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;cursor:pointer;text-align:left;min-height:64px" data-act="go" data-to="${to}"><span class="tumi" style="--c:${c}">${cic(i, 28)}</span><span class="gr"><b>${l}</b><span class="muted xs" style="display:block">${d}</span></span>${ic('right')}</button>`).join('')}</div>
  <div class="gap8"><p class="over">Aiuto</p><div class="card tumenu" style="padding:4px 16px"><button class="li tuli" data-act="ntOpen"><span class="tumi" style="--c:#4F7DF0">${ic('bell')}</span><span class="gr"><b>Notifiche</b><span class="muted xs" style="display:block">${ntPrefs().on ? 'Attive · outfit del mattino, eventi e viaggi' : 'Outfit del mattino, eventi e viaggi'}</span></span>${ic('right')}</button><button class="li tuli" data-act="fbOpen"><span class="tumi" style="--c:var(--clay)">${ic('chat')}</span><span class="gr"><b>Scrivici</b><span class="muted xs" style="display:block">Un problema, un’idea, una domanda</span></span>${ic('right')}</button><button class="li tuli" data-act="rateApp"><span class="tumi" style="--c:#E0A22A">${ic('star')}</span><span class="gr"><b>Lascia una recensione</b><span class="muted xs" style="display:block">Ci aiuta tantissimo a farci conoscere</span></span>${ic('right')}</button></div></div>
  <div class="gap8"><p class="over">Account e dati</p>
  <p class="note">I tuoi dati sono salvati nel tuo account${USER.email ? ' (' + esc(USER.email) + ')' : ''}: li vedi solo tu, da qualsiasi dispositivo.</p>
  <div class="card tumenu" style="padding:4px 16px"><a class="li tuli" href="/api/auth/export" download="armadio-dati.json"><span class="tumi" style="--c:#3FB37A">${ic('copy')}</span><span class="gr"><b>Scarica i miei dati</b><span class="muted xs" style="display:block">Una copia di capi, outfit e agenda</span></span>${ic('right')}</a><button class="li tuli" data-act="rsOpen"><span class="tumi" style="--c:#4F7DF0">${ic('folder')}</span><span class="gr"><b>Ripristina da un file</b><span class="muted xs" style="display:block">Da una copia scaricata prima</span></span>${ic('right')}</button><button class="li tuli" data-act="aiPrivOpen"><span class="tumi" style="--c:#C8643E">${ic('spark')}</span><span class="gr"><b>AI e privacy</b><span class="muted xs" style="display:block">${aiConsented() ? 'Permesso dato' : 'Permesso non dato'}</span></span>${ic('right')}</button><button class="li tuli" data-act="adPrivacy"><span class="tumi" style="--c:#8B5CF6">${ic('eye')}</span><span class="gr"><b>Preferenze pubblicità</b></span>${ic('right')}</button><button class="li tuli" data-act="logout"><span class="tumi" style="--c:#8A8F98">${ic('right')}</span><span class="gr"><b>Esci</b></span>${ic('right')}</button></div>
  <div class="row tudanger"><button class="btn ghost danger sm" data-act="wipe">${ic('trash')}Svuota l'armadio</button><button class="btn ghost danger sm" data-act="delAcc">Elimina account</button></div>
  <p class="muted xs"><a href="/privacy">Privacy</a> · <a href="/terms">Termini di servizio</a></p></div></div>`;
}
function vStats() {
  const s = stats(), n = S.items.length || 1;
  const colors = Object.entries(s.colors).sort((a, b) => b[1] - a[1]);
  const missing = ['top', 'bottom', 'outer', 'shoes'].filter(k => !s.cats[k]).map(k => ({top: 'maglie o camicie', bottom: 'pantaloni o gonne', outer: 'un capospalla', shoes: 'scarpe'}[k]));
  const brights = colors.filter(c => !NEUTRAL.has(c[0])).length;
  const hd = (icn, c, t, d) => `<div class="sh-h"><span class="sh-i" style="--c:${c}">${ic(icn)}</span><span class="gr"><h3>${t}</h3>${d ? `<p class="muted xs">${d}</p>` : ''}</span></div>`;
  const li = (i, right, tone = '') => `<button class="srow" data-act="item" data-id="${i.id}"><span class="mini">${pic(i)}</span><span class="gr"><b>${esc(i.name)}</b><span class="muted xs">${(i.wears || []).length} ${(i.wears || []).length === 1 ? 'utilizzo' : 'utilizzi'}${lastWorn(i) ? ' · ultimo ' + daysAgo(lastWorn(i)) + ' giorni fa' : ' · mai indossato'}</span></span>${right ? `<span class="spill ${tone}">${right}</span>` : ''}</button>`;
  const r = 30, C = 2 * Math.PI * r, f = s.rate / 100;
  const best = s.withCpw.slice(0, 3), worst = s.withCpw.length > 3 ? s.withCpw.slice(-3).reverse().filter(i => !best.includes(i)) : [];
  const sl = s.sleeping.filter(i => !onSale(i));
  return `<div class="stack spage">${backBtn('oggi')}<div><p class="over">Come ti vesti davvero</p><h1>Statistiche</h1></div>
  <div class="shero"><div class="shero-top"><span class="sring" role="img" aria-label="${s.rate}% dei capi usati negli ultimi 30 giorni"><svg viewBox="0 0 76 76" width="76" height="76" aria-hidden="true"><circle cx="38" cy="38" r="${r}" fill="none" stroke="rgba(26,23,20,.12)" stroke-width="8"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="#1A1714" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/></svg><b>${s.rate}%</b></span>
    <span class="gr"><span class="over">Ultimi 30 giorni</span><b class="shero-t">${s.rate >= 70 ? 'Usi davvero il tuo armadio' : s.rate >= 40 ? 'Usi bene metà armadio' : 'Tanti capi riposano'}</b><span class="xs">${s.worn30} capi su ${S.items.length} indossati almeno una volta</span></span></div>
    <div class="skpi"><span><small>Capi</small><b>${S.items.length}</b></span><span><small class="valrow">Valore<button class="valeye" data-act="valToggle" aria-label="${valHidden() ? 'Mostra prezzi e valore' : 'Nascondi prezzi e valore'}">${ic(valHidden() ? 'eye' : 'eyeoff')}</button></small><b>${eur(s.value).replace(',00', '')}</b></span><span><small>Acquisti ${today().slice(0, 4)}</small><b>${s.intakeNew + s.intakeSecond}</b><em>${s.intakeSecond} usati</em></span></div></div>
  ${S.makeup.some(m => !m.done) ? (() => { const l = S.makeup.filter(m => !m.done), n2 = l.filter(m => mkState(m) === 'oltre').length, v = l.reduce((a, m) => a + (Number(m.price) || 0), 0); return `<button class="card row tastec" data-act="go" data-to="trucchi">${cic('lips', 34)}<span class="gr"><b>Beauty case: ${l.length} ${l.length === 1 ? 'prodotto' : 'prodotti'}</b><span class="muted sm">${v ? 'Valore ' + eur(v) + ' · ' : ''}${n2 ? `${n2} da sostituire` : 'niente da sostituire'}. Non conta nel valore dei vestiti.</span></span>${ic('right')}</button>`; })() : ''}
  <section class="card scard">${hd('coin', '#3FB37A', 'Costo per utilizzo', 'Prezzo diviso per le volte che l’hai indossato: più è basso, più il capo ti ha ripagato.')}
  ${s.withCpw.length ? `<p class="ssub"><i style="background:#3FB37A"></i>Ti hanno ripagato</p>${best.map(i => li(i, eur(cpw(i)), 'ok')).join('')}${worst.length ? `<p class="ssub"><i style="background:#E0A22A"></i>Da sfruttare di più</p>${worst.map(i => li(i, eur(cpw(i)), 'warn')).join('')}` : ''}` : '<p class="muted sm" style="margin:0">Aggiungi i prezzi e segna quando indossi i capi.</p>'}</section>
  <section class="card scard">${hd('drop', '#8B5CF6', 'La tua palette', '')}
  ${colors.length ? `<div class="sstrip" role="img" aria-label="Colori del tuo armadio">${colors.map(([c, k]) => `<i style="flex:${k};background:${HEX[c] || '#999'}"></i>`).join('')}</div>
  <div class="scols">${colors.map(([c, k]) => `<span><i style="background:${HEX[c] || '#999'}"></i><b style="text-transform:capitalize">${esc(c)}</b><em>${Math.round(k / n * 100)}%</em></span>`).join('')}</div>` : ''}
  <p class="stip">${ic('spark')}<span>${brights === 0 ? 'Solo neutri: un capo colorato renderebbe più vari gli abbinamenti.' : brights > colors.length / 2 ? 'Tanti colori accesi: qualche neutro in più rende tutto più facile da abbinare.' : 'Buon equilibrio fra neutri e colori.'}${missing.length ? ' Manca ' + missing.join(', ') + '.' : ''}</span></p></section>
  <section class="card scard">${hd('recycle', '#E0A22A', 'Riposano da tempo', 'Non indossati da oltre 60 giorni: rimettili in gioco o dagli una seconda vita.')}
  ${sl.length ? `<div class="sslp">${sl.slice(0, 8).map(i => `<div class="sslc"><button class="sslph" data-act="item" data-id="${i.id}" aria-label="Apri ${esc(i.name)}">${pic(i)}</button><b>${esc(i.name)}</b><span class="muted xs">${lastWorn(i) ? daysAgo(lastWorn(i)) + ' giorni fa' : 'mai indossato'}</span><span class="sslb"><button class="btn" data-act="styleWith" data-id="${i.id}">${ic('shuffle')}Abbina</button><button class="btn ib" data-act="sell" data-id="${i.id}" aria-label="Vendi ${esc(i.name)}">${ic('tag')}</button></span></div>`).join('')}</div>` : '<p class="muted sm" style="margin:0">Usi tutto il tuo armadio. Ottimo.</p>'}</section>
  ${(() => { const on = S.items.filter(onSale), so = (S.profile && S.profile.sold) || [], tot = so.reduce((a, x) => a + (Number(x.price) || 0), 0); return on.length || so.length ? `<section class="card scard" id="slCard">${hd('tag', '#4F7DF0', 'Seconda vita', '')}<p class="muted sm" style="margin:0">${so.length ? `${so.length} ${so.length === 1 ? 'capo venduto' : 'capi venduti'}: hai incassato <b>${eur(tot)}</b>.` : 'Ancora nessun capo venduto.'}</p>${on.map(i => li(i, i.sale.ask ? eur(Number(i.sale.ask)) : 'In vendita')).join('')}</section>` : ''; })()}</div>`;
}

/* link incollato: tiene solo l'indirizzo https, anche se copiato insieme ad altro testo */
const wLink = t => (String(t || '').match(/https:\/\/[^\s<>"']+/) || [''])[0].slice(0, 600);
function vWishlist() {
  const match = w => S.items.filter(i => slot(i.sub) !== slot(w.sub) && (NEUTRAL.has(i.color) || NEUTRAL.has(w.color) || i.color === w.color)).length;
  const tot = S.wish.reduce((a, w) => a + (Number(w.price) || 0), 0);
  return `<div class="stack wpage">${backBtn('oggi')}<div class="top" style="padding-top:0"><div><p class="over">Prima di comprare</p><h1>Wishlist</h1></div><button class="btn pri" data-act="wishForm">${ic('plus')}Aggiungi</button></div>
  ${S.wish.length ? `<div class="wsum"><span class="wsum-i">${ic('heart')}</span><span class="gr"><b>${S.wish.length} ${S.wish.length === 1 ? 'desiderio' : 'desideri'}${tot ? ` · ${eur(tot).replace(',00', '')}` : ''}</b><span class="muted xs">Prima di comprare guarda con quanti capi si abbina e se hai già qualcosa di simile.</span></span></div>
  <div class="wgrid">${S.wish.map(w => { const b = !!w.beauty, sh = b && MK_SHADES[w.shade], kind = b ? S.makeup.filter(x => !x.done && x.type === w.type) : [], m = b ? 0 : match(w), same = b ? (sh ? kind.filter(x => x.shade === w.shade) : []) : S.items.filter(i => i.sub === w.sub && i.color === w.color), url = wLink(w.link);
    const lk = url ? [url, /^https:\/\/([\w-]+\.)*ebay\.[a-z.]+\//.test(url) ? 'Apri su eBay' : 'Apri il negozio'] : b ? null : [ebayUrl(w, false), 'Cercalo su eBay'];
    return `<div class="wc2"><button class="wph" data-act="wishEdit" data-id="${w.id}" aria-label="Apri ${esc(w.name)}">${w.photo ? `<img src="${esc(w.photo)}" alt="">` : `${b ? mkSvg(w) : shape(w.sub, w.color)}<span class="waddph">${ic('cam')}</span>`}
      ${w.price ? `<span class="wprice">${eur(w.price).replace(',00', '')}</span>` : ''}
      ${same.length ? `<span class="wmb warn">Ne hai già ${same.length} ${same.length === 1 ? 'simile' : 'simili'}</span>` : b ? `<span class="wmb">${kind.length ? 'Ne hai già ' + kind.length : 'Non ne hai'}</span>` : `<span class="wmb ${m >= 5 ? 'ok' : ''}">${ic('layers')}Con ${m} tuoi capi</span>`}</button>
    <b class="wnm">${esc(w.name)}</b>${b ? `<span class="muted xs">${esc((MK_TYPES[w.type] || {l: 'Trucco'}).l)}</span>` : ''}
    ${lk ? `<a class="wlink" href="${esc(lk[0])}" target="_blank" rel="noopener">${esc(lk[1])}${ic('ext')}</a>` : ''}
    <div class="wact"><button class="btn wbuy" data-act="wishBuy" data-id="${w.id}">${ic('check')}Comprato</button><button class="btn ib" data-act="wishDel" data-id="${w.id}" aria-label="Rimuovi ${esc(w.name)}">${ic('x')}</button></div></div>`; }).join('')}</div>` : `<div class="vempty wempty"><span class="wsum-i big">${ic('heart')}</span><h2>Nessun desiderio</h2><p class="muted">Salva qui quello che ti piace: ti dico con quanti capi si abbina e se hai già qualcosa di simile.</p><button class="btn pri" data-act="wishForm">${ic('plus')}Aggiungi un desiderio</button><button class="btn ghost" data-act="go" data-to="pezzo">Vedi Il pezzo giusto</button></div>`}
  <p class="wnote">${ic('cam')}<span>Tocca un desiderio per aggiungere una foto, anche uno screenshot: la vedi solo tu. Con «Comprato» i capi vanno nell'armadio, i trucchi nel beauty case.</span></p></div>`;
}

function packList(tr) {
  const n = Math.max(1, Math.round((parse(tr.to) - parse(tr.from)) / 864e5) + 1);
  const ok = i => !(tr.climate === 'caldo' && (WARM[i.sub] || 0) > 0) && !(tr.climate === 'freddo' && (WARM[i.sub] || 0) < 0);
  const by = sl => S.items.filter(i => slot(i.sub) === sl && ok(i)).sort((a, b) => (b.wears || []).length - (a.wears || []).length);
  const take = (sl, k) => by(sl).slice(0, k).map(i => i.id);
  return [...take('top', Math.min(n, 7)), ...take('bottom', Math.min(Math.ceil(n / 2), 4)), ...(tr.climate !== 'caldo' ? take('outer', 1) : []), ...take('shoes', n > 3 ? 2 : 1), ...take('acc', 2)];
}
const ESS = ['Documenti e carte', 'Caricabatterie', 'Spazzolino e dentifricio', 'Medicine', 'Biancheria', 'Pigiama', 'Occhiali o lenti'];
const CLIM = {caldo: ['sun', '#D98A4E', 'Caldo'], mite: ['cloud', '#8FA67F', 'Mite'], freddo: ['snow', '#6F93B8', 'Freddo']};
const climOf = c => CLIM[c] || CLIM.mite;
const tripCount = t => { const bk = (t.mk || []).filter(mkById), tot = t.items.length + t.ess.length + bk.length, done = t.items.filter(i => t.packed[i]).length + t.ess.filter(e => e.done).length + bk.filter(i => t.packed['b_' + i]).length; return {tot, done}; };
const tripWhen = t => { const td = today(); if (t.to < td) return 'Concluso'; if (t.from <= td) return 'In viaggio'; const n = Math.round((parse(t.from) - parse(td)) / 864e5); return n === 1 ? 'Si parte domani' : `Si parte tra ${n} giorni`; };
const tripDays = t => Math.round((parse(t.to) - parse(t.from)) / 864e5) + 1;
const ring = (done, tot, size = 56) => { const r = size / 2 - 5, c = 2 * Math.PI * r, f = tot ? done / tot : 0;
  return `<span class="vring" style="width:${size}px;height:${size}px" role="img" aria-label="${done} su ${tot} in valigia"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sunken)" stroke-width="5"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--tc,var(--clay))" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${tot && done === tot ? ic('check') : Math.round(f * 100) + '%'}</b></span>`; };
const SUITCASE = `<svg viewBox="0 0 120 110" width="120" height="110" aria-hidden="true"><rect x="44" y="8" width="32" height="18" rx="8" fill="none" stroke="var(--ink)" stroke-width="4"/><rect x="14" y="24" width="92" height="70" rx="16" fill="var(--butter)" stroke="var(--ink)" stroke-width="3"/><path d="M14 46h92" stroke="var(--ink)" stroke-width="3" opacity=".25"/><rect x="34" y="24" width="10" height="70" fill="var(--clay)" opacity=".85"/><rect x="76" y="24" width="10" height="70" fill="var(--clay)" opacity=".85"/><circle cx="30" cy="100" r="5" fill="var(--ink)"/><circle cx="90" cy="100" r="5" fill="var(--ink)"/><path d="M92 36l4-9 4 9-9-4 9-1z" fill="#fff" opacity=".9"/></svg>`;
function vValigia() {
  if (UI.trip) { const tr = S.trips.find(x => x.id === UI.trip); if (tr) return vTrip(tr); }
  const td = today(), list = [...S.trips].sort((a, b) => (a.to < td) - (b.to < td) || (a.to < td ? b.from.localeCompare(a.from) : a.from.localeCompare(b.from)));
  return `<div class="stack">${backBtn('oggi')}<div class="top" style="padding-top:0"><div><p class="over">Viaggia leggero</p><h1>Valigia</h1></div>${S.trips.length ? `<button class="btn pri" data-act="tripForm">${ic('plus')}Nuovo viaggio</button>` : ''}</div>
  ${list.length ? `<div class="vlist">${list.map(t => { const {tot, done} = tripCount(t), [ci, cc, cl] = climOf(t.climate), past = t.to < td;
    return `<button class="vtk ${past ? 'past' : ''}" style="--tc:${cc}" data-act="trip" data-id="${t.id}"><span class="vtop"><span class="vwhen">${esc(tripWhen(t))}</span><span class="vdest">${esc(t.dest)}</span><span class="vmeta">${esc(fmtDay(t.from, {day: 'numeric', month: 'short'}))} → ${esc(fmtDay(t.to, {day: 'numeric', month: 'short'}))} · ${tripDays(t)} ${tripDays(t) === 1 ? 'giorno' : 'giorni'}</span><span class="vclim">${ic(ci)}${cl}</span></span>
      <span class="vcut" aria-hidden="true"></span>
      <span class="vbot">${ring(done, tot, 52)}<span class="gr"><b class="sm">${tot && done === tot ? 'Valigia pronta' : `${done} di ${tot} in valigia`}</b><span class="muted xs" style="display:block">${t.items.length} capi${(t.mk || []).filter(mkById).length ? ` · ${(t.mk || []).filter(mkById).length} trucchi` : ''} · ${t.ess.length} essenziali</span></span>${ic('right')}</span></button>`; }).join('')}</div>`
  : `<div class="vempty">${SUITCASE}<h2>Dove si va?</h2><p class="muted">Indica meta, date e clima: preparo la lista dei capi dal tuo armadio, senza esagerare, più gli essenziali da non dimenticare.</p><button class="btn pri" data-act="tripForm">${ic('plus')}Prepara il primo viaggio</button></div>`}</div>`;
}
/* conferma breve che la valigia è salvata (si salva a ogni tocco) */
function vSaved() { const el = $('#vSaved'); if (!el) return; el.innerHTML = `${ic('check')}Salvato`; el.classList.add('on'); clearTimeout(vSaved.t); vSaved.t = setTimeout(() => { const e = $('#vSaved'); if (e) e.classList.remove('on'); }, 1600); }
function vTrip(t) {
  const chk = (on, label, act, k, extra = '') => `<button class="vck ${on ? 'on' : ''}" data-act="${act}" data-k="${esc(k)}" aria-pressed="${!!on}"><span class="bx">${on ? ic('check') : ''}</span>${extra}<span class="tx">${esc(label)}</span></button>`;
  const {tot, done} = tripCount(t), [ci, cc, cl] = climOf(t.climate), bk = (t.mk || []).filter(mkById), nd = tripDays(t);
  const sec = (title, icn, d, n, extra = '') => `<div class="vs-h"><span class="vs-i">${ic(icn)}</span><b>${title}</b>${extra}<span class="vcnt ${n && d === n ? 'ok' : ''}">${d}/${n}</span></div>`;
  const its = t.items.map(itemById).filter(Boolean), GR = [['top', 'Sopra'], ['bottom', 'Sotto'], ['outer', 'Capospalla'], ['shoes', 'Scarpe'], ['acc', 'Accessori']];
  const groups = GR.map(([s, l]) => [l, its.filter(i => slot(i.sub) === s)]).filter(g => g[1].length), other = its.filter(i => !GR.some(([s]) => slot(i.sub) === s));
  if (other.length) groups.push(['Altro', other]);
  const itDone = its.filter(i => t.packed[i.id]).length, left = tot - done, dd = d => esc(fmtDay(d, {weekday: 'short', day: 'numeric', month: 'short'}));
  const tile = i => { const on = !!t.packed[i.id]; return `<button class="vit ${on ? 'on' : ''}" data-act="pack" data-k="${esc(i.id)}" aria-pressed="${on}"><span class="vph">${pic(i)}<span class="vok">${ic('check')}</span></span><span class="xs vnm">${esc(i.name)}</span></button>`; };
  return `<div class="stack vtrip"><button class="back" data-act="tripBack">${ic('left')}Viaggi</button>
  <div class="vtk vhero" style="--tc:${cc}"><span class="vtop"><span class="vh-row"><span class="vwhen">${esc(tripWhen(t))}</span><span class="vclim">${ic(ci)}${cl}</span></span><span class="vdest">${esc(t.dest)}</span>
    <span class="vh-dates"><span><small>Partenza</small><b>${dd(t.from)}</b></span><span class="vh-line" aria-hidden="true">${ic('send')}</span><span style="text-align:right"><small>Ritorno</small><b>${dd(t.to)}</b></span></span>
    <span class="vh-chips"><span class="vclim">${ic('cal')}${nd} ${nd === 1 ? 'giorno' : 'giorni'}</span>${t.wx ? `<span class="vclim">${ic('temp')}${esc(t.wx)}</span>` : ''}</span></span>
    <span class="vcut" aria-hidden="true"></span>
    <span class="vbot">${ring(done, tot, 64)}<span class="gr"><b>${tot && done === tot ? 'Valigia pronta: buon viaggio!' : `${done} di ${tot} cose in valigia`}</b><span class="muted xs" style="display:block">${left > 0 ? `${left === 1 ? 'Manca' : 'Mancano'} ancora ${left} ${left === 1 ? 'cosa' : 'cose'}` : 'Non manca niente'}</span><span class="vbar"><i style="width:${tot ? done / tot * 100 : 0}%"></i></span></span></span></div>
  <section class="card vsec">${sec('Capi', 'hanger', itDone, its.length)}<p class="muted xs vs-hint">Tocca un capo quando è in valigia.</p>
    ${groups.length ? groups.map(([l, g]) => `<p class="vs-g">${l}<span>${g.length}</span></p><div class="vgrid">${g.map(tile).join('')}</div>`).join('') : '<p class="muted sm">Nel tuo armadio non ho trovato capi adatti a questo clima.</p>'}</section>
  ${beautyOn() && S.makeup.length ? (() => { const ids = bk, op = MKO === 'trip'; return `<section class="card vsec">${sec(`Trucchi ${PTAG}`, 'drop', ids.filter(i => t.packed['b_' + i]).length, ids.length)}<div class="row" style="gap:6px;margin:0 0 4px"><button class="btn sm2" data-act="tripMk">${ic('shuffle')}${ids.length ? 'Riproponi' : 'Suggeriscimi'}</button><button class="btn sm2" data-act="mkChoose" data-src="trip" aria-expanded="${op}">${op ? 'Fatto' : ic('plus') + 'Scegli'}</button></div>
    ${op ? mkGrid(ids, 'data-act="tripMkTog"') : ids.length ? `<div class="vess">${ids.map(id => chk(t.packed['b_' + id], mkName(mkById(id)), 'pack', 'b_' + id, `<span class="mini mkph" style="width:34px;height:34px;border-radius:8px">${mkPic(mkById(id))}</span>`)).join('')}</div>` : '<p class="muted sm" style="margin:8px 0 0">Ti preparo un beauty essenziale: un trucco per il giorno e uno per la sera.</p>'}</section>`; })() : ''}
  <section class="card vsec">${sec('Essenziali', 'check', t.ess.filter(e => e.done).length, t.ess.length)}<div class="vess">${t.ess.map((e, k) => chk(e.done, e.t, 'ess', k)).join('')}</div>
  <div class="vadd"><input type="text" id="essIn" placeholder="Aggiungi altro…" aria-label="Aggiungi un essenziale"><button class="btn ib" data-act="essAdd" aria-label="Aggiungi">${ic('plus')}</button></div></section>
  <div class="vdone"><button class="btn pri full" data-act="tripBack">${ic('check')}Fatto</button><p class="muted xs">${ic('check')}Ogni modifica si salva da sola: puoi tornare quando vuoi.</p></div>
  <div class="vacts"><button class="btn" data-act="tripRegen">${ic('shuffle')}Rigenera i capi</button><button class="btn ghost danger" data-act="tripDel">${ic('trash')}Elimina viaggio</button></div>
  <p class="vsaved" id="vSaved" role="status" aria-live="polite"></p></div>`;
}

let CONS = {photo: null, blob: null, out: ''};
function vConsulente() {
  return `<div class="stack">${backBtn('oggi')}<div><p class="over">Con l'AI</p><h1>Consulente stile</h1><p class="muted">Carica una tua foto vestito/a: ricevi un parere su forme e colori che ti valorizzano e su quali capi del tuo armadio puntare.</p></div>
  <label class="drop">${CONS.photo ? `<img src="${esc(CONS.photo)}" alt="">` : `${ic('cam')}<b>Scegli una foto</b><span class="muted sm">Figura intera, luce naturale</span>`}<input type="file" accept="image/*" data-file="cons"></label>
  <label class="f"><span>Cosa vuoi sapere? (facoltativo)</span><textarea id="consQ" placeholder="Es. che colori mi stanno meglio per un colloquio?"></textarea></label>
  ${aiOn() ? `<button class="btn ai full" data-act="consGo" ${CONS.data ? '' : 'disabled'}>${ic('spark')}Analizza il mio stile</button>` : `<p class="note">L'AI non è attiva su questo server.</p>`}
  <div id="consOut" class="card aiout" ${CONS.out ? '' : 'hidden'}>${esc(CONS.out)}</div>${aiFlag('consulente', CONS.out)}</div>`;
}

let SZ = {g: 'donna', h: 168, w: 60, f: 24.5};
const SZL = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
function sizes() {
  const bmi = SZ.w / (SZ.h / 100) ** 2, idx = bmi < 18.5 ? 0 : bmi < 21 ? 1 : bmi < 24 ? 2 : bmi < 27 ? 3 : bmi < 30 ? 4 : 5;
  const d = SZ.g === 'donna';
  const it = (d ? ['38', '40', '42–44', '46', '48', '50'] : ['44', '46', '48–50', '52', '54', '56'])[idx];
  const eu = (d ? ['34', '36', '38–40', '42', '44', '46'] : ['44', '46', '48–50', '52', '54', '56'])[idx];
  const us = (d ? ['0–2', '4', '6–8', '10–12', '14', '16'] : ['34', '36', '38–40', '42', '44', '46'])[idx];
  const se = Math.round(1.5 * (Number(SZ.f) + 1.5) * 2) / 2;
  return {idx, d, L: SZL[idx], it, eu, us, se, sus: Math.round((se - (d ? 31 : 33)) * 2) / 2};
}
const SZR = {h: ['Altezza', 'cm', 140, 210, 1], w: ['Peso', 'kg', 38, 150, 1], f: ['Lunghezza del piede', 'cm', 20, 32, 0.5]};
const szN = v => Number(v).toLocaleString(LOC, {maximumFractionDigits: 1});
const szPct = k => { const [, , a, b] = SZR[k]; return Math.max(0, Math.min(100, (SZ[k] - a) / (b - a) * 100)); };
const szRow = k => { const [l, u, a, b, st] = SZR[k];
  return `<div class="szr"><div class="row between" style="flex-wrap:nowrap"><span class="szl">${l}</span><span class="szv"><b id="szv${k}">${szN(SZ[k])}</b> ${u}</span></div>
  <div class="row" style="flex-wrap:nowrap;gap:10px"><button class="szb" data-act="szStep" data-k="${k}" data-v="-1" aria-label="${l}: meno">${ic('minus')}</button><input type="range" min="${a}" max="${b}" step="${st}" value="${SZ[k]}" data-in="sz${k}" aria-label="${l} in ${u}" style="--p:${szPct(k)}%"><button class="szb" data-act="szStep" data-k="${k}" data-v="1" aria-label="${l}: più">${ic('plus')}</button></div></div>`; };
const SZTAPE = `<svg class="sztape" viewBox="0 0 360 46" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="6" width="360" height="34" rx="6" fill="#F0DFB4"/>${Array.from({length: 37}, (_, i) => `<path d="M${i * 10} 6v${i % 5 ? 8 : 15}" stroke="#1A1714" stroke-width="1.4" opacity=".7"/>${i % 5 || !i ? '' : `<text x="${i * 10}" y="34" font-size="9" font-family="Manrope,sans-serif" font-weight="700" text-anchor="middle" fill="#1A1714" opacity=".75">${140 + i * 2}</text>`}`).join('')}</svg>`;
function vTaglie() {
  return `<div class="stack">${backBtn('oggi')}
  <div class="szhero">${SZTAPE}<p class="over">Indicativo</p><h1>La tua taglia</h1><p class="sm">Altezza, peso e piede: ti dico quale taglia cercare in Italia, in Europa e negli Stati Uniti.</p>
    <div class="szseg" role="group" aria-label="Tipo di taglie">${[['donna', 'Donna'], ['uomo', 'Uomo']].map(([k, l]) => `<button class="${SZ.g === k ? 'on' : ''}" data-act="szG" data-v="${k}" aria-pressed="${SZ.g === k}">${l}</button>`).join('')}</div></div>
  <div class="card szin">${szRow('h')}${szRow('w')}${szRow('f')}</div>
  <div id="szOut">${szOut(sizes())}</div>
  <details class="card szhow"><summary><span class="row" style="gap:10px;flex-wrap:nowrap">${cic('tape', 30)}<b>Come misurare il piede</b></span>${ic('right')}</summary>
    <ol><li>Appoggia un foglio a terra contro il muro e mettici sopra il piede, con il tallone contro il muro.</li><li>Segna con una matita il punto dell’alluce più lungo.</li><li>Misura dal muro al segno, in centimetri. Fallo la sera, quando il piede è un po’ più gonfio, e tieni la misura del piede più lungo.</li></ol></details>
  <p class="note">Una stima basata su altezza e peso: le taglie cambiano molto da marca a marca. Controlla sempre la tabella del negozio.</p></div>`;
}
/* aggiorna taglia e cursore senza ridisegnare la pagina (il cursore resta fermo sotto il dito) */
function szSet(k, v, moveRange) {
  SZ[k] = v; const r = $(`[data-in=sz${k}]`), lab = $('#szv' + k);
  if (r) { if (moveRange) r.value = v; r.style.setProperty('--p', szPct(k) + '%'); }
  if (lab) lab.textContent = szN(v);
  const o = $('#szOut'); if (o) o.innerHTML = szOut(sizes());
}
const szOut = s => `<div class="szres"><div class="szbig"><span class="over">La tua taglia</span><b>${s.L}</b><span class="sm">Taglie ${s.d ? 'donna' : 'uomo'}</span></div>
  <div class="szscale" role="img" aria-label="Scala delle taglie: la tua è ${s.L}">${SZL.map((x, i) => `<span class="${i === s.idx ? 'on' : ''}">${x}</span>`).join('')}</div>
  <div class="szgrid">${(s.d ? [['Italia', s.it], ['Europa', s.eu], ['USA', s.us]] : [['Italia ed Europa', s.it], ['USA (giacca)', s.us]]).map(([l, v]) => `<div><span class="over">${l}</span><b>${v}</b></div>`).join('')}<div class="szshoe"><span class="over">Scarpe</span><b>${szN(s.se)}</b><span class="xs">EU · USA ${szN(s.sus)}</span></div></div></div>`;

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
  lips: `<path d="M10 15V9l7-5v11Z" fill="#CB2A72"/><path d="M9 15h9v5H9Z" fill="${CK.b}"/><rect x="7.5" y="20" width="12" height="8" rx="1.5" fill="${CK.p}"/><path d="M25 8v5M22.5 10.5h5"/>`,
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
  flame: `<path d="M16 28.5c-5.2 0-8.8-3.4-8.8-8.2 0-4.8 3.6-7.4 5.2-11.8 1.2 2.3 2.6 3.5 3.9 4C16.8 8.6 18.4 5.5 21.2 4c-.4 4.1 3.1 7.2 3.7 10.9.4 2.4.1 3.9-.3 5.5-1.1 4.7-4.4 8.1-8.6 8.1Z" fill="${CK.c}"/><path d="M16 27.3c-2.3 0-3.9-1.6-3.9-3.9 0-2.5 2.1-3.7 3.2-6 1.4 2.1 4.6 3.4 4.6 6.1 0 2.2-1.6 3.8-3.9 3.8Z" fill="${CK.b}"/>`,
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
/* icone Adesivi (Premium): le icone morbide con bordo bianco, ombra e una leggera inclinazione */
let STN = 0;
function stSvg(n, s) { const p = CI[n]; if (!p) return ''; const u = 'st' + (++STN), r = [-5, 4, -3, 5, -4, 3][n.length % 6];
  return `<svg class="cic st" viewBox="-5 -5 42 42" width="${s}" height="${s}" aria-hidden="true"><defs><filter id="${u}" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="1.3" flood-color="#1A1714" flood-opacity=".42"/></filter></defs><g transform="rotate(${r} 16 16)"><g filter="url(#${u})"><g fill="#FFFDFA" stroke="#FFFDFA" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">${p.replace(/fill="[^"]*"/g, '')}</g></g><g fill="none" stroke="#1A1714" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${p}</g></g></svg>`; }
const iconStyle = () => (isPrem() && S.profile && S.profile.icons) || 'soft';
const cic = (n, s = 28) => iconStyle() === 'sticker' && CI[n] ? stSvg(n, Math.round(s * 1.12)) : iconStyle() === 'glass' && GLI[n] ? glSvg(n, Math.round(s * 1.15)) : iconStyle() === 'pixel' && PXI[n] ? pxSvg(n, Math.max(16, Math.round(s / 16) * 16)) : `<svg class="cic" viewBox="0 0 32 32" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="#1A1714" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${CI[n] || ''}</svg>`;
const GCI = {wear: 'wear', revive: 'revive', nobuy: 'nobuy', second: 'second', outfits: 'layers', plan: 'plan', cpw: 'coin', custom: 'flag', streak: 'flame'};
const GI = {wear: ['hanger', 'sage'], revive: ['recycle', 'butter'], nobuy: ['nobag', 'blush'], second: ['tag', 'sage'], outfits: ['layers', 'clay'], plan: ['calcheck', 'butter'], cpw: ['coin', 'sage'], custom: ['flag', 'blush'], streak: ['flame', 'clay']};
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
/* obiettivi automatici: quando uno finisce (e la ricompensa è ritirata) ne parte un altro dello stesso tipo */
const GAUTO = ['revive', 'plan', 'outfits', 'wear'];
const gAutoOn = () => !!(S.profile && S.profile.goalsAuto !== false);
let gAutoBusy = false;
async function autoGoals() {
  if (gAutoBusy || !gAutoOn() || !S.goals || (S.items || []).length < 3) return;
  gAutoBusy = true; let made = 0;
  try {
    const skip = S.profile.gSkip || {}, t = today();
    for (const type of GAUTO) {
      if (skip[type] && skip[type] > t) continue;
      const mine = S.goals.filter(g => g.type === type && !g.archived);
      if (mine.some(g => !g.auto || ['on', 'week'].includes(gProg(g).state) || g.claimed === false || (g.wkPend || []).length)) continue;
      for (const g of mine) { g.archived = true; await saveRec('goals', g); }
      const g = await addGoal(type); g.auto = true; await saveRec('goals', g); made++;
    }
  } finally { gAutoBusy = false; }
  if (made) render();
}
function shRewards() { openSheet(() => `${shTop('Livello e medaglie')}${rewardsCard()}`); }
function vObiettivi() {
  const all = S.goals || [], live = all.filter(g => !g.archived), arch = all.filter(g => g.archived), lv = levelInfo(), st = streakInfo();
  const medals = Object.keys(MEDALS).filter(k => wonCount(k)).length, auto = gAutoOn();
  const card = g => { const r = gProg(g), T = GT[g.type], ok = r.state === 'done' || r.state === 'week', off = r.state === 'broken' || r.state === 'expired';
    const tag = {on: r.left != null ? (r.left === 0 ? 'Ultimo giorno' : `Ancora ${r.left} ${r.left === 1 ? 'giorno' : 'giorni'}`) : 'In corso', done: 'Raggiunto', week: 'Fatto questa settimana', expired: 'Scaduto', broken: 'Interrotto'}[r.state];
    const act = g.type === 'custom' && r.state === 'on' ? `<button class="btn ib" data-act="gDec" data-id="${g.id}" aria-label="Meno uno">${ic('minus')}</button><button class="btn pri" data-act="gInc" data-id="${g.id}">${ic('plus')}Segna un passo</button>`
      : off ? `<button class="btn pri" data-act="gRestart" data-id="${g.id}">${ic('refresh')}Ricomincia da oggi</button>`
      : ok ? `<button class="btn pri" data-act="rwCeleb" data-id="${g.id}">${ic('trophy')}Bilancio e condivisione</button>`
      : g.type === 'revive' ? `<button class="btn" data-act="go" data-to="stats">Vedi i dimenticati</button>` : '';
    return `<div class="gcard ${ok ? 'ok' : ''} ${off ? 'off' : ''}"><div class="gc-top">${gIcon(g.type, r.state)}<div class="gr"><p class="gc-tag">${g.auto ? `<span class="gauto">${ic('refresh')}Automatico</span>` : ''}${esc(tag)}</p><h3>${esc(T.lab(g))}</h3></div><b class="gc-num">${esc(r.shown)}</b></div>
    ${gBar(r.pct, r.state)}${goalVerifyNote(g, r)}
    <div class="gc-act">${r.note ? `<p class="muted sm gc-note">${esc(r.note)}</p>` : ''}${act}${['done', 'broken', 'expired'].includes(r.state) ? `<button class="btn ghost" data-act="gArch" data-id="${g.id}">Archivia</button>` : ''}<button class="btn ghost danger gc-del" data-act="gDel" data-id="${g.id}" aria-label="${DELC === g.id ? 'Conferma eliminazione' : 'Elimina obiettivo'}">${DELC === g.id ? 'Conferma' : ic('trash')}</button></div></div>`; };
  const extra = ['nobuy', 'second', 'cpw', 'outfits', 'wear', 'revive', 'plan'].filter(k => !live.some(g => g.type === k && ['on', 'week'].includes(gProg(g).state)));
  const s = starterInfo();
  return `<div class="stack gpage">${backBtn('profilo')}<div class="top" style="padding-top:0"><div><p class="over">Usa di più, compra meno</p><h1>Obiettivi</h1></div><button class="btn pri" data-act="gForm">${ic('plus')}Nuovo</button></div>
  <button class="glv" data-act="rwOpen" style="--g1:${LVCOL[lv.n - 1][0]};--g2:${LVCOL[lv.n - 1][1]}"><span class="lvbadge" style="background:${lvGrad(lv.n)}">${ic(LVICO[lv.n - 1])}<b>${lv.n}</b></span>
    <span class="gr"><span class="glv-t"><b>${esc(lv.name)}</b><span class="muted xs">${lv.p} punti</span></span><span class="lvbar"><i style="width:${lv.pct}%;background:${lvGrad(lv.n)}"></i></span>
    <span class="glv-c"><span class="${st.cur ? 'on' : ''}">${ic('flame')}${st.cur} ${st.cur === 1 ? 'giorno' : 'giorni'} di fila</span><span>${ic('trophy')}${medals} di ${Object.keys(MEDALS).length} medaglie</span></span></span>${ic('right')}</button>
  ${s.all || (S.profile && S.profile.starterHide) ? '' : starterCard()}
  <div class="gap8"><p class="over">${live.length ? `In corso · ${live.length}` : 'In corso'}</p>
  ${live.length ? `<div class="glist">${live.map(card).join('')}</div>` : `<div class="empty"><h3>${auto && S.items.length < 3 ? 'Partono da soli' : 'Nessun obiettivo in corso'}</h3><p>${auto && S.items.length < 3 ? 'Aggiungi almeno 3 capi: poi gli obiettivi si avviano in automatico e si aggiornano mentre usi l’app.' : 'Scegline uno qui sotto: il progresso si aggiorna da solo quando segni cosa indossi, compri e pianifichi.'}</p></div>`}</div>
  <div class="gautobox"><span class="gr"><b>Obiettivi automatici</b><span class="muted xs" style="display:block">${auto ? 'Ne tengo sempre attivi quattro. Quando uno finisce, ne parte un altro.' : 'Spenti: scegli tu quali obiettivi iniziare.'}</span></span><button class="gsw ${auto ? 'on' : ''}" role="switch" aria-checked="${auto}" aria-label="Obiettivi automatici" data-act="gAuto"><i></i></button></div>
  ${extra.length ? `<div class="gap8"><p class="over">Aggiungi un obiettivo</p><div class="gadd">${extra.map(k => `<button class="gadd-b" data-act="gQuick" data-v="${k}">${gIcon(k, 'on', true)}<span><b>${esc(GT[k].t)}</b><span class="muted xs">${esc(GT[k].d)}</span></span></button>`).join('')}<button class="gadd-b" data-act="gForm" data-v="custom">${gIcon('custom', 'on', true)}<span><b>${esc(GT.custom.t)}</b><span class="muted xs">${esc(GT.custom.d)}</span></span></button></div></div>` : ''}
  ${arch.length ? `<details class="garch"><summary>Archivio · ${arch.length}</summary><div class="card" style="padding:4px 16px;margin-top:8px">${arch.map(g => { const r = gProg(g); return `<div class="li">${gIcon(g.type, g.doneAt ? 'done' : r.state, true)}<span class="gr"><b class="sm">${esc(GT[g.type].lab(g))}</b><div class="muted xs">${r.state === 'done' || g.doneAt ? 'Raggiunto' : r.state === 'broken' ? 'Interrotto' : 'Non completato'} · iniziato il ${esc(fmtDay(g.start, {day: 'numeric', month: 'short'}))}</div></span><button class="btn ib" data-act="gDel" data-id="${g.id}" aria-label="Elimina">${ic(DELC === g.id ? 'check' : 'x')}</button></div>`; }).join('')}</div></details>` : ''}</div>`;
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
  cpw: ['Buon investimento', 'Abbassa il costo per utilizzo'], custom: ['Parola data', 'Completa un obiettivo tuo'],
  streak: ['Costanza', 'Segna cosa indossi per tanti giorni di fila']
};
const TIERS = [[1, 'Bronzo', '#C98B5A'], [3, 'Argento', '#AEB4BB'], [5, 'Oro', '#E2B649']];
const LEVELS = [[0, 'Curiosità'], [150, 'Scoperta'], [400, 'Passione'], [800, 'Stile'], [1500, 'Musa']];
/* serie di giorni: traguardi e punti extra (uguali a server/rewards.ts) */
const STK_MS = [[7, 20], [30, 75], [100, 200]], STKD = STK_MS.map(x => x[0]);
const stkBonus = best => STK_MS.reduce((s, [d, p]) => s + (best >= d ? p : 0), 0);
const wonCount = type => type === 'streak' ? (b => b >= 100 ? 5 : b >= 30 ? 3 : b >= 7 ? 1 : 0)(streakInfo().best) : (S.goals || []).reduce((n, g) => n + (g.type !== type ? 0 : RS ? (type === 'plan' ? RS.weeks[g.id] || 0 : RS.goals[g.id] && RS.goals[g.id].ok ? 1 : 0) : type === 'plan' ? (g.weeks || []).length : g.doneAt ? 1 : 0), 0);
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
  return p + wornDays().size * 2 + starterPts() + stkBonus(streakInfo().best);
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
const LVCOL = [['#E9C9A8', '#C8643E'], ['#C9D3BC', '#7F9670'], ['#F0DFB4', '#B8902E'], ['#EFD3C8', '#B9705E'], ['#D9D2E6', '#7E6F9A'], ['#E8D5A8', '#A8823A']];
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
    <div class="streak2"><span class="flm ${st.cur ? 'on' : ''}">${ic('flame')}</span><div class="gr"><b>${st.cur} ${st.cur === 1 ? 'giorno' : 'giorni'} di fila</b><span class="muted xs" style="display:block">${st.today ? 'Oggi è segnato.' : st.cur ? 'Segna cosa indossi oggi per continuare.' : 'Segna cosa indossi per iniziare una serie.'} Record: ${st.best}${(m => m ? `. Prossimo traguardo: ${m[0]} giorni (+${m[1]} punti)` : '')(STK_MS.find(x => st.best < x[0]))}</span>
      <div class="wk">${week.map(d => `<span class="${D.has(d) ? 'on' : ''} ${d === t ? 'td' : ''}"><i>${D.has(d) ? ic('check') : ''}</i><small>${parse(d).toLocaleDateString(LOC, {weekday: 'narrow'})}</small></span>`).join('')}</div></div></div>
    <div class="gap8"><div class="row between"><p class="over">Medaglie</p><span class="muted xs">${Object.keys(MEDALS).filter(k => wonCount(k)).length} di ${Object.keys(MEDALS).length}</span></div><div class="medals">${Object.keys(MEDALS).map(k => { const n = wonCount(k), tr = tierOf(n); return `<button class="mdl" data-act="rwMedal" data-v="${k}">${medalSvg(k, tr, 52)}<span>${esc(MEDALS[k][0])}</span></button>`; }).join('')}</div></div>
    ${lvRewardsHtml()}
    <div class="gap8"><p class="over">Come guadagni punti</p><div class="ptchips">
      <span style="--c:#3FB37A">${ic('check')}<b>+10</b> primo passo</span><span style="--c:#E0A22A">${ic('trophy')}<b>+100</b> obiettivo</span>
      <span style="--c:#4F7DF0">${ic('calcheck')}<b>+30</b> settimana pianificata</span><span style="--c:#F0643A">${ic('hanger')}<b>+2</b> al giorno, se segni cosa indossi</span>
      <span style="--c:#E0A22A">${ic('flame')}<b>+20 · +75 · +200</b> serie di 7, 30 e 100 giorni</span>${isPrem() ? '' : `<span style="--c:#8B5CF6">${ic('spark')}<b>+1</b> Stylist AI per ogni obiettivo</span>`}</div></div></div>`;
}
function shMedal(type) { openSheet(() => { const n = wonCount(type), t = tierOf(n), nx = nextTier(n), [name, how] = MEDALS[type];
  return `${shTop(esc(name), t ? 'Medaglia · ' + t[1] : 'Medaglia da conquistare')}<div class="gap16" style="text-align:center"><div style="display:grid;place-items:center">${medalSvg(type, t, 120)}</div>
  <p class="muted" style="margin:0">${esc(how)}. ${type === 'streak' ? `Il tuo record: ${streakInfo().best} giorni di fila` : type === 'plan' ? `Settimane completate: ${n}` : `Obiettivi raggiunti: ${n}`}.</p>
  <div class="tiers">${TIERS.map(x => `<span class="${n >= x[0] ? 'on' : ''}" style="--mc:${x[2]}"><i></i>${x[1]} · ${type === 'streak' ? STKD[TIERS.indexOf(x)] + ' giorni' : x[0]}</span>`).join('')}</div>
  ${nx ? `<p class="sm" style="margin:0">${type === 'streak' ? `Ancora ${STKD[TIERS.indexOf(nx)] - streakInfo().best} giorni di fila per il ${nx[1].toLowerCase()}.` : `Ancora ${nx[0] - n} per il ${nx[1].toLowerCase()}.`}</p>` : `<p class="sm" style="margin:0">Hai la medaglia d’oro. ${G('Bravissima', 'Bravissimo', 'Ottimo lavoro')}!</p>`}
  ${t ? `<button class="btn pri full" data-act="rwShareMedal" data-v="${type}">${ic('share')}Condividi nelle storie</button>` : type === 'streak' ? `<button class="btn pri full" data-act="go" data-to="oggi">Segna cosa indossi oggi</button>` : `<button class="btn pri full" data-act="gQuick" data-v="${type}">Inizia un obiettivo</button>`}</div>`; }); }
function shCelebrate(id) { const g = (S.goals || []).find(x => x.id === id); if (!g) return; const n = wonCount(g.type), t = tierOf(n), lv = levelInfo(), gain = g.type === 'plan' ? 30 : g.type === 'custom' ? 60 : 100;
  openSheet(() => `${shTop('Obiettivo raggiunto!', esc(GT[g.type].t))}<div class="gap16 celeb"><div class="confetti" aria-hidden="true">${[...Array(18)].map((_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * .12}s;--c:var(--${['clay', 'sage', 'butter', 'blush'][k % 4]})"></i>`).join('')}</div>
  <div style="display:grid;place-items:center">${medalSvg(g.type, t || TIERS[0], 110)}</div>
  <h3 style="text-align:center;margin:0">${esc(GT[g.type].lab(g))}</h3>
  <p style="text-align:center;margin:0" class="sm"><b>+${gain} punti</b> · ${t ? `medaglia ${esc(MEDALS[g.type][0])} (${t[1].toLowerCase()})` : esc(MEDALS[g.type][0])} · livello ${lv.n}, ${esc(lv.name)}</p>
  ${!isPrem() && g.type !== 'plan' ? `<p class="rwbonus">${ic('spark')}<span><b>+1 Stylist AI</b> in regalo questo mese</span></p>` : ''}
  <div class="card gap8"><p class="over">Il tuo bilancio</p><ul class="tips" style="margin:0">${goalImpact(g).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <button class="btn pri full" data-act="rwShareGoal" data-id="${g.id}">${ic('share')}Condividi nelle storie</button><button class="btn full" data-act="close">Continua</button></div>`); }

function shStkCelebrate(s) { const m = STK_MS.find(x => x[0] === s) || [s, 0], nx = STK_MS.find(x => x[0] > s), t = tierOf(wonCount('streak')) || TIERS[0], lv = levelInfo();
  openSheet(() => `${shTop(`${s} giorni di fila!`, 'Serie da record')}<div class="gap16 celeb"><div class="confetti" aria-hidden="true">${[...Array(18)].map((_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * .12}s;--c:var(--${['clay', 'sage', 'butter', 'blush'][k % 4]})"></i>`).join('')}</div>
  <div style="display:grid;place-items:center">${medalSvg('streak', t, 110)}</div>
  <h3 style="text-align:center;margin:0">Hai segnato cosa indossi per ${s} giorni di fila</h3>
  <p style="text-align:center;margin:0" class="sm"><b>+${m[1]} punti</b> · medaglia Costanza (${t[1].toLowerCase()}) · livello ${lv.n}, ${esc(lv.name)}</p>
  <p class="muted sm" style="text-align:center;margin:0">${nx ? `Prossimo traguardo: ${nx[0]} giorni di fila, +${nx[1]} punti.` : 'Hai raggiunto il traguardo più alto. Continua così!'}</p>
  <button class="btn pri full" data-act="rwShareMedal" data-v="streak">${ic('share')}Condividi nelle storie</button><button class="btn full" data-act="close">Continua</button></div>`); }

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
    if (g.type === 'plan' && st === 'week') { const w = monday(today()); g.weeks = g.weeks || []; if (!g.weeks.includes(w)) { g.weeks.push(w); g.wkPend = [...(g.wkPend || []), w]; await saveRec('goals', g); rwBar(); } continue; }
    if (g.doneAt) continue;
    if (st === 'done') { g.doneAt = today(); g.claimed = false; await saveRec('goals', g); rwBar(); }
  }
}

/* ---------- il pezzo giusto: idee di acquisto con regole nostre, senza AI.
   Il quarto valore 'f' segna i capi di taglio femminile ---------- */
const STYLE_PICKS = {
  Minimal: [['Camicia bianca ampia', 'camicie', 'bianco'], ['Pantaloni dritti in lana', 'pantaloni', 'grigio'], ['Maglione girocollo', 'maglioni', 'beige'], ['Sneakers in pelle', 'sneakers', 'bianco'], ['Borsa a secchiello', 'borse', 'nero', 'f'], ['Cappotto lungo', 'giacche', 'cammello']],
  Classico: [['Blazer sfoderato', 'giacche', 'blu navy'], ['Camicia oxford', 'camicie', 'azzurro'], ['Mocassini in pelle', 'eleganti', 'marrone'], ['Trench', 'giacche', 'beige'], ['Pantaloni chino', 'pantaloni', 'beige'], ['Orologio con cinturino in pelle', 'orologi', 'marrone']],
  Casual: [['Felpa girocollo', 'maglioni', 'grigio'], ['Jeans a gamba dritta', 'jeans', 'denim'], ['T-shirt a righe', 'tshirt', 'blu navy'], ['Sneakers basse', 'sneakers', 'bianco'], ['Giacca in jeans', 'giacche', 'denim'], ['Borsa in tela', 'borse', 'beige']],
  Streetwear: [['Felpa con cappuccio oversize', 'maglioni', 'nero'], ['Pantaloni cargo', 'pantaloni', 'verde oliva'], ['Sneakers chunky', 'sneakers', 'bianco'], ['Cappellino', 'cappelli', 'nero'], ['Bomber', 'giacche', 'verde oliva'], ['T-shirt oversize', 'tshirt', 'grigio']],
  Romantico: [['Abito midi a fiori', 'abiti', 'rosa', 'f'], ['Cardigan corto', 'maglioni', 'beige', 'f'], ['Gonna plissé', 'gonne', 'rosa', 'f'], ['Ballerine', 'eleganti', 'bordeaux', 'f'], ['Orecchini di perle', 'gioielli', 'bianco', 'f'], ['Camicetta con fiocco', 'camicie', 'bianco', 'f'], ['Camicia in lino', 'camicie', 'bianco'], ['Cardigan morbido', 'maglioni', 'bordeaux'], ['Pantaloni morbidi', 'pantaloni', 'beige'], ['Sciarpa leggera', 'sciarpe', 'rosa']],
  Elegante: [['Cappotto sartoriale', 'giacche', 'nero'], ['Camicia bianca', 'camicie', 'bianco'], ['Pantaloni a sigaretta', 'pantaloni', 'nero'], ['Stringate lucide', 'eleganti', 'nero'], ['Maglione a collo alto', 'maglioni', 'bordeaux'], ['Abito a tubino', 'abiti', 'nero', 'f'], ['Cintura sottile', 'cinture', 'nero']],
  Sportivo: [['Felpa tecnica', 'maglioni', 'grigio'], ['Pantaloni da tuta', 'pantaloni', 'nero'], ['Sneakers da corsa', 'sneakers', 'azzurro'], ['Giacca a vento', 'giacche', 'arancio'], ['Zaino', 'borse', 'nero'], ['T-shirt tecnica', 'tshirt', 'bianco']],
  Boho: [['Abito lungo', 'abiti', 'arancio', 'f'], ['Gilet in suede', 'giacche', 'cammello'], ['Sandali in cuoio', 'sandali', 'marrone'], ['Gonna lunga', 'gonne', 'verde oliva', 'f'], ['Cappello a tesa larga', 'cappelli', 'beige'], ['Camicia coreana in lino', 'camicie', 'beige'], ['Pantaloni larghi', 'pantaloni', 'cammello'], ['Collana lunga', 'gioielli', 'giallo', 'f']],
  Business: [['Blazer doppiopetto', 'giacche', 'grigio'], ['Camicia in seta', 'camicie', 'bianco'], ['Pantaloni sartoriali', 'pantaloni', 'blu navy'], ['Décolleté', 'eleganti', 'nero', 'f'], ['Borsa strutturata', 'borse', 'cammello', 'f'], ['Maglione in cashmere', 'maglioni', 'grigio']]
};
const GAP_PICKS = {top: ['T-shirt in cotone pesante', 'tshirt', 'bianco'], bottom: ['Jeans dritti', 'jeans', 'denim'], outer: ['Giacca leggera', 'giacche', 'beige'], shoes: ['Sneakers bianche', 'sneakers', 'bianco'], acc: ['Borsa a tracolla', 'borse', 'nero']};
const SLOTL = {top: 'parti sopra', bottom: 'pantaloni o gonne', outer: 'capispalla', shoes: 'scarpe', acc: 'accessori'};
const ACCENTS = [['Maglione colorato', 'maglioni', 'verde'], ['Camicia a righe', 'camicie', 'azzurro'], ['Sciarpa', 'sciarpe', 'bordeaux'], ['Cardigan', 'maglioni', 'giallo']];
const pairsOf = r => S.items.filter(i => !onSale(i) && slot(i.sub) !== slot(r.sub) && (NEUTRAL.has(i.color) || NEUTRAL.has(r.color) || i.color === r.color)).sort((a, b) => (b.wears || []).length - (a.wears || []).length);
const recId = r => (r.name + '|' + r.sub + '|' + r.color).toLowerCase();
const owned = r => S.items.some(i => i.sub === r.sub && i.color === r.color);
const wished = r => S.wish.some(w => w.name.toLowerCase() === r.name.toLowerCase() && w.sub === r.sub);
const hidden = () => (S.profile && S.profile.hiddenRecs) || [];
function ruleRecs() {
  const T = S.profile.taste || {}, no = new Set(neverSubs(T)), nv = T.never || [], noF = S.profile.form === 'm' && !S.items.some(i => i.sub === 'gonne' || i.sub === 'abiti');
  const taste = r => !no.has(r.sub) && !(T.avoid || []).includes(r.color) && !(r.f && noF) && !(nv.includes('tacchi') && /Décolleté/.test(r.name)) && !(nv.includes('lana') && /lana|cashmere|cardigan|maglion/i.test(r.name)) && !(nv.includes('pelle') && /pelle|cuoio|suede|mocassin|stringate/i.test(r.name));
  const ar0 = armoOn(), ok = r => taste(r) && !owned(r) && !hidden().includes(recId(r)) && !(ar0 && nearFace(r) && ar0.bad.includes(r.color));
  const love = r => (T.love || []).includes(r.color) ? 3 : 0;
  const mk = (a, why) => ({name: a[0], sub: a[1], color: (T.avoid || []).includes(a[2]) ? ['blu navy', 'grigio', 'beige', 'marrone', a[2]].find(c => !(T.avoid || []).includes(c)) || a[2] : a[2], f: a[3] === 'f', why});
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
  return [{title: 'Completano il tuo armadio', items: uniq(gaps).slice(0, 6)}, {title: 'Valorizzano i tuoi preferiti', items: uniq(fav)},
    {title: 'Scelti per il tuo stile', items: uniq(sty).sort((a, b) => love(b) + pairsOf(b).length - love(a) - pairsOf(a).length).filter(r => !fav.some(x => recId(x) === recId(r))).slice(0, 8)},
    {title: 'Nei colori della tua armocromia', prem: true, items: uniq(arm).slice(0, 8)}].filter(x => x.items.length);
}
const feed = () => { const seen = new Set(); return ruleRecs().map(x => ({...x, items: x.items.filter(r => { const k = recId(r); if (seen.has(k)) return false; seen.add(k); return true; })})).filter(x => x.items.length); };
/* eBay: ricerca con il nome del capo. LH_ItemCondition=3000 = solo usato */
const ebayUrl = (r, used) => `https://www.ebay.it/sch/i.html?_nkw=${encodeURIComponent([r.name, has1(r.name, r.color) ? '' : r.color, {f: 'donna', m: 'uomo'}[(S.profile && S.profile.form) || ''] || ''].filter(Boolean).join(' '))}${used ? '&LH_ItemCondition=3000' : ''}`;
const has1 = (a, b) => String(a || '').toLowerCase().includes(String(b || '').toLowerCase().slice(0, -1));
const RX = {};
const money = (n, c) => { try { return n.toLocaleString(LOC, {style: 'currency', currency: c}); } catch { return n.toFixed(2) + ' ' + c; } };
function recCard(r) { const k = recId(r); RX[k] = r; const w = wished(r), n = pairsOf(r).length;
  return `<div class="rc"><button class="tile" data-act="rec" data-k="${esc(k)}"><div class="ph">${shape(r.sub, r.color)}</div><div class="nm">${esc(r.name)}</div><div class="mt">Si abbina con ${n} tuoi capi</div>${r.why ? `<span class="why">${esc(r.why)}</span>` : ''}</button>
  <button class="hb ${w ? 'on' : ''}" data-act="recWish" data-k="${esc(k)}" aria-label="${w ? 'Già in wishlist' : 'Aggiungi alla wishlist'}">${ic('heart')}</button></div>`; }
function vPezzo() {
  const p = S.profile, secs = feed(), pause = activeGoals().find(g => g.type === 'nobuy' || g.type === 'second'), z = stats().sleeping.filter(i => !onSale(i)).length;
  const head = `<div><p class="over">Idee dal tuo armadio</p><h1>Il pezzo giusto</h1><p class="muted sm" style="margin:6px 0 0">Pochi capi che si abbinano a quelli che hai già.</p></div>`;
  if (!S.items.length) return `<div class="stack">${head}<div class="empty"><h3>Prima serve il tuo armadio</h3><p>Aggiungi almeno 5 capi: così capisco cosa completa davvero i tuoi outfit.</p><button class="btn pri" data-act="addItem">${ic('plus')}Aggiungi un capo</button></div></div>`;
  return `<div class="stack">${head}
  <div class="chips">${[...(p.styles || []), S.items.length + ' capi'].filter(Boolean).map(x => `<span class="chip" style="cursor:default">${esc(x)}</span>`).join('')}<button class="chip" data-act="tasteEdit">Modifica gusti</button></div>
  ${pause ? `<div class="note" style="display:flex;gap:10px;align-items:center">${gIcon(pause.type, 'on', true)}<span>Hai un obiettivo "${esc(GT[pause.type].t)}" in corso: salva quello che ti piace in wishlist${pause.type === 'second' ? ' e cercalo usato' : ' e decidi alla fine della pausa'}.</span></div>` : ''}
  ${z ? `<button class="card row tastec" data-act="go" data-to="stats">${cic('wear', 34)}<span class="gr"><b>Prima guarda cosa hai</b><span class="muted sm">${z} ${z === 1 ? 'capo fermo' : 'capi fermi'} da più di 2 mesi: forse il pezzo giusto è già lì</span></span>${ic('right')}</button>` : ''}
  ${secs.length ? secs.map(x => `<div class="gap8"><h3>${esc(x.title)}${x.prem ? ' ' + PTAG : ''}</h3><div class="rail">${x.items.map(recCard).join('')}</div></div>`).join('') : `<div class="empty"><h3>Per ora non ti manca nulla</h3><p>Hai già i capi che ti avrei proposto, o li hai scartati. Puoi cambiare i tuoi gusti per vedere altre idee.</p></div>`}
  <p class="note">Il cuore salva il capo in wishlist. I disegni sono indicativi: foto, prezzi e taglie li vedi su eBay.</p></div>`;
}
function shRec(k) { const r = RX[k]; if (!r) return; openSheet(() => { const w = wished(r), pr = (r.pairs && r.pairs.length ? r.pairs.map(itemById).filter(Boolean) : pairsOf(r)).slice(0, 6);
  return `${shTop(esc(r.name), esc(SUBL[r.sub] + ' · ' + r.color))}<div class="big">${shape(r.sub, r.color)}</div>
  ${r.why ? `<p style="margin:14px 0 0"><span class="why" style="font-size:13px">${esc(r.why)}</span></p>${aiFlag('consigli', r.why)}` : ''}
  <div class="gap8" style="margin-top:16px"><p class="over">Lo abbini con</p>${pr.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${pr.map(i => tileItem(i)).join('')}</div>` : '<p class="muted sm">Ancora nessun capo adatto nel tuo armadio.</p>'}</div>
  <div class="row" style="margin-top:16px"><button class="btn ${w ? '' : 'pri'}" data-act="recWish" data-k="${esc(k)}" ${w ? 'disabled' : ''}>${ic('heart')}${w ? 'Già in wishlist' : 'Mi piace: in wishlist'}</button>
  <a class="btn" href="${esc(ebayUrl(r, activeGoals().some(g => g.type === 'second')))}" target="_blank" rel="noopener">${ic('ext')}Cercalo su eBay</a>
  <a class="btn" href="${esc(ebayUrl(r, true))}" target="_blank" rel="noopener">${ic('tag')}Solo usato</a>
  <button class="btn ghost" data-act="recHide" data-k="${esc(k)}">Non fa per me</button></div>`; }); }

const VIEWS = {pareri: vPareri, premium: vPremium, incassi: vIncassi, uso: vUso, obiettivi: vObiettivi, oggi: vOggi, armadio: vArmadio, outfit: vOutfit, agenda: vAgenda, profilo: vProfilo, stats: vStats, wishlist: vWishlist, valigia: vValigia, consulente: vConsulente, armocromia: vArmo, anno: vAnno, taglie: vTaglie, personalizza: vPersonalizza, trucchi: vTrucchi, pezzo: vPezzo};
/* ---------- fogli (bottom sheet) ---------- */
let SHEET = null;
/* finestre: il lettore di schermo le annuncia col titolo, la tastiera entra dentro e con Esc si chiudono */
let SHEET_RET = null;
function openSheet(fn) { if (!SHEET) SHEET_RET = document.activeElement; SHEET = fn; $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shTitle" tabindex="-1"><div class="grab"></div><div id="shc">${fn()}</div></div></div>`;
  const h = $('#shc h2'); if (h) h.id = 'shTitle'; else $('.sheet').removeAttribute('aria-labelledby');
  setTimeout(() => { const sh = $('.sheet'); if (sh && !sh.contains(document.activeElement)) sh.focus({preventScroll: true}); }, 30); }
if (!window.__armEsc) { window.__armEsc = 1; document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && SHEET && !$('#zoom') && !$('.adov')) { ev.preventDefault(); closeSheet(); } }); }
function reSheet() { const c = $('#shc'); if (SHEET && c) { c.innerHTML = SHEET(); const h = c.querySelector('h2'); if (h) h.id = 'shTitle'; } }
function closeSheet() { SHEET = null; BV = null; $('#layer').innerHTML = ''; if (SHEET_RET && SHEET_RET.isConnected && SHEET_RET.focus) { try { SHEET_RET.focus({preventScroll: true}); } catch {} } SHEET_RET = null; if (dictRec && dictOn) dictRec.stop(); }
const shTop = (t, sub = '') => `<div class="sh-top"><div>${sub ? `<p class="over">${sub}</p>` : ''}<h2>${t}</h2></div><button class="btn ib" data-act="close" aria-label="Chiudi">${ic('x')}</button></div>`;
const after = () => { reSheet(); render(); };

/* scheda capo */
let DELC = null;
function shItem(id) { DELC = null; openSheet(() => { const i = itemById(id); if (!i) return shTop('Capo eliminato');
  const n = (i.wears || []).length, l = lastWorn(i), c = cpw(i), dirty = isDirty(i), worn = (i.wears || []).includes(today());
  const gs = (i.groups || []).map(ucat).filter(Boolean), ws = wearsSinceWash(i);
  const det = [['Marca', i.brand ? esc(i.brand) : ''], ['Colore', i.color ? `<span class="idot" style="background:${HEX[i.color] || '#999'}"></span>${esc(i.color)}` : ''], ['Prezzo', i.price ? eur(i.price) : ''], ['Acquistato', i.bought ? esc(fmtDay(i.bought, {day: 'numeric', month: 'long', year: 'numeric'})) : ''], ['Provenienza', i.second ? 'Seconda mano' : i.price || i.bought ? 'Nuovo' : ''], ['Stagioni', (i.seasons || []).length ? i.seasons.map(s => `<span class="iseas">${esc(s)}</span>`).join('') : '']].filter(x => x[1]);
  const facts = [tRange(i) ? `<span>${ic('temp')}Da indossare ${tRange(i)}</span>` : '', armo() && nearFace(i) ? `<span>${ic('drop')}${armoFit(i) > 0 ? `Nei tuoi colori (${esc(armo().l)}): ti valorizza vicino al viso` : armoFit(i) < 0 ? 'Per la tua armocromia è meglio lontano dal viso: abbinalo a una sciarpa o un gioiello nei tuoi colori' : 'Colore neutro per la tua armocromia'}</span>` : ''].filter(Boolean);
  return `${shTop(esc(i.name), esc(SUBL[i.sub] || ''))}<div class="isheet">
  <div class="ihero" style="--tint:${HEX[i.color] || 'transparent'}"><button class="big zoomable" data-act="zoom" data-id="${i.id}" aria-label="Apri a schermo intero">${pic(i)}<span class="zIco">${ic('expand')}</span></button>
    <span class="ibadges">${i.second ? `<span>${ic('recycle')}2ª mano</span>` : ''}${onSale(i) ? `<span class="sale">${ic('tag')}In vendita</span>` : ''}${dirty ? `<span class="dirty">${ic('wash')}Da lavare</span>` : ''}</span></div>
  ${gs.length || (i.tags || []).length ? `<div class="chips wrap">${gs.map(g => `<button class="chip" data-act="goCat" data-id="${g.id}">${ic('folder')}${esc(g.n)}</button>`).join('')}${(i.tags || []).map(t => `<button class="chip" data-act="goTag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
  <div class="istats"><span><i style="--c:#3FB37A">${ic('hanger')}</i><b>${n}</b><small>${n === 1 ? 'volta' : 'volte'} indossato</small></span><span><i style="--c:#4F7DF0">${ic('cal')}</i><b>${l ? (daysAgo(l) === 0 ? 'Oggi' : daysAgo(l) + ' gg') : '—'}</b><small>${l ? 'ultima volta' : 'mai indossato'}</small></span><span><i style="--c:#E0A22A">${ic('coin')}</i><b>${c != null ? eur(c).replace(',00', '') : '—'}</b><small>costo per uso</small></span></div>
  ${facts.length ? `<div class="ifacts">${facts.join('')}</div>` : ''}
  ${i.note ? `<div class="notebox">${ic('note')}<p>${esc(i.note)}</p></div>` : ''}
  ${onSale(i) ? `<div class="irow sale"><span class="iri">${ic('tag')}</span><span class="gr"><b>In vendita${i.sale.ask ? ' a ' + money(Number(i.sale.ask), 'EUR') : ''}</b><span class="xs muted">Dal ${fmtDay(i.sale.on, {day: 'numeric', month: 'long'})}. Dress me e Stylist non lo propongono</span></span><button class="btn" data-act="sell" data-id="${i.id}">Gestisci</button></div>` : ''}
  <div class="irow ${dirty ? 'dirty' : 'clean'}"><span class="iri">${ic('wash')}</span><span class="gr"><b>${dirty ? 'Da lavare' : 'Pulito'}</b><span class="xs muted">${ws ? `Indossato ${ws} ${ws === 1 ? 'volta' : 'volte'} ${i.washed ? 'dall\'ultimo lavaggio' : ''}` : i.washed ? 'Lavato il ' + fmtDay(i.washed, {day: 'numeric', month: 'short'}) : 'Nessun utilizzo dall\'ultimo lavaggio'}${Number(i.washEvery) > 0 ? ` · da lavare ogni ${i.washEvery} utilizzi` : ''}</span></span>
  <button class="btn" data-act="${dirty ? 'washed' : 'toWash'}" data-id="${i.id}">${dirty ? `${ic('check')}Lavato` : 'Da lavare'}</button></div>
  ${det.length ? `<div class="idet"><p class="over">Dettagli</p>${det.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
  <button class="btn pri full iwear" data-act="wearItem" data-id="${i.id}" ${worn ? 'disabled' : ''}>${ic('check')}${worn ? 'Indossato oggi' : "L'ho messo oggi"}</button>
  <div class="iacts"><button data-act="styleWith" data-id="${i.id}"><i style="--c:#8B5CF6">${ic('shuffle')}</i>Abbinalo</button><button data-act="editItem" data-id="${i.id}"><i style="--c:#4F7DF0">${ic('edit')}</i>Modifica</button>${onSale(i) ? '' : `<button data-act="sell" data-id="${i.id}"><i style="--c:#3FB37A">${ic('tag')}</i>Vendilo</button>`}</div>
  <button class="btn ghost danger idel" data-act="delItem" data-id="${i.id}">${ic('trash')}${DELC === i.id ? 'Conferma eliminazione' : 'Elimina il capo'}</button></div>`; }); }

/* vendilo: prepara l'annuncio, senza AI. La bozza resta nel capo (item.sale) */
let SL = null;
const slSearch = i => encodeURIComponent([i.brand, SUBL[i.sub], i.color].filter(Boolean).join(' '));
const slHint = () => { const i = itemById(SL.id), r = i && sellPrice(i.price, SL.cond); return !i ? '' : r ? `Indicativo: <b>${r[0] === r[1] ? money(r[0], 'EUR') : `da ${money(r[0], 'EUR')} a ${money(r[1], 'EUR')}`}</b>, partendo da ${money(Number(i.price), 'EUR')} pagati.` : Number(i.price) > 0 ? 'Scegli le condizioni per avere un prezzo indicativo.' : 'Non so quanto l’hai pagato: tocca «Già venduti» per vedere a quanto sono stati venduti capi simili.'; };
const slText = () => { const i = itemById(SL.id); return SL.txt != null ? SL.txt : sellText(i, SL); };
function slSave(me = SL) { clearTimeout(me.t); const i = itemById(me.id); if (!i) return; const {cond, size, mat, meas, flaw, ask, txt, on} = me; return saveRec('items', {...i, sale: {cond, size, mat, meas, flaw, ask, txt, on}}); }
const slLater = () => { const me = SL; clearTimeout(me.t); me.t = setTimeout(() => slSave(me), 700); };
function slSync() { const a = $('#slTitle'), b = $('#slTxt'), h = $('#slHint'), i = itemById(SL.id); if (a) a.value = sellTitle(i, SL); if (b && SL.txt == null) b.value = slText(); if (h) h.innerHTML = slHint(); }
async function slPhoto(i) {
  if (!i.photo) return; const me = SL, im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = i.photo; });
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); me.jpg = c.toDataURL('image/jpeg', .92);
  const b = $('#slPh'); if (b && SL === me) { b.href = me.jpg; b.hidden = false; }
}
function shSell(id) {
  const i0 = itemById(id); if (!i0) return; const o = i0.sale || {};
  SL = {id, cond: o.cond || '', size: o.size || '', mat: o.mat || '', meas: o.meas || '', flaw: o.flaw || '', ask: o.ask || '', txt: o.txt ?? null, on: o.on || null, sold: false, jpg: null, t: null};
  openSheet(() => { const i = itemById(id); if (!i) return shTop('Capo eliminato');
    if (SL.sold) return `${shTop('Venduto!', esc(i.name))}<div class="gap16"><label class="f"><span>Quanto hai incassato? (€)</span><input type="number" inputmode="decimal" min="0" step="0.5" data-sl="got" value="${esc(SL.got)}"></label>
      <p class="note" style="margin:0">Il capo esce dall’armadio e dagli outfit che lo contengono. L’incasso resta nelle Statistiche.</p>
      <div class="row"><button class="btn pri" data-act="slDone">${ic('check')}Conferma e togli dall’armadio</button><button class="btn" data-act="slBack">Indietro</button></div></div>`;
    const inp = (k, l, ph, n) => `<label class="f"><span>${l}</span><input type="text" data-sl="${k}" maxlength="${n}" placeholder="${ph}" value="${esc(SL[k])}"></label>`;
    return `${shTop('Vendilo', esc(i.name))}<div class="gap16">
    <div class="slhead"><div class="mini">${pic(i)}</div><p class="muted sm" style="margin:0">Preparo l’annuncio, poi lo pubblichi tu su eBay.</p></div>
    <div><p class="over">1 · Condizioni</p><div class="chips wrap" style="margin-top:8px">${chipsHtml(SELL_CONDS.map(c => [c[0], c[1]]), SL.cond, 'slCond')}</div></div>
    <div class="two">${inp('size', 'Taglia', 'es. M o 42', 20)}${inp('mat', 'Materiale', 'es. 100% cotone', 80)}</div>
    ${inp('meas', 'Misure · facoltativo', 'es. spalle 42 cm, lunghezza 68 cm', 160)}${inp('flaw', 'Difetti · facoltativo', 'es. piccolo segno sulla manica', 200)}
    <div><p class="over">2 · Prezzo</p><p class="sm" id="slHint" style="margin:0 0 8px">${slHint()}</p><div class="two" style="align-items:end"><label class="f"><span>Il tuo prezzo (€)</span><input type="number" inputmode="decimal" min="0" step="0.5" data-sl="ask" value="${esc(SL.ask)}"></label><a class="btn" href="https://www.ebay.it/sch/i.html?_nkw=${slSearch(i)}&LH_Sold=1&LH_Complete=1" target="_blank" rel="noopener">${ic('ext')}Già venduti</a></div></div>
    <div class="gap8"><p class="over">3 · Annuncio</p><label class="f"><span>Titolo</span><input type="text" id="slTitle" readonly value="${esc(sellTitle(i, SL))}"></label><button class="btn" data-act="slCopy" data-k="slTitle">${ic('copy')}Copia titolo</button>
    <label class="f"><span>Descrizione</span><textarea id="slTxt" data-sl="txt" rows="11" maxlength="1500">${esc(slText())}</textarea></label><div class="row"><button class="btn" data-act="slCopy" data-k="slTxt">${ic('copy')}Copia descrizione</button><button class="btn ghost" data-act="slAuto" id="slAuto" ${SL.txt == null ? 'hidden' : ''}>Riscrivila dai dati</button></div></div>
    <div class="gap8"><p class="over">4 · Foto</p><p class="sm" style="margin:0">Fanne di nuove con luce naturale: davanti, dietro, etichetta con taglia e materiale, e un primo piano dei difetti. Vendono meglio di una foto senza sfondo.</p>${i.photo ? `<a class="btn" id="slPh" download="${esc(String(i.name).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'capo')}.jpg" ${SL.jpg ? `href="${SL.jpg}"` : 'hidden'}>${ic('cam')}Scarica la foto che hai già</a>` : ''}</div>
    ${['profumi', 'calze'].includes(i.sub) ? '<p class="note" style="margin:0">Profumi e calze: di solito si possono vendere solo se nuovi. Controlla le regole del sito prima di pubblicare.</p>' : ''}
    <div class="gap8"><p class="over">5 · Pubblica</p><a class="btn full" href="https://www.ebay.it/sl/sell" target="_blank" rel="noopener">${ic('ext')}Apri eBay</a>
    ${SL.on ? `<button class="btn pri full" data-act="slSold">${ic('check')}L’ho venduto</button><button class="btn full" data-act="slOff">Togli dalla vendita</button>` : `<button class="btn pri full" data-act="slOn">${ic('tag')}Segna come in vendita</button><p class="muted xs" style="margin:0">Resta nel tuo armadio con l’etichetta «In vendita», ma Dress me e lo Stylist non lo propongono più.</p>`}</div></div>`; });
  slPhoto(i0).catch(() => {});
}
async function removeItem(id) {
  for (const o of S.outfits.filter(o => o.items.includes(id))) { o.items = o.items.filter(x => x !== id); await saveRec('outfits', o); }
  await delRec('items', id);
}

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
const armo = () => isPrem() ? armoSaved() : null;
const armoSaved = () => { const a = S.profile && S.profile.armo; return a && ARMO[a.id] ? {...ARMO[a.id], id: a.id, on: a.on !== false, src: a.src, at: a.at} : null; };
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
  const ways = !isPrem() ? armoLock() : armoWays(a);
  if (!a) return `<div class="stack">${backBtn('oggi')}${armoIntro()}${isPrem() ? armoSteps() + ways : ways + armoSeasonsTeaser()}</div>`;
  const src = {quiz: 'dal test', foto: 'dall’analisi della foto', manuale: 'scelta da te'}[a.src] || '';
  const cicon = {Calda: 'sun', Fredda: 'snow', Chiara: 'sun', Media: 'drop', Profonda: 'drop', Brillante: 'spark', Polverosa: 'cloud', Morbida: 'cloud', Intensa: 'spark', Neutra: 'drop', Scura: 'drop', Luminosa: 'sun', Brillantissima: 'spark'};
  return `<div class="stack">${backBtn('oggi')}
  <div class="ahero" style="background:linear-gradient(135deg,${a.pal.slice(0, 5).map(x => x[1]).join(',')})">
    <div class="aglass"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start;gap:10px"><div><p class="over">La tua armocromia${src ? ' · ' + src : ''}</p><h1>${esc(a.l)}</h1></div>${armoWheel(a.id, 76)}</div>
      <p class="sm" style="margin:2px 0 0">${esc(a.d)}</p>
      <div class="atraits">${a.c.map(x => `<span>${ic(cicon[x] || 'drop')}${esc(x)}</span>`).join('')}</div></div></div>
  ${AR.why && a.src === 'foto' ? `<p class="note">${esc(AR.why)}</p>${aiFlag('armocromia', AR.why)}` : ''}
  <div class="card gap16">${secHd('drop', '#E2457E', 'I colori che ti illuminano', 'La tua palette: portali vicino al viso')}
    <div class="achips">${a.pal.map(([n, h]) => `<div><span style="--c:${h}"></span><small>${esc(n)}</small></div>`).join('')}</div>
    <div class="aside"><div><p class="over">Neutri</p><div class="aneu">${a.neu.map(n => `<span><i style="background:${neuHex(n)}"></i>${esc(n)}</span>`).join('')}</div></div>
      <div><p class="over">Metalli</p><span class="ametal" style="background:${metalGrad(a.met)}">${esc(a.met)}</span></div></div></div>
  <div class="card gap16">${secHd('eyeoff', '#8A8079', 'Colori che ti spengono', 'Meglio lontano dal viso')}
    <div class="achips no">${a.av.map(([n, h]) => `<div><span style="--c:${h}"></span><small>${esc(n)}</small></div>`).join('')}</div>
    <p class="muted sm" style="margin:0">Non devi buttarli: usali per pantaloni, gonne, scarpe e borse.</p></div>
  <div class="card gap16">${secHd('spark', '#E0A22A', 'Come usarla ogni giorno', 'Tre consigli pratici')}
    <ol class="atips">${a.tips.map((t, k) => `<li><b>${k + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol></div>
  <div class="card gap16"><div class="row" style="flex-wrap:nowrap;gap:16px;align-items:center"><span class="aring" style="--p:${pct};--c:${a.pal[0][1]}"><b>${pct}%</b></span><div><p class="over">Il tuo armadio</p><h3 style="margin-top:2px">Nei tuoi colori</h3><p class="muted sm" style="margin:4px 0 0">${its.length ? `${good.length} dei ${its.length} capi che porti vicino al viso ti valorizzano.` : 'Aggiungi qualche capo per vedere quanto il tuo armadio è nei tuoi colori.'}</p></div></div>
    ${good.length ? `<p class="over">Ti valorizzano</p><div class="grid c4">${good.slice(0, 12).map(i => tileItem(i)).join('')}</div>` : ''}
    ${bad.length ? `<p class="over">Meglio lontano dal viso</p><div class="grid c4">${bad.slice(0, 12).map(i => tileItem(i)).join('')}</div><p class="muted xs" style="margin:0">Se li indossi, aggiungi vicino al viso una sciarpa, un colletto o un gioiello nei tuoi colori.</p>` : ''}
    <div class="ck" style="border:0;border-top:1px solid var(--line);border-radius:0;cursor:default;padding:14px 0 0"><span class="gr"><b>Usala negli abbinamenti</b><span class="muted sm" style="display:block">Dress me e Stylist AI preferiscono i tuoi colori vicino al viso</span></span>${swBtn(a.on, 'armoToggle', 'Usala negli abbinamenti')}</div></div>
  <details class="card aredo"><summary><span class="ag sm" style="background:linear-gradient(135deg,${a.pal[0][1]},${a.pal[2][1]})">${ic('refresh')}</span><span class="gr"><b>Rifai o cambia stagione</b><span class="muted xs" style="display:block">Con un nuovo selfie o scegliendola tu</span></span>${ic('right')}</summary><div class="gap16" style="margin-top:14px">${ways}</div></details>
  <p class="muted xs">L’armocromia è un’indicazione di stile, non una regola: se un colore ti piace e ti fa sentire bene, indossalo.</p></div>`;
}
/* armocromia: intro, passi, scelta e lucchetto */
const armoDots = (k, n = 5) => `<span class="adots">${ARMO[k].pal.slice(0, n).map(([, h]) => `<i style="background:${h}"></i>`).join('')}</span>`;
const armoIntro = () => `<div class="aintro"><div class="aiwheel">${armoWheel('', 132)}</div>
  <p class="over">I colori giusti per te</p><h1>Armocromia</h1><p class="sm">Scopri la tua stagione tra le 12 dell’armocromia: l’app la userà per consigliarti i colori che ti valorizzano vicino al viso, negli abbinamenti e nei capi da comprare.</p>
  <div class="aipills"><span>${ic('drop')}12 stagioni</span><span>${ic('cam')}Un selfie</span><span>${ic('eyeoff')}Foto non salvata</span></div></div>`;
const armoSteps = () => `<div class="asteps">${[['cam', 'Scatta', 'un selfie con luce naturale'], ['spark', 'L’AI analizza', 'pelle, occhi e capelli'], ['drop', 'Ecco i tuoi colori', 'palette, consigli e tema']].map(([i, t, d], k) => `<div><span class="asn">${k + 1}</span><span class="asi">${ic(i)}</span><b>${t}</b><span class="xs muted">${d}</span></div>`).join('')}</div>`;
const armoSeasonsTeaser = () => `<div class="gap8"><p class="over">Le 4 stagioni</p><div class="aseas">${ARMO_SEASONS.map(se => { const ids = ARMO_IDS.filter(k => ARMO[k].s === se), cols = ids.flatMap(k => ARMO[k].pal.slice(0, 2).map(x => x[1]));
  return `<div class="asea"><span class="aseabar" style="background:linear-gradient(120deg,${cols.join(',')})"></span><b>${se}</b><span class="xs muted">${ids.map(k => esc(ARMO[k].l.replace(se + ' ', ''))).join(' · ')}</span></div>`; }).join('')}</div></div>`;
function armoWays(a) {
  const tips = [['sun', 'Luce naturale'], ['eyeoff', 'Senza trucco'], ['user', 'Capelli visibili']];
  return `<div class="gap8"><p class="over">${a ? 'Con un nuovo selfie' : 'Scoprila'}</p>
  <div class="card gap16 aself"><div class="row" style="gap:14px;flex-wrap:nowrap"><span class="ag" style="background:linear-gradient(135deg,#F2A27A,#E58FA8 55%,#8FB0D6)">${ic('cam')}</span><span class="gr"><b>Con un selfie</b><span class="muted sm" style="display:block">La foto serve solo per l’analisi e non viene salvata.</span></span></div>
    <div class="atips2">${tips.map(([i, t]) => `<span>${ic(i)}${t}</span>`).join('')}</div>
    <label class="drop adrop ${AR.photo ? 'has' : ''}">${AR.photo ? `<img src="${AR.photo}" alt="Il tuo selfie">` : `<span class="adface">${ic('user')}</span><b>Scegli un selfie</b><span class="xs muted">Viso dritto, sfondo chiaro</span>`}<input type="file" accept="image/*" data-file="armo"></label>
    ${aiOn() ? `<button class="btn ai full" data-act="armoAI" ${AR.photo && !AR.busy ? '' : 'disabled'}>${AR.busy ? '<i class="spin"></i>Analizzo…' : ic('spark') + 'Analizza la mia armocromia'}</button>` : `<p class="note">L'AI non è disponibile qui: se conosci già la tua stagione puoi sceglierla qui sotto.</p>`}</div>
  <div class="card gap16"><div class="row" style="gap:14px;flex-wrap:nowrap"><span class="ag" style="background:linear-gradient(135deg,#A9B89A,#C49A6C)">${ic('check')}</span><span class="gr"><b>Conosco già la mia stagione</b><span class="muted sm" style="display:block">Sceglila tra le 12: la palette si aggiorna subito.</span></span></div>
    ${ARMO_SEASONS.map(se => `<div class="gap8"><p class="over" style="margin:0">${se}</p><div class="apick">${ARMO_IDS.filter(k => ARMO[k].s === se).map(k => `<button class="${a && a.id === k ? 'on' : ''}" data-act="armoSet" data-v="${k}" aria-pressed="${!!(a && a.id === k)}">${armoDots(k, 4)}<b>${esc(ARMO[k].l.replace(se + ' ', ''))}</b></button>`).join('')}</div></div>`).join('')}</div></div>`;
}
/* ruota delle 12 stagioni, con la tua evidenziata */
function armoWheel(id, size) {
  const c = 50, r1 = 46, r0 = 24, n = ARMO_IDS.length, pt = (r, a) => [c + r * Math.sin(a), c - r * Math.cos(a)];
  const seg = ARMO_IDS.map((k, i) => { const a0 = i / n * Math.PI * 2 + .02, a1 = (i + 1) / n * Math.PI * 2 - .02, me = k === id, R = me ? r1 + 3 : r1;
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z" fill="${ARMO[k].pal[0][1]}" ${me ? 'stroke="#fff" stroke-width="2.5"' : id ? 'opacity=".55"' : ''}/>`; }).join('');
  if (!id) return `<svg class="awheel" viewBox="-4 -4 108 108" width="${size}" height="${size}" aria-hidden="true">${seg}<circle cx="50" cy="50" r="20" fill="rgba(255,255,255,.9)"/><text x="50" y="55" text-anchor="middle" font-size="15" font-weight="700" fill="#1A1714">12</text></svg>`;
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

/* scontorno nel dispositivo: prima con l'AI (bgai.js); se non è disponibile, trova lo sfondo partendo dai bordi */
const loadImg = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
let aiLast = {src: null, m: null};
async function cutMask(src, level = 1, onMsg) {
  const M = await cutSource(src), m = aiLast.src === src ? aiLast.m : await aiMask(M.c, onMsg);
  if (!m) return cutMaskColor(src, level);
  aiLast = {src, m};
  /* porto la maschera alla misura della foto; la sensibilità decide quanto stringere il bordo */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', {willReadFrequently: true}); };
  const s = cv(320, 320), id = s.createImageData(320, 320); for (let i = 0; i < m.length; i++) { id.data[i * 4] = m[i]; id.data[i * 4 + 3] = 255; } s.putImageData(id, 0, 0);
  const b = cv(M.w, M.h); b.imageSmoothingQuality = 'high'; b.drawImage(s.canvas, 0, 0, M.w, M.h); const q = b.getImageData(0, 0, M.w, M.h).data, lo = [15, 50, 110][level];
  let n = 0; for (let i = 0; i < M.a.length; i++) { M.a[i] = (q[i * 4] - lo) * 255 / 130; if (M.a[i] > 128) n++; }
  return n < M.a.length * .01 ? cutMaskColor(src, level) : M;
}
async function cutMaskColor(src, level = 1) {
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
  try { F.mask = await cutMask(F.orig, F.cutLv ?? 1, t => { const e = $('#cutMsg'); if (e) e.textContent = t; }); F.photo = encodeCut(F.mask); F.cut = true; F.cutFail = false; const tip = cutCheck(F.mask); if (tip) toast(tip); }
  catch (e) { F.cutFail = true; toast(e.message === 'nobg' ? 'Sfondo troppo vario: contorna il capo a mano' : e.message === 'allbg' ? 'Il capo si confonde con lo sfondo: contorna il capo a mano' : 'Non riesco a scontornare questa foto: contornala a mano'); }
  if (F) { F.cutBusy = false; reSheet(); }
}
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && CE) { ev.stopImmediatePropagation(); A.ceCancel(); } }, true);

/* modulo capo */
let F = null;
function shForm(item, fromWish) {
  F = item ? {...item, seasons: [...(item.seasons || [])], groups: [...(item.groups || [])], tags: [...(item.tags || [])], note: item.note || '', tmin: item.tmin ?? '', tmax: item.tmax ?? ''} : {id: null, name: '', cat: 'vestiti', sub: 'tshirt', color: 'nero', seasons: [], tags: [], note: '', tmin: '', tmax: '', groups: UI.cat.startsWith('u:') && ucat(UI.cat.slice(2)) ? [UI.cat.slice(2)] : [], brand: '', price: '', bought: today(), second: false, photo: null};
  F.fromWish = fromWish || null; F.busy = false; F.aiNote = ''; F.more = false;
  const moreN = () => [F.groups.length, F.tags.length, F.brand, F.price, F.note, F.tmin !== '' || F.tmax !== '', F.washEvery, F.second].filter(Boolean).length;
  openSheet(() => `${shTop(F.id ? 'Modifica capo' : 'Nuovo capo')}<div class="af">
  <div class="af-photo"><label class="drop af-drop ${F.cut ? 'cut' : ''} ${F.photo ? 'has' : ''}">${F.cutBusy ? '<span class="cutwork"><i class="spin"></i><span id="cutMsg">Tolgo lo sfondo…</span></span>' : ''}${F.photo ? `<img src="${esc(F.photo)}" alt="Foto del capo">` : `<span class="af-cam">${ic('cam')}</span><b>Scatta o scegli una foto</b><span class="muted sm">${aiOn() ? "L'AI riconosce tipo, colore e stagione" : 'Facoltativa: senza foto usiamo un disegno'}</span>`}<input type="file" accept="image/*" data-file="item" aria-label="${F.photo ? 'Cambia foto' : 'Aggiungi una foto'}"></label>
  ${F.photo ? `<div class="af-tools"><button class="af-tool" data-act="fCut" ${F.cutBusy ? 'disabled' : ''}>${ic('cut')}<span>${F.cut ? 'Rifai' : 'Scontorna'}</span></button><button class="af-tool" data-act="fCutEdit" ${F.cutBusy ? 'disabled' : ''}>${ic('edit')}<span>Ritocca</span></button>${F.cut ? `<button class="af-tool" data-act="fCutUndo">${ic('left')}<span>Annulla</span></button>` : `<label class="af-tool">${ic('refresh')}<span>Cambia</span><input type="file" accept="image/*" data-file="item" aria-label="Cambia foto"></label>`}</div>
  ${F.cut ? `<div class="af-sens"><span class="muted sm">Sensibilità</span><div class="chips">${chipsHtml([['0', 'Delicata'], ['1', 'Media'], ['2', 'Forte']], String(F.cutLv ?? 1), 'fCutLv')}</div></div>` : ''}
  <details class="ce-tips in-form" ${F.cutFail ? 'open' : ''}><summary>Consigli per una foto perfetta</summary><p class="muted xs" style="margin:8px 0 0">Lo sfondo si toglie sul tuo dispositivo. Con Ritocca puoi contornare il capo con il dito.</p>${cutTips()}</details>` : ''}</div>
  ${F.id || F.photo ? '' : `<div class="af-batch">${bvBtn('c')}</div>`}
  ${F.busy ? `<span class="aiwork">${'<i class="spin"></i>'}L'AI sta guardando il capo…</span>` : F.aiNote ? `<span class="aiwork">${ic('spark')}${esc(F.aiNote)}</span>` : ''}
  <div class="af-card">
    <label class="f"><span>Nome</span><input type="text" data-f="name" value="${esc(F.name)}" placeholder="Es. Camicia di lino"></label>
    <div class="gap8"><p class="over">Tipo</p><div class="chips">${chipsHtml(Object.entries(CATS), F.cat, 'fCat')}</div><div class="chips wrap">${chipsHtml(SUBS[F.cat], F.sub, 'fSub')}</div></div>
    <div class="gap8"><p class="over">Colore · ${esc(F.color)}${armo() ? ` <span style="text-transform:none;letter-spacing:0;font-weight:500">· il puntino indica i tuoi colori</span>` : ''}</p><div class="af-sw">${COLORS.map(([n, h]) => `<button class="sw ${F.color === n ? 'on' : ''} ${armo() && armo().top.includes(n) ? 'mine' : ''}" style="background:${h}" data-act="fCol" data-v="${n}" aria-label="${n}${armo() && armo().top.includes(n) ? ', nei tuoi colori' : ''}" aria-pressed="${F.color === n}"></button>`).join('')}</div></div>
    <div class="gap8"><p class="over">Stagioni</p><div class="chips wrap">${SEASONS.map(s => `<button class="chip ${F.seasons.includes(s) ? 'on' : ''}" data-act="fSea" data-v="${s}" aria-pressed="${F.seasons.includes(s)}">${s}</button>`).join('')}</div></div>
  </div>
  <button class="af-more" data-act="fMore" aria-expanded="${F.more}"><span class="af-mi">${ic('tag')}</span><span class="gr"><b>Altri dettagli</b><span class="muted xs">Marca, prezzo, etichette, note · facoltativi</span></span>${moreN() ? `<span class="vcnt">${moreN()}</span>` : ''}<span class="af-chev">${ic('right')}</span></button>
  ${F.more ? `<div class="af-card">
    <div class="two"><label class="f"><span>Marca</span><input type="text" data-f="brand" value="${esc(F.brand)}"></label><label class="f"><span>Prezzo (€)</span><input type="number" inputmode="decimal" data-f="price" value="${esc(F.price)}"></label></div>
    <div class="two"><label class="f"><span>Data d'acquisto</span><input type="date" data-f="bought" value="${esc(F.bought)}"></label><div class="f"><span style="display:block;margin-bottom:6px;font-size:13px;font-weight:600">Provenienza</span><div class="chips">${chipsHtml([['0', 'Nuovo'], ['1', '2ª mano']], F.second ? '1' : '0', 'fSec')}</div></div></div>
    <div class="gap8"><p class="over">Le tue categorie</p>${ucats().length ? `<div class="chips wrap">${ucats().map(c => `<button class="chip ${F.groups.includes(c.id) ? 'on' : ''}" data-act="fGrp" data-v="${c.id}">${esc(c.n)}</button>`).join('')}</div>` : `<p class="muted sm" style="margin:0">Crea categorie tue, come Palestra o Costumi: un capo può stare in più di una.</p>`}
    <div class="row" style="flex-wrap:nowrap"><input type="text" id="fNewCat" maxlength="24" placeholder="Nuova categoria, es. Palestra" aria-label="Nuova categoria"><button class="btn" data-act="fAddGrp">${ic('plus')}Crea</button></div></div>
    <div class="gap8"><p class="over">Etichette</p><div class="chips wrap">${[...new Set([...allTags(), ...F.tags, ...(allTags().length < 5 ? TAG_SUG : [])])].map(t => `<button class="chip ${F.tags.includes(t) ? 'on' : ''}" data-act="fTag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>
    <div class="row" style="flex-wrap:nowrap"><input type="text" id="fNewTag" maxlength="20" placeholder="Nuova etichetta, es. vita alta" aria-label="Nuova etichetta"><button class="btn" data-act="fAddTag">${ic('plus')}Aggiungi</button></div></div>
    <div class="gap8"><p class="over">Temperature adatte</p><div class="two"><label class="f"><span>Da (°C)</span><input type="number" inputmode="numeric" data-f="tmin" value="${esc(F.tmin)}" placeholder="es. 5"></label><label class="f"><span>A (°C)</span><input type="number" inputmode="numeric" data-f="tmax" value="${esc(F.tmax)}" placeholder="es. 28"></label></div><p class="muted xs" style="margin:0">Fuori da queste temperature Dress me e lo stylist non lo propongono.</p></div>
    <label class="f"><span>Da lavare ogni quanti utilizzi</span><input type="number" inputmode="numeric" min="1" max="30" data-f="washEvery" value="${esc(F.washEvery ?? '')}" placeholder="Es. 1 per le t-shirt, 5 per i jeans"></label>
    <label class="f"><span>Note personali</span><textarea data-f="note" rows="3" maxlength="300" placeholder="Es. Copre i fianchi, lavare a 30°">${esc(F.note)}</textarea></label>
  </div>` : ''}
  <div class="af-save"><button class="btn pri full" data-act="saveItem">${ic('check')}${F.id ? 'Salva modifiche' : 'Aggiungi all\'armadio'}</button></div></div>`);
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
  return `${shTop(esc(o.name), esc([(OCC.find(x => x[0] === o.occ) || [, ''])[1], o.lookbook].filter(Boolean).join(' · ')))}${collage(o.items)}${mkPanel(o.items, o.occ, o.mk, 'outfit:' + o.id)}
  <div class="grid" style="margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${o.items.map(itemById).filter(Boolean).map(i => tileItem(i)).join('')}</div>
  <div class="row" style="margin-top:16px;flex-wrap:nowrap"><input type="date" id="odate" value="${today()}" aria-label="Data"><button class="btn pri" data-act="planOutfit" data-id="${o.id}">Pianifica</button></div>
  <div class="row" style="margin-top:12px"><button class="btn" data-act="wearOutfit" data-id="${o.id}">${ic('check')}Indossato oggi</button><button class="btn" data-act="askOpen" data-id="${o.id}">${ic('chat')}Chiedi un parere</button><button class="btn" data-act="editOutfit" data-id="${o.id}">${ic('edit')}Modifica</button><button class="btn danger" data-act="delOutfit" data-id="${o.id}">${ic('trash')}${DELC === o.id ? 'Conferma' : 'Elimina'}</button></div>`; }); }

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
  CP = {o: o || null, date: date || null, lay, acc: its.some(i => CROWS.acc.f(i)), sel, pin: {}, f: {sea: '', clean: true, cat: ''}, fopen: false, extra: [], occ: (o && o.occ) || TODAY.occ || 'casual', mk: (o && o.mk) || null}; MKO = '';
  for (const r of Object.keys(CROWS)) { const it = its.find(i => CROWS[r].f(i) && !used.has(i.id)); if (it) { sel[r] = it.id; used.add(it.id); } }
  CP.extra = its.filter(i => !used.has(i.id)).map(i => i.id);
  CP.layers = sel.top3 ? 2 : sel.top2 ? 1 : 0;
  if (!o) cpShuffle(true);
  if (CP.mk) CP.mk = {...CP.mk, k: cpIds().join()};
  let z = $('#composer'); if (!z) { z = document.createElement('div'); z.id = 'composer'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', 'Crea outfit'); document.body.appendChild(z); }
  drawComposer();
}
function drawComposer() {
  const z = $('#composer'); if (!z || !CP) return;
  const rows = cpRows(), lays = [[2, 'Abito e scarpe'], [3, 'Sopra, sotto e scarpe'], [4, 'Con capospalla']];
  const nf = (CP.f.sea ? 1 : 0) + (CP.f.cat ? 1 : 0) + (CP.f.clean ? 0 : 1);
  z.innerHTML = `<div class="cp-top"><button class="zb2" data-act="cpClose" aria-label="Chiudi">${ic('x')}</button><div class="cp-tt"><b>${CP.o ? 'Modifica outfit' : 'Crea outfit'}</b><span class="xs muted" id="cpCount"></span></div><span class="cp-look" id="cpLook" aria-hidden="true"></span></div>
  <div class="cp-bar"><button class="cp-f ${nf || CP.fopen ? 'on' : ''}" data-act="cpFilter" aria-expanded="${CP.fopen}" aria-label="Filtri">${ic('filter')}${nf ? `<span>${nf}</span>` : ''}</button><span class="cp-hint">Scorri le righe · ${ic('pin')} blocca</span><button class="btn pri" data-act="cpSave">${ic('check')}Salva</button></div>
  ${CP.fopen ? `<div class="cp-fp"><div class="chips">${chipsHtml([['', 'Tutte le stagioni'], ...SEASONS.map(x => [x, x])], CP.f.sea, 'cpSea')}</div>
    ${ucats().length ? `<div class="chips">${chipsHtml([['', 'Tutte le categorie'], ...ucats().map(c => [c.id, c.n])], CP.f.cat, 'cpCat')}</div>` : ''}
    <div class="chips"><button class="chip ${CP.f.clean ? 'on' : ''}" data-act="cpClean">Nascondi i capi da lavare</button></div></div>` : ''}
  <div class="cp-rows">${rows.map(r => { const list = cpList(r), R = CROWS[r];
    const cards = [...(R.opt ? [`<div class="cpit none ${!CP.sel[r] ? 'cur' : ''}" data-id=""><div class="cpph"><span>Senza ${R.l.toLowerCase()}</span></div></div>`] : []),
      ...list.map(i => `<div class="cpit ${CP.sel[r] === i.id ? 'cur' : ''}" data-id="${i.id}"><button class="cpph" style="--tint:${HEX[i.color] || 'transparent'}" data-act="cpTap" data-r="${r}" data-id="${i.id}" aria-label="${esc(i.name)}">${pic(i)}${isDirty(i) ? `<span class="wbadge">${ic('wash')}</span>` : ''}</button><button class="cppin ${CP.pin[r] && CP.sel[r] === i.id ? 'on' : ''}" data-act="cpPin" data-r="${r}" aria-label="${CP.pin[r] ? 'Sblocca' : 'Blocca'} ${esc(i.name)}">${ic('pin')}</button><span class="cpnm">${esc(i.name)}</span></div>`)];
    const lab = (r === 'top' || r === 'dress') && CP.layers ? (r === 'top' ? 'Sopra · base' : 'Abito · base') : R.l;
    const ctl = (r === 'top' || r === 'dress') && (CP.layers || 0) < 2 ? `<button class="cpadd" data-act="cpLayer">${ic('plus')}strato</button>` : (r === 'top2' && CP.layers === 1) || r === 'top3' ? `<button class="cpadd" data-act="cpLayerDel" aria-label="Togli questo strato">${ic('x')}</button>` : '';
    const col = ({top: '#4F7DF0', top2: '#8B5CF6', top3: '#E2457E', dress: '#E2457E', bottom: '#3FB37A', shoes: '#8B5E3C', outer: '#E0A22A', acc: '#F0643A'})[r] || 'var(--clay)', sil = ({top: 'tshirt', top2: 'maglioni', top3: 'camicie', dress: 'abiti', bottom: 'pantaloni', shoes: 'sneakers', outer: 'giacche', acc: 'borse'})[r] || 'tshirt';
    const arr = list.length + (R.opt ? 1 : 0) > 1 ? `<button class="cparr l" data-act="cpStep" data-r="${r}" data-d="-1" aria-label="Capo precedente: ${esc(lab)}">${ic('left')}</button><button class="cparr r" data-act="cpStep" data-r="${r}" data-d="1" aria-label="Capo successivo: ${esc(lab)}">${ic('right')}</button>` : '';
    return `<section class="cprow" data-r="${r}" style="--rc:${col}"><span class="cplab"><i>${miniSil(sil)}</i>${lab}<em>${list.length}</em>${ctl}</span>${list.length || R.opt ? `<div class="cpcar" data-r="${r}">${cards.join('')}</div>${arr}` : `<div class="cpempty">Nessun capo qui${nf ? ' con questi filtri' : ''}${r === 'dress' ? ': prova la vista con 3 righe' : ''}.</div>`}</section>`; }).join('')}</div>
  <div class="cp-mk" id="cpmk"></div>
  <div class="cp-dock"><div class="cp-seg" role="group" aria-label="Righe">${[[2, 'Abito', 'abiti', 'Abito e scarpe'], [3, 'Base', 'tshirt', 'Sopra, sotto e scarpe'], [4, 'Strati', 'giacche', 'Con capospalla']].map(([n, l, sub, t]) => `<button class="cp-l ${CP.lay === n ? 'on' : ''}" data-act="cpLay" data-v="${n}" aria-pressed="${CP.lay === n}" title="${t}">${miniSil(sub)}<span>${l}</span></button>`).join('')}</div><button class="cp-l cp-acc ${CP.acc ? 'on' : ''}" data-act="cpAcc" aria-pressed="${CP.acc}" title="Aggiungi la riga degli accessori">${miniSil('borse')}<span>Accessori</span></button><button class="cp-mix" data-act="cpDice">${ic('shuffle')}<span>Mescola</span></button></div>`;
  drawCpMk(); cpLookPrev();
  z.querySelectorAll('.cpcar').forEach(car => { const cur = car.querySelector('.cpit.cur') || car.querySelector('.cpit'); if (cur) { car.scrollLeft = cur.offsetLeft - (car.clientWidth - cur.offsetWidth) / 2; if (!cur.classList.contains('cur')) cpPick(car); }
    let tm; car.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => cpPick(car), 90); }, {passive: true}); });
}
const miniSil = sub => `<svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true"><path d="${SH[sub]}" fill="currentColor"/></svg>`;
const layGlyph = n => { const h = 16 / n; let r = ''; for (let k = 0; k < n; k++) r += `<rect x="3" y="${4 + k * h + .8}" width="18" height="${h - 1.6}" rx="1.5"/>`; return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${r}</svg>`; };
/* anteprima del look in alto: i capi scelti in piccolo, uno sopra l'altro */
function cpLookPrev() {
  const ids = cpIds(), el = $('#cpLook'), n = $('#cpCount'); if (n) n.textContent = `${ids.length} ${ids.length === 1 ? 'capo' : 'capi'} nel look`;
  if (el) el.innerHTML = ids.slice(0, 4).map(id => { const i = itemById(id); return i ? `<span>${pic(i)}</span>` : ''; }).join('') + (ids.length > 4 ? `<span class="more">+${ids.length - 4}</span>` : '');
}
function cpPick(car) {
  const mid = car.scrollLeft + car.clientWidth / 2; let best = null, bd = 1e9;
  car.querySelectorAll('.cpit').forEach(el => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = el; } });
  if (!best) return; const r = car.dataset.r, id = best.dataset.id || null;
  if (CP.sel[r] !== id && CP.pin[r]) CP.pin[r] = false;
  const chg = CP.sel[r] !== id; CP.sel[r] = id; if (chg) { drawCpMk(); cpLookPrev(); } car.querySelectorAll('.cpit').forEach(el => el.classList.toggle('cur', el === best));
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
function shMakerDetails(o, date, items, mk) {
  MK = o ? {id: o.id, items: [...items], name: o.name, occ: o.occ || 'casual', lookbook: o.lookbook || '', date: date || null, cat: 'vestiti', created: o.created, style: o.style, season: o.season} : {id: null, items: [...items], name: '', occ: TODAY.occ || 'casual', lookbook: '', date: date || null, cat: 'vestiti'};
  MK.mk = mk || null;
  const lbs = [...new Set(S.outfits.map(x => x.lookbook).filter(Boolean))];
  openSheet(() => `${shTop(MK.id ? 'Modifica outfit' : 'Crea outfit', MK.date ? 'Per ' + esc(fmtDay(MK.date)) : '')}<div class="gap16">
  ${collage(MK.items)}
  <label class="f"><span>Nome</span><input type="text" data-mk="name" value="${esc(MK.name)}" placeholder="${esc(outfitName(MK.items))}"></label>
  <div class="gap8"><p class="over">Occasione</p><div class="chips">${chipsHtml(OCC, MK.occ, 'mkOcc')}</div></div>
  <label class="f"><span>Lookbook</span><input type="text" data-mk="lookbook" value="${esc(MK.lookbook)}" list="lbs" placeholder="Es. Lavoro, Weekend, Viaggio a Lisbona"><datalist id="lbs">${lbs.map(l => `<option value="${esc(l)}">`).join('')}</datalist></label>
  <button class="btn full" data-act="mkBack">${ic('left')}Cambia i capi</button>
  ${mkPanel(MK.items, MK.occ, MK.mk, 'maker')}
  <button class="btn pri full" data-act="saveOutfit" ${MK.items.length ? '' : 'disabled'}>Salva outfit${MK.date ? ' e pianifica' : ''}</button></div>`);
}

/* suggerimenti: Dress me e stylist AI */
const wxSG = () => { const w = wxFor(SG.date); return SG.tdelta ? {...w, temp: Math.round(Number(w.temp) + SG.tdelta)} : w; };
const lookKeep = () => { if (DLP && DLP.mode === 'add') { const l = val('#lkLab'), t = val('#lkTime'); if (l !== '' || $('#lkLab')) DLP.label = l.trim().slice(0, 24); DLP.time = t; } };
let SG = null, dictOn = false;
/* ---------- video con ricompensa: +1 creazione dello Stylist AI quando le gratuite del mese sono finite (vedi server/ads.ts) ---------- */
const sgOut = () => !isPrem() && SG && SG.quota && !SG.quota.unlimited && SG.quota.left === 0;
function adCard() {
  if (!sgOut()) return '';
  const a = SG.ads, can = !!(a && a.enabled && a.eligible && a.left > 0);
  const msg = can ? `Guarda un breve video e ricevi una creazione in più. Oggi ne puoi guardare ancora <b>${a.left}</b> su ${a.limit}.`
    : a && a.enabled && a.reason === 'email' ? 'Conferma la tua email per guardare i video con ricompensa: trovi il link nella posta, o chiedine un altro da Tu.'
    : a && a.enabled && a.reason === 'limite' ? `Hai guardato i ${a.limit} video di oggi: domani ne puoi guardare altri, oppure passa al Premium.`
    : 'Dal primo del mese ne hai di nuove, oppure passa al Premium per crearne fino a 30 al giorno.';
  return `<div class="adcard"><div class="row" style="flex-wrap:nowrap;gap:12px;align-items:flex-start"><span class="adico">${ic(can ? 'play' : 'spark')}</span><div class="gr"><b>Hai usato le creazioni gratuite di questo mese</b><p class="muted sm" style="margin:4px 0 0">${msg}</p></div></div>
    <div class="adbtns">${can ? `<button class="btn pri" data-act="adWatch">${ic('play')}Guarda un video · +1</button>` : ''}<button class="btn" data-act="adPrem">${ic('spark')}Passa a Premium</button></div></div>`;
}
/* finto video per l'anteprima e per le prove in locale: 5 secondi, se lo chiudi prima niente ricompensa */
function adPlay(sec = 5) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'adov'; let t = sec, done = false, end = false;
    el.innerHTML = `<div class="adbox" role="dialog" aria-modal="true" aria-label="Video con ricompensa"><div class="adtop"><span>Pubblicità</span><button class="adx" aria-label="Chiudi il video">${ic('x')}</button></div>
      <div class="adscreen"><span class="adlogo">${ic('spark')}</span><b>Qui va il video</b><p>Anteprima: nell’app degli store qui parte un video vero di AdMob.</p></div>
      <div class="adbar"><i></i></div><p class="adt" aria-live="polite">Ricompensa tra <b>${t}</b> secondi</p></div>`;
    document.body.appendChild(el);
    const bar = el.querySelector('.adbar i'), tl = el.querySelector('.adt');
    const close = () => { if (end) return; end = true; clearInterval(tick); el.remove(); res(done); };
    const tick = setInterval(() => { t--; bar.style.width = (sec - t) / sec * 100 + '%';
      if (t > 0) tl.innerHTML = `Ricompensa tra <b>${t}</b> secondi`; else { done = true; clearInterval(tick); tl.innerHTML = `${ic('check')}<b>Ricompensa ottenuta</b>`; setTimeout(close, 1200); } }, 1000);
    el.querySelector('.adx').onclick = close;
  });
}
async function adRefresh() {
  try { const q = await api('GET', '/api/ai/stylist-quota'), a = q.unlimited ? null : await api('GET', '/api/ads/status'); if (SG && SG.ai) { SG.quota = q; SG.ads = a; reSheet(); } } catch {}
}
function shSuggest(o = {}) {
  SG = {occ: o.occ || TODAY.occ || 'casual', style: o.style ?? TODAY.style ?? '', sea: o.sea ?? TODAY.sea ?? '', tdelta: DLP && DLP.mode === 'add' && /sera|cena|notte|aperitivo/i.test(DLP.label || '') || (DLP && DLP.time >= '19') ? -4 : 0, ids: o.ids || null, why: '', name: '', ai: !!o.ai, lock: o.lock || null, note: '', busy: false, date: o.date || null, quota: null};
  if (!SG.ids && !SG.ai) SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea);
  openSheet(() => { const w = wxSG(), C = COND.find(c => c[0] === w.cond) || COND[1], live = SG.ai && aiOn(), its = SG.ids ? SG.ids.map(itemById).filter(Boolean) : [], q = SG.quota;
    const pref = (icn, label, body) => `<div class="sgp"><span class="sgpl">${ic(icn)}${label}</span><div class="chips">${body}</div></div>`;
    return `<div class="sgx ${SG.ai ? 'ai' : 'dm'}">
    <div class="sghero"><span class="sgglow" aria-hidden="true"></span><button class="sgclose" data-act="close" aria-label="Chiudi">${ic('x')}</button>
      <span class="sgbadge">${ic(SG.ai ? 'spark' : 'shuffle')}${SG.ai ? 'Stylist AI' : 'Dress me'}</span>
      <h2>${SG.ai ? 'Il tuo stylist personale' : 'Un look in un tocco'}</h2>
      <p>${SG.ai ? 'Dimmi dove vai: compongo un outfit con i tuoi capi e ti spiego perché funziona.' : 'Abbino i tuoi capi a occasione, stile e meteo. Non ti convince? Mescola.'}</p>
      <div class="sgmeta"><span>${ic(SG.sea ? 'cal' : C[2])}${SG.sea ? 'Outfit per ' + esc(seaArt(SG.sea)) : `${esc(w.temp)}° · ${esc(C[1])}`}</span>${SG.date && SG.date !== today() ? `<span>${ic('cal')}${esc(fmtDay(SG.date, {weekday: 'short', day: 'numeric', month: 'short'}))}</span>` : ''}${SG.lock ? `<span>${ic('pin')}Con ${esc((itemById(SG.lock) || {}).name || '')}</span>` : ''}${SG.ai && q ? `<span>${ic('spark')}${q.unlimited ? 'Premium · senza attese' : q.left === 0 ? 'Creazioni gratuite finite' : q.left === 1 ? '1 creazione gratuita rimasta' : `${q.left} creazioni gratuite rimaste`}</span>` : ''}</div></div>
    ${adCard()}<div class="sgprefs">${pref('flag', 'Occasione', chipsHtml(OCC, SG.occ, 'sgOcc'))}${pref('star', 'Stile', styleChips(SG.style, 'sgStyle'))}${pref('sun', 'Stagione', seaChips(SG.sea, 'sgSea'))}</div>
    ${live ? `<div class="sgask"><label class="f"><span>Raccontami l’occasione · facoltativo</span><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><textarea id="sgNote" data-sg="note" placeholder="Es. aperitivo all'aperto, voglio qualcosa di rilassato ma curato">${esc(SG.note)}</textarea>${dict ? `<button class="btn ib mic ${dictOn ? 'on' : ''}" data-act="mic" aria-label="Detta">${ic('mic')}</button>` : ''}</div></label>
      <button class="btn ai full sggo" data-act="sgAsk" ${SG.busy || sgOut() ? 'disabled' : ''}>${SG.busy ? '<i class="spin"></i>Sto componendo…' : ic('spark') + (SG.ids ? 'Proponine un altro' : 'Proponi un outfit')}</button></div>`
      : SG.ai ? `<p class="note">L'AI non è attiva su questo server: uso gli abbinamenti automatici.</p>` : ''}
    ${SG.busy ? `<div class="sglook sgload" aria-live="polite"><div class="sgsk">${'<i></i>'.repeat(4)}</div><p class="muted sm" style="margin:10px 0 0;text-align:center">Scelgo i capi e controllo gli abbinamenti…</p></div>`
    : SG.ids ? `<div class="sglook"><div class="row between sglh" style="flex-wrap:nowrap"><div><p class="over">${SG.ai && SG.why ? 'La proposta dello stylist' : 'Il tuo look'} · ${its.length} ${its.length === 1 ? 'capo' : 'capi'}</p><h3>${esc(SG.name || styledName(SG.ids, SG.style))}</h3></div>${!live ? `<button class="sgdice" data-act="sgShuffle" aria-label="Mescola: un altro look">${ic('shuffle')}</button>` : ''}</div>
      ${collage(SG.ids)}<div class="sgnames">${its.map(i => `<span><i style="background:${HEX[i.color] || '#999'}"></i>${esc(i.name)}</span>`).join('')}</div></div>
      ${SG.why ? `<div class="sgwhy"><span class="sgav">${ic('spark')}</span><div><p class="over">Perché funziona</p><p>${esc(SG.why)}</p>${aiFlag('stylist', SG.why)}</div></div>` : ''}
      ${accPanel(SG.ids, 'accS', SG)}${styleAdvice(SG.ids, SG.style)}${mkPanel(SG.ids, SG.occ, sgMk(), 'sg')}
      <div class="sgacts"><button class="btn" data-act="sgSave">${ic('heart')}Salva</button><button class="btn pri" data-act="sgPlan">${ic('calcheck')}${SG.date ? 'Pianifica per ' + esc(fmtDay(SG.date, {day: 'numeric', month: 'short'})) : 'Lo metto oggi'}</button></div><button class="btn ghost full" data-act="askSG">${ic('chat')}Chiedi un parere a un’amica o a un amico</button>`
    : live ? `<div class="sgempty"><div class="sgorb" aria-hidden="true">${ic('spark')}</div><b>Pronto quando vuoi</b><p class="muted sm">Scegli occasione e stile, aggiungi un dettaglio se ti va, poi tocca “Proponi un outfit”.</p></div>` : ''}</div>`; });
  if (SG.ai && !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), null, SG.style, SG.sea); reSheet(); }
  if (SG.ai && aiOn()) adRefresh();
}
async function stylistAsk() {
  if (!S.items.length) return toast('Aggiungi prima qualche capo');
  SG.busy = true; reSheet();
  const w = wxSG();
  try {
    const r = await api('POST', '/api/ai/stylist', {occ: SG.occ, style: SG.style || undefined, season: SG.sea || undefined, weather: {temp: Number(w.temp) || 0, cond: String(w.cond || ''), city: w.city || undefined, rain: w.rain || undefined},
      when: SG.date && SG.date !== today() ? fmtDay(SG.date) : undefined, note: SG.note || undefined, exclude: SG.ids || undefined});
    Object.assign(SG, {ids: r.items.filter(id => itemById(id)), name: r.name, why: r.why}); if (r.left != null) { SG.quota = {left: r.left}; if (!r.left) adRefresh(); } SG.mk = r.makeup ? {...r.makeup, ai: true, k: SG.ids.join()} : null; if (!SG.mk) MKN++;
    if (r.left === 0) setTimeout(() => toast('Era l’ultima creazione gratuita del mese: dal primo ne hai di nuove. Con il Premium sono senza attese.'), 600);
    else if (r.left > 0 && r.left <= 2) setTimeout(() => toast(r.left === 1 ? 'Ti resta 1 creazione gratuita questo mese' : 'Ti restano 2 creazioni gratuite questo mese'), 600);
  } catch (e) { aiErr(e); }
  SG.busy = false; reSheet();
}

/* ---------- trucchi: beauty case e abbinamento con l'outfit ---------- */
const beautyOn = () => mkOn(S.profile, S.makeup);
/* la sezione resta visibile se ci sono prodotti, anche con gli abbinamenti spenti */
const mkShow = () => S.makeup.length > 0 || S.profile.makeup !== false;
const mkTabs = cur => !mkShow() && cur !== 'trucchi' ? '' : `<div class="mktabs" role="group" aria-label="Sezioni dell’armadio">${[['armadio', 'Capi', S.items.length], ['trucchi', 'Trucchi', S.makeup.filter(m => !m.done).length]].map(([k, l, n]) => `<button class="${cur === k ? 'on' : ''}" data-act="go" data-to="${k}" aria-pressed="${cur === k}">${l}${n ? `<span>${n}</span>` : ''}</button>`).join('')}</div>`;
const mkById = id => S.makeup.find(m => m.id === id);
const MKPEN = ['M44 24 50 8 56 24Z', 'M44 24H56V32H44Z', 'M44 32H56V92H44Z'], MKTUBE = ['M36 48H64V92H36Z', 'M42 42H58V48H42Z', 'M38 10H62V42H38Z'];
const MKSH = {
  rossetto: ['M38 50V26L58 12V50Z', 'M34 50H62V62H34Z', 'M30 62H66V90H30Z'], matitalabbra: MKPEN, eyeliner: MKPEN, sopracciglia: MKPEN, gloss: MKTUBE, correttore: MKTUBE,
  mascara: ['M42 10H58V44H42Z', 'M40 44H60V50H40Z', 'M38 50H62V92H38Z'], fondotinta: ['M30 40H70V90H30Z', 'M42 30H58V40H42Z', 'M36 10H64V30H36Z'],
  smalto: ['M30 52Q30 48 38 48H62Q70 48 70 52V90H30Z', 'M42 42H58V48H42Z', 'M42 8H58V42H42Z']
};
/* compatti (cipria, blush, terra, illuminante, ombretto): tutti rotondi */
const mkSvg = m => { const T = MK_TYPES[m.type] || {}, h = T.noShade || !MK_SHADES[m.shade] ? '#D9B08F' : MK_SHADES[m.shade].h, p = MKSH[m.type];
  return `<svg class="it mksvg" viewBox="0 0 100 100" aria-hidden="true" stroke="rgba(0,0,0,.22)" stroke-width="1.4" stroke-linejoin="round">${p ? `<path d="${p[2]}" fill="#2A2422"/><path d="${p[1]}" fill="#D9B56A"/><path d="${p[0]}" fill="${h}"/>` : `<circle cx="50" cy="50" r="38" fill="#2A2422"/><circle cx="50" cy="50" r="32" fill="#D9B56A"/><circle cx="50" cy="50" r="29" fill="${h}"/><path d="M34 40Q50 28 66 40" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`}</svg>`; };
const mkPic = m => m.photo ? `<img src="${esc(m.photo)}" alt="">` : mkSvg(m);
const mkSub = m => [MK_TYPES[m.type] && MK_TYPES[m.type].l, m.shade && MK_SHADES[m.shade] ? MK_SHADES[m.shade].l : m.code].filter(Boolean).join(' · ');
let MKN = 0, MKZ = '', MF = null, MKO = '', MKPZ = ''; /* MKN: quale proposta; MKO: pannello con la scelta aperta; MKPZ: zona mostrata nella scelta */
function mkPick(ids, occ) {
  const cs = ids.map(itemById).filter(i => i && slot(i.sub) !== 'acc').map(i => i.color), a = armoOn(), t = (S.profile && S.profile.taste) || {};
  return suggestMakeup(S.makeup, {colors: cs, occ, season: a ? a.s : null, look: t.mk, time: t.mk ? t.mkt : undefined, n: MKN});
}
/* trucco proposto dallo Stylist AI, valido solo per quell'outfit */
const sgMk = () => SG && SG.mk && SG.ids && SG.mk.k === SG.ids.join() ? SG.mk : null;
/* per ora solo etichette: il blocco vero arriva con i pagamenti (vedi DA-FARE.md) */
const PTAG = '<span class="ptag">Premium</span>';
/* trucco mostrato per un outfit: quello scelto, salvato o dell'AI; altrimenti calcolato qui */
function mkShown(ids, occ, saved) {
  if (!beautyOn() || !ids || !ids.length) return null;
  if (saved && saved.none) return {items: [], why: '', none: true};
  const have = saved && (saved.items || []).filter(mkById);
  if (have && have.length) return {items: have, why: saved.why || '', ...(saved.ai ? {ai: true} : {})};
  const r = mkPick(ids, occ); return r && {items: r.ids, why: r.why};
}
const mkSaved = (ids, occ, saved) => { const m = mkShown(ids, occ, saved); return m ? {mk: m} : {}; };
/* passa a una proposta diversa da quella mostrata prima, se i prodotti lo permettono */
function mkNext(ids, occ, prev) {
  const was = prev ? prev.items.join() : '', n0 = MKN;
  for (let i = 1; i <= 12; i++) { MKN = n0 + i; const r = mkPick(ids, occ); if (!r || r.ids.join() !== was) return r; }
  MKN = n0 + 1; return mkPick(ids, occ);
}
/* Mescola: un outfit diverso da quello di prima e, insieme, un altro trucco */
function remix(prevIds, occ, saved, make) {
  const key = a => [...(a || [])].sort().join(), was = key(prevIds), mk = mkShown(prevIds, occ, saved); let ids = make();
  for (let i = 0; i < 12 && key(ids) === was; i++) ids = make();
  if (beautyOn()) mkNext(ids, occ, mk);
  return ids;
}
const todayMk = () => TODAY.mk && TODAY.ids && TODAY.mk.k === TODAY.ids.join() ? TODAY.mk : null;
const cpIds = () => { const rs = cpRows(); return [...new Set([...['outer', 'top', 'top2', 'top3', 'dress', 'bottom', 'shoes', 'acc'].filter(r => rs.includes(r)).map(r => CP.sel[r]).filter(Boolean), ...CP.extra.filter(id => itemById(id))])]; };
/* nel compositore una scelta fatta a mano resta anche cambiando i capi */
const cpMk = () => CP.mk && (CP.mk.man || CP.mk.none || CP.mk.k === cpIds().join()) ? CP.mk : null;
/* dove si salva il trucco di un pannello: look del giorno, outfit salvato o scelta in corso */
async function mkStore(src, ids, v) {
  const [t, a, b] = src.split(':'), k = ids.join();
  if (t === 'today') TODAY.mk = {...v, k}; else if (t === 'sg') SG.mk = {...v, k}; else if (t === 'maker') MK.mk = v; else if (t === 'cp') CP.mk = {...v, k};
  const o = t === 'outfit' && S.outfits.find(x => x.id === a), l = t === 'look' && looksOf(a).find(x => x.id === b), {man, ...keep} = v;
  if (o) o.mk = keep; if (l) l.mk = keep;
  mkRedraw();
  if (o) await saveRec('outfits', o); if (l) await savePlan(a);
}
function mkRedraw() { render(); if (CP) return drawCpMk(); if (!SHEET) return; const n = $('#dNote'), v = n && n.value; mkForm(); if (n) $('#dNote').value = v; }
/* trucco di un look in agenda: prima quello del giorno, poi quello dell'outfit */
const mkLook = (d, l) => { const o = S.outfits.find(x => x.id === l.outfit) || {}; return mkPanel(lookIds(l), o.occ || l.occ, l.mk || o.mk, `look:${d}:${l.id}`); };
const mkGrid = (sel, act) => { const zs = MK_ZONES.filter(z => S.makeup.some(m => !m.done && (MK_TYPES[m.type] || {}).z === z[0]));
  return `<div class="chips" style="margin-top:10px">${chipsHtml([['', 'Tutti'], ...zs], MKPZ, 'mkPickZone')}</div><div class="grid c4 mkgrid" style="margin-top:8px">${S.makeup.filter(m => !m.done && (!MKPZ || (MK_TYPES[m.type] || {}).z === MKPZ)).map(m => `<button class="tile ${sel.includes(m.id) ? 'sel' : ''}" ${act} data-id="${m.id}" aria-pressed="${sel.includes(m.id)}"><div class="ph">${mkPic(m)}${mkState(m) === 'oltre' ? '<span class="badge oltre">Scaduto</span>' : ''}</div><div class="nm xs">${esc(mkName(m))}</div></button>`).join('')}</div>`; };
/* pannello sotto un outfit; src dice dove salvare; mini: una riga sola, per il compositore */
function mkPanel(ids, occ, saved, src, mini) {
  if (!beautyOn() || !ids || !ids.length) return '';
  const r = mkShown(ids, occ, saved);
  if (!r) return mini ? '' : `<button class="mkp mkadd" data-act="go" data-to="trucchi">${cic('lips', 30)}<span class="gr"><b>Trucco da abbinare</b><span class="muted sm">Aggiungi i tuoi prodotti e te ne propongo alcuni per ogni look</span></span>${ic('right')}</button>`;
  const open = MKO === src, at = `data-src="${esc(src)}" data-k="${esc(ids.join())}" data-o="${esc(occ || '')}" data-m="${esc(r.items.join())}"`, ms = r.items.map(mkById).filter(Boolean);
  if (mini && !open) return `<div class="mkmini"><span class="over">Trucco</span><div class="mkth">${r.none ? '<span class="muted sm">Senza trucco</span>' : ms.map(m => `<span class="mkph" title="${esc(mkName(m))}" role="img" aria-label="${esc(mkName(m))}">${mkPic(m)}</span>`).join('')}</div><button class="btn sm2 mki" data-act="mkMore" ${at} aria-label="Cambia trucco">${ic('shuffle')}</button><button class="btn sm2" data-act="mkChoose" ${at}>Scegli</button></div>`;
  return `<div class="mkp"><div class="row between" style="flex-wrap:nowrap;gap:8px"><p class="over" style="margin:0">Trucco abbinato${ms.length ? ' · ' + ms.length : ''}${r.ai || /armocromia/.test(r.why) ? ' ' + PTAG : ''}</p><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm2" data-act="mkMore" ${at}>${ic('shuffle')}Cambia</button><button class="btn sm2" data-act="mkChoose" ${at} aria-expanded="${open}">${open ? 'Fatto' : ic('plus') + 'Scegli'}</button></div></div>
  ${r.none ? '<p class="muted sm" style="margin:8px 0 0">Senza trucco per questo look.</p>' : `<div class="mkrow">${ms.map(m => `<button data-act="${CP || SHEET ? 'mkChoose' : 'mkOpen'}" ${CP || SHEET ? at : `data-id="${m.id}"`}><span class="mkph">${mkPic(m)}</span><b>${esc(mkName(m))}</b></button>`).join('')}</div>${r.why ? `<p class="sm" style="margin:8px 0 0">${esc(r.why)}</p>` : ''}`}
  ${open ? mkGrid(r.items, `data-act="mkTog" ${at}`) + (r.none ? '' : `<button class="btn ghost sm" style="margin-top:6px" data-act="mkNone" ${at}>Senza trucco</button>`) : ''}</div>`;
}
function drawCpMk() { const e = $('#cpmk'); if (!e || !CP) return; const ids = cpIds(); e.innerHTML = mkPanel(ids, CP.occ, cpMk(), 'cp', true); e.classList.toggle('open', MKO === 'cp'); }
/* trucchi da mettere in valigia: uno per il giorno, uno per la sera */
function packMk(t) {
  const cs = t.items.map(itemById).filter(i => i && slot(i.sub) !== 'acc').map(i => i.color), a = armoOn(), tt = (S.profile && S.profile.taste) || {};
  const f = occ => (suggestMakeup(S.makeup, {colors: cs, occ, season: a ? a.s : null, look: tt.mk, time: '20'}) || {ids: []}).ids;
  return [...new Set([...f('casual'), ...f('cena')])].slice(0, 9);
}
const sampleMk = () => [['fondotinta', '', '220 Beige', 'satinato', 180, 12, 32], ['correttore', '', 'Light', '', 100, 12, 14], ['blush', 'pesca', '', 'satinato', 270, 24, 18], ['ombretto', 'champagne', '', 'brillante', 300, 24, 12], ['ombretto', 'marrone', '', 'opaco', 300, 24, 12], ['mascara', 'nero', '', '', 45, 6, 15], ['rossetto', 'nuderosa', '', 'satinato', 110, 18, 20], ['rossetto', 'mattone', '', 'opaco', 70, 18, 22], ['rossetto', 'rosso', '', 'opaco', 360, 18, 25], ['gloss', 'trasparente', '', 'lucido', 160, 12, 10]]
  .map(([type, shade, code, fin, ago, pao, price], i) => ({id: uid(), type, shade, code, name: '', brand: '', fin, photo: null, opened: addDays(today(), -ago), pao, price, done: false, created: new Date(Date.now() - i * 1000).toISOString()}));
const mkDay = d => fmtDay(d, {day: 'numeric', month: 'short', year: 'numeric'});
const mkWhen = m => { const e = mkEnd(m); return !e ? '' : mkState(m) === 'oltre' ? `Da sostituire dal ${mkDay(e)}` : `Da usare entro il ${mkDay(e)}`; };
function vTrucchi() {
  const live = S.makeup.filter(m => !m.done), done = S.makeup.filter(m => m.done), zoneOf = m => (MK_TYPES[m.type] || {}).z;
  if (MKZ && !live.some(m => zoneOf(m) === MKZ)) MKZ = '';
  const list = live.filter(m => !MKZ || zoneOf(m) === MKZ), old = live.filter(m => mkState(m) === 'oltre').length, soon = live.filter(m => mkState(m) === 'presto').length;
  const plan = looksOf(today())[0], ids = plan ? lookIds(plan) : TODAY.ids || [];
  const ZC = {viso: '#E2457E', occhi: '#8B5CF6', labbra: '#C8643E', unghie: '#3FB37A'};
  const tile = m => { const st = mkState(m); return `<button class="tile" data-act="mkOpen" data-id="${m.id}"><div class="ph">${mkPic(m)}${st !== 'ok' ? `<span class="badge ${st}">${st === 'oltre' ? 'Da sostituire' : 'Entro un mese'}</span>` : ''}</div><div class="nm">${esc(mkName(m))}</div><div class="mt">${esc(m.brand || MK_FIN[m.fin] || (MK_ZONES.find(z => z[0] === zoneOf(m)) || [, ''])[1])}</div></button>`; };
  return `<div class="stack mkpage"><div class="top"><div><p class="over">Il tuo beauty case</p><h1>Trucchi</h1></div>${live.length ? `<button class="btn pri" data-act="mkNew">${ic('plus')}Aggiungi</button>` : ''}</div>
  ${mkTabs('trucchi')}
  ${live.length ? `<section class="mkhero">
    <div class="mkh-top"><span class="mkh-i">${cic('lips', 34)}</span><span class="gr"><b>${live.length} ${live.length === 1 ? 'prodotto' : 'prodotti'} nel beauty case</b>
      <span class="mkh-st ${old ? 'bad' : soon ? 'warn' : 'ok'}">${ic(old || soon ? 'temp' : 'check')}${old ? `${old} ${old === 1 ? 'prodotto aperto' : 'prodotti aperti'} da troppo tempo` : soon ? `${soon} da usare entro un mese` : 'Tutti in regola con le scadenze'}</span></span></div>
    <div class="mkzones" role="group" aria-label="Filtra per zona">${MK_ZONES.map(([z, l]) => { const n = live.filter(m => zoneOf(m) === z).length; return `<button class="${MKZ === z ? 'on' : ''}" data-act="mkZone" data-v="${MKZ === z ? '' : z}" aria-pressed="${MKZ === z}" ${n ? '' : 'disabled'} style="--zc:${ZC[z]}"><b>${n}</b><span>${l}</span></button>`; }).join('')}</div>
  </section>
  ${MKZ ? `<div class="row between"><p class="over" style="margin:0">${esc((MK_ZONES.find(z => z[0] === MKZ) || [, ''])[1])} · ${list.length}</p><button class="btn ghost sm" data-act="mkZone" data-v="">Mostra tutti</button></div>` : ''}
  <div class="grid c3 mkgrid">${list.map(tile).join('')}</div>` : `<div class="mkempty">${cic('lips', 60)}<h3>Il beauty case è vuoto</h3><p class="muted sm">Aggiungi i prodotti che usi davvero: sotto ogni outfit troverai quali abbinare, e ti avviso quando è ora di sostituirli.</p><button class="btn pri" data-act="mkNew">${ic('plus')}Aggiungi un trucco</button></div>`}
  ${live.length && ids.length && beautyOn() ? `<section class="card scard">${secHd('spark', '#E2457E', 'Con il look di oggi', 'Il trucco che si abbina all’outfit')}${collage(ids)}${plan ? mkLook(today(), plan) : mkPanel(ids, TODAY.occ, todayMk(), 'today')}</section>` : ''}
  ${done.length ? `<section class="card scard">${secHd('check', '#3FB37A', 'Finiti', 'Toccali quando li ricompri')}<div>${done.map(m => `<div class="li"><div class="mini">${mkPic(m)}</div><div class="gr"><b>${esc(mkName(m))}</b><div class="muted sm">${esc([m.brand, m.code].filter(Boolean).join(' · ') || mkSub(m))}</div></div><button class="btn sm" data-act="mkRebuy" data-id="${m.id}">Ricomprato</button></div>`).join('')}</div></section>` : ''}
  ${live.length ? `<section class="mkprem2"><div class="row" style="gap:12px;flex-wrap:nowrap;align-items:center"><span class="mkp-i">${ic('spark')}</span><span class="gr mkp-t"><span class="over">Premium</span><b>Il trucco giusto, ogni giorno</b></span></div>
    <ul>${['Trucco scelto in base alla tua armocromia', 'Outfit e trucco insieme dallo Stylist AI', 'Beauty già pronto in valigia'].map(t => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>
    ${isPrem() ? '<p class="xs" style="margin:0">Sono attivi nel tuo Premium.</p>' : '<button class="btn pri full" data-act="go" data-to="premium">Scopri il Premium</button>'}</section>` : ''}
  <section class="card"><div class="pzline">${secHd('layers', '#C8643E', 'Trucco negli outfit', beautyOn() ? 'L’abbinamento compare sotto i look' : 'I look non mostrano l’abbinamento')}${swBtn(beautyOn(), 'mkToggle', 'Trucco negli outfit')}</div></section></div>`;
}
function shMkItem(id) { DELC = null; openSheet(() => { const m = mkById(id); if (!m) return shTop('Trucco eliminato');
  return `${shTop(esc(mkName(m)), esc((MK_TYPES[m.type] || {l: ''}).l))}<div class="big" style="max-height:240px">${mkPic(m)}</div>
  <p class="muted sm" style="margin:12px 0">${[m.brand, m.shade && MK_SHADES[m.shade] ? MK_SHADES[m.shade].l : '', m.code, MK_FIN[m.fin], m.price ? eur(m.price) : ''].filter(Boolean).map(esc).join(' · ')}</p>
  ${mkEnd(m) ? `<div class="washrow ${mkState(m) !== 'ok' ? 'dirty' : ''}"><span><span><b>${esc(mkWhen(m))}</b><span class="xs muted" style="display:block">Aperto il ${esc(mkDay(m.opened))} · ${Number(m.pao)} mesi secondo la confezione</span></span></span></div>` : `<p class="note">Aggiungi data di apertura e mesi indicati sulla confezione: ti avviso quando è ora di sostituirlo.</p>`}
  <div class="row" style="margin-top:16px"><button class="btn pri" data-act="mkEdit" data-id="${m.id}">${ic('edit')}Modifica</button>${m.done ? '' : `<button class="btn" data-act="mkDone" data-id="${m.id}">${ic('check')}L'ho finito</button>`}<button class="btn danger" data-act="mkDel" data-id="${m.id}">${ic('trash')}${DELC === m.id ? 'Conferma eliminazione' : 'Elimina'}</button></div>`; }); }
const mkSwatches = (cur, act) => `<div class="mksw">${Object.entries(MK_SHADES).map(([k, s]) => `<button class="${cur === k ? 'on' : ''}" data-act="${act}" data-v="${k}" aria-label="${s.l}" aria-pressed="${cur === k}" title="${s.l}"><span style="background:${s.m ? 'linear-gradient(135deg,#ffffffb0,transparent 55%),' : ''}${s.h}"></span></button>`).join('')}</div>`;
function shMk(m) {
  MF = m ? {...m} : {id: null, type: 'rossetto', shade: 'nuderosa', code: '', name: '', brand: '', fin: '', photo: null, opened: '', pao: '', price: ''}; MF.busy = false; MF.aiNote = '';
  openSheet(() => { const T = MK_TYPES[MF.type], same = !MF.id && !T.noShade ? S.makeup.filter(x => !x.done && x.type === MF.type && x.shade === MF.shade) : [];
    return `${shTop(MF.id ? 'Modifica trucco' : 'Nuovo trucco')}<div class="gap16">
  <label class="drop" style="aspect-ratio:16/9">${MF.photo ? `<img src="${esc(MF.photo)}" alt="">` : `${ic('cam')}<b>Aggiungi una foto</b><span class="muted sm">${aiOn() ? 'L’AI riconosce tipo e tonalità' : 'Facoltativa: senza foto usiamo un disegno'}</span>`}<input type="file" accept="image/*" data-file="makeup"></label>
  ${MF.id || MF.photo ? '' : bvBtn('m')}
  ${MF.busy ? '<p class="muted"><i class="spin"></i> L’AI sta guardando il prodotto…</p>' : MF.aiNote ? `<p class="aiout" id="mknote">${esc(MF.aiNote)}</p>` : ''}
  ${MK_ZONES.map(([z, l]) => `<div class="gap8"><p class="over">${l}</p><div class="chips wrap">${chipsHtml(Object.entries(MK_TYPES).filter(x => x[1].z === z).map(([k, x]) => [k, x.l]), MF.type, 'mkType')}</div></div>`).join('')}
  ${T.noShade ? '' : `<div class="gap8"><p class="over">Tonalità · ${esc(MK_SHADES[MF.shade] ? MK_SHADES[MF.shade].l : 'scegli la più vicina')}</p>${mkSwatches(MF.shade, 'mkShade')}</div>
  ${same.length ? `<p class="note" id="mksame">Hai già ${same.length === 1 ? 'un prodotto simile' : same.length + ' prodotti simili'}: ${esc(same.slice(0, 2).map(x => [mkName(x), x.brand].filter(Boolean).join(' ')).join(', '))}.</p>` : ''}`}
  <div class="gap8"><p class="over">Finitura · facoltativa</p><div class="chips wrap">${chipsHtml(Object.entries(MK_FIN), MF.fin, 'mkFin')}</div></div>
  <div class="two"><label class="f"><span>Marca</span><input type="text" data-mf="brand" maxlength="40" value="${esc(MF.brand)}"></label><label class="f"><span>Codice tonalità</span><input type="text" data-mf="code" maxlength="30" value="${esc(MF.code)}" placeholder="Es. 220"></label></div>
  <label class="f"><span>Nome · facoltativo</span><input type="text" data-mf="name" maxlength="40" value="${esc(MF.name)}" placeholder="${esc(mkName({...MF, name: ''}))}"></label>
  <div class="gap8"><p class="over">Quanto dura da aperto · facoltativo</p><p class="muted sm">Cerca sulla confezione il barattolo aperto con un numero, per esempio 12M.</p><div class="chips wrap">${chipsHtml([...new Set([...MK_PAO, ...(Number(MF.pao) > 0 ? [Number(MF.pao)] : [])])].sort((a, b) => a - b).map(n => [String(n), n + ' mesi']), String(MF.pao || ''), 'mkPao')}</div></div>
  <div class="two"><label class="f"><span>Aperto il</span><input type="date" data-mf="opened" max="${today()}" value="${esc(MF.opened)}"></label><label class="f"><span>Prezzo (€)</span><input type="number" inputmode="decimal" min="0" data-mf="price" value="${esc(MF.price || '')}"></label></div>
  <p class="sm" id="mkhint" style="margin:0">${esc(mkWhen(MF))}</p>
  <button class="btn pri full" data-act="mkSave">${MF.id ? 'Salva modifiche' : 'Aggiungi ai trucchi'}</button></div>`; });
}
function mkHint() { const e = $('#mkhint'); if (e) e.textContent = mkWhen(MF); }
/* ridisegna il foglio senza perdere il punto in cui si era */
const mkForm = () => { const s = $('.sheet'), y = s ? s.scrollTop : 0; reSheet(); if (s) s.scrollTop = y; };
async function mkAnalyze(image) {
  const f = MF; f.busy = true; mkForm();
  try { const r = await api('POST', '/api/ai/makeup-photo', {image}); if (MF !== f) return;
    if (!r.type) f.aiNote = 'Non riconosco il prodotto: compila tu i dettagli';
    else { f.type = r.type; if (r.shade) f.shade = r.shade; if (r.fin) f.fin = r.fin; ['code', 'name', 'brand', 'pao'].forEach(k => { if (r[k] && !f[k]) f[k] = r[k]; }); f.aiNote = 'Compilato dall’AI: controlla e correggi se serve'; } }
  catch (e) { aiErr(e); }
  f.busy = false; if (MF === f && $('#mkhint')) mkForm();
}

/* ---------- tutto pronto per…: controlli e tempi per un giorno pianificato ---------- */
let RD = null;
const rdName = d => (S.plans[d] && String(S.plans[d].note || '').trim()) || '';
const rdEv = d => (S.plans[d] && S.plans[d].ev) || {};
const rdMk = (d, l) => { const o = S.outfits.find(x => x.id === l.outfit) || {}; return mkShown(lookIds(l), o.occ || l.occ, l.mk || o.mk); };
const rdMins = () => { const t = (S.profile && S.profile.taste) || {}, p = (S.profile && S.profile.prep) || {}; return {trucco: t.mk && t.mk !== 'no' && t.mkt ? Number(t.mkt) : 10, ...p}; };
function ready(d) {
  const L = looksOf(d), its = [...new Set(L.flatMap(lookIds))].map(itemById).filter(Boolean), mk = [...new Set(L.flatMap(l => (rdMk(d, l) || {items: []}).items))].map(mkById).filter(Boolean), t = today(), wx = wxFor(d);
  const earlier = Object.keys(S.plans).filter(x => x >= t && x < d).sort().flatMap(x => looksOf(x).filter(l => !l.worn).map(l => ({day: x, ids: lookIds(l)})));
  const issues = checkReady({day: d, today: t, earlier, makeup: mk, allMakeup: S.makeup, wx: wx.fc || (d === t && wx.at) ? {temp: Number(wx.temp), cond: wx.cond, rain: wx.rain} : null,
    items: its.map(i => ({id: i.id, name: i.name, sub: i.sub, dirty: isDirty(i), washEvery: i.washEvery, since: wearsSinceWash(i), tmin: i.tmin, tmax: i.tmax})), hasShoes: its.some(i => slot(i.sub) === 'shoes'), hasOuter: its.some(i => slot(i.sub) === 'outer')});
  const ev = rdEv(d), todo = issues.filter(i => i.level !== 'info'), out = ev.out || (L.find(l => l.time) || {}).time || '';
  return {L, its, mk, issues, todo, ev, out, tl: timeline(out, rdMins(), mk.length > 0), ok: !todo.length};
}
/* il prossimo evento dei prossimi 7 giorni: un giorno con una nota e un look */
const rdNext = () => Object.keys(S.plans).filter(d => d >= today() && between(today(), d) <= 7 && rdName(d) && looksOf(d).some(l => !l.worn && lookIds(l).length) && !rdEv(d).off).sort()[0];
const rdWhen = d => { const n = between(today(), d); return n === 0 ? 'oggi' : n === 1 ? 'domani' : fmtDay(d, {weekday: 'long', day: 'numeric', month: 'long'}); };
const rdFix = (i, d) => i.fix.map(f => f === 'washed' ? `<button class="btn sm2" data-act="washed" data-id="${i.id}">${ic('check')}Lavato</button>` : f === 'look' ? `<button class="btn sm2" data-act="rdLook" data-d="${d}">Cambia look</button>`
  : f === 'swapMk' ? `<button class="btn sm2" data-act="rdSwap" data-d="${d}" data-id="${i.id}" data-alt="${i.alt}">Usa l’altro</button>` : f === 'wishMk' ? `<button class="btn sm2" data-act="rdWish" data-id="${i.id}">${ic('heart')}In wishlist</button>` : '').join('');
const rdRow = (i, d) => `<div class="rdi ${i.level}"><span class="rdd" aria-hidden="true">${ic(i.level === 'info' ? 'eye' : i.key.startsWith('wash') || i.key.startsWith('reuse') ? 'wash' : i.key.startsWith('mk') ? 'drop' : ['wet', 'cold'].includes(i.key) || i.key.startsWith('temp') ? 'temp' : 'hanger')}</span><div class="gr"><b>${esc(i.title)}</b><p class="muted sm">${esc(i.text)}</p>${i.fix.length ? `<div class="row">${rdFix(i, d)}</div>` : ''}</div></div>`;
function rdCard() {
  const d = rdNext(); if (!d) return '';
  const r = ready(d), n = r.todo.length;
  return `<div class="card rdc ${r.ok ? 'ok' : ''}"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><p class="over">${r.ok ? 'Tutto pronto per' : 'Da preparare per'} · ${esc(rdWhen(d))}</p><h3>${esc(rdName(d))}</h3></div><button class="btn ghost sm" style="min-height:40px" data-act="rdHide" data-d="${d}">Nascondi</button></div>
  ${r.ok ? `<p class="muted sm" style="margin:8px 0 0">Il look è in ordine.${r.tl ? ` Inizia a prepararti alle <b>${r.tl.start}</b>.` : ''}</p>` : rdRow(r.todo[0], d)}
  <button class="btn full" style="margin-top:12px" data-act="rdOpen" data-d="${d}">${n > 1 ? `Vedi ${n === 2 ? 'l’altra cosa' : `le altre ${n - 1} cose`} da sistemare` : r.tl ? 'Vedi controlli e orari' : 'Controlla e calcola gli orari'}</button></div>`;
}
function rdNow(d, tl) {
  if (d !== today() || !tl || tl.prevDay) return '';
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), s = toMin(tl.start), w = x => x >= 60 ? `${Math.floor(x / 60)} h${x % 60 ? ` e ${x % 60} min` : ''}` : `${x} min`;
  return m < s ? `Inizia tra ${w(s - m)}` : m < s + tl.tot ? `È ora: hai ancora ${w(s + tl.tot - m)}` : 'L’ora di uscita è passata';
}
function shReady(d) {
  RD = d;
  openSheet(() => { const r = ready(d), done = r.ev.done || {}, mins = rdMins(), info = r.issues.filter(i => i.level === 'info'), name = rdName(d);
    const cal = r.L.length ? readyCalendar({title: name || 'Look pianificato', day: d, out: r.out, start: r.tl && r.tl.start, prevDay: r.tl && r.tl.prevDay, look: [r.its.map(i => i.name).join(', '), r.mk.length ? 'Trucco: ' + r.mk.map(mkName).join(', ') : ''].filter(Boolean).join('\n'), wash: r.todo.filter(i => i.key.startsWith('wash:') && i.by && i.by > today()).map(i => ({name: i.title, by: i.by})), stamp: new Date()}) : '';
    return `${shTop(esc(name || 'Il tuo look'), `${r.ok ? 'Tutto pronto per' : 'Da preparare per'} · ${esc(rdWhen(d))}`)}<div class="gap16">
    ${r.its.length ? collage(r.its.map(i => i.id)) : ''}
    ${r.ok ? `<div class="rdok">${ic('check')}<div><b>Il look è in ordine</b><p class="muted sm">${info.length ? 'C’è solo qualcosa da tenere d’occhio.' : 'Capi puliti e niente da sostituire.'}</p></div></div>` : `<div><p class="over">Da sistemare · ${r.todo.length}</p>${r.todo.map(i => rdRow(i, d)).join('')}</div>`}
    ${info.length ? `<div><p class="over">Da tenere d’occhio</p>${info.map(i => rdRow(i, d)).join('')}</div>` : ''}
    <div><p class="over">Ultimi controlli</p>${READY_TICKS.map(([k, l]) => `<button class="ck ${done[k] ? 'on' : ''}" data-act="rdTick" data-k="${k}" aria-pressed="${!!done[k]}"><span class="bx">${done[k] ? ic('check') : ''}</span><span class="tx">${l}</span></button>`).join('')}</div>
    <div class="card gap8"><label class="f"><span>A che ora esci?</span><input type="time" id="rdOut" data-rd="out" value="${esc(r.out)}"></label>
    <div id="rdtl">${rdTimes(d, r)}</div></div>
    ${cal ? `<a class="btn full" href="data:text/calendar;charset=utf-8;base64,${b64(cal)}" download="armadio-promemoria.ics">${ic('cal')}Promemoria nel calendario</a><p class="muted xs" style="margin:6px 0 0">Scarica un file da aprire con il calendario del telefono: ti avvisa quando ${r.tl ? 'iniziare a prepararti' : 'arriva il giorno'}${r.todo.some(i => i.key.startsWith('wash:') && i.by > today()) ? ' e quando fare il bucato' : ''}.</p>` : ''}</div>`; });
}
function rdTimes(d, r) {
  if (!r.tl) return '<p class="muted sm" style="margin:0">Con l’ora di uscita ti dico quando iniziare.</p>';
  const mins = rdMins(), now = rdNow(d, r.tl);
  return `<p class="rdst">Inizia alle <b>${r.tl.start}</b>${r.tl.prevDay ? ' del giorno prima' : ''}</p>${now ? `<p class="sm" style="margin:0 0 8px;color:var(--clay);font-weight:700">${now}</p>` : ''}
  ${READY_STEPS.filter(([k]) => k !== 'trucco' || r.mk.length).map(([k, l, def]) => { const m = Math.max(0, Number(mins[k] ?? def)), s = r.tl.steps.find(x => x.k === k); return `<div class="rds"><span class="num">${s ? s.at : '—'}</span><span class="gr">${l}</span><button class="btn ib" data-act="rdMin" data-k="${k}" data-v="-5" aria-label="${l}: 5 minuti in meno" ${m <= 0 ? 'disabled' : ''}>${ic('minus')}</button><b class="num">${m} min</b><button class="btn ib" data-act="rdMin" data-k="${k}" data-v="5" aria-label="${l}: 5 minuti in più">${ic('plus')}</button></div>`; }).join('')}`;
}
const b64 = s => { let o = ''; for (const c of new TextEncoder().encode(s)) o += String.fromCharCode(c); return btoa(o); };
async function rdSet(d, v) { const p = S.plans[d]; if (!p) return; p.ev = {...(p.ev || {}), ...v}; await savePlan(d); }

/* ---------- più capi insieme: da un video o da più foto ---------- */
let BV = null;
const bvSelect = it => `<select data-bv="${it.n}:kind" aria-label="Tipo">${Object.entries(SUBS).map(([c, l]) => `<optgroup label="${CATS[c]}">${l.map(([v, t]) => `<option value="c:${v}" ${it.kind === 'c:' + v ? 'selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Trucchi">${Object.entries(MK_TYPES).map(([k, x]) => `<option value="m:${k}" ${it.kind === 'm:' + k ? 'selected' : ''}>${x.l}</option>`).join('')}</optgroup></select>`;
const bvMk = it => it.kind[0] === 'm';
const bvSame = it => { const k = it.kind.slice(2); return bvMk(it) ? S.makeup.some(m => !m.done && m.type === k && (MK_TYPES[k].noShade ? it.code && m.code === it.code : m.shade === it.shade)) : S.items.some(i => i.sub === k && i.color === it.color); };
function bvCard(it) {
  const mk = bvMk(it), T = mk && MK_TYPES[it.kind.slice(2)], sw = mk ? (T.noShade ? '' : (MK_SHADES[it.shade] || {}).h) : HEX[it.color];
  return `<div class="bvc ${it.on ? 'on' : ''} ${it.cut ? 'cut' : ''}" data-n="${it.n}"><div class="bvp"><button data-act="bvTog" data-n="${it.n}" aria-pressed="${it.on}" aria-label="${it.on ? 'Non aggiungere' : 'Aggiungi'} ${esc(it.name || 'questo')}"><img src="${it.photo}" alt=""><span class="bx">${it.on ? ic('check') : ''}</span>${it.cutting ? '<span class="bvcut"><i class="spin"></i>Tolgo lo sfondo</span>' : it.cut ? `<span class="bvok">${ic('cut')}Scontornato</span>` : ''}</button><div class="bvzs">${it.box ? `<button class="bvz" data-act="bvCrop" data-n="${it.n}">${it.full ? 'Ritaglia' : 'Foto intera'}</button>` : ''}${it.f ? `<button class="bvz" data-act="bvRot" data-n="${it.n}" aria-label="Ruota la foto">${ic('refresh')}Ruota</button>` : ''}</div></div>
  <div class="bvf"><input type="text" data-bv="${it.n}:name" maxlength="60" value="${esc(it.name)}" placeholder="Nome" aria-label="Nome">${bvSelect(it)}
  ${mk && T.noShade ? `<input type="text" data-bv="${it.n}:code" maxlength="30" value="${esc(it.code || '')}" placeholder="Codice tonalità" aria-label="Codice tonalità">` : `<div class="bvcol"><i style="background:${sw || 'transparent'}"></i><select data-bv="${it.n}:${mk ? 'shade' : 'color'}" aria-label="${mk ? 'Tonalità' : 'Colore'}">${(mk ? Object.entries(MK_SHADES).map(([k, s]) => [k, s.l]) : COLORS.map(c => [c[0], c[0]])).map(([k, l]) => `<option value="${k}" ${(mk ? it.shade : it.color) === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`}
  ${it.on && bvSame(it) ? '<p class="xs" style="color:var(--danger);margin:0">Forse ce l’hai già: controlla</p>' : ''}</div></div>`;
}
const nextMonth = () => { const [y, m] = today().split('-').map(Number); return ymd(new Date(y, m, 1)); };
const bvLeft = q => `${q.left === 1 ? 'Te ne resta 1' : `Te ne restano ${q.left}`} su ${q.limit} questo mese`;
function shBatch(from) {
  MF = null; BV = {step: 'start', from, items: [], frames: [], msg: '', run: 0, id: uid() + uid(), q: null};
  if (aiOn()) { const B = BV; api('GET', '/api/ai/video-quota').then(q => { B.q = q; if (BV !== B || B.step !== 'start') return; const e = $('#bvq'); /* solo il testo: ridisegnare farebbe perdere un file appena scelto */ if (q.left && e) e.textContent = bvLeft(q); else mkForm(); }).catch(() => {}); }
  openSheet(() => { const n = BV.items.filter(i => i.on).length;
    if (BV.step === 'busy') return `${shTop('Un momento…')}<div class="bvbusy"><i class="spin"></i><h3>${esc(BV.msg)}</h3><div class="obbar"><i class="on" style="flex:${Math.max(.03, BV.pct || 0)}"></i><i style="flex:${1.001 - (BV.pct || 0)}"></i></div><p class="muted sm">Tieni aperta questa pagina.</p><button class="btn" data-act="bvStop">Annulla</button></div>`;
    if (BV.step === 'list') return `${shTop(!BV.found ? 'Scegli cosa aggiungere' : BV.found === 1 ? 'Ho trovato 1 cosa' : `Ho trovato ${BV.found} cose`, 'Controlla prima di aggiungere')}<p class="muted sm" style="margin:8px 0 12px">${esc(BV.msg || 'Tocca una foto per escluderla. Nome, tipo e colore si possono correggere.')}</p><div class="bvl">${BV.items.map(bvCard).join('')}</div>
    <div class="bvfoot"><button class="btn pri full" data-act="bvSave" ${n && !BV.saving ? '' : 'disabled'}>${BV.saving ? 'Salvo…' : n ? `Aggiungi ${n} ${n === 1 ? 'elemento' : 'elementi'}` : 'Scegli cosa aggiungere'}</button></div>`;
    return `${shTop('Aggiungi più cose insieme')}<div class="gap16"><p class="muted" style="margin:8px 0 0">Fotografa ${BV.from === 'm' ? 'i trucchi' : 'i capi'} uno alla volta, poi caricali qui tutti insieme: ${aiOn() ? 'l’AI li riconosce e tu confermi quali aggiungere.' : 'tu controlli tipo e colore e li aggiungi.'}</p>
    ${BV.msg ? `<p class="note" id="bverr">${esc(BV.msg)}</p>` : ''}
    <label class="bvbig"><span class="bvbig-i">${ic('cam')}</span><span class="gr"><b>Scegli più foto dalla galleria</b><span>Fino a 15 insieme. ${BV.from === 'm' ? '' : 'Lo sfondo si toglie da solo, '}${aiOn() ? 'l’AI riconosce tipo e colore' : 'il colore lo indovino io'}.</span></span><input type="file" accept="image/*" multiple data-file="bphotos"></label>
    <div class="bvsrc one">${BV.q && !BV.q.left ? `<div class="bvoff" id="bvoff">${ic('play')}<b>Video</b><span>Hai usato i ${BV.q.limit} di questo mese. Tornano il ${esc(fmtDay(nextMonth(), {day: 'numeric', month: 'long'}))}</span></div>` : `<label>${ic('play')}<b>Video</b><span>Registralo ora o sceglilo. Massimo 2 minuti</span><b id="bvq" class="xs">${BV.q ? bvLeft(BV.q) : ''}</b><input type="file" accept="video/*" data-file="bvideo"></label>`}</div>
    <div class="card gap8"><p class="over">Per un buon risultato</p><ul class="bvtips"><li>Un elemento alla volta, fermo circa 2 secondi</li><li>Luce naturale e sfondo semplice</li><li>Capi stesi o su una gruccia, trucchi con l’etichetta visibile</li><li>Meglio se non ci sono persone nell’inquadratura</li></ul></div>
    <p class="muted xs">Il video resta sul tuo dispositivo${aiOn() ? ': all’AI arrivano solo alcuni fotogrammi' : ''}.</p></div>`; });
}
async function bvStart(files, video) {
  const run = BV.run = Math.random(), B = BV, stop = () => BV !== B || B.run !== run, say = (msg, pct) => { if (stop()) return; B.step = 'busy'; B.msg = msg; B.pct = pct; mkForm(); };
  let frames = [], skipped = 0;
  try {
    say(video ? 'Guardo il video' : 'Preparo le foto', 0);
    if (video) frames = await videoFrames(files[0], {onProgress: p => { const bar = document.querySelectorAll('.bvbusy .obbar i'); if (bar.length && !stop()) { bar[0].style.flex = Math.max(.03, p * .5); bar[1].style.flex = 1 - p * .5; } }, stopped: stop});
    else for (const f of files.slice(0, 15)) { if (stop()) return; try { frames.push(await photoFrame(f)); } catch { skipped++; } }
  } catch (e) {
    if (stop()) return; B.step = 'start'; B.msg = e.message === 'lungo' ? 'Il video dura più di 2 minuti: dividilo in più parti.' : 'Non riesco a leggere questo video su questo dispositivo. Prova con un video MP4 o carica più foto.'; return mkForm();
  }
  if (stop()) return;
  if (!frames.length) { B.step = 'start'; B.msg = video ? 'Nel video non trovo immagini abbastanza chiare: riprova con più luce.' : 'Non riesco a leggere queste foto: prova con JPG o PNG.'; return mkForm(); }
  B.frames = frames; B.items = []; let left = [], err = '';
  if (aiOn()) {
    const k = Math.max(1, Math.min(5, CONFIG.aiImages || 5)), tot = Math.ceil(frames.length / k);
    for (let j = 0; j < tot; j++) {
      say(tot > 1 ? `Riconosco cosa c’è: ${j + 1} di ${tot}` : 'Riconosco cosa c’è', .5 + .5 * j / tot);
      try {
        const part = frames.slice(j * k, (j + 1) * k), r = await api('POST', '/api/ai/batch', {images: part.map(f => f.data), known: B.items.map(i => [i.name, i.kind.slice(2), bvMk(i) ? i.shade || i.code : i.color].join(', ').slice(0, 90)), video, ...(video ? {upload: B.id} : {})});
        if (stop()) return;
        for (const x of r.items) { const f = part[x.frame]; if (!f) continue; B.items.push({...x, n: B.items.length, on: true, f, full: false, aiColor: true, photo: await cropFrame(f, x.box)}); }
      } catch (e) { if (stop()) return; err = (e && e.message) || 'L’AI non ha risposto'; left = frames.slice(j * k); break; }
    }
  } else left = frames;
  B.found = B.items.length;
  /* senza AI, o se si ferma a metà: i fotogrammi restano da completare a mano */
  for (const f of left) B.items.push({n: B.items.length, on: false, f, box: null, full: true, name: '', kind: B.from === 'm' ? 'm:rossetto' : 'c:tshirt', color: 'nero', shade: 'nuderosa', code: '', brand: '', seasons: [], fin: '', pao: 0, photo: await cropFrame(f, null)});
  if (stop()) return;
  if (!B.items.length) { B.step = 'start'; B.msg = 'Non riconosco capi o trucchi: riprova inquadrando un elemento alla volta.'; return mkForm(); }
  B.msg = err ? `${err} Qui sotto trovi i fotogrammi rimasti: scegli quelli che vuoi e completa tu i dettagli.` : !aiOn() ? 'Tolgo lo sfondo e indovino il colore: tu controlla tipo e colore, poi aggiungi.' : skipped ? `${skipped} foto non ${skipped === 1 ? 'è leggibile ed è stata saltata' : 'sono leggibili e sono state saltate'}. Controlla il resto.` : '';
  B.step = 'list'; mkForm(); const sh = $('.sheet'); if (sh) sh.scrollTop = 0;
  bvAutoCut(B);
}
async function bvSave() {
  const B = BV, pick = B.items.filter(i => i.on); if (!pick.length || B.saving) return;
  B.saving = true; mkForm(); const now = Date.now(), t = v => String(v || '').trim(); let nc = 0, nm = 0; const jobs = [];
  pick.forEach((it, j) => { const created = new Date(now - j).toISOString(), k = it.kind.slice(2);
    if (bvMk(it)) { const no = MK_TYPES[k].noShade; nm++; jobs.push(saveRec('makeup', {id: uid(), type: k, shade: no ? '' : it.shade || 'nuderosa', code: t(it.code).slice(0, 30), name: t(it.name).slice(0, 40), brand: t(it.brand).slice(0, 40), fin: it.fin || '', photo: it.photo, opened: '', pao: Number(it.pao) || 0, price: 0, done: false, created})); }
    else { nc++; jobs.push(saveRec('items', {id: uid(), name: t(it.name).slice(0, 60) || `${SUBL[k]} ${it.color}`, cat: catOf(k), sub: k, color: it.color, seasons: it.seasons || [], brand: t(it.brand).slice(0, 40), price: 0, bought: '', second: false, photo: it.photo, groups: [], tags: [], note: '', washEvery: null, dirty: false, washed: null, tmin: null, tmax: null, wears: [], created})); } });
  await Promise.all(jobs); BV = null; closeSheet();
  if (nc && !nm) go('armadio'); else if (nm && !nc) go('trucchi'); else render();
  toast(`Aggiunti: ${[nc ? `${nc} ${nc === 1 ? 'capo' : 'capi'}` : '', nm ? `${nm} ${nm === 1 ? 'trucco' : 'trucchi'}` : ''].filter(Boolean).join(' e ')}`);
}
const bvBtn = k => `<button class="btn full bvopen" data-act="batch" data-v="${k}">${ic('cam')}<span class="gr"><b>Ne hai tanti? Caricali insieme</b><span class="xs muted">Fino a 15 foto alla volta, o un video</span></span>${ic('right')}</button>`;
/* più foto: tolgo lo sfondo a ogni capo, uno alla volta, sul dispositivo, e indovino il colore */
const BVPAL = COLORS.filter(c => /^#[0-9a-f]{6}$/i.test(c[1])).map(([n, h]) => [n, parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
function bvColor(M) {
  const {a, px} = M, votes = {}; let n = 0;
  for (let i = 0; i < a.length; i += 3) { if (a[i] < 170) continue; const o = i * 4, r = px[o], g = px[o + 1], b = px[o + 2]; let bk = '', bv = 1e12;
    for (const [nm, R, G, B] of BVPAL) { const v = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2; if (v < bv) { bv = v; bk = nm; } }
    votes[bk] = (votes[bk] || 0) + 1; n++; }
  return n > 40 ? Object.entries(votes).sort((x, y) => y[1] - x[1])[0][0] : null;
}
function bvPaint(it) {
  const el = document.querySelector(`.bvc[data-n="${it.n}"]`); if (!el) return;
  if (el.contains(document.activeElement)) { const im = el.querySelector('.bvp img'); if (im) im.src = it.photo; return; }
  el.outerHTML = bvCard(it);
}
async function bvAutoCut(B) {
  if (B.cutRun) return; B.cutRun = true;
  try {
    for (const it of B.items) {
      if (BV !== B || B.step !== 'list') return;
      if (bvMk(it) || it.cut || it.cutTried === it.photo) continue;
      it.cutTried = it.photo; it.cutting = true; bvPaint(it);
      try { const M = await cutMask(it.photo, 1); const out = encodeCut(M); if (BV !== B) return; it.photo = out; it.cut = true; it.cutTried = out;
        if (!it.aiColor) { const c = bvColor(M); if (c) it.color = c; }
        if (it.full && !it.on && !aiOn()) it.on = true; } catch {}
      it.cutting = false; if (BV === B) bvPaint(it);
    }
  } finally { B.cutRun = false; }
  if (BV === B && B.step === 'list') { const btn = $('[data-act=bvSave]'); const n = B.items.filter(i => i.on).length; if (btn && !B.saving) { btn.disabled = !n; btn.textContent = n ? `Aggiungi ${n} ${n === 1 ? 'elemento' : 'elementi'}` : 'Scegli cosa aggiungere'; } }
}

/* settimana pianificata dall'AI (Premium): un outfit per ogni giorno, con meteo e impegni */
let WP = null;
const wpOccDef = d => { const wd = parse(d).getDay(); return wd === 0 || wd === 6 ? 'casual' : (S.profile.occ || []).includes('lavoro') ? 'lavoro' : 'casual'; };
const wpWx = d => { const w = W(), f = w && w.auto !== false && (w.days || []).find(x => x.date === d), c = COND.find(x => x[0] === (f ? f.cond : w.cond)) || COND[1];
  return {temp: Math.round(Number(f ? (f.max + (f.min ?? f.max)) / 2 : w.temp) || 15), max: f ? f.max : w.temp, cond: c[1], icon: c[2], rain: f && f.rain ? Number(f.rain) : 0, fc: !!f}; };
function shWeekPlan() {
  if (!isPrem()) return goPrem('La settimana pianificata dall’AI è Premium: 7 outfit pronti, con il meteo e i tuoi impegni.');
  if (S.items.length < 4) return toast('Aggiungi almeno 4 capi per pianificare la settimana');
  const t = today();
  WP = {step: 'set', err: '', res: [], days: [...Array(7)].map((_, k) => { const d = addDays(t, k), pl = S.plans[d]; return {d, on: !looksOf(d).length, occ: wpOccDef(d), note: (pl && pl.note) || '', had: looksOf(d).length > 0}; })};
  openSheet(wpHtml);
}
const wpDay = d => { const x = parse(d); return `<span class="wpdn"><small>${x.toLocaleDateString(LOC, {weekday: 'short'}).replace('.', '')}</small><b>${x.getDate()}</b></span>`; };
function wpHtml() {
  const n = WP.days.filter(x => x.on).length;
  if (WP.step === 'busy') return `${shTop('Un momento…')}<div class="bvbusy"><i class="spin"></i><h3>Preparo la tua settimana</h3><p class="muted sm">L’AI guarda il tuo armadio, il meteo e i tuoi impegni.</p></div>`;
  if (WP.step === 'res') { const k = WP.res.filter(r => r.on).length;
    return `${shTop('La tua settimana', 'Scegli cosa salvare nell’agenda')}<div class="gap12 wpres">${WP.res.map((r, i) => { const x = wpWx(r.d); return `<div class="wpr ${r.on ? 'on' : ''}"><div class="wpr-h">${wpDay(r.d)}<span class="gr"><b>${esc(r.name || 'Outfit')}</b><span class="muted xs">${ic(x.icon)}${x.max}° · ${esc(x.cond)} · ${esc((OCC.find(o => o[0] === (WP.days.find(y => y.d === r.d) || {}).occ) || OCC[0])[1])}</span></span><button class="wpck" data-act="wpKeep" data-i="${i}" aria-pressed="${r.on}" aria-label="${r.on ? 'Non salvare' : 'Salva'} ${esc(r.name || '')}">${r.on ? ic('check') : ''}</button></div>${collage(r.items)}${r.why ? `<p class="sm wpwhy">${esc(r.why)}</p>` : ''}</div>`; }).join('')}</div>
    <div class="bvfoot gap8"><button class="btn pri full" data-act="wpSave" ${k ? '' : 'disabled'}>${ic('cal')}${k ? `Salva ${k} ${k === 1 ? 'outfit' : 'outfit'} nell’agenda` : 'Scegli cosa salvare'}</button><button class="btn full" data-act="wpGo">${ic('shuffle')}Rifai la settimana</button></div>`; }
  return `${shTop('Settimana con l’AI', 'Un outfit per ogni giorno')}<div class="gap12">
  <p class="muted sm" style="margin:4px 0 0">Scegli i giorni e l’occasione: l’AI prepara outfit diversi tra loro, adatti al meteo previsto. I giorni già pianificati restano come sono, a meno che tu non li scelga.</p>
  ${WP.err ? `<p class="note">${esc(WP.err)}</p>` : ''}
  <div class="wpl">${WP.days.map((x, i) => { const w = wpWx(x.d); return `<div class="wpd ${x.on ? 'on' : ''}"><button class="wpck" data-act="wpTog" data-i="${i}" aria-pressed="${x.on}" aria-label="${x.on ? 'Togli' : 'Aggiungi'} ${esc(fmtDay(x.d))}">${x.on ? ic('check') : ''}</button>${wpDay(x.d)}<span class="wpw">${ic(w.icon)}${w.max}°</span><span class="gr">${x.had ? '<span class="xs muted">Già pianificato</span>' : ''}${x.note ? `<span class="xs muted wpnote">${esc(x.note)}</span>` : ''}</span><button class="chip wpocc" data-act="wpOcc" data-i="${i}" ${x.on ? '' : 'disabled'}>${esc((OCC.find(o => o[0] === x.occ) || OCC[0])[1])}</button></div>`; }).join('')}</div>
  <p class="muted xs" style="margin:0">Tocca l’occasione per cambiarla.</p>
  <button class="btn pri full" data-act="wpGo" ${n ? '' : 'disabled'}>${ic('spark')}${n ? `Prepara ${n} outfit` : 'Scegli almeno un giorno'}</button></div>`;
}
async function wpGo() {
  const days = WP.days.filter(x => x.on); if (!days.length) return;
  const B = WP; B.step = 'busy'; B.err = ''; reSheet();
  try {
    const req = days.map(x => { const w = wpWx(x.d); return {d: x.d, label: fmtDay(x.d), temp: w.temp, cond: w.cond, ...(w.rain ? {rain: w.rain} : {}), occ: x.occ, ...(x.note ? {note: x.note.slice(0, 120)} : {})}; });
    const r = await wpAsk(req); if (WP !== B) return;
    B.res = (r.days || []).map(x => ({...x, items: (x.items || []).filter(id => itemById(id)), on: true})).filter(x => x.items.length >= 2).sort((a, b) => a.d < b.d ? -1 : 1);
    if (!B.res.length) throw new Error('L’AI non ha proposto outfit validi. Riprova.');
    B.step = 'res';
  } catch (e) { if (WP !== B) return; B.step = 'set'; B.err = (e && e.message) || 'L’AI non ha risposto: riprova tra poco.'; }
  reSheet(); const sh = $('.sheet'); if (sh) sh.scrollTop = 0;
}
async function wpSave() {
  const pick = WP.res.filter(r => r.on); if (!pick.length) return;
  for (const r of pick) await assignLook(r.d, {items: r.items, occ: (WP.days.find(y => y.d === r.d) || {}).occ || 'casual'});
  WP = null; closeSheet(); render(); toast(`Settimana salvata: ${pick.length} outfit nell’agenda`);
}
const wpAsk = days => api('POST', '/api/ai/week', {days});

/* assistente: guida pronta per le domande frequenti, AI per quelle scritte */
let AS = {msgs: [], txt: '', busy: false, open: false, ren: false};
const asGuide = () => guideFor({weather: CONFIG.weather !== false, account: CONFIG.account !== false});
/* il nome lo sceglie l'utente (nel profilo); se è vuoto resta Filo */
const BOT = 'Filo', BOTMAX = 16;
const botClean = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, BOTMAX);
const botName = () => botClean(S.profile && S.profile.botName) || BOT;
const askBot = () => `Chiedi ${/^[aàá]/i.test(botName()) ? 'ad' : 'a'} ${botName()}`;
/* Filo, l'assistente: un bottone con i fori per occhi e un filo cucito per sorriso */
const filo = (s = 28) => `<svg class="filo" viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#D9643A"/><circle cx="20" cy="20" r="14" fill="#F08A5D"/><circle cx="20" cy="20" r="14" fill="none" stroke="#B94D27" stroke-width="1.2"/><g class="fe" fill="#2A1710"><circle cx="15" cy="17" r="2.7"/><circle cx="25" cy="17" r="2.7"/></g><g fill="#fff"><circle cx="15.9" cy="16.1" r=".9"/><circle cx="25.9" cy="16.1" r=".9"/></g><path d="M13.5 23.5Q20 30.5 26.5 23.5" fill="none" stroke="#FFFDFA" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3.4 3"/></svg>`;
/* azioni dei pulsanti: le altre chiavi sono nomi di schermate */
const ASGO = {nuovoCapo: () => shForm(null), creaOutfit: () => shMaker(null), dressMe: () => shSuggest({}), stylist: () => shSuggest({ai: true}), nuovoObiettivo: () => shGoal(), meteo: () => shWeather(), nuovaCategoria: () => shCat(null), gusti: () => A.tasteEdit(), nuovoTrucco: () => shMk(), piuInsieme: () => shBatch('c'), settimanaAI: () => shWeekPlan()};
function asTips() {
  const r = route(), asked = new Set(AS.msgs.filter(m => m.me).map(m => m.t)), g = asGuide().filter(t => !asked.has(t.q));
  const here = g.filter(t => t.on.includes(r)), rest = g.filter(t => !t.on.includes(r) && ['inizio', 'indossato', 'outfit', 'punti'].includes(t.id));
  return [...here, ...rest].slice(0, 4);
}
function shAssist() {
  AS.open = true;
  openSheet(() => `<div class="sh-top"><div class="ashead">${filo(52)}<div><p class="over">Il tuo assistente</p><h2 class="asname">${esc(botName())}<button class="asedit" data-act="asRen" aria-label="Cambia il nome dell’assistente" aria-expanded="${AS.ren}">${ic('edit')}</button></h2></div></div><button class="btn ib" data-act="close" aria-label="Chiudi">${ic('x')}</button></div>
  ${AS.ren ? `<div class="asren"><label class="f"><span>Come vuoi chiamarlo?</span><input type="text" id="botIn" maxlength="${BOTMAX}" value="${esc(botName())}" autocomplete="off"></label><div class="row"><button class="btn pri" data-act="asRenSave">Salva</button>${botName() !== BOT ? `<button class="btn" data-act="asRenReset">Torna a ${BOT}</button>` : ''}<button class="btn ghost" data-act="asRen">Annulla</button></div></div>` : ''}<div class="aschat" aria-live="polite">
    ${AS.msgs.length ? AS.msgs.map(m => `<div class="asm ${m.me ? 'me' : ''}"><p>${esc(m.t)}</p>${m.ai ? aiFlag('assistente', m.t) : ''}${(m.acts || []).length ? `<div class="row">${m.acts.map(k => `<button class="btn sm" data-act="asGo" data-v="${k}">${esc(ASSIST_ACTS[k])}${ic('right')}</button>`).join('')}</div>` : ''}</div>`).join('') : `<div class="asm"><p>Ciao${uName() ? ' ' + esc(uName()) : ''}! Sono ${esc(botName())} e ti aiuto a usare Armadio al meglio. Scegli una domanda${aiOn() ? ' o scrivi la tua' : ' o cerca nella guida'}.</p></div>`}
    ${AS.busy ? '<div class="asm"><p class="muted"><i class="spin"></i> Ci penso…</p></div>' : ''}</div>
  ${AS.busy ? '' : `<div class="astips">${asTips().map(t => `<button class="chip" data-act="asTip" data-v="${t.id}">${esc(t.q)}</button>`).join('')}</div>`}
  <div class="asin"><input type="text" id="asq" data-as="txt" maxlength="400" value="${esc(AS.txt)}" placeholder="${aiOn() ? esc(askBot()) : 'Cerca nella guida'}" aria-label="La tua domanda" autocomplete="off"><button class="btn pri ib" data-act="asSend" aria-label="Invia" ${AS.busy ? 'disabled' : ''}>${ic('send')}</button></div>
  ${aiOn() ? `<p class="muted xs" style="margin:8px 0 0">Alle domande scritte ${esc(botName())} risponde con l'AI: può sbagliare.</p>` : ''}`);
  asEnd();
}
const asShown = () => AS.open && !!$('#asq');
function asDraw(focus) { if (!asShown()) return; reSheet(); asEnd(); if (focus) $('#asq').focus(); }
function asEnd() { const s = $('.sheet'); if (s) s.scrollTop = s.scrollHeight; }
async function asAsk(q) {
  q = q.trim(); if (!q || AS.busy) return;
  const history = AS.msgs.slice(-8).map(m => ({me: !!m.me, t: m.t}));
  AS.msgs.push({me: true, t: q}); AS.txt = '';
  const local = note => { const t = searchGuide(q, LANG === 'en' && window.__armTr ? asGuide().map(x => ({...x, kw: x.kw + ' ' + window.__armTr(x.kw) + ' ' + window.__armTr(x.q)})) : asGuide()); AS.msgs.push(t ? {t: (note ? note + ' Intanto, dalla guida: ' : '') + t.a, acts: t.acts} : {t: note || 'Nella guida non trovo una risposta. Prova con altre parole o scegli una delle domande qui sotto.'}); };
  if (!aiOn()) { local(''); return asDraw(true); }
  AS.busy = true; asDraw();
  try { const r = await api('POST', '/api/ai/assistant', {question: q, history, view: route(), weather: CONFIG.weather !== false, account: CONFIG.account !== false}); AS.msgs.push({t: r.text, acts: r.acts, ai: true}); }
  catch (e) { local((e && e.message) || 'Non riesco a rispondere ora.'); }
  AS.busy = false; asDraw(true);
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
  <button class="btn ${CONFIG.weather ? '' : 'pri'} full" data-act="wSave">Usa questi valori</button>
  ${CONFIG.weather ? `<p class="muted xs" style="margin:0;text-align:center">Dati meteo: <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0) · Città: <a href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a></p>` : ''}</div>`); SHEET.w = w; }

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
    ${DLP && DLP.mode === 'meta' && DLP.id === l.id ? editor() : ''}${collage(lookIds(l))}${mkLook(d, l)}
    <div class="row">${l.worn ? `<span class="btn" style="cursor:default">${ic('check')}Indossato</span>` : d <= today() ? `<button class="btn pri" data-act="wearLook" data-d="${d}" data-l="${l.id}">${ic('check')}L'ho indossato</button>` : ''}<button class="btn" data-act="lookChange" data-l="${l.id}">${ch ? 'Scegli qui sotto…' : 'Cambia'}</button><button class="btn danger" data-act="lookDel" data-l="${l.id}">${ic('trash')}${DELC === 'L' + l.id ? 'Conferma' : 'Togli'}</button></div></div>`; }).join('')}
  ${n && !DLP ? `<button class="btn full" data-act="lookAdd">${ic('plus')}Aggiungi un altro outfit per questo giorno</button>` : ''}
  ${DLP && DLP.mode === 'add' ? editor() : ''}
  ${pick ? `<div class="gap8"><p class="over">${DLP && DLP.mode === 'change' ? 'Scegli il nuovo outfit' : n ? 'Scegli l’outfit da aggiungere' : 'Scegli un outfit salvato'}</p>${S.outfits.length ? `<div class="chips" style="gap:10px">${S.outfits.map(x => `<button class="tile" style="width:110px;flex:none" data-act="dayPick" data-id="${x.id}">${collage(x.items)}<div class="nm xs">${esc(x.name)}</div></button>`).join('')}</div>` : '<p class="muted sm">Nessun outfit salvato.</p>'}</div>
  <div class="row"><button class="btn" data-act="dayMake">${ic('plus')}Crea per questo giorno</button><button class="btn" data-act="dayDress">${ic('shuffle')}Dress me</button>${aiOn() ? `<button class="btn ai" data-act="dayAI">${ic('spark')}Stylist AI</button>` : ''}</div>` : ''}
  <label class="f"><span>Evento o nota del giorno</span><input type="text" id="dNote" value="${esc(p && p.note || '')}" placeholder="Es. Matrimonio di Giulia"></label>
  <button class="btn pri full" data-act="dayNote">Salva nota</button>
  ${n && d >= today() ? (r => `<button class="btn full rdbtn" data-act="rdFromDay">${ic(r.ok ? 'check' : 'calcheck')}${r.ok ? 'Tutto pronto? Controlla e calcola gli orari' : r.todo.length === 1 ? 'C’è 1 cosa da sistemare' : `Ci sono ${r.todo.length} cose da sistemare`}</button>`)(ready(d)) : ''}</div>`; }); }

let WF = null;
function shWish(w = null) { WF = {id: null, name: '', sub: 'maglioni', color: 'nero', price: '', link: '', note: '', beauty: false, type: 'rossetto', shade: 'nuderosa', photo: null}; if (w) Object.assign(WF, w, {price: w.price || '', shade: w.shade || 'nuderosa', type: w.type || 'rossetto'}); openSheet(() => { const b = WF.beauty, T = MK_TYPES[WF.type];
  const have = b && !T.noShade ? S.makeup.filter(x => !x.done && x.type === WF.type && x.shade === WF.shade) : [];
  const pr = WF.id && !b ? pairsOf(WF).slice(0, 3) : [];
  return `${shTop(WF.id ? 'Il tuo desiderio' : 'Nuovo desiderio')}<div class="gap16">
  <label class="drop" style="aspect-ratio:${WF.photo ? 'auto;height:320px' : '16/9'}">${WF.photo ? `<img src="${esc(WF.photo)}" alt="">` : `${ic('cam')}<b>Aggiungi una foto</b><span class="muted sm">Anche uno screenshot dal negozio. Facoltativa</span>`}<input type="file" accept="image/*" data-file="wish"></label>
  ${WF.photo ? `<button class="btn ghost" data-act="wPhotoDel">${ic('trash')}Togli la foto</button>` : ''}
  ${mkShow() && !WF.id ? `<div class="chips">${chipsHtml([['', 'Capo'], ['1', 'Trucco']], b ? '1' : '', 'wKind')}</div>` : ''}
  <label class="f"><span>Cosa vorresti?</span><input type="text" data-w="name" value="${esc(WF.name)}" placeholder="${b ? esc(mkName({type: WF.type, shade: WF.shade})) : 'Es. Cardigan in mohair'}"></label>
  ${b ? `<label class="f"><span>Tipo</span><select data-w="type">${MK_ZONES.map(([z, l]) => `<optgroup label="${l}">${Object.entries(MK_TYPES).filter(x => x[1].z === z).map(([k, x]) => `<option value="${k}" ${WF.type === k ? 'selected' : ''}>${x.l}</option>`).join('')}</optgroup>`).join('')}</select></label>
  ${T.noShade ? '' : `<div class="gap8"><p class="over">Tonalità · ${esc(MK_SHADES[WF.shade].l)}</p>${mkSwatches(WF.shade, 'wShade')}</div>`}${have.length ? `<p class="note">Hai già ${have.length === 1 ? 'un prodotto simile' : have.length + ' prodotti simili'}: ${esc(have.slice(0, 2).map(mkName).join(', '))}.</p>` : ''}`
  : `<label class="f"><span>Tipo</span><select data-w="sub">${Object.entries(SUBS).map(([c, l]) => `<optgroup label="${CATS[c]}">${l.map(([v, t]) => `<option value="${v}" ${WF.sub === v ? 'selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="gap8"><p class="over">Colore · ${esc(WF.color)}</p><div class="row">${COLORS.map(([n, h]) => `<button class="sw ${WF.color === n ? 'on' : ''}" style="background:${h}" data-act="wCol" data-v="${n}" aria-label="${n}"></button>`).join('')}</div></div>`}
  <div class="two"><label class="f"><span>Prezzo (€)</span><input type="number" data-w="price" value="${esc(WF.price)}"></label><label class="f"><span>Link al negozio</span><input type="text" inputmode="url" autocapitalize="off" data-w="link" value="${esc(WF.link)}" placeholder="Incolla il link"></label></div>
  ${pr.length ? `<div class="gap8"><p class="over">Lo abbini con</p><div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${pr.map(i => tileItem(i)).join('')}</div></div>` : ''}
  ${WF.id && !b ? `<button class="btn full" data-act="askWish">${ic('chat')}Lo compro? Chiedi un parere</button>` : ''}
  <button class="btn pri full" data-act="wishSave">${WF.id ? 'Salva' : 'Aggiungi alla wishlist'}</button></div>`; }); }

function shTrip() { const t = today(); SHEET_T = {dest: '', from: addDays(t, 7), to: addDays(t, 10), climate: 'mite'}; openSheet(() => `${shTop('Nuovo viaggio')}<div class="tform">
  <div class="tf-hero"><span class="tf-ill">${SUITCASE}</span><p>Indica meta, date e clima: preparo la lista dei capi dal tuo armadio, senza esagerare, più gli essenziali.</p></div>
  <label class="tf-dest"><span class="tf-l">Destinazione</span><span class="tf-in">${ic('pin')}<input type="text" id="tD" value="${esc(SHEET_T.dest)}" placeholder="Es. Lisbona" autocomplete="off"></span></label>
  <div class="tf-dates"><label><span class="tf-l">Partenza</span><input type="date" id="tF" value="${SHEET_T.from}"></label><span class="tf-arrow" aria-hidden="true">${ic('send')}</span><label><span class="tf-l">Ritorno</span><input type="date" id="tT" value="${SHEET_T.to}"></label></div>
  <div class="gap8"><p class="tf-l">Clima previsto</p><div class="tf-clim" role="group" aria-label="Clima previsto">${[['caldo', 'sun', 'Caldo', 'Più di 22°'], ['mite', 'cloud', 'Mite', 'Tra 12° e 22°'], ['freddo', 'snow', 'Freddo', 'Meno di 12°']].map(([k, i, l, d]) => `<button class="${SHEET_T.climate === k ? 'on' : ''}" style="--cc:${CLIM[k][1]}" data-act="tCl" data-v="${k}" aria-pressed="${SHEET_T.climate === k}"><i>${ic(i)}</i><b>${l}</b><small>${d}</small></button>`).join('')}</div></div>
  ${CONFIG.weather ? `<p class="tf-note">${ic('cloud')}<span>Se il viaggio cade nei prossimi 10 giorni, il clima lo prendo dalle previsioni della meta.</span></p>` : ''}
  <button class="btn pri full tf-go" data-act="tripSave">${ic('check')}Prepara la lista</button></div>`); }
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
  if (T && T.mode === 'change' && L.find(l => l.id === T.id)) Object.assign(L.find(l => l.id === T.id), {outfit: look.outfit || null, items: look.outfit ? [] : look.items || [], occ: look.occ, mk: look.mk, worn: !!look.worn});
  else if (!T && L.some(l => (look.outfit && l.outfit === look.outfit) || (!look.outfit && !l.outfit && l.items.join() === ids.join()))) { const x = L.find(l => (look.outfit && l.outfit === look.outfit) || (!look.outfit && l.items.join() === ids.join())); if (look.worn) x.worn = true; if (look.mk) x.mk = look.mk; }
  else {
    let label = T && T.mode === 'add' ? T.label : '', time = T ? T.time || '' : '';
    if (T && L.length === 1 && !L[0].label) L[0].label = 'Giorno';
    if (!T && L.length) { if (L.length === 1 && !L[0].label) L[0].label = 'Giorno'; label = L.length === 1 ? 'Sera' : `Outfit ${L.length + 1}`; }
    L.push({id: uid(), label, time, outfit: look.outfit || null, items: look.outfit ? [] : look.items || [], ...(look.occ ? {occ: look.occ} : {}), ...(look.mk ? {mk: look.mk} : {}), worn: !!look.worn}); added = L.length > 1;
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
  wpOpen: () => shWeekPlan(), wpGo: () => wpGo(), wpSave: () => wpSave(),
  wpTog: e => { const x = WP.days[e.dataset.i]; x.on = !x.on; reSheet(); },
  wpOcc: e => { const x = WP.days[e.dataset.i], k = OCC.findIndex(o => o[0] === x.occ); x.occ = OCC[(k + 1) % OCC.length][0]; reSheet(); },
  wpKeep: e => { const r = WP.res[e.dataset.i]; r.on = !r.on; reSheet(); },
  cpStep: e => { const car = document.querySelector(`.cpcar[data-r="${e.dataset.r}"]`); if (!car) return; const its = [...car.querySelectorAll('.cpit')], k = its.findIndex(x => x.classList.contains('cur')), t = its[Math.max(0, Math.min(its.length - 1, k + Number(e.dataset.d)))]; if (t) car.scrollTo({left: t.offsetLeft - (car.clientWidth - t.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); },
  rwOpen: () => shRewards(),
  gAuto: async () => { S.profile.goalsAuto = !gAutoOn(); if (gAutoOn()) S.profile.gSkip = {}; await saveProfile(); render(); toast(gAutoOn() ? 'Obiettivi automatici attivi' : 'Obiettivi automatici spenti'); if (gAutoOn()) autoGoals(); },
  fMore: () => { F.more = !F.more; reSheet(); },
  aiPrivOpen: () => shAiPriv(),
  aiPrivToggle: async () => { if (aiConsented()) { await aiSetConsent(false); reSheet(); toast('Permesso revocato: le funzioni AI sono spente'); } else { try { await aiGate(); reSheet(); toast('Funzioni AI attive'); } catch {} } },
  aiFlagOpen: e => { const f = AIF.t[e.dataset.id]; if (!f) return; AIF.cur = {...f, why: null, note: ''}; shAiFlag(); },
  aiFlagWhy: e => { const n = $('#aifNote'); if (n) AIF.cur.note = n.value; AIF.cur.why = e.dataset.v; reSheet(); },
  aiFlagSend: () => aiFlagSend(),
  prRestore: async () => { try { await premRestore(); } catch (e) { toast((e && e.message) || 'Non riesco a ripristinare: riprova'); } },
  prefsOpen: () => shPrefs(),
  rsOpen: () => { RST.docs = null; RST.busy = false; shRestore(); },
  rsPick: () => { RST.docs = null; reSheet(); },
  rsGo: async () => { if (!RST.docs || RST.busy) return; const list = Object.entries(RST.docs); RST.busy = true; RST.done = 0; RST.err = 0; reSheet();
    for (const [k, v] of list) {
      try { if (LIVE()) await api('PUT', '/api/docs/' + encodeURIComponent(k), {value: v}); else await put(k, v); } catch (err) { RST.err++; if (err && err.status === 409) break; }
      RST.done++; if (RST.done % 5 === 0 || RST.done === list.length) reSheet();
    }
    RST.busy = false; closeSheet();
    toast(RST.err ? `Ripristinati ${RST.done - RST.err} elementi, ${RST.err} non riusciti` : `Ripristino fatto: ${RST.done} elementi`);
    setTimeout(() => location.reload(), 1600); },
  rwClaim: async e => { const s = Number(e.dataset.s) || 0;
    if (s) { S.profile.stkClaim = Math.max(S.profile.stkClaim || 0, s); rwBar(); shStkCelebrate(s); await saveProfile(); return; }
    const g = (S.goals || []).find(x => x.id === e.dataset.id); if (!g) return; const w = e.dataset.w;
    if (w) g.wkPend = (g.wkPend || []).filter(x => x !== w); else g.claimed = true;
    rwBar(); shCelebrate(g.id); await saveRec('goals', g); if (!w) setTimeout(() => reviewMaybe('goal'), 4000); },
  ntOpen: () => shNotif(),
  ntOn: async () => { const P = ntPrefs(), L = LNP();
    if (!P.on && L) { try { const r = await L.requestPermissions(); if (r && r.display && r.display !== 'granted') return toast('Permesso negato: attiva le notifiche di Armadio nelle impostazioni del telefono'); } catch { return toast('Non riesco ad attivare le notifiche'); } }
    S.profile.notif = {...P, on: !P.on}; await saveProfile(); ntSync(); reSheet(); toast(P.on ? 'Notifiche spente' : L ? 'Notifiche attive' : 'Notifiche attive: arriveranno con l’app per telefono'); },
  ntTog: async e => { const P = ntPrefs(); S.profile.notif = {...P, [e.dataset.k]: !P[e.dataset.k]}; await saveProfile(); ntSync(); reSheet(); },
  verifySend: async e => { e.disabled = true; try { const r = await api('POST', '/api/auth/verify/send'); if (r && r.verified) { USER.verified = true; render(); return toast('La tua email è già confermata'); } toast('Link inviato: controlla la posta (anche lo spam)'); } catch (err) { toast(err.message || 'Invio non riuscito'); } e.disabled = false; },
  setLang: e => { const v = e.dataset.v; if (v === LANG) return; try { localStorage.setItem('armadio_lang', v); } catch {} location.reload(); },
  askOpen: e => shAsk({outfit: e.dataset.id}),
  askSG: () => { if (!SG || !SG.ids || !SG.ids.length) return; shAsk({ids: SG.ids, label: SG.name || 'Look di oggi'}); },
  askWish: () => { if (!WF) return; const w = {...WF, name: (WF.name || '').trim() || 'Questo capo'}; shAsk({wish: w, label: w.name}); },
  askKind: e => { const A = ASK.cur; akKeep(); A.kind = e.dataset.v; A.q = ''; reSheet(); },
  askOther: e => { akKeep(); ASK.cur.other = e.dataset.v; reSheet(); },
  askQ: e => { akKeep(); ASK.cur.q = e.dataset.v; reSheet(); },
  askGo: async () => { const A = ASK.cur; if (!A || A.busy) return; const q = (val('#akQ') || '').trim() || AKQ[A.kind][0]; A.q = q; A.name = !!($('#akName') || {}).checked;
    if (q.length < 2) return toast('Scrivi la domanda'); if (A.kind === 'ab' && !A.other) return toast('Scegli il secondo outfit');
    A.busy = true; reSheet();
    try {
      const o2 = A.other && S.outfits.find(o => o.id === A.other);
      const pics = A.kind === 'buy' ? [await askPic([], A.wish)] : A.kind === 'ab' ? [await askPic(A.ids), await askPic(o2.items)] : [await askPic(A.ids)];
      const labels = A.kind === 'ab' ? [A.label || 'Outfit 1', o2.name || 'Outfit 2'] : [A.label || ''];
      let a;
      if (LIVE()) a = (await api('POST', '/api/ask', {kind: A.kind, q, labels, pics, name: A.name ? uName() : ''})).ask;
      else { const t = uid().replace(/[^A-Za-z0-9]/g, '').padEnd(16, 'x').slice(0, 16); a = {token: t, url: 'https://armadio.app/a/' + t, kind: A.kind, q, who: A.name ? uName() : '', labels, pics, created: Date.now(), exp: Date.now() + 7 * 864e5, open: true, closed: false, tally: {}, answers: [], unseen: 0}; }
      ASK.list.unshift(a); ASK.loaded = true; A.busy = false; A.done = a; reSheet();
    } catch (err) { A.busy = false; reSheet(); toast(err.message || 'Non riesco a creare il link'); } },
  askShare: e => { const a = askFind(e.dataset.t); if (a) askShareLink(a); },
  askCopy: async e => { const a = askFind(e.dataset.t); if (!a) return; try { await navigator.clipboard.writeText(akMsg(a)); toast('Link copiato: incollalo in chat'); } catch { toast(a.url); } },
  askClose: async e => { const a = askFind(e.dataset.t); if (!a) return; a.open = false; a.closed = true; render(); if (LIVE()) { try { await api('POST', `/api/ask/${a.token}/close`); } catch { toast('Non riesco a chiuderla'); } } },
  askDel: async e => { const t = e.dataset.t; ASK.list = ASK.list.filter(a => a.token !== t); render(); if (LIVE()) { try { await api('DELETE', '/api/ask/' + t); } catch {} } toast('Domanda eliminata'); },
  askFakeGo: e => { const a = askFind(e.dataset.t); if (!a) return; askFake(a); ASK.unseen = ASK.list.reduce((n, x) => n + x.unseen, 0); render(); },
  askPreview: e => { const a = askFind(e.dataset.t); if (!a) return; openSheet(() => `${shTop(a.who ? esc(a.who) + ' ti chiede un parere' : 'Ti chiedono un parere', 'Così la vede chi riceve il link')}<div class="gap16 akfriend"><h2 style="margin:0">${esc(a.q)}</h2>
    <div class="akpics ${a.kind === 'ab' ? 'two' : ''}">${a.pics.map((p, i) => `<div><img src="${esc(p)}" alt="" style="width:100%;border-radius:16px;display:block">${a.kind === 'ab' ? `<b>${i + 1}</b>` : ''}</div>`).join('')}</div>
    <div class="akvotes ${AKV[a.kind].length === 2 ? 'two' : ''}">${AKV[a.kind].map(([k, l]) => `<button class="btn" data-act="askPrevVote" data-t="${a.token}" data-v="${k}">${l}</button>`).join('')}</div>
    <p class="muted xs" style="margin:0">Nella pagina vera può anche scrivere un consiglio e il suo nome. Non serve l’app né un account.</p></div>`); },
  askPrevVote: e => { const a = askFind(e.dataset.t); if (!a) return; a.answers.unshift({v: e.dataset.v, c: '', n: '', at: Date.now()}); a.tally[e.dataset.v] = (a.tally[e.dataset.v] || 0) + 1; a.unseen++; ASK.unseen++; closeSheet(); toast('Risposta inviata: la trovi in Pareri ricevuti'); },
  usoRetry: () => { USO.err = ''; usoFetch(); render(); }, usoTab: e => { USO.tab = e.dataset.v; render(); },
  usoHide: async e => { const f = USO.data && USO.data.feedback.find(x => x.id === e.dataset.id); if (!f || !f.ref) return; f.hidden = !f.hidden; render(); toast(f.hidden ? 'Contenuto nascosto: il link non lo mostra più' : 'Contenuto di nuovo visibile'); if (LIVE()) { try { await api('POST', '/api/admin/ask/' + encodeURIComponent(f.ref) + '/hidden', {hidden: f.hidden}); } catch { f.hidden = !f.hidden; render(); toast('Non riesco a salvare'); } } },
  usoDone: async e => { const f = USO.data && USO.data.feedback.find(x => x.id === e.dataset.id); if (!f) return; f.done = !f.done; render(); if (LIVE()) { try { await api('POST', '/api/admin/feedback/' + encodeURIComponent(f.id) + '/done'); } catch { f.done = !f.done; render(); toast('Non riesco a salvare'); } } },
  fbOpen: () => { FB.type = 'problema'; FB.msg = ''; FB.mail = undefined; FB.tech = true; shFeedback(); },
  fbType: e => { FB.msg = val('#fbMsg'); FB.mail = val('#fbMail'); FB.tech = !!($('#fbTech') || {}).checked; FB.type = e.dataset.v; reSheet(); },
  fbSend: async e => { const msg = val('#fbMsg').trim(), mail = val('#fbMail').trim(); if (msg.length < 3) return toast('Scrivi il tuo messaggio');
    if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast('Controlla l’email');
    const body = {type: FB.type, msg, reply: mail, tech: ($('#fbTech') || {}).checked ? techInfo() : ''};
    if (!LIVE()) { closeSheet(); return toast('Grazie! Il messaggio è arrivato (prova)'); }
    e.disabled = true; try { await api('POST', '/api/feedback', body); closeSheet(); toast('Grazie! Ti rispondiamo il prima possibile'); } catch (err) { e.disabled = false; toast(err.message || 'Invio non riuscito: riprova'); } },
  rateApp: () => { const u = storeLink(); if (u) { window.open(u, '_blank', 'noopener'); return; } toast(LIVE() ? 'La recensione si lascia dall’app su App Store o Google Play' : 'Qui si aprirà la pagina dell’app su App Store o Google Play (prova)'); },
  scrim: (e, ev) => { if (ev.target !== e) return; if (BV && ['busy', 'list'].includes(BV.step)) return toast('Usa la X per uscire senza aggiungere'); closeSheet(); },
  obT: e => { const k = e.dataset.k, v = e.dataset.v; if (OB[k].includes(v)) OB[k] = OB[k].filter(x => x !== v); else if (OBMAX[k] && OB[k].length >= OBMAX[k]) return toast(`Al massimo ${OBMAX[k]}: prima togline uno`); else OB[k] = [...OB[k], v]; render(); },
  obOne: e => { obName(); OB[e.dataset.k] = e.dataset.v; render(); },
  obCol: e => { const c = e.dataset.v, no = l => l.filter(x => x !== c); if (OB.love.includes(c)) { OB.love = no(OB.love); OB.avoid = [...OB.avoid, c]; } else if (OB.avoid.includes(c)) OB.avoid = no(OB.avoid); else OB.love = [...OB.love, c]; render(); },
  obS: () => { OB.sample = !OB.sample; render(); },
  obMore: () => { OB.more = !OB.more; render(); },
  obPal: e => { const cs = OBPAL[Number(e.dataset.v)][1]; if (obPalOn(cs)) { const keep = OBPAL.filter(([, x]) => x !== cs && obPalOn(x)).flatMap(x => x[1]); OB.love = OB.love.filter(c => !cs.includes(c) || keep.includes(c)); } else { OB.love = [...new Set([...OB.love, ...cs])]; OB.avoid = OB.avoid.filter(c => !cs.includes(c)); } render(); },
  obSkip: () => { obName(); OB.step = obSteps().length - 1; OB.more = false; render(); window.scrollTo(0, 0); },
  obNext: () => { obName(); OB.more = false; OB.step++; render(); window.scrollTo(0, 0); },
  obBack: () => { obName(); OB.more = false; if (OB.step > 0) OB.step--; else OB.edit = false; render(); window.scrollTo(0, 0); },
  tasteEdit: () => { const p = S.profile, t = p.taste || {}; Object.assign(OB, {edit: true, step: 0, shown: '', more: false, form: p.form || 'f', styles: [...(p.styles || [])], occ: [...(p.occ || [])], fit: p.fit || 'Regolare', aim: [...(t.aim || [])], love: [...(t.love || [])], avoid: [...(t.avoid || [])], never: [...(t.never || [])], temp: t.temp || 'normale', acc: t.acc || '1', mk: t.mk || (p.makeup === false ? 'no' : ''), mkt: t.mkt || '10'}); closeSheet(); render(); window.scrollTo(0, 0); },
  obGo: async () => {
    if (OB.edit) { OB.edit = false; OB.step = 0; Object.assign(S.profile, {styles: OB.styles, occ: OB.occ, fit: OB.fit, taste: obTaste(), ...(OB.mk ? {makeup: OB.mk !== 'no'} : {})}); TODAY.ids = null; render(); window.scrollTo(0, 0); await saveProfile(); return toast('Fatto: i prossimi outfit seguono le tue risposte'); }
    obName(); OB.name = OB.name.trim();
    S.profile = {name: OB.name, form: OB.form || 'f', styles: OB.styles, occ: OB.occ, fit: OB.fit, taste: obTaste(), ...(OB.mk ? {makeup: OB.mk !== 'no'} : {}), weather: {temp: 15, cond: 'nuvoloso', city: '', auto: true}, created: new Date().toISOString()};
    const jobs = [saveProfile()];
    if (OB.sample) { const d = sampleData(); Object.assign(S, {items: d.items, outfits: d.outfits, plans: d.plans, wish: d.wish, goals: d.goals}); if (S.profile.makeup) { S.makeup = sampleMk(); S.makeup.forEach(m => jobs.push(put('b_' + m.id, m))); } d.goals.forEach(g => jobs.push(put('g_' + g.id, g)));
      d.items.forEach(i => jobs.push(put('i_' + i.id, i))); d.outfits.forEach(o => jobs.push(put('o_' + o.id, o))); d.wish.forEach(w => jobs.push(put('w_' + w.id, w))); Object.keys(d.plans).forEach(k => jobs.push(put('p_' + k, d.plans[k]))); }
    render(); await Promise.all(jobs);
  },
  cat: e => { UI.cat = e.dataset.v; UI.sub = ''; render(); }, sub: e => { UI.sub = e.dataset.v; render(); },
  lb: e => { UI.lb = e.dataset.v; render(); },
  monNow: () => { UI.month = today().slice(0, 7); render(); },
  mon: e => { const [y, m] = UI.month.split('-').map(Number); UI.month = ymd(new Date(y, m - 1 + Number(e.dataset.v), 1)).slice(0, 7); render(); },
  zoom: e => openZoom(e.dataset.id),
  armoAI: async () => {
    if (!isPrem()) return goPrem();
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
  armoSet: async e => { if (!isPrem()) return goPrem(); await setArmo(e.dataset.v, 'manuale'); AR.why = ''; render(); window.scrollTo(0, 0); toast('Armocromia: ' + ARMO[e.dataset.v].l); },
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
  pForm: async e => { S.profile.form = e.dataset.v; applyAccent(); render(); await saveProfile(); },
  memHide: async () => { S.profile.memHide = today(); render(); await saveProfile(); },
  memWear: e => { const ids = S.items.filter(i => (i.wears || []).includes(e.dataset.d) && !isDirty(i)).map(i => i.id); if (!ids.length) return toast('Quei capi sono da lavare'); TODAY.ids = ids; render(); window.scrollTo({top: 0, behavior: 'smooth'}); toast('Ecco il look di allora: segnalo se lo rimetti'); },
  momHide: async e => { const m = seasonMoment(); if (m && m.type === 'swap') { S.profile.swapDone = [...(S.profile.swapDone || []), m.k]; } else S.profile.momHide = e.dataset.k; render(); await saveProfile(); },
  momGo: e => { const m = seasonMoment(); if (!m) return; if (m.type === 'swap') shSwap(m); else shSuggest({occ: m.occ, style: m.st}); },
  swapChk: async e => { const k = e.dataset.k, id = e.dataset.id; S.profile.swapChk = S.profile.swapChk || {}; const l = S.profile.swapChk[k] || []; S.profile.swapChk[k] = l.includes(id) ? l.filter(x => x !== id) : [...l, id]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; await saveProfile(); },
  swapDone: async e => { S.profile.swapDone = [...(S.profile.swapDone || []), e.dataset.k]; closeSheet(); render(); toast('Cambio armadio fatto: buona nuova stagione!'); await saveProfile(); },
  recapShare: e => { const c = yearRecap(recapYear())[Number(e.dataset.k)]; shareStory({over: c.over, big: c.big, icon: c.big ? null : (c.icon || null), color: c.color, title: c.title, sub: c.sub}, `armadio-${recapYear()}-${Number(e.dataset.k) + 1}.png`); },
  bdayCard: () => shareStory({over: 'Oggi è il mio compleanno', icon: 'heart', color: '#EBC4B8', title: `Buon compleanno${uName() ? ', ' + uName() : ''}!`, sub: 'Oggi indosso il capo che amo di più.'}, 'armadio-compleanno.png'),
  iconStyle: async e => { const v = e.dataset.v; if (v !== 'soft' && !isPrem()) return goPrem('Le icone Vetro, Pixel e Adesivi sono nel Premium'); S.profile.icons = v; render(); await saveProfile(); },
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
  pAccent: async e => { const v = e.dataset.v; if (v === 'armo' && !isPrem()) return goPrem('Il tema “La mia armocromia” è nel Premium'); if (v !== 'armo' && !themeOk(v)) { const n = THEME_LV[v]; return toast(`Il tema ${(THEMES.find(t => t[0] === v) || ['', v])[1]} si sblocca al livello ${n} · ${LEVELS[n - 1][1]}: completa gli obiettivi per salire`); } if (v === 'armo' && !armo()) { toast('Prima scopri la tua armocromia'); return go('armocromia'); } S.profile.accent = v; applyAccent(); render(); await saveProfile(); },
  starterHide: async () => { S.profile.starterHide = true; await saveProfile(); render(); },
  cardSt: async e => { S.profile.cardStyle = e.dataset.v; SHARE.url = await storyCard({...SHARE.o, st: e.dataset.v}); reSheet(); await saveProfile(); },
  lvTheme: () => openSheet(() => `${shTop('Il tuo tema per sempre', 'Premio del livello 3')}<div class="gap16"><p class="muted" style="margin:0">Scegline uno: resterà tuo anche senza Premium. La scelta è definitiva.</p><div class="accents">${THEMES.filter(([k]) => k !== 'argilla' && k !== 'ardesia' && k !== 'oro').map(([k, l, a, g]) => `<button class="acc" data-act="lvThemePick" data-v="${k}"><span class="accp" style="background:${g}"><i style="background:${a}"></i><i></i><i></i></span><b>${l}</b></button>`).join('')}</div></div>`),
  lvThemePick: async e => { if (!hasLv(3) || ftOk()) return closeSheet(); S.profile.freeTheme = e.dataset.v; S.profile.accent = e.dataset.v; applyAccent(); closeSheet(); render(); toast('Tema ' + (THEMES.find(x => x[0] === e.dataset.v) || ['', ''])[1] + ' sbloccato per sempre'); await saveProfile(); },
  lvPrem: () => openSheet(() => `${shTop('1 giorno di Premium', 'Premio del livello 4')}<div class="gap16"><p class="muted" style="margin:0">Dal momento in cui lo attivi hai 24 ore di Premium. Non si può mettere in pausa: attivalo quando pensi di usare l’app.</p><button class="btn pri full" data-act="lvPremGo">Attiva ora</button><button class="btn full" data-act="close">Più tardi</button></div>`),
  lvPremGo: async () => { if (giftState() !== 'none') return closeSheet(); closeSheet(); if (await giftActivate()) { render(); toast('Premium attivo fino al ' + fmtWhen(giftEndAt())); } },
  prPlan: e => { PRV.plan = e.dataset.v; render(); },
  prBuy: async () => { if (PRV.busy) return; PRV.busy = true; render(); try { await premBuy(PRV.plan); } catch (e) { toast(e.message || 'Il pagamento non si apre: riprova'); } PRV.busy = false; render(); },
  prManage: async () => { try { await premManage(); } catch (e) { toast(e.message || 'Riprova tra poco'); } },
  incMonth: e => { INC.month = e.dataset.v; INC.data = null; INC.err = ''; render(); },
  incRetry: () => { INC.err = ''; render(); },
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
  shuffle: () => { TODAY.ids = remix(TODAY.ids, TODAY.occ, null, () => dressMe(TODAY.occ, W(), null, TODAY.style, TODAY.sea)); render(); },
  planToday: async () => { if (!TODAY.ids.length) return; await assignLook(today(), {items: TODAY.ids, occ: TODAY.occ, ...mkSaved(TODAY.ids, TODAY.occ, todayMk())}); render(); toast('Outfit di oggi pianificato'); },
  saveSug: async () => { if (!TODAY.ids.length) return; await saveRec('outfits', {id: uid(), name: styledName(TODAY.ids, TODAY.style), items: TODAY.ids, occ: TODAY.occ, style: TODAY.style, season: TODAY.sea || null, lookbook: '', ...mkSaved(TODAY.ids, TODAY.occ, todayMk()), created: new Date().toISOString()}); toast('Outfit salvato'); },
  weather: () => shWeather(),
  wCond: e => { SHEET.w.temp = val('#wT'); SHEET.w.city = val('#wC'); SHEET.w.cond = e.dataset.v; reSheet(); },
  wFind: async () => { const q = val('#wQ').trim(); if (!q) return; WS.busy = true; WS.q = q; reSheet(); try { const r = await api('GET', '/api/geo?q=' + encodeURIComponent(q)); WS.res = (r.places || []).map(p => ({name: p.name, label: [p.name, p.region, p.country].filter(Boolean).join(', '), lat: p.lat, lon: p.lon})); } catch { toast('Ricerca città non disponibile: riprova'); } WS.busy = false; reSheet(); const n = $('#wQ'); if (n) n.value = q; },
  wGeo: () => { if (!navigator.geolocation) return toast('Posizione non disponibile'); navigator.geolocation.getCurrentPosition(async p => { Object.assign(S.profile.weather, {loc: {lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'La tua posizione'}, city: '', auto: true, at: 0}); closeSheet(); render(); await refreshWx(true); toast('Meteo automatico attivo'); }, () => toast('Non ho il permesso di usare la posizione'), {timeout: 10000}); },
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
    const rec = {id: F.id || uid(), name: F.name.trim().slice(0, 60), cat: F.cat, sub: F.sub, color: F.color, seasons: F.seasons, brand: F.brand.trim().slice(0, 40), price: Number(F.price) || 0, bought: F.bought, second: F.second, photo: F.photo, groups: (F.groups || []).filter(ucat), tags: (F.tags || []).map(normTag).filter(Boolean).slice(0, 12), note: String(F.note || '').trim().slice(0, 300), washEvery: Math.max(0, Math.min(30, Math.round(Number(F.washEvery) || 0))) || null, dirty: old ? !!old.dirty : false, washed: old ? old.washed || null : null, ...(old && old.sale ? {sale: old.sale} : {}), ...(() => { let a = tNum(F.tmin), b = tNum(F.tmax); if (a != null && b != null && a > b) [a, b] = [b, a]; return {tmin: a, tmax: b}; })(), wears: old ? old.wears : [], created: old ? old.created : new Date().toISOString()};
    const fw = F.fromWish; await saveRec('items', rec); if (fw) await delRec('wish', fw);
    closeSheet(); render(); toast(old ? 'Modifiche salvate' : 'Aggiunto all\'armadio');
  },
  wearItem: async e => { const pr = wearPraise([e.dataset.id]); await markWorn([e.dataset.id]); after(); toast(pr || 'Segnato come indossato oggi'); },
  delItem: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return reSheet(); }
    await removeItem(id); closeSheet(); render(); toast('Capo eliminato'); },
  sell: e => shSell(e.dataset.id),
  slCond: e => { SL.cond = e.dataset.v; reSheet(); slLater(); },
  slAuto: () => { SL.txt = null; reSheet(); slLater(); },
  slCopy: async e => { const el = $('#' + e.dataset.k); let ok = false; try { await navigator.clipboard.writeText(el.value); ok = true; } catch { try { el.focus(); el.setSelectionRange(0, el.value.length); ok = document.execCommand('copy'); } catch {} } toast(ok ? 'Copiato' : 'Tieni premuto sul testo per copiarlo'); },
  slOn: async () => { SL.on = today(); TODAY.ids = null; await slSave(); SL.t = null; const id = SL.id; render(); shItem(id); toast('Segnato come in vendita'); },
  slOff: async () => { SL.on = null; TODAY.ids = null; await slSave(); SL.t = null; const id = SL.id; render(); shItem(id); toast('Non è più in vendita'); },
  slSold: () => { SL.got = SL.ask || ''; SL.sold = true; reSheet(); $('.sheet').scrollTop = 0; }, slBack: () => { SL.sold = false; reSheet(); },
  slDone: async e => { const i = itemById(SL.id); if (!i) return closeSheet(); e.disabled = true; clearTimeout(SL.t); SL.t = null; const got = Math.max(0, Number(SL.got) || 0);
    S.profile = S.profile || {}; S.profile.sold = [...(S.profile.sold || []), {name: i.name, sub: i.sub, color: i.color, price: got, on: today()}].slice(-300); await saveProfile();
    TODAY.ids = null; await removeItem(i.id); closeSheet(); render(); toast(got ? `Venduto: hai incassato ${money(got, 'EUR')}` : 'Venduto: il capo è uscito dall’armadio'); },
  styleWith: e => { closeSheet(); shSuggest({lock: e.dataset.id}); },
  outfit: e => shOutfit(e.dataset.id), maker: () => shMaker(null), editOutfit: e => shMaker(S.outfits.find(o => o.id === e.dataset.id)),
  pick: e => { const id = e.dataset.id; MK.items = MK.items.includes(id) ? MK.items.filter(x => x !== id) : [...MK.items, id]; const y = $('.sheet').scrollTop; reSheet(); $('.sheet').scrollTop = y; },
  mkCat: e => { MK.cat = e.dataset.v; reSheet(); }, mkOcc: e => { MK.occ = e.dataset.v; if (MK.mk && !MK.mk.man && !MK.mk.none) MK.mk = null; mkForm(); },
  cpClose: () => closeComposer(),
  cpLay: e => { CP.lay = Number(e.dataset.v); if (CP.lay === 4 && !CP.layers) { CP.layers = 1; const taken = new Set(Object.values(CP.sel)), l = cpList('top2').filter(i => !taken.has(i.id) && slot(i.sub) === 'top'), pref = l.filter(i => LAYER_PREF.includes(i.sub)); CP.sel.top2 = ((pref.length ? pref : l)[0] || {}).id || null; } cpRows().forEach(r => { if (!CP.sel[r] && !CROWS[r].opt) { const l = cpList(r); if (l.length) CP.sel[r] = l[0].id; } }); drawComposer(); },
  cpLayer: () => { CP.layers = Math.min(2, (CP.layers || 0) + 1); const r = CP.layers === 2 ? 'top3' : 'top2', taken = new Set(Object.values(CP.sel)); const l = cpList(r).filter(i => !taken.has(i.id)), pref = l.filter(i => LAYER_PREF.includes(i.sub)); const pick = (pref.length ? pref : l)[0]; CP.sel[r] = pick ? pick.id : null; drawComposer(); },
  cpLayerDel: () => { if (CP.layers === 2) { CP.sel.top3 = null; } else { CP.sel.top2 = null; } CP.layers = Math.max(0, (CP.layers || 0) - 1); drawComposer(); },
  cpAcc: () => { CP.acc = !CP.acc; drawComposer(); },
  cpFilter: () => { CP.fopen = !CP.fopen; drawComposer(); },
  cpSea: e => { CP.f.sea = e.dataset.v; drawComposer(); }, cpCat: e => { CP.f.cat = e.dataset.v; drawComposer(); }, cpClean: () => { CP.f.clean = !CP.f.clean; drawComposer(); },
  cpPin: e => { const r = e.dataset.r, it = e.closest('.cpit'); if (CP.sel[r] !== it.dataset.id) { CP.sel[r] = it.dataset.id; cpScrollTo(r, CP.sel[r]); CP.pin[r] = true; } else CP.pin[r] = !CP.pin[r]; e.closest('.cpcar').querySelectorAll('.cppin').forEach(b => b.classList.toggle('on', CP.pin[r] && b === e)); },
  cpTap: e => { const r = e.dataset.r, id = e.dataset.id; if (CP.sel[r] === id) openZoom(id); else { CP.sel[r] = id; cpScrollTo(r, id); drawCpMk(); } },
  cpDice: e => { const mk = mkShown(cpIds(), CP.occ, cpMk()); cpShuffle(); CP.mk = null; mkNext(cpIds(), CP.occ, mk); drawCpMk(); const d = $('#composer .cp-mix .icon'); if (d) { d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll'); } },
  cpSave: () => { const ids = cpIds(); if (!ids.length) return toast('Scegli almeno un capo'); const {o, date} = CP, mk = cpMk(); closeComposer(); MKO = ''; shMakerDetails(o, date, ids, mk); },
  mkBack: () => { const keep = {mk: MK.mk, occ: MK.occ}; const o = MK.id ? {...(S.outfits.find(x => x.id === MK.id) || {}), items: MK.items} : {items: MK.items}; const d = MK.date; closeSheet(); openComposer(o.id ? o : null, d); if (!o.id) { CP.sel = {}; const used = new Set(); for (const r of Object.keys(CROWS)) { const it = MK.items.map(itemById).filter(Boolean).find(i => CROWS[r].f(i) && !used.has(i.id)); if (it) { CP.sel[r] = it.id; used.add(it.id); } } } Object.assign(CP, keep); if (CP.mk) CP.mk = {...CP.mk, k: cpIds().join()}; drawComposer(); },
  saveOutfit: async () => { const rec = {id: MK.id || uid(), name: MK.name.trim() || outfitName(MK.items), items: MK.items, occ: MK.occ, lookbook: MK.lookbook.trim().slice(0, 30), created: MK.created || new Date().toISOString(), ...(MK.style ? {style: MK.style} : {}), ...(MK.season ? {season: MK.season} : {}), ...mkSaved(MK.items, MK.occ, MK.mk)};
    await saveRec('outfits', rec); if (MK.date) await assignLook(MK.date, {outfit: rec.id});
    closeSheet(); render(); toast(MK.date ? 'Outfit salvato e pianificato' : 'Outfit salvato'); },
  planOutfit: async e => { const d = val('#odate'); if (!d) return; await assignLook(d, {outfit: e.dataset.id}); closeSheet(); render(); toast('Pianificato per ' + fmtDay(d, {day: 'numeric', month: 'long'})); },
  wearOutfit: async e => { const o = S.outfits.find(x => x.id === e.dataset.id), pr = wearPraise(o.items); await markWorn(o.items); await assignLook(today(), {outfit: o.id, worn: true}); closeSheet(); render(); toast(pr || 'Buona giornata!'); },
  delOutfit: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return reSheet(); } await delRec('outfits', id); closeSheet(); render(); toast('Outfit eliminato'); },
  dressMe: () => shSuggest({}), stylist: () => shSuggest({ai: true}),
  sgOcc: e => { SG.occ = e.dataset.v; if (!SG.ai || !aiOn()) SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); reSheet(); },
  sgSea: e => { SG.sea = e.dataset.v; if (!SG.ai || !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); SG.why = ''; SG.name = ''; } reSheet(); },
  sgStyle: e => { SG.style = e.dataset.v; if (!SG.ai || !aiOn()) { SG.ids = dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea); SG.why = ''; SG.name = ''; } reSheet(); },
  adPrivacy: async () => { const Ad = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
    /* modulo di consenso di Google (UMP): si riapre da qui per cambiare la scelta sugli annunci personalizzati */
    if (Ad && Ad.showPrivacyOptionsForm) { try { await Ad.showPrivacyOptionsForm(); } catch { toast('Non riesco ad aprire le preferenze ora: riprova più tardi'); } }
    else toast('Le preferenze sulla pubblicità si gestiscono nell’app per iPhone e Android'); },
  adPrem: () => { closeSheet(); goPrem(''); },
  adWatch: async () => { const a = SG && SG.ads; if (!a || !a.eligible) return;
    const Ad = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
    if (a.mode === 'admob' && Ad && a.adUnit) {
      /* app degli store: la ricompensa la dà il server quando Google conferma il video (verifica lato server) */
      try { await Ad.prepareRewardVideoAd({adId: a.adUnit, ssv: {userId: a.userId}}); await Ad.showRewardVideoAd(); } catch { return toast('Il video non è disponibile ora: riprova più tardi'); }
      for (let k = 0; k < 6 && !(SG && SG.quota && SG.quota.left > 0); k++) { await new Promise(r => setTimeout(r, 1500)); await adRefresh(); }
    } else if (a.mode === 'prova') {
      if (!(await adPlay())) return toast('Video interrotto: nessuna ricompensa');
      try { await api('POST', '/api/ads/dev-grant'); } catch (e) { return toast(e.message); }
      await adRefresh();
    } else return toast('I video con ricompensa arriveranno con l’app negli store');
    if (SG && SG.quota && SG.quota.left > 0) toast('Hai una creazione in più: tocca “Proponi un outfit”'); },
  sgShuffle: () => { SG.ids = remix(SG.ids, SG.occ, sgMk(), () => dressMe(SG.occ, wxSG(), itemById(SG.lock), SG.style, SG.sea)); SG.why = ''; SG.name = ''; mkForm(); },
  sgAsk: () => stylistAsk(),
  sgSave: async () => { await saveRec('outfits', {id: uid(), name: SG.name || styledName(SG.ids, SG.style), items: SG.ids, occ: SG.occ, style: SG.style, season: SG.sea || null, lookbook: '', ...mkSaved(SG.ids, SG.occ, sgMk()), ai: !!(SG.ai && aiOn()), created: new Date().toISOString()}); toast('Outfit salvato'); },
  sgPlan: async () => { const d = SG.date || today(); await assignLook(d, {items: SG.ids, occ: SG.occ, ...mkSaved(SG.ids, SG.occ, sgMk())}); closeSheet(); render(); toast('Pianificato'); },
  mic: () => { if (!dict) return; if (dictOn && dictRec) { dictRec.stop(); return; }
    dictRec = new SR(); dictRec.lang = LOC; dictRec.interimResults = false;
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
  pT: async e => { const p = S.profile, k = e.dataset.k, v = e.dataset.v; p[k] = (p[k] || []).includes(v) ? p[k].filter(x => x !== v) : [...(p[k] || []), v]; render(); reSheet(); await saveProfile(); },
  pF: async e => { S.profile.fit = e.dataset.v; render(); reSheet(); await saveProfile(); },
  logout: async () => { try { await api('POST', '/api/auth/logout'); } catch {} try { localStorage.removeItem(CKEY()); localStorage.removeItem(QKEY()); localStorage.removeItem('armadio_user'); } catch {} location.href = '/'; },
  delAcc: () => openSheet(() => `${shTop('Eliminare l\'account?')}<p>Account, capi, outfit e tutti i dati verranno cancellati per sempre.</p>${USER.social ? `<label class="fbck" style="margin-top:12px"><input type="checkbox" id="delOk"><span>Ho capito: elimina il mio account e tutti i dati</span></label><p class="muted xs" style="margin:6px 0 0">Sei entrato con Apple o Google: non serve la password.</p>` : '<label class="f" style="margin-top:12px"><span>Conferma con la password</span><input type="password" id="delPw" autocomplete="current-password"></label>'}<div class="row" style="margin-top:16px"><button class="btn danger" data-act="delAccGo">${ic('trash')}Elimina definitivamente</button><button class="btn" data-act="close">Annulla</button></div>`),
  delAccGo: async () => { try { if (USER.social && !($('#delOk') || {}).checked) return toast('Spunta la conferma per eliminare l’account'); await api('DELETE', '/api/auth/account', USER.social ? {confirm: true} : {password: val('#delPw')}); try { localStorage.removeItem(CKEY()); localStorage.removeItem(QKEY()); localStorage.removeItem('armadio_user'); } catch {} location.href = '/'; } catch (e) { toast(e.message || 'Eliminazione non riuscita'); } },
  wipe: () => openSheet(() => `${shTop('Svuotare l\'armadio?')}<p>Capi, trucchi, outfit, agenda, wishlist, viaggi e obiettivi verranno cancellati. L'account resta. Non si può annullare.</p><div class="row" style="margin-top:16px"><button class="btn danger" data-act="wipeGo">${ic('trash')}Sì, elimina tutto</button><button class="btn" data-act="close">Annulla</button></div>`),
  wipeGo: async () => { try { await api('DELETE', '/api/docs'); } catch { return toast('Non riesco a svuotare: riprova'); }
    Object.assign(S, {items: [], outfits: [], plans: {}, wish: [], trips: [], goals: [], makeup: [], recs: null, profile: null}); Object.assign(OB, {step: 0, shown: '', edit: false}); closeSheet(); render(); window.scrollTo(0, 0); },
  wishForm: () => shWish(), wishEdit: e => shWish(S.wish.find(x => x.id === e.dataset.id)), wPhotoDel: () => { WF.photo = null; mkForm(); }, wCol: e => { WF.color = e.dataset.v; reSheet(); },
  wKind: e => { WF.beauty = !!e.dataset.v; mkForm(); }, wShade: e => { WF.shade = e.dataset.v; mkForm(); },
  wishSave: async () => { const b = WF.beauty, name = WF.name.trim() || (b ? mkName({type: WF.type, shade: MK_TYPES[WF.type].noShade ? '' : WF.shade}) : ''); if (!name) return toast('Scrivi cosa desideri');
    const old = WF.id && S.wish.find(x => x.id === WF.id), link = wLink(WF.link); if (WF.link.trim() && !link) return toast('Il link deve iniziare con https://');
    await saveRec('wish', {id: old ? old.id : uid(), name: name.slice(0, 60), ...(b ? {beauty: true, type: WF.type, shade: MK_TYPES[WF.type].noShade ? '' : WF.shade} : {sub: WF.sub, color: WF.color}), price: Number(WF.price) || 0, link, note: old ? old.note || '' : '', ...(WF.photo ? {photo: WF.photo} : {}), created: old ? old.created : today()}); if (old) toast('Modifiche salvate'); closeSheet(); render(); },
  wishDel: async e => { await delRec('wish', e.dataset.id); render(); },
  wishBuy: e => { const w = S.wish.find(x => x.id === e.dataset.id); if (w.beauty) { shMk(); Object.assign(MF, {type: w.type, shade: w.shade, name: w.name === mkName({type: w.type, shade: w.shade}) ? '' : w.name.slice(0, 40), price: w.price || '', photo: w.photo || null, fromWish: w.id}); return reSheet(); } shForm(null, w.id); Object.assign(F, {name: w.name, sub: w.sub, cat: catOf(w.sub), color: w.color, price: w.price || '', photo: w.photo || null}); reSheet(); },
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
    t.items = packList(t); if (beautyOn() && S.makeup.length) t.mk = packMk(t); await saveRec('trips', t); UI.trip = t.id; closeSheet(); render(); },
  pack: async e => { const t = S.trips.find(x => x.id === UI.trip), k = e.dataset.k; t.packed[k] = !t.packed[k]; render(); await saveRec('trips', t); vSaved(); },
  ess: async e => { const t = S.trips.find(x => x.id === UI.trip), e2 = t.ess[Number(e.dataset.k)]; e2.done = !e2.done; render(); await saveRec('trips', t); vSaved(); },
  essAdd: async () => { const v = val('#essIn').trim(); if (!v) return; const t = S.trips.find(x => x.id === UI.trip); t.ess.push({t: v.slice(0, 50), done: false}); render(); await saveRec('trips', t); vSaved(); },
  tripRegen: async () => { const t = S.trips.find(x => x.id === UI.trip); t.items = packList(t); t.packed = Object.fromEntries(Object.entries(t.packed).filter(([k]) => k.startsWith('b_'))); render(); await saveRec('trips', t); vSaved(); },
  tripMk: async () => { const t = S.trips.find(x => x.id === UI.trip); t.mk = packMk(t); MKO = ''; render(); await saveRec('trips', t); vSaved(); },
  tripMkTog: async e => { const t = S.trips.find(x => x.id === UI.trip), id = e.dataset.id; t.mk = (t.mk || []).includes(id) ? t.mk.filter(x => x !== id) : [...(t.mk || []), id]; render(); await saveRec('trips', t); vSaved(); },
  tripDel: async () => { await delRec('trips', UI.trip); UI.trip = null; render(); },
  consGo: async () => { if (!isPrem()) return goPrem('Il consulente di stile è nel Premium');
    const out = $('#consOut'); out.hidden = false; out.textContent = 'Sto guardando la foto…';
    const q = val('#consQ').trim();
    try { const r = await api('POST', '/api/ai/consult', {image: CONS.data, question: q || undefined}); CONS.out = r.text; out.textContent = CONS.out; }
    catch (e) { out.textContent = ''; out.hidden = true; aiErr(e); }
  },
  rdOpen: e => shReady(e.dataset.d),
  rdFromDay: async () => { const d = DAY, n = val('#dNote').trim(); if (S.plans[d] && n !== (S.plans[d].note || '')) { S.plans[d].note = n; await savePlan(d); render(); } shReady(d); },
  rdHide: async e => { const d = e.dataset.d, p = rdSet(d, {off: true}); render(); toast('Lo ritrovi in Agenda, toccando il giorno'); await p; },
  rdLook: e => { closeSheet(); shDay(e.dataset.d); },
  rdTick: async e => { const done = {...(rdEv(RD).done || {})}, k = e.dataset.k; done[k] = !done[k]; const p = rdSet(RD, {done}); mkForm(); await p; },
  rdMin: async e => { const k = e.dataset.k, def = READY_STEPS.find(s => s[0] === k)[2], m = rdMins(); S.profile.prep = {...(S.profile.prep || {}), [k]: Math.max(0, Math.min(240, Number(m[k] ?? def) + Number(e.dataset.v)))}; mkForm(); render(); await saveProfile(); },
  rdSwap: async e => { const {d, id, alt} = e.dataset; for (const l of looksOf(d)) { const m = rdMk(d, l); if (m && m.items.includes(id)) l.mk = {items: m.items.map(x => x === id ? alt : x), why: ''}; } const p = savePlan(d); after(); await p; toast('Trucco aggiornato per quel giorno'); },
  rdWish: async e => { const m = mkById(e.dataset.id), name = mkName(m); if (S.wish.some(w => w.beauty && w.type === m.type && w.shade === m.shade)) return toast('È già nella tua wishlist'); await saveRec('wish', {id: uid(), name: name.slice(0, 60), beauty: true, type: m.type, shade: m.shade || '', price: Number(m.price) || 0, link: '', note: '', created: today()}); after(); toast('Aggiunto alla wishlist'); },
  batch: e => shBatch(e.dataset.v),
  bvStop: () => { const f = BV.from; shBatch(f); },
  bvTog: e => { const it = BV.items[e.dataset.n]; it.on = !it.on; mkForm(); },
  bvRot: async e => { const B = BV, it = B.items[e.dataset.n]; if (!it || !it.f) return; it.f = await rotateFrame(it.f, 90); it.box = null; it.full = true; it.cut = false; it.cutTried = null; it.photo = await cropFrame(it.f, null); if (BV === B) { mkForm(); bvAutoCut(B); } },
  bvCrop: async e => { const B = BV, it = B.items[e.dataset.n]; it.full = !it.full; it.cut = false; it.photo = await cropFrame(it.f, it.full ? null : it.box); if (BV === B) { mkForm(); bvAutoCut(B); } },
  bvSave: () => bvSave(),
  mkNew: () => shMk(), mkOpen: e => shMkItem(e.dataset.id), mkEdit: e => shMk(mkById(e.dataset.id)),
  mkMore: e => { const d = e.dataset, ids = d.k.split(','), r = mkNext(ids, d.o || undefined, {items: d.m.split(',')}); return r ? mkStore(d.src, ids, {items: r.ids, why: r.why}) : null; },
  mkChoose: e => { MKO = MKO === e.dataset.src ? '' : e.dataset.src; MKPZ = ''; mkRedraw(); },
  mkPickZone: e => { MKPZ = e.dataset.v; mkRedraw(); },
  mkTog: e => { const d = e.dataset, cur = d.m ? d.m.split(',') : [], items = cur.includes(d.id) ? cur.filter(x => x !== d.id) : [...cur, d.id]; return mkStore(d.src, d.k.split(','), items.length ? {items, why: '', man: true} : {items: [], none: true}); },
  mkNone: e => { const d = e.dataset; MKO = ''; return mkStore(d.src, d.k.split(','), {items: [], none: true}); },
  mkZone: e => { MKZ = e.dataset.v; render(); },
  mkType: e => { const k = MF.type = e.dataset.v; if (k === 'mascara' || k === 'eyeliner') MF.shade = 'nero'; else if (!MK_TYPES[k].noShade && (!MK_SHADES[MF.shade] || MF.shade === 'nero')) MF.shade = 'nuderosa'; mkForm(); },
  mkShade: e => { MF.shade = e.dataset.v; mkForm(); },
  mkFin: e => { MF.fin = MF.fin === e.dataset.v ? '' : e.dataset.v; mkForm(); },
  mkPao: e => { MF.pao = String(MF.pao) === e.dataset.v ? '' : Number(e.dataset.v); mkForm(); },
  mkSave: async () => { const T = MK_TYPES[MF.type], old = MF.id && mkById(MF.id), t = v => String(v || '').trim();
    const rec = {id: MF.id || uid(), type: MF.type, shade: T.noShade ? '' : MF.shade, code: t(MF.code).slice(0, 30), name: t(MF.name).slice(0, 40), brand: t(MF.brand).slice(0, 40), fin: MF.fin || '', photo: MF.photo || null, opened: MF.opened || '', pao: Number(MF.pao) || 0, price: Math.max(0, Number(MF.price) || 0), done: old ? !!old.done : false, created: old ? old.created : new Date().toISOString()};
    const fw = MF.fromWish; closeSheet(); const p = saveRec('makeup', rec); render(); await p; if (fw) { await delRec('wish', fw); render(); } toast(old ? 'Modifiche salvate' : 'Aggiunto ai trucchi'); },
  mkDel: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return mkForm(); } closeSheet(); const p = delRec('makeup', id); render(); await p; toast('Trucco eliminato'); },
  mkDone: async e => { const m = {...mkById(e.dataset.id), done: true}; closeSheet(); const p = saveRec('makeup', m); render(); await p; toast('Segnato come finito'); },
  mkRebuy: async e => { const m = {...mkById(e.dataset.id), done: false, opened: ''}; const p = saveRec('makeup', m); render(); await p; toast('Di nuovo nel beauty case'); },
  mkToggle: async () => { S.profile.makeup = !beautyOn(); render(); await saveProfile(); },
  assist: () => { AS.ren = false; shAssist(); },
  asRen: () => { AS.ren = !AS.ren; reSheet(); if (AS.ren) { const i = $('#botIn'); i.focus(); i.select(); } },
  asRenSave: async () => { const v = botClean(val('#botIn')); if (!v) { toast('Scrivi un nome'); return $('#botIn').focus(); } AS.ren = false; S.profile.botName = v === BOT ? '' : v; reSheet(); render(); await saveProfile(); toast('Da ora mi chiamo ' + v); },
  asRenReset: async () => { AS.ren = false; S.profile.botName = ''; reSheet(); render(); await saveProfile(); toast('Sono di nuovo ' + BOT); },
  asTip: e => { const t = asGuide().find(x => x.id === e.dataset.v); if (!t || AS.busy) return; AS.msgs.push({me: true, t: t.q}, {t: t.a, acts: t.acts}); asDraw(); },
  asSend: () => asAsk(val('#asq')),
  asGo: e => { const k = e.dataset.v; if (!Object.hasOwn(ASSIST_ACTS, k)) return; AS.open = false; closeSheet(); if (ASGO[k]) ASGO[k](); else go(k); },
  szG: e => { SZ.g = e.dataset.v; render(); },
  szStep: e => { const k = e.dataset.k, [, , a, b, st] = SZR[k]; szSet(k, Math.max(a, Math.min(b, Math.round((SZ[k] + Number(e.dataset.v) * st) * 10) / 10)), true); },
  rec: e => shRec(e.dataset.k),

  recWish: async e => { const r = RX[e.dataset.k]; if (!r || wished(r)) return toast('È già nella tua wishlist'); await saveRec('wish', {id: uid(), name: r.name, sub: r.sub, color: r.color, price: 0, link: '', note: r.why || '', created: today()}); render(); reSheet(); toast('Aggiunto alla wishlist'); },
  recHide: async e => { const k = e.dataset.k; S.profile.hiddenRecs = [...hidden(), k].slice(-200); closeSheet(); render(); await saveProfile(); toast('Ok, non te lo propongo più'); },
  gForm: e => shGoal(e && e.dataset && e.dataset.v), gType: e => { GF.type = e.dataset.v; GF.target = ''; GF.days = ''; reSheet(); },
  gSave: async () => { if (GF.type === 'custom' && !GF.text.trim()) return toast('Scrivi il tuo obiettivo'); await addGoal(GF.type, GF.target, GF.days, GF.text); closeSheet(); go('obiettivi'); toast('Obiettivo iniziato'); },
  gQuick: async e => { await addGoal(e.dataset.v); render(); toast('Obiettivo iniziato'); },
  gInc: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.count = (g.count || 0) + 1; render(); await saveRec('goals', g); checkGoals(); },
  gDec: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.count = Math.max(0, (g.count || 0) - 1); render(); await saveRec('goals', g); },
  gRestart: async e => { const g = S.goals.find(x => x.id === e.dataset.id); Object.assign(g, {start: today(), createdAt: new Date().toISOString(), count: 0, doneAt: null}); render(); await saveRec('goals', g); },
  gArch: async e => { const g = S.goals.find(x => x.id === e.dataset.id); g.archived = true; render(); await saveRec('goals', g); },
  gDel: async e => { const id = e.dataset.id; if (DELC !== id) { DELC = id; return render(); } DELC = null; const g = (S.goals || []).find(x => x.id === id);
    if (g && g.auto && !g.archived && S.profile) { S.profile.gSkip = {...(S.profile.gSkip || {}), [g.type]: addDays(today(), 30)}; await saveProfile(); }
    await delRec('goals', id); render(); }
};

document.addEventListener('click', ev => { const e = ev.target.closest('[data-act]'); if (!e || !A[e.dataset.act]) return; if (e.dataset.act === 'scrim') return A.scrim(e, ev); ev.preventDefault(); A[e.dataset.act](e, ev); try { trackAct(e); } catch {} });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && SHEET) closeSheet(); if (ev.key === 'Enter' && ev.target.id === 'essIn') A.essAdd(); if (ev.key === 'Enter' && ev.target.id === 'asq' && !ev.isComposing) A.asSend(); if (ev.key === 'Enter' && ev.target.id === 'botIn' && !ev.isComposing) A.asRenSave(); });
let qT;
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if ((d.in === 'bdD' || d.in === 'bdM') && S.profile) { const D = $('[data-in=bdD]').value, M = $('[data-in=bdM]').value; S.profile.bday = D && M ? M + '-' + D : ''; saveProfile(); return; }
  if (d.ce && CE) CE[d.ce] = Number(t.value);
  else if (d.as) AS.txt = t.value;
  else if (d.rd === 'out' && RD) { const v = t.value; clearTimeout(qT); const dd = RD, p = S.plans[dd]; if (!p) return; p.ev = {...(p.ev || {}), out: v}; const e = $('#rdtl'); if (e) e.innerHTML = rdTimes(dd, ready(dd)); qT = setTimeout(() => { savePlan(dd); if (RD === dd && SHEET && $('#rdOut') && document.activeElement !== $('#rdOut')) mkForm(); }, 600); }
  else if (d.bv && BV) { const [n, k] = d.bv.split(':'), it = BV.items[n]; it[k] = t.value; if (k === 'kind' && bvMk(it) && !MK_SHADES[it.shade]) it.shade = 'nuderosa'; if (k === 'kind' && !bvMk(it) && !HEX[it.color]) it.color = 'nero'; if (t.tagName === 'SELECT') mkForm(); }
  else if (d.sl && SL) { SL[d.sl] = t.value; if (d.sl === 'got') return; if (d.sl === 'txt') { const b = $('#slAuto'); if (b) b.hidden = false; } else if (d.sl !== 'ask') slSync(); slLater(); }
  else if (d.mf && MF) { MF[d.mf] = t.value; if (d.mf === 'opened') mkHint(); }
  else if (d.f && F) F[d.f] = t.value;
  else if (d.mk && MK) MK[d.mk] = t.value;
  else if (d.w && WF) { WF[d.w] = t.value; if (d.w === 'type') mkForm(); }
  else if (d.sg && SG) SG[d.sg] = t.value;
  else if (d.g && GF) GF[d.g] = t.value;
  else if (d.in === 'oq') { UI.oq = t.value; clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; render(); const n = $('#oq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 180); }
  else if (d.in === 'q') { UI.q = t.value; clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }, 180); }
  else if (d.in === 'sort') { UI.sort = t.value; render(); }
  else if (d.in === 'pmotto') { S.profile.motto = t.value.slice(0, 60); clearTimeout(qT); qT = setTimeout(saveProfile, 600); }
  else if (d.in === 'pbot') { S.profile.botName = botClean(t.value); $('#asfab span').textContent = askBot(); clearTimeout(qT); qT = setTimeout(saveProfile, 600); }
  else if (d.in === 'pname') { S.profile.name = t.value.slice(0, 40); clearTimeout(qT); qT = setTimeout(saveProfile, 600); }
  else if (/^sz/.test(d.in || '')) szSet(d.in[2], Number(t.value) || 0);
});
document.addEventListener('change', async ev => {
  const t = ev.target; if (!t.dataset.file || !t.files[0]) return;
  const file = t.files[0];
  try {
    if (t.dataset.file === 'bvideo' || t.dataset.file === 'bphotos') { const v = t.dataset.file === 'bvideo', l = [...t.files]; if (!v && l.length > 15) toast('Uso le prime 15 foto'); await bvStart(l, v); }
    else if (t.dataset.file === 'item') { const small = await resize(file, 420, .72); F.photo = small.data; F.src = (await resize(file, 1000, .9)).data; F.cut = false; F.cutFail = false; F.orig = null; F.before = null; reSheet(); if (aiOn()) analyze((await resize(file, 768, .8)).data); }
    else if (t.dataset.file === 'avatar') { try { const ph = await squareImg(file); S.profile.av = {...avOf(), type: 'photo', photo: ph}; render(); await saveProfile(); toast('Foto profilo aggiornata'); } catch { toast('Non riesco a leggere questa immagine'); } }
    else if (t.dataset.file === 'makeup') { const f = MF; f.photo = (await resize(file, 360, .72)).data; if (MF !== f) return; mkForm(); if (aiOn()) mkAnalyze((await resize(file, 768, .8)).data); }
    else if (t.dataset.file === 'wish') { const f = WF, ph = (await resize(file, 480, .74)).data; if (WF !== f) return; f.photo = ph; mkForm(); }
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
const dayArt = d => { const n = parse(d).getDate(), mo = parse(d).toLocaleDateString(LOC, {month: 'long'}); return n === 1 ? `Il 1° ${mo}` : n === 8 || n === 11 ? `L’${n} ${mo}` : `Il ${n} ${mo}`; };
function memoryCard() { const m = memoryOfDay(); if (!m) return ''; const its = m.ids.map(itemById).filter(Boolean);
  return `<div class="card memo"><div class="memh"><span class="mempill">${ic('cal')}Ricordi · ${m.lab}</span><button class="btn ghost" style="min-height:0;padding:2px 4px;font-size:13px" data-act="memHide">Nascondi</button></div>
  <div><h3>${dayArt(m.d)} indossavi</h3><p class="muted sm memn">${esc(its.map(i => i.name).slice(0, 3).join(' · '))}</p></div>
  <div class="memrow">${its.slice(0, 4).map(i => `<button class="mini" data-act="item" data-id="${i.id}" title="${esc(i.name)}" aria-label="${esc(i.name)}">${pic(i)}</button>`).join('')}</div>
  <button class="btn pri memgo" data-act="memWear" data-d="${m.d}">${ic('shuffle')}Rimettilo oggi</button></div>`; }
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
  const y = recapYear(), C = yearRecap(y), Y = String(y);
  if (!C) return `<div class="stack">${backBtn('oggi')}<section class="yhero"><span class="yy" aria-hidden="true">${y}</span><p class="over">Il riepilogo</p><h1>Il tuo ${y} nell’armadio</h1></section>
  <div class="mkempty">${cic('year', 60)}<h3>Ancora niente da raccontare</h3><p class="muted sm">Segna cosa indossi: a fine anno qui trovi il tuo riepilogo, con il capo e il colore dell’anno.</p><button class="btn pri" data-act="go" data-to="armadio">${ic('hanger')}Vai all’armadio</button></div></div>`;
  const worn = S.items.filter(i => (i.wears || []).some(d => d.slice(0, 4) === Y)).length, lv = levelInfo();
  return `<div class="stack">${backBtn('oggi')}
  <section class="yhero"><span class="yy" aria-hidden="true">${y}</span><p class="over">Il riepilogo</p><h1>Il tuo ${y} nell’armadio</h1>
    <div class="ykpi"><span><b>${esc(C[0].big)}</b><small>giorni vestiti</small></span><span><b>${worn}</b><small>capi indossati</small></span><span><b>${lv.n}</b><small>livello · ${esc(lv.name)}</small></span></div></section>
  <div class="row between"><p class="over" style="margin:0">Le tue card · ${C.length}</p><span class="muted xs yhint">Scorri ${ic('right')}</span></div>
  <div class="recap">${C.map((c, k) => `<div class="rc9" style="--rc:${c.color}"><div class="row between" style="flex-wrap:nowrap"><span class="over">${esc(c.over)}</span><em class="rcn">${k + 1}/${C.length}</em></div>${c.big ? `<b class="rbig">${esc(c.big)}</b>` : c.item ? `<span class="rpic">${pic(itemById(c.item))}</span>` : c.outfit ? `<span class="rpic">${collage((S.outfits.find(o => o.id === c.outfit) || {}).items || [])}</span>` : c.icon ? `<span class="ricon">${ic(c.icon)}</span>` : `<span class="rdot"></span>`}<h3>${esc(c.title)}</h3><p>${esc(c.sub)}</p><button class="btn" data-act="recapShare" data-k="${k}">${ic('share')}Condividi</button></div>`).join('')}</div>
  <p class="muted xs" style="text-align:center;margin:0">Le card si aggiornano ogni volta che segni cosa indossi, fino a fine anno.</p></div>`;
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
/* temi di colore sbloccati a ogni livello (vedi THEME_LV) */
const LVTH = [[3, '7 nuovi temi di colore']];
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
  <button class="btn pri full" data-act="go" data-to="premium">Scopri il Premium</button><button class="btn full" data-act="close">Più tardi</button></div>`);
}
setInterval(() => { const el = document.getElementById('pgLeft'); if (el) { if (giftState() === 'active') el.textContent = giftLeftTxt(); else render(); } }, 30000);
const fmtWhen = t => new Date(t).toLocaleString(LOC, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
function checkLevel() {
  if (!S.profile) return;
  const n = levelInfo().n, was = S.profile.lvMax || 1; if (n <= was) return;
  S.profile.lvMax = n; saveProfile();
  const u = [...LVU, ...LVTH.map(([k, t]) => [k, t, 'Salvia, Cipria, Notte, Lavanda, Oliva, Ottanio e Bordeaux: li trovi in Personalizza profilo'])].filter(x => x[0] > was && x[0] <= n).sort((p, q) => p[0] - q[0]); if (!u.length) return;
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
  const thRow = ([n, t]) => { const ok = hasLv(n), sw = Object.keys(THEME_LV).filter(k => THEME_LV[k] === n && k !== 'oro').map(k => (THEMES.find(x => x[0] === k) || [])[2]);
    return `<div class="li${ok ? '' : ' lk'}"><span class="lvri lvth" style="background:linear-gradient(135deg,${sw.join(',')})">${ic('drop')}${ok ? `<i class="ok">${ic('check')}</i>` : `<i>${ic('lock')}</i>`}</span><span class="gr"><b class="sm">${esc(t)}</b><span class="muted xs" style="display:block">Salvia, Cipria, Notte, Lavanda, Oliva, Ottanio e Bordeaux, in Personalizza profilo</span></span>${ok ? `<button class="btn" style="min-height:34px;padding:0 12px" data-act="go" data-to="personalizza">Usa</button>` : `<span class="muted xs" style="white-space:nowrap">Livello ${n}</span>`}</div>`; };
  const all = [...LVU.map(x => [x[0], 0, x]), ...LVTH.map(x => [x[0], 1, x])].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return `<div class="gap8"><p class="over">Premi dei livelli</p><div class="card lvr" style="padding:4px 16px">${all.map(([, k, x]) => k ? thRow(x) : row(x)).join('')}</div></div>`;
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
const thTag = k => { const n = THEME_LV[k]; if (k === 'armo') return '<span class="ptag">Premium</span>'; if (!n) return ''; if (hasLv(n)) return k === 'oro' ? '<span class="ttag ok">Premio</span>' : ''; if (S.profile && S.profile.freeTheme === k) return '<span class="ttag ok">Tuo</span>'; return isPrem() && k !== 'oro' ? '<span class="ttag ok">Premium</span>' : `<span class="ttag">${ic('lock')}Livello ${n}</span>`; };
let PREM = null;
async function premSync() { try { PREM = await api('GET', '/api/premium'); } catch {} if (typeof applyAccent === 'function') applyAccent(); }
/* acquisto e gestione: arriveranno con RevenueCat nell'app degli store (vedi DA-FARE) */
async function premBuy() { throw new Error('L’acquisto del Premium arriverà con l’app su App Store e Google Play'); }
async function premManage() {
  /* gli abbonamenti degli store si gestiscono e si disdicono dalle impostazioni di Apple o Google */
  const ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  window.open(ios ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions', '_blank', 'noopener');
}
const incLoad = m => api('GET', '/api/admin/incassi' + (m ? '?month=' + m : ''));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.profile) premSync().then(() => render()); });
/* ---------- Premium: stato, pagina dell'abbonamento e pannello degli incassi ---------- */
const isPrem = () => !!(PREM && PREM.premium) || giftState() === 'active';
const goPrem = msg => { closeSheet(); if (msg) toast(msg); go('premium'); };
const eurF = (n, d = 2) => Number(n || 0).toLocaleString(LOC, {style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d});
const fmtD = t => new Date(t).toLocaleDateString(LOC, {day: 'numeric', month: 'long', year: 'numeric'});
/* le etichette Premium portano alla pagina dell'abbonamento */
document.addEventListener('click', ev => { const t = ev.target.closest('.ptag'); if (!t || isPrem() || t.closest('.prhero')) return; ev.preventDefault(); ev.stopPropagation(); goPrem(); }, true);
const PRV = {plan: 'year', busy: false};
const PFEAT = [['Armadio, outfit, Dress me, agenda e meteo', 1, 1], ['Beauty case e trucchi abbinati agli outfit', 1, 1], ['Stylist AI', '5 al mese, +1 per ogni obiettivo', 'Fino a 30 al giorno'], ['Settimana pianificata dall’AI, con meteo e impegni', 0, 1], ['Caricare più capi con un video', '3 al mese', '15 al mese'], ['Chiedi a Filo', '100 domande al mese', 'Fino a 30 al giorno'],
  ['Armocromia con il selfie, palette e consigli', 0, 1], ['Tema dell’app “La mia armocromia”', 0, 1], ['Trucco in base all’armocromia e dallo Stylist AI', 0, 1],
  ['Consulente di stile con foto', 0, 1], ['Icone Vetro, Pixel e Adesivi', 0, 1]];
function vPremium() {
  const P = PREM || {prices: {month: 6.99, year: 49.99}, trialDays: 7}, pr = P.prices, save = Math.round((1 - pr.year / (pr.month * 12)) * 100);
  const on = isPrem(), sub = P.sub, src = on ? (P.premium ? P.source : 'regalo') : null;
  const cell = v => v === 1 ? '<span class="prok"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-label="Sì"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' : v === 0 ? '<span class="prno">—</span>' : `<span class="xs prtx">${esc(v)}</span>`;
  const stat = (t, d, btn = '') => `<div class="card prstat gap8"><p class="over">Il tuo Premium</p><h3 style="margin:0">${t}</h3><p class="muted sm" style="margin:0">${d}</p>${btn}</div>`;
  const status = !on ? '' : src === 'abbonamento' && sub ? stat(`${sub.status === 'trialing' ? 'Prova gratuita' : 'Premium attivo'} · piano ${sub.plan === 'year' ? 'annuale' : 'mensile'}`,
      sub.status === 'trialing' && sub.trialEnd ? `Gratis fino al ${fmtD(sub.trialEnd)}${sub.cancelAtPeriodEnd ? ', poi finisce: non pagherai nulla.' : ', poi parte il pagamento.'}` : sub.cancelAtPeriodEnd ? `Disdetto: resta attivo fino al ${fmtD(sub.periodEnd)}.` : sub.status === 'past_due' ? 'Il rinnovo non è andato a buon fine: aggiorna il metodo di pagamento.' : `Si rinnova il ${fmtD(sub.periodEnd)}.`,
      `<button class="btn full" data-act="prManage">${ic('edit')}Gestisci o disdici</button>`)
    : src === 'regalo' ? stat('Giorno di Premium in regalo', `Il premio del livello 4 scade tra ${giftLeftTxt()}. Se ti piace, puoi continuare qui sotto.`)
    : src === 'omaggio' ? stat('Premium in omaggio', 'Hai tutte le funzioni Premium, senza pagamenti.')
    : src === 'test' ? stat('Premium per i tester', `Durante la fase di test hai tutte le funzioni Premium gratis${P.testUntil ? `, fino al ${new Date(P.testUntil + 'T12:00:00').toLocaleDateString(LOC, {day: 'numeric', month: 'long'})}` : ''}. Grazie per il tuo aiuto!`)
    : src === 'demo' ? stat('Premium di prova attivo', 'Nell’anteprima puoi provare tutte le funzioni Premium. Nell’app vera si paga con l’App Store o Google Play.', '<button class="btn full" data-act="prManage">Disattiva il Premium di prova</button>') : '';
  const trial = P.trialDays && !P.hadTrial ? P.trialDays : 0, buyOk = !on || src === 'regalo';
  const buy = !buyOk ? '' : `<div class="gap8"><p class="over">Scegli il piano</p><div class="prplans">${[['year', 'Annuale', eurF(pr.year), 'all’anno', `${eurF(pr.year / 12)} al mese · risparmi il ${save}%`], ['month', 'Mensile', eurF(pr.month), 'al mese', 'Disdici quando vuoi']].map(([k, l, p, per, d]) => `<button class="prplan ${PRV.plan === k ? 'on' : ''}" data-act="prPlan" data-v="${k}" aria-pressed="${PRV.plan === k}">${k === 'year' ? '<span class="prbest">Conviene</span>' : ''}<b>${l}</b><span class="prp">${p}</span><span class="xs prper">${per}</span><span class="xs muted">${d}</span></button>`).join('')}</div>
    <button class="btn pri full prgo" data-act="prBuy" ${PRV.busy ? 'disabled' : ''}>${PRV.busy ? '<i class="spin"></i>Un momento…' : ic('spark') + (P.demo ? 'Prova il Premium (anteprima)' : trial ? `Prova ${trial} giorni gratis` : 'Passa a Premium')}</button>
    <p class="muted xs" style="margin:0;text-align:center">${P.demo ? 'Nell’anteprima non si paga: l’interruttore mostra come cambia l’app. ' : ''}${trial && !P.demo ? `Per ${trial} giorni non paghi nulla, poi ${PRV.plan === 'year' ? eurF(pr.year) + ' all’anno' : eurF(pr.month) + ' al mese'}. ` : ''}Rinnovo automatico, disdici quando vuoi dalle impostazioni del tuo account Apple o Google: il Premium resta fino alla fine del periodo pagato. Prezzi IVA inclusa. Pagamento tramite App Store o Google Play.</p>
    ${P.payments === false && !P.demo ? '<p class="note">L’acquisto del Premium arriverà con l’app su App Store e Google Play.</p>' : ''}${premLegal()}</div>`;
  return `<div class="stack">${backBtn('profilo')}
  <div class="prhero"><span class="prglow"></span><span class="prbadge">${ic('spark')}Premium</span><h1>Il tuo armadio, al massimo</h1><p>I colori che ti valorizzano, lo Stylist AI senza attese, il trucco su misura e un’app tutta tua.</p></div>
  ${status}${buy}${buy ? '' : premLegal()}
  <button class="btn ghost full" data-act="prRestore">Ripristina acquisti</button>
  <div class="gap8"><p class="over">Gratis e Premium</p><div class="card prcmp"><div class="prrow prh"><span></span><b>Gratis</b><b>Premium</b></div>${PFEAT.map(([l, f, p]) => `<div class="prrow"><span class="sm">${l}</span>${cell(f)}${cell(p)}</div>`).join('')}</div>
  <p class="muted xs" style="margin:0">Aggiungere capi, trucchi e outfit resta sempre gratis.</p></div></div>`;
}
const armoLock = () => { const sv = armoSaved(), cols = sv ? sv.pal.map(x => x[1]) : ['#E8735A', '#F2B33D', '#7FA36B', '#3E7CB1', '#8E5BA8', '#D9A6B3', '#C49A6C', '#2F4858'];
  return `<div class="alock"><div class="alprev" aria-hidden="true">${cols.slice(0, 8).map((h, k) => `<i style="background:${h};--k:${k}"></i>`).join('')}<span class="albadge">${ic('lock')}</span></div>
  <div class="gap8" style="text-align:center"><p class="over" style="margin:0">Nel Premium</p><h2 style="margin:0">${sv ? `La tua stagione è ${esc(sv.l)}` : 'Scopri i colori che ti valorizzano'}</h2>
  <p class="muted sm" style="margin:0">${sv ? 'L’hai già scoperta: torna visibile, con palette e consigli, appena attivi il Premium.' : 'Un selfie, e l’app ti dice la tua stagione e come usarla ogni giorno.'}</p></div>
  <div class="alist">${[['drop', 'La tua stagione e la palette di 12 colori'], ['x', 'I colori da tenere lontano dal viso'], ['star', 'Consigli pratici e capi del tuo armadio nei tuoi colori'], ['spark', 'Il tema dell’app con i tuoi colori']].map(([i, t]) => `<div><span>${ic(i)}</span>${t}</div>`).join('')}</div>
  <button class="btn pri full prgo" data-act="go" data-to="premium">${ic('spark')}Scopri il Premium</button></div>`; };
const premItems = () => [['premium', 'ai', isPrem() ? 'Il tuo Premium' : 'Passa a Premium', isPrem() ? 'Piano, rinnovo e disdetta' : 'Armocromia, Stylist AI senza attese e altro', '#8B5CF6'], ...(PREM && PREM.admin ? [['incassi', 'coin', 'Incassi', 'Abbonati, entrate e costi · solo per i soci', '#3FB37A'], ['uso', 'stats', 'Uso dell’app', 'Attivi, ritorni, errori e messaggi · solo per i soci', '#4F7DF0']] : [])];

/* pannello degli incassi: solo per le email dei soci (ADMIN_EMAILS sul server) */
const INC = {month: '', data: null, busy: false, err: ''};
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const mLab = (k, long) => { const [y, m] = k.split('-').map(Number); return long ? new Date(y, m - 1, 1).toLocaleDateString(LOC, {month: 'long', year: 'numeric'}) : MESI[m - 1]; };
async function incFetch() { INC.busy = true; INC.err = ''; try { INC.data = await incLoad(INC.month); INC.month = INC.data.month; } catch (e) { INC.err = e.message || 'Non riesco a leggere gli incassi'; INC.demo = !!e.demo; } INC.busy = false; if (route() === 'incassi') render(); }
function vIncassi() {
  if (!PREM || !PREM.admin) return `<div class="stack">${backBtn('profilo')}<div class="empty"><h3>Pagina riservata ai soci</h3></div></div>`;
  if (!INC.data && !INC.busy && !INC.err) setTimeout(incFetch, 0);
  const D = INC.data, head = `<div><p class="over">Solo per i soci</p><h1>Incassi</h1><p class="muted">Abbonati, entrate e costi di Armadio, mese per mese.</p></div>`;
  if (!D) return `<div class="stack">${backBtn('profilo')}${head}${INC.err ? `<div class="card gap8"><p style="margin:0">${esc(INC.err)}</p>${INC.demo ? '' : '<button class="btn" data-act="incRetry">Riprova</button>'}</div>` : '<p class="muted"><i class="spin"></i> Leggo i dati…</p>'}</div>`;
  const M = D.money, s = D.subscribers, max = Math.max(1, ...D.series.map(x => x.gross)), conv = D.users ? Math.round((s.active + s.trialing) / D.users * 1000) / 10 : null;
  const neg = v => v ? '−' + eurF(v) : eurF(0);
  const line = (l, v, cls = '') => `<div class="inrow ${cls}"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="stack">${backBtn('profilo')}${head}
  <div class="chips wrap">${D.series.map(x => `<button class="chip ${x.month === D.month ? 'on' : ''}" data-act="incMonth" data-v="${x.month}">${mLab(x.month)}</button>`).join('')}</div>
  ${D.payments ? '' : '<p class="note">Le vendite di App Store e Google Play non sono ancora collegate (arriveranno con RevenueCat, vedi DA-FARE): fino ad allora qui vedi solo zeri.</p>'}
  <div class="kpis inkpis">
    <div class="kpi"><span class="xs muted">Abbonati attivi</span><b>${s.active}</b><span class="xs muted">${s.trialing ? `+ ${s.trialing} in prova · ` : ''}${s.month} mensili, ${s.year} annuali</span></div>
    <div class="kpi"><span class="xs muted">Incassato a ${mLab(D.month)}</span><b>${eurF(M.gross, 0)}</b><span class="xs muted">IVA inclusa · ${D.recent.length} pagamenti</span></div>
    <div class="kpi ${M.profit < 0 ? 'neg' : 'pos'}"><span class="xs muted">Utile del mese</span><b>${eurF(M.profit, 0)}</b><span class="xs muted">prima delle tasse sul reddito</span></div>
    <div class="kpi"><span class="xs muted">A testa (${M.partners} soci)</span><b>${eurF(M.perPartner, 0)}</b><span class="xs muted">questo mese</span></div></div>
  <div class="card gap8"><p class="over">Andamento</p><div class="row between sm" style="flex-wrap:wrap;gap:6px"><span>Entrate ricorrenti al mese: <b>${eurF(D.mrr)}</b></span>${D.users != null ? `<span>Utenti registrati: <b>${D.users}</b>${conv != null ? ` · paganti ${conv.toLocaleString(LOC)}%` : ''}</span>` : ''}</div>
    <div class="row between sm" style="flex-wrap:wrap;gap:6px"><span>Nuovi a ${mLab(D.month)}: <b>${s.newThisMonth}</b></span><span>Usciti: <b>${s.endedThisMonth}</b></span><span>Disdetti, ancora attivi: <b>${s.canceling}</b></span>${D.photos ? `<span>Foto salvate: <b>${D.photos.mb.toLocaleString(LOC)} MB</b></span>` : ''}</div>
    <div class="inbars" role="img" aria-label="Incassato negli ultimi 6 mesi">${D.series.map(x => `<div class="${x.month === D.month ? 'on' : ''}"><em>${x.gross ? eurF(x.gross, 0) : ''}</em><i style="height:${Math.max(2, Math.round(x.gross / max * 100))}%"></i><span>${mLab(x.month)}</span></div>`).join('')}</div></div>
  <div class="card inlist"><p class="over" style="margin:0 0 6px">Conto di ${mLab(D.month, true)}</p>
    ${line('Incassato (IVA inclusa)', eurF(M.gross))}${M.refunds ? line('Rimborsi', neg(M.refunds)) : ''}${line('IVA da versare', neg(M.vat))}
    ${line('Commissioni App Store e Google Play (stima)', M.fees == null ? 'n.d.' : neg(M.fees))}${line(`Costo IA · ${M.aiCalls} richieste`, neg(M.ai))}${line('Costi fissi (server, account, dominio)', neg(M.fixed))}
    ${line('Utile', eurF(M.profit), 'tot')}</div>
  <div class="gap8"><p class="over">Ultimi pagamenti</p>${D.recent.length ? `<div class="card" style="padding:4px 16px">${D.recent.map(p => `<div class="li"><span class="gr"><b class="sm">${eurF(p.amount)}</b><span class="muted xs" style="display:block">${esc(p.who)} · ${p.plan === 'year' ? 'annuale' : p.plan === 'month' ? 'mensile' : 'Premium'}${p.reason === 'subscription_create' ? ' · primo pagamento' : ''}</span></span><span class="muted xs">${new Date(p.at).toLocaleDateString(LOC, {day: 'numeric', month: 'short'})}</span></div>`).join('')}</div>` : '<p class="muted sm">Nessun pagamento in questo mese.</p>'}</div>
  <p class="muted xs" style="margin:0">Le vendite arriveranno da App Store e Google Play quando l’app sarà negli store. IVA, commissioni degli store, costo IA e costi fissi sono stime impostate sul server: le tasse sul reddito non sono calcolate.</p></div>`;
}
/* ---------- statistiche d'uso, segnalazione errori, Scrivici, recensione negli store ---------- */
const LIVE = () => !!CONFIG.account;
/* azioni dell'app che contiamo (solo il nome della funzione, mai il contenuto) */
const EVMAP = {saveItem: 'capoSalvato', saveOutfit: 'outfitSalvato', sgSave: 'outfitSalvato', wearOutfit: 'indossatoOggi', dressMe: 'dressMe', stylist: 'stylist', tripSave: 'valigia', gSave: 'obiettivo', wishSave: 'wishlist', mkSave: 'trucco', armoAI: 'armocromia', adWatch: 'videoGuardato', askGo: 'parere'};
const EVIEW = ['pareri', 'agenda', 'valigia', 'taglie', 'armocromia', 'stats', 'wishlist', 'obiettivi', 'premium', 'personalizza', 'anno', 'trucchi'];
const EVSEEN = new Set();
function track(e) {
  if (!LIVE() || !e) return;
  try { fetch('/api/ev', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({e})}).catch(() => {}); } catch {}
}
function trackAct(el) {
  const a = el.dataset.act;
  if (EVMAP[a]) track(EVMAP[a]);
  if (a === 'saveOutfit' || a === 'sgSave') setTimeout(() => reviewMaybe('outfit'), 1200);
  else if (a === 'go' && EVIEW.includes(el.dataset.to) && !EVSEEN.has(el.dataset.to)) { EVSEEN.add(el.dataset.to); track('vista:' + el.dataset.to); }
}
/* errori: al massimo 5 per sessione, senza dati personali */
let ERRN = 0;
function errReport(msg, stack) {
  if (!LIVE() || ERRN >= 5 || !msg || /ResizeObserver|Script error\.?$/.test(msg)) return;
  ERRN++;
  try { fetch('/api/errors', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({msg: String(msg).slice(0, 500), stack: String(stack || '').slice(0, 2000), where: (typeof route === 'function' ? route() : '') || 'oggi', ver: APP_VER})}).catch(() => {}); } catch {}
}
const APP_VER = '2.0.0';
if (!window.__armErr) {
  window.__armErr = 1;
  window.addEventListener('error', e => errReport(e.message, e.error && e.error.stack));
  window.addEventListener('unhandledrejection', e => { const r = e.reason || {}; errReport(r.message || String(r), r.stack); });
}
/* Scrivici */
const FB = {type: 'problema'};
const FBT = [['problema', 'Un problema', 'flag'], ['idea', 'Un’idea', 'spark'], ['altro', 'Altro', 'chat']];
const techInfo = () => `Versione ${APP_VER} · ${(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web'} · ${navigator.userAgent.slice(0, 120)} · schermo ${innerWidth}×${innerHeight} · pagina ${route() || 'oggi'} · capi ${S.items.length}`;
function shFeedback() {
  openSheet(() => `${shTop('Scrivici', 'Ti leggiamo davvero')}<div class="gap16 fbx">
    <p class="muted sm" style="margin:0">Hai trovato un problema o hai un’idea per Armadio? Raccontacelo: ti rispondiamo per email.</p>
    <div class="fbtypes">${FBT.map(([k, l, i]) => `<button class="fbt ${FB.type === k ? 'on' : ''}" data-act="fbType" data-v="${k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>
    <label class="f"><span>${FB.type === 'problema' ? 'Cosa è successo? Cosa stavi facendo?' : FB.type === 'idea' ? 'Cosa ti piacerebbe trovare nell’app?' : 'Il tuo messaggio'}</span><textarea id="fbMsg" maxlength="3000" rows="5" placeholder="${FB.type === 'problema' ? 'Es. tocco Salva outfit e non succede niente' : 'Scrivi qui'}">${esc(FB.msg || '')}</textarea></label>
    <label class="f"><span>Email per risponderti</span><input type="email" id="fbMail" value="${esc(FB.mail ?? USER.email ?? '')}" autocomplete="email" placeholder="nome@email.it"></label>
    <label class="fbck"><input type="checkbox" id="fbTech" ${FB.tech === false ? '' : 'checked'}><span>Aggiungi informazioni tecniche (versione, telefono, pagina): ci aiutano a capire il problema</span></label>
    <button class="btn pri full" data-act="fbSend">${ic('send')}Invia</button>
    <p class="muted xs" style="margin:0">Il messaggio arriva solo a noi di Armadio. <a href="/privacy">Privacy</a></p></div>`);
}
/* recensione negli store: solo nei momenti buoni, mai nei primi 3 giorni, al massimo ogni 120 giorni e 3 volte in tutto */
function reviewMaybe(why) {
  const p = S.profile; if (!p) return;
  if (!p.rev || !p.rev.first) { p.rev = {first: today(), n: 0, last: '', ...(p.rev || {}), ...(p.rev && p.rev.first ? {} : {first: today()})}; saveProfile(); return; }
  const r = p.rev;
  if (between(r.first, today()) < 3 || r.n >= 3 || (r.last && between(r.last, today()) < 120)) return;
  const ok = why === 'outfit' ? S.outfits.length >= 3 : why === 'goal' ? true : why === 'open' ? between(r.first, today()) >= 7 && wornDays().size >= 5 : false;
  if (!ok) return;
  const R = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.InAppReview;
  if (!R && LIVE()) return; // nel sito web non c'è la finestra degli store
  r.n++; r.last = today(); saveProfile();
  setTimeout(() => { if (R) R.requestReview().catch(() => {}); else toast('Qui l’app chiederà di lasciare una recensione su App Store o Google Play (prova)'); }, 1800);
}
function storeLink() {
  const st = CONFIG.store || {}, pl = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform();
  const ios = /iPhone|iPad|Mac/.test(navigator.userAgent) && pl !== 'android';
  if ((pl === 'ios' || (ios && !pl)) && st.ios) return `https://apps.apple.com/app/id${st.ios}?action=write-review`;
  if (st.android) return `https://play.google.com/store/apps/details?id=${st.android}&showAllReviews=true`;
  return '';
}
const usoLoad = () => api('GET', '/api/admin/uso');
/* pannello "Uso dell'app": utenti attivi, ritorni, funzioni più usate, errori e messaggi (solo soci) */
const USO = {data: null, busy: false, err: '', tab: 'uso'};
async function usoFetch() { USO.busy = true; USO.err = ''; try { USO.data = await usoLoad(); } catch (e) { USO.err = e.message || 'Non riesco a leggere i dati'; } USO.busy = false; if (route() === 'uso') render(); }
const FEATN = {capoSalvato: 'Capi salvati', outfitSalvato: 'Outfit salvati', indossatoOggi: 'Indossato oggi', dressMe: 'Dress me', stylist: 'Stylist AI', valigia: 'Valigie create', obiettivo: 'Obiettivi iniziati', wishlist: 'Wishlist', trucco: 'Trucchi', armocromia: 'Armocromia', videoGuardato: 'Video con ricompensa', scrivici: 'Messaggi Scrivici'};
const featName = k => FEATN[k] || (k.startsWith('vista:') ? 'Pagina ' + k.slice(6) : k.startsWith('ia:') ? 'IA · ' + k.slice(3) : k);
const agoTxt = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min fa` : m < 1440 ? `${Math.round(m / 60)} h fa` : new Date(t).toLocaleDateString(LOC, {day: 'numeric', month: 'short'}); };
function vUso() {
  if (!PREM || !PREM.admin) return `<div class="stack">${backBtn('profilo')}<div class="empty"><h3>Pagina riservata ai soci</h3></div></div>`;
  if (!USO.data && !USO.busy && !USO.err) setTimeout(usoFetch, 0);
  const D = USO.data, head = `<div><p class="over">Solo per i soci</p><h1>Uso dell’app</h1><p class="muted">Utenti attivi, ritorni, funzioni più usate, errori e messaggi.</p></div>`;
  if (!D) return `<div class="stack">${backBtn('profilo')}${head}${USO.err ? `<div class="card gap8"><p style="margin:0">${esc(USO.err)}</p><button class="btn" data-act="usoRetry">Riprova</button></div>` : '<p class="muted"><i class="spin"></i> Leggo i dati…</p>'}</div>`;
  const pc = v => v == null ? '—' : v + '%', max = Math.max(1, ...D.days.map(x => x.active)), fmax = Math.max(1, ...D.features.map(f => f.n));
  const nOpen = D.feedback.filter(f => !f.done).length;
  const tabs = `<div class="chips">${[['uso', 'Uso'], ['err', `Errori${D.errors.length ? ' · ' + D.errors.length : ''}`], ['fb', `Messaggi${nOpen ? ' · ' + nOpen : ''}`]].map(([k, l]) => `<button class="chip ${USO.tab === k ? 'on' : ''}" data-act="usoTab" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (USO.tab === 'uso') body = `${D.demo ? '<p class="note">Anteprima: numeri di esempio. Nell’app vera qui vedi i dati reali.</p>' : ''}
  <div class="kpis inkpis">
    <div class="kpi"><span class="xs muted">Attivi oggi</span><b>${D.today}</b><span class="xs muted">utenti diversi</span></div>
    <div class="kpi"><span class="xs muted">Ultimi 7 giorni</span><b>${D.week}</b><span class="xs muted">${D.newWeek} nuovi iscritti</span></div>
    <div class="kpi"><span class="xs muted">Ultimi 30 giorni</span><b>${D.month}</b><span class="xs muted">attivi nel mese</span></div>
    <div class="kpi"><span class="xs muted">Abitudine</span><b>${D.month ? Math.round(D.today / D.month * 100) : 0}%</b><span class="xs muted">attivi oggi su quelli del mese</span></div></div>
  <div class="card gap8"><p class="over">Attivi al giorno · ultimi 30 giorni</p>
    <div class="usobars" role="img" aria-label="Utenti attivi negli ultimi 30 giorni">${D.days.map(x => `<i title="${x.day}: ${x.active} attivi, ${x.new} nuovi" style="height:${Math.max(3, Math.round(x.active / max * 100))}%"><b style="height:${x.active ? Math.round(x.new / x.active * 100) : 0}%"></b></i>`).join('')}</div>
    <p class="muted xs" style="margin:0">Barra intera: utenti attivi · parte scura: nuovi iscritti</p></div>
  <div class="card gap8"><p class="over">Chi torna</p><div class="usoret">${[['dopo 1 giorno', D.retention.d1], ['dopo 7 giorni', D.retention.d7], ['dopo 30 giorni', D.retention.d30]].map(([l, v]) => `<div><b>${pc(v)}</b><span class="xs muted">${l}</span></div>`).join('')}</div>
    <p class="muted xs" style="margin:0">Su 100 nuovi iscritti, quanti riaprono l’app quel giorno. Per un’app come Armadio: buono sopra 35%, 15% e 8%.</p></div>
  <div class="card gap8"><p class="over">Funzioni più usate · 30 giorni</p>${D.features.length ? D.features.map(f => `<div class="usof"><span>${esc(featName(f.name))}</span><i><em style="width:${Math.round(f.n / fmax * 100)}%"></em></i><b>${f.n}</b></div>`).join('') : '<p class="muted sm" style="margin:0">Ancora nessun dato.</p>'}</div>
  <p class="muted xs" style="margin:0">Statistiche pseudonime: si contano utenti con un codice segreto del server, senza email né nomi. Si cancellano dopo 13 mesi.</p>`;
  else if (USO.tab === 'err') body = D.errors.length ? `<div class="card" style="padding:4px 16px">${D.errors.map(e => `<div class="li usoerr"><span class="gr"><b class="sm">${esc(e.msg)}</b><span class="muted xs" style="display:block">${e.src === 'server' ? 'Server' : 'App'} · ${esc(e.where || '—')} · ${agoTxt(e.last || e.at)}${e.n > 1 ? ` · ${e.n} volte` : ''}${e.ver ? ' · v' + esc(e.ver) : ''}</span>${e.stack ? `<details><summary class="xs">Dettagli</summary><pre>${esc(e.stack)}</pre></details>` : ''}</span></div>`).join('')}</div>` : '<div class="empty"><h3>Nessun errore negli ultimi 7 giorni</h3><p class="muted">Ottimo segno.</p></div>';
  else body = D.feedback.length ? `<div class="stack" style="gap:10px">${D.feedback.map(f => `<div class="card gap8 usofb ${f.done ? 'done' : ''}"><div class="row between"><span class="usotag t-${esc(f.type)}">${{problema: 'Problema', idea: 'Idea', altro: 'Messaggio', segnalazione: 'Segnalazione'}[f.type] || 'Messaggio'}</span><span class="muted xs">${agoTxt(f.at)}</span></div>
    <p style="margin:0;white-space:pre-wrap">${esc(f.msg)}</p><p class="muted xs" style="margin:0">${f.reply ? `Rispondi a <a href="mailto:${esc(f.reply)}?subject=${encodeURIComponent('Il tuo messaggio ad Armadio')}">${esc(f.reply)}</a>` : 'Nessuna email per la risposta'}${f.tech ? ' · ' + esc(f.tech) : ''}</p>
    <div class="row"><button class="btn sm" data-act="usoDone" data-id="${esc(f.id)}">${ic('check')}${f.done ? 'Segna da leggere' : 'Fatto'}</button>${f.ref && f.hidden !== null ? `<button class="btn sm ${f.hidden ? '' : 'danger'}" data-act="usoHide" data-id="${esc(f.id)}">${f.hidden ? 'Rendi di nuovo visibile' : 'Nascondi il contenuto'}</button>` : ''}</div></div>`).join('')}</div>` : '<div class="empty"><h3>Ancora nessun messaggio</h3><p class="muted">I messaggi di “Scrivici” arrivano qui.</p></div>';
  return `<div class="stack">${backBtn('profilo')}${head}${tabs}${body}</div>`;
}
/* ---------- chiedi un parere a un'amica o a un amico: link da condividere, risposte che tornano qui ---------- */
const ASK = {list: [], unseen: 0, loaded: false, told: false, cur: null};
const AKV = {ok: [['si', '😍 Sì'], ['forse', '🤔 Così così'], ['no', '🙅 Cambierei']], ab: [['a', 'Il primo'], ['b', 'Il secondo']], buy: [['si', '🛍️ Prendilo'], ['forse', '🤔 Aspetta'], ['no', '🙅 Lascia stare']]};
const AKQ = {ok: ['Va bene per il lavoro?', 'Va bene per una cena?', 'Va bene per un matrimonio?', 'Come mi sta per il weekend?'], ab: ['Quale dei due per stasera?', 'Quale dei due per il lavoro?', 'Quale dei due per la festa?'], buy: ['Lo compro?', 'Mi servirebbe davvero?']};
/* collage quadrato in JPEG: foto dei capi o le loro sagome */
async function askPic(ids, wish) {
  const its = wish ? [wish] : ids.map(itemById).filter(Boolean).slice(0, 6), W = 900, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d'); x.fillStyle = '#F5F0EA'; x.fillRect(0, 0, W, W);
  const n = Math.max(1, its.length), cols = n === 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), g = 18, cw = (W - g * (cols + 1)) / cols, ch = (W - g * (rows + 1)) / rows;
  for (let k = 0; k < its.length; k++) {
    const it = its[k], cx = g + (k % cols) * (cw + g), cy = g + Math.floor(k / cols) * (ch + g);
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(cx, cy, cw, ch, 22) : x.rect(cx, cy, cw, ch); x.fillStyle = '#FFFDFA'; x.fill(); x.clip();
    try {
      if (it.photo) { const im = await loadImg(it.photo), s = Math.max(cw / im.width, ch / im.height); x.drawImage(im, cx + (cw - im.width * s) / 2, cy + (ch - im.height * s) / 2, im.width * s, im.height * s); }
      else { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${SH[it.sub] || SH.borse}" fill="${HEX[it.color] || '#9a9692'}" stroke="rgba(0,0,0,.22)" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
        const im = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), s = Math.min(cw, ch) * .78; x.drawImage(im, cx + (cw - s) / 2, cy + (ch - s) / 2, s, s); }
    } catch {}
    x.restore();
  }
  return c.toDataURL('image/jpeg', .82);
}
async function askLoad(quiet) {
  if (!LIVE()) { ASK.loaded = true; return; }
  try { const r = await api('GET', '/api/ask'); ASK.list = r.asks; ASK.unseen = r.unseen; ASK.loaded = true; } catch { return; }
  if (!quiet && ASK.unseen && !ASK.told) { ASK.told = true; toast(ASK.unseen === 1 ? 'Hai ricevuto un nuovo parere' : `Hai ricevuto ${ASK.unseen} nuovi pareri`); }
  if (['pareri', 'outfit'].includes(route())) render();
}
/* scheda: scegli la domanda */
function shAsk(src) {
  const ao = src.outfit ? S.outfits.find(o => o.id === src.outfit) : null;
  ASK.cur = {kind: src.wish ? 'buy' : 'ok', ids: src.ids || (ao ? ao.items : []), label: src.label || (ao ? ao.name : ''), wish: src.wish || null, other: null, q: '', name: !!uName(), busy: false, done: null};
  openSheet(() => { const A = ASK.cur;
    if (A.done) return askDoneHtml(A.done);
    const others = S.outfits.filter(o => !ao || o.id !== ao.id).slice(0, 24);
    const q = A.q || AKQ[A.kind][0];
    return `${shTop('Chiedi un parere', 'A un’amica, a un amico o a chi vuoi')}<div class="gap16">
    <p class="muted sm" style="margin:0">Le mandi un link: risponde con un tocco dal telefono, senza scaricare niente. La risposta arriva qui.</p>
    ${A.wish ? '' : `<div class="chips">${chipsHtml([['ok', 'Come mi sta?'], ['ab', 'Quale dei due?']], A.kind, 'askKind')}</div>`}
    <div class="akpics ${A.kind === 'ab' ? 'two' : ''}"><div>${A.wish ? `<div class="collage c1">${A.wish.photo ? `<img src="${esc(A.wish.photo)}" alt="">` : shape(A.wish.sub, A.wish.color)}</div>` : collage(A.ids)}${A.kind === 'ab' ? '<b>1</b>' : ''}</div>
      ${A.kind === 'ab' ? `<div>${A.other ? collage(S.outfits.find(o => o.id === A.other).items) : `<div class="collage c1"><div class="muted sm">Scegli qui sotto</div></div>`}<b>2</b></div>` : ''}</div>
    ${A.kind === 'ab' ? (others.length ? `<div class="gap8"><p class="over">Con quale outfit lo confronti?</p><div class="akpick">${others.map(o => `<button class="${A.other === o.id ? 'on' : ''}" data-act="askOther" data-v="${o.id}" aria-label="${esc(o.name)}">${collage(o.items)}<span>${esc(o.name)}</span></button>`).join('')}</div></div>` : '<p class="note">Salva almeno un altro outfit per fare il confronto.</p>') : ''}
    <div class="gap8"><p class="over">La domanda</p><div class="chips wrap">${AKQ[A.kind].map(t => `<button class="chip ${q === t ? 'on' : ''}" data-act="askQ" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <input type="text" id="akQ" maxlength="100" value="${esc(q)}" aria-label="Scrivi la tua domanda"></div>
    ${uName() ? `<label class="fbck"><input type="checkbox" id="akName" ${A.name ? 'checked' : ''}><span>Mostra il mio nome (${esc(uName())}) nella pagina</span></label>` : ''}
    <button class="btn pri full" data-act="askGo" ${A.busy || (A.kind === 'ab' && !A.other) ? 'disabled' : ''}>${A.busy ? '<i class="spin"></i>Preparo il link…' : ic('share') + 'Crea il link'}</button>
    <p class="muted xs" style="margin:0">Chi apre il link vede solo ${A.kind === 'ab' ? 'questi due outfit' : 'questa immagine'} e la domanda. Il link scade dopo 7 giorni.</p></div>`; });
}
function askDoneHtml(a) {
  return `${shTop('Link pronto', 'Mandalo a chi vuoi')}<div class="gap16"><div class="aklink"><span>${esc(a.url)}</span></div>
  <div class="row">${navigator.share || (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share) ? `<button class="btn pri" data-act="askShare" data-t="${a.token}">${ic('share')}Condividi</button>` : ''}<button class="btn" data-act="askCopy" data-t="${a.token}">${ic('copy')}Copia il link</button></div>
  ${LIVE() ? '' : `<button class="btn ghost" data-act="askPreview" data-t="${a.token}">${ic('eye')}Guarda cosa vede chi riceve il link (prova)</button>`}
  <p class="muted sm" style="margin:0">Le risposte arrivano in Outfit › Pareri ricevuti.</p><button class="btn full" data-act="go" data-to="pareri">Vai ai pareri</button></div>`;
}
const akMsg = a => `${a.q} Rispondi con un tocco 👉 ${a.url}`;
async function askShareLink(a) {
  const Sh = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  try { if (Sh) await Sh.share({title: 'Mi dai un parere?', text: akMsg(a), url: a.url}); else if (navigator.share) await navigator.share({title: 'Mi dai un parere?', text: `${a.q} Rispondi con un tocco 👉`, url: a.url}); else { await navigator.clipboard.writeText(akMsg(a)); toast('Link copiato'); } }
  catch (e) { if (e && e.name !== 'AbortError') toast('Condivisione non riuscita: copia il link'); }
}
/* nell'anteprima: risposte finte per vedere come funziona */
const AKFAKE = [['Giulia', 'Stupendo, ma con le scarpe nere!'], ['Marco', ''], ['Sara', 'Io prenderei il primo'], ['Luca', 'Ti sta benissimo'], ['', 'Forse troppo elegante?']];
function askFake(a) { const [n, c] = AKFAKE[a.answers.length % AKFAKE.length], vs = AKV[a.kind], v = vs[[0, 1, 0, 2, 1][a.answers.length % 5] % vs.length][0]; a.answers.unshift({v, c, n, at: Date.now()}); a.tally[v] = (a.tally[v] || 0) + 1; a.unseen++; }
const askBadge = () => ASK.unseen ? `<span class="akbadge">${ASK.unseen}</span>` : '';
const askLeft = a => { const d = Math.ceil((a.exp - Date.now()) / 864e5); return !a.open ? (a.closed ? 'Chiusa' : 'Scaduta') : d <= 1 ? 'Scade oggi' : `Aperta ancora ${d} giorni`; };
function vPareri() {
  if (!ASK.loaded) { setTimeout(() => askLoad(true), 0); return `<div class="stack">${backBtn('outfit')}<p class="muted"><i class="spin"></i> Leggo i pareri…</p></div>`; }
  const seen = ASK.list.filter(a => a.unseen);
  if (seen.length) setTimeout(() => { seen.forEach(a => { a.unseen = 0; if (LIVE()) api('POST', `/api/ask/${a.token}/seen`).catch(() => {}); }); ASK.unseen = 0; }, 1500);
  const head = `<div class="top"><div><p class="over">Le tue domande</p><h1>Pareri ricevuti</h1></div></div>`;
  if (!ASK.list.length) return `<div class="stack">${backBtn('outfit')}${head}<div class="empty"><h3>Ancora nessuna domanda</h3><p class="muted">Apri un outfit, un look di Dress me o un desiderio della wishlist e tocca “Chiedi un parere”.</p><button class="btn pri" data-act="go" data-to="outfit">Vai agli outfit</button></div></div>`;
  return `<div class="stack">${backBtn('outfit')}${head}${ASK.list.map(a => { const tot = a.answers.length, vs = AKV[a.kind], max = Math.max(...vs.map(([k]) => a.tally[k] || 0));
    return `<div class="card gap8 akcard ${a.open ? '' : 'off'}"><div class="akhead"><div class="akthumbs">${a.pics.map(p => `<img src="${esc(p)}" alt="">`).join('')}</div><div class="gr"><b>${esc(a.q)}</b><span class="muted xs" style="display:block">${askLeft(a)} · ${tot === 1 ? '1 risposta' : tot + ' risposte'}</span>${a.unseen ? `<span class="aknew">${a.unseen} nuov${a.unseen === 1 ? 'a' : 'e'}</span>` : ''}</div></div>
    ${tot ? `<div class="akres">${vs.map(([k, l]) => { const n = a.tally[k] || 0; return `<div class="${n && n === max ? 'top' : ''}"><span>${a.kind === 'ab' ? l + ' · ' + esc(a.labels[k === 'a' ? 0 : 1] || '') : l}</span><b>${n}</b><i><em style="width:${Math.round(n / tot * 100)}%"></em></i></div>`; }).join('')}</div>
      ${a.answers.filter(x => x.c || x.n).slice(0, 8).map(x => `<p class="akcom"><b>${esc(x.n || 'Senza nome')}</b> · ${esc((vs.find(v => v[0] === x.v) || [, ''])[1])}${x.c ? `<br>“${esc(x.c)}”` : ''}</p>`).join('')}` : `<p class="muted sm" style="margin:0">Ancora nessuna risposta. Hai già mandato il link?</p>`}
    <div class="row" style="gap:8px">${a.open ? `<button class="btn sm" data-act="askShare" data-t="${a.token}">${ic('share')}Manda di nuovo</button><button class="btn sm ghost" data-act="askClose" data-t="${a.token}">Chiudi</button>` : ''}${LIVE() ? '' : (a.open ? `<button class="btn sm ghost" data-act="askFakeGo" data-t="${a.token}">+ Risposta di prova</button>` : '')}<button class="btn sm ghost danger" data-act="askDel" data-t="${a.token}">${ic('trash')}</button></div></div>`; }).join('')}
  <p class="muted xs" style="margin:0">Le domande si cancellano da sole dopo 30 giorni. I commenti li vedi solo tu.</p></div>`;
}
const askFind = t => ASK.list.find(a => a.token === t);
const akKeep = () => { const A = ASK.cur; if (!A) return; const q = $('#akQ'); if (q) A.q = q.value; const n = $('#akName'); if (n) A.name = n.checked; };
/* ---------- conferma dell'email ---------- */
const verifyBanner = () => USER.verified ? '' : `<div class="card vfban"><span class="tumi" style="--c:var(--clay)">${ic('note')}</span><div class="gr"><b>Conferma la tua email</b><p class="muted sm" style="margin:2px 0 8px">Ti abbiamo mandato un link a <b>${esc(USER.email)}</b>. Serve per recuperare l’account e per i video con ricompensa e i link dei pareri.</p><button class="btn sm" data-act="verifySend">Mandami un nuovo link</button></div></div>`;
/* ---------- notifiche sul telefono ----------
   Notifiche locali: le prepara il telefono con il plugin @capacitor/local-notifications, senza server e senza mandare
   dati a nessuno. Si ricalcolano ogni volta che cambiano agenda, viaggi, capi o preferenze. */
const NT_DEF = {on: false, morning: '07:30', events: true, trips: true, streak: true};
const ntPrefs = () => ({...NT_DEF, ...((S.profile && S.profile.notif) || {})});
const LNP = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
const TRX = s => (window.__armTr ? window.__armTr(s) : s);
function ntPlan() {
  const P = ntPrefs(); if (!P.on) return [];
  const out = [], now = Date.now();
  const at = (d, hm) => { const [h, m] = String(hm || '07:30').split(':').map(Number); const x = parse(d); x.setHours(h || 0, m || 0, 0, 0); return x; };
  for (let i = 0; i < 7; i++) {
    const d = addDays(today(), i), pl = S.plans[d], looks = (pl && pl.looks) || [];
    const t = at(d, P.morning);
    if (t.getTime() > now) {
      const o = looks[0] && looks[0].outfit ? S.outfits.find(x => x.id === looks[0].outfit) : null;
      out.push(looks.length
        ? {id: 1000 + i, at: t, to: 'oggi', title: 'Il tuo outfit di oggi', body: o ? `${o.name}: è già pronto in Oggi.` : 'Il look è già pronto in Oggi.'}
        : {id: 1000 + i, at: t, to: 'oggi', title: 'Cosa metti oggi?', body: 'Ti preparo un look in un tocco con Dress me.'});
    }
    if (P.events) {
      const n = addDays(d, 1), np = S.plans[n], ev = np && (np.note || ((np.looks || []).find(l => l.label) || {}).label);
      const t2 = at(d, '20:00');
      if (ev && t2.getTime() > now) out.push({id: 2000 + i, at: t2, to: 'agenda', title: `Domani: ${ev}`, body: 'Controlla il look e cosa c’è da sistemare.'});
    }
  }
  if (P.trips) (S.trips || []).forEach((tr, k) => {
    if (!tr.from) return;
    const t3 = at(addDays(tr.from, -2), '19:00');
    if (t3.getTime() > now && t3.getTime() - now < 30 * 864e5) out.push({id: 3000 + k, at: t3, to: 'valigia', title: `Si parte tra 2 giorni per ${tr.dest}`, body: 'Prepara la valigia: la lista è già pronta.'});
  });
  if (P.streak) {
    const t4 = at(today(), '21:00');
    if (t4.getTime() > now && !wornDays().has(today())) out.push({id: 4000, at: t4, to: 'oggi', title: 'Cosa hai indossato oggi?', body: 'Segnalo per non perdere la serie di giorni.'});
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 40);
}
let NT_T = null, NT_L = false;
function ntSync() {
  clearTimeout(NT_T);
  NT_T = setTimeout(async () => {
    const L = LNP(); if (!L) return;
    try {
      if (!NT_L && L.addListener) { NT_L = true; L.addListener('localNotificationActionPerformed', a => { const to = a && a.notification && a.notification.extra && a.notification.extra.to; if (to) go(to); }); }
      const pend = await L.getPending();
      if (pend && pend.notifications && pend.notifications.length) await L.cancel({notifications: pend.notifications.map(n => ({id: n.id}))});
      const list = ntPlan();
      if (list.length) await L.schedule({notifications: list.map(n => ({id: n.id, title: TRX(n.title), body: TRX(n.body), schedule: {at: n.at, allowWhileIdle: true}, extra: {to: n.to}}))});
    } catch {}
  }, 1200);
}
const ntWhen = d => { const day = ymd(d) === today() ? 'Oggi' : ymd(d) === addDays(today(), 1) ? 'Domani' : d.toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'}); return `${day} · ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function shNotif() {
  openSheet(() => { const P = ntPrefs(), list = ntPlan().slice(0, 6), nat = !!LNP();
    const row = (k, t, d) => `<div class="row between" style="flex-wrap:nowrap;gap:10px"><span class="gr"><b class="sm">${t}</b><span class="muted xs" style="display:block">${d}</span></span><button class="chip ${P[k] ? 'on' : ''}" data-act="ntTog" data-k="${k}" ${P.on ? '' : 'disabled'}>${P[k] ? 'Attive' : 'Spente'}</button></div>`;
    return `${shTop('Notifiche', 'Promemoria utili, mai pubblicità')}<div class="gap16">
    <div class="row between" style="flex-wrap:nowrap;gap:10px"><span class="gr"><b>Notifiche di Armadio</b><span class="muted xs" style="display:block">${P.on ? 'Attive su questo telefono' : 'Spente'}</span></span><button class="btn ${P.on ? '' : 'pri'} sm" data-act="ntOn">${P.on ? 'Spegni' : 'Attiva'}</button></div>
    <div class="card gap8 ${P.on ? '' : 'ntoff'}">
      <div class="row between" style="flex-wrap:nowrap;gap:10px"><span class="gr"><b class="sm">Outfit del mattino</b><span class="muted xs" style="display:block">Il look pianificato, o un’idea con Dress me</span></span><input type="time" id="ntTime" value="${esc(P.morning)}" ${P.on ? '' : 'disabled'} aria-label="Ora della notifica del mattino"></div>
      ${row('events', 'Eventi in agenda', 'La sera prima, alle 20')}
      ${row('trips', 'Viaggi', 'Due giorni prima di partire, per la valigia')}
      ${row('streak', 'Serie di giorni', 'Alle 21, se non hai ancora segnato cosa indossi')}
    </div>
    ${P.on ? `<div class="gap8"><p class="over">Prossime notifiche</p>${list.length ? `<div class="card" style="padding:4px 16px">${list.map(n => `<div class="li"><span class="gr"><b class="sm">${esc(n.title)}</b><span class="muted xs" style="display:block">${esc(ntWhen(n.at))} · ${esc(n.body)}</span></span></div>`).join('')}</div>` : '<p class="muted sm" style="margin:0">Nessuna nei prossimi giorni.</p>'}</div>` : ''}
    ${nat ? '' : '<p class="note">Le notifiche arrivano con l’app per iPhone e Android: qui vedi quali riceveresti.</p>'}
    <p class="muted xs" style="margin:0">Le prepara il tuo telefono: non mandiamo i tuoi dati a nessun servizio di notifiche.</p></div>`; });
}
if (!window.__armNt) { window.__armNt = 1; document.addEventListener('change', e => { if (e.target && e.target.id === 'ntTime' && /^\d{2}:\d{2}$/.test(e.target.value)) { S.profile.notif = {...ntPrefs(), morning: e.target.value}; saveProfile(); ntSync(); reSheet(); } }); }
/* ---------- ricompense da riscattare: compaiono in alto quando un obiettivo è completato ---------- */
const rwPending = () => { const out = [];
  for (const g of S.goals || []) { if (g.archived || !GT[g.type]) continue; if (g.claimed === false) out.push({g, w: ''}); for (const w of g.wkPend || []) out.push({g, w}); }
  const sc = (S.profile && S.profile.stkClaim) || 0, best = streakInfo().best;
  for (const [d, p] of STK_MS) if (best >= d && sc < d) out.push({s: d, p});
  return out; };
const RWGIFT = `<svg viewBox="0 0 32 32" width="30" height="30"><path d="M16 10c-1.6-3.8-6.4-5.6-7.4-3.2C7.8 8.8 11.4 10 16 10Zm0 0c1.6-3.8 6.4-5.6 7.4-3.2.8 2-2.8 3.2-7.4 3.2Z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><rect x="6" y="14.5" width="20" height="13" rx="2.6" fill="#fff"/><rect x="4" y="10" width="24" height="6" rx="2.2" fill="#fff"/><rect x="14.3" y="10" width="3.4" height="17.5" fill="#E07A3A"/><path d="M6 17h20" stroke="rgba(0,0,0,.08)" stroke-width="1.4"/></svg>`;
function rwBar() {
  let el = document.getElementById('rwbar');
  if (!el) { el = document.createElement('div'); el.id = 'rwbar'; el.className = 'rwwrap'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const list = S.profile && !OB.edit ? rwPending() : [];
  document.body.classList.toggle('rwon', !!list.length);
  if (!list.length) { el.hidden = true; el.innerHTML = ''; return; }
  const gainOf = x => x.s ? x.p : x.w ? 30 : x.g.type === 'custom' ? 60 : 100, {g, w, s} = list[0], gain = gainOf(list[0]), tot = list.reduce((n, x) => n + gainOf(x), 0);
  const html = `<button class="rwfab" data-act="rwClaim" data-id="${g ? g.id : ''}" data-w="${w || ''}" data-s="${s || ''}" aria-label="Riscatta ${gain} punti: ${s ? `serie di ${s} giorni` : esc((w ? 'settimana pianificata' : 'obiettivo raggiunto') + ', ' + GT[g.type].lab(g))}${list.length > 1 ? `. In tutto ${tot} punti da riscattare` : ''}"><span class="rwring" aria-hidden="true"></span><span class="rwcoin" aria-hidden="true">${RWGIFT}</span><i class="rwsp s1" aria-hidden="true"></i><i class="rwsp s2" aria-hidden="true"></i><i class="rwsp s3" aria-hidden="true"></i><span class="rwpts" aria-hidden="true">+${gain}</span>${list.length > 1 ? `<span class="rwn" aria-hidden="true">${list.length}</span>` : ''}<span class="rwtip" aria-hidden="true">${s ? `${s} giorni di fila!` : w ? 'Settimana pianificata!' : 'Obiettivo raggiunto!'}<b>Tocca per riscattare</b></span></button>`;
  if (el.innerHTML !== html) el.innerHTML = html;
  el.hidden = false;
}
/* ---------- ripristino dei dati da un file scaricato ----------
   Accetta il file di «Scarica i miei dati» (o la copia dei dati dell'anteprima). Gli elementi con lo stesso nome
   vengono sostituiti, gli altri restano. I dati di sistema (Premium, punti, contatori) non si ripristinano mai. */
const RS_KEY = /^(profile|recs|[iowtgb]_[A-Za-z0-9_-]{1,40}|p_\d{4}-\d{2}-\d{2})$/;
const RST = {docs: null, name: '', busy: false, done: 0, err: 0};
function rsDocs(json) {
  const out = {};
  if (json && json.data && typeof json.data === 'object' && !Array.isArray(json.data)) {
    for (const [k, v] of Object.entries(json.data)) if (RS_KEY.test(k) && v && typeof v === 'object' && !Array.isArray(v)) out[k] = v;
  } else if (json && Array.isArray(json.items)) {
    if (json.profile && typeof json.profile === 'object') out.profile = json.profile;
    if (json.recs && typeof json.recs === 'object' && !Array.isArray(json.recs)) out.recs = json.recs;
    for (const [d, p] of Object.entries(json.plans || {})) if (RS_KEY.test('p_' + d) && p && typeof p === 'object') out['p_' + d] = p;
    for (const [list, pre] of Object.entries(KIND)) for (const r of json[list] || []) if (r && r.id && RS_KEY.test(pre + '_' + r.id)) out[pre + '_' + r.id] = r;
  }
  return out;
}
const rsCount = docs => { const k = Object.keys(docs), n = p => k.filter(x => x.startsWith(p)).length;
  return [[n('i_'), 'capi'], [n('o_'), 'outfit'], [n('p_'), 'giorni in agenda'], [n('t_'), 'viaggi'], [n('w_'), 'desideri'], [n('g_'), 'obiettivi'], [n('b_'), 'trucchi']].filter(x => x[0]); };
function shRestore() {
  openSheet(() => {
    if (RST.busy) return `${shTop('Ripristino', 'Non chiudere l’app')}<div class="gap16"><p style="margin:0"><i class="spin"></i> Ripristino ${RST.done} di ${Object.keys(RST.docs).length}…</p><div class="rsbar"><i style="width:${Math.round(RST.done / Math.max(1, Object.keys(RST.docs).length) * 100)}%"></i></div></div>`;
    if (!RST.docs) return `${shTop('Ripristina i dati', 'Da un file scaricato prima')}<div class="gap16">
      <p class="muted sm" style="margin:0">Scegli il file che hai salvato con «Scarica i miei dati» (si chiama di solito <b>armadio-dati.json</b>). Funziona anche per portare i dati su un altro account.</p>
      <label class="btn pri full rsfile">${ic('folder')}Scegli il file<input type="file" id="rsFile" accept="application/json,.json" hidden></label>
      <p class="muted xs" style="margin:0">Premium, punti e livelli non si ripristinano da file: restano legati all’account.</p></div>`;
    const c = rsCount(RST.docs), tot = Object.keys(RST.docs).length;
    return `${shTop('Ripristina i dati', esc(RST.name))}<div class="gap16">
      ${tot ? `<div class="card gap8"><p class="over">Nel file</p><div class="rslist">${c.map(([n, l]) => `<span><b>${n}</b> ${l}</span>`).join('')}${RST.docs.profile ? '<span>il tuo profilo</span>' : ''}</div></div>
      <p class="muted sm" style="margin:0">Gli elementi già presenti con lo stesso nome vengono sostituiti da quelli del file; tutto il resto rimane com’è.</p>
      <button class="btn pri full" data-act="rsGo">${ic('check')}Ripristina ${tot} element${tot === 1 ? 'o' : 'i'}</button>` : '<p class="note">In questo file non trovo dati di Armadio. Controlla di aver scelto il file giusto.</p>'}
      <button class="btn full" data-act="rsPick">Scegli un altro file</button></div>`;
  });
}
if (!window.__armRs) { window.__armRs = 1;
  document.addEventListener('change', async e => {
    if (!e.target || e.target.id !== 'rsFile') return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 80 * 1024 * 1024) return toast('File troppo grande');
    try { RST.docs = rsDocs(JSON.parse(await f.text())); RST.name = f.name; } catch { RST.docs = {}; RST.name = f.name; toast('Non riesco a leggere questo file'); }
    reSheet();
  }); }
/* ---------- Oggi: meteo dei prossimi giorni dentro la settimana, schede "per te" da scorrere ---------- */
const wkWx = (w, d) => { const f = w && w.auto !== false && (w.days || []).find(x => x.date === d); if (!f) return ''; const ci = COND.find(c => c[0] === f.cond) || COND[1]; return `<span class="wkw" aria-label="${esc(ci[1])}, massima ${f.max}°">${ic(ci[2])}${f.max}°</span>`; };
const perTe = list => { const c = list.filter(Boolean); if (!c.length) return ''; return c.length === 1 ? c[0] : `<div class="gap8"><p class="over oh" style="--oc:#E0A22A">${ic('spark')}Per te oggi</p><div class="perte" role="list">${c.map(x => `<div class="pt" role="listitem">${x}</div>`).join('')}</div></div>`; };
function shPrefs() {
  openSheet(() => { const p = S.profile, tg = (k, list) => list.map(v => `<button class="chip ${(p[k] || []).includes(v) ? 'on' : ''}" data-act="pT" data-k="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('');
    return `${shTop('Il tuo stile', 'Dress me e lo Stylist ne tengono conto')}<div class="gap16">
    <div class="gap8"><p class="over oh" style="--oc:#E2457E">${ic('spark')}Stili</p><div class="chips wrap">${tg('styles', STYLES)}</div></div>
    <div class="gap8"><p class="over oh" style="--oc:#4F7DF0">${ic('cal')}Occasioni</p><div class="chips wrap">${tg('occ', OCC.map(o => o[1]))}</div></div>
    <div class="gap8"><p class="over oh" style="--oc:#3FB37A">${ic('ruler')}Vestibilità</p><div class="chips wrap">${FITS.map(f => `<button class="chip ${p.fit === f ? 'on' : ''}" data-act="pF" data-v="${f}">${f}</button>`).join('')}</div></div>
    <button class="btn pri full" data-act="close">Fatto</button></div>`; });
}
/* ---------- consenso per l'AI: prima della prima richiesta l'app dice cosa parte, verso chi, e chiede il permesso ---------- */
const AIC = {wait: null};
const aicKey = () => 'armadio_ai_ok_' + ((typeof USER !== 'undefined' && USER && USER.id) || 'anon');
const aiConsented = () => { if (S.profile && S.profile.aiOk) return true; try { return !!localStorage.getItem(aicKey()); } catch { return false; } };
async function aiSetConsent(on) {
  try { on ? localStorage.setItem(aicKey(), String(Date.now())) : localStorage.removeItem(aicKey()); } catch {}
  if (S.profile) { if (on) S.profile.aiOk = Date.now(); else delete S.profile.aiOk; try { await saveProfile(); } catch {} }
}
function aiGate() {
  if (aiConsented()) return Promise.resolve();
  if (!AIC.wait) AIC.wait = new Promise((resolve, reject) => {
    const back = document.activeElement, box = document.createElement('div');
    box.className = 'aicons'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'aicT');
    box.innerHTML = `<div class="aicard gap12"><span class="aicic">${ic('spark')}</span><h2 id="aicT" style="margin:0">Prima di usare l’AI</h2>
      <p style="margin:0">Per riconoscere i capi, proporti outfit e rispondere alle tue domande, Armadio usa <b>OpenAI</b> (Stati Uniti), un servizio di intelligenza artificiale. Ogni volta che usi una funzione AI gli inviamo:</p>
      <ul class="aiclist"><li>le foto che scegli di analizzare (capi, trucchi, selfie per l’armocromia)</li><li>i dati dei tuoi capi e degli outfit (tipo, colore, stagione)</li><li>le tue preferenze di stile e le domande che scrivi</li></ul>
      <p class="muted sm" style="margin:0">Non inviamo il tuo nome, la tua email o la tua posizione. Secondo le sue condizioni, OpenAI non usa questi dati per addestrare i suoi modelli. Puoi cambiare idea quando vuoi da Tu › Account e dati › AI e privacy. <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
      <div class="row" style="gap:8px"><button class="btn full" data-aic="no">Non ora</button><button class="btn pri full" data-aic="ok">Consenti</button></div></div>`;
    const done = async ok => { box.remove(); document.removeEventListener('keydown', key, true); AIC.wait = null; try { back && back.focus && back.focus(); } catch {}
      if (ok) { await aiSetConsent(true); resolve(); } else reject(Object.assign(new Error('Senza il tuo permesso le funzioni AI restano spente. Puoi attivarle da Tu › Account e dati › AI e privacy.'), {code: 'ai_consent'})); };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); done(false); } };
    box.addEventListener('click', ev => { const b = ev.target.closest('[data-aic]'); if (b) done(b.dataset.aic === 'ok'); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(box); box.querySelector('[data-aic="ok"]').focus();
  });
  return AIC.wait;
}
function shAiPriv() {
  openSheet(() => { const on = aiConsented(); return `${shTop('AI e privacy', on ? 'Le funzioni AI sono attive' : 'Le funzioni AI sono spente')}
    <div class="gap12"><p style="margin:0">Le funzioni AI (riconoscimento dei capi, Stylist, armocromia, consulente, ${esc(botName())}) usano <b>OpenAI</b> (Stati Uniti). Quando le usi gli inviamo le foto che scegli di analizzare, i dati dei capi, le tue preferenze di stile e le domande che scrivi: mai nome, email o posizione.</p>
    <p class="muted sm" style="margin:0">${on ? 'Se revochi il permesso, l’app continua a funzionare ma senza AI: i capi li aggiungi a mano.' : 'Puoi dare il permesso ora oppure la prossima volta che tocchi una funzione AI.'} <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
    <button class="btn ${on ? 'danger' : 'pri'} full" data-act="aiPrivToggle">${on ? 'Revoca il permesso' : 'Consenti l’uso dell’AI'}</button></div>`; });
}
/* ---------- segnala una risposta dell'AI (Google Play: contenuti generati con l'AI) ---------- */
const AIF = {n: 0, t: {}, cur: null};
const aiFlag = (src, text) => { if (!text) return ''; if (AIF.n > 300) { AIF.t = {}; AIF.n = 0; } const id = 'f' + (++AIF.n); AIF.t[id] = {src, text: String(text).slice(0, 2000)};
  return `<button class="aiflag" data-act="aiFlagOpen" data-id="${id}" aria-label="Segnala questa risposta dell’AI">${ic('flag')}Segnala</button>`; };
const AIFW = [['offensivo', 'Offensiva o inappropriata'], ['falso', 'Sbagliata o fuorviante'], ['pericoloso', 'Pericolosa'], ['altro', 'Altro']];
function shAiFlag() {
  openSheet(() => `${shTop('Segnala la risposta', 'Ci aiuta a migliorare i filtri dell’AI')}
    <div class="gap12"><div class="chips">${AIFW.map(([k, l]) => `<button class="chip ${AIF.cur.why === k ? 'on' : ''}" data-act="aiFlagWhy" data-v="${k}" aria-pressed="${AIF.cur.why === k}">${esc(l)}</button>`).join('')}</div>
    <label class="f"><span>Vuoi aggiungere qualcosa? (facoltativo)</span><textarea id="aifNote" maxlength="300" rows="3">${esc(AIF.cur.note || '')}</textarea></label>
    <p class="muted xs" style="margin:0">Insieme alla segnalazione ci arriva il testo della risposta, per poterla controllare.</p>
    <button class="btn pri full" data-act="aiFlagSend" ${AIF.cur.why ? '' : 'disabled'}>Invia la segnalazione</button></div>`);
}
async function aiFlagSend() {
  const c = AIF.cur; if (!c || !c.why) return; const n = $('#aifNote'); c.note = n ? n.value.trim() : '';
  try { if (LIVE()) await api('POST', '/api/ai-report', {src: c.src, why: c.why, note: c.note || undefined, text: c.text}); closeSheet(); toast('Grazie: la segnalazione è arrivata'); }
  catch (e) { toast((e && e.message) || 'Non riesco a inviarla: riprova'); }
}
/* ---------- Premium: ripristino degli acquisti fatti con lo stesso account dello store ---------- */
async function premRestore() {
  const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases;
  if (P && P.restorePurchases) { await P.restorePurchases(); }
  await premSync(); render();
  toast(isPrem() ? 'Acquisti ripristinati: il Premium è attivo' : 'Nessun abbonamento attivo trovato per questo account dello store');
}
const premLegal = () => `<p class="muted xs prlegal" style="margin:0">L’abbonamento si rinnova automaticamente alla fine di ogni periodo, allo stesso prezzo, finché non lo disdici. Il pagamento è addebitato sul tuo account App Store o Google Play alla conferma dell’acquisto; puoi disdire dalle impostazioni dello store almeno 24 ore prima del rinnovo. <a href="/terms" target="_blank" rel="noopener">Termini di servizio</a> · <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>`;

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
const THEMES = [['argilla', 'Argilla', '#C8643E', '#F6F2EC'], ['ardesia', 'Ardesia', '#2F5D8A', '#EEF1F4'], ['oro', 'Oro', '#C9A13B', '#F8F3E6'], ['salvia', 'Salvia', '#7FA67F', '#F1F3EC'], ['cipria', 'Cipria', '#E08FA6', '#F8EFEC'], ['notte', 'Notte', '#3E5FA8', '#EEF1F6'], ['oliva', 'Oliva', '#9A9A3C', '#F2F0E6'], ['lavanda', 'Lavanda', '#9B82D6', '#F3F0F8'], ['bordeaux', 'Bordeaux', '#8E2F3C', '#F7F1EF'], ['ottanio', 'Ottanio', '#1F6F6B', '#EFF3F2']];
/* temi che si sbloccano tutti al livello 3 con gli obiettivi (Argilla e Ardesia sono per tutti).
   Con il Premium sono tutti subito disponibili, tranne Oro che resta il premio del livello 5. */
const THEME_LV = {salvia: 3, cipria: 3, notte: 3, lavanda: 3, oliva: 3, ottanio: 3, bordeaux: 3, oro: 5};
const themeOk = v => !S.profile || !THEME_LV[v] || hasLv(THEME_LV[v]) || S.profile.freeTheme === v || (v !== 'oro' && isPrem());
const lum = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const accentNow = () => { let v = ''; try { v = localStorage.getItem('armadio_accent') || ''; } catch {} v = (S.profile && S.profile.accent) || v || 'argilla'; return v === 'armo' || (THEMES.some(t => t[0] === v) && themeOk(v)) ? v : 'argilla'; };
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
  try { await load(); await premSync(); } catch { $('#app').innerHTML = '<p class="muted" style="padding-top:40vh;text-align:center">Non riesco a caricare i tuoi dati. Ricarica la pagina.</p>'; return; }
  render(); refreshWx(); setInterval(() => refreshWx(), 30 * 60e3);
})();

}
