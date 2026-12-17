// Vocabolario comune dell'armadio, usato dal server per validare le risposte dell'AI.
// Il client (client/src/armadio/app.js) usa le stesse chiavi.

export const SUBCATEGORIES: Record<string, string> = {
  tshirt: "Magliette", body: "Body e top", camicie: "Camicie", maglioni: "Maglioni e felpe", giacche: "Giacche e cappotti",
  abiti: "Abiti", pantaloni: "Pantaloni", jeans: "Jeans", gonne: "Gonne", shorts: "Pantaloncini",
  sneakers: "Sneakers", stivali: "Stivali", eleganti: "Scarpe eleganti", sandali: "Sandali",
  borse: "Borse", cappelli: "Cappelli", occhiali: "Occhiali", orologi: "Orologi", gioielli: "Altri gioielli",
  cinture: "Cinture", collane: "Collane e catene", bracciali: "Bracciali", anelli: "Anelli", orecchini: "Orecchini",
  calze: "Calzini e calze", sciarpe: "Sciarpe", profumi: "Profumi",
};

export const COLORS = [
  "nero", "bianco", "grigio", "beige", "cammello", "marrone", "blu navy", "denim", "azzurro",
  "verde oliva", "verde", "rosso", "bordeaux", "rosa", "giallo", "arancio", "viola",
];

export const SEASONS = ["Primavera", "Estate", "Autunno", "Inverno"];

export const OCCASIONS: Record<string, string> = {
  casual: "Casual", lavoro: "Lavoro", cena: "Cena fuori", festa: "Festa",
  matrimonio: "Matrimonio", evento: "Evento formale", sport: "Sport e viaggio",
};

/** I 12 sottogruppi dell'armocromia (le palette complete sono nell'app). */
export const ARMO_IDS = [
  "primavera-chiara", "primavera-calda", "primavera-brillante",
  "estate-chiara", "estate-fredda", "estate-soft",
  "autunno-soft", "autunno-caldo", "autunno-profondo",
  "inverno-freddo", "inverno-profondo", "inverno-brillante",
] as const;

/** Stili che si possono chiedere allo stylist, con una breve descrizione per l'AI. */
export const STYLES: Record<string, string> = {
  romantico: "Romantico (morbido e delicato: abiti, gonne, toni polverosi, gioielli sottili)",
  casual: "Casual (comodo e rilassato: jeans, t-shirt, felpe, sneakers)",
  elegante: "Elegante (curato e raffinato: capospalla, camicia, pantalone, scarpe eleganti, 2-3 colori scuri o neutri)",
  minimal: "Minimal (essenziale: solo colori neutri, al massimo tre, linee pulite, pochi accessori)",
  streetwear: "Streetwear (urbano: volumi ampi, felpe, sneakers protagoniste, cappellino)",
  sportivo: "Sportivo (dinamico e pratico: sneakers, tessuti morbidi, contrasti netti)",
  boho: "Boho (libero e naturale: toni della terra, linee lunghe e fluide, accessori stratificati)",
  business: "Business (professionale: giacca strutturata, camicia chiara, pantalone sartoriale, scarpe eleganti)",
  classico: "Classico (senza tempo: camicia, maglione girocollo, trench, palette sobria, pelle di qualità)",
};

/** Chiavi ammesse per i documenti dell'app. */
export const DOC_KEY = /^(profile|recs|[iowtgb]_[A-Za-z0-9_-]{1,40}|p_\d{4}-\d{2}-\d{2})$/;
