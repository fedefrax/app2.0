import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { recordDoc, verify, dayOf, stylistGoalBonus } from "./rewards";
import { registerImages, extractImages, inlineImages, gcLater } from "./images";
import { registerBilling, premiumOf, requirePremium, countAiCall, paymentsOn } from "./billing";
import { registerAds, registerAdsCallback } from "./ads";
import { socialConfig } from "./social";
import { registerInsights, registerInsightsPublic } from "./insights";
import { registerAsk, registerAskPublic } from "./ask";
import { setupAuth, requireAuth, currentUserId, createRateLimiter } from "./auth";
import { askJSON, askText, isImageDataUrl, AiUnavailableError } from "./services/ai";
import { getForecast, placeNameAt, searchPlaces } from "./services/weather";
import { SUBCATEGORIES, COLORS, SEASONS, OCCASIONS, STYLES, ARMO_IDS, DOC_KEY } from "@shared/wardrobe";
import { ASSIST_ACTS, guideFor } from "@shared/assistant";
import { tasteText } from "@shared/taste";
import { MK_TYPES, MK_SHADES, MK_FIN, MK_LOOKS, MK_TIMES, mkInventory, mkOn, type Makeup } from "@shared/makeup";

// ------------------------------------------------------------ limiti
// AI: al massimo AI_DAILY_LIMIT richieste al giorno per utente (predefinito 20) e 5 al minuto.
// I contatori sono in memoria: si azzerano al riavvio.
// Con il Premium il limite giornaliero è più alto (AI_DAILY_LIMIT_PREMIUM, predefinito 60): serve solo contro gli abusi.
const AI_DAILY_LIMIT = Math.max(1, parseInt(process.env.AI_DAILY_LIMIT || "20", 10) || 20);
const AI_DAILY_LIMIT_PREMIUM = Math.max(AI_DAILY_LIMIT, parseInt(process.env.AI_DAILY_LIMIT_PREMIUM || "60", 10) || 60);
const aiDaily = createRateLimiter(AI_DAILY_LIMIT, 24 * 60 * 60 * 1000);
const aiDailyPrem = createRateLimiter(AI_DAILY_LIMIT_PREMIUM, 24 * 60 * 60 * 1000);
// Stylist AI senza Premium: STYLIST_FREE_MONTHLY creazioni al mese (predefinito 5), contate dal server.
const STYLIST_FREE_MONTHLY = Math.max(0, parseInt(process.env.STYLIST_FREE_MONTHLY || "5", 10) || 0);
const STYLIST_KEY = "sys_stylist"; // documento protetto: { month, n }
const WEEKPLAN_DAILY = Number(process.env.WEEKPLAN_DAILY ?? 5); // settimane pianificate dall'AI al giorno (Premium)
// Tetti contro gli usi estremi (deciso il 17 dicembre 2026, vedi il foglio "Costi per utenti"):
// - senza Premium: AI_FREE_MONTHLY richieste IA al mese (predefinito 300) e ASSIST_FREE_MONTHLY domande a Filo (100)
// - con il Premium: STYLIST_PREMIUM_DAILY outfit dello Stylist al giorno (predefinito 30)
const AI_FREE_MONTHLY = Math.max(0, parseInt(process.env.AI_FREE_MONTHLY || "300", 10) || 0);
const ASSIST_FREE_MONTHLY = Math.max(0, parseInt(process.env.ASSIST_FREE_MONTHLY || "100", 10) || 0);
const STYLIST_PREMIUM_DAILY = Math.max(1, parseInt(process.env.STYLIST_PREMIUM_DAILY || "30", 10) || 30);
/** Contatori protetti (documenti sys_…), salvati dal server: { month, m, day, d }. */
async function readUse(userId: string, key: string) {
  const v = (await storage.getDocs(userId)).find((x) => x.key === key)?.value as any;
  const day = dayOf(Date.now()), month = day.slice(0, 7);
  return { key, month, day, m: v?.month === month ? Number(v.m) || 0 : 0, d: v?.day === day ? Number(v.d) || 0 : 0 };
}
async function addUse(userId: string, u: Awaited<ReturnType<typeof readUse>>) {
  await storage.putDoc(userId, u.key, { month: u.month, day: u.day, m: u.m + 1, d: u.d + 1 });
}
const aiBurst = createRateLimiter(5, 60 * 1000);
// L'assistente ha limiti suoi, così le domande non consumano le richieste dello stylist.
const ASSIST_DAILY_LIMIT = 30;
const assistDaily = createRateLimiter(ASSIST_DAILY_LIMIT, 24 * 60 * 60 * 1000);
const assistBurst = createRateLimiter(6, 60 * 1000);
// Video con più capi: pochi al mese, perché ogni video invia all'AI molte immagini ad alta qualità.
const VIDEO_MONTHLY_LIMIT = Math.max(0, parseInt(process.env.VIDEO_MONTHLY_LIMIT || "5", 10) || 0);
const VIDEO_MONTHLY_PREMIUM = Math.max(0, parseInt(process.env.VIDEO_MONTHLY_PREMIUM || "20", 10) || 0); // con il Premium
const VIDEO_KEY = "sys_video"; // documento protetto: { month, uploads: { id del caricamento: richieste fatte } }
async function videoUse(userId: string) {
  const month = dayOf(Date.now()).slice(0, 7);
  const d = (await storage.getDocs(userId)).find((x) => x.key === VIDEO_KEY)?.value as { month: string; uploads: Record<string, number> } | undefined;
  const uploads = d?.month === month ? d.uploads : {};
  const limit = (await premiumOf(userId)).premium ? VIDEO_MONTHLY_PREMIUM : VIDEO_MONTHLY_LIMIT;
  return { month, uploads, limit, left: Math.max(0, limit - Object.keys(uploads).length) };
}
const MAX_DOCS = 5000;
const MAX_DOC_BYTES = 300_000; // una foto ridotta sta ampiamente sotto

