/**
 * Meteo e ricerca città, senza costi:
 * - previsioni dal MET Norway (istituto meteorologico norvegese), gratuite anche per uso commerciale
 *   con licenza CC BY 4.0: https://api.met.no — l'app cita la fonte nella scheda Meteo.
 *   Regole del servizio: User-Agent con un contatto, al massimo 4 decimali nelle coordinate,
 *   dati tenuti in memoria almeno 3 ore fuori dai Paesi nordici, If-Modified-Since quando scadono.
 * - ricerca città su un elenco locale (GeoNames, CC BY 4.0, nomi in italiano): nessun servizio esterno.
 *   L'elenco si rigenera con `node scripts/build-cities.mjs`.
 */
import fs from "fs";
import path from "path";
import zlib from "zlib";

export type Cond = "sole" | "nuvoloso" | "pioggia" | "neve";

export interface Forecast {
  temp: number;
  feel: number;
  cond: Cond;
  phrase: string;
  days: { date: string; max: number; min: number; cond: Cond; rain: number }[];
}

export interface Place {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
}

// ------------------------------------------------------------ città (elenco locale)
// Circa 139.000 città: si caricano alla prima ricerca, in forma compatta (testi ripetuti condivisi,
// numeri in array tipizzati) per occupare poca memoria sul server.
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
type Index = { key: string[]; name: string[]; label: Uint32Array; lat: Float32Array; lon: Float32Array; pop: Uint32Array; tz: Uint16Array; labels: string[]; tzs: string[] };
let IDX: Index | null = null;

