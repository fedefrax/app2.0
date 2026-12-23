// Video con ricompensa (AdMob): chi non ha il Premium e ha finito le creazioni gratuite dello Stylist AI
// può guardare un breve video e ricevere una creazione in più. Al massimo ADS_DAILY_LIMIT video al giorno.
//
// Come funziona nell'app degli store (vedi DA-FARE, punto 10):
//   1. l'app mostra il video con il plugin AdMob di Capacitor, passando come user id l'id dell'utente;
//   2. a video finito Google chiama GET /api/ads/admob-ssv con una firma (verifica lato server, "SSV");
//   3. qui si controlla la firma con le chiavi pubbliche di Google e solo allora si dà la ricompensa.
// L'app non può darsi la ricompensa da sola.
//
// Variabili d'ambiente (solo nel file .env):
//   ADMOB_SSV=on            accende la verifica dei video di AdMob (senza, i video non danno ricompense)
//   ADS_DAILY_LIMIT         video con ricompensa al giorno per persona (predefinito 3)
//   ADS_MIN_ACCOUNT_DAYS    giorni dalla registrazione prima di vedere i video (predefinito 3)
//   ADMOB_REWARDED_ID      id dell'unità pubblicitaria "video con ricompensa" creata in AdMob
//   ADS_DEV_REWARDS=1       SOLO per le prove in locale: un finto video dà la ricompensa senza AdMob
//                           (ignorato con NODE_ENV=production)
import type { Express } from "express";
import { isVerified } from "./verify";
import crypto from "crypto";
import { storage } from "./storage";
import { currentUserId } from "./auth";
import { premiumOf } from "./billing";
import { dayOf, stylistGoalBonus } from "./rewards";

export const ADS_KEY = "sys_ads"; // documento protetto: { day, n, tx: [ultimi id delle transazioni AdMob] }
const STYLIST_KEY = "sys_stylist";
const num = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && v !== "" && v != null ? n : d; };
const DAILY = () => Math.max(0, num(process.env.ADS_DAILY_LIMIT, 3));
const MIN_DAYS = () => Math.max(0, num(process.env.ADS_MIN_ACCOUNT_DAYS, 3));
const ssvOn = () => process.env.ADMOB_SSV === "on";
const devOn = () => process.env.ADS_DEV_REWARDS === "1" && process.env.NODE_ENV !== "production";
const STYLIST_FREE_MONTHLY = () => Math.max(0, parseInt(process.env.STYLIST_FREE_MONTHLY || "5", 10) || 0);

async function adsUse(userId: string) {
  const v = (await storage.getDocs(userId)).find((x) => x.key === ADS_KEY)?.value as { day?: string; n?: number; tx?: string[] } | undefined;
  const day = dayOf(Date.now());
  return { day, n: v?.day === day ? Number(v.n) || 0 : 0, tx: Array.isArray(v?.tx) ? v!.tx! : [] };
}
async function stylistUse(userId: string) {
  const month = dayOf(Date.now()).slice(0, 7);
  const d = (await storage.getDocs(userId)).find((x) => x.key === STYLIST_KEY)?.value as { month?: string; n?: number } | undefined;
  const used = d?.month === month ? Number(d.n) || 0 : 0;
  return { month, used, left: Math.max(0, STYLIST_FREE_MONTHLY() + (await stylistGoalBonus(userId)) - used) };
}

/** Chi può guardare un video adesso, e perché no. */
export async function adsStatus(userId: string) {
  const enabled = ssvOn() || devOn();
  const [prem, use, st, user] = await Promise.all([premiumOf(userId), adsUse(userId), stylistUse(userId), storage.getUser(userId)]);
  const limit = DAILY(), left = Math.max(0, limit - use.n);
  const created = (user as any)?.createdAt ? new Date((user as any).createdAt).getTime() : 0;
  const ageDays = created ? (Date.now() - created) / 864e5 : Infinity;
  const verified = await isVerified(userId);
  const reason = !enabled ? "spenti" : prem.premium ? "premium" : ageDays < MIN_DAYS() ? "nuovo" : !verified ? "email" : st.left > 0 ? "creazioni" : left <= 0 ? "limite" : null;
  return { enabled, mode: ssvOn() ? "admob" : devOn() ? "prova" : null, limit, left, eligible: !reason, reason, stylistLeft: st.left };
}

