// Strumenti per i test automatici: avvia il server con un'AI finta e chiavi di prova, e un piccolo client HTTP.
import { spawn } from "node:child_process";
import http from "node:http";
import crypto from "node:crypto";

/** Server che imita OpenAI e risponde sempre con un outfit di prova. */
export function fakeOpenAI() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
        if (req.url.endsWith("/moderations")) { // filtro dei contenuti: blocca ciò che contiene BLOCCAMI, si rompe con ROMPIMI
          if (b.includes("ROMPIMI")) { res.statusCode = 500; return res.end("{}"); }
          res.setHeader("content-type", "application/json");
          const pics = Array.from(b.matchAll(/base64,([A-Za-z0-9+/=]+)/g), (m) => Buffer.from(m[1], "base64").toString("latin1")).join("");
          return res.end(JSON.stringify({ results: [{ flagged: (b + pics).includes("BLOCCAMI") }] }));
        }
        const content = JSON.stringify({ name: "Look prova", items: ["a1", "a2"], why: "Funziona.", answer: "Ok", season: "estate-chiara", days: [{ d: "2030-01-07", name: "Lunedì in ufficio", items: ["p1", "p2", "zz"], why: "Va bene." }, { d: "2031-01-01", name: "Fuori", items: ["p1", "p2"], why: "No." }] });
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ id: "x", object: "chat.completion", created: 0, model: "fake", choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }] }));
      });
    }).listen(0, () => resolve({ url: `http://127.0.0.1:${srv.address().port}/v1`, close: () => { srv.closeAllConnections?.(); srv.close(); } }));
  });
}

/** Chiavi RSA e server JWKS per provare l'accesso con Apple e Google. */
export function fakeJwks() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
  return new Promise((resolve) => {
    const srv = http.createServer((_q, r) => { r.setHeader("content-type", "application/json"); r.end(JSON.stringify({ keys: [jwk] })); })
      .listen(0, () => resolve({ url: `http://127.0.0.1:${srv.address().port}/`, privateKey, close: () => { srv.closeAllConnections?.(); srv.close(); } }));
  });
}
export function signJwt(payload, key, kid = "k1") {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = b({ alg: "RS256", kid, typ: "JWT" }), p = b(payload);
  return `${h}.${p}.` + crypto.sign("RSA-SHA256", Buffer.from(h + "." + p), key).toString("base64url");
}

/** Avvia il server del progetto su una porta libera; restituisce l'indirizzo, il log e la funzione per fermarlo. */
export async function startServer(env = {}) {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const ai = await fakeOpenAI();
  const child = spawn("npx", ["tsx", "server/index.ts"], {
    env: { ...process.env, NODE_ENV: "development", PORT: String(port), SESSION_SECRET: "test", OPENAI_API_KEY: "sk-test", OPENAI_BASE_URL: ai.url, DATABASE_URL: "", TEST_NO_LIMITS: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true, // gruppo di processi a parte: a fine test si chiude tutto (npx, tsx e il server)
  });
  let log = "";
  child.stdout.on("data", (d) => (log += d)); child.stderr.on("data", (d) => (log += d));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(base + "/api/health"); if (r.ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
    if (i === 119) throw new Error("Il server non parte:\n" + log);
  }
  const stop = () => { try { process.kill(-child.pid, "SIGTERM"); } catch {} child.stdout.destroy(); child.stderr.destroy(); ai.close(); };
  return { base, log: () => log, stop };
}

/** Client con i cookie di sessione. */
export function client(base) {
  let ck = "";
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { "content-type": "application/json", cookie: ck }, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = r.headers.get("set-cookie"); if (sc) ck = sc.split(";")[0];
    const raw = Buffer.from(await r.arrayBuffer());
    let j = null; try { j = JSON.parse(raw.toString("utf8")); } catch { j = raw.toString("utf8"); }
    return { s: r.status, j, raw, h: r.headers };
  };
}

export const user = (email, extra = {}) => ({ email, password: "Password123!", displayName: "Test", acceptTerms: true, ageOk: true, ...extra });

/** Link di conferma dell'email preso dal log del server (in sviluppo le email non partono, finiscono nel log). */
export function verifyToken(log, email) {
  const i = log.lastIndexOf("A: " + email);
  const m = /verify-email\?token=(\S+)/.exec(log.slice(i));
  return m && decodeURIComponent(m[1]);
}