async function aiLimit(req: Request, res: Response, next: NextFunction) {
  const userId = currentUserId(req);
  if (aiBurst.hit(userId)) return res.status(429).json({ error: "Troppe richieste AI. Aspetta un minuto e riprova." });
  const prem = (await premiumOf(userId)).premium;
  const use = prem ? null : await readUse(userId, "sys_aiuse");
  if (use && use.m >= AI_FREE_MONTHLY) {
    return res.status(403).json({ error: `Hai usato le ${AI_FREE_MONTHLY} richieste AI gratuite di questo mese: dal primo ne hai di nuove, oppure passa al Premium.`, premium: true });
  }
  if (prem ? aiDailyPrem.hit(userId) : aiDaily.hit(userId)) {
    return res.status(429).json({ error: `Hai raggiunto il limite di ${prem ? AI_DAILY_LIMIT_PREMIUM : AI_DAILY_LIMIT} richieste AI per oggi. Riprova domani.` });
  }
  if (use) await addUse(userId, use);
  countAiCall();
  next();
}

/** Stylist AI: senza Premium poche creazioni al mese, contate e salvate dal server. */
async function stylistQuota(userId: string) {
  const month = dayOf(Date.now()).slice(0, 7);
  const d = (await storage.getDocs(userId)).find((x) => x.key === STYLIST_KEY)?.value as { month?: string; n: number } | undefined;
  const used = d?.month === month ? d.n : 0;
  const bonus = await stylistGoalBonus(userId), limit = STYLIST_FREE_MONTHLY + bonus; // +1 per ogni obiettivo raggiunto nel mese
  return { month, used, left: Math.max(0, limit - used), limit, bonus };
}

function aiError(res: Response, error: unknown) {
  if (error instanceof AiUnavailableError) return res.status(503).json({ error: "L'AI non è attiva su questo server." });
  console.error("[AI]", error);
  res.status(502).json({ error: "L'AI non ha risposto. Riprova." });
}

/** I documenti dell'utente come mappa chiave -> valore. */
async function userData(userId: string) {
  const docs = await storage.getDocs(userId);
  const map = new Map(docs.map((d) => [d.key, d.value as any]));
  const items = docs.filter((d) => d.key.startsWith("i_")).map((d) => d.value as any);
  return { map, items, profile: (map.get("profile") ?? {}) as any };
}

const daysAgo = (d: string) => Math.round((Date.now() - new Date(d + "T12:00:00").getTime()) / 864e5);
const lastWorn = (i: any) => (Array.isArray(i.wears) ? [...i.wears].sort().pop() : undefined);
const clip = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const extras = (i: any) => {
  const out: string[] = [];
  if (Array.isArray(i.tags) && i.tags.length) out.push(`etichette: ${i.tags.slice(0, 12).map((t: unknown) => clip(t, 20)).join(", ")}`);
  if (i.note) out.push(`nota: ${clip(i.note, 300)}`);
  const a = typeof i.tmin === "number" ? i.tmin : null, b = typeof i.tmax === "number" ? i.tmax : null;
  if (a != null || b != null) out.push(`temperatura ${a != null && b != null ? `tra ${a}° e ${b}°` : a != null ? `da ${a}° in su` : `fino a ${b}°`}`);
  return out.map((x) => ` | ${x}`).join("");
};
const wearsSinceWash = (i: any) => (Array.isArray(i.wears) ? i.wears : []).filter((d: string) => !i.washed || d > i.washed).length;
const isDirty = (i: any) => !!i.dirty || (Number(i.washEvery) > 0 && wearsSinceWash(i) >= Number(i.washEvery));
/** Armocromia salvata nel profilo, ripulita prima di finire in un prompt. */
const armoOf = (profile: any) => {
  const a = profile?.armo;
  if (!a || a.on === false || !(ARMO_IDS as readonly string[]).includes(a.id)) return null;
  const only = (v: unknown) => (Array.isArray(v) ? v.filter((c): c is string => typeof c === "string" && (COLORS as readonly string[]).includes(c)) : []);
  return { label: clip(a.label || a.id, 30), best: only(a.best), avoid: only(a.avoid) };
};
const armoLine = (profile: any, forRecs = false) => {
  const a = armoOf(profile);
  if (!a) return "";
  return forRecs
    ? `Armocromia: ${a.label}. Per i capi da portare vicino al viso usa i suoi colori (${a.best.join(", ")}) ed evita ${a.avoid.join(", ")}. Dedica una sezione ai suoi colori.\n`
    : `Armocromia della persona: ${a.label}. Vicino al viso (parti sopra, capispalla, sciarpe) preferisci: ${a.best.join(", ")}; evita vicino al viso: ${a.avoid.join(", ")} (vanno bene in basso).\n`;
};
const inventory = (items: any[], cleanOnly = false) =>
  items
    .filter((i) => !cleanOnly || (!isDirty(i) && !i.sale?.on))
    .map((i) => `${i.id} | ${i.name} | ${SUBCATEGORIES[i.sub] ?? i.sub} | ${i.color} | indossato ${(i.wears ?? []).length} volte${lastWorn(i) ? `, ultima ${daysAgo(lastWorn(i))} giorni fa` : ""}${extras(i)}`)
    .join("\n");

