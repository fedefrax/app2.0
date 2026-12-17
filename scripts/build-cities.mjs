// Prepara l'elenco delle città per la ricerca del meteo (dati GeoNames, licenza CC BY 4.0,
// tramite il pacchetto i18n-cities con i nomi in italiano). Si lancia solo per aggiornarlo:
//   node scripts/build-cities.mjs
// Scrive server/data/cities-it.tsv.gz: una riga per città, letta dal server senza servizi esterni.
import { loadCities } from "i18n-cities";
import fs from "fs";
import zlib from "zlib";

const it = await loadCities({ locale: "it", size: 1000 });
const en = await loadCities({ locale: "en", size: 1000 });
const lines = it.all.map((c) => {
  const base = en.get(c.id) || c;
  // nome in italiano, nome originale (se diverso), regione, paese, coordinate, abitanti, fuso orario
  return [c.name, base.name !== c.name ? base.name : "", c.region, c.country, +c.latitude.toFixed(4), +c.longitude.toFixed(4), c.population, c.timezone].map((v) => String(v ?? "").replace(/[\t\n]/g, " ")).join("\t");
});
fs.mkdirSync("server/data", { recursive: true });
fs.writeFileSync("server/data/cities-it.tsv.gz", zlib.gzipSync(lines.join("\n"), { level: 9 }));
console.log(lines.length, "città");
