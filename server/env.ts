// Carica le variabili dal file .env (se esiste) prima di tutto il resto.
// Richiede Node.js 20.12 o successivo.
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}
