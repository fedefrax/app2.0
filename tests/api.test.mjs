// Test delle API principali: account, documenti, foto, AI, Premium, incassi, eliminazione account.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { startServer, client, user } from "./helpers.mjs";

let S;
before(async () => { S = await startServer({ PREMIUM_EMAILS: "prem@x.it", ADMIN_EMAILS: "soci@x.it" }); });
after(() => S && S.stop());

test("account, documenti, AI, Premium ed eliminazione", async () => {
  const A = client(S.base), B = client(S.base), P = client(S.base), ADM = client(S.base), X = client(S.base);
  let r = await A("GET", "/api/health"); assert.equal(r.s, 200);
  r = await A("POST", "/api/auth/register", user("a@x.it", { password: "corta" })); assert.equal(r.s, 400, "password corta");
  r = await A("POST", "/api/auth/register", user("a@x.it", { acceptTerms: undefined })); assert.equal(r.s, 400, "senza termini");
  r = await A("POST", "/api/auth/register", user("a@x.it", { ageOk: undefined })); assert.equal(r.s, 400, "senza età minima");
  r = await A("POST", "/api/auth/register", user("a@x.it")); assert.equal(r.s, 201);
  r = await A("POST", "/api/auth/register", user("A@x.it")); assert.ok(r.s >= 400 && r.s < 500, "email doppia");
  assert.equal((await B("POST", "/api/auth/register", user("b@x.it"))).s, 201);
  assert.equal((await P("POST", "/api/auth/register", user("prem@x.it"))).s, 201);
  assert.equal((await ADM("POST", "/api/auth/register", user("soci@x.it"))).s, 201);

  assert.equal((await X("GET", "/api/docs")).s, 401);
  assert.equal((await X("POST", "/api/auth/login", { email: "a@x.it", password: "sbagliata" })).s, 401);
  assert.equal((await X("POST", "/api/auth/login", { email: "A@X.IT", password: "Password123!" })).s, 200);
  r = await X("GET", "/api/auth/me"); assert.equal(r.j.user.email, "a@x.it");
  await X("POST", "/api/auth/logout"); assert.equal((await X("GET", "/api/docs")).s, 401);

  r = await A("GET", "/api/config"); assert.ok("ai" in r.j && !("shop" in r.j));
  assert.ok([200, 204].includes((await A("PUT", "/api/docs/profile", { value: { name: "A" } })).s));
  assert.ok([400, 403].includes((await A("PUT", "/api/docs/sys_sub", { value: { status: "active" } })).s), "documenti di sistema protetti");
  assert.equal((await A("PUT", "/api/docs/" + "x".repeat(300), { value: 1 })).s, 400);
  r = await A("PUT", "/api/docs/big", { value: "x".repeat(400000) }); assert.ok(r.s >= 400 && r.s < 500);

  // immagine finta (intestazione JPEG + byte casuali): il server la tratta come una foto vera
  const img = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(150000)]).toString("base64");
  assert.ok([200, 204].includes((await A("PUT", "/api/docs/i_a1", { value: { id: "a1", name: "Camicia", sub: "camicie", cat: "vestiti", color: "bianco", photo: "data:image/jpeg;base64," + img.slice(0, 200000) } })).s));
  for (const [k, n] of [["i_a2", "Jeans"], ["i_a3", "Blazer"], ["i_a4", "Sneakers"]]) await A("PUT", "/api/docs/" + k, { value: { id: k.slice(2), name: n, sub: "jeans", cat: "vestiti", color: "blu" } });
  r = await A("GET", "/api/docs");
  const docs = Object.fromEntries((Array.isArray(r.j) ? r.j : r.j.docs).map((d) => [d.key, d.value]));
  const ph = docs.i_a1.photo; assert.match(ph, /^\/api\/img\//, "foto spostata fuori dal documento");
  assert.equal((await A("GET", ph)).s, 200); assert.equal((await B("GET", ph)).s, 404, "foto negata agli altri");
  r = await B("GET", "/api/docs"); assert.ok(!(Array.isArray(r.j) ? r.j : r.j.docs).some((d) => d.key === "i_a1"), "B non vede i dati di A");
  assert.ok([200, 204].includes((await A("DELETE", "/api/docs/i_a4")).s));

  assert.notEqual((await A("GET", "/api/weather?lat=45.46&lon=9.19")).s, 500);
  assert.equal((await A("GET", "/api/geo?q=Firenze")).s, 200);
  r = await A("GET", "/api/ai/stylist-quota"); assert.equal(r.j.left, 5);
  r = await A("POST", "/api/ai/stylist", { occ: "casual", note: "", weather: { temp: 15, cond: "nuvoloso" } }); assert.equal(r.s, 200); assert.equal(r.j.left, 4);
  assert.equal((await A("POST", "/api/ai/armocromia", { photo: "data:image/jpeg;base64," + img.slice(0, 5000) })).s, 403, "armocromia solo Premium");
  r = await P("POST", "/api/ai/armocromia", { photo: "data:image/jpeg;base64," + img.slice(0, 5000) }); assert.ok(r.s !== 403 && r.s !== 500);
  assert.notEqual((await A("POST", "/api/ai/assistant", { q: "Come aggiungo un capo?", history: [] })).s, 500);

  r = await A("GET", "/api/premium"); assert.equal(r.j.premium, false); assert.equal(r.j.prices.month, 6.99);
  r = await P("GET", "/api/premium"); assert.equal(r.j.premium, true);
  assert.equal((await P("GET", "/api/ai/video-quota")).j.limit, 15, "con il Premium 15 video al mese");
  assert.equal((await A("GET", "/api/ai/video-quota")).j.limit, 3, "senza Premium 3 video al mese");
  // settimana pianificata dall'AI: solo Premium, solo capi suoi e solo i giorni chiesti
  const wk = { days: [{ d: "2030-01-07", label: "lunedì 7 gennaio", temp: 12, cond: "Nuvoloso", occ: "lavoro" }] };
  assert.equal((await A("POST", "/api/ai/week", wk)).s, 403, "settimana con l'AI solo Premium");
  for (const k of ["p1", "p2", "p3", "p4"]) await P("PUT", "/api/docs/i_" + k, { value: { id: k, name: "Capo " + k, sub: "jeans", cat: "vestiti", color: "blu" } });
  r = await P("POST", "/api/ai/week", wk); assert.equal(r.s, 200);
  assert.equal(r.j.days.length, 1, "solo il giorno chiesto"); assert.deepEqual(r.j.days[0].items, ["p1", "p2"], "solo capi dell'armadio");
  assert.equal((await P("POST", "/api/ai/week", { days: [] })).s, 400);
  assert.ok([403, 404].includes((await A("GET", "/api/admin/incassi")).s));
  r = await ADM("GET", "/api/admin/incassi"); assert.equal(r.s, 200); assert.ok("money" in r.j);
  assert.equal((await A("GET", "/api/nonesiste")).s, 404);

  r = await A("GET", "/api/auth/export"); assert.ok(r.raw.toString().includes("Camicia"));
  r = await A("POST", "/api/auth/change-password", { currentPassword: "sbagliata", newPassword: "Nuova12345!" }); assert.ok(r.s >= 400 && r.s < 500);
  assert.equal((await A("POST", "/api/auth/change-password", { currentPassword: "Password123!", newPassword: "Nuova12345!" })).s, 200);
  r = await A("POST", "/api/auth/change-email", { password: "Nuova12345!", newEmail: "b@x.it" }); assert.ok(r.s >= 400 && r.s < 500);
  r = await A("POST", "/api/auth/change-email", { password: "Nuova12345!", newEmail: "a2@x.it" }); assert.equal(r.s, 200); assert.equal(r.j.user.emailVerified, false, "la nuova email va confermata");
  assert.equal((await A("POST", "/api/auth/forgot-password", { email: "a2@x.it" })).s, 200);
  assert.ok([200, 204].includes((await A("DELETE", "/api/auth/account", { password: "Nuova12345!" })).s));
  assert.equal((await A("POST", "/api/auth/login", { email: "a2@x.it", password: "Nuova12345!" })).s, 401);
});
