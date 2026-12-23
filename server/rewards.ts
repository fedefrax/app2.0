// Verifica dei punti e degli obiettivi sul server.
//
// L'app salva i dati (capi, outfit, agenda, obiettivi) come documenti. Qui il server tiene un
// "registro" protetto (sys_ledger) con l'ora del server in cui ha visto per la prima volta ogni
// obiettivo, capo, outfit, giorno pianificato e ogni "indossato". Punti, livello e obiettivi
// raggiunti si calcolano solo da questo registro: date scritte a mano nel passato, obiettivi
// segnati come fatti dall'app o l'ora del telefono cambiata non contano.
import { storage } from "./storage";

export const LEDGER_KEY = "sys_ledger";
const DAY = 864e5;
const LATE_DAYS = 2; // si può segnare cosa si è indossato fino a 2 giorni dopo
const MIN_GOAL_AGE = DAY; // un obiettivo conta solo dopo almeno 24 ore dall'inizio
const GOALS_PER_30D = 4; // obiettivi che danno punti in 30 giorni
const CUSTOM_PER_30D = 1; // di cui obiettivi liberi
const OUTFITS_PER_DAY = 3; // outfit nuovi che contano in un giorno
export const LEVEL_PTS = [0, 150, 400, 800, 1500];
// Traguardi della serie di giorni segnati (uguali a STK_MS nell'app): giorni di fila -> punti extra
export const STREAK_PTS: [number, number][] = [[7, 20], [30, 75], [100, 200]];

type Ledger = {
  v: 1;
  goals: Record<string, number>;
  items: Record<string, number>;
  outfits: Record<string, number>;
  plans: Record<string, number>;
  wears: Record<string, Record<string, number>>; // capo -> giorno -> ora in cui è stato accettato
  planWorn: Record<string, number>;
  done: Record<string, number>; // obiettivo -> ora in cui il server l'ha confermato
};
const empty = (): Ledger => ({ v: 1, goals: {}, items: {}, outfits: {}, plans: {}, wears: {}, planWorn: {}, done: {} });

/** Giorno di calendario in Italia (YYYY-MM-DD) per un istante. */
export const dayOf = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const monday = (d: string) => { const x = new Date(d + "T12:00:00Z"); return addDays(d, -((x.getUTCDay() + 6) % 7)); };
const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

// Un utente alla volta: evita che due salvataggi in parallelo si sovrascrivano il registro.
const locks = new Map<string, Promise<unknown>>();
function withLock<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(userId) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  locks.set(userId, next);
  next.finally(() => { if (locks.get(userId) === next) locks.delete(userId); }).catch(() => {});
  return next;
}
async function load(userId: string): Promise<Ledger> {
  const d = (await storage.getDocs(userId)).find((x) => x.key === LEDGER_KEY);
  return d && (d.value as Ledger).v === 1 ? { ...empty(), ...(d.value as Ledger) } : empty();
}
const save = (userId: string, l: Ledger) => storage.putDoc(userId, LEDGER_KEY, l);

/** Da chiamare dopo ogni salvataggio di un documento dell'app. */
export function recordDoc(userId: string, key: string, value: any) {
  return withLock(userId, async () => {
    const l = await load(userId), now = Date.now(), today = dayOf(now), oldest = addDays(today, -LATE_DAYS);
    const okDay = (d: unknown) => isDay(d) && d >= oldest && d <= today;
    const id = key.slice(2);
    let changed = false;
    const first = (map: Record<string, number>, k: string) => { if (!(k in map)) { map[k] = now; changed = true; } };
    if (key.startsWith("g_")) first(l.goals, id);
    else if (key.startsWith("o_")) first(l.outfits, id);
    else if (key.startsWith("i_")) {
      first(l.items, id);
      const w = (l.wears[id] ??= {});
      for (const d of Array.isArray(value?.wears) ? value.wears : []) if (okDay(d) && !(d in w)) { w[d] = now; changed = true; }
    } else if (key.startsWith("p_")) {
      const d = key.slice(2);
      if (value && (value.outfit || (Array.isArray(value.items) && value.items.length) || (Array.isArray(value.looks) && value.looks.length))) first(l.plans, d);
      const worn = value?.worn || (Array.isArray(value?.looks) && value.looks.some((x: any) => x?.worn));
      if (worn && okDay(d)) first(l.planWorn, d);
    }
    if (changed) await save(userId, l);
  });
}

