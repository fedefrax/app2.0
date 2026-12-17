// "Tutto pronto per…": controlla che il look scelto per un giorno si possa davvero usare e calcola
// quando iniziare a prepararsi. Solo regole, niente AI. Le date sono AAAA-MM-GG, gli orari HH:MM.
import { mkEnd, mkName, MK_TYPES, type Makeup } from "./makeup";

export interface ReadyItem { id: string; name: string; sub: string; dirty: boolean; washEvery?: number | null; since: number; tmin?: number | null; tmax?: number | null; outer?: boolean }
export interface ReadyInput {
  day: string; today: string;
  items: ReadyItem[];
  earlier: { day: string; ids: string[] }[]; // altri look previsti da oggi a prima dell'evento
  makeup: Makeup[]; allMakeup: Makeup[];
  wx?: { temp: number; cond: string; rain?: number } | null; // solo se la previsione di quel giorno è vera
  hasShoes: boolean; hasOuter: boolean;
}
export type ReadyFix = "washed" | "swapMk" | "look" | "wishMk";
export interface ReadyIssue { key: string; level: "now" | "soon" | "info"; title: string; text: string; id?: string; alt?: string; fix: ReadyFix[]; by?: string }

const D = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shift = (s: string, n: number) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const gap = (a: string, b: string) => Math.round((D(b).getTime() - D(a).getTime()) / 864e5);
const dayName = (s: string) => D(s).toLocaleDateString("it-IT", { weekday: "long", day: "numeric" });
const when = (s: string, today: string) => { const n = gap(today, s); return n <= 0 ? "oggi" : n === 1 ? "entro domani" : `entro ${dayName(s)}`; };

