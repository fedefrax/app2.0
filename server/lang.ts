// Lingua della richiesta (italiano o inglese), letta dall'intestazione X-Lang che manda l'app.
// Serve alle richieste AI: con l'inglese i testi per l'utente arrivano in inglese.
import { AsyncLocalStorage } from "async_hooks";
import type { Request, Response, NextFunction } from "express";

const store = new AsyncLocalStorage<{ lang: "it" | "en" }>();
export const langMiddleware = (req: Request, _res: Response, next: NextFunction) =>
  store.run({ lang: String(req.headers["x-lang"] || "").toLowerCase() === "en" ? "en" : "it" }, next);
export const currentLang = () => store.getStore()?.lang || "it";
/** Da aggiungere al prompt di sistema quando l'utente usa l'app in inglese. */
export const langNote = () =>
  currentLang() === "en"
    ? "\nLINGUA: l'utente usa l'app in inglese. Scrivi IN INGLESE tutti i testi liberi destinati all'utente (nomi, spiegazioni, consigli, risposte). Lascia invece ESATTAMENTE come sono, in italiano, i valori presi dagli elenchi indicati (categorie, tipi, colori, stagioni, occasioni, stili, id e chiavi JSON)."
    : "";
