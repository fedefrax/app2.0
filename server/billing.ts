// Abbonamento Premium con Stripe, stato del Premium e pannello degli incassi per i soci.
//
// Variabili d'ambiente (solo nel file .env, mai nel codice):
//   STRIPE_SECRET_KEY        chiave segreta (sk_test_… per le prove, sk_live_… in produzione)
//   STRIPE_WEBHOOK_SECRET    segreto del webhook (whsec_…)
//   STRIPE_PRICE_MONTH       id del prezzo mensile (price_…)
//   STRIPE_PRICE_YEAR        id del prezzo annuale (price_…)
//   STRIPE_TRIAL_DAYS        giorni di prova gratuita al primo abbonamento (predefinito 7, 0 = niente prova)
//   ADMIN_EMAILS             email dei soci che vedono il pannello degli incassi, separate da virgola
//   PREMIUM_EMAILS           email con Premium gratuito (prove, collaboratori), separate da virgola
//   FIXED_COSTS_MONTHLY      costi fissi al mese in euro (predefinito 53)
//   AI_COST_PER_CALL         costo stimato di una richiesta AI in euro (predefinito 0.002)
//   VAT_RATE                 IVA inclusa nei prezzi (predefinito 0.22)
//   PARTNERS                 numero di soci per la divisione dell'utile (predefinito 2)
import type { Express, Request, Response, NextFunction } from "express";
import Stripe from "stripe";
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

export const stripeOn = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_MONTH && process.env.STRIPE_PRICE_YEAR);
let client: Stripe | null = null;
function stripe(): Stripe {
  // STRIPE_API_HOST serve solo per i test automatici con un finto Stripe in locale
  const h = process.env.STRIPE_API_HOST?.split(":");
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY as string, h ? { host: h[0], port: Number(h[1] || 80), protocol: "http" } : undefined);
  return client;
}

type Sub = {
  status: string; plan: "month" | "year" | null; periodEnd: number; cancelAtPeriodEnd: boolean;
  customerId: string; subscriptionId: string; trialEnd: number | null; since: number; updatedAt: number;
};

async function docOf<T>(userId: string, key: string): Promise<T | undefined> {
  return (await storage.getDocs(userId)).find((d) => d.key === key)?.value as T | undefined;
}
const subActive = (s: Sub | undefined, now = Date.now()) =>
  !!s && ["active", "trialing", "past_due"].includes(s.status) && s.periodEnd + GRACE_MS > now;

async function userEmail(userId: string) { return ((await storage.getUser(userId))?.username || "").toLowerCase(); }
export async function isAdmin(userId: string) { const e = await userEmail(userId); return !!e && emails(process.env.ADMIN_EMAILS).includes(e); }

