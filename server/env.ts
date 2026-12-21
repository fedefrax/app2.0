// Carica le variabili dal file .env (se esiste) prima di tutto il resto.
// Richiede Node.js 20.12 o successivo.
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Su Render l'indirizzo pubblico del servizio arriva da solo: lo usiamo se APP_URL non è impostata.
if (!process.env.APP_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.APP_URL = process.env.RENDER_EXTERNAL_URL;
}
