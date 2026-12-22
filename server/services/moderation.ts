// Filtro dei contenuti che altre persone possono vedere ("Chiedi un parere": foto, domanda, risposte).
// Usa il modello di moderazione di OpenAI (omni-moderation-latest), gratuito, che controlla testo e immagini.
// Le foto dell'armadio restano private e non passano da qui.
// Se il controllo non riesce (rete, OpenAI non raggiungibile) il contenuto NON viene pubblicato.

export class ModerationUnavailableError extends Error {
  constructor() { super("Controllo dei contenuti non disponibile"); }
}

type Input = { text?: string; images?: string[] };

/** true se il testo o una delle immagini è inadatto. Senza chiave OpenAI (sviluppo) non controlla. */
export async function isInappropriate({ text, images = [] }: Input): Promise<boolean> {
  if (!process.env.OPENAI_API_KEY) return false;
  const t = (text || "").trim();
  if (!t && !images.length) return false;
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const input: unknown[] = [];
  if (t) input.push({ type: "text", text: t });
  for (const url of images) input.push({ type: "image_url", image_url: { url } });
  try {
    const r = await fetch(`${base}/moderations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: "omni-moderation-latest", input }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as { results?: { flagged?: boolean }[] };
    if (!Array.isArray(j.results) || !j.results.length) throw new Error("risposta senza risultati");
    return j.results.some((x) => x.flagged === true);
  } catch (e) {
    console.error("[Moderazione]", (e as Error).message);
    throw new ModerationUnavailableError();
  }
}

export const MODERATION_BLOCKED = "Questo contenuto non può essere condiviso: sembra inadatto. Se pensi sia un errore, scrivici da Tu › Aiuto.";
export const MODERATION_DOWN = "Non riusciamo a controllare il contenuto in questo momento. Riprova tra poco.";
