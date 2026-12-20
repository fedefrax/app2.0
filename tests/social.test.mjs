// Test dell'accesso con Apple e Google, con chiavi di prova.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { startServer, client, user, fakeJwks, signJwt } from "./helpers.mjs";

let S, J;
before(async () => { J = await fakeJwks(); S = await startServer({ GOOGLE_CLIENT_IDS: "gweb,gios", APPLE_CLIENT_IDS: "it.armadio.app", GOOGLE_JWKS_URL: J.url, APPLE_JWKS_URL: J.url }); });
after(() => { if (S) S.stop(); if (J) J.close(); });

test("accesso con Google e Apple", async () => {
  const now = Math.floor(Date.now() / 1000);
  const g = (x = {}) => signJwt({ iss: "https://accounts.google.com", aud: "gweb", sub: "g-1", email: "anna@gmail.com", email_verified: true, name: "Anna", iat: now, exp: now + 600, ...x }, J.privateKey);
  const c = client(S.base), anon = client(S.base);
  let r = await c("POST", "/api/auth/social", { provider: "google", idToken: g() }); assert.equal(r.s, 428, "servono termini ed età");
  for (const bad of [{ aud: "altro" }, { exp: now - 3600 }, { iss: "https://evil.com" }]) assert.equal((await anon("POST", "/api/auth/social", { provider: "google", idToken: g(bad), acceptTerms: true, ageOk: true })).s, 401);
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  assert.equal((await anon("POST", "/api/auth/social", { provider: "google", idToken: signJwt({ iss: "https://accounts.google.com", aud: "gweb", sub: "x", email: "a@b.it", email_verified: true, exp: now + 600 }, other), acceptTerms: true, ageOk: true })).s, 401, "firma falsa");
  r = await c("POST", "/api/auth/social", { provider: "google", idToken: g(), acceptTerms: true, ageOk: true });
  assert.equal(r.s, 200); assert.equal(r.j.user.social, true); assert.equal(r.j.user.emailVerified, true);
  assert.equal((await anon("POST", "/api/auth/social", { provider: "google", idToken: g({ sub: "altro" }) })).s, 409);
  const p = client(S.base); await p("POST", "/api/auth/register", user("pw@x.it"));
  const a = signJwt({ iss: "https://appleid.apple.com", aud: "it.armadio.app", sub: "a-1", email: "pw@x.it", iat: now, exp: now + 600 }, J.privateKey);
  assert.equal((await anon("POST", "/api/auth/social", { provider: "apple", idToken: a, acceptTerms: true, ageOk: true })).s, 409, "un account con password non si collega da solo");
  assert.equal((await c("DELETE", "/api/auth/account", {})).s, 401);
  assert.ok([200, 204].includes((await c("DELETE", "/api/auth/account", { confirm: true })).s));
});
