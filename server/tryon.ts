// NON ATTIVO (tolto dall'app il 17 dicembre 2026, vedi DA-FARE). Per riattivarlo: registerTryon(app) in routes.ts
// e rimettere l'interfaccia del camerino nell'app.
//
// Camerino virtuale (Premium): l'utente prova i suoi capi su una propria foto a figura intera.
// Le immagini le genera FASHN (modello "tryon-max"): https://docs.fashn.ai
//
// Variabili d'ambiente (solo nel file .env):
//   FASHN_API_KEY        chiave dell'API di FASHN
//   TRYON_MONTHLY        prove al mese con il Premium (predefinito 15; ogni capo provato è una prova)
//   TRYON_COST_EUR       costo stimato di una prova, per il pannello Incassi (predefinito 0.07)
//
// Privacy: la foto dell'avatar e le prove stanno in documenti protetti (sys_…) che l'app non può
// scrivere; l'utente li cancella quando vuole. A FASHN arrivano solo la foto e il capo da provare,
// e le immagini tornano direttamente in base64 (non restano link pubblici).
import type { Express } from "express";
import crypto from "crypto";
import { storage } from "./storage";
import { currentUserId, createRateLimiter } from "./auth";
import { premiumOf, requirePremium, SYS_USER } from "./billing";
import { isImageDataUrl } from "./services/ai";
import { photoDataUrl } from "./images";
import { dayOf } from "./rewards";

const AVATAR_KEY = "sys_avatar"; // { photo, at, v }
const USE_KEY = "sys_tryuse"; // { month, n }
const TRY_PREFIX = "sys_try_"; // { img, items, at, v }
const MAX_ITEMS = 4;
const SLOT_ORDER: Record<string, number> = { abiti: 0, pantaloni: 1, jeans: 1, gonne: 1, shorts: 1, tshirt: 2, body: 2, camicie: 2, maglioni: 2, giacche: 3 };

export const tryonOn = () => Boolean(process.env.FASHN_API_KEY);
const monthly = () => Math.max(0, parseInt(process.env.TRYON_MONTHLY || "15", 10) || 0);
const burst = createRateLimiter(4, 60 * 1000);
const base = () => (process.env.FASHN_API_BASE || "https://api.fashn.ai").replace(/\/+$/, "");
const month = () => dayOf(Date.now()).slice(0, 7);

export class TryonError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

async function docs(userId: string) {
  return new Map((await storage.getDocs(userId)).map((d) => [d.key, d.value as any]));
}

async function usage(userId: string, map?: Map<string, any>) {
  const m = month(), d = (map ?? (await docs(userId))).get(USE_KEY);
  const used = d?.month === m ? Number(d.n) || 0 : 0, limit = monthly();
  return { month: m, used, limit, left: Math.max(0, limit - used) };
}

/** Una prova con FASHN: veste la persona di model con il capo di product. Restituisce un data URL JPEG. */
async function fashn(model: string, product: string): Promise<string> {
  const headers = { Authorization: `Bearer ${process.env.FASHN_API_KEY}`, "Content-Type": "application/json" };
  const run = await fetch(base() + "/v1/run", {
    method: "POST", headers,
    body: JSON.stringify({
      model_name: "tryon-max",
      inputs: { model_image: model, product_image: product, resolution: "1k", generation_mode: "balanced", output_format: "jpeg", return_base64: true, num_images: 1 },
    }),
  });
  if (!run.ok) { console.error("[Camerino] run", run.status, await run.text().catch(() => "")); throw new TryonError("Il camerino non risponde: riprova tra poco."); }
  const { id } = (await run.json()) as { id?: string };
  if (!id) throw new TryonError("Il camerino non risponde: riprova tra poco.");
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, Number(process.env.FASHN_POLL_MS || 2500)));
    const st = await fetch(`${base()}/v1/status/${encodeURIComponent(id)}`, { headers });
    if (!st.ok) continue;
    const j = (await st.json()) as { status: string; output?: string[]; error?: { name?: string; message?: string } };
    if (j.status === "completed" && j.output?.[0]) {
      const o = j.output[0];
      return o.startsWith("data:") ? o : "data:image/jpeg;base64," + o;
    }
    if (j.status === "failed") {
      const n = (j.error?.name || "").toLowerCase();
      console.error("[Camerino] fallita", j.error);
      if (n.includes("moderation") || n.includes("content")) throw new TryonError("Questa foto non si può usare: scegline una con abiti normali, senza nudità.", 422);
      if (n.includes("pose") || n.includes("person") || n.includes("detect")) throw new TryonError("Nella tua foto non trovo bene la persona: usa una foto a figura intera, in piedi e ben illuminata.", 422);
      throw new TryonError("La prova non è riuscita: riprova, o prova con un'altra foto del capo.");
    }
  }
  throw new TryonError("La prova sta impiegando troppo: riprova tra poco.", 504);
}

async function countGeneration() {
  const key = "sys_tryon_" + month();
  const cur = ((await storage.getDocs(SYS_USER)).find((d) => d.key === key)?.value as any)?.calls || 0;
  await storage.putDoc(SYS_USER, key, { calls: cur + 1 });
}