/** Serie più lunga di giorni segnati. Come nell'app: un giorno saltato a settimana non la interrompe. */
export function bestStreak(D: Set<string>, today: string) {
  if (!D.size) return 0;
  const run = (from: string, back: boolean) => {
    let d = from, n = 0; const grace = new Set<string>();
    for (let k = 0; k < 4000; k++) {
      if (D.has(d)) n++;
      else { const w = monday(d); if (n === 0 || grace.has(w)) break; grace.add(w); }
      d = addDays(d, back ? -1 : 1);
      if (!back && d > today) break;
    }
    return n;
  };
  const cur = run(D.has(today) ? today : addDays(today, -1), true);
  const days = Array.from(D).sort(); let best = 0;
  const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
  for (let i = 0; i < days.length; i++) if (i === 0 || gap(days[i - 1], days[i]) > 1) best = Math.max(best, run(days[i], false));
  return Math.max(best, cur);
}
export const streakPoints = (best: number) => STREAK_PTS.reduce((s, [d, p]) => s + (best >= d ? p : 0), 0);

/** Stylist AI senza Premium: una creazione in più per ogni obiettivo confermato in questo mese (al massimo GOALS_PER_30D). */
export async function stylistGoalBonus(userId: string) {
  const l = await load(userId), month = dayOf(Date.now()).slice(0, 7);
  return Math.min(GOALS_PER_30D, Object.values(l.done).filter((t) => dayOf(t).slice(0, 7) === month).length);
}

type GoalCheck = { ok: boolean; why?: "presto" | "limite" | "incompleto" };

