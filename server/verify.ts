// Verifica dell'indirizzo email e consenso (Termini, età minima).
//
// Dopo la registrazione mandiamo un link per confermare l'email (vale 48 ore). Finché non è confermata l'app si usa,
// ma con un avviso, e alcune funzioni che si prestano ad abusi restano chiuse (video con ricompensa, link "Chiedi un
// parere"). Chi entra con Apple o Google ha già l'email verificata dal fornitore.
// Gli account creati prima del 20 dicembre 2026 (ore 18) valgono come verificati.
import type { Express, Request } from "express";
import crypto from "crypto";
import { storage } from "./storage";
import { sendEmail } from "./services/email";
import { currentLang } from "./lang";

const VERIFY_KEY = "sys_verify"; // { hash, exp }
const VERIFIED_KEY = "sys_verified"; // { at, email }
const CONSENT_KEY = "sys_consent"; // { terms, age, at, how }
const CUTOFF = Date.UTC(2026, 11, 20, 17, 0); // account creati prima della verifica: valgono come verificati
const MIN_AGE = 14;
export const minAge = () => MIN_AGE;

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const base = (req: Request) => (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Fase di prova senza dominio per le email: con SKIP_EMAIL_VERIFY=1 tutte le email contano come verificate
// e il link di conferma non viene spedito. Da togliere appena c'è un dominio collegato a Resend.
export const skipEmailVerify = () => process.env.SKIP_EMAIL_VERIFY === "1";

export async function isVerified(userId: string) {
  if (skipEmailVerify()) return true;
  const user = await storage.getUser(userId);
  if (!user) return false;
  if (user.createdAt && new Date(user.createdAt).getTime() < CUTOFF) return true;
  const v = (await storage.getDoc(userId, VERIFIED_KEY)) as { email?: string } | undefined;
  return !!v && v.email === user.username;
}
export async function markVerified(userId: string) {
  const user = await storage.getUser(userId);
  if (user) await storage.putDoc(userId, VERIFIED_KEY, { at: Date.now(), email: user.username });
  await storage.deleteDoc(userId, VERIFY_KEY);
}
export async function unverify(userId: string) { await storage.deleteDoc(userId, VERIFIED_KEY); }
/** Salva quando e come l'utente ha accettato Termini e Privacy e dichiarato l'età minima. */
export async function saveConsent(userId: string, how: "email" | "apple" | "google") {
  await storage.putDoc(userId, CONSENT_KEY, { terms: true, age: MIN_AGE, at: Date.now(), how });
}

function verifyEmail(to: string, name: string, link: string) {
  const en = currentLang() === "en";
  const t = en
    ? { s: "Confirm your Armadio email", hi: `Hi ${name},`, p: "confirm that this is your email address: it lets you recover your account and use all the features. The link is valid for 48 hours.", b: "Confirm email", f: "If the button doesn't work, copy this address into your browser:", n: "If you didn't create an Armadio account, ignore this email." }
    : { s: "Conferma la tua email di Armadio", hi: `Ciao ${name},`, p: "conferma che questo è il tuo indirizzo email: serve per recuperare l'account e per usare tutte le funzioni. Il link vale 48 ore.", b: "Conferma l'email", f: "Se il pulsante non funziona, copia questo indirizzo nel browser:", n: "Se non hai creato un account Armadio, ignora questa email." };
  return {
    to, subject: t.s,
    text: `${t.hi}\n\n${t.p}\n\n${link}\n\n${t.n}\n`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111"><h1 style="font-size:20px;margin:0 0 16px">Armadio</h1><p>${escapeHtml(t.hi)}</p><p>${escapeHtml(t.p)}</p><p style="margin:28px 0"><a href="${escapeHtml(link)}" style="background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">${escapeHtml(t.b)}</a></p><p style="font-size:13px;color:#555">${escapeHtml(t.f)}<br><span style="word-break:break-all">${escapeHtml(link)}</span></p><p style="font-size:13px;color:#555">${escapeHtml(t.n)}</p></div>`,
  };
}

/** Crea un nuovo link di conferma e lo manda per email. */
export async function sendVerification(req: Request, userId: string) {
  if (skipEmailVerify()) return;
  const user = await storage.getUser(userId);
  if (!user) return;
  const raw = crypto.randomBytes(24).toString("base64url");
  await storage.putDoc(userId, VERIFY_KEY, { hash: sha(raw), exp: Date.now() + 48 * 3600e3, email: user.username });
  const profile = await storage.getProfile(userId);
  const link = `${base(req)}/verify-email?token=${encodeURIComponent(userId + "." + raw)}`;
  await sendEmail(verifyEmail(user.username, profile?.displayName || "", link));
}

const hits = new Map<string, number[]>();
const limited = (k: string, max: number, ms: number) => {
  const now = Date.now(), r = (hits.get(k) || []).filter((t) => now - t < ms);
  if (r.length >= max) return true;
  r.push(now); hits.set(k, r); return false;
};

export function registerVerify(app: Express, currentUserId: (req: Request) => string, requireAuth: any) {
  app.post("/api/auth/verify/send", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    if (await isVerified(userId)) return res.json({ ok: true, verified: true });
    if (limited(`u:${userId}`, 3, 3600e3)) return res.status(429).json({ error: "Hai già chiesto qualche email: controlla anche lo spam o riprova tra un'ora." });
    try { await sendVerification(req, userId); res.json({ ok: true }); }
    catch (e) { console.error("[Verifica email]", e); res.status(500).json({ error: "Invio non riuscito. Riprova." }); }
  });

  app.post("/api/auth/verify", async (req, res) => {
    if (limited(`ip:${req.ip}`, 20, 3600e3)) return res.status(429).json({ error: "Troppi tentativi. Riprova più tardi." });
    const token = String(req.body?.token || "");
    const dot = token.indexOf(".");
    const userId = token.slice(0, dot), raw = token.slice(dot + 1);
    if (dot < 1 || !raw) return res.status(400).json({ error: "Il link non è valido." });
    const user = await storage.getUser(userId).catch(() => undefined);
    const d = user ? ((await storage.getDoc(userId, VERIFY_KEY)) as { hash: string; exp: number; email: string } | undefined) : undefined;
    if (!user || !d || d.email !== user.username) return res.status(400).json({ error: "Il link non è valido o è già stato usato." });
    const ok = d.hash.length === sha(raw).length && crypto.timingSafeEqual(Buffer.from(d.hash), Buffer.from(sha(raw)));
    if (!ok) return res.status(400).json({ error: "Il link non è valido o è già stato usato." });
    if (d.exp < Date.now()) return res.status(410).json({ error: "Il link è scaduto: dall'app chiedine uno nuovo." });
    await markVerified(userId);
    res.json({ ok: true });
  });
}