/** Premium dell'utente: abbonamento, giorno in regalo del livello 4 o accesso gratuito da PREMIUM_EMAILS. */
export async function premiumOf(userId: string) {
  const now = Date.now();
  const [sub, gift, email] = await Promise.all([docOf<Sub>(userId, SUB_KEY), docOf<{ end: number }>(userId, GIFT_KEY), userEmail(userId)]);
  const viaSub = subActive(sub, now), viaGift = !!gift && gift.end > now, viaComp = !!email && emails(process.env.PREMIUM_EMAILS).includes(email);
  return {
    premium: viaSub || viaGift || viaComp,
    source: viaSub ? "abbonamento" : viaComp ? "omaggio" : viaGift ? "regalo" : null,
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
let priceCache: { at: number; month: number | null; year: number | null } | null = null;
export async function prices() {
  const fallback = { month: num(process.env.PRICE_MONTH_EUR, 4.99), year: num(process.env.PRICE_YEAR_EUR, 34.99) };
  if (!stripeOn()) return fallback;
  if (!priceCache || Date.now() - priceCache.at > 3600e3) {
    try {
      const [m, y] = await Promise.all([stripe().prices.retrieve(process.env.STRIPE_PRICE_MONTH!), stripe().prices.retrieve(process.env.STRIPE_PRICE_YEAR!)]);
      priceCache = { at: Date.now(), month: m.unit_amount != null ? m.unit_amount / 100 : null, year: y.unit_amount != null ? y.unit_amount / 100 : null };
    } catch (e) { console.error("[Stripe] prezzi", e); return fallback; }
  }
  return { month: priceCache.month ?? fallback.month, year: priceCache.year ?? fallback.year };
}

// ------------------------------------------------------------ sincronizzazione con Stripe
/** Rilegge l'abbonamento da Stripe e salva lo stato: così l'ordine degli eventi non conta. */
async function syncSubscription(subscriptionId: string, userIdHint?: string | null) {
  const s: any = await stripe().subscriptions.retrieve(subscriptionId);
  const userId = s.metadata?.userId || userIdHint;
  if (!userId) { console.warn("[Stripe] abbonamento senza utente", subscriptionId); return; }
  const item = s.items?.data?.[0];
  const priceId = item?.price?.id;
  const periodEnd = (s.current_period_end ?? item?.current_period_end ?? 0) * 1000;
  const prev = await docOf<Sub>(userId, SUB_KEY);
  const sub: Sub = {
    status: s.status,
    plan: priceId === process.env.STRIPE_PRICE_YEAR ? "year" : priceId === process.env.STRIPE_PRICE_MONTH ? "month" : null,
    periodEnd, cancelAtPeriodEnd: Boolean(s.cancel_at_period_end || s.cancel_at),
    customerId: typeof s.customer === "string" ? s.customer : s.customer?.id,
    subscriptionId: s.id, trialEnd: s.trial_end ? s.trial_end * 1000 : null,
    since: prev && prev.subscriptionId === s.id ? prev.since : (s.start_date || s.created) * 1000, updatedAt: Date.now(),
  };
  await storage.putDoc(userId, SUB_KEY, sub);
  await storage.putDoc(SYS_USER, "sys_subidx_" + userId, {
    userId, status: sub.status, plan: sub.plan, periodEnd: sub.periodEnd, cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    since: sub.since, trialEnd: sub.trialEnd, endedAt: s.ended_at ? s.ended_at * 1000 : null,
  });
}

async function recordInvoice(inv: any) {
  if (!inv?.id || !(inv.amount_paid > 0)) return;
  const meta = inv.parent?.subscription_details?.metadata || inv.subscription_details?.metadata || {};
  const at = (inv.status_transitions?.paid_at || inv.created) * 1000;
  const priceId = inv.lines?.data?.[0]?.pricing?.price_details?.price || inv.lines?.data?.[0]?.price?.id;
  await storage.putDoc(SYS_USER, "sys_pay_" + inv.id, {
    at, month: monthOf(at), amount: inv.amount_paid / 100, currency: inv.currency, userId: meta.userId || null,
    plan: priceId === process.env.STRIPE_PRICE_YEAR ? "year" : priceId === process.env.STRIPE_PRICE_MONTH ? "month" : null,
    reason: inv.billing_reason || null,
  });
}

/** Il webhook va registrato prima del controllo di accesso: lo chiama Stripe, non l'utente. */
export function registerStripeWebhook(app: Express) {
  app.post("/api/stripe/webhook", async (req, res) => {
    if (!stripeOn() || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).json({ error: "Pagamenti non configurati" });
    let event: Stripe.Event;
    try {
      event = stripe().webhooks.constructEvent((req as any).rawBody, String(req.headers["stripe-signature"] || ""), process.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return res.status(400).json({ error: "Firma non valida" });
    }
    try {
      const o: any = event.data.object;
      switch (event.type) {
        case "checkout.session.completed":
          if (o.mode === "subscription" && o.subscription) await syncSubscription(String(o.subscription), o.client_reference_id);
          break;
        case "customer.subscription.created":
        case "customer.subscription.updated":
        case "customer.subscription.deleted":
        case "customer.subscription.paused":
        case "customer.subscription.resumed":
          await syncSubscription(o.id);
          break;
        case "invoice.paid":
          await recordInvoice(o);
          break;
      }
      res.json({ received: true });
    } catch (e) {
      console.error("[Stripe] webhook", event.type, e);
      res.status(500).json({ error: "Errore" }); // Stripe riproverà
    }
  });
}

/** Prima di eliminare un account: chiude subito l'abbonamento, così non viene più addebitato. */
export async function cancelSubscriptionOf(userId: string) {
  const sub = await docOf<Sub>(userId, SUB_KEY);
  if (!sub || !stripeOn() || !subActive(sub)) return;
  await stripe().subscriptions.cancel(sub.subscriptionId);
  await storage.putDoc(SYS_USER, "sys_subidx_" + userId, { userId, status: "canceled", plan: sub.plan, periodEnd: Date.now(), cancelAtPeriodEnd: false, since: sub.since, trialEnd: sub.trialEnd, endedAt: Date.now() });
}

function baseUrl(req: Request) {
  return (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
}

export function registerBilling(app: Express) {
  // Stato del Premium per l'app
  app.get("/api/premium", async (req, res) => {
    const userId = currentUserId(req);
    const [p, pr, admin] = await Promise.all([premiumOf(userId), prices(), isAdmin(userId)]);
    res.json({ ...p, payments: stripeOn(), prices: pr, trialDays: Math.max(0, num(process.env.STRIPE_TRIAL_DAYS, 7)), admin });
  });

  // Pagina di pagamento di Stripe
  app.post("/api/premium/checkout", async (req, res) => {
    if (!stripeOn()) return res.status(503).json({ error: "I pagamenti non sono ancora attivi." });
    const userId = currentUserId(req);
    const plan = req.body?.plan === "year" ? "year" : "month";
    try {
      const [sub, email] = await Promise.all([docOf<Sub>(userId, SUB_KEY), userEmail(userId)]);
      if (subActive(sub)) return res.status(409).json({ error: "Hai già il Premium." });
      const trial = Math.max(0, Math.round(num(process.env.STRIPE_TRIAL_DAYS, 7)));
      const base = baseUrl(req);
      const session = await stripe().checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: plan === "year" ? process.env.STRIPE_PRICE_YEAR! : process.env.STRIPE_PRICE_MONTH!, quantity: 1 }],
        client_reference_id: userId,
        ...(sub?.customerId ? { customer: sub.customerId } : { customer_email: email || undefined }),
        subscription_data: { metadata: { userId }, ...(trial && !sub ? { trial_period_days: trial } : {}) },
        metadata: { userId },
        allow_promotion_codes: true,
        locale: "it",
        success_url: `${base}/?premium=ok&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/?premium=annullato`,
      });
      res.json({ url: session.url });
    } catch (e) {
      console.error("[Stripe] checkout", e);
      res.status(502).json({ error: "Il pagamento non si apre. Riprova tra poco." });
    }
  });

  // Al ritorno dal pagamento: attiva subito il Premium senza aspettare il webhook
  app.post("/api/premium/confirm", async (req, res) => {
    if (!stripeOn()) return res.status(503).json({ error: "I pagamenti non sono ancora attivi." });
    const userId = currentUserId(req);
    const id = String(req.body?.sessionId || "");
    if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return res.status(400).json({ error: "Sessione non valida" });
    try {
      const s = await stripe().checkout.sessions.retrieve(id);
      if (s.client_reference_id !== userId) return res.status(403).json({ error: "Questo pagamento non è tuo." });
      if (s.subscription) await syncSubscription(String(typeof s.subscription === "string" ? s.subscription : s.subscription.id), userId);
      res.json(await premiumOf(userId));
    } catch (e) {
      console.error("[Stripe] conferma", e);
      res.status(502).json({ error: "Non riesco a verificare il pagamento: riprova tra poco." });
    }
  });

  // Gestione dell'abbonamento (cambio piano, carta, disdetta) nel portale di Stripe
  app.post("/api/premium/portal", async (req, res) => {
    if (!stripeOn()) return res.status(503).json({ error: "I pagamenti non sono ancora attivi." });
    const sub = await docOf<Sub>(currentUserId(req), SUB_KEY);
    if (!sub?.customerId) return res.status(404).json({ error: "Non hai un abbonamento da gestire." });
    try {
      const p = await stripe().billingPortal.sessions.create({ customer: sub.customerId, return_url: baseUrl(req) + "/?premium=gestito", locale: "it" });
      res.json({ url: p.url });
    } catch (e) {
      console.error("[Stripe] portale", e);
      res.status(502).json({ error: "La gestione dell'abbonamento non si apre. Riprova tra poco." });
    }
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
    let fees: number | null = null, refunds = 0;
    if (stripeOn()) {
      try {
        let f = 0;
        for await (const bt of stripe().balanceTransactions.list({ created: { gte: from / 1000, lt: to / 1000 }, limit: 100 })) {
          f += bt.fee / 100;
          if (bt.type === "refund" || bt.type === "payment_refund") refunds += -bt.amount / 100;
        }
        fees = f;
      } catch (e) { console.error("[Stripe] movimenti", e); }
    }
    const net = gross - refunds;
    const vatAmt = net - net / (1 + vat);
    const ai = aiCalls * aiCost + tryCalls * tryCost;
    const profit = net - vatAmt - (fees ?? 0) - ai - fixed;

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
      month, payments: stripeOn(), users, photos: { count: photos.count, mb: Math.round(photos.bytes / 1048576 * 10) / 10 },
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
