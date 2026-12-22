// Codice di invito (SIGNUP_CODE): senza il codice giusto non si crea un account; chi ce l'ha già entra comunque.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, client, user } from "./helpers.mjs";

let S;
before(async () => { S = await startServer({ SIGNUP_CODE: "Prova2027, altro" }); });
after(() => S && S.stop());

test("registrazione solo con il codice di invito", async () => {
  const A = client(S.base), B = client(S.base);
  let r = await A("GET", "/api/auth/providers"); assert.equal(r.j.invite, true);
  r = await A("POST", "/api/auth/register", user("inv@x.it")); assert.equal(r.s, 403, "senza codice");
  r = await A("POST", "/api/auth/register", user("inv@x.it", { inviteCode: "sbagliato" })); assert.equal(r.s, 403, "codice sbagliato");
  r = await A("POST", "/api/auth/register", user("inv@x.it", { inviteCode: "  prova2027 " })); assert.equal(r.s, 201, "codice giusto, maiuscole e spazi non contano");
  r = await B("POST", "/api/auth/register", user("inv2@x.it", { inviteCode: "ALTRO" })); assert.equal(r.s, 201, "secondo codice");
  r = await B("POST", "/api/auth/logout"); 
  r = await B("POST", "/api/auth/login", { email: "inv2@x.it", password: "Password123!" }); assert.equal(r.s, 200, "chi ha già l'account entra senza codice");
});
