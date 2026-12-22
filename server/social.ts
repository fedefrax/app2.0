// Accesso con Apple e con Google.
//
// L'app (plugin nativo nell'app degli store, oppure i pulsanti web di Apple e Google) ottiene un "id token" firmato
// da Apple o da Google e lo manda qui. Il server controlla la firma con le chiavi pubbliche del fornitore, il
// destinatario (il nostro id cliente), l'emittente e la scadenza; poi entra nell'account con la stessa email
// o ne crea uno nuovo. Non riceviamo mai la password di Apple o di Google.
//
// Variabili d'ambiente (solo nel file .env):
//   GOOGLE_CLIENT_IDS   id cliente OAuth di Google, separati da virgola (web, iOS, Android). Senza, niente Google.
//   APPLE_CLIENT_IDS    bundle id dell'app iOS ed eventuale Services ID per il web, separati da virgola. Senza, niente Apple.
//   GOOGLE_WEB_CLIENT_ID / APPLE_WEB_CLIENT_ID   id da usare nei pulsanti della versione web (facoltativi)
//   GOOGLE_JWKS_URL / APPLE_JWKS_URL             solo per le prove: chiavi di firma alternative
import { inviteOk, inviteRequired, INVITE_ERROR } from "./invite";
import type { Express, Request } from "express";
import crypto from "crypto";
import { z } from "zod";
import { storage } from "./storage";
import { markVerified, saveConsent } from "./verify";

type Provider = "google" | "apple";
const list = (v?: string) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);
const CFG = {
  google: { ids: () => list(process.env.GOOGLE_CLIENT_IDS), iss: ["accounts.google.com", "https://accounts.google.com"], jwks: () => process.env.GOOGLE_JWKS_URL || "https://www.googleapis.com/oauth2/v3/certs" },
  apple: { ids: () => list(process.env.APPLE_CLIENT_IDS), iss: ["https://appleid.apple.com"], jwks: () => process.env.APPLE_JWKS_URL || "https://appleid.apple.com/auth/keys" },
};
export const socialConfig = () => ({
  google: CFG.google.ids().length ? { webClientId: process.env.GOOGLE_WEB_CLIENT_ID || null } : null,
  apple: CFG.apple.ids().length ? { webClientId: process.env.APPLE_WEB_CLIENT_ID || null } : null,
});

// ------------------------------------------------------------ chiavi pubbliche (in cache per 6 ore)
const keyCache: Partial<Record<Provider, { at: number; keys: Map<string, crypto.KeyObject> }>> = {};
async function keysOf(p: Provider, force = false) {
  const c = keyCache[p];
  if (!force && c && Date.now() - c.at < 6 * 3600e3) return c.keys;
  const r = await fetch(CFG[p].jwks());
  if (!r.ok) throw new Error(`Chiavi di ${p} non disponibili (${r.status})`);
  const j = (await r.json()) as { keys: (crypto.JsonWebKey & { kid: string })[] };
  const keys = new Map(j.keys.map((k) => [k.kid, crypto.createPublicKey({ key: k, format: "jwk" })]));
  keyCache[p] = { at: Date.now(), keys };
  return keys;
}
const b64json = (s: string) => JSON.parse(Buffer.from(s, "base64url").toString("utf8"));

/** Controlla un id token (JWT RS256) e ne restituisce i dati, oppure lancia un errore. */
export async function verifyIdToken(p: Provider, token: string, nonce?: string) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("token non valido");
  const head = b64json(parts[0]), body = b64json(parts[1]);
  if (head.alg !== "RS256" || !head.kid) throw new Error("algoritmo non valido");
  let key = (await keysOf(p)).get(head.kid);
  if (!key) key = (await keysOf(p, true)).get(head.kid);
  if (!key) throw new Error("chiave sconosciuta");
  const ok = crypto.verify("RSA-SHA256", Buffer.from(parts[0] + "." + parts[1]), key, Buffer.from(parts[2], "base64url"));
  if (!ok) throw new Error("firma non valida");
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
  if (!CFG[p].iss.includes(body.iss)) throw new Error("emittente non valido");
  if (!aud.some((a: string) => CFG[p].ids().includes(a))) throw new Error("destinatario non valido");
  if (typeof body.exp !== "number" || body.exp < now - 60) throw new Error("token scaduto");
  if (typeof body.iat === "number" && body.iat > now + 300) throw new Error("token dal futuro");
  if (nonce && body.nonce && body.nonce !== nonce && body.nonce !== crypto.createHash("sha256").update(nonce).digest("hex")) throw new Error("nonce non valido");
  const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
  const verified = body.email_verified === true || body.email_verified === "true" || p === "apple";
  if (!body.sub) throw new Error("utente mancante");
  return { sub: String(body.sub), email, verified, name: typeof body.name === "string" ? body.name : "" };
}

