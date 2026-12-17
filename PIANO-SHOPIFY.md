# Piano: prodotti reali con Shopify Catalog

Stato: integrazione pronta nel codice (`server/services/shopifyCatalog.ts`, `GET /api/shop/search`, sezione "Nei negozi" in Idee → Il pezzo giusto). Manca solo collegarla alle tue credenziali.

Nota: questo piano riassume i termini di Shopify letti a dicembre 2026. Non è una consulenza legale: prima del lancio commerciale fallo verificare a un legale.

## 1. Come funziona la licenza

Non c'è una "licenza" da chiedere a parte per l'uso base. Usando le API accetti la Shopify API License and Terms of Use, che concede una licenza limitata, gratuita e revocabile a usare le API per la tua app, alle condizioni della documentazione. Il catalogo va usato solo per esperienze di acquisto: mostrare prodotti a chi compra, dentro la tua app.

Serve invece un consenso scritto (di Shopify o del negozio) per:
- creare un archivio o indice permanente di prodotti;
- usare i dati del catalogo per addestrare o migliorare modelli AI;
- riprodurre parti sostanziali di schede o cataloghi (oltre ad anteprime per la scoperta dei prodotti);
- usare un checkout diverso da quello di Shopify;
- superare i limiti di richieste;
- guadagnare commissioni (programma Promoted Placements, su invito).

## 2. Regole che il codice già rispetta

| Regola di Shopify | Come la rispetta Armadio |
|---|---|
| Dati prodotto in cache max 24 h, prezzi e disponibilità max 10 min | Cache in memoria di 10 minuti, poi si richiede di nuovo |
| Foto solo accanto alla scheda del prodotto, cache max 24 h | Le foto non si scaricano: il browser le carica dal CDN di Shopify, solo nella riga del prodotto |
| Non toccare parametri di attribuzione (`shcgid`, `shclid`), link di checkout e negozio | Link restituiti così come arrivano; negozio sempre mostrato |
| Niente raccolta automatica, solo i dati minimi | Si cerca solo quando un utente apre un consiglio, 4-8 prodotti per volta |
| Niente archivio di prodotti, niente ridistribuzione | Nessun prodotto viene salvato; in wishlist vanno solo nome, negozio e link scelti dall'utente |
| Niente addestramento AI | I risultati del catalogo non vengono mai inviati all'AI |
| Limiti di richieste | Massimo 4 al secondo dal server e 30 al minuto per utente |

## 3. Passi per attivarla

1. Crea un account Shopify Partner e accetta il Partner Program Agreement.
2. In Dev Dashboard (https://dev.shopify.com/dashboard) apri **Catalogs** e crea una chiave API ("Get an API key"): ottieni client ID e client secret.
3. Facoltativo: crea un catalogo salvato (per esempio solo Italia, solo moda) e copia il suo URL MCP.
4. Pubblica il tuo profilo agente UCP su un URL pubblico del tuo dominio (in sviluppo si può usare quello di esempio di Shopify).
5. Inserisci nel file `.env`: `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, eventualmente `SHOPIFY_CATALOG_URL` e `SHOPIFY_AGENT_PROFILE_URL`.
6. Riavvia l'app: in Idee, aprendo un consiglio, compare "Nei negozi".

## 4. Guadagno: Promoted Placements

- Requisiti: un'integrazione Global Catalog già attiva e accesso alla Dev Dashboard della tua organizzazione.
- Accesso su invito durante la Developer Preview: ci si iscrive alla lista d'attesa con l'ID organizzazione.
- Commissione base 0,3% sugli acquisti attribuiti (tassi più alti solo con Shop Campaigns, oggi negli USA).
- Pagamento tramite il metodo di payout Shopify Partner (Hyperwallet).
- Quando attivi le commissioni: aggiungi nell'app una dicitura chiara sui link affiliati (regole italiane e UE sulla pubblicità) e aggiorna termini e privacy.

## 5. Prima del lancio

- Privacy policy: già aggiornata con Shopify, Open-Meteo e OpenAI. Rivedila con un legale.
- Spostare le foto dei capi degli utenti su uno storage di file (S3 o simili) quando gli utenti crescono.
- Monitorare i limiti: se servono più richieste, chiederle a Shopify dal Partner Help Center.
- Ricontrollare periodicamente le pagine dei termini: Shopify può cambiare API e regole.

Fonti: https://shopify.dev/docs/agents/catalog · https://www.shopify.com/legal/api-terms · https://shopify.dev/docs/agents/catalog/promoted-placement
