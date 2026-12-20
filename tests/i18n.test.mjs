// Test della traduzione in inglese dell'interfaccia.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { armI18n } from "../client/src/armadio/i18n-core.js";

const dict = JSON.parse(fs.readFileSync(new URL("../client/src/armadio/en.json", import.meta.url), "utf8"));
const { tr } = armI18n(dict);
test("testi fissi e con parti variabili", () => {
  assert.equal(tr("Oggi"), "Today");
  assert.equal(tr("Tra 3 giorni"), "In 3 days");
  assert.equal(tr("7 capi"), "7 items");
  assert.equal(tr("1 capi"), "1 item");
  assert.equal(tr("Buongiorno, Fede"), "Good morning, Fede");
  assert.equal(tr("Benvenuta in Armadio"), "Welcome to Armadio");
  assert.equal(tr("Con il preferito: Abito nero"), "With your favourite: Abito nero", "i nomi dei capi restano come sono");
  assert.equal(tr("  Salva  "), "  Save  ", "spazi conservati");
});
test("i segnaposto del dizionario corrispondono", () => {
  for (const [it, en] of Object.entries(dict)) {
    const a = new Set(it.match(/\{\d+\}/g) || []), b = en.match(/\{\d+\}/g) || [];
    for (const x of b) assert.ok(a.has(x), `segnaposto ${x} non presente in: ${it}`);
  }
});