export function registerTryon(app: Express) {
  // Stato del camerino: avatar, prove rimaste e prove salvate (senza le immagini, che si chiedono una per una)
  app.get("/api/tryon", async (req, res) => {
    const userId = currentUserId(req), map = await docs(userId), av = map.get(AVATAR_KEY);
    const results = Array.from(map.entries()).filter(([k]) => k.startsWith(TRY_PREFIX))
      .map(([k, v]) => ({ id: k.slice(TRY_PREFIX.length), items: v.items, at: v.at }))
      .sort((a, b) => b.at - a.at).slice(0, 30);
    res.json({ on: tryonOn(), premium: (await premiumOf(userId)).premium, avatar: av ? { photo: av.photo, at: av.at } : null, ...(await usage(userId, map)), results });
  });

  app.get("/api/tryon/img/:id", async (req, res) => {
    if (!/^[a-f0-9]{16,40}$/.test(req.params.id)) return res.status(400).json({ error: "Prova non valida" });
    const v = (await docs(currentUserId(req))).get(TRY_PREFIX + req.params.id);
    if (!v) return res.status(404).json({ error: "Prova non trovata" });
    res.json({ id: req.params.id, img: v.img, items: v.items, at: v.at });
  });

  // Foto dell'avatar: solo con il Premium e con il consenso esplicito
  app.put("/api/tryon/avatar", requirePremium, async (req, res) => {
    const { image, consent } = req.body ?? {};
    if (consent !== true) return res.status(400).json({ error: "Serve il tuo consenso per usare la foto." });
    if (!isImageDataUrl(image) || image.length > 1_500_000) return res.status(400).json({ error: "Foto non valida o troppo grande." });
    const userId = currentUserId(req);
    for (const d of await storage.getDocs(userId)) if (d.key.startsWith(TRY_PREFIX)) await storage.deleteDoc(userId, d.key); // le prove vecchie erano su un'altra foto
    await storage.putDoc(userId, AVATAR_KEY, { photo: image, at: Date.now(), v: crypto.randomBytes(6).toString("hex") });
    res.status(204).send();
  });

  // Cancella l'avatar e tutte le prove (sempre possibile, anche senza Premium)
  app.delete("/api/tryon/avatar", async (req, res) => {
    const userId = currentUserId(req);
    for (const d of await storage.getDocs(userId)) if (d.key === AVATAR_KEY || d.key.startsWith(TRY_PREFIX)) await storage.deleteDoc(userId, d.key);
    res.status(204).send();
  });

  app.delete("/api/tryon/:id", async (req, res) => {
    if (!/^[a-f0-9]{16,40}$/.test(req.params.id)) return res.status(400).json({ error: "Prova non valida" });
    await storage.deleteDoc(currentUserId(req), TRY_PREFIX + req.params.id);
    res.status(204).send();
  });

  // Prova uno o più capi (un outfit) sull'avatar: un capo alla volta, ognuno conta come una prova
  app.post("/api/tryon", requirePremium, async (req, res) => {
    if (!tryonOn()) return res.status(503).json({ error: "Il camerino non è ancora attivo su questo server." });
    const userId = currentUserId(req);
    const raw = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
    const ids = Array.from(new Set(raw.filter((x: unknown) => typeof x === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(x)))) as string[];
    if (!ids.length || ids.length > MAX_ITEMS) return res.status(400).json({ error: `Scegli da 1 a ${MAX_ITEMS} capi.` });
    const map = await docs(userId), av = map.get(AVATAR_KEY);
    if (!av) return res.status(409).json({ error: "Prima carica la tua foto nel camerino.", code: "no_avatar" });
    const items = (await Promise.all(ids.map(async (id) => { const i = map.get("i_" + id); const photo = i && (await photoDataUrl(userId, i.photo)); return photo ? { ...i, photo } : null; })))
      .filter((i): i is any => !!i && isImageDataUrl(i.photo));
    if (items.length !== ids.length) return res.status(400).json({ error: "Per provarlo serve la foto del capo." });
    items.sort((a, b) => (SLOT_ORDER[a.sub] ?? 4) - (SLOT_ORDER[b.sub] ?? 4));

    const key = crypto.createHash("sha1").update(av.v + "|" + items.map((i) => i.id + ":" + crypto.createHash("sha1").update(i.photo).digest("hex")).join("|")).digest("hex").slice(0, 24);
    const cached = map.get(TRY_PREFIX + key);
    const u = await usage(userId, map);
    if (cached) return res.json({ id: key, img: cached.img, items: cached.items, at: cached.at, cached: true, left: u.left });
    if (u.left < items.length) {
      return res.status(403).json({ error: u.left ? `Ti ${u.left === 1 ? "resta 1 prova" : "restano " + u.left + " prove"} questo mese: scegli meno capi.` : `Hai usato le ${u.limit} prove di questo mese: dal primo ne hai di nuove.`, quota: u });
    }
    if (burst.hit(userId)) return res.status(429).json({ error: "Un attimo: troppe prove insieme. Riprova tra un minuto." });

    let img: string = av.photo, done = 0;
    try {
      for (const it of items) {
        img = await fashn(img, it.photo);
        done++;
        await countGeneration();
      }
    } catch (e) {
      if (done) await storage.putDoc(userId, USE_KEY, { month: u.month, n: u.used + done });
      if (e instanceof TryonError) return res.status(e.status).json({ error: e.message });
      console.error("[Camerino]", e);
      return res.status(502).json({ error: "La prova non è riuscita: riprova tra poco." });
    }
    await storage.putDoc(userId, USE_KEY, { month: u.month, n: u.used + done });
    const at = Date.now(), list = items.map((i) => i.id);
    await storage.putDoc(userId, TRY_PREFIX + key, { img, items: list, at, v: av.v });
    res.json({ id: key, img, items: list, at, left: u.left - done });
  });
}
