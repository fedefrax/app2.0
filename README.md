# Armadio

App per il guardaroba: catalogo dei capi con foto, outfit del giorno in base al meteo, agenda, statistiche (costo per utilizzo, palette, capi dimenticati), obiettivi ("usa di più, compra meno"), wishlist con foto, valigia, stylist e consulente AI.

Funzioni principali aggiunte il 16 dicembre 2026:

- **Filo**, l'assistente che spiega l'app (il nome si può cambiare): guida senza AI, domande libere con l'AI
- **Domande di stile** al primo accesso, usate negli abbinamenti e dall'AI
- **Trucchi**: beauty case, scadenze, trucco abbinato agli outfit
- **Più capi insieme** da un video o da più foto
- **Tutto pronto per…**: controlli, orari e promemoria per gli eventi in agenda
- **Idee – Il pezzo giusto**: capi da aggiungere scelti con regole nostre, senza AI, con ricerca su eBay
- **Vendilo**: prepara l'annuncio di un capo per eBay e tiene il conto degli incassi

Il Premium per ora ha solo le etichette: blocchi e pagamenti sono da costruire. Decisioni e prossimi passi sono in `DA-FARE.md`.

**Tecnologie:** frontend Vite + React (accesso e pagine legali) con l'app in un modulo JavaScript (`client/src/armadio/`); backend Express + Drizzle ORM + PostgreSQL.

## Avvio in locale

Serve **Node.js 20.12 o successivo**.

```bash
npm install
cp .env.example .env      # poi compila i valori in .env
npm run db:push           # crea le tabelle (la prima volta e dopo modifiche allo schema)
npm run dev               # avvia l'app su http://localhost:5000
```

Senza `DATABASE_URL` l'app parte comunque, ma usa un archivio in memoria che si svuota a ogni riavvio.
Senza `OPENAI_API_KEY` le funzioni AI si nascondono e restano gli abbinamenti automatici.

## Variabili d'ambiente

| Variabile | A cosa serve |
|---|---|
| `DATABASE_URL` | Connessione a PostgreSQL |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Stylist, riconoscimento dei capi dalla foto, consulente, assistente. Modello predefinito: `gpt-6-luna` |
| `SESSION_SECRET` | Chiave per i cookie di accesso (obbligatoria in produzione) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email di recupero password |
| `APP_URL` | Indirizzo pubblico dell'app, per i link nelle email |
| `AI_DAILY_LIMIT` | Richieste AI per utente al giorno (predefinito 20) |
| `AI_DAILY_LIMIT_PREMIUM` | Richieste AI al giorno con il Premium, solo contro gli abusi (predefinito 60) |
| `STYLIST_FREE_MONTHLY` | Creazioni dello Stylist AI al mese senza Premium (predefinito 5) |
| `STYLIST_PREMIUM_DAILY` | Creazioni dello Stylist AI al giorno con il Premium (predefinito 30) |
- `WEEKPLAN_DAILY` (predefinito 5): quante volte al giorno chi ha il Premium può far pianificare la settimana all'AI
| `AI_FREE_MONTHLY` | Richieste AI al mese senza Premium (predefinito 300, oltre alle 20 al giorno) |
| `ASSIST_FREE_MONTHLY` | Domande a Filo al mese senza Premium (predefinito 100, oltre alle 30 al giorno per tutti) |
| `PRICE_MONTH_EUR`, `PRICE_YEAR_EUR` | Prezzi mostrati nella pagina Premium (predefiniti 6,99 € e 49,99 €) |
| `TRIAL_DAYS` | Giorni di prova gratuita al primo abbonamento (predefinito 7, `0` = niente prova) |
| `ADMIN_EMAILS` | Email dei soci che vedono il pannello Incassi, separate da virgola |
| `PREMIUM_EMAILS` | Email con Premium gratuito (prove, collaboratori) |
| `PREMIUM_TEST_UNTIL` | Fase di test: Premium gratis per tutti fino a questa data (AAAA-MM-GG), poi si spegne da solo. Da togliere prima del lancio |
| `ADMOB_SSV`, `ADMOB_REWARDED_ID` | Video con ricompensa per lo Stylist AI: `on` accende la verifica dei video di AdMob; id dell'unità pubblicitaria |
| `ADS_DAILY_LIMIT`, `ADS_MIN_ACCOUNT_DAYS` | Video con ricompensa al giorno per persona (predefinito 3) e giorni dall'iscrizione prima di vederli (predefinito 3) |
| `ADS_DEV_REWARDS` | Solo prove in locale: `1` fa dare la ricompensa a un finto video (ignorato in produzione) |
| `FIXED_COSTS_MONTHLY`, `AI_COST_PER_CALL`, `VAT_RATE`, `STORE_FEE_RATE`, `PARTNERS` | Stime per il conto del pannello Incassi (predefiniti 53 €, 0,002 €, 0,22, 0,15, 2) |
| `VIDEO_MONTHLY_LIMIT` | Video con più capi riconosciuti dall'AI, per utente al mese (predefinito 3) |
| `VIDEO_MONTHLY_PREMIUM` | Video con più capi al mese con il Premium (predefinito 15) |
| `GOOGLE_CLIENT_IDS`, `GOOGLE_WEB_CLIENT_ID` | Accedi con Google: id cliente OAuth (web, iOS, Android) separati da virgola; quello web per il sito. Senza, il pulsante non compare |
| `APPLE_CLIENT_IDS`, `APPLE_WEB_CLIENT_ID` | Accedi con Apple: bundle id dell'app ed eventuale Services ID per il sito. Senza, il pulsante non compare |
| `STATS_SECRET` | Chiave per i codici pseudonimi delle statistiche d'uso (se vuota si usa `SESSION_SECRET`) |
| `FEEDBACK_EMAIL` | Indirizzo che riceve i messaggi di "Scrivici" (serve anche Resend) |
| `APP_STORE_ID`, `PLAY_PACKAGE` | Pagine dell'app negli store per il pulsante "Lascia una recensione" |
| `PORT` | Porta del server (predefinita 5000) |

