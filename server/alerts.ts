// Avvisi per i soci quando qualcosa si rompe.
//
// Il server conta gli errori (risposte 5xx e errori del codice) e, se in un'ora sono troppi, manda un'email ai soci.
// Al massimo un avviso ogni 3 ore per tipo, per non intasare la posta. Il caso "server spento" non si può segnalare da
// qui (un server spento non manda email): per quello serve un controllo esterno gratuito su /api/health (vedi DA-FARE).
//
// Variabili d'ambiente:
//   ALERT_EMAILS             chi riceve gli avvisi, separati da virgola (se vuota: ADMIN_EMAILS, poi l'email dell'app)
//   ALERT_ERRORS_PER_HOUR    soglia di errori del server in un'ora (predefinita 20)
//   ALERT_APP_ERRORS_PER_HOUR soglia di errori segnalati dall'app in un'ora (predefinita 50)
import type { Express, Request, Response, NextFunction } from "express";
import { sendEmail } from "./services/email";

const num = (v: string | undefined, d: number) => (Number.isFinite(Number(v)) && v ? Number(v) : d);
const recipients = () => (process.env.ALERT_EMAILS || process.env.ADMIN_EMAILS || "u5288456978@gmail.com").split(",").map((s) => s.trim()).filter(Boolean);
const HOUR = 3600e3, QUIET = 3 * HOUR;

type Kind = "server" | "app";
const seen: Record<Kind, { at: number; what: string }[]> = { server: [], app: [] };
const lastSent: Record<Kind, number> = { server: 0, app: 0 };

/** Da chiamare a ogni errore. */
export function noteError(kind: Kind, what: string) {
  const now = Date.now(), list = seen[kind];
  list.push({ at: now, what: what.slice(0, 200) });
  while (list.length && now - list[0].at > HOUR) list.shift();
  const limit = kind === "server" ? num(process.env.ALERT_ERRORS_PER_HOUR, 20) : num(process.env.ALERT_APP_ERRORS_PER_HOUR, 50);
  if (list.length >= limit && now - lastSent[kind] > QUIET) {
    lastSent[kind] = now;
    send(kind, list.slice()).catch((e) => console.error("[Avvisi] email non inviata", e));
  }
}

async function send(kind: Kind, list: { at: number; what: string }[]) {
  const to = recipients();
  if (!to.length) return console.warn(`[Avvisi] ${list.length} errori (${kind}) nell'ultima ora, ma nessun destinatario (ALERT_EMAILS)`);
  const top = Object.entries(list.reduce<Record<string, number>>((m, x) => ((m[x.what] = (m[x.what] || 0) + 1), m), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 8);
  const label = kind === "server" ? "del server" : "segnalati dall'app";
  const text = `Nell'ultima ora ci sono stati ${list.length} errori ${label}.\n\nI più frequenti:\n${top.map(([w, n]) => `- ${n}× ${w}`).join("\n")}\n\nDettagli nel pannello Tu › Uso dell'app › Errori.\nProssimo avviso al più presto tra 3 ore.`;
  for (const addr of to) {
    await sendEmail({ to: addr, subject: `[Armadio] Attenzione: ${list.length} errori ${label} nell'ultima ora`, text, html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap">${text.replace(/[<>&]/g, "")}</pre>` });
  }
}

/** Conta le risposte 5xx di tutte le API (anche quelle gestite dentro le rotte, come l'AI che non risponde). */
export function registerAlerts(app: Express) {
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    res.on("finish", () => { if (res.statusCode >= 500) noteError("server", `${res.statusCode} ${req.method} ${req.baseUrl}${req.path}`.replace(/\/[A-Za-z0-9_-]{16,}/g, "/…")); });
    next();
  });
}
