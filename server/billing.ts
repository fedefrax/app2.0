// Stato del Premium e pannello degli incassi per i soci.
//
// L'app sarà solo su App Store e Google Play: gli abbonamenti si compreranno dentro l'app
// (con RevenueCat, vedi DA-FARE). Finché non è collegato, gli acquisti non sono attivi e il
// Premium vale solo con il giorno in regalo del livello 4 o con PREMIUM_EMAILS.
//
// Variabili d'ambiente (solo nel file .env, mai nel codice):
//   PRICE_MONTH_EUR          prezzo mensile mostrato nella pagina Premium (predefinito 6.99)
//   PRICE_YEAR_EUR           prezzo annuale mostrato nella pagina Premium (predefinito 49.99)
//   TRIAL_DAYS               giorni di prova gratuita al primo abbonamento (predefinito 7, 0 = niente prova)
//   ADMIN_EMAILS             email dei soci che vedono il pannello degli incassi, separate da virgola
//   PREMIUM_EMAILS           email con Premium gratuito (prove, collaboratori), separate da virgola
//   PREMIUM_TEST_UNTIL       fase di test: Premium gratis per TUTTI fino a questa data compresa (AAAA-MM-GG),
//                            poi si spegne da solo. Vuota = spenta. Da togliere prima del lancio.
//   FIXED_COSTS_MONTHLY      costi fissi al mese in euro (predefinito 53)
//   AI_COST_PER_CALL         costo stimato di una richiesta AI in euro (predefinito 0.002)
//   VAT_RATE                 IVA inclusa nei prezzi (predefinito 0.22)
//   STORE_FEE_RATE           commissione di App Store e Google Play sul prezzo senza IVA (predefinito 0.15)
//   PARTNERS                 numero di soci per la divisione dell'utile (predefinito 2)
import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { currentUserId } from "./auth";

export const SUB_KEY = "sys_sub"; // stato dell'abbonamento dell'utente (protetto: il client non lo scrive)
const GIFT_KEY = "sys_premgift";
/** Utente tecnico che raccoglie i documenti globali: pagamenti, indice degli abbonati, contatori AI. */
export const SYS_USER = "__sistema__";
const GRACE_MS = 3 * 24 * 3600e3; // giorni di tolleranza se un rinnovo è in ritardo