export function checkReady(x: ReadyInput): ReadyIssue[] {
  const out: ReadyIssue[] = [], left = gap(x.today, x.day);
  const by = left >= 2 ? shift(x.day, -2) : x.today; // due giorni per asciugare e stirare
  for (const i of x.items) {
    if (i.dirty) {
      out.push(left <= 0
        ? { key: "wash:" + i.id, level: "now", id: i.id, title: i.name, text: "È da lavare e serve oggi: forse conviene cambiare capo.", fix: ["washed", "look"], by: x.today }
        : { key: "wash:" + i.id, level: left <= 2 ? "now" : "soon", id: i.id, title: i.name, text: `Da lavare ${when(by, x.today)}, così ha il tempo di asciugare.`, fix: ["washed", "look"], by });
      continue;
    }
    const uses = x.earlier.filter((e) => e.ids.includes(i.id));
    if (!uses.length) continue;
    const last = uses[uses.length - 1].day, soil = Number(i.washEvery) > 0 && i.since + uses.length >= Number(i.washEvery), room = gap(last, x.day);
    if (soil) out.push({ key: "reuse:" + i.id, level: "soon", id: i.id, title: i.name, text: room <= 1 ? `Nel look di ${dayName(last)} c'è già e dopo andrà in lavatrice: non farebbe in tempo.` : `Nel look di ${dayName(last)} c'è già: dopo andrà in lavatrice.`, fix: ["look"] });
    else out.push({ key: "reuse:" + i.id, level: "info", id: i.id, title: i.name, text: `È anche nel look di ${dayName(last)}: controlla che resti in ordine.`, fix: [] });
  }
  for (const m of x.makeup) {
    const e = mkEnd(m); if (!e || e >= x.day) continue;
    const alt = x.allMakeup.find((o) => o.id !== m.id && !o.done && o.type === m.type && (mkEnd(o) ?? "9999") >= x.day && !x.makeup.some((u) => u.id === o.id));
    out.push({ key: "mk:" + m.id, level: "soon", id: m.id, alt: alt?.id, title: mkName(m), text: `${e < x.today ? "È aperto da troppo tempo" : "Per quel giorno sarà aperto da troppo tempo"}, secondo la confezione.${alt ? mkName(alt) === mkName(m) ? " Puoi usare l'altro che hai." : ` Puoi usare ${mkName(alt)}.` : ` Non hai un altro prodotto di tipo ${MK_TYPES[m.type].l.toLowerCase()}.`}`, fix: alt ? ["swapMk"] : ["wishMk"] });
  }
  if (x.items.length && !x.hasShoes) out.push({ key: "shoes", level: "soon", title: "Scarpe", text: "Nel look non ci sono ancora le scarpe.", fix: ["look"] });
  if (x.wx && x.items.length) {
    const { temp, cond, rain } = x.wx, wet = cond === "pioggia" || cond === "neve" || (rain ?? 0) >= 60;
    for (const i of x.items) if ((i.tmin != null && temp < i.tmin) || (i.tmax != null && temp > i.tmax)) out.push({ key: "temp:" + i.id, level: "soon", id: i.id, title: i.name, text: `Sono previsti ${temp}°, fuori dalle temperature che hai indicato.`, fix: ["look"] });
    if (wet) { const s = x.items.find((i) => i.sub === "sandali"); out.push({ key: "wet", level: s ? "soon" : "info", id: s?.id, title: s ? s.name : cond === "neve" ? "Neve" : "Pioggia", text: s ? `È prevista ${cond === "neve" ? "neve" : "pioggia"}: meglio un'altra scarpa.` : "È prevista: prepara anche l'ombrello.", fix: s ? ["look"] : [] }); }
    if (temp < 12 && !x.hasOuter) out.push({ key: "cold", level: "soon", title: "Capospalla", text: `Sono previsti ${temp}° e nel look non c'è.`, fix: ["look"] });
  }
  const rank = { now: 0, soon: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** Cose da spuntare a mano */
export const READY_TICKS: [string, string][] = [["stira", "Capi stirati e in ordine"], ["scarpe", "Scarpe pulite"], ["borsa", "Borsa pronta"]];
/** Minuti: [chiave, etichetta, predefinito] */
export const READY_STEPS: [string, string, number][] = [["cura", "Doccia e capelli", 30], ["trucco", "Trucco", 10], ["vestiti", "Vestirsi", 10], ["margine", "Ultimi dettagli", 5]];
export const toMin = (t?: string) => (t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null);
export const toTime = (n: number) => { const m = ((n % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
/** Dall'ora di uscita torna indietro: quando inizia ogni passo. prevDay: si comincia il giorno prima. */
export function timeline(out: string | undefined, mins: Record<string, number>, withMakeup: boolean) {
  const end = toMin(out); if (end == null) return null;
  const steps = READY_STEPS.filter(([k]) => k !== "trucco" || withMakeup).map(([k, l, d]) => ({ k, l, m: Math.max(0, Math.min(240, Math.round(Number(mins[k] ?? d)) || 0)) }));
  const tot = steps.reduce((a, s) => a + s.m, 0); let t = end - tot;
  return { start: toTime(end - tot), prevDay: end - tot < 0, tot, steps: steps.filter((s) => s.m > 0).map((s) => { const at = toTime(t); t += s.m; return { ...s, at }; }) };
}

const ics = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const fold = (l: string) => { const o: string[] = []; let c = "", n = 0; for (const ch of Array.from(l)) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(c); c = " "; n = 1; } c += ch; n += b; } o.push(c); return o.join("\r\n"); };
/** File per il calendario del telefono, con i promemoria: preparazione il giorno stesso e bucato nei giorni prima. */
export function readyCalendar(o: { title: string; day: string; out?: string; start?: string; prevDay?: boolean; look: string; wash: { name: string; by: string }[]; stamp: Date }) {
  const c = (s: string) => s.replace(/-/g, ""), tm = (s: string) => s.replace(":", "") + "00", st = o.stamp.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ev = (uid: string, a: string[]) => ["BEGIN:VEVENT", `UID:${uid}-${c(o.day)}-${o.stamp.getTime()}@armadio`, `DTSTAMP:${st}`, ...a, "END:VEVENT"];
  const alarm = (t: string, d: string) => ["BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:${t}`, `DESCRIPTION:${ics(d)}`, "END:VALARM"], L: string[] = [];
  if (o.out && o.start) L.push(...ev("prep", [`DTSTART:${c(o.prevDay ? shift(o.day, -1) : o.day)}T${tm(o.start)}`, `DTEND:${c(o.day)}T${tm(o.out)}`, `SUMMARY:${ics(`Preparati: ${o.title}`)}`, `DESCRIPTION:${ics(o.look)}`, ...alarm("PT0M", `È ora di prepararti: ${o.title}`)]));
  else L.push(...ev("day", [`DTSTART;VALUE=DATE:${c(o.day)}`, `DTEND;VALUE=DATE:${c(shift(o.day, 1))}`, `SUMMARY:${ics(o.title)}`, `DESCRIPTION:${ics(o.look)}`, ...alarm("PT8H", o.title)]));
  o.wash.forEach((w, i) => L.push(...ev("wash" + i, [`DTSTART:${c(w.by)}T180000`, `DTEND:${c(w.by)}T181500`, `SUMMARY:${ics(`Da lavare: ${w.name}`)}`, `DESCRIPTION:${ics(`Serve per ${o.title}`)}`, ...alarm("PT0M", `Da lavare: ${w.name}`)])));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Armadio//Tutto pronto//IT", "CALSCALE:GREGORIAN", ...L, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