/** Punti, livello e obiettivi confermati, calcolati solo dal registro del server. */
export function verify(userId: string) {
  return withLock(userId, async () => {
    const docs = await storage.getDocs(userId);
    const l = docs.find((x) => x.key === LEDGER_KEY)?.value as Ledger | undefined;
    const L: Ledger = l && l.v === 1 ? { ...empty(), ...l } : empty();
    const items: any[] = [], outfits: any[] = [], goals: any[] = [];
    let profile: any = {};
    for (const d of docs) {
      const v: any = d.value ?? {};
      if (d.key === "profile") profile = v;
      else if (d.key.startsWith("i_")) items.push({ ...v, _id: d.key.slice(2) });
      else if (d.key.startsWith("o_")) outfits.push({ ...v, _id: d.key.slice(2) });
      else if (d.key.startsWith("g_")) goals.push({ ...v, _id: d.key.slice(2) });
    }
    const now = Date.now(), today = dayOf(now);
    const acceptedDays = (itemId: string) => Object.keys(L.wears[itemId] ?? {});
    const wornDays = new Set<string>([...Object.values(L.wears).flatMap((w) => Object.keys(w)), ...Object.keys(L.planWorn)]);

    // ---- un obiettivo è raggiunto secondo i dati del registro?
    const reached = (g: any): GoalCheck => {
      const t0 = L.goals[g._id];
      if (!t0) return { ok: false, why: "incompleto" };
      const start = dayOf(t0), age = now - t0, target = Number(g.target) || 1;
      const days = Math.max(1, Math.round(Number(g.days) || 30)), end = addDays(start, days - 1);
      const inWin = (d: string) => d >= start && d <= end;
      let ok = false, early = age < MIN_GOAL_AGE;
      if (g.type === "outfits") {
        const perDay: Record<string, number> = {};
        let n = 0;
        for (const o of outfits) { const t = L.outfits[o._id]; if (!t || t < t0) continue; const d = dayOf(t); if (!inWin(d)) continue; perDay[d] = (perDay[d] ?? 0) + 1; if (perDay[d] <= OUTFITS_PER_DAY) n++; }
        ok = n >= target;
      } else if (g.type === "wear") {
        const all = items.filter((i) => L.items[i._id]);
        const worn = all.filter((i) => acceptedDays(i._id).some(inWin)).length;
        ok = all.length >= 5 && (worn / all.length) * 100 >= target;
      } else if (g.type === "revive") {
        const cand = items.filter((i) => {
          const t = L.items[i._id]; if (!t || t >= t0) return false;
          const before = [...(Array.isArray(i.wears) ? i.wears : []), ...acceptedDays(i._id)].filter((d: string) => isDay(d) && d < start).sort().pop();
          return !before || (Date.parse(start) - Date.parse(before)) / DAY > 60;
        });
        ok = cand.filter((i) => acceptedDays(i._id).some(inWin)).length >= target;
      } else if (g.type === "nobuy" || g.type === "second") {
        const elapsed = Math.floor((now - t0) / DAY);
        const broken = items.some((i) => { const t = L.items[i._id]; return t && t > t0 && !i.second && isDay(i.bought) && i.bought >= start; });
        ok = !broken; early = elapsed < target;
      } else if (g.type === "cpw") {
        const pr = items.filter((i) => Number(i.price) > 0 && L.items[i._id]);
        const avg = pr.length ? pr.reduce((a, i) => a + Number(i.price) / Math.max(acceptedDays(i._id).length, 1), 0) / pr.length : Infinity;
        ok = pr.length >= 3 && avg <= target; early = age < 7 * DAY;
      } else if (g.type === "custom") {
        ok = Boolean(g.doneAt) || (Number(g.count) || 0) >= target;
      }
      if (!ok) return { ok: false, why: "incompleto" };
      if (early) return { ok: false, why: "presto" };
      return { ok: true };
    };

    // ---- conferma gli obiettivi nuovi rispettando i limiti mensili
    let changed = false;
    const recent = (custom: boolean) => goals.filter((g) => L.done[g._id] && now - L.done[g._id] < 30 * DAY && (!custom || g.type === "custom")).length;
    const result: Record<string, GoalCheck> = {};
    for (const g of [...goals].sort((a, b) => (L.goals[a._id] ?? 0) - (L.goals[b._id] ?? 0))) {
      if (g.type === "plan") continue;
      if (L.done[g._id]) { result[g._id] = { ok: true }; continue; }
      const r = reached(g);
      if (r.ok && (recent(false) >= GOALS_PER_30D || (g.type === "custom" && recent(true) >= CUSTOM_PER_30D))) { result[g._id] = { ok: false, why: "limite" }; continue; }
      if (r.ok) { L.done[g._id] = now; changed = true; }
      result[g._id] = r;
    }

    // ---- settimane pianificate: una sola volta per settimana, anche con più obiettivi
    const weeksBy: Record<string, number> = {}, allWeeks = new Set<string>();
    for (const g of goals.filter((x) => x.type === "plan" && L.goals[x._id])) {
      const from = monday(dayOf(L.goals[g._id])), target = Math.min(7, Number(g.target) || 4);
      let n = 0;
      for (let w = from; w <= today; w = addDays(w, 7)) {
        const planned = [...Array(7)].map((_, k) => addDays(w, k)).filter((d) => L.plans[d] && dayOf(L.plans[d]) <= d).length;
        if (planned >= target) { n++; allWeeks.add(w); }
      }
      weeksBy[g._id] = n;
      result[g._id] = { ok: n > 0, why: n > 0 ? undefined : "incompleto" };
    }

    // ---- primi passi
    const steps = [items.length >= 5, outfits.length >= 1, outfits.some((o) => o.ai), wornDays.size > 0,
      Object.keys(L.plans).length > 0, Boolean(profile.weather?.city), Boolean(String(profile.name ?? "").trim()), goals.length > 0];
    const stepsDone = steps.filter(Boolean).length;

    let points = wornDays.size * 2 + allWeeks.size * 30 + stepsDone * 10 + (stepsDone === steps.length ? 50 : 0);
    for (const g of goals) if (g.type !== "plan" && L.done[g._id]) points += g.type === "custom" ? 60 : 100;
    const streak = bestStreak(wornDays, today);
    points += streakPoints(streak);
    let level = 1;
    LEVEL_PTS.forEach((p, k) => { if (points >= p) level = k + 1; });

    if (changed) await save(userId, L);
    return { points, level, streak, goals: result, weeks: weeksBy, limits: { goalsPer30d: GOALS_PER_30D, customPer30d: CUSTOM_PER_30D } };
  });
}
