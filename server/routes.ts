import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { recordDoc, verify } from "./rewards";
import { setupAuth, requireAuth, currentUserId, createRateLimiter } from "./auth";
import { askJSON, askText, isImageDataUrl, AiUnavailableError } from "./services/ai";
import { getForecast, searchPlaces } from "./services/weather";
import { searchProducts, shopConfigured, ShopNotConfiguredError, ShopBusyError } from "./services/shopifyCatalog";
import { SUBCATEGORIES, COLORS, SEASONS, OCCASIONS, STYLES, ARMO_IDS, DOC_KEY } from "@shared/wardrobe";

// ------------------------------------------------------------ limiti
// AI: al massimo AI_DAILY_LIMIT richieste al giorno per utente (predefinito 20) e 5 al minuto.
// I contatori sono in memoria: si azzerano al riavvio.
const AI_DAILY_LIMIT = Math.max(1, parseInt(process.env.AI_DAILY_LIMIT || "20", 10) || 20);
const aiDaily = createRateLimiter(AI_DAILY_LIMIT, 24 * 60 * 60 * 1000);
const aiBurst = createRateLimiter(5, 60 * 1000);
const shopBurst = createRateLimiter(30, 60 * 1000);
const MAX_DOCS = 5000;
const MAX_DOC_BYTES = 300_000; // una foto ridotta sta ampiamente sotto