// ------------------------------------------------------------ livello calcolato sul server
const GIFT_KEY = "sys_premgift";
const GIFT_MS = 24 * 3600 * 1000;
const GIFT_LEVEL = 4;
async function giftStatus(userId: string) {
  const docs = await storage.getDocs(userId);
  const { points, level } = await verify(userId);
  const g = docs.find((d) => d.key === GIFT_KEY)?.value as { start: number; end: number } | undefined;
  const now = Date.now();
  if (!g) return { status: "none" as const, level, points, remainingMs: 0, end: null as number | null, serverNow: now };
  const remainingMs = Math.max(0, g.end - now);
  return { status: remainingMs > 0 ? ("active" as const) : ("used" as const), level, points, remainingMs, end: g.end, serverNow: now };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Sessioni e rotte /api/auth/* (registrazione, accesso, uscita, eliminazione account)
  setupAuth(app);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString(), version: "2.0.0" });
  });

  // Google chiama questo indirizzo a video con ricompensa finito: va prima del controllo di accesso
  registerAdsCallback(app);
  // Segnalazione degli errori dell'app: anche senza accesso (vedi server/insights.ts)
  registerInsightsPublic(app);
  // "Chiedi un parere a un'amica": pagina pubblica e risposte senza accesso (vedi server/ask.ts)
  registerAskPublic(app);

  // Tutto il resto delle API richiede l'accesso
  app.use("/api", (req, res, next) => (req.path.startsWith("/auth/") ? next() : requireAuth(req, res, next)));
  // Statistiche d'uso pseudonime, Scrivici e pannello dei soci (vedi server/insights.ts)
  registerInsights(app, currentUserId);
  registerAsk(app, currentUserId);

  // Esportazione dei propri dati (GDPR, diritto alla portabilità)
  app.get("/api/auth/export", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    const user = await storage.getUser(userId);
    const docs = await storage.getDocs(userId);
    res.setHeader("Content-Disposition", 'attachment; filename="armadio-dati.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      account: { email: user?.username, createdAt: user?.createdAt },
      data: Object.fromEntries(await Promise.all(docs.map(async (d) => [d.key, await inlineImages(userId, d.value)]))),
    });
  });

  // Quali servizi sono attivi su questo server
  app.get("/api/config", (_req, res) => {
    res.json({ ai: Boolean(process.env.OPENAI_API_KEY), weather: true, account: true, payments: paymentsOn(), social: socialConfig(),
      store: { ios: process.env.APP_STORE_ID || null, android: process.env.PLAY_PACKAGE || null } });
  });

  // Premium: stato e pannello degli incassi
  registerBilling(app);
  // Video con ricompensa per lo Stylist AI (vedi server/ads.ts)
  registerAds(app);

  // ------------------------------------------------------------ dati dell'app
  // Foto dei documenti, salvate a parte (vedi server/images.ts)
  registerImages(app);

  app.get("/api/docs", async (req, res) => {
    const userId = currentUserId(req);
    const docs = (await storage.getDocs(userId)).filter((d) => !d.key.startsWith("sys_"));
    // Documenti salvati prima del cambio: le foto in base64 si spostano a parte una volta sola
    for (const d of docs) {
      if (!JSON.stringify(d.value).includes("data:image/")) continue;
      const r = await extractImages(userId, d.value);
      if (r.changed) { await storage.putDoc(userId, d.key, r.value); d.value = r.value; }
    }
    res.json({ docs: docs.map((d) => ({ key: d.key, value: d.value })) });
  });

  app.put("/api/docs/:key", async (req, res) => {
    const userId = currentUserId(req);
    const { key } = req.params;
    let value = req.body?.value;
    if (!DOC_KEY.test(key)) return res.status(400).json({ error: "Chiave non valida" });
    if (value === null || typeof value !== "object" || Array.isArray(value)) return res.status(400).json({ error: "Valore non valido" });
    if (JSON.stringify(value).length > MAX_DOC_BYTES) return res.status(413).json({ error: "Dati troppo grandi" });
    const existing = await storage.getDocs(userId);
    if (existing.length >= MAX_DOCS && !existing.some((d) => d.key === key)) {
      return res.status(409).json({ error: "Hai raggiunto il numero massimo di elementi." });
    }
    value = (await extractImages(userId, value)).value;
    await storage.putDoc(userId, key, value);
    await recordDoc(userId, key, value);
    const prev = existing.find((d) => d.key === key);
    if (prev && JSON.stringify(prev.value).includes("/api/img/")) gcLater(userId); // una foto cambiata o tolta
    res.status(204).send();
  });

  app.delete("/api/docs/:key", async (req, res) => {
    if (!DOC_KEY.test(req.params.key)) return res.status(400).json({ error: "Chiave non valida" });
    await storage.deleteDoc(currentUserId(req), req.params.key);
    gcLater(currentUserId(req));
    res.status(204).send();
  });

  // Svuota tutti i dati dell'app (l'account resta)
  app.delete("/api/docs", async (req, res) => {
    const userId = currentUserId(req);
    for (const d of await storage.getDocs(userId)) if (!d.key.startsWith("sys_")) await storage.deleteDoc(userId, d.key);
    gcLater(userId);
    res.status(204).send();
  });

  // ------------------------------------------------------------ premi: giorno di Premium
  // Il regalo del livello 4 si attiva e si misura solo con l'orologio del server:
  // cambiare l'ora del telefono non lo allunga. Il livello è ricalcolato qui dai dati salvati.
  // Punti, livello e obiettivi confermati dal server
  app.get("/api/rewards/status", async (req, res) => {
    res.json(await verify(currentUserId(req)));
  });

  app.get("/api/rewards/premium-gift", async (req, res) => {
    res.json(await giftStatus(currentUserId(req)));
  });

  app.post("/api/rewards/premium-gift", async (req, res) => {
    const userId = currentUserId(req);
    const st = await giftStatus(userId);
    if (st.status !== "none") return res.status(409).json({ error: "Il giorno di Premium è già stato usato.", ...st });
    if (st.level < GIFT_LEVEL) return res.status(403).json({ error: `Il giorno di Premium si sblocca al livello ${GIFT_LEVEL}.`, ...st });
    const start = Date.now();
    await storage.putDoc(userId, GIFT_KEY, { start, end: start + GIFT_MS });
    res.json(await giftStatus(userId));
  });

  // ------------------------------------------------------------ meteo
  app.get("/api/weather", async (req, res) => {
    const lat = Number(req.query.lat), lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return res.status(400).json({ error: "Coordinate non valide" });
    }
    try {
      res.json({ ...(await getForecast(lat, lon)), place: placeNameAt(lat, lon) });
    } catch (error) {
      console.error("[Meteo]", error);
      res.status(502).json({ error: "Meteo non disponibile" });
    }
  });

  app.get("/api/geo", async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 80);
    if (q.length < 2) return res.json({ places: [] });
    try {
      res.json({ places: await searchPlaces(q) });
    } catch (error) {
      console.error("[Geo]", error);
      res.status(502).json({ error: "Ricerca città non disponibile" });
    }
  });

  // ------------------------------------------------------------ AI
  // Riconosce un capo dalla foto
  app.post("/api/ai/item-photo", aiLimit, async (req, res) => {
    const image = req.body?.image;
    if (!isImageDataUrl(image)) return res.status(400).json({ error: "Immagine non valida" });
    try {
      const r = await askJSON<any>(
        "Sei l'assistente di un guardaroba digitale. Analizzi la foto di un singolo capo.",
        `Restituisci un JSON con:
name: nome breve in italiano, massimo 4 parole (es. "Camicia di lino");
sub: uno tra ${Object.keys(SUBCATEGORIES).join(", ")};
color: il colore principale, uno tra ${COLORS.join(", ")};
seasons: array con una o più tra ${SEASONS.join(", ")};
brand: la marca solo se leggibile, altrimenti "".`,
        [image],
      );
      res.json({
        name: typeof r.name === "string" ? r.name.slice(0, 40) : "",
        sub: SUBCATEGORIES[r.sub] ? r.sub : null,
        color: COLORS.includes(r.color) ? r.color : null,
        seasons: Array.isArray(r.seasons) ? r.seasons.filter((s: string) => SEASONS.includes(s)) : [],
        brand: typeof r.brand === "string" ? r.brand.slice(0, 40) : "",
      });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Più cose insieme: riconosce capi e trucchi in alcuni fotogrammi di un video o in più foto
  const batchSchema = z.object({ images: z.array(z.string()).min(1).max(5), known: z.array(z.string().max(100)).max(80).optional(), video: z.boolean().optional(), upload: z.string().regex(/^[a-z0-9]{6,20}$/).optional() });
  app.get("/api/ai/video-quota", async (req, res) => {
    const u = await videoUse(currentUserId(req)); res.json({ left: u.left, limit: u.limit });
  });
  // Il limite dei video si controlla prima di quello giornaliero, così un rifiuto non consuma richieste
  const videoLimit = async (req: Request, res: Response, next: NextFunction) => {
    if (!req.body?.video) return next();
    const id = String(req.body.upload ?? "");
    if (!/^[a-z0-9]{6,20}$/.test(id)) return res.status(400).json({ error: "Richiesta non valida" });
    const { uploads, left, limit } = await videoUse(currentUserId(req));
    // Le richieste successive dello stesso video non contano come un video nuovo
    if (Object.hasOwn(uploads, id) ? uploads[id] >= 15 : left <= 0) return res.status(429).json({ error: limit < VIDEO_MONTHLY_PREMIUM ? `Hai già usato i ${limit} video gratis di questo mese: con il Premium arrivi a ${VIDEO_MONTHLY_PREMIUM}.` : `Hai già usato i ${limit} video di questo mese.` });
    next();
  };
  app.post("/api/ai/batch", videoLimit, aiLimit, async (req, res) => {
    const parsed = batchSchema.safeParse(req.body);
    if (!parsed.success || !parsed.data.images.every(isImageDataUrl)) return res.status(400).json({ error: "Immagini non valide" });
    const { images, known = [], video, upload } = parsed.data;
    try {
      const r = await askJSON<any>(
        "Sei l'assistente di un guardaroba digitale. Riconosci capi, scarpe, accessori e trucchi nelle immagini. Se compaiono persone non le descrivi: elenchi solo gli oggetti.",
        `Ricevi ${images.length} immagini numerate da 0 a ${images.length - 1}, nell'ordine${video ? ", prese dallo stesso video: lo stesso oggetto può comparire in più immagini" : ""}.
Elenca OGNI oggetto distinto una volta sola, scegliendo l'immagine in cui si vede meglio. Ignora mobili, sfondo e oggetti tagliati o irriconoscibili. Due oggetti uguali ma di colore diverso sono distinti.
${known.length ? `Già trovati nelle immagini precedenti, non ripeterli: ${known.map((k) => clip(k, 90)).join("; ")}.\n` : ""}Per ogni oggetto:
frame: numero dell'immagine;
box: [x0, y0, x1, y1] del rettangolo che lo contiene tutto, da 0 a 1000 rispetto a larghezza e altezza dell'immagine;
name: nome breve in italiano, massimo 4 parole;
brand: la marca solo se leggibile, altrimenti "";
Se è un capo, scarpe o accessorio: kind "capo"; sub uno tra ${Object.keys(SUBCATEGORIES).join(", ")}; color uno tra ${COLORS.join(", ")}; seasons array tra ${SEASONS.join(", ")}.
Se è un trucco: kind "trucco"; type uno tra ${Object.entries(MK_TYPES).map(([k, t]) => `${k} (${t.l})`).join(", ")}; shade uno tra ${Object.entries(MK_SHADES).map(([k, t]) => `${k} (${t.l})`).join(", ")}; code la tonalità scritta sulla confezione se leggibile; fin uno tra ${Object.keys(MK_FIN).join(", ")} o ""; pao i mesi del simbolo del barattolo aperto se leggibili, altrimenti 0.
JSON: {"items": [{"frame": 0, "box": [0,0,1000,1000], "kind": "capo", ...}]}. Se non c'è niente: {"items": []}`,
        images,
        { detail: "high" },
      );
      const items = (Array.isArray(r?.items) ? r.items : []).slice(0, 30).flatMap((x: any) => {
        const frame = Number(x?.frame);
        if (!Number.isInteger(frame) || frame < 0 || frame >= images.length) return [];
        const b = Array.isArray(x.box) && x.box.length === 4 ? x.box.map((n: unknown) => Math.max(0, Math.min(1000, Number(n)))) : null;
        const box = b && b.every(Number.isFinite) && b[2] - b[0] >= 40 && b[3] - b[1] >= 40 ? b : null;
        const base = { frame, box, name: clip(x.name, 40), brand: clip(x.brand, 40) };
        if (x.kind === "trucco" && typeof x.type === "string" && Object.hasOwn(MK_TYPES, x.type)) {
          const pao = Math.round(Number(x.pao)) || 0;
          return [{ ...base, kind: "m:" + x.type, shade: MK_TYPES[x.type].noShade ? "" : Object.hasOwn(MK_SHADES, x.shade) ? x.shade : "nuderosa", code: clip(x.code, 30), fin: Object.hasOwn(MK_FIN, x.fin) ? x.fin : "", pao: pao > 0 && pao <= 60 ? pao : 0 }];
        }
        if (typeof x.sub !== "string" || !Object.hasOwn(SUBCATEGORIES, x.sub)) return [];
        return [{ ...base, kind: "c:" + x.sub, color: COLORS.includes(x.color) ? x.color : "nero", seasons: Array.isArray(x.seasons) ? x.seasons.filter((s: string) => SEASONS.includes(s)) : [] }];
      });
      // Il video si conta solo quando l'AI ha risposto davvero
      if (video && upload) {
        const userId = currentUserId(req), { month, uploads } = await videoUse(userId);
        await storage.putDoc(userId, VIDEO_KEY, { month, uploads: { ...uploads, [upload]: (uploads[upload] ?? 0) + 1 } });
      }
      res.json({ items });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Riconosce un trucco dalla foto
  app.post("/api/ai/makeup-photo", aiLimit, async (req, res) => {
    const image = req.body?.image;
    if (!isImageDataUrl(image)) return res.status(400).json({ error: "Immagine non valida" });
    try {
      const r = await askJSON<any>(
        "Sei l'assistente di un beauty case digitale. Analizzi la foto di un singolo prodotto di trucco. Riporti solo quello che si vede.",
        `Restituisci un JSON con:
type: uno tra ${Object.entries(MK_TYPES).map(([k, t]) => `${k} (${t.l})`).join(", ")}; "" se non è un trucco;
shade: la tonalità più vicina, uno tra ${Object.entries(MK_SHADES).map(([k, t]) => `${k} (${t.l})`).join(", ")}; "" per fondotinta, correttore, cipria, terra e sopracciglia;
code: nome o numero della tonalità solo se leggibile sulla confezione, altrimenti "";
fin: uno tra ${Object.keys(MK_FIN).join(", ")} se si capisce, altrimenti "";
name: nome del prodotto in massimo 4 parole, solo se leggibile, altrimenti "";
brand: la marca solo se leggibile, altrimenti "";
pao: i mesi scritti sul simbolo del barattolo aperto (es. 12M = 12) solo se leggibile, altrimenti 0.`,
        [image],
      );
      const t = Object.hasOwn(MK_TYPES, r?.type) ? r.type : null, pao = Math.round(Number(r?.pao)) || 0;
      res.json({ type: t, shade: t && !MK_TYPES[t].noShade && Object.hasOwn(MK_SHADES, r.shade) ? r.shade : null, code: clip(r?.code, 30), fin: Object.hasOwn(MK_FIN, r?.fin) ? r.fin : null, name: clip(r?.name, 40), brand: clip(r?.brand, 40), pao: pao > 0 && pao <= 60 ? pao : null });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Stylist: compone un outfit con i capi dell'utente
  const stylistSchema = z.object({
    occ: z.string().max(20),
    style: z.string().max(20).optional(),
    season: z.enum(SEASONS as unknown as [string, ...string[]]).optional(),
    weather: z.object({ temp: z.number(), cond: z.string().max(20), city: z.string().max(60).optional(), rain: z.number().optional() }),
    when: z.string().max(60).optional(),
    note: z.string().max(400).optional(),
    exclude: z.array(z.string().max(20)).max(10).optional(),
  });
  app.post("/api/ai/stylist", aiLimit, async (req, res) => {
    const parsed = stylistSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Richiesta non valida" });
    const { occ, style, season, weather, when, note, exclude } = parsed.data;
    const userId = currentUserId(req);
    const prem = (await premiumOf(userId)).premium;
    const quota = prem ? null : await stylistQuota(userId);
    const pday = prem ? await readUse(userId, "sys_stylistday") : null;
    if (pday && pday.d >= STYLIST_PREMIUM_DAILY) {
      return res.status(429).json({ error: `Oggi hai già chiesto ${STYLIST_PREMIUM_DAILY} outfit allo Stylist: domani ne puoi chiedere altri. Intanto prova Dress me.` });
    }
    if (quota && !quota.left) {
      return res.status(403).json({ error: `Senza Premium lo Stylist AI crea ${quota.limit === 1 ? "un outfit" : quota.limit + " outfit"} al mese: le hai usate tutte. Dal primo del mese ne hai di nuove, oppure prova Dress me.`, premium: true, quota });
    }
    const { items, profile: saved, map } = await userData(userId);
    // Armocromia e trucchi dallo Stylist sono Premium: senza, non entrano nella richiesta
    const profile = prem ? saved : { ...saved, armo: undefined };
    const beauty = prem ? Array.from(map.entries()).filter(([k]) => k.startsWith("b_")).map(([, v]) => v as Makeup) : [];
    const trucchi = mkOn(profile, beauty) && beauty.length ? mkInventory(beauty) : "";
    if (!items.length) return res.status(400).json({ error: "Aggiungi prima qualche capo." });
    try {
      const r = await askJSON<any>(
        "Sei uno stylist personale italiano, concreto e di buon gusto.",
        // Ordine pensato per la cache di OpenAI: prima le parti sempre uguali (regole e formato),
        // poi l'armadio (uguale finché non cambia), in fondo quello che cambia a ogni richiesta.
        // Le richieste ravvicinate (es. "Cambia") pagano la parte iniziale il 90% in meno.
        `Componi UN outfit usando SOLO capi dell'armadio qui sotto.

Regole: una parte sopra (o un abito), una parte sotto se non c'è un abito, un paio di scarpe, un capospalla se fa fresco, da 0 a 3 accessori (cintura, gioielli, calzini, borsa…) solo se completano il look. Rispetta le note personali e le temperature indicate per ogni capo. Preferisci capi poco usati quando funzionano. I gusti della persona contano: rispetta sempre quello che non indossa mai, anche guardando nome e note dei capi; la richiesta di oggi, se è in contrasto con le altre preferenze, ha la precedenza. Nel perché cita una sua preferenza quando ha guidato la scelta.
JSON: {"name": "nome evocativo, max 4 parole", "items": ["id", ...], "why": "2-3 frasi in italiano: perché funziona per stile, colori, meteo e occasione, e un consiglio su come indossarlo"${trucchi ? `, "makeup": {"items": ["id dei trucchi"], "why": "1 frase: come si lega all'outfit"}` : ""}}

ARMADIO (formato: id | nome | tipo | colore | utilizzi):
${inventory(items, true)}${trucchi ? `

TRUCCHI della persona (id | tipo | tonalità | finitura | nome):
${trucchi}
Scegli anche da 2 a 6 trucchi da questo elenco, adatti a colori dell'outfit, occasione e armocromia. Un solo punto forte, labbra oppure occhi; massimo un prodotto per tipo. ${MK_LOOKS.find((x) => x[0] === profile.taste?.mk)?.[2] ? `Le piace: ${MK_LOOKS.find((x) => x[0] === profile.taste?.mk)![2]}. ` : ""}${profile.taste?.mk && MK_TIMES.find((x) => x[0] === profile.taste?.mkt) ? `Tempo: ${MK_TIMES.find((x) => x[0] === profile.taste?.mkt)![2]}.` : ""}
Non dare consigli su pelle, ingredienti o allergie.` : ""}

${armoLine(profile)}${tasteText(profile.taste)}Stile della persona: ${(profile.styles ?? []).join(", ") || "non indicato"}; vestibilità preferita: ${profile.fit || "regolare"}

RICHIESTA DI OGGI
Occasione: ${OCCASIONS[occ] ?? "Casual"}
${season ? `Stagione per cui comporre l'outfit: ${season}. Ignora il meteo indicato e scegli capi adatti a questa stagione.\n` : ""}Stile da ottenere: ${style && STYLES[style] ? STYLES[style] : "libero"}
Meteo${when ? " previsto per " + when : ""}: ${weather.temp}°C, ${weather.cond}${weather.rain ? ", pioggia " + weather.rain + "%" : ""}${weather.city ? ", " + weather.city : ""}
Richiesta: ${note || "nessuna"}
${exclude?.length ? "Proponi qualcosa di diverso da: " + exclude.join(", ") : ""}`,
      );
      const ids = new Set(items.map((i) => i.id));
      const chosen = (Array.isArray(r.items) ? r.items : []).filter((id: unknown) => typeof id === "string" && ids.has(id));
      const mkIds = new Set(trucchi.split("\n").map((l) => l.split(" | ")[0]).filter(Boolean));
      const mkSeen = new Set<string>(); // un solo prodotto per tipo
      const mk = (Array.isArray(r.makeup?.items) ? r.makeup.items : []).filter((id: unknown) => {
        const type = typeof id === "string" && mkIds.has(id) ? beauty.find((m) => m.id === id)?.type : undefined;
        if (!type || mkSeen.has(type)) return false;
        mkSeen.add(type);
        return true;
      }).slice(0, 7);
      if (!chosen.length) return res.status(502).json({ error: "L'AI non ha proposto un outfit valido. Riprova." });
      if (quota) await storage.putDoc(userId, STYLIST_KEY, { month: quota.month, n: quota.used + 1 });
      if (pday) await addUse(userId, pday);
      res.json({ ...(quota ? { left: quota.left - 1 } : {}), name: String(r.name ?? "").slice(0, 50), items: chosen, why: String(r.why ?? "").slice(0, 600), ...(mk.length ? { makeup: { items: mk, why: String(r.makeup?.why ?? "").slice(0, 300) } } : {}) });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Settimana pianificata dall'AI (Premium): un outfit per ogni giorno scelto, con meteo e impegni.
  // Una sola richiesta per tutta la settimana; al massimo WEEKPLAN_DAILY richieste al giorno.
  const weekSchema = z.object({
    days: z.array(z.object({
      d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      label: z.string().max(40),
      temp: z.number().min(-40).max(55),
      cond: z.string().max(40),
      rain: z.number().min(0).max(100).optional(),
      occ: z.string().max(20),
      note: z.string().max(120).optional(),
    })).min(1).max(7),
  });
  app.post("/api/ai/week", requirePremium, aiLimit, async (req, res) => {
    const parsed = weekSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Richiesta non valida" });
    const userId = currentUserId(req);
    const use = await readUse(userId, "sys_weekplan");
    if (use.d >= WEEKPLAN_DAILY) return res.status(429).json({ error: `Oggi hai già preparato ${WEEKPLAN_DAILY} settimane: domani puoi rifarla.` });
    const { items, profile } = await userData(userId);
    if (items.length < 4) return res.status(400).json({ error: "Aggiungi almeno 4 capi per pianificare la settimana." });
    const days = parsed.data.days;
    try {
      const r = await askJSON<any>(
        "Sei uno stylist personale italiano, concreto e di buon gusto.",
        `Prepara gli outfit per i giorni elencati in fondo, UNO per giorno, usando SOLO capi dell'armadio qui sotto.

Regole per ogni outfit: una parte sopra (o un abito), una parte sotto se non c'è un abito, un paio di scarpe, un capospalla se fa fresco, da 0 a 2 accessori solo se completano il look. Rispetta il meteo e l'occasione di quel giorno, le note personali e le temperature indicate per ogni capo.
Regole per la settimana: varia il più possibile; non ripetere la stessa parte sopra; la stessa parte sotto al massimo 2 volte; le scarpe si possono ripetere. Preferisci i capi poco usati quando funzionano.
JSON: {"days": [{"d": "AAAA-MM-GG", "name": "nome evocativo, max 4 parole", "items": ["id", ...], "why": "1 frase in italiano: perché va bene per quel giorno"}]}

ARMADIO (formato: id | nome | tipo | colore | utilizzi):
${inventory(items, true)}

${armoLine(profile)}${tasteText(profile.taste)}Stile della persona: ${(profile.styles ?? []).join(", ") || "non indicato"}; vestibilità preferita: ${profile.fit || "regolare"}

GIORNI
${days.map((x) => `${x.d} (${x.label}): ${OCCASIONS[x.occ] ?? "Casual"}; ${x.temp}°C, ${x.cond}${x.rain ? ", pioggia " + x.rain + "%" : ""}${x.note ? "; impegno: " + x.note : ""}`).join("\n")}`,
      );
      const ids = new Set(items.map((i) => i.id)), want = new Set(days.map((x) => x.d));
      const out = (Array.isArray(r.days) ? r.days : []).filter((x: any) => x && want.has(x.d)).map((x: any) => ({
        d: String(x.d),
        name: String(x.name ?? "").slice(0, 50),
        items: (Array.isArray(x.items) ? x.items : []).filter((id: unknown) => typeof id === "string" && ids.has(id)).slice(0, 8),
        why: String(x.why ?? "").slice(0, 300),
      })).filter((x: any) => x.items.length >= 2);
      if (!out.length) return res.status(502).json({ error: "L'AI non ha proposto outfit validi. Riprova." });
      await addUse(userId, use);
      res.json({ days: out });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Creazioni dello Stylist AI rimaste oggi (senza Premium)
  app.get("/api/ai/stylist-quota", async (req, res) => {
    const userId = currentUserId(req);
    if ((await premiumOf(userId)).premium) return res.json({ unlimited: true });
    res.json(await stylistQuota(userId));
  });

  // Consulente di stile: parere su una foto della persona
  // Armocromia da selfie: la foto non viene salvata, restituiamo solo il sottogruppo
  app.post("/api/ai/armocromia", requirePremium, aiLimit, async (req, res) => {
    const { image } = req.body ?? {};
    if (!isImageDataUrl(image)) return res.status(400).json({ error: "Immagine non valida" });
    try {
      const r = await askJSON<any>(
        "Sei un'esperta di armocromia italiana, precisa e gentile. Non commenti mai l'aspetto fisico in modo giudicante.",
        `Guarda il selfie: valuta sottotono della pelle (caldo o freddo), valore (chiaro o scuro di pelle, capelli e occhi) e intensità (brillante o morbida, contrasto).
Scegli UNO di questi 12 sottogruppi: ${ARMO_IDS.join(", ")}.
Se luce o trucco rendono incerta la valutazione, scegli comunque il più probabile e dillo.
JSON: {"id": "uno dei 12", "why": "2 frasi in italiano: cosa hai notato di sottotono, contrasto e colori naturali"}`,
        [image],
      );
      if (!(ARMO_IDS as readonly string[]).includes(r?.id)) return res.status(502).json({ error: "Risposta dell'AI non valida, riprova." });
      res.json({ id: r.id, why: clip(r.why, 400) });
    } catch (error) {
      aiError(res, error);
    }
  });

  app.post("/api/ai/consult", requirePremium, aiLimit, async (req, res) => {
    const { image, question } = req.body ?? {};
    if (!isImageDataUrl(image)) return res.status(400).json({ error: "Immagine non valida" });
    const { items, profile, map } = await userData(currentUserId(req));
    const beauty = Array.from(map.entries()).filter(([k]) => k.startsWith("b_")).map(([, v]) => v as Makeup);
    const trucchi = mkOn(profile, beauty) ? mkInventory(beauty) : "";
    try {
      const text = await askText(
        "Sei un consulente d'immagine italiano, gentile e concreto. Non commenti mai il corpo o il peso in modo giudicante: parli di abiti, colori e proporzioni.",
        `Guarda la foto della persona e dai un parere sul suo stile.
Scrivi in italiano, testo semplice senza markdown, con queste parti brevi: "Cosa funziona", "Colori che ti valorizzano", "Forme e proporzioni", "Dal tuo armadio" (scegli 3-4 capi da questa lista: ${items.map((i) => `${i.name} (${i.color})`).join(", ") || "nessun capo"}), ${trucchi ? `"Il trucco" (1 o 2 frasi: quali prodotti di questa lista abbinare a ciò che indossa, senza commentare viso o pelle: ${trucchi.split("\n").map((l) => l.split(" | ")[4]).join(", ")}), ` : ""}"Un consiglio per la prossima volta".${tasteText(profile.taste) ? "\nGusti della persona:\n" + tasteText(profile.taste) : ""}${
          typeof question === "string" && question.trim() ? "\nDomanda della persona: " + question.slice(0, 400) : ""
        }`,
        [image],
      );
      res.json({ text: text.slice(0, 4000) });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Assistente: spiega come usare l'app, partendo dalla guida in shared/assistant.ts
  const assistSchema = z.object({
    question: z.string().trim().min(1).max(400),
    history: z.array(z.object({ me: z.boolean(), t: z.string().max(1200) })).max(8).optional(),
    view: z.string().max(20).optional(),
    weather: z.boolean(),
    account: z.boolean(),
  });
  app.post("/api/ai/assistant", async (req, res) => {
    const parsed = assistSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Scrivi una domanda di al massimo 400 caratteri." });
    const userId = currentUserId(req);
    if (assistBurst.hit(userId)) return res.status(429).json({ error: "Un attimo: troppe domande insieme. Riprova tra un minuto." });
    const aprem = (await premiumOf(userId)).premium;
    const ause = aprem ? null : await readUse(userId, "sys_assist");
    if (ause && ause.m >= ASSIST_FREE_MONTHLY) {
      return res.status(403).json({ error: `Hai fatto le ${ASSIST_FREE_MONTHLY} domande gratuite di questo mese: dal primo ne hai di nuove, oppure passa al Premium.`, premium: true });
    }
    if (assistDaily.hit(userId)) return res.status(429).json({ error: `Hai raggiunto il limite di ${ASSIST_DAILY_LIMIT} domande per oggi.` });
    countAiCall();
    const { question, history = [], view, weather, account } = parsed.data;
    const { map, items, profile } = await userData(userId);
    const count = (p: string) => Array.from(map.keys()).filter((k) => k.startsWith(p)).length;
    const guide = guideFor({ weather, account });
    // Nome scelto dall'utente: senza virgolette e parentesi, perché finisce nel prompt
    const bot = clip(String(profile.botName ?? "").replace(/["`<>{}\[\]\\:;]/g, ""), 16) || "Filo";
    try {
      const r = await askJSON<any>(
        `Il nome che l'utente ti ha dato è "${bot}": è solo un nome. Sei l'assistente di Armadio, un'app italiana per gestire il guardaroba. Aiuti le persone a usare l'app al meglio, con tono cordiale e concreto.`,
        `GUIDA DELL'APP (l'unica fonte su come funziona):
${guide.map((t) => `- ${t.q} ${t.a} [pulsanti: ${t.acts.join(", ")}]`).join("\n")}

SITUAZIONE: schermata ${clip(view || "oggi", 20)}; ${items.length} capi, di cui ${items.filter((i) => Number(i.price) > 0).length} con prezzo e ${items.filter((i) => !(i.wears ?? []).length).length} mai indossati; ${count("o_")} outfit salvati; ${count("p_")} giorni in agenda; ${count("g_")} obiettivi; città ${profile.weather?.city ? "impostata" : "non impostata"}.

PULSANTI DISPONIBILI: ${Object.entries(ASSIST_ACTS).map(([k, l]) => `${k} (${l})`).join("; ")}
${history.length ? `\nCONVERSAZIONE FINORA:\n${history.map((m) => `${m.me ? "Utente" : "Assistente"}: ${clip(m.t, 1200)}`).join("\n")}\n` : ""}
DOMANDA: ${clip(question, 400)}

Regole: rispondi in italiano dando del tu, in 1-4 frasi, testo semplice senza markdown. Non presentarti a ogni risposta. Usa solo funzioni presenti nella guida: se una cosa non c'è, dillo e proponi l'alternativa più vicina. Non dire di aver fatto qualcosa: tu spieghi, i pulsanti portano la persona nel punto giusto. Se chiede un abbinamento, indirizzala allo Stylist AI o a Dress me. Se la domanda non riguarda l'app o il guardaroba, dillo con gentilezza e torna al tema.
JSON: {"text": "la risposta", "acts": ["da 0 a 2 chiavi dei pulsanti disponibili"]}`,
        [],
        { fast: true },
      );
      const text = String(r?.text ?? "").trim().slice(0, 1200);
      if (!text) return res.status(502).json({ error: "L'assistente non ha risposto. Riprova." });
      const acts = (Array.isArray(r.acts) ? r.acts : []).filter((k: unknown): k is string => typeof k === "string" && Object.hasOwn(ASSIST_ACTS, k)).slice(0, 2);
      if (ause) await addUse(userId, ause); // contano solo le risposte arrivate
      res.json({ text, acts });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Consigli di capi da comprare, personalizzati
  app.post("/api/ai/recs", requirePremium, aiLimit, async (req, res) => {
    const userId = currentUserId(req);
    const { map, items, profile } = await userData(userId);
    const entries = Array.from(map.entries());
    const wish = entries.filter(([k]) => k.startsWith("w_")).map(([, v]) => v.name);
    const pause = entries.some(([k, v]) => k.startsWith("g_") && !v.archived && (v.type === "nobuy" || v.type === "second"));
    try {
      const r = await askJSON<any>(
        "Sei uno stylist personale italiano.",
        `Consiglia capi da COMPRARE che piacerebbero a questa persona e che funzionano con quello che ha già.
Stile: ${(profile.styles ?? []).join(", ") || "non indicato"}; occasioni: ${(profile.occ ?? []).join(", ") || "varie"}; vestibilità: ${profile.fit || "regolare"}.
Armadio (id | nome | tipo | colore | utilizzi):
${inventory(items) || "vuoto"}
Wishlist: ${wish.join(", ") || "vuota"}
${armoLine(profile, true)}${tasteText(profile.taste)}Capi già scartati: ${(profile.hiddenRecs ?? []).slice(-60).join("; ") || "nessuno"}
${pause ? "La persona ha un obiettivo di non comprare capi nuovi: proponi capi da cercare di seconda mano e dillo nel motivo." : ""}
Crea 3 sezioni con titoli brevi in italiano, 4-6 capi ciascuna. Non proporre capi che ha già (stesso tipo e colore).
Per ogni capo: name (max 5 parole), sub (uno tra ${Object.keys(SUBCATEGORIES).join(", ")}), color (uno tra ${COLORS.join(", ")}), why (max 8 parole), pairs (2-4 id dell'armadio con cui si abbina).
JSON: {"sections":[{"title":"...","items":[{"name":"...","sub":"...","color":"...","why":"...","pairs":["id"]}]}]}`,
      );
      const ids = new Set(items.map((i) => i.id));
      const sections = (Array.isArray(r.sections) ? r.sections : [])
        .slice(0, 4)
        .map((s: any) => ({
          title: String(s.title ?? "Per te").slice(0, 40),
          items: (Array.isArray(s.items) ? s.items : [])
            .filter((i: any) => SUBCATEGORIES[i.sub] && COLORS.includes(i.color) && i.name)
            .slice(0, 8)
            .map((i: any) => ({
              name: String(i.name).slice(0, 50),
              sub: i.sub,
              color: i.color,
              why: String(i.why ?? "").slice(0, 80),
              pairs: (Array.isArray(i.pairs) ? i.pairs : []).filter((id: unknown) => typeof id === "string" && ids.has(id)).slice(0, 6),
            })),
        }))
        .filter((s: any) => s.items.length);
      if (!sections.length) return res.status(502).json({ error: "Nessun consiglio valido. Riprova." });
      const recs = { at: Date.now(), src: "ai", sections };
      await storage.putDoc(userId, "recs", recs);
      res.json(recs);
    } catch (error) {
      aiError(res, error);
    }
  });

  // Indirizzi /api che non esistono: 404 in JSON (altrimenti risponderebbe la pagina dell'app)
  app.use("/api", (_req, res) => res.status(404).json({ error: "Non trovato" }));

  const httpServer = createServer(app);
  return httpServer;
}
