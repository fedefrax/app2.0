// Test degli avvisi ai soci quando arrivano troppi errori.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, client, user } from "./helpers.mjs";

let S;
before(async () => { S = await startServer({ OPENAI_BASE_URL: "http://127.0.0.1:9/v1", ALERT_EMAILS: "soci@x.it", ALERT_ERRORS_PER_HOUR: "3", ALERT_APP_ERRORS_PER_HOUR: "4" }); });
after(() => S && S.stop());

test("email ai soci dopo troppi errori, una volta sola", async () => {
  const u = client(S.base), anon = client(S.base);
  await u("POST", "/api/auth/register", user("al@x.it"));
  for (const [k, n, sub] of [["a1", "Camicia", "camicie"], ["a2", "Jeans", "jeans"], ["a3", "Sneakers", "sneakers"]]) await u("PUT", "/api/docs/i_" + k, { value: { id: k, name: n, sub, cat: "vestiti", color: "bianco" } });
  for (let i = 0; i < 4; i++) { const r = await u("POST", "/api/ai/stylist", { occ: "casual", note: "", weather: { temp: 15, cond: "nuvoloso" } }); assert.ok(r.s >= 500, "l'AI non risponde: " + r.s); }
  await new Promise((r) => setTimeout(r, 300));
  const log = S.log();
  assert.equal((log.match(/A: soci@x\.it\nOggetto: \[Armadio\] Attenzione: \d+ errori del server/g) || []).length, 1, "un solo avviso");
  for (let i = 0; i < 4; i++) await anon("POST", "/api/errors", { msg: "TypeError: prova " + i, where: "oggi" });
  await new Promise((r) => setTimeout(r, 300));
  assert.match(S.log(), /errori segnalati dall'app/);
});