const num = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && v !== "" && v !== undefined ? n : d; };
const emails = (v: string | undefined) => (v || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const monthOf = (t: number) => new Date(t).toISOString().slice(0, 7);

/** Acquisti dentro l'app: si accenderanno con RevenueCat. */
export const paymentsOn = () => false;

/** Stato dell'abbonamento salvato dal server (lo scriverà il collegamento con gli store). */
type Sub = {
  status: string; plan: "month" | "year" | null; periodEnd: number; cancelAtPeriodEnd: boolean;
  store?: "app_store" | "play_store" | null; trialEnd: number | null; since: number; updatedAt: number;
};

async function docOf<T>(userId: string, key: string): Promise<T | undefined> {
  return (await storage.getDocs(userId)).find((d) => d.key === key)?.value as T | undefined;
}
const subActive = (s: Sub | undefined, now = Date.now()) =>
  !!s && ["active", "trialing", "past_due"].includes(s.status) && s.periodEnd + GRACE_MS > now;

async function userEmail(userId: string) { return ((await storage.getUser(userId))?.username || "").toLowerCase(); }
export async function isAdmin(userId: string) { const e = await userEmail(userId); return !!e && emails(process.env.ADMIN_EMAILS).includes(e); }

/** Fase di test: fine (in ms) del Premium gratis per tutti, se PREMIUM_TEST_UNTIL è una data valida e futura. */
export function testUntil(now = Date.now()) {
  const v = (process.env.PREMIUM_TEST_UNTIL || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 0;
  const end = Date.parse(v + "T23:59:59+01:00");
  return Number.isFinite(end) && end > now ? end : 0;
}
/** Premium dell'utente: abbonamento, giorno in regalo del livello 4, accesso gratuito da PREMIUM_EMAILS o fase di test. */
export async function premiumOf(userId: string) {
  const now = Date.now();
  const [sub, gift, email] = await Promise.all([docOf<Sub>(userId, SUB_KEY), docOf<{ end: number }>(userId, GIFT_KEY), userEmail(userId)]);
  const viaSub = subActive(sub, now), viaGift = !!gift && gift.end > now, viaComp = !!email && emails(process.env.PREMIUM_EMAILS).includes(email), viaTest = testUntil(now);
  return {
    premium: viaSub || viaGift || viaComp || !!viaTest,
    source: viaSub ? "abbonamento" : viaComp ? "omaggio" : viaTest ? "test" : viaGift ? "regalo" : null,
    ...(viaTest && !viaSub && !viaComp ? { testUntil: new Date(viaTest).toISOString().slice(0, 10) } : {}),
    sub: sub ? { status: sub.status, plan: sub.plan, periodEnd: sub.periodEnd, cancelAtPeriodEnd: sub.cancelAtPeriodEnd, trialEnd: sub.trialEnd } : null,
    hadTrial: !!sub,
  };
}

export function requirePremium(req: Request, res: Response, next: NextFunction) {
  premiumOf(currentUserId(req)).then((p) => {
    if (p.premium) return next();
    res.status(403).json({ error: "Questa funzione fa parte del Premium.", premium: true });
  }, next);
}

// ------------------------------------------------------------ contatore delle richieste AI (per i costi)
let aiPending = 0, aiMonth = monthOf(Date.now()), aiTimer: NodeJS.Timeout | null = null;
async function aiFlush() {
  aiTimer = null;
  const n = aiPending, m = aiMonth; aiPending = 0;
  if (!n) return;
  const key = "sys_ai_" + m;
  const cur = (await docOf<{ calls: number }>(SYS_USER, key))?.calls || 0;
  await storage.putDoc(SYS_USER, key, { calls: cur + n });
}
export function countAiCall() {
  const m = monthOf(Date.now());
  if (m !== aiMonth) { aiFlush().catch(() => {}); aiMonth = m; }
  aiPending++;
  if (!aiTimer) aiTimer = setTimeout(() => aiFlush().catch((e) => console.error("[AI] contatore", e)), 10_000);
}

// ------------------------------------------------------------ prezzi mostrati nella pagina Premium
export async function prices() {
  return { month: num(process.env.PRICE_MONTH_EUR, 6.99), year: num(process.env.PRICE_YEAR_EUR, 49.99) };
}

export function registerBilling(app: Express) {
  // Stato del Premium per l'app
  app.get("/api/premium", async (req, res) => {
    const userId = currentUserId(req);
    const [p, pr, admin] = await Promise.all([premiumOf(userId), prices(), isAdmin(userId)]);
    res.json({ ...p, payments: paymentsOn(), prices: pr, trialDays: Math.max(0, num(process.env.TRIAL_DAYS, 7)), admin });
  });

  // ------------------------------------------------------------ pannello degli incassi (solo soci)
  app.get("/api/admin/incassi", async (req, res) => {
    if (!(await isAdmin(currentUserId(req)))) return res.status(403).json({ error: "Riservato ai soci." });
    const now = Date.now();
    const month = /^\d{4}-\d{2}$/.test(String(req.query.month)) ? String(req.query.month) : monthOf(now);
    const vat = num(process.env.VAT_RATE, 0.22), fixed = num(process.env.FIXED_COSTS_MONTHLY, 53);
    const aiCost = num(process.env.AI_COST_PER_CALL, 0.002), partners = Math.max(1, num(process.env.PARTNERS, 2));
    await aiFlush().catch(() => {});

    const sys = await storage.getDocs(SYS_USER);
    const pays = sys.filter((d) => d.key.startsWith("sys_pay_")).map((d) => d.value as any);
    const subs = sys.filter((d) => d.key.startsWith("sys_subidx_")).map((d) => d.value as any);
    const aiCalls = (sys.find((d) => d.key === "sys_ai_" + month)?.value as any)?.calls || 0;
    const tryCalls = (sys.find((d) => d.key === "sys_tryon_" + month)?.value as any)?.calls || 0;
    const tryCost = num(process.env.TRYON_COST_EUR, 0.07);

    const live = subs.filter((s) => subActive(s, now));
    const pr = await prices();
    const mrr = live.filter((s) => s.status !== "trialing").reduce((t, s) => t + (s.plan === "year" ? pr.year / 12 : pr.month), 0);
    const [y, m] = month.split("-").map(Number);
    const from = Date.UTC(y, m - 1, 1), to = Date.UTC(y, m, 1);
    const inMonth = (t: number | null) => !!t && t >= from && t < to;

    const monthPays = pays.filter((p) => p.month === month);
    const gross = monthPays.reduce((t, p) => t + p.amount, 0);
    const refunds = 0;
    const net = gross - refunds;
    const vatAmt = net - net / (1 + vat);
    const fees = (net - vatAmt) * num(process.env.STORE_FEE_RATE, 0.15); // commissione degli store (stima)
    const ai = aiCalls * aiCost + tryCalls * tryCost;
    const profit = net - vatAmt - fees - ai - fixed;

    const series: { month: string; gross: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const k = monthOf(Date.UTC(y, m - 1 - i, 15));
      series.push({ month: k, gross: Math.round(pays.filter((p) => p.month === k).reduce((t, p) => t + p.amount, 0) * 100) / 100 });
    }
    const mask = (e: string) => e ? e.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : "—";
    const recent = await Promise.all(monthPays.sort((a, b) => b.at - a.at).slice(0, 20).map(async (p) => ({
      at: p.at, amount: p.amount, plan: p.plan, reason: p.reason, who: p.userId ? mask(await userEmail(p.userId)) : "—",
    })));
    const users = typeof (storage as any).countUsers === "function" ? await (storage as any).countUsers() : null;
    const photos = await storage.blobStats();

    res.json({
      month, payments: paymentsOn(), users, photos: { count: photos.count, mb: Math.round(photos.bytes / 1048576 * 10) / 10 },
      subscribers: {
        active: live.filter((s) => s.status !== "trialing").length, trialing: live.filter((s) => s.status === "trialing").length,
        month: live.filter((s) => s.plan === "month").length, year: live.filter((s) => s.plan === "year").length,
        canceling: live.filter((s) => s.cancelAtPeriodEnd).length,
        newThisMonth: subs.filter((s) => inMonth(s.since)).length, endedThisMonth: subs.filter((s) => inMonth(s.endedAt)).length,
      },
      mrr: Math.round(mrr * 100) / 100,
      money: { gross, refunds, vat: vatAmt, fees, ai, aiCalls, tryCalls, fixed, profit, perPartner: profit / partners, partners },
      series, recent,
    });
  });
}