// ------------------------------------------------------------ account
const AUTH_KEY = "sys_auth"; // documento protetto: { providers: { google?: sub, apple?: sub }, socialOnly: bool }
/** Password che non corrisponde a nessuna password vera: l'account si apre solo con Apple o Google. */
export const SOCIAL_PASSWORD = () => "social!" + crypto.randomBytes(24).toString("hex");
export const isSocialOnly = (stored: string) => stored.startsWith("social!");

const socialSchema = z.object({
  provider: z.enum(["google", "apple"]),
  idToken: z.string().min(20).max(5000),
  nonce: z.string().max(200).optional(),
  name: z.string().trim().max(50).optional(),
  acceptTerms: z.boolean().optional(),
  ageOk: z.boolean().optional(),
  inviteCode: z.string().max(100).optional(),
});

export function registerSocial(app: Express, deps: {
  startSession: (req: Request, userId: string) => Promise<void>;
  publicUser: (userId: string) => Promise<unknown>;
  limiter: { hit: (k: string) => number | false | 0 | null | undefined };
}) {
  // Quali pulsanti mostrare nella pagina di accesso (serve prima di entrare)
  app.get("/api/auth/providers", (_req, res) => { res.json({ ...socialConfig(), invite: inviteRequired() }); });

  app.post("/api/auth/social", async (req, res) => {
    const wait = deps.limiter.hit(`ip:${req.ip}`);
    if (wait) return res.status(429).json({ error: `Troppi tentativi. Riprova tra ${Math.ceil(Number(wait) / 60)} minuti.` });
    const parsed = socialSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Richiesta non valida." });
    const { provider, idToken, nonce, name, acceptTerms, ageOk, inviteCode } = parsed.data;
    if (!CFG[provider].ids().length) return res.status(503).json({ error: `L'accesso con ${provider === "apple" ? "Apple" : "Google"} non è attivo.` });
    let info;
    try { info = await verifyIdToken(provider, idToken, nonce); }
    catch (e) { console.warn(`[Accesso ${provider}]`, (e as Error).message); return res.status(401).json({ error: "Accesso non riuscito. Riprova." }); }
    if (!info.email || !info.verified) return res.status(400).json({ error: "Serve un'email verificata per entrare." });
    try {
      // 1) utente già collegato a questo account Apple o Google (anche se ha cambiato email)
      let user = (await storage.getUserByUsername(info.email)) ?? null;
      if (user) {
        const d = (await storage.getDocs(user.id)).find((x) => x.key === AUTH_KEY)?.value as any;
        const linked = d?.providers?.[provider];
        if (linked && linked !== info.sub) return res.status(409).json({ error: "Questa email è collegata a un altro account. Entra con email e password." });
        // Un account con password non si collega da solo: chi l'ha creato potrebbe non essere il vero proprietario dell'email
        if (!linked && !isSocialOnly(user.password)) return res.status(409).json({ error: "Esiste già un account con questa email: entra con email e password." });
        await storage.putDoc(user.id, AUTH_KEY, { ...(d || {}), providers: { ...(d?.providers || {}), [provider]: info.sub }, socialOnly: isSocialOnly(user.password) });
      } else {
        // 2) nuovo account: serve l'accettazione di Termini e Privacy, come nella registrazione con email
        if (!acceptTerms || !ageOk) return res.status(428).json({ error: "Per creare l'account devi accettare Termini e Privacy Policy e avere almeno 14 anni.", needTerms: true });
        if (!inviteOk(inviteCode)) return res.status(403).json({ error: INVITE_ERROR, needTerms: true, invite: true });
        user = await storage.createUser({ username: info.email, password: SOCIAL_PASSWORD() });
        const displayName = (name || info.name || info.email.split("@")[0]).slice(0, 50) || "Utente";
        await storage.createProfile({ userId: user.id, displayName, isPublic: false });
        await storage.putDoc(user.id, AUTH_KEY, { providers: { [provider]: info.sub }, socialOnly: true });
        await saveConsent(user.id, provider);
      }
      await markVerified(user.id); // email già verificata da Apple o Google
      await deps.startSession(req, user.id);
      res.json({ user: await deps.publicUser(user.id) });
    } catch (error) {
      console.error("[Accesso social]", error);
      res.status(500).json({ error: "Accesso non riuscito. Riprova." });
    }
  });
}