function aiLimit(req: Request, res: Response, next: NextFunction) {
  const userId = currentUserId(req);
  if (aiBurst.hit(userId)) return res.status(429).json({ error: "Troppe richieste AI. Aspetta un minuto e riprova." });
  if (aiDaily.hit(userId)) {
    return res.status(429).json({ error: `Hai raggiunto il limite di ${AI_DAILY_LIMIT} richieste AI per oggi. Riprova domani.` });
  }
  next();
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
    .filter((i) => !cleanOnly || !isDirty(i))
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

  // Tutto il resto delle API richiede l'accesso
  app.use("/api", (req, res, next) => (req.path.startsWith("/auth/") ? next() : requireAuth(req, res, next)));

  // Esportazione dei propri dati (GDPR, diritto alla portabilità)
  app.get("/api/auth/export", requireAuth, async (req, res) => {
    const userId = currentUserId(req);
    const user = await storage.getUser(userId);
    const docs = await storage.getDocs(userId);
    res.setHeader("Content-Disposition", 'attachment; filename="armadio-dati.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      account: { email: user?.username, createdAt: user?.createdAt },
      data: Object.fromEntries(docs.map((d) => [d.key, d.value])),
    });
  });

  // Quali servizi sono attivi su questo server
  app.get("/api/config", (_req, res) => {
    res.json({ ai: Boolean(process.env.OPENAI_API_KEY), shop: shopConfigured(), weather: true });
  });

  // ------------------------------------------------------------ dati dell'app
  app.get("/api/docs", async (req, res) => {
    const docs = await storage.getDocs(currentUserId(req));
    res.json({ docs: docs.filter((d) => !d.key.startsWith("sys_")).map((d) => ({ key: d.key, value: d.value })) });
  });

  app.put("/api/docs/:key", async (req, res) => {
    const userId = currentUserId(req);
    const { key } = req.params;
    const value = req.body?.value;
    if (!DOC_KEY.test(key)) return res.status(400).json({ error: "Chiave non valida" });
    if (value === null || typeof value !== "object" || Array.isArray(value)) return res.status(400).json({ error: "Valore non valido" });
    if (JSON.stringify(value).length > MAX_DOC_BYTES) return res.status(413).json({ error: "Dati troppo grandi" });
    const existing = await storage.getDocs(userId);
    if (existing.length >= MAX_DOCS && !existing.some((d) => d.key === key)) {
      return res.status(409).json({ error: "Hai raggiunto il numero massimo di elementi." });
    }
    await storage.putDoc(userId, key, value);
    await recordDoc(userId, key, value);
    res.status(204).send();
  });

  app.delete("/api/docs/:key", async (req, res) => {
    if (!DOC_KEY.test(req.params.key)) return res.status(400).json({ error: "Chiave non valida" });
    await storage.deleteDoc(currentUserId(req), req.params.key);
    res.status(204).send();
  });

  // Svuota tutti i dati dell'app (l'account resta)
  app.delete("/api/docs", async (req, res) => {
    const userId = currentUserId(req);
    for (const d of await storage.getDocs(userId)) if (!d.key.startsWith("sys_")) await storage.deleteDoc(userId, d.key);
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
      res.json(await getForecast(lat, lon));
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

  // ------------------------------------------------------------ negozi (Shopify Catalog)
  app.get("/api/shop/search", async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 100);
    const cond = req.query.cond === "new" || req.query.cond === "secondhand" ? req.query.cond : "any";
    const limit = Math.min(10, Math.max(1, Number(req.query.limit) || 6));
    if (!q) return res.status(400).json({ error: "Ricerca vuota" });
    if (shopBurst.hit(currentUserId(req))) return res.status(429).json({ error: "Troppe ricerche: aspetta un attimo." });
    try {
      res.json({ products: await searchProducts(q, cond, limit), source: "Shopify Catalog" });
    } catch (error) {
      if (error instanceof ShopNotConfiguredError) return res.status(503).json({ error: "not_configured" });
      if (error instanceof ShopBusyError) return res.status(429).json({ error: "Troppe ricerche in questo momento: riprova tra poco." });
      console.error("[Shopify]", error);
      res.status(502).json({ error: "Il catalogo dei negozi non risponde. Riprova." });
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
    const { items, profile } = await userData(currentUserId(req));
    if (!items.length) return res.status(400).json({ error: "Aggiungi prima qualche capo." });
    try {
      const r = await askJSON<any>(
        "Sei uno stylist personale italiano, concreto e di buon gusto.",
        `Componi UN outfit usando SOLO capi di questo armadio (formato: id | nome | tipo | colore | utilizzi):
${inventory(items, true)}

Occasione: ${OCCASIONS[occ] ?? "Casual"}
${season ? `Stagione per cui comporre l'outfit: ${season}. Ignora il meteo indicato e scegli capi adatti a questa stagione.\n` : ""}Rispetta le note personali e le temperature indicate per ogni capo.
${armoLine(profile)}Stile da ottenere: ${style && STYLES[style] ? STYLES[style] : "libero"}
Meteo${when ? " previsto per " + when : ""}: ${weather.temp}°C, ${weather.cond}${weather.rain ? ", pioggia " + weather.rain + "%" : ""}${weather.city ? ", " + weather.city : ""}
Stile della persona: ${(profile.styles ?? []).join(", ") || "non indicato"}; vestibilità preferita: ${profile.fit || "regolare"}
Richiesta: ${note || "nessuna"}
${exclude?.length ? "Proponi qualcosa di diverso da: " + exclude.join(", ") : ""}

Regole: una parte sopra (o un abito), una parte sotto se non c'è un abito, un paio di scarpe, un capospalla se fa fresco, da 0 a 3 accessori (cintura, gioielli, calzini, borsa…) solo se completano il look. Preferisci capi poco usati quando funzionano.
JSON: {"name": "nome evocativo, max 4 parole", "items": ["id", ...], "why": "2-3 frasi in italiano: perché funziona per stile, colori, meteo e occasione, e un consiglio su come indossarlo"}`,
      );
      const ids = new Set(items.map((i) => i.id));
      const chosen = (Array.isArray(r.items) ? r.items : []).filter((id: unknown) => typeof id === "string" && ids.has(id));
      if (!chosen.length) return res.status(502).json({ error: "L'AI non ha proposto un outfit valido. Riprova." });
      res.json({ name: String(r.name ?? "").slice(0, 50), items: chosen, why: String(r.why ?? "").slice(0, 600) });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Consulente di stile: parere su una foto della persona
  // Armocromia da selfie: la foto non viene salvata, restituiamo solo il sottogruppo
  app.post("/api/ai/armocromia", aiLimit, async (req, res) => {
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

  app.post("/api/ai/consult", aiLimit, async (req, res) => {
    const { image, question } = req.body ?? {};
    if (!isImageDataUrl(image)) return res.status(400).json({ error: "Immagine non valida" });
    const { items } = await userData(currentUserId(req));
    try {
      const text = await askText(
        "Sei un consulente d'immagine italiano, gentile e concreto. Non commenti mai il corpo o il peso in modo giudicante: parli di abiti, colori e proporzioni.",
        `Guarda la foto della persona e dai un parere sul suo stile.
Scrivi in italiano, testo semplice senza markdown, con queste parti brevi: "Cosa funziona", "Colori che ti valorizzano", "Forme e proporzioni", "Dal tuo armadio" (scegli 3-4 capi da questa lista: ${items.map((i) => `${i.name} (${i.color})`).join(", ") || "nessun capo"}), "Un consiglio per la prossima volta".${
          typeof question === "string" && question.trim() ? "\nDomanda della persona: " + question.slice(0, 400) : ""
        }`,
        [image],
      );
      res.json({ text: text.slice(0, 4000) });
    } catch (error) {
      aiError(res, error);
    }
  });

  // Consigli di capi da comprare, personalizzati
  app.post("/api/ai/recs", aiLimit, async (req, res) => {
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
${armoLine(profile, true)}Capi già scartati: ${(profile.hiddenRecs ?? []).slice(-60).join("; ") || "nessuno"}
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

  const httpServer = createServer(app);
  return httpServer;
}