/** Dà la ricompensa: una creazione dello Stylist in più in questo mese. */
async function grant(userId: string, tx: string | null) {
  const s = await adsStatus(userId);
  if (!s.eligible) return { ok: false, reason: s.reason };
  const use = await adsUse(userId);
  if (tx && use.tx.includes(tx)) return { ok: true, dup: true }; // Google può ripetere la stessa chiamata
  const st = await stylistUse(userId);
  await storage.putDoc(userId, STYLIST_KEY, { month: st.month, n: Math.max(0, st.used - 1) });
  await storage.putDoc(userId, ADS_KEY, { day: use.day, n: use.n + 1, tx: tx ? [...use.tx, tx].slice(-50) : use.tx });
  return { ok: true };
}

// ------------------------------------------------------------ verifica della firma di AdMob
const KEYS_URL = "https://www.gstatic.com/admob/reward/verifier-keys.json";
let keys: { at: number; map: Map<string, crypto.KeyObject> } | null = null;
async function admobKeys(force = false) {
  if (!force && keys && Date.now() - keys.at < 12 * 3600e3) return keys.map;
  const r = await fetch(process.env.ADMOB_KEYS_URL || KEYS_URL);
  const j = (await r.json()) as { keys: { keyId: number | string; pem: string }[] };
  const map = new Map(j.keys.map((k) => [String(k.keyId), crypto.createPublicKey(k.pem)]));
  keys = { at: Date.now(), map };
  return map;
}
/** Il messaggio firmato è la query fino a "&signature=" esclusa; la firma è ECDSA SHA-256 in base64url. */
export async function verifyAdmob(rawQuery: string) {
  const i = rawQuery.indexOf("&signature=");
  if (i < 0) return false;
  const message = rawQuery.slice(0, i);
  const p = new URLSearchParams(rawQuery.slice(i + 1));
  const sig = p.get("signature"), keyId = p.get("key_id");
  if (!sig || !keyId) return false;
  let key = (await admobKeys()).get(keyId);
  if (!key) key = (await admobKeys(true)).get(keyId);
  if (!key) return false;
  return crypto.verify("sha256", Buffer.from(message), key, Buffer.from(sig, "base64url"));
}

/** Chiamata di Google a video finito: va registrata prima del controllo di accesso. */
export function registerAdsCallback(app: Express) {
  app.get("/api/ads/admob-ssv", async (req, res) => {
    if (!ssvOn()) return res.status(404).end();
    const raw = req.originalUrl.split("?")[1] || "";
    try {
      if (!(await verifyAdmob(raw))) return res.status(403).end();
      const q = new URLSearchParams(raw), userId = q.get("user_id") || "", tx = q.get("transaction_id");
      if (!userId || !(await storage.getUser(userId))) return res.status(200).end(); // utente sconosciuto: niente da fare
      await grant(userId, tx);
      res.status(200).end();
    } catch (e) {
      console.error("[AdMob]", e);
      res.status(500).end();
    }
  });
}

export function registerAds(app: Express) {
  app.get("/api/ads/status", async (req, res) => {
    const userId = currentUserId(req);
    // userId e adUnit servono al plugin AdMob dell'app: Google li rimanda nella verifica lato server
    res.json({ ...(await adsStatus(userId)), userId, adUnit: process.env.ADMOB_REWARDED_ID || null });
  });
  // Solo per le prove in locale: il finto video dell'app chiede qui la ricompensa
  app.post("/api/ads/dev-grant", async (req, res) => {
    if (!devOn()) return res.status(404).json({ error: "Non disponibile" });
    const r = await grant(currentUserId(req), null);
    if (!r.ok) return res.status(403).json({ error: "Ricompensa non disponibile ora", reason: r.reason });
    res.json({ ok: true, status: await adsStatus(currentUserId(req)) });
  });
}
