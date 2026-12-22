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

test("segnalazioni: due persone diverse nascondono la domanda, i soci la rimettono visibile", async () => {
  const S2 = await startServer({ SKIP_EMAIL_VERIFY: "1", ADMIN_EMAILS: "soci@x.it" });
  try {
    const a = client(S2.base), adm = client(S2.base), f1 = client(S2.base);
    assert.equal((await a("POST", "/api/auth/register", user("rep@x.it"))).s, 201);
    assert.equal((await adm("POST", "/api/auth/register", user("soci@x.it"))).s, 201);
    let r = await a("POST", "/api/ask", { kind: "ok", q: "Va bene?", labels: [""], pics: [jpg] }); const t = r.j.ask.token;
    assert.match((await f1("GET", "/a/" + t)).raw.toString(), /Segnala/);
    assert.equal((await f1("POST", `/api/a/${t}/report`, { why: "boh", vid: "aaaaaaaa11" })).s, 400);
    assert.equal((await f1("POST", `/api/a/${t}/report`, { why: "offensivo", vid: "aaaaaaaa11" })).s, 200);
    assert.equal((await f1("POST", `/api/a/${t}/report`, { why: "offensivo", vid: "aaaaaaaa11" })).s, 200, "stessa persona: conta una volta");
    assert.equal((await f1("GET", `/a/${t}/0.jpg`)).s, 200, "una segnalazione sola non nasconde");
    assert.equal((await f1("POST", `/api/a/${t}/report`, { why: "inadatto", vid: "bbbbbbbb22" })).s, 200);
    assert.equal((await f1("GET", `/a/${t}/0.jpg`)).s, 404, "nascosta dopo due segnalazioni");
    assert.match((await f1("GET", "/a/" + t)).raw.toString(), /non c’è più/);
    assert.equal((await a("POST", `/api/admin/ask/${t}/hidden`, { hidden: false })).s, 403, "solo i soci");
    r = await adm("GET", "/api/admin/uso");
    const rep = r.j.feedback.filter((x) => x.type === "segnalazione");
    assert.equal(rep.length, 2); assert.equal(rep[0].hidden, true); assert.equal(rep[0].account, "rep@x.it");
    assert.equal((await adm("POST", `/api/admin/ask/${t}/hidden`, { hidden: false })).s, 200);
    assert.equal((await f1("GET", `/a/${t}/0.jpg`)).s, 200, "di nuovo visibile");
  } finally { S2.stop(); }
});

test("segnala una risposta dell'AI: arriva tra i messaggi dei soci", async () => {
  const S3 = await startServer({ ADMIN_EMAILS: "soci@x.it" });
  try {
    const u = client(S3.base), adm = client(S3.base), anon = client(S3.base);
    assert.equal((await u("POST", "/api/auth/register", user("ai@x.it"))).s, 201);
    assert.equal((await adm("POST", "/api/auth/register", user("soci@x.it"))).s, 201);
    assert.equal((await anon("POST", "/api/ai-report", { src: "stylist", why: "offensivo", text: "x" })).s, 401, "serve l'accesso");
    assert.equal((await u("POST", "/api/ai-report", { src: "boh", why: "offensivo", text: "x" })).s, 400);
    assert.equal((await u("POST", "/api/ai-report", { src: "stylist", why: "falso", note: "non ha senso", text: "Metti il cappotto ad agosto" })).s, 201);
    const r = await adm("GET", "/api/admin/uso");
    const f = r.j.feedback.find((x) => x.type === "segnalazione");
    assert.ok(f && /Stylist/.test(f.msg) && /cappotto/.test(f.msg) && f.account === "ai@x.it");
  } finally { S3.stop(); }
});
