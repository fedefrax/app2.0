import { inviteOk, INVITE_ERROR } from "./invite";
import type { Express, Request, Response, NextFunction } from "express";
import { registerSocial, isSocialOnly } from "./social";
import { deleteAsksOf } from "./ask";
import { registerVerify, sendVerification, isVerified, unverify, saveConsent } from "./verify";
import session from "express-session";
import connectPg from "connect-pg-simple";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";
import { z } from "zod";
import { storage } from "./storage";
import { hasDatabase, pool } from "./db";
import { sendEmail, passwordResetEmail, isEmailConfigured } from "./services/email";
import { deleteUploadedFile } from "./uploads";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

// ------------------------------------------------------------ password
/** Cifra la password con scrypt e un "sale" casuale. Formato: sale:hash */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ------------------------------------------------------------ limiti
/**
 * Limitatore semplice in memoria: massimo `max` eventi per chiave in `windowMs`.
 * Si azzera al riavvio del server; basta per bloccare tentativi a raffica.
 */
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    /** Registra un tentativo; restituisce i secondi di attesa se il limite è superato, altrimenti 0. */
    hit(key: string): number {
      // Solo per i test automatici (mai in produzione): niente limiti, così i test possono creare molti account
      if (process.env.TEST_NO_LIMITS === "1" && process.env.NODE_ENV !== "production") return 0;
      const now = Date.now();
      const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return Math.ceil((windowMs - (now - recent[0])) / 1000);
      }
      recent.push(now);
      hits.set(key, recent);
      return 0;
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}

const loginLimiter = createRateLimiter(10, 15 * 60 * 1000); // 10 tentativi ogni 15 minuti per IP
const socialLimiter = createRateLimiter(30, 15 * 60 * 1000); // Apple/Google: 30 ogni 15 minuti per IP (la firma del token fa già da barriera)

/** Utente collegato. Da usare solo nelle rotte protette da requireAuth. */
export function currentUserId(req: Request): string {
  return req.session.userId!;
}

/** Blocca le richieste di chi non ha fatto l'accesso. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Devi accedere per continuare." });
  }
  next();
}

// ------------------------------------------------------------ validazione
const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Inserisci un indirizzo email valido.")
  .max(254);

const registerSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, "La password deve avere almeno 8 caratteri.")
    .max(128, "La password è troppo lunga."),
  displayName: z.string().trim().min(1, "Inserisci il tuo nome.").max(50),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Devi accettare Termini e Privacy Policy." }),
  }),
  ageOk: z.literal(true, {
    errorMap: () => ({ message: "Per usare Armadio devi avere almeno 14 anni." }),
  }),
});

const forgotSchema = z.object({ email: emailSchema });

const resetSchema = z.object({
  token: z.string().min(20, "Link non valido."),
  password: z
    .string()
    .min(8, "La password deve avere almeno 8 caratteri.")
    .max(128, "La password è troppo lunga."),
});

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 ora
const forgotIpLimiter = createRateLimiter(5, 60 * 60 * 1000);
const forgotEmailLimiter = createRateLimiter(3, 60 * 60 * 1000);
const resetLimiter = createRateLimiter(10, 15 * 60 * 1000);

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Indirizzo pubblico dell'app per i link nelle email. In produzione va impostato APP_URL. */
function appUrl(req: Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

/** Chiude tutti gli accessi aperti di un utente (dopo il cambio password). */
async function destroyUserSessions(userId: string) {
  if (!pool) return; // con l'archivio in memoria non serve: si azzera al riavvio
  try {
    await pool.query(`DELETE FROM sessions WHERE sess->>'userId' = $1`, [userId]);
  } catch (error) {
    console.error("[Auth] Impossibile chiudere le altre sessioni:", error);
  }
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Inserisci la password attuale."),
  newPassword: z
    .string()
    .min(8, "La nuova password deve avere almeno 8 caratteri.")
    .max(128, "La password è troppo lunga."),
});

