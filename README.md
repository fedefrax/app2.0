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
Senza le chiavi Shopify la sezione "Nei negozi" non compare (restano i link di ricerca su eBay).

## Variabili d'ambiente

| Variabile | A cosa serve |
|---|---|
| `DATABASE_URL` | Connessione a PostgreSQL |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Stylist, riconoscimento dei capi dalla foto, consulente, assistente. Modello predefinito: `gpt-6-luna` |
| `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET` | Chiave del catalogo Shopify (Dev Dashboard > Catalogs) |
| `SHOPIFY_CATALOG_URL` | URL MCP del catalogo (predefinito: Global Catalog) |
| `SHOPIFY_AGENT_PROFILE_URL` | URL pubblico del profilo agente UCP |
| `SESSION_SECRET` | Chiave per i cookie di accesso (obbligatoria in produzione) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email di recupero password |
| `APP_URL` | Indirizzo pubblico dell'app, per i link nelle email |
| `AI_DAILY_LIMIT` | Richieste AI per utente al giorno (predefinito 20) |
| `AI_DAILY_LIMIT_PREMIUM` | Richieste AI al giorno con il Premium, solo contro gli abusi (predefinito 60) |
| `STYLIST_FREE_MONTHLY` | Creazioni dello Stylist AI al mese senza Premium (predefinito 5) |
| `STYLIST_PREMIUM_DAILY` | Creazioni dello Stylist AI al giorno con il Premium (predefinito 20) |
| `AI_FREE_MONTHLY` | Richieste AI al mese senza Premium (predefinito 300, oltre alle 20 al giorno) |
| `ASSIST_FREE_MONTHLY` | Domande a Filo al mese senza Premium (predefinito 100, oltre alle 30 al giorno per tutti) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Pagamenti del Premium con Stripe |
| `STRIPE_PRICE_MONTH`, `STRIPE_PRICE_YEAR` | Id dei due prezzi creati in Stripe (`price_…`) |
| `STRIPE_TRIAL_DAYS` | Giorni di prova gratuita al primo abbonamento (predefinito 7, `0` = niente prova) |
| `ADMIN_EMAILS` | Email dei soci che vedono il pannello Incassi, separate da virgola |
| `PREMIUM_EMAILS` | Email con Premium gratuito (prove, collaboratori) |
| `FIXED_COSTS_MONTHLY`, `AI_COST_PER_CALL`, `VAT_RATE`, `PARTNERS` | Stime per il conto del pannello Incassi (predefiniti 53 €, 0,002 €, 0,22, 2) |
| `VIDEO_MONTHLY_LIMIT` | Video con più capi riconosciuti dall'AI, per utente al mese (predefinito 3) |
| `PORT` | Porta del server (predefinita 5000) |

Il meteo usa le previsioni del MET Norway (istituto meteorologico norvegese: gratuite anche per uso commerciale, licenza CC BY 4.0, fonte citata nella scheda Meteo dell'app). La ricerca della città usa un elenco locale di circa 139.000 città con i nomi in italiano (dati GeoNames, CC BY 4.0) in `server/data/cities-it.tsv.gz`, senza servizi esterni; si rigenera con `node scripts/build-cities.mjs`. Facoltativo: `WEATHER_CONTACT` (email o sito da mettere nello User-Agent, come chiede il MET; altrimenti si usa `APP_URL`).

## Premium e pagamenti (Stripe)

1. Su Stripe (prima in **modalità test**) crea un prodotto "Armadio Premium" con due prezzi ricorrenti, IVA inclusa: 6,99 € al mese e 49,99 € all'anno. Copia i due id `price_…` in `STRIPE_PRICE_MONTH` e `STRIPE_PRICE_YEAR`.
2. Copia la chiave segreta in `STRIPE_SECRET_KEY` (solo nel file `.env`, mai nel codice).
3. In Stripe > Sviluppatori > Webhook aggiungi l'indirizzo `https://tuodominio.it/api/stripe/webhook` con gli eventi `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`. Copia il segreto `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
4. Attiva il **portale clienti** di Stripe (Impostazioni > Fatturazione > Portale clienti): da lì gli utenti cambiano carta o disdicono.
5. Metti le vostre email in `ADMIN_EMAILS` per vedere Tu > Incassi.

Come funziona: l'app apre la pagina di pagamento di Stripe; al ritorno il server verifica il pagamento e attiva il Premium; il webhook tiene aggiornato lo stato (rinnovi, disdette, pagamenti non riusciti). Lo stato è nel documento protetto `sys_sub`, che l'app non può scrivere. Il server blocca davvero armocromia, consulente e consigli AI senza Premium, conta le creazioni gratuite dello Stylist (5 al mese) e, se un utente elimina l'account, chiude subito il suo abbonamento.

In locale, per provare il webhook: `stripe listen --forward-to localhost:5000/api/stripe/webhook` (Stripe CLI).

## Comandi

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

## Prodotti dei negozi (Shopify Catalog)

`GET /api/shop/search?q=…&cond=any|new|secondhand` interroga il Global Catalog dal server (`server/services/shopifyCatalog.ts`). Regole rispettate:

- risultati in cache al massimo 10 minuti (limite per prezzi e disponibilità);
- foto **mai scaricate né salvate**: il browser le carica dal CDN di Shopify, solo accanto al loro prodotto;
- link al prodotto e parametri di attribuzione invariati;
- nessun archivio di prodotti e nessuna raccolta automatica: si cerca solo quando un utente apre un consiglio.

## Account e sicurezza

- Registrazione e accesso con email e password (`server/auth.ts`), password cifrate con scrypt, sessioni nel database.
- Tutte le API tranne `/api/auth/*` e `/api/health` richiedono l'accesso; ogni utente vede solo i propri dati.
- Limiti: 10 tentativi di accesso ogni 15 minuti per IP; AI per utente (al giorno e al minuto); ricerche nei negozi 30 al minuto per utente.
- GDPR: dal profilo si scaricano i propri dati e si elimina l'account con tutti i dati.

## Struttura

- `client/src/armadio/` – l'app (app.js, armadio.css) montata da `ArmadioApp.tsx`
- `client/src/pages/` – accesso, reimpostazione password, privacy e termini
- `server/routes.ts` – API; `server/services/` – AI, meteo, Shopify, email
- `shared/schema.ts` – schema del database; `shared/wardrobe.ts` – vocabolario dei capi
- `shared/assistant.ts` – guida di Filo; `shared/taste.ts` – domande di stile; `shared/makeup.ts` – trucchi; `shared/ready.ts` – "Tutto pronto"; `shared/sell.ts` – "Vendilo"
- `client/src/armadio/frames.js` – fotogrammi dai video
