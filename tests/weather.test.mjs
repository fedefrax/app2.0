// Meteo: il nome del paese o della città arriva insieme alle previsioni (con un finto MET Norway).
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { startServer, client, user } from "./helpers.mjs";

test("meteo con il nome del luogo", async () => {
  const met = http.createServer((_q, r) => {
    r.setHeader("content-type", "application/json");
    r.end(JSON.stringify({ properties: { timeseries: [{ time: new Date().toISOString(), data: { instant: { details: { air_temperature: 6 } }, next_1_hours: { summary: { symbol_code: "cloudy" }, details: {} } } }] } }));
  });
  await new Promise((ok) => met.listen(0, ok));
  const s = await startServer({ WEATHER_API_BASE: `http://127.0.0.1:${met.address().port}`, SIGNUP_CODE: "" });
  try {
    const A = client(s.base);
    assert.equal((await A("POST", "/api/auth/register", user("meteo@example.com"))).s, 201);
    const at = async (lat, lon) => { const r = await A("GET", `/api/weather?lat=${lat}&lon=${lon}`); assert.equal(r.s, 200); return r.j; };
    const mi = await at(45.464, 9.19);
    assert.equal(mi.place, "Milano"); assert.equal(mi.temp, 6);
    assert.equal((await at(43.32, 11.33)).place, "Siena");
    assert.equal((await at(41.833, 12.471)).place, "Roma", "la città, non il quartiere");
    assert.equal((await at(0, -30)).place, null, "in mezzo al mare nessun nome");
  } finally { s.stop(); met.closeAllConnections?.(); met.close(); }
});