Il meteo usa le previsioni del MET Norway (istituto meteorologico norvegese: gratuite anche per uso commerciale, licenza CC BY 4.0, fonte citata nella scheda Meteo dell'app). La ricerca della città usa un elenco locale di circa 139.000 città con i nomi in italiano (dati GeoNames, CC BY 4.0) in `server/data/cities-it.tsv.gz`, senza servizi esterni; si rigenera con `node scripts/build-cities.mjs`. Facoltativo: `WEATHER_CONTACT` (email o sito da mettere nello User-Agent, come chiede il MET; altrimenti si usa `APP_URL`).

## Premium e pagamenti

L'app sarà solo su App Store e Google Play: il Premium (6,99 € al mese o 49,99 € all'anno, IVA inclusa) si comprerà dentro l'app con il sistema di pagamento di Apple e Google, collegato tramite RevenueCat (da fare: vedi `DA-FARE.md`). Finché non è collegato, il pulsante di acquisto non è attivo e il Premium vale solo con il giorno in regalo del livello 4 o per le email in `PREMIUM_EMAILS`.

- Lo stato dell'abbonamento è nel documento protetto `sys_sub`, che l'app non può scrivere: lo aggiornerà il collegamento con gli store.
- Il server blocca davvero armocromia, consulente e consigli AI senza Premium e conta le creazioni gratuite dello Stylist (5 al mese).
- Gli abbonamenti si gestiscono e si disdicono dalle impostazioni dell'account Apple o Google ("Gestisci o disdici" apre quella pagina). Eliminare l'account nell'app non disdice l'abbonamento dello store.
- Metti le vostre email in `ADMIN_EMAILS` per vedere Tu > Incassi.

## Comandi

- `npm test` – test automatici delle API (account, documenti, pareri, verifica email, accesso Apple/Google, avvisi, traduzioni). Partono anche su GitHub a ogni modifica (.github/workflows/controlli.yml)

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Avvia l'app in sviluppo |
| `npm run build` | Prepara la versione di produzione in `dist/` |
| `npm start` | Avvia la versione di produzione |
| `npm run check` | Controllo dei tipi TypeScript |
| `npm run db:push` | Allinea le tabelle del database a `shared/schema.ts` |

