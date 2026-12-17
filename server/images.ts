// Foto dell'app salvate a parte dai documenti.
//
// Prima le foto (capi, trucchi, wishlist, avatar…) stavano dentro i documenti come testo base64,
// e a ogni apertura l'app riscaricava tutto l'armadio, foto comprese (circa 6 MB per utente).
// Ora il server toglie le foto dai documenti quando arrivano, le salva una volta sola (per contenuto)
// e al loro posto mette l'indirizzo /api/img/<hash>.<estensione>. Il telefono scarica ogni foto
// una sola volta e poi la tiene in cache: il contenuto di un indirizzo non cambia mai.
import type { Express } from "express";
import crypto from "crypto";
import { storage } from "./storage";
import { currentUserId } from "./auth";

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const IMG_URL = /^\/api\/img\/([a-f0-9]{32})\.(jpg|png|webp)$/;
const EXT: Record<string, string> = { jpeg: "jpg", png: "png", webp: "webp" };
const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const MIN_CHARS = 600; // le immagini minuscole (icone, segnaposto) restano dove sono

/** Sostituisce le foto in base64 con indirizzi /api/img/… e le salva a parte. */
export async function extractImages<T>(userId: string, value: T): Promise<{ value: T; changed: boolean }> {
  let changed = false;
  const walk = async (v: any): Promise<any> => {
    if (typeof v === "string") {
      if (v.length < MIN_CHARS || !v.startsWith("data:image/")) return v;
      const m = DATA_URL.exec(v);
      if (!m) return v;
      const data = Buffer.from(m[2], "base64");
      const hash = crypto.createHash("sha256").update(data).digest("hex").slice(0, 32);
      const ext = EXT[m[1]];
      await storage.putBlob(userId, hash, MIME[ext], data);
      changed = true;
      return `/api/img/${hash}.${ext}`;
    }
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v && typeof v === "object") {
      const out: any = {};
      for (const k of Object.keys(v)) out[k] = await walk(v[k]);
      return out;
    }
    return v;
  };
  const out = await walk(value);
  return { value: changed ? out : value, changed };
}

/** Il contrario: rimette le foto dentro il valore (per l'esportazione dei dati e per l'AI). */
export async function inlineImages<T>(userId: string, value: T): Promise<T> {
  const walk = async (v: any): Promise<any> => {
    if (typeof v === "string") return (await photoDataUrl(userId, v)) ?? v;
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v && typeof v === "object") {
      const out: any = {};
      for (const k of Object.keys(v)) out[k] = await walk(v[k]);
      return out;
    }
    return v;
  };
  return walk(value);
}

/** Una foto come data URL, sia che arrivi già così sia che sia un indirizzo /api/img/… */
export async function photoDataUrl(userId: string, s: unknown): Promise<string | null> {
  if (typeof s !== "string") return null;
  if (DATA_URL.test(s)) return s;
  const m = IMG_URL.exec(s);
  if (!m) return null;
  const b = await storage.getBlob(userId, m[1]);
  return b ? `data:${b.mime};base64,${b.data.toString("base64")}` : null;
}

/** Cancella le foto che nessun documento usa più (dopo una modifica o un'eliminazione). */
export async function gcImages(userId: string) {
  const blobs = await storage.listBlobs(userId);
  if (!blobs.length) return;
  const used = new Set<string>();
  const text = JSON.stringify((await storage.getDocs(userId)).map((d) => d.value));
  for (const m of Array.from(text.matchAll(/\/api\/img\/([a-f0-9]{32})\./g))) used.add(m[1]);
  const gone = blobs.map((b) => b.hash).filter((h) => !used.has(h));
  if (gone.length) await storage.deleteBlobs(userId, gone);
}
export const gcLater = (userId: string) => setImmediate(() => gcImages(userId).catch((e) => console.error("[Foto] pulizia", e)));

export function registerImages(app: Express) {
  // Le foto si vedono solo con il proprio account; il contenuto di un indirizzo non cambia mai
  app.get("/api/img/:name", async (req, res) => {
    const m = /^([a-f0-9]{32})\.(jpg|png|webp)$/.exec(req.params.name);
    if (!m) return res.status(400).end();
    if (req.headers["if-none-match"] === `"${m[1]}"`) return res.status(304).end();
    const b = await storage.getBlob(currentUserId(req), m[1]);
    if (!b) return res.status(404).end();
    res.setHeader("Content-Type", b.mime);
    res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
    res.setHeader("ETag", `"${m[1]}"`);
    res.send(b.data);
  });
}
