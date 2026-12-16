/**
 * Meteo e ricerca città con Open-Meteo (gratuito, senza chiave).
 * https://open-meteo.com — dati CC BY 4.0: l'app mostra l'attribuzione nella scheda meteo.
 */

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

/** Codici WMO -> condizione semplice usata dagli abbinamenti, più una descrizione in italiano. */
function fromCode(code: number): { cond: Cond; phrase: string } {
  if (code === 0) return { cond: "sole", phrase: "Sereno" };
  if (code <= 2) return { cond: "sole", phrase: "Poco nuvoloso" };
  if (code === 3) return { cond: "nuvoloso", phrase: "Nuvoloso" };
  if (code === 45 || code === 48) return { cond: "nuvoloso", phrase: "Nebbia" };
  if (code >= 51 && code <= 57) return { cond: "pioggia", phrase: "Pioviggine" };
  if (code >= 61 && code <= 67) return { cond: "pioggia", phrase: "Pioggia" };
  if (code >= 71 && code <= 77) return { cond: "neve", phrase: "Neve" };
  if (code >= 80 && code <= 82) return { cond: "pioggia", phrase: "Rovesci" };
  if (code === 85 || code === 86) return { cond: "neve", phrase: "Rovesci di neve" };
  if (code >= 95) return { cond: "pioggia", phrase: "Temporale" };
  return { cond: "nuvoloso", phrase: "Variabile" };
}

const cache = new Map<string, { at: number; data: Forecast }>();
const TTL = 30 * 60 * 1000;

export async function getForecast(lat: number, lon: number): Promise<Forecast> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=auto&forecast_days=10`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const j: any = await res.json();
  const now = fromCode(Number(j.current?.weather_code ?? 3));
  const d = j.daily ?? {};
  const data: Forecast = {
    temp: Math.round(Number(j.current?.temperature_2m)),
    feel: Math.round(Number(j.current?.apparent_temperature)),
    cond: now.cond,
    phrase: now.phrase,
    days: (d.time ?? []).map((date: string, i: number) => ({
      date,
      max: Math.round(Number(d.temperature_2m_max?.[i])),
      min: Math.round(Number(d.temperature_2m_min?.[i])),
      cond: fromCode(Number(d.weather_code?.[i] ?? 3)).cond,
      rain: Math.round(Number(d.precipitation_probability_max?.[i] ?? 0)),
    })),
  };
  cache.set(key, { at: Date.now(), data });
  return data;
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=it&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo geocoding ${res.status}`);
  const j: any = await res.json();
  return (j.results ?? []).map((r: any) => ({
    name: String(r.name),
    region: String(r.admin1 ?? ""),
    country: String(r.country ?? ""),
    lat: Number(r.latitude),
    lon: Number(r.longitude),
  }));
}