## Come sono salvati i dati

Ogni utente ha i suoi documenti nella tabella `user_docs` (un JSON per chiave): `profile`, i capi (`i_…`), gli outfit (`o_…`), l'agenda (`p_AAAA-MM-GG`), la wishlist (`w_…`), i viaggi (`t_…`), gli obiettivi (`g_…`) e i trucchi (`b_…`). I documenti `sys_…` (punti, premi, conteggio video) li scrive solo il server. API: `GET /api/docs`, `PUT /api/docs/:key`, `DELETE /api/docs/:key`, `DELETE /api/docs`.

**Foto (dal 17 dicembre 2026):** le foto non stanno più dentro i documenti. Quando un documento arriva al server, `server/images.ts` toglie le foto in base64, le salva una volta sola nella tabella `user_blobs` (per contenuto, quindi senza doppioni) e al loro posto mette l'indirizzo `/api/img/<hash>.<estensione>`. Il telefono scarica ogni foto una volta e la tiene in cache per sempre, perché il contenuto di un indirizzo non cambia mai: aprire l'app scarica solo pochi KB di dati invece di tutto l'armadio. Le foto si vedono solo con il proprio account; quelle che nessun documento usa più vengono cancellate da sole. I documenti salvati prima del cambio vengono convertiti da soli alla prima apertura. L'esportazione dei dati rimette le foto dentro il file.

Dopo l'aggiornamento serve creare la nuova tabella: `npm run db:push`.

Più avanti, con molti utenti, le foto si possono spostare su uno spazio per file (S3, Cloudflare R2) cambiando solo `putBlob`/`getBlob` dello storage.

## Account e sicurezza

- Registrazione e accesso con email e password (`server/auth.ts`), password cifrate con scrypt, sessioni nel database.
- Accedi con Apple / con Google (`server/social.ts`): il server controlla la firma del token con le chiavi pubbliche di Apple e Google, il destinatario, l'emittente e la scadenza. Un account creato con email e password non si collega da solo a un accesso Apple/Google con la stessa email (si entra con la password). Gli account senza password si eliminano con una conferma.
- Lingue: italiano e inglese (`client/src/armadio/i18n-core.js` traduce l'interfaccia con `en.json`; per rigenerare l'elenco dei testi: `node scripts/i18n/extract.cjs`).
- Verifica dell'email ed età minima (`server/verify.ts`); notifiche locali sul telefono (in `app.js`, sezione "notifiche").
- "Chiedi un parere a un'amica o a un amico" (`server/ask.ts`): link casuale con pagina pubblica `/a/<codice>` (con CSP rigida, senza indicizzazione), risposte anonime con limiti per IP, scadenza 7 giorni, cancellazione dopo 30 giorni e con l'account.
- Statistiche d'uso pseudonime, segnalazione degli errori e messaggi "Scrivici" (`server/insights.ts`), letti dai soci in Tu › Uso dell'app. Niente servizi esterni; statistiche ed errori si cancellano dopo 13 mesi.
- Tutte le API tranne `/api/auth/*` e `/api/health` richiedono l'accesso; ogni utente vede solo i propri dati.
- Limiti: 10 tentativi di accesso ogni 15 minuti per IP; AI per utente (al giorno e al minuto); video con ricompensa al massimo 3 al giorno.
- GDPR: dal profilo si scaricano i propri dati e si elimina l'account con tutti i dati.

## Struttura

- `client/src/armadio/` – l'app (app.js, armadio.css) montata da `ArmadioApp.tsx`
- `client/src/pages/` – accesso, reimpostazione password, privacy e termini
- `server/routes.ts` – API; `server/services/` – AI, meteo, email
- `shared/schema.ts` – schema del database; `shared/wardrobe.ts` – vocabolario dei capi
- `shared/assistant.ts` – guida di Filo; `shared/taste.ts` – domande di stile; `shared/makeup.ts` – trucchi; `shared/ready.ts` – "Tutto pronto"; `shared/sell.ts` – "Vendilo"
- `client/src/armadio/frames.js` – fotogrammi dai video
