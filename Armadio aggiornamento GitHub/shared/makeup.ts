// Trucchi (documenti b_…): vocabolario, scadenza dopo l'apertura e abbinamento con l'outfit.
// Sono separati dai capi: non contano in Dress me, obiettivi e statistiche dell'armadio.

export interface Makeup {
  id: string; type: string; shade?: string; code?: string; name?: string; brand?: string; fin?: string;
  photo?: string | null; opened?: string; pao?: number; price?: number; done?: boolean; created?: string;
}
export const MK_ZONES: [string, string][] = [["viso", "Viso"], ["occhi", "Occhi"], ["labbra", "Labbra"], ["unghie", "Unghie"]];
/** tipo: nome, zona, e se ha una tonalità da scegliere (le basi usano solo il codice sulla confezione) */
export const MK_TYPES: Record<string, { l: string; z: string; noShade?: boolean }> = {
  fondotinta: { l: "Fondotinta", z: "viso", noShade: true }, correttore: { l: "Correttore", z: "viso", noShade: true }, cipria: { l: "Cipria", z: "viso", noShade: true },
  blush: { l: "Blush", z: "viso" }, terra: { l: "Terra", z: "viso", noShade: true }, illuminante: { l: "Illuminante", z: "viso" },
  ombretto: { l: "Ombretto", z: "occhi" }, eyeliner: { l: "Eyeliner e matita occhi", z: "occhi" }, mascara: { l: "Mascara", z: "occhi" }, sopracciglia: { l: "Sopracciglia", z: "occhi", noShade: true },
  rossetto: { l: "Rossetto", z: "labbra" }, gloss: { l: "Gloss e balsamo", z: "labbra" }, matitalabbra: { l: "Matita labbra", z: "labbra" },
  smalto: { l: "Smalto", z: "unghie" },
};
/** tonalità: nome, colore, temperatura (1 calda, -1 fredda, 0 neutra), intensità (0 leggera, 1 media, 2 decisa), metallica */
export const MK_SHADES: Record<string, { l: string; h: string; w: number; i: number; m?: boolean }> = {
  trasparente: { l: "Trasparente", h: "#F1DFD8", w: 0, i: 0 }, nudebeige: { l: "Nude beige", h: "#C99A7C", w: 1, i: 0 }, nuderosa: { l: "Nude rosato", h: "#CC9388", w: 0, i: 0 },
  pesca: { l: "Pesca", h: "#F0A284", w: 1, i: 0 }, corallo: { l: "Corallo", h: "#EC6F5B", w: 1, i: 1 }, rosachiaro: { l: "Rosa chiaro", h: "#EFB3BE", w: -1, i: 0 },
  rosaantico: { l: "Rosa antico", h: "#B9747A", w: 0, i: 1 }, malva: { l: "Malva", h: "#9D6B80", w: -1, i: 1 }, fucsia: { l: "Fucsia", h: "#CB2A72", w: -1, i: 2 },
  rosso: { l: "Rosso classico", h: "#B51D2A", w: 0, i: 2 }, aranciato: { l: "Rosso aranciato", h: "#D2402A", w: 1, i: 2 }, mattone: { l: "Mattone", h: "#994030", w: 1, i: 1 },
  bordeaux: { l: "Bordeaux", h: "#641C2C", w: -1, i: 2 }, prugna: { l: "Prugna", h: "#5B2745", w: -1, i: 2 }, marrone: { l: "Marrone", h: "#6B4533", w: 1, i: 1 },
  taupe: { l: "Taupe", h: "#907C70", w: 0, i: 0 }, champagne: { l: "Champagne", h: "#E5CBA4", w: 1, i: 0, m: true }, oro: { l: "Oro", h: "#CDA04B", w: 1, i: 1, m: true },
  bronzo: { l: "Bronzo", h: "#93643C", w: 1, i: 1, m: true }, argento: { l: "Argento", h: "#B9BCC2", w: -1, i: 1, m: true }, grigio: { l: "Grigio", h: "#6D6F76", w: -1, i: 1 },
  nero: { l: "Nero", h: "#1E1B1C", w: 0, i: 1 }, blu: { l: "Blu", h: "#2F4B86", w: -1, i: 2 }, verde: { l: "Verde", h: "#54704F", w: 0, i: 2 }, lilla: { l: "Lilla", h: "#B09BCB", w: -1, i: 1 },
};
export const MK_FIN: Record<string, string> = { opaco: "Opaco", satinato: "Satinato", lucido: "Lucido", brillante: "Brillante" };
export const MK_PAO = [3, 6, 9, 12, 18, 24, 36];
/** Quanto trucco piace: risposta del primo accesso (taste.mk) */
export const MK_LOOKS: [string, string, string][] = [
  ["no", "No, grazie", ""], ["naturale", "Sì, naturale", "trucco naturale e leggero"], ["definito", "Sì, curato", "trucco curato, non eccessivo"], ["deciso", "Sì, deciso", "trucco deciso, con un punto forte"],
];
export const MK_TIMES: [string, string, string][] = [["5", "5 minuti", "ha 5 minuti: al massimo 3 prodotti"], ["10", "10 minuti", "ha 10 minuti: 4 o 5 prodotti"], ["20", "Tutto quello che serve", "ha tempo per un trucco completo"]];

