// Statistiche d'uso, segnalazione degli errori e messaggi "Scrivici".
//
// STATISTICHE: pseudonime e solo aggregate. Al posto dell'id dell'utente si salva un codice ricavato con una chiave
// segreta del server (non si può risalire all'utente senza la chiave), e solo per contare utenti attivi e ritorni.
// Niente servizi esterni, niente identificativi del telefono. I dati più vecchi di 13 mesi vengono cancellati.
//
// ERRORI: l'app manda gli errori JavaScript (messaggio, pagina, primo pezzo della traccia), il server aggiunge i
// propri. Massimo 200 al giorno. Servono solo a correggere i bug.
//
// SCRIVICI: i messaggi degli utenti si leggono nel pannello dei soci; se FEEDBACK_EMAIL è impostata arrivano anche
// per email (con Resend, vedi services/email.ts).
//
// Variabili d'ambiente:
//   STATS_SECRET     chiave per i codici pseudonimi (se manca si usa SESSION_SECRET)
//   FEEDBACK_EMAIL   indirizzo a cui inviare i messaggi di "Scrivici" (se vuota: l'email dell'app)
import type { Express, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { z } from "zod";
import { storage } from "./storage";
import { SYS_USER, isAdmin } from "./billing";
import { createRateLimiter } from "./auth";
import { sendEmail } from "./services/email";
import { setAskHidden, askHiddenState } from "./ask";
import { noteError } from "./alerts";

const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const pseudo = (userId: string) =>
  crypto.createHmac("sha256", process.env.STATS_SECRET || process.env.SESSION_SECRET || "armadio").update(userId).digest("base64url").slice(0, 12);
const sysDoc = async <T>(key: string) => (await storage.getDoc(SYS_USER, key)) as T | undefined;

// ------------------------------------------------------------ statistiche (in memoria, salvate ogni minuto)
/** Funzioni che l'app può segnalare (tutto il resto viene ignorato). */
export const EVENTS = [
  "capoSalvato", "outfitSalvato", "indossatoOggi", "dressMe", "stylist", "valigia", "agenda", "obiettivo", "wishlist",
  "trucco", "taglie", "armocromia", "tema", "premiumVisto", "videoGuardato", "condividi", "esporta", "scrivici", "parere",
] as const;
type Buf = { act: Map<string, Set<string>>; nw: Map<string, Set<string>>; feat: Map<string, Map<string, number>> };
const buf: Buf = { act: new Map(), nw: new Map(), feat: new Map() };
const seenToday = new Map<string, string>(); // utente -> ultimo giorno già contato (per non ripetere)
const add = <T>(m: Map<string, T>, k: string, mk: () => T) => { let v = m.get(k); if (!v) m.set(k, (v = mk())); return v; };

export function countFeature(name: string, n = 1, d = day()) {
  const f = add(buf.feat, d, () => new Map<string, number>());
  f.set(name, (f.get(name) || 0) + n);
}
async function markActive(userId: string) {
  const d = day();
  if (seenToday.get(userId) === d) return;
  seenToday.set(userId, d);
  if (seenToday.size > 50000) seenToday.clear();
  const h = pseudo(userId);
  add(buf.act, d, () => new Set()).add(h);
  const u = await storage.getUser(userId).catch(() => undefined);
  if (u?.createdAt && day(new Date(u.createdAt).getTime()) === d) add(buf.nw, d, () => new Set()).add(h);
}

let lastClean = "";
export async function statsFlush() {
  const jobs: Promise<unknown>[] = [];
  for (const [kind, m] of [["act", buf.act], ["new", buf.nw]] as const) {
    for (const [d, set] of Array.from(m.entries())) {
      if (!set.size) continue;
      const key = `sys_${kind}_${d}`, items = Array.from(set);
      set.clear();
      jobs.push((async () => {
        const cur = (await sysDoc<{ u: string[] }>(key))?.u || [];
        await storage.putDoc(SYS_USER, key, { u: Array.from(new Set(cur.concat(items))) });
      })());
    }
    m.clear();
  }
  for (const [d, f] of Array.from(buf.feat.entries())) {
    if (!f.size) continue;
    const key = `sys_feat_${d}`, items = Array.from(f.entries());
    f.clear();
    jobs.push((async () => {
      const cur = (await sysDoc<Record<string, number>>(key)) || {};
      for (const [k, n] of items) cur[k] = (cur[k] || 0) + n;
      await storage.putDoc(SYS_USER, key, cur);
    })());
  }
  buf.feat.clear();
  await Promise.all(jobs);
  // Una volta al giorno: via statistiche ed errori più vecchi di 13 mesi
  const today = day();
  if (lastClean !== today) {
    lastClean = today;
    const limit = day(Date.now() - 396 * 864e5);
    const old = (await storage.getDocs(SYS_USER)).filter((x) => {
      const m = /^sys_(act|new|feat|err)_(\d{4}-\d{2}-\d{2})$/.exec(x.key);
      return m && m[2] < limit;
    });
    for (const x of old) await storage.deleteDoc(SYS_USER, x.key);
    // messaggi di "Scrivici" più vecchi di 24 mesi
    const fbLimit = Date.now() - 730 * 864e5;
    for (const x of (await storage.getDocs(SYS_USER)).filter((x) => x.key.startsWith("sys_fb_"))) {
      if (((x.value as any)?.at || 0) < fbLimit) await storage.deleteDoc(SYS_USER, x.key);
    }
  }
}
setInterval(() => { statsFlush().catch((e) => console.error("[Statistiche]", e)); }, 60e3).unref();

// ------------------------------------------------------------ errori
const errBuf: Record<string, unknown>[] = [];
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
/** Salva un errore (dell'app o del server). Nessun dato personale: solo messaggio, pagina e traccia. */
export function recordError(e: { src: "app" | "server"; msg: string; stack?: string; where?: string; ver?: string; ua?: string }) {
  if (e.src === "app") noteError("app", e.msg.slice(0, 120));
  if (errBuf.length >= 50) return;
  errBuf.push({ at: Date.now(), src: e.src, msg: clip(e.msg, 300), stack: clip(e.stack, 1200), where: clip(e.where, 120), ver: clip(e.ver, 20), ua: clip(e.ua, 120) });
  if (errBuf.length === 1) setTimeout(() => { errFlush().catch(() => {}); }, 5e3).unref();
}
async function errFlush() {
  if (!errBuf.length) return;
  const items = errBuf.splice(0);
  const key = `sys_err_${day()}`;
  const cur = (await sysDoc<{ list: any[] }>(key))?.list || [];
  // errori uguali si contano una volta sola, con il numero di ripetizioni
  for (const it of items) {
    const same = cur.find((c) => c.msg === it.msg && c.where === it.where && c.src === it.src);
    if (same) { same.n = (same.n || 1) + 1; same.last = it.at; } else if (cur.length < 200) cur.push({ ...it, n: 1 });
  }
  await storage.putDoc(SYS_USER, key, { list: cur });
}

// ------------------------------------------------------------ rotte
const errLimiter = createRateLimiter(20, 60 * 60 * 1000); // 20 segnalazioni l'ora per indirizzo
const fbLimiter = createRateLimiter(5, 24 * 60 * 60 * 1000); // 5 messaggi al giorno per utente
const errSchema = z.object({
  msg: z.string().min(1).max(2000), stack: z.string().max(5000).optional(), where: z.string().max(500).optional(),
  ver: z.string().max(40).optional(),
});
const fbSchema = z.object({
  type: z.enum(["problema", "idea", "altro"]),
  msg: z.string().trim().min(3, "Scrivi qualcosa in più").max(3000),
  reply: z.string().trim().email("Email non valida").max(200).optional().or(z.literal("")),
  tech: z.string().max(1500).optional(),
});
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** Rotte senza accesso: segnalazione errori (anche dalla pagina di accesso). */
/** Segnalazione di un contenuto: finisce tra i messaggi del pannello dei soci e arriva per email. */
export async function addReport(r: { msg: string; account: string; ref?: string }) {
  const fb = { at: Date.now(), type: "segnalazione", msg: r.msg, reply: "", tech: "", account: r.account, ref: r.ref || "", done: false };
  const id = `${fb.at.toString(36)}${crypto.randomBytes(3).toString("hex")}`;
  await storage.putDoc(SYS_USER, `sys_fb_${id}`, fb);
  countFeature("segnalazione");
  const to = process.env.FEEDBACK_EMAIL || "u5288456978@gmail.com";
  sendEmail({
    to, subject: "[Armadio] Segnalazione di un contenuto",
    text: `${fb.msg}\n\nAccount: ${fb.account}${fb.ref ? "\nPuoi nasconderlo da Tu › Uso dell'app › Messaggi." : ""}`,
    html: `<p style="white-space:pre-wrap">${esc(fb.msg)}</p><p>Account: ${esc(fb.account)}${fb.ref ? "<br>Puoi nasconderlo da Tu › Uso dell'app › Messaggi." : ""}</p>`,
  }).catch((e) => console.error("[Segnala] email non inviata", e));
}

export function registerInsightsPublic(app: Express) {
  app.post("/api/errors", (req, res) => {
    if (errLimiter.hit(`ip:${req.ip}`)) return res.status(204).end();
    const p = errSchema.safeParse(req.body);
    if (p.success) recordError({ src: "app", ...p.data, ua: String(req.headers["user-agent"] || "") });
    res.status(204).end();
  });
}

/** Rotte con accesso: attività, eventi, Scrivici, pannello dei soci. Va registrata dopo il controllo di accesso. */
export function registerInsights(app: Express, currentUserId: (req: Request) => string) {
  // ogni richiesta di un utente collegato vale come "attivo oggi"
  app.use("/api", (req: Request, _res: Response, next: NextFunction) => {
    const id = req.session?.userId;
    if (id) {
      markActive(id).catch(() => {});
      if (req.method === "POST" && req.path.startsWith("/ai/")) countFeature("ia:" + req.path.slice(4).split("/")[0]);
    }
    next();
  });

  app.post("/api/ev", (req, res) => {
    const e = String(req.body?.e || "");
    if ((EVENTS as readonly string[]).includes(e) || /^vista:[a-z]{2,16}$/.test(e)) countFeature(e);
    res.status(204).end();
  });

  app.post("/api/feedback", async (req, res) => {
    const userId = currentUserId(req);
    if (fbLimiter.hit(`u:${userId}`)) return res.status(429).json({ error: "Hai già scritto molto oggi: riprova domani." });
    const p = fbSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || "Messaggio non valido." });
    const user = await storage.getUser(userId);
    const fb = { at: Date.now(), type: p.data.type, msg: p.data.msg, reply: p.data.reply || "", tech: p.data.tech || "", account: user?.username || "", done: false };
    const id = `${fb.at.toString(36)}${crypto.randomBytes(3).toString("hex")}`;
    await storage.putDoc(SYS_USER, `sys_fb_${id}`, fb);
    countFeature("scrivici");
    const to = process.env.FEEDBACK_EMAIL || "u5288456978@gmail.com";
    if (to) {
      const label = { problema: "Problema", idea: "Idea", altro: "Messaggio" }[fb.type];
      sendEmail({
        to,
        subject: `[Armadio] ${label} da ${fb.reply || fb.account}`,
        text: `${fb.msg}\n\nRispondi a: ${fb.reply || fb.account}\nAccount: ${fb.account}\n\n${fb.tech}`,
        html: `<p style="white-space:pre-wrap">${esc(fb.msg)}</p><p>Rispondi a: ${esc(fb.reply || fb.account)}<br>Account: ${esc(fb.account)}</p><pre style="color:#777;font-size:12px">${esc(fb.tech)}</pre>`,
      }).catch((e) => console.error("[Scrivici] email non inviata", e));
    }
    res.status(201).json({ ok: true });
  });

  // Segnala una risposta dell'AI (regole di Google Play per i contenuti generati con l'AI)
  const aiRepSchema = z.object({ src: z.enum(["stylist", "armocromia", "consulente", "consigli", "assistente"]), why: z.enum(["offensivo", "falso", "pericoloso", "altro"]), note: z.string().trim().max(300).optional(), text: z.string().max(2000) });
  const AI_SRC: Record<string, string> = { stylist: "Stylist", armocromia: "Armocromia", consulente: "Consulente di stile", consigli: "Consigli di acquisto", assistente: "Assistente" };
  const AI_WHY: Record<string, string> = { offensivo: "Offensiva o inappropriata", falso: "Sbagliata o fuorviante", pericoloso: "Pericolosa", altro: "Altro" };
  app.post("/api/ai-report", async (req, res) => {
    const userId = currentUserId(req);
    if (fbLimiter.hit(`rep:${userId}`)) return res.status(429).json({ error: "Hai già inviato molte segnalazioni oggi: riprova domani." });
    const p = aiRepSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Segnalazione non valida." });
    const user = await storage.getUser(userId);
    await addReport({ msg: `Risposta dell'AI segnalata (${AI_SRC[p.data.src]}): ${AI_WHY[p.data.why]}${p.data.note ? `\nNota: ${p.data.note}` : ""}\n\nRisposta:\n${p.data.text}`, account: user?.username || "" });
    res.status(201).json({ ok: true });
  });

  // ---------------------------------------------------------- pannello dei soci: uso dell'app, errori, messaggi
  app.get("/api/admin/uso", async (req, res) => {
    if (!(await isAdmin(currentUserId(req)))) return res.status(403).json({ error: "Riservato ai soci." });
    await statsFlush().catch(() => {});
    await errFlush().catch(() => {});
    const sys = await storage.getDocs(SYS_USER);
    const get = (k: string) => sys.find((d) => d.key === k)?.value as any;
    const users = (k: string) => new Set<string>(get(k)?.u || []);
    const now = Date.now(), dd = (i: number) => day(now - i * 864e5);
    const union = (from: number, n: number) => { const s = new Set<string>(); for (let i = from; i < from + n; i++) users(`sys_act_${dd(i)}`).forEach((x) => s.add(x)); return s; };

    const days = Array.from({ length: 30 }, (_, i) => dd(29 - i)).map((d) => ({ day: d, active: users(`sys_act_${d}`).size, new: users(`sys_new_${d}`).size }));
    // Ritorno: tra chi si è iscritto in un certo periodo, quanti sono tornati dopo N giorni
    const ret = (n: number) => {
      let base = 0, back = 0;
      for (let i = n; i < n + 28; i++) {
        const cohort = users(`sys_new_${dd(i)}`);
        if (!cohort.size) continue;
        const later = users(`sys_act_${dd(i - n)}`);
        base += cohort.size;
        cohort.forEach((x) => { if (later.has(x)) back++; });
      }
      return base ? Math.round((back / base) * 100) : null;
    };
    const feats: Record<string, number> = {};
    for (let i = 0; i < 30; i++) for (const [k, n] of Object.entries(get(`sys_feat_${dd(i)}`) || {})) feats[k] = (feats[k] || 0) + Number(n);
    const errors = sys.filter((d) => d.key.startsWith("sys_err_")).sort((a, b) => (a.key < b.key ? 1 : -1)).slice(0, 7)
      .flatMap((d) => (d.value as any).list || []).sort((a: any, b: any) => (b.last || b.at) - (a.last || a.at)).slice(0, 40);
    const feedback = sys.filter((d) => d.key.startsWith("sys_fb_")).map((d) => ({ id: d.key.slice(7), ...(d.value as any) }))
      .sort((a, b) => b.at - a.at).slice(0, 50);
    for (const f of feedback) if (f.ref) f.hidden = await askHiddenState(f.ref);

    res.json({
      today: union(0, 1).size, week: union(0, 7).size, month: union(0, 30).size,
      newWeek: Array.from({ length: 7 }, (_, i) => users(`sys_new_${dd(i)}`).size).reduce((a, b) => a + b, 0),
      retention: { d1: ret(1), d7: ret(7), d30: ret(30) },
      days,
      features: Object.entries(feats).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, n]) => ({ name, n })),
      errors, feedback,
    });
  });

  app.post("/api/admin/ask/:t/hidden", async (req, res) => {
    if (!(await isAdmin(currentUserId(req)))) return res.status(403).json({ error: "Riservato ai soci." });
    const ok = await setAskHidden(String(req.params.t).replace(/[^A-Za-z0-9_-]/g, ""), req.body?.hidden !== false);
    if (!ok) return res.status(404).json({ error: "Domanda non trovata." });
    res.json({ ok: true, hidden: req.body?.hidden !== false });
  });

  app.post("/api/admin/feedback/:id/done", async (req, res) => {
    if (!(await isAdmin(currentUserId(req)))) return res.status(403).json({ error: "Riservato ai soci." });
    const key = `sys_fb_${String(req.params.id).replace(/[^a-z0-9]/gi, "")}`;
    const cur = await sysDoc<any>(key);
    if (!cur) return res.status(404).json({ error: "Messaggio non trovato." });
    await storage.putDoc(SYS_USER, key, { ...cur, done: !cur.done });
    res.json({ ok: true, done: !cur.done });
  });
}
