// "Vendilo": prepara l'annuncio di un capo usato (titolo, descrizione, prezzo indicativo).
// Nessuna AI e nessun costo. Le note private del capo non finiscono mai nell'annuncio.

export const SELL_CONDS: [string, string, string][] = [
  ["cartellino", "Nuovo con cartellino", "mai usato, con il cartellino"],
  ["nuovo", "Nuovo senza cartellino", "mai usato, senza cartellino"],
  ["ottime", "Ottime", "usato poco, senza difetti visibili"],
  ["buone", "Buone", "usato, con piccoli segni"],
  ["discrete", "Discrete", "usato spesso, con difetti visibili"],
];

/** Quota del prezzo pagato: stima prudente, da confrontare sempre con annunci simili. */
const RATE: Record<string, [number, number]> = {
  cartellino: [0.5, 0.7], nuovo: [0.4, 0.55], ottime: [0.3, 0.45], buone: [0.2, 0.3], discrete: [0.1, 0.2],
};

export interface SellForm { cond?: string; size?: string; mat?: string; meas?: string; flaw?: string }
export interface SellItem { name: string; brand?: string; color?: string; price?: number | string | null }

const t = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export function sellPrice(paid: unknown, cond?: string): [number, number] | null {
  const p = Number(paid), r = RATE[cond ?? ""];
  if (!(p > 0) || !r) return null;
  const lo = Math.max(1, Math.round(p * r[0])), hi = Math.max(lo, Math.round(p * r[1]));
  return [lo, hi];
}

const has = (a: string, b: string) => a.toLowerCase().includes(b.toLowerCase());

/** Titolo di al massimo 80 caratteri, il limite di eBay. */
export function sellTitle(i: SellItem, f: SellForm): string {
  const name = t(i.name, 60), brand = t(i.brand, 40), size = t(f.size, 20);
  return [name, brand && !has(name, brand) ? brand : "", size ? "taglia " + size : ""].filter(Boolean).join(" ").slice(0, 80);
}

export function sellText(i: SellItem, f: SellForm): string {
  const name = t(i.name, 60), brand = t(i.brand, 40), color = t(i.color, 30), c = SELL_CONDS.find((x) => x[0] === f.cond);
  const first = [name + (brand && !has(name, brand) ? " di " + brand : ""), color && !has(name, color) ? "colore " + color : ""].filter(Boolean).join(", ");
  const rows: [string, string][] = [
    ["Taglia", t(f.size, 20)], ["Condizioni", c ? `${c[1].toLowerCase()} (${c[2]})` : ""],
    ["Materiale", t(f.mat, 80)], ["Misure", t(f.meas, 160)], ["Difetti", t(f.flaw, 200)],
  ];
  return `${first}.\n\n${rows.filter((r) => r[1]).map((r) => `${r[0]}: ${r[1]}`).join("\n")}\n\nScrivimi pure per altre foto o informazioni.`.replace(/\n{3,}/g, "\n\n");
}
