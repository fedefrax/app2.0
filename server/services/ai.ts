import OpenAI from "openai";
import { langNote } from "../lang";

/**
 * Accesso al modello AI (OpenAI). Tutte le richieste AI dell'app passano da qui:
 * i prompt li costruisce il server, il client invia solo i dati necessari.
 */
const MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";

export class AiUnavailableError extends Error {
  constructor() {
    super("AI non configurata: imposta OPENAI_API_KEY nel file .env");
  }
}

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) throw new AiUnavailableError();
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

type Content = OpenAI.Chat.Completions.ChatCompletionContentPart[];

function userContent(text: string, images: string[], detail: "low" | "high" = "low"): Content {
  return [
    { type: "text", text },
    ...images.map((url) => ({ type: "image_url" as const, image_url: { url, detail } })),
  ];
}

/** Chiede una risposta in JSON e la restituisce già interpretata. */
export async function askJSON<T = Record<string, unknown>>(system: string, user: string, images: string[] = [], opts: { fast?: boolean; detail?: "low" | "high" } = {}): Promise<T> {
  const res = await getClient().chat.completions.create({
    model: MODEL,
    // Risposte brevi: meno ragionamento, più velocità (solo sui modelli che lo prevedono)
    ...(opts.fast && /^gpt-[56]/.test(MODEL) ? { reasoning_effort: "low" as const } : {}),
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system + langNote() + "\nRispondi SOLO con un oggetto JSON valido." },
      { role: "user", content: userContent(user, images, opts.detail) },
    ],
  });
  const text = res.choices[0]?.message?.content || "{}";
  return JSON.parse(text) as T;
}

/** Chiede una risposta di solo testo. */
export async function askText(system: string, user: string, images: string[] = []): Promise<string> {
  const res = await getClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: system + langNote() },
      { role: "user", content: userContent(user, images) },
    ],
  });
  return res.choices[0]?.message?.content || "";
}

/** Accetta solo immagini inviate come data URL JPEG/PNG/WebP fino a ~2 MB. */
export function isImageDataUrl(v: unknown): v is string {
  return typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 2_800_000;
}
