// Fase di test: con PREMIUM_TEST_UNTIL nel futuro tutti hanno il Premium; con una data passata nessuno.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startServer, client, user } from "./helpers.mjs";

test("Premium per tutti i tester fino alla data indicata", async () => {
  const future = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  let S = await startServer({ PREMIUM_TEST_UNTIL: future });
  try {
    const A = client(S.base); assert.equal((await A("POST", "/api/auth/register", user("t1@x.it"))).s, 201);
    const r = await A("GET", "/api/premium");
    assert.equal(r.j.premium, true); assert.equal(r.j.source, "test"); assert.equal(r.j.testUntil, future);
    assert.equal((await A("POST", "/api/ai/week", { days: [] })).s, 400, "le funzioni Premium sono aperte (qui fallisce solo per i dati)");
  } finally { S.stop(); }
  S = await startServer({ PREMIUM_TEST_UNTIL: "2020-01-31" });
  try {
    const A = client(S.base); assert.equal((await A("POST", "/api/auth/register", user("t2@x.it"))).s, 201);
    const r = await A("GET", "/api/premium"); assert.equal(r.j.premium, false, "data passata: si spegne da sola");
  } finally { S.stop(); }
});