const changeEmailSchema = z.object({
  password: z.string().min(1, "Inserisci la password."),
  newEmail: emailSchema,
});

const accountLimiter = createRateLimiter(10, 15 * 60 * 1000);

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Inserisci la password."),
});

function firstZodMessage(error: z.ZodError): string {
  return error.errors[0]?.message || "Dati non validi.";
}

/** Rigenera la sessione (contro il "session fixation") e vi salva l'utente. */
function startSession(req: Request, userId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

async function publicUser(userId: string) {
  const user = await storage.getUser(userId);
  if (!user) return null;
  const profile = await storage.getProfile(userId);
  return {
    id: user.id,
    email: user.username,
    displayName: profile?.displayName ?? user.username,
    completedOnboarding: profile?.completedOnboarding ?? false,
    social: isSocialOnly(user.password), // account aperto con Apple o Google, senza password
    emailVerified: await isVerified(userId),
  };
}

// ------------------------------------------------------------ setup
export function setupAuth(app: Express) {
  const isProduction = process.env.NODE_ENV === "production";

  let secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (isProduction) {
      throw new Error("SESSION_SECRET deve essere impostata in produzione.");
    }
    secret = randomBytes(32).toString("hex");
    console.warn(
      "[Auth] SESSION_SECRET non impostata: uso una chiave temporanea. " +
        "Gli accessi verranno persi al riavvio.",
    );
  }

  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  let store: session.Store;
  if (hasDatabase) {
    const PgStore = connectPg(session);
    store = new PgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true,
      ttl: thirtyDays / 1000,
      tableName: "sessions",
    });
  } else {
    const MemoryStore = createMemoryStore(session);
    store = new MemoryStore({ checkPeriod: 24 * 60 * 60 * 1000 });
  }

  if (isProduction && !isEmailConfigured()) {
    console.warn("[Auth] Email non configurata: il recupero password non invierà email.");
  }
  if (isProduction && !process.env.APP_URL) {
    console.warn("[Auth] APP_URL non impostata: i link nelle email useranno l'indirizzo della richiesta.");
  }

  // Dietro un proxy (Render, Railway…) serve per i cookie "secure"
  app.set("trust proxy", 1);
  app.use(
    session({
      name: "armadio.sid",
      secret,
      store,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: thirtyDays,
      },
    }),
  );

  // --- Registrazione
  app.post("/api/auth/register", async (req, res) => {
    const wait = loginLimiter.hit(`ip:${req.ip}`);
    if (wait) {
      return res.status(429).json({ error: `Troppi tentativi. Riprova tra ${Math.ceil(wait / 60)} minuti.` });
    }

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: firstZodMessage(parsed.error) });
    }
    const { email, password, displayName } = parsed.data;
    if (!inviteOk(req.body?.inviteCode)) {
      return res.status(403).json({ error: INVITE_ERROR, invite: true });
    }

    try {
      if (await storage.getUserByUsername(email)) {
        return res.status(409).json({ error: "Esiste già un account con questa email." });
      }
      const user = await storage.createUser({
        username: email,
        password: await hashPassword(password),
      });
      await storage.createProfile({ userId: user.id, displayName, isPublic: false });
      await saveConsent(user.id, "email");
      await startSession(req, user.id);
      // Link per confermare l'email (se l'invio fallisce, l'utente può chiederne un altro dall'app)
      sendVerification(req, user.id).catch((e) => console.error("[Verifica email]", e));
      res.status(201).json({ user: await publicUser(user.id) });
    } catch (error) {
      console.error("[Auth] Errore registrazione:", error);
      res.status(500).json({ error: "Registrazione non riuscita. Riprova." });
    }
  });

  // --- Conferma dell'email (server/verify.ts)
  registerVerify(app, currentUserId, requireAuth);

  // --- Accesso con Apple o Google (server/social.ts)
  registerSocial(app, { startSession, publicUser, limiter: socialLimiter });

  // --- Accesso
  app.post("/api/auth/login", async (req, res) => {
    const ipKey = `ip:${req.ip}`;
    const wait = loginLimiter.hit(ipKey);
    if (wait) {
      return res.status(429).json({ error: `Troppi tentativi. Riprova tra ${Math.ceil(wait / 60)} minuti.` });
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: firstZodMessage(parsed.error) });
    }

    try {
      const user = await storage.getUserByUsername(parsed.data.email);
      const ok = user && (await verifyPassword(parsed.data.password, user.password));
      if (!user || !ok) {
        // Stesso messaggio in entrambi i casi: non riveliamo quali email sono registrate
        return res.status(401).json({ error: "Email o password non corrette." });
      }
      loginLimiter.reset(ipKey);
      await startSession(req, user.id);
      res.json({ user: await publicUser(user.id) });
    } catch (error) {
      console.error("[Auth] Errore accesso:", error);
      res.status(500).json({ error: "Accesso non riuscito. Riprova." });
    }
  });

  // --- Password dimenticata: invia il link via email
  // La risposta è sempre la stessa, così non si rivela quali email sono registrate.
  app.post("/api/auth/forgot-password", async (req, res) => {
    const genericOk = {
      message: "Se l'email è registrata, riceverai a breve un link per reimpostare la password.",
    };

    if (forgotIpLimiter.hit(`ip:${req.ip}`)) {
      return res.status(429).json({ error: "Troppe richieste. Riprova tra un'ora." });
    }
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: firstZodMessage(parsed.error) });
    }
    const { email } = parsed.data;
    if (forgotEmailLimiter.hit(`email:${email}`)) {
      return res.json(genericOk);
    }

    try {
      const user = await storage.getUserByUsername(email);
      if (user) {
        const token = randomBytes(32).toString("base64url");
        await storage.createPasswordResetToken({
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        });
        const profile = await storage.getProfile(user.id);
        const link = `${appUrl(req)}/reset-password?token=${token}`;
        // Non aspettiamo l'invio: tempi di risposta uguali con o senza account
        sendEmail(passwordResetEmail(email, profile?.displayName || "", link)).catch((err) =>
          console.error("[Auth] Errore invio email di recupero:", err),
        );
      }
      res.json(genericOk);
    } catch (error) {
      console.error("[Auth] Errore recupero password:", error);
      res.status(500).json({ error: "Richiesta non riuscita. Riprova." });
    }
  });

  // --- Nuova password tramite il link ricevuto
  app.post("/api/auth/reset-password", async (req, res) => {
    if (resetLimiter.hit(`ip:${req.ip}`)) {
      return res.status(429).json({ error: "Troppi tentativi. Riprova tra qualche minuto." });
    }
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: firstZodMessage(parsed.error) });
    }

    try {
      const record = await storage.getPasswordResetToken(hashToken(parsed.data.token));
      if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
        return res.status(400).json({
          error: "Il link non è valido o è scaduto. Richiedine uno nuovo.",
        });
      }
      const user = await storage.getUser(record.userId);
      if (!user) {
        return res.status(400).json({ error: "Il link non è valido o è scaduto. Richiedine uno nuovo." });
      }

      await storage.updateUserPassword(user.id, await hashPassword(parsed.data.password));
      await storage.consumePasswordResetTokens(user.id);
      await destroyUserSessions(user.id);
      await startSession(req, user.id);
      res.json({ user: await publicUser(user.id) });
    } catch (error) {
      console.error("[Auth] Errore reimpostazione password:", error);
      res.status(500).json({ error: "Reimpostazione non riuscita. Riprova." });
    }
  });

  // --- Uscita
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.clearCookie("armadio.sid");
      res.status(204).send();
    });
  });

  // --- Utente collegato
  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Non collegato." });
    const user = await publicUser(req.session.userId);
    if (!user) {
      // Account eliminato nel frattempo
      return req.session.destroy(() => res.status(401).json({ error: "Non collegato." }));
    }
    res.json({ user });
  });

  // --- Cambio password (da collegati, con la password attuale)
  app.post("/api/auth/change-password", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    if (accountLimiter.hit(`user:${userId}`)) {
      return res.status(429).json({ error: "Troppi tentativi. Riprova tra qualche minuto." });
    }
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: firstZodMessage(parsed.error) });

    try {
      const user = await storage.getUser(userId);
      if (user && isSocialOnly(user.password)) {
        return res.status(400).json({ error: "Sei entrato con Apple o Google: l'account non ha una password. Per impostarne una usa \"Password dimenticata?\"." });
      }
      if (!user || !(await verifyPassword(parsed.data.currentPassword, user.password))) {
        return res.status(401).json({ error: "La password attuale non è corretta." });
      }
      await storage.updateUserPassword(userId, await hashPassword(parsed.data.newPassword));
      await storage.consumePasswordResetTokens(userId);
      // Chiude gli accessi sugli altri dispositivi e rinnova quello attuale
      await destroyUserSessions(userId);
      await startSession(req, userId);
      res.json({ user: await publicUser(userId) });
    } catch (error) {
      console.error("[Auth] Errore cambio password:", error);
      res.status(500).json({ error: "Cambio password non riuscito. Riprova." });
    }
  });

  // --- Cambio email (con conferma della password)
  app.post("/api/auth/change-email", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    if (accountLimiter.hit(`user:${userId}`)) {
      return res.status(429).json({ error: "Troppi tentativi. Riprova tra qualche minuto." });
    }
    const parsed = changeEmailSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: firstZodMessage(parsed.error) });

    try {
      const user = await storage.getUser(userId);
      if (user && isSocialOnly(user.password)) {
        return res.status(400).json({ error: "Sei entrato con Apple o Google: l'account non ha una password. Per impostarne una usa \"Password dimenticata?\"." });
      }
      if (!user || !(await verifyPassword(parsed.data.password, user.password))) {
        return res.status(401).json({ error: "Password non corretta." });
      }
      const { newEmail } = parsed.data;
      if (newEmail === user.username) {
        return res.status(400).json({ error: "È già la tua email attuale." });
      }
      if (await storage.getUserByUsername(newEmail)) {
        return res.status(409).json({ error: "Esiste già un account con questa email." });
      }
      await storage.updateUserEmail(userId, newEmail);
      await storage.consumePasswordResetTokens(userId);
      // La nuova email va confermata
      await unverify(userId);
      sendVerification(req, userId).catch((e) => console.error("[Verifica email]", e));
      res.json({ user: await publicUser(userId) });
    } catch (error) {
      console.error("[Auth] Errore cambio email:", error);
      res.status(500).json({ error: "Cambio email non riuscito. Riprova." });
    }
  });

  // --- Eliminazione account e di tutti i dati (GDPR)
  app.delete("/api/auth/account", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    const { password } = req.body ?? {};
    try {
      const user = await storage.getUser(userId);
      // Chi è entrato con Apple o Google non ha una password: basta la conferma esplicita
      const socialOk = !!user && isSocialOnly(user.password) && req.body?.confirm === true;
      if (!user || (!socialOk && (typeof password !== "string" || !(await verifyPassword(password, user.password))))) {
        return res.status(401).json({ error: "Password non corretta." });
      }
      // Gli abbonamenti degli store si disdicono dalle impostazioni di Apple o Google: il server non può chiuderli
      // Prima le foto sul disco, poi i dati nel database
      const items = await storage.getItemsByUser(userId);
      await Promise.all(items.map((item) => deleteUploadedFile(item.imagePath)));
      await deleteAsksOf(userId);
      await storage.deleteUserData(userId);
      await destroyUserSessions(userId);
      req.session.destroy(() => {
        res.clearCookie("armadio.sid");
        res.status(204).send();
      });
    } catch (error) {
      console.error("[Auth] Errore eliminazione account:", error);
      res.status(500).json({ error: "Eliminazione non riuscita. Riprova." });
    }
  });
}
