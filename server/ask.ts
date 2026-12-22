// "Chiedi un parere a un'amica o a un amico".
//
// L'utente crea una domanda su un outfit ("Va bene per…?"), su due outfit ("Quale dei due?") o su un capo della wishlist
// ("Lo compro?"). Il server salva l'immagine del collage e crea un link casuale. Chi riceve il link lo apre nel browser, senza
// app e senza account, e risponde con un tocco (più un commento facoltativo). Le risposte tornano nell'app.
//
// Privacy: la pagina pubblica mostra solo le immagini scelte, la domanda e (se l'utente lo vuole) il suo nome.
// Il link scade dopo 7 giorni; domande, immagini e risposte si cancellano dopo 30 giorni o con l'account.
// I commenti di chi risponde li vede solo chi ha fatto la domanda.
//
// Variabili d'ambiente: APP_URL (indirizzo pubblico del server, per i link), APP_STORE_ID e PLAY_PACKAGE (per il
// pulsante "Scarica Armadio" nella pagina di chi risponde).
import type { Express, Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { storage } from "./storage";
import { isVerified } from "./verify";
import { isInappropriate, MODERATION_BLOCKED, MODERATION_DOWN } from "./services/moderation";
import { addReport } from "./insights";

const SYS = "__sistema__"; // stesso utente tecnico di billing.ts
const INDEX = "sys_asks"; // nell'account dell'utente: elenco dei suoi link (protetto, il client non lo scrive)
const DAY = 864e5, LIVE_DAYS = 7, KEEP_DAYS = 30, MAX_PER_DAY = 10, MAX_ANSWERS = 60;
const PIC = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/;

type Answer = { v: string; c: string; n: string; at: number; vid: string };
type Ask = {
  owner: string; kind: "ok" | "ab" | "buy"; q: string; who: string; labels: string[]; pics: string[];
  created: number; exp: number; closed: boolean; answers: Answer[]; seen: number;
  /** segnalazioni di chi ha ricevuto il link; con REPORTS_TO_HIDE persone diverse la domanda sparisce */
  reports?: { vid: string; why: string; at: number }[]; hidden?: boolean;
};
const REPORTS_TO_HIDE = 2;
const REPORT_WHY: Record<string, string> = { inadatto: "Contenuto sessuale o inadatto", offensivo: "Offensivo o violento", persona: "Mostra me o un'altra persona senza permesso", spam: "Spam o truffa", altro: "Altro" };
const VOTES: Record<Ask["kind"], [string, string][]> = {
  ok: [["si", "😍 Sì, perfetto"], ["forse", "🤔 Così così"], ["no", "🙅 Cambierei"]],
  ab: [["a", "Il primo"], ["b", "Il secondo"]],
  buy: [["si", "🛍️ Sì, prendilo"], ["forse", "🤔 Aspetta"], ["no", "🙅 Lascia stare"]],
};

const key = (t: string) => `sys_ask_${t}`;
const validToken = (t: string) => /^[A-Za-z0-9_-]{16}$/.test(t);
const getAsk = async (t: string) => (validToken(t) ? ((await storage.getDoc(SYS, key(t))) as Ask | undefined) : undefined);
const indexOf = async (userId: string) => ((await storage.getDoc(userId, INDEX)) as { list: string[] } | undefined)?.list || [];
const baseUrl = (req: Request) => (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
const isOpen = (a: Ask, now = Date.now()) => !a.closed && !a.hidden && a.exp > now;
const visible = (a: Ask | undefined): a is Ask => !!a && !a.hidden && Date.now() - a.created <= KEEP_DAYS * DAY;
const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// limite semplice in memoria (per le risposte anonime)
const hits = new Map<string, number[]>();
function limited(k: string, max: number, windowMs: number) {
  const now = Date.now(), r = (hits.get(k) || []).filter((t) => now - t < windowMs);
  if (r.length >= max) { hits.set(k, r); return true; }
  r.push(now); hits.set(k, r);
  if (hits.size > 20000) hits.clear();
  return false;
}

/** Cancella una domanda con le sue immagini. */
async function dropAsk(t: string, a?: Ask) {
  a = a || (await getAsk(t));
  if (a) for (const h of a.pics) await storage.deleteBlob(a.owner, h).catch(() => {});
  await storage.deleteDoc(SYS, key(t));
}
/** Toglie dall'elenco le domande più vecchie di 30 giorni. */
async function tidy(userId: string) {
  const list = await indexOf(userId), keep: string[] = [], now = Date.now();
  for (const t of list) {
    const a = await getAsk(t);
    if (!a) continue;
    if (now - a.created > KEEP_DAYS * DAY) await dropAsk(t, a); else keep.push(t);
  }
  if (keep.length !== list.length) await storage.putDoc(userId, INDEX, { list: keep });
  return keep;
}
/** Con l'eliminazione dell'account: via tutte le domande dell'utente. */
export async function deleteAsksOf(userId: string) {
  for (const t of await indexOf(userId)) await dropAsk(t).catch(() => {});
}

const createSchema = z.object({
  kind: z.enum(["ok", "ab", "buy"]),
  q: z.string().trim().min(2).max(100),
  labels: z.array(z.string().trim().max(60)).max(2),
  pics: z.array(z.string().max(900_000)).min(1).max(2),
  name: z.string().trim().max(30).optional(),
});
const reportSchema = z.object({
  why: z.string().max(20),
  note: z.string().trim().max(300).optional(),
  vid: z.string().regex(/^[A-Za-z0-9]{8,40}$/),
});
const answerSchema = z.object({
  v: z.string().max(10),
  c: z.string().trim().max(200).optional(),
  n: z.string().trim().max(30).optional(),
  vid: z.string().regex(/^[A-Za-z0-9]{8,40}$/),
});

/** Pagina e risposte di chi riceve il link: senza accesso. Va registrata prima del controllo di accesso. */
export function registerAskPublic(app: Express) {
  app.get("/a/:t/:i(\\d).jpg", async (req, res) => {
    const a = await getAsk(req.params.t), h = a?.pics[Number(req.params.i)];
    if (!visible(a) || !h) return res.status(404).end();
    const b = await storage.getBlob(a.owner, h);
    if (!b) return res.status(404).end();
    res.setHeader("Content-Type", b.mime);
    res.setHeader("Cache-Control", "private, max-age=600"); // breve: una foto nascosta dopo una segnalazione sparisce presto
    res.setHeader("X-Robots-Tag", "noindex");
    res.send(b.data);
  });

  app.get("/a/:t", async (req, res) => {
    const a = await getAsk(req.params.t);
    const nonce = crypto.randomBytes(12).toString("base64");
    res.setHeader("Content-Security-Policy", `default-src 'none'; img-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    res.type("html").send(askPage(visible(a) ? a : undefined, req.params.t, nonce, baseUrl(req)));
  });

  app.post("/api/a/:t", async (req, res) => {
    if (limited(`ip:${req.ip}`, 40, 3600e3)) return res.status(429).json({ error: "Troppe risposte, riprova più tardi." });
    const a = await getAsk(req.params.t);
    if (!a || !isOpen(a)) return res.status(410).json({ error: "Questa domanda è chiusa." });
    const p = answerSchema.safeParse(req.body);
    if (!p.success || !VOTES[a.kind].some(([k]) => k === p.data.v)) return res.status(400).json({ error: "Risposta non valida." });
    const ans: Answer = { v: p.data.v, c: p.data.c || "", n: p.data.n || "", at: Date.now(), vid: p.data.vid };
    if (ans.c || ans.n) {
      try { if (await isInappropriate({ text: [ans.n, ans.c].filter(Boolean).join("\n") })) return res.status(422).json({ error: "Il commento non può essere inviato: sembra offensivo o inadatto." }); }
      catch { return res.status(503).json({ error: MODERATION_DOWN }); }
    }
    const i = a.answers.findIndex((x) => x.vid === ans.vid);
    if (i >= 0) a.answers[i] = ans; // ha cambiato idea
    else if (a.answers.length >= MAX_ANSWERS) return res.status(409).json({ error: "Questa domanda ha già tante risposte." });
    else a.answers.push(ans);
    await storage.putDoc(SYS, key(req.params.t), a);
    res.json({ ok: true, tally: tally(a) });
  });

  // Segnala: chi riceve il link può segnalare la domanda. I soci ricevono un messaggio (pannello e email);
  // con REPORTS_TO_HIDE segnalazioni da persone diverse la domanda viene nascosta subito, in attesa di controllo.
  app.post("/api/a/:t/report", async (req, res) => {
    if (limited(`rep:${req.ip}`, 10, 3600e3)) return res.status(429).json({ error: "Troppe segnalazioni, riprova più tardi." });
    const p = reportSchema.safeParse(req.body);
    if (!p.success || !REPORT_WHY[p.data.why]) return res.status(400).json({ error: "Segnalazione non valida." });
    const t = String(req.params.t), a = await getAsk(t);
    if (!visible(a)) return res.json({ ok: true });
    a.reports ||= [];
    if (a.reports.some((r) => r.vid === p.data.vid)) return res.json({ ok: true });
    a.reports.push({ vid: p.data.vid, why: p.data.why, at: Date.now() });
    if (new Set(a.reports.map((r) => r.vid)).size >= REPORTS_TO_HIDE) a.hidden = true;
    await storage.putDoc(SYS, key(t), a);
    const owner = await storage.getUser(a.owner).catch(() => undefined);
    await addReport({
      msg: `Segnalazione su "Chiedi un parere": ${REPORT_WHY[p.data.why]}${p.data.note ? `\nNota: ${p.data.note}` : ""}\nDomanda: "${a.q}"\nLink: ${baseUrl(req)}/a/${t}\nSegnalazioni: ${a.reports.length}${a.hidden ? " · già nascosta in automatico" : ""}`,
      account: owner?.username || "", ref: t,
    }).catch((e) => console.error("[Segnala]", e));
    res.json({ ok: true });
  });
}

/** Soci: se una domanda è nascosta (null se non esiste più). */
export async function askHiddenState(t: string) {
  const a = await getAsk(t);
  return a ? !!a.hidden : null;
}

/** Soci: nascondere o rimettere visibile una domanda segnalata. */
export async function setAskHidden(t: string, hidden: boolean) {
  const a = await getAsk(t);
  if (!a) return false;
  a.hidden = hidden;
  await storage.putDoc(SYS, key(t), a);
  return true;
}

const tally = (a: Ask) => Object.fromEntries(VOTES[a.kind].map(([k]) => [k, a.answers.filter((x) => x.v === k).length]));
const forOwner = (t: string, a: Ask, base: string) => ({
  token: t, url: `${base}/a/${t}`, kind: a.kind, q: a.q, who: a.who, labels: a.labels,
  pics: a.pics.map((_, i) => `/a/${t}/${i}.jpg`), created: a.created, exp: a.exp, open: isOpen(a), closed: a.closed,
  tally: tally(a), answers: a.answers.slice().sort((x, y) => y.at - x.at).map(({ v, c, n, at }) => ({ v, c, n, at })),
  unseen: Math.max(0, a.answers.length - (a.seen || 0)),
});

/** Rotte dell'utente (con accesso). */
export function registerAsk(app: Express, currentUserId: (req: Request) => string) {
  app.get("/api/ask", async (req, res) => {
    const userId = currentUserId(req), base = baseUrl(req), out = [];
    for (const t of await tidy(userId)) { const a = await getAsk(t); if (a) out.push(forOwner(t, a, base)); }
    out.sort((x, y) => y.created - x.created);
    res.json({ asks: out, unseen: out.reduce((n, a) => n + a.unseen, 0) });
  });

  app.post("/api/ask", async (req, res) => {
    const userId = currentUserId(req);
    const p = createSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Domanda non valida." });
    const { kind, q, labels, pics, name } = p.data;
    if (!(await isVerified(userId))) return res.status(403).json({ error: "Prima conferma la tua email: trovi il link nella posta (o chiedine un altro da Tu).", verify: true });
    if (pics.length !== (kind === "ab" ? 2 : 1)) return res.status(400).json({ error: "Immagini non valide." });
    const list = await tidy(userId), now = Date.now();
    let today = 0;
    for (const t of list) { const a = await getAsk(t); if (a && now - a.created < DAY) today++; }
    if (today >= MAX_PER_DAY) return res.status(429).json({ error: `Puoi creare al massimo ${MAX_PER_DAY} domande al giorno.` });
    const okPics = pics.every((d) => PIC.test(d));
    if (!okPics) return res.status(400).json({ error: "Immagine non valida." });
    try {
      if (await isInappropriate({ text: [q, ...labels, name || ""].filter(Boolean).join("\n"), images: pics })) {
        console.warn("[Moderazione] domanda bloccata per", userId);
        return res.status(422).json({ error: MODERATION_BLOCKED, moderated: true });
      }
    } catch { return res.status(503).json({ error: MODERATION_DOWN }); }
    const hashes: string[] = [];
    for (const d of pics) {
      const m = PIC.exec(d);
      if (!m) return res.status(400).json({ error: "Immagine non valida." });
      const data = Buffer.from(m[1], "base64");
      if (data.length > 600_000 || data[0] !== 0xff || data[1] !== 0xd8) return res.status(400).json({ error: "Immagine non valida." });
      const h = crypto.createHash("sha256").update(data).digest("hex").slice(0, 32);
      await storage.putBlob(userId, h, "image/jpeg", data);
      hashes.push(h);
    }
    const t = crypto.randomBytes(12).toString("base64url");
    const a: Ask = { owner: userId, kind, q, who: name || "", labels: labels.slice(0, hashes.length), pics: hashes, created: now, exp: now + LIVE_DAYS * DAY, closed: false, answers: [], seen: 0 };
    await storage.putDoc(SYS, key(t), a);
    await storage.putDoc(userId, INDEX, { list: [t, ...list] });
    res.status(201).json({ ask: forOwner(t, a, baseUrl(req)) });
  });

  const mine = async (req: Request, res: Response) => {
    const t = String(req.params.t), userId = currentUserId(req);
    const a = await getAsk(t);
    if (!a || a.owner !== userId) { res.status(404).json({ error: "Domanda non trovata." }); return null; }
    return { t, a, userId };
  };
  app.post("/api/ask/:t/seen", async (req, res) => {
    const m = await mine(req, res); if (!m) return;
    m.a.seen = m.a.answers.length; await storage.putDoc(SYS, key(m.t), m.a); res.status(204).end();
  });
  app.post("/api/ask/:t/close", async (req, res) => {
    const m = await mine(req, res); if (!m) return;
    m.a.closed = true; await storage.putDoc(SYS, key(m.t), m.a); res.json({ ask: forOwner(m.t, m.a, baseUrl(req)) });
  });
  app.delete("/api/ask/:t", async (req, res) => {
    const m = await mine(req, res); if (!m) return;
    await dropAsk(m.t, m.a);
    await storage.putDoc(m.userId, INDEX, { list: (await indexOf(m.userId)).filter((x) => x !== m.t) });
    res.status(204).end();
  });
}

// ------------------------------------------------------------ la pagina che vede chi riceve il link
function askPage(a: Ask | undefined, t: string, nonce: string, base: string) {
  const st = process.env.APP_STORE_ID, pl = process.env.PLAY_PACKAGE;
  const cta = st || pl
    ? `${st ? `<a class="store" href="https://apps.apple.com/app/id${esc(st)}">App Store</a>` : ""}${pl ? `<a class="store" href="https://play.google.com/store/apps/details?id=${esc(pl)}">Google Play</a>` : ""}`
    : `<a class="store" href="${esc(base)}/">Scopri Armadio</a>`;
  const title = a ? `${a.who ? esc(a.who) + " ti chiede" : "Ti chiedono"} un parere` : "Domanda non trovata";
  const head = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${title} · Armadio</title><meta property="og:title" content="${title}"><meta property="og:description" content="${a ? esc(a.q) : ""} · Rispondi con un tocco, senza scaricare niente.">
${a ? `<meta property="og:image" content="${esc(base)}/a/${esc(t)}/0.jpg">` : ""}
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#F5F0EA;color:#1A1714;line-height:1.45}
main{max-width:520px;margin:0 auto;padding:28px 18px 40px}.over{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8A7F76;font-weight:700;margin:0 0 6px}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:32px;line-height:1.1;margin:0 0 18px}
.pics{display:grid;gap:10px}.pics.two{grid-template-columns:1fr 1fr}.pic{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.pic img{display:block;width:100%;height:auto}.pic b{display:block;padding:8px 12px;font-size:14px}
.votes{display:grid;gap:10px;margin:20px 0 14px}.votes.two{grid-template-columns:1fr 1fr}
button.v{font:inherit;font-size:17px;font-weight:600;padding:15px 12px;border-radius:14px;border:1.5px solid #E3D9CF;background:#FFFDFA;color:#1A1714;cursor:pointer}
button.v.on{border-color:#C8643E;background:#F6E2D8}label{display:block;font-size:14px;color:#6A625B;margin:12px 0 6px}
input,textarea{width:100%;font:inherit;font-size:16px;padding:11px 13px;border-radius:12px;border:1px solid #E3D9CF;background:#fff;color:#1A1714}textarea{min-height:70px;resize:vertical}
.send{width:100%;margin-top:14px;font:inherit;font-size:17px;font-weight:700;padding:15px;border:0;border-radius:99px;background:#1A1714;color:#fff;cursor:pointer}.send:disabled{opacity:.4}
.done{text-align:center;padding:24px 10px}.done h2{font-family:Georgia,serif;font-weight:400;font-size:28px;margin:0 0 8px}.bars{margin:16px 0;text-align:left}
.bar{display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:14px;margin:8px 0}.bar i{grid-column:1/-1;height:8px;border-radius:99px;background:#E9E0D7;overflow:hidden}.bar i em{display:block;height:100%;background:#C8643E}
.rep{margin-top:26px;font-size:14px;color:#6A625B}.rep summary{cursor:pointer;text-decoration:underline}.rep select{width:100%;padding:10px;border-radius:12px;border:1px solid #E3DAD0;font:inherit;background:#FFFDFA}.foot{margin-top:30px;padding:18px;border-radius:18px;background:#FFFDFA;text-align:center;font-size:14px;color:#6A625B}.store{display:inline-block;margin:10px 4px 0;padding:10px 16px;border-radius:99px;background:#C8643E;color:#fff;text-decoration:none;font-weight:700}
.err{color:#B3261E;font-size:14px;min-height:20px;margin:8px 0 0}.hide{display:none}.small{font-size:12px;color:#8A7F76;margin-top:14px}
</style></head><body><main>`;
  const foot = `<div class="foot">Armadio ti aiuta a usare di più i vestiti che hai già.<br>${cta}</div><p class="small">Le tue risposte le vede solo chi ti ha mandato il link. <a href="${esc(base)}/privacy">Privacy</a></p></main></body></html>`;
  if (!a) return head + `<p class="over">Armadio</p><h1>Questa domanda non c’è più</h1><p>Il link è scaduto o è stato cancellato.</p>` + foot;
  const votes = VOTES[a.kind], open = isOpen(a);
  const pics = a.pics.map((_, i) => `<div class="pic"><img src="/a/${esc(t)}/${i}.jpg" alt="${esc(a.labels[i] || "Outfit")}">${a.kind === "ab" ? `<b>${i ? "2" : "1"} · ${esc(a.labels[i] || "")}</b>` : ""}</div>`).join("");
  const data = JSON.stringify({ t, votes, open }).replace(/</g, "\\u003c");
  return head + `<p class="over">${a.who ? esc(a.who) + " ti chiede un parere" : "Ti chiedono un parere"}</p><h1>${esc(a.q)}</h1>
<div class="pics ${a.kind === "ab" ? "two" : ""}">${pics}</div>
<div id="form" class="${open ? "" : "hide"}"><div class="votes ${votes.length === 2 ? "two" : ""}">${votes.map(([k, l]) => `<button class="v" data-v="${k}">${esc(l)}</button>`).join("")}</div>
<label for="c">Un consiglio? (facoltativo)</label><textarea id="c" maxlength="200" placeholder="Es. con le scarpe nere starebbe meglio"></textarea>
<label for="n">Il tuo nome (facoltativo)</label><input id="n" maxlength="30" autocomplete="given-name" placeholder="Così sa chi ha risposto">
<button class="send" id="send" disabled>Invia il parere</button><p class="err" id="err"></p></div>
<div id="done" class="done hide"><h2>Grazie! 💛</h2><p>Il tuo parere è arrivato.</p><div class="bars" id="bars"></div><p class="small">Puoi cambiare idea e rispondere di nuovo finché la domanda è aperta.</p></div>
${open ? "" : `<p class="done">Questa domanda è chiusa: grazie lo stesso!</p>`}
<details class="rep" id="rep"><summary>Segnala un contenuto inadatto</summary>
<label for="why">Cosa c'è che non va?</label><select id="why">${Object.entries(REPORT_WHY).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select>
<label for="note">Vuoi aggiungere qualcosa? (facoltativo)</label><textarea id="note" maxlength="300"></textarea>
<button class="send" id="repSend">Invia la segnalazione</button><p class="err" id="repErr"></p></details>
<p class="done hide" id="repDone">Grazie: la segnalazione è arrivata e la controlliamo al più presto.</p>
<script nonce="${nonce}">(function(){var D=${data},sel=null,vid;try{vid=localStorage.getItem('armadio_vid')}catch(e){}
if(!vid){vid=Array.from(crypto.getRandomValues(new Uint8Array(12)),function(b){return('0'+b.toString(16)).slice(-2)}).join('');try{localStorage.setItem('armadio_vid',vid)}catch(e){}}
var bs=document.querySelectorAll('button.v'),send=document.getElementById('send'),err=document.getElementById('err');
bs.forEach(function(b){b.addEventListener('click',function(){sel=b.getAttribute('data-v');bs.forEach(function(x){x.classList.toggle('on',x===b)});send.disabled=false})});
send.addEventListener('click',function(){if(!sel)return;send.disabled=true;err.textContent='';
fetch('/api/a/'+D.t,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({v:sel,c:document.getElementById('c').value,n:document.getElementById('n').value,vid:vid})})
.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'Invio non riuscito');return j})})
.then(function(j){var tot=0,k,box=document.getElementById('bars');for(k in j.tally)tot+=j.tally[k];box.textContent='';
D.votes.forEach(function(v){var n=j.tally[v[0]]||0,d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b'),i=document.createElement('i'),e=document.createElement('em');
d.className='bar';s.textContent=v[1];b.textContent=n;e.style.width=(tot?Math.round(n/tot*100):0)+'%';i.appendChild(e);d.appendChild(s);d.appendChild(b);d.appendChild(i);box.appendChild(d)});document.getElementById('form').classList.add('hide');document.getElementById('done').classList.remove('hide');window.scrollTo(0,0)})
.catch(function(e){err.textContent=e.message;send.disabled=false})});
var rs=document.getElementById('repSend');rs.addEventListener('click',function(){rs.disabled=true;
fetch('/api/a/'+D.t+'/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({why:document.getElementById('why').value,note:document.getElementById('note').value,vid:vid})})
.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'Invio non riuscito');return j})})
.then(function(){document.getElementById('rep').classList.add('hide');document.getElementById('repDone').classList.remove('hide')})
.catch(function(e){document.getElementById('repErr').textContent=e.message;rs.disabled=false})});})();</script>` + foot;
}
