/**
 * Ricerca prodotti nel Global Catalog di Shopify (agentic commerce).
 *
 * Regole d'uso rispettate qui (https://shopify.dev/docs/agents/catalog):
 * - i risultati si tengono in cache al massimo 10 minuti (limite per prezzi e disponibilità);
 * - le immagini NON si scaricano né si salvano: il client le mostra dal loro URL sul CDN
 *   di Shopify, e solo accanto al prodotto del negozio a cui appartengono;
 * - link al prodotto, checkout e parametri di attribuzione restano invariati;
 * - nessun archivio permanente di prodotti, nessuna raccolta automatica in blocco:
 *   si cerca solo quando un utente apre un consiglio.
 *
 * Configurazione (.env):
 *   SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET  chiave API creata in Dev Dashboard > Catalogs
 *   SHOPIFY_CATALOG_URL                        URL MCP del catalogo (predefinito: Global Catalog)
 *   SHOPIFY_AGENT_PROFILE_URL                  URL pubblico del profilo agente UCP
 */

const TOKEN_URL = process.env.SHOPIFY_TOKEN_URL || "https://api.shopify.com/auth/access_token";
const CATALOG_URL = process.env.SHOPIFY_CATALOG_URL || "https://catalog.shopify.com/api/ucp/mcp";
const PROFILE_URL =
  process.env.SHOPIFY_AGENT_PROFILE_URL ||
  "https://shopify.dev/ucp/agent-profiles/examples/2026-08-25/valid-with-capabilities.json";

const RESULT_TTL = 10 * 60 * 1000; // prezzi e disponibilità: massimo 10 minuti
const MAX_PRICE_CENTS = 100_000; // niente prodotti oltre 1.000 €

export class ShopNotConfiguredError extends Error {
  constructor() {
    super("Shopify non configurato: imposta SHOPIFY_CLIENT_ID e SHOPIFY_CLIENT_SECRET");
  }
}
export class ShopBusyError extends Error {}

export interface ShopProduct {
  title: string;
  seller: string;
  price: number;
  listPrice: number | null;
  currency: string;
  url: string;
  image: string | null;
  rating: number | null;
  ratingCount: number;
  used: boolean;
  freeShipping: boolean;
}

export const shopConfigured = () => Boolean(process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET);

// ------------------------------------------------------------------ token
let token: { value: string; exp: number } | null = null;

async function getToken(): Promise<string> {
  if (!shopConfigured()) throw new ShopNotConfiguredError();
  if (token && Date.now() < token.exp - 5 * 60 * 1000) return token.value;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
      grant_type: "client_credentials",
    }),
  });
  if (!res.ok) throw new Error(`Token Shopify non ottenuto (${res.status})`);
  const { access_token } = (await res.json()) as { access_token: string };
  // Il token è un JWT: la scadenza è nel campo exp. Se non si legge, si assume 60 minuti.
  let exp = Date.now() + 60 * 60 * 1000;
  try {
    const payload = JSON.parse(Buffer.from(access_token.split(".")[1], "base64url").toString());
    if (payload.exp) exp = payload.exp * 1000;
  } catch {}
  token = { value: access_token, exp };
  return access_token;
}

// ------------------------------------------------- limite di 5 richieste al secondo
const recent: number[] = [];
function takeSlot() {
  const now = Date.now();
  while (recent.length && now - recent[0] > 1000) recent.shift();
  if (recent.length >= 4) throw new ShopBusyError("Troppe ricerche in questo momento");
  recent.push(now);
}

// ------------------------------------------------------------------ ricerca
const cache = new Map<string, { at: number; data: ShopProduct[] }>();

function https(u: unknown): string {
  return typeof u === "string" && u.startsWith("https://") ? u : "";
}

function mapProduct(p: any): ShopProduct | null {
  const v = p?.variants?.[0] ?? {};
  const price = v.price ?? {};
  if (price.currency !== "EUR" || !Number.isFinite(Number(price.amount)) || Number(price.amount) > MAX_PRICE_CENTS) return null;
  const url = https(v.url);
  if (!url) return null;
  const image = https(v.media?.[0]?.url) || https(p.media?.[0]?.url) || null;
  const list = v.list_price?.amount ? Number(v.list_price.amount) : null;
  const shipping = v.fulfillment?.methods?.[0]?.options?.[0];
  return {
    title: String(p.title ?? "").slice(0, 120),
    seller: String(v.seller?.name ?? "").slice(0, 60),
    price: Number(price.amount) / 100,
    listPrice: list && list > Number(price.amount) ? list / 100 : null,
    currency: "EUR",
    url, // invariato: contiene i parametri di attribuzione di Shopify
    image,
    rating: v.rating?.value != null ? Number(v.rating.value) : p.rating?.value != null ? Number(p.rating.value) : null,
    ratingCount: Number(v.rating?.count ?? p.rating?.count ?? 0),
    used: Array.isArray(v.condition) && v.condition.includes("secondhand"),
    freeShipping: Number(shipping?.total?.amount) === 0,
  };
}

export async function searchProducts(query: string, condition: "any" | "new" | "secondhand", limit = 6): Promise<ShopProduct[]> {
  const key = `${query.toLowerCase()}|${condition}|${limit}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < RESULT_TTL) return hit.data;

  const bearer = await getToken();
  takeSlot();
  const catalog: Record<string, unknown> = {
    query,
    context: { address_country: "IT", currency: "EUR", language: "it-IT", intent: query },
    filters: { ships_to: { country: "IT" }, ...(condition === "any" ? {} : { condition: [condition] }) },
    pagination: { limit },
  };
  const res = await fetch(CATALOG_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${bearer}` },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "tools/call",
      id: Date.now(),
      params: { name: "search_catalog", arguments: { meta: { "ucp-agent": { profile: PROFILE_URL } }, catalog } },
    }),
  });
  if (res.status === 429) throw new ShopBusyError("Limite di Shopify raggiunto");
  if (!res.ok) throw new Error(`Catalogo Shopify: errore ${res.status}`);
  const j: any = await res.json();
  if (j.error) throw new Error(`Catalogo Shopify: ${j.error.message ?? "errore"}`);
  const data = (j.result?.structuredContent?.products ?? []).map(mapProduct).filter(Boolean) as ShopProduct[];

  cache.set(key, { at: Date.now(), data });
  // Pulizia: la cache non deve mai trattenere dati oltre il limite
  for (const [k, v] of Array.from(cache.entries())) if (Date.now() - v.at > RESULT_TTL) cache.delete(k);
  return data;
}