function cities(): Index {
  if (IDX) return IDX;
  const file = path.resolve(process.cwd(), process.env.CITIES_FILE || "server/data/cities-it.tsv.gz");
  const lines = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8").split("\n");
  const n = lines.length, labels: string[] = [], tzs: string[] = [], li = new Map<string, number>(), ti = new Map<string, number>();
  const ix: Index = { key: new Array(n), name: new Array(n), label: new Uint32Array(n), lat: new Float32Array(n), lon: new Float32Array(n), pop: new Uint32Array(n), tz: new Uint16Array(n), labels, tzs };
  for (let i = 0; i < n; i++) {
    const [name, base, region, country, lat, lon, pop, tz] = lines[i].split("\t");
    const lab = region + "\t" + country;
    if (!li.has(lab)) { li.set(lab, labels.length); labels.push(lab); }
    if (!ti.has(tz)) { ti.set(tz, tzs.length); tzs.push(tz); }
    // chiave di ricerca: nomi (italiano e originale) | regione | paese, senza accenti
    ix.key[i] = [norm(name), ...(base ? [norm(base)] : []), norm(region), norm(country)].join("|");
    ix.name[i] = name; ix.label[i] = li.get(lab)!; ix.lat[i] = +lat; ix.lon[i] = +lon; ix.pop[i] = +pop; ix.tz[i] = ti.get(tz)!;
  }
  IDX = ix;
  return ix;
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const words = norm(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const q = words.join(" "), ix = cities();
  const found: { i: number; rank: number }[] = [];
  for (let i = 0; i < ix.key.length; i++) {
    const k = ix.key[i];
    if (!words.every((w) => k.includes(w))) continue;
    const parts = k.split("|"), names = parts.slice(0, parts.length - 2);
    found.push({ i, rank: names.includes(q) ? 0 : names.some((x) => x.startsWith(q)) ? 1 : 2 });
  }
  found.sort((a, b) => a.rank - b.rank || ix.pop[b.i] - ix.pop[a.i]);
  const seen = new Set<string>(), out: Place[] = [];
  for (const { i } of found) {
    const [region, country] = ix.labels[ix.label[i]].split("\t");
    const id = `${ix.name[i]}|${region}|${country}`;
    if (seen.has(id)) continue; // GeoNames a volte ha due punti per la stessa città
    seen.add(id);
    out.push({ name: ix.name[i], region, country, lat: Math.round(ix.lat[i] * 1e4) / 1e4, lon: Math.round(ix.lon[i] * 1e4) / 1e4 });
    if (out.length >= 6) break;
  }
  return out;
}

/** Città dell'elenco più vicina a un punto: indice e distanza in km (indice -1 se l'elenco è vuoto). */
function nearest(lat: number, lon: number): { i: number; km: number } {
  const ix = cities(), cl = Math.cos((lat * Math.PI) / 180);
  let best = -1, bd = Infinity;
  for (let i = 0; i < ix.lat.length; i++) {
    const gap = Math.abs(ix.lon[i] - lon), dx = Math.min(gap, 360 - gap) * cl, dy = ix.lat[i] - lat, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, km: Math.sqrt(bd) * 111.2 };
}

/** Fuso orario della città più vicina: serve per dividere le previsioni per giorno. */
export function timezoneAt(lat: number, lon: number): string {
  const { i } = nearest(lat, lon), ix = cities();
  return i >= 0 ? ix.tzs[ix.tz[i]] || "UTC" : "UTC";
}

/**
 * Nome del paese o della città in cui ci si trova; null se il più vicino è troppo lontano (es. in mare).
 * L'elenco contiene anche i quartieri: dentro una grande città (raggio stimato dagli abitanti,
 * circa 7,5 km per Roma e 6 per Milano) vince la città, altrimenti il paese più vicino.
 */
export function placeNameAt(lat: number, lon: number, maxKm = 30): string | null {
  const { i: near, km } = nearest(lat, lon), ix = cities();
  if (near < 0 || km > maxKm) return null;
  const cl = Math.cos((lat * Math.PI) / 180);
  let best = near;
  for (let i = 0; i < ix.lat.length; i++) {
    if (ix.pop[i] < 100000 || ix.pop[i] <= ix.pop[best] || Math.abs(ix.lat[i] - lat) > 0.3) continue;
    const d = Math.hypot((ix.lon[i] - lon) * cl, ix.lat[i] - lat) * 111.2;
    if (d <= Math.min(12, 0.005 * Math.sqrt(ix.pop[i]))) best = i;
  }
  return ix.name[best];
}

// ------------------------------------------------------------ previsioni (MET Norway)
/** Codici simbolo del MET -> condizione semplice usata dagli abbinamenti, più una descrizione in italiano. */
export function fromSymbol(sym: string | undefined): { cond: Cond; phrase: string } {
  const s = String(sym || "").replace(/_(day|night|polartwilight)$/, "");
  if (s.includes("thunder")) return { cond: "pioggia", phrase: "Temporale" };
  if (s.includes("sleet")) return { cond: "neve", phrase: "Nevischio" };
  if (s.includes("snow")) return { cond: "neve", phrase: s.includes("showers") ? "Rovesci di neve" : "Neve" };
  if (s.includes("rain")) return { cond: "pioggia", phrase: s.includes("showers") ? "Rovesci" : s.startsWith("light") ? "Pioggia debole" : "Pioggia" };
  if (s === "fog") return { cond: "nuvoloso", phrase: "Nebbia" };
  if (s === "cloudy") return { cond: "nuvoloso", phrase: "Nuvoloso" };
  if (s === "partlycloudy" || s === "fair") return { cond: "sole", phrase: "Poco nuvoloso" };
  if (s === "clearsky") return { cond: "sole", phrase: "Sereno" };
  return { cond: "nuvoloso", phrase: "Variabile" };
}
const SEVERITY: Record<Cond, number> = { sole: 0, nuvoloso: 1, pioggia: 2, neve: 3 };

/** Temperatura percepita (formula di Steadman, quella del Bureau of Meteorology australiano). */
function apparent(t: number, rh: number | undefined, wind: number | undefined) {
  if (rh == null || wind == null || !Number.isFinite(rh) || !Number.isFinite(wind)) return t;
  const e = (rh / 100) * 6.105 * Math.exp((17.27 * t) / (237.7 + t));
  return t + 0.33 * e - 0.7 * wind - 4;
}

const cache = new Map<string, { until: number; lastModified: string | null; data: Forecast }>();
const MIN_TTL = 3 * 3600 * 1000;
const userAgent = () => `Armadio/1.0 ${process.env.WEATHER_CONTACT || "u5288456978@gmail.com"}`;
const apiBase = () => (process.env.WEATHER_API_BASE || "https://api.met.no").replace(/\/+$/, "");

export function parseMet(j: any, tz: string): Forecast {
  const ts: any[] = j?.properties?.timeseries ?? [];
  if (!ts.length) throw new Error("MET: nessun dato");
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const hourOf = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false });
  const now = Date.now();
  const cur = ts.find((x) => Date.parse(x.time) + 3600e3 > now) ?? ts[0];
  const det = cur.data?.instant?.details ?? {};
  const sym = cur.data?.next_1_hours?.summary?.symbol_code ?? cur.data?.next_6_hours?.summary?.symbol_code;
  const c = fromSymbol(sym);
  const t = Number(det.air_temperature);

  const days = new Map<string, { max: number; min: number; cond: Cond; condAny: Cond; rain: number; mm: number }>();
  for (const x of ts) {
    const at = new Date(x.time), date = dayOf.format(at), h = Number(hourOf.format(at)) % 24;
    const d = days.get(date) ?? { max: -Infinity, min: Infinity, cond: "sole" as Cond, condAny: "sole" as Cond, rain: 0, mm: 0 };
    const temp = Number(x.data?.instant?.details?.air_temperature);
    if (Number.isFinite(temp)) { d.max = Math.max(d.max, temp); d.min = Math.min(d.min, temp); }
    const n6 = x.data?.next_6_hours, n1 = x.data?.next_1_hours, next = n1 ?? n6;
    if (n6?.details) {
      if (Number.isFinite(n6.details.air_temperature_max)) d.max = Math.max(d.max, n6.details.air_temperature_max);
      if (Number.isFinite(n6.details.air_temperature_min)) d.min = Math.min(d.min, n6.details.air_temperature_min);
    }
    if (next?.summary?.symbol_code) {
      const k = fromSymbol(next.summary.symbol_code).cond;
      if (SEVERITY[k] > SEVERITY[d.condAny]) d.condAny = k;
      if (h >= 7 && h <= 20 && SEVERITY[k] > SEVERITY[d.cond]) d.cond = k; // conta soprattutto il giorno
    }
    const p = Number(next?.details?.probability_of_precipitation);
    if (Number.isFinite(p)) d.rain = Math.max(d.rain, p);
    const mm = Number(next?.details?.precipitation_amount);
    if (Number.isFinite(mm)) d.mm = Math.max(d.mm, mm);
    days.set(date, d);
  }
  const list = Array.from(days.entries())
    .filter(([, d]) => Number.isFinite(d.max) && Number.isFinite(d.min))
    .slice(0, 10)
    .map(([date, d]) => ({
      date,
      max: Math.round(d.max),
      min: Math.round(d.min),
      cond: d.cond === "sole" && d.condAny !== "sole" ? d.condAny : d.cond,
      // senza probabilità nel dato, la stimiamo dai millimetri previsti
      rain: Math.round(d.rain || (d.mm >= 1 ? 70 : d.mm >= 0.3 ? 45 : d.mm > 0 ? 25 : 5)),
    }));
  return {
    temp: Math.round(t),
    feel: Math.round(apparent(t, Number(det.relative_humidity), Number(det.wind_speed))),
    cond: c.cond,
    phrase: c.phrase,
    days: list,
  };
}

