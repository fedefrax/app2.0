// Le risposte del primo accesso (profile.taste) e come vengono raccontate all'AI.
// Il client salva solo le chiavi; i testi per l'AI stanno qui, così non può arrivarci altro.
import { COLORS } from "./wardrobe";

export interface Taste { aim?: string[]; love?: string[]; avoid?: string[]; never?: string[]; temp?: string; acc?: string }

/** Cosa conta di più: [chiave, etichetta, spiegazione, testo per l'AI] */
export const AIMS: [string, string, string, string][] = [
  ["comodo", "Comodità", "Muovermi senza pensarci", "comodità: capi morbidi e scarpe con cui si cammina bene"],
  ["curato", "Un'aria curata", "Sembrare in ordine senza esagerare", "aria curata: insieme ordinato, colori coordinati"],
  ["veloce", "Fare in fretta", "Vestirmi in due minuti", "velocità: pochi pezzi, abbinamenti semplici"],
  ["notare", "Farmi notare", "Un dettaglio che resta in mente", "farsi notare: un capo o un colore protagonista"],
  ["slancio", "Slanciare la figura", "Linee e proporzioni giuste", "slanciare: linee verticali, vita segnata, colori continui"],
  ["riuso", "Usare quello che ho", "Dare spazio ai capi dimenticati", "riuso: dare la precedenza ai capi indossati poco"],
];
/** Cosa non indossa mai: [chiave, etichetta, tipi di capo esclusi, testo per l'AI] */
export const NEVER: [string, string, string[], string][] = [
  ["gonne", "Gonne", ["gonne"], "gonne"],
  ["abiti", "Abiti", ["abiti"], "abiti"],
  ["shorts", "Pantaloncini", ["shorts"], "pantaloncini"],
  ["jeans", "Jeans", ["jeans"], "jeans"],
  ["camicie", "Camicie", ["camicie"], "camicie"],
  ["tacchi", "Tacchi", [], "scarpe con il tacco"],
  ["sandali", "Sandali", ["sandali"], "sandali"],
  ["cappelli", "Cappelli", ["cappelli"], "cappelli"],
  ["gioielli", "Gioielli", ["collane", "bracciali", "anelli", "orecchini", "gioielli"], "gioielli"],
  ["aderenti", "Capi aderenti", [], "capi molto aderenti"],
  ["lana", "Lana", [], "lana"],
  ["pelle", "Pelle animale", [], "pelle di origine animale"],
];
export const TEMPS: [string, string, string][] = [
  ["freddo", "Ho sempre freddo", "soffre il freddo: aggiungi uno strato in più"],
  ["normale", "Nella norma", ""],
  ["caldo", "Ho sempre caldo", "ha spesso caldo: strati leggeri e facili da togliere"],
];
export const ACCS: [string, string, string][] = [
  ["0", "Quasi nessuno", "accessori: al massimo uno, solo se serve"],
  ["1", "Uno o due", "accessori: uno o due"],
  ["2", "Più ce n'è, meglio è", "accessori: due o tre, le piacciono protagonisti"],
];

const keys = (v: unknown, ok: (k: string) => boolean) => (Array.isArray(v) ? v.filter((k): k is string => typeof k === "string" && ok(k)) : []);
export const neverSubs = (t?: Taste | null): string[] => {
  const n = keys(t?.never, () => true);
  return NEVER.filter(([k]) => n.includes(k)).reduce<string[]>((a, x) => a.concat(x[2]), []);
};
/** Le risposte in parole, per i prompt. Stringa vuota se la persona non ha risposto. */
export function tasteText(t?: Taste | null): string {
  if (!t || typeof t !== "object") return "";
  const aims = keys(t.aim, () => true), never = keys(t.never, () => true);
  const love = keys(t.love, (c) => COLORS.includes(c)), avoid = keys(t.avoid, (c) => COLORS.includes(c));
  const a = AIMS.filter(([k]) => aims.includes(k)).map((x) => x[3]), n = NEVER.filter(([k]) => never.includes(k)).map((x) => x[3]);
  const out = [
    a.length ? `Per lei/lui conta soprattutto: ${a.join("; ")}.` : "",
    love.length ? `Colori che ama: ${love.join(", ")}.` : "",
    avoid.length ? `Colori da evitare se c'è un'alternativa: ${avoid.join(", ")}.` : "",
    n.length ? `NON indossa MAI, non proporli: ${n.join(", ")}.` : "",
    TEMPS.find((x) => x[0] === t.temp)?.[2] ? `Temperatura: ${TEMPS.find((x) => x[0] === t.temp)![2]}.` : "",
    ACCS.find((x) => x[0] === t.acc) ? `Preferenza ${ACCS.find((x) => x[0] === t.acc)![2].replace("le piacciono", "piacciono")}.` : "",
  ].filter(Boolean);
  return out.length ? out.join("\n") + "\n" : "";
}