export const mkName = (m: Makeup) => {
  const t = MK_TYPES[m.type]?.l.split(" ")[0] ?? "Trucco", s = m.shade && MK_SHADES[m.shade]?.l.toLowerCase();
  return m.name?.trim() || [t, s || m.code].filter(Boolean).join(" ");
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Ultimo giorno consigliato dalla confezione (data di apertura + mesi), se i dati ci sono. */
export function mkEnd(m: Makeup): string | null {
  if (!m.opened || !/^\d{4}-\d{2}-\d{2}$/.test(m.opened) || !(Number(m.pao) > 0)) return null;
  const [y, mo, d] = m.opened.split("-").map(Number), last = new Date(y, mo - 1 + Number(m.pao) + 1, 0).getDate();
  return iso(new Date(y, mo - 1 + Number(m.pao), Math.min(d, last)));
}
export function mkState(m: Makeup, today = iso(new Date())): "ok" | "presto" | "oltre" {
  const e = mkEnd(m); if (!e) return "ok";
  if (today > e) return "oltre";
  return (Date.parse(e) - Date.parse(today)) / 864e5 <= 30 ? "presto" : "ok";
}
export const mkUsable = (l: Makeup[]) => l.filter((m) => !m.done && MK_TYPES[m.type] && mkState(m) !== "oltre");

const WARM = ["cammello", "marrone", "beige", "arancio", "rosso", "giallo", "verde oliva"], COOL = ["grigio", "azzurro", "blu navy", "rosa", "viola", "bordeaux", "denim"];
const LOUD = ["rosso", "rosa", "arancio", "giallo", "viola", "verde", "bordeaux"];
const CLASH: Record<string, string[]> = { rosso: ["fucsia", "aranciato", "corallo", "rosachiaro"], rosa: ["aranciato", "mattone", "corallo"], arancio: ["fucsia", "malva", "rosachiaro", "prugna"], bordeaux: ["aranciato", "corallo", "fucsia"], viola: ["aranciato", "corallo"], verde: ["fucsia"] };
const LEVEL: Record<string, number> = { sport: 0, casual: 0.7, lavoro: 0.8, cena: 1.6, festa: 2, matrimonio: 1.3, evento: 1.7 };
export interface MkContext { colors: string[]; occ?: string; season?: string | null; look?: string; time?: string; n?: number }

/** Sceglie tra i trucchi della persona quelli adatti all'outfit. Stesso outfit, stessa proposta; n ne chiede un'altra. */
export function suggestMakeup(all: Makeup[], c: MkContext): { ids: string[]; why: string } | null {
  const list = mkUsable(all).sort((a, b) => a.id.localeCompare(b.id)); if (!list.length) return null;
  const occ = c.occ || "casual", n = c.n || 0;
  const lv = Math.max(0, Math.min(2, (LEVEL[occ] ?? 0.7) + (c.look === "naturale" ? -0.6 : c.look === "deciso" ? 0.6 : 0)));
  const tone = Math.sign(c.colors.filter((x) => WARM.includes(x)).length - c.colors.filter((x) => COOL.includes(x)).length);
  const mine = c.season === "Primavera" || c.season === "Autunno" ? 1 : c.season === "Estate" || c.season === "Inverno" ? -1 : 0;
  const loud = c.colors.filter((x) => LOUD.includes(x));
  const score = (m: Makeup, want: number) => {
    const s = m.shade ? MK_SHADES[m.shade] : undefined; if (!s) return 0;
    let v = -Math.abs(s.i - want) * 2 + s.w * mine * 1.6 + s.w * tone * 0.9;
    if (s.m) v += lv >= 1.5 ? 0.7 : -0.9;
    if (m.fin === "brillante") v += lv >= 1.5 ? 0.5 : -0.8;
    for (const x of loud) if (CLASH[x]?.includes(m.shade!)) v -= 3;
    return v;
  };
  const pick = (types: string[], want: number, turn = 0) => {
    const r = list.filter((m) => types.includes(m.type)).map((m) => [score(m, want), m] as [number, Makeup]).sort((a, b) => b[0] - a[0]);
    if (!r.length) return null;
    const near = r.filter((x) => x[0] >= r[0][0] - 2.5).slice(0, 4);
    return near[turn % near.length][1];
  };
  const has = (t: string[]) => list.some((m) => t.includes(m.type));
  // Un solo punto forte: labbra o occhi. Con colori accesi addosso, meglio gli occhi.
  const strong = lv >= 1.3, lipsFirst = loud.length ? n % 2 === 1 : n % 2 === 0;
  const hero = strong ? (lipsFirst && has(["rossetto"]) ? "labbra" : has(["ombretto", "eyeliner"]) ? "occhi" : has(["rossetto"]) ? "labbra" : "") : "";
  const max = occ === "sport" ? 2 : c.time === "5" ? 3 : c.time === "20" ? 7 : 5, turn = Math.floor(n / (strong ? 2 : 1));
  const lips = hero === "labbra" ? pick(["rossetto"], 2, turn) : pick(["gloss", "rossetto"], lv < 1 ? 0 : 0.5, turn) || pick(["gloss", "rossetto"], 0, turn);
  const mascara = pick(["mascara"], 1), base = pick(c.time === "5" || lv < 0.6 ? ["correttore"] : ["fondotinta"], 0) || pick(["fondotinta", "correttore"], 0);
  const blush = pick(["blush"], lv > 1.5 ? 1 : 0, turn), eyes = hero === "occhi" ? pick(["ombretto", "eyeliner"], 2, turn) : pick(["ombretto"], 0, turn);
  const order = occ === "sport" ? [lips, mascara] : hero === "occhi" ? [eyes, mascara, lips, base, blush, pick(["sopracciglia"], 0), pick(["illuminante"], 0)]
    : [lips, mascara, base, blush, eyes, pick(["sopracciglia"], 0), pick(["illuminante"], 0)];
  const out = order.filter((m): m is Makeup => !!m).filter((m, i, a) => a.indexOf(m) === i).slice(0, max); if (!out.length) return null;
  const main = hero === "occhi" ? eyes : lips && out.includes(lips) ? lips : null, sh = main?.shade ? MK_SHADES[main.shade] : undefined;
  const a = hero === "labbra" && main ? "Labbra protagoniste, occhi leggeri." : hero === "occhi" && main ? "Occhi protagonisti, labbra leggere." : occ === "sport" ? "Il minimo indispensabile, per muoverti senza pensarci." : "Un trucco leggero, che lascia spazio all'outfit.";
  const fam = sh && sh.w === tone && tone ? c.colors.find((x) => (tone > 0 ? WARM : COOL).includes(x)) : undefined;
  const b = sh && mine && sh.w === mine ? ` ${sh.l} è ${mine > 0 ? "un tono caldo" : "un tono freddo"}, adatto alla tua armocromia.` : fam ? ` ${sh!.l} riprende i toni ${tone > 0 ? "caldi" : "freddi"} dell'outfit.` : "";
  return { ids: out.map((m) => m.id), why: a + b };
}

const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\s|]+/g, " ").trim().slice(0, n);
/** Elenco per l'AI: id | tipo | tonalità | finitura | nome */
export const mkInventory = (l: Makeup[]) => mkUsable(l).slice(0, 80).map((m) => [m.id, MK_TYPES[m.type].l, (m.shade && MK_SHADES[m.shade]?.l) || clip(m.code, 30) || "-", (m.fin && MK_FIN[m.fin]) || "-", clip(mkName(m), 40)].join(" | ")).join("\n");
export const mkOn = (profile: any, l: Makeup[]) => profile?.makeup === true || (profile?.makeup !== false && l.length > 0);