export async function getForecast(lat: number, lon: number): Promise<Forecast> {
  const la = Math.round(lat * 100) / 100, lo = Math.round(lon * 100) / 100; // stessa zona = stessa richiesta
  const key = `${la},${lo}`;
  const hit = cache.get(key);
  if (hit && Date.now() < hit.until) return hit.data;

  const headers: Record<string, string> = { "User-Agent": userAgent(), Accept: "application/json" };
  if (hit?.lastModified) headers["If-Modified-Since"] = hit.lastModified;
  const res = await fetch(`${apiBase()}/weatherapi/locationforecast/2.0/complete?lat=${la}&lon=${lo}`, { headers });
  const expires = Date.parse(res.headers.get("expires") || "");
  const until = Date.now() + Math.max(MIN_TTL, Number.isFinite(expires) ? expires - Date.now() : 0);
  if (res.status === 304 && hit) { hit.until = until; return hit.data; }
  if (!res.ok) {
    if (hit) return hit.data; // meglio un dato di qualche ora fa che nessun dato
    throw new Error(`MET ${res.status}`);
  }
  const data = parseMet(await res.json(), timezoneAt(la, lo));
  cache.set(key, { until, lastModified: res.headers.get("last-modified"), data });
  if (cache.size > 5000) cache.delete(cache.keys().next().value as string);
  return data;
}
