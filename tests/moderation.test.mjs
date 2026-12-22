// Filtro dei contenuti di "Chiedi un parere": foto e testi inadatti non vengono condivisi.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, client, user } from "./helpers.mjs";

const jpg = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");
const bad = "data:image/jpeg;base64," + Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.from("BLOCCAMI")]).toString("base64");
let S;
before(async () => { S = await startServer({ SKIP_EMAIL_VERIFY: "1" }); });
after(() => S && S.stop());

test("foto e testi inadatti vengono bloccati", async () => {
  const a = client(S.base), anon = client(S.base);
  assert.equal((await a("POST", "/api/auth/register", user("mod@x.it"))).s, 201);
  let r = await a("POST", "/api/ask", { kind: "ok", q: "Va bene?", labels: [""], pics: [bad] });
  assert.equal(r.s, 422, "foto bloccata"); assert.equal(r.j.moderated, true);
  r = await a("POST", "/api/ask", { kind: "ok", q: "BLOCCAMI per favore", labels: [""], pics: [jpg] });
  assert.equal(r.s, 422, "domanda bloccata");
  r = await a("POST", "/api/ask", { kind: "ok", q: "ROMPIMI", labels: [""], pics: [jpg] });
  assert.equal(r.s, 503, "se il controllo non riesce non si pubblica");
  r = await a("POST", "/api/ask", { kind: "ok", q: "Va bene per il lavoro?", labels: [""], pics: [jpg] });
  assert.equal(r.s, 201, "contenuto normale");
  const t = r.j.ask.token;
  r = await anon("POST", "/api/a/" + t, { v: "si", c: "BLOCCAMI", vid: "abcdefgh12" }); assert.equal(r.s, 422, "commento bloccato");
  r = await anon("POST", "/api/a/" + t, { v: "si", c: "Stai benissimo", vid: "abcdefgh12" }); assert.equal(r.s, 200);
  r = await anon("POST", "/api/a/" + t, { v: "no", vid: "abcdefgh13" }); assert.equal(r.s, 200, "voto senza commento non passa dal filtro");
});
