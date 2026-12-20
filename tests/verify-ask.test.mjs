// Test di verifica dell'email, link "Chiedi un parere", statistiche, errori e Scrivici.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, client, user, verifyToken } from "./helpers.mjs";

let S;
before(async () => { S = await startServer({ ADMIN_EMAILS: "soci@x.it", FEEDBACK_EMAIL: "team@x.it" }); });
after(() => S && S.stop());
const jpg = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("verifica dell'email", async () => {
  const a = client(S.base), anon = client(S.base);
  let r = await a("POST", "/api/auth/register", user("v1@x.it")); assert.equal(r.j.user.emailVerified, false);
  await wait(300); const tok = verifyToken(S.log(), "v1@x.it"); assert.ok(tok, "email con il link");
  assert.equal((await a("POST", "/api/ask", { kind: "ok", q: "Va bene?", labels: [""], pics: [jpg] })).s, 403, "pareri chiusi senza email confermata");
  assert.equal((await anon("POST", "/api/auth/verify", { token: tok.slice(0, -3) + "xxx" })).s, 400);
  assert.equal((await anon("POST", "/api/auth/verify", { token: tok })).s, 200);
  assert.equal((await anon("POST", "/api/auth/verify", { token: tok })).s, 400, "link usato una volta sola");
  r = await a("GET", "/api/auth/me"); assert.equal(r.j.user.emailVerified, true);
});

test("chiedi un parere", async () => {
  const a = client(S.base), b = client(S.base), anon = client(S.base);
  await a("POST", "/api/auth/register", user("p1@x.it")); await b("POST", "/api/auth/register", user("p2@x.it"));
  await wait(300); await anon("POST", "/api/auth/verify", { token: verifyToken(S.log(), "p1@x.it") });
  let r = await a("POST", "/api/ask", { kind: "ok", q: "Va bene per il lavoro?", labels: ["Ufficio"], pics: [jpg], name: "<b>A</b>" });
  assert.equal(r.s, 201); const t = r.j.ask.token;
  r = await anon("GET", "/a/" + t); assert.ok(r.raw.toString().includes("&lt;b&gt;A&lt;/b&gt;")); assert.match(r.h.get("content-security-policy"), /nonce/);
  assert.equal((await anon("GET", `/a/${t}/0.jpg`)).s, 200);
  assert.equal((await anon("POST", "/api/a/" + t, { v: "a", vid: "abcdefgh12" })).s, 400);
  r = await anon("POST", "/api/a/" + t, { v: "si", vid: "abcdefgh12" }); assert.equal(r.j.tally.si, 1);
  r = await anon("POST", "/api/a/" + t, { v: "no", vid: "abcdefgh12" }); assert.equal(r.j.tally.no, 1, "si può cambiare idea");
  assert.equal((await b("DELETE", "/api/ask/" + t)).s, 404, "solo il proprietario");
  r = await a("GET", "/api/ask"); assert.equal(r.j.unseen, 1);
  await a("POST", `/api/ask/${t}/close`);
  assert.equal((await anon("POST", "/api/a/" + t, { v: "si", vid: "zzzzzzzz12" })).s, 410);
  await a("DELETE", "/api/auth/account", { password: "Password123!" });
  assert.equal((await anon("GET", `/a/${t}/0.jpg`)).s, 404, "immagini cancellate con l'account");
});

test("statistiche, errori e Scrivici", async () => {
  const u = client(S.base), adm = client(S.base), anon = client(S.base);
  await u("POST", "/api/auth/register", user("s1@x.it"));
  assert.equal((await u("POST", "/api/ev", { e: "dressMe" })).s, 204);
  await u("POST", "/api/ev", { e: "robaStrana" });
  assert.equal((await anon("POST", "/api/errors", { msg: "TypeError: x", where: "oggi" })).s, 204);
  assert.equal((await u("POST", "/api/feedback", { type: "idea", msg: "Mettete i calzini", reply: "s1@x.it" })).s, 201);
  assert.equal((await u("POST", "/api/feedback", { type: "idea", msg: "a" })).s, 400);
  assert.equal((await u("GET", "/api/admin/uso")).s, 403);
  await adm("POST", "/api/auth/register", user("soci@x.it"));
  const r = await adm("GET", "/api/admin/uso");
  assert.equal(r.s, 200);
  assert.ok(r.j.features.some((f) => f.name === "dressMe") && !r.j.features.some((f) => f.name === "robaStrana"));
  assert.equal(r.j.errors.length, 1); assert.equal(r.j.feedback.length, 1);
});
