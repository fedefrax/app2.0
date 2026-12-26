# Da fare più avanti

Elenco delle idee decise ma rimandate. Aggiornato il 26 dicembre 2026.

## Prima del lancio pubblico
- Togliere `PREMIUM_TEST_UNTIL` da Render (Premium gratis per tutti i tester) e riattivare la verifica delle email (togliere `SKIP_EMAIL_VERIFY`).

## 000. Nome e logo (deciso il 26 dicembre 2026: "Dressami")
Il nome scelto è **Dressami** ("dress" + "-ami" = "vestimi"; in inglese suona come "dress me"). L'app per ora si chiama ancora "Armadio": il cambio di nome si fa dopo i passi qui sotto.

Controlli fatti il 26 dicembre 2026:
- App Store (Italia e USA) e Google Play: nessuna app con questo nome.
- Banca dati mondiale dei marchi (WIPO, 90 uffici, Italia e UE compresi): nessun marchio "Dressami". Simili da far vedere al consulente: **DRESSADÌ** (marchio italiano registrato, classi 18, 25, 35) e "DressMi" (Brasile, classe 35, chiuso).
- Domini: **dressami.it è già registrato** (28 novembre 2026, da una persona privata, sito non attivo); **dressami.app libero**; dressami.com da verificare a mano (il sito whois chiede il controllo anti-robot).

Nomi scartati e perché:
- **Outfitta**: esiste già un'app italiana uguale ("Outfitta: Armadio e Outfit AI", armocromia e stylist AI, rinominata da ClosetIQ il 17 dicembre 2026).
- **Outfitto, Outfitella, Outfitino**: troppo vicini a Outfitta. **DressMe**: decine di app con questo nome. **Closetto, Orlo, Indosso, Trama, Styletto**: già usati da app per l'armadio. **Stoffa, Asola, Polsino, Sartina, Guardami, Stilina**: marchi già registrati.
- Riserva: **Mimetto** ("cosa mi metto?"; .it e .app liberi; simile: marchio MIMETTI, classi 18, 25, 35).

Da fare:
- [ ] Comprare **dressami.app** (e dressami.com se libero)
- [ ] Parere di un consulente in proprietà industriale (DRESSADÌ), poi deposito del marchio: italiano UIBM classi 9 e 42 (175 € di tasse), estendibile all'UE entro 6 mesi con la stessa priorità (EUIPO: 850 € + 50 € per la seconda classe)
- [ ] Scegliere il logo nella tavola "Loghi Outfitta" (https://claude.ai/artifact/Bco64J6BQvZ7ALpssWywrn). Consigliato: **"Dressami, nato dall'app"** (gruccia e scintilla dell'app dentro un riquadro morbido, nome in Instrument Serif, colore che segue il tema). Niente cuori nei loghi.
- [ ] Preparare icone per App Store e Google Play, schermata di avvio, immagine per i social
- [ ] Cambiare il nome nell'app: schermate, Filo, email, Privacy e Termini, `legal.ts`, nome sugli store, prototipo

Concorrenza (26 dicembre 2026): alta nel mondo (circa 8 su 10: Whering, Acloset, Indyx, Stylebook, Cladwell, tante app "AI stylist"), più bassa in italiano (circa 6 su 10: Outfitta, Velara, MiModa). Punti di forza: italiano curato, armocromia, privacy (scontorno sul telefono, dati non venduti), settimana con l'AI, video, valigia, obiettivi, Filo.

Idee per migliorare l'armocromia (proposte il 26 dicembre 2026, da decidere): prova dei drappi sul selfie; test gratis con dettagli Premium; "È nei miei colori?" con la fotocamera in negozio; colori della palette che mancano nell'armadio (senza link a negozi); trucco, capelli e gioielli collegati al Beauty case; abbinamenti di colore; palette da condividere; analisi più precisa con le due stagioni più probabili.

## 00. Intestazione dell'app (deciso il 20 dicembre 2026: per ora a una sola persona)
- [ ] Scegliere chi dei due intesta l'app (account Apple e Google, titolare in Privacy e Termini)
- [ ] Accordo scritto tra i due soci (meglio con un avvocato): divisione degli utili e come si versano, codice e marchio "Armadio" di tutti e due, chi decide cosa, cosa succede se uno esce, passaggio a una società più avanti
- [ ] Commercialista: partita IVA (probabilmente regime forfettario) e come versare legalmente la quota all'altro socio
- [ ] Contatti "di lavoro" da usare ovunque, perché negli store dell'UE saranno pubblici (Digital Services Act): telefono dedicato, email sul dominio dell'app, indirizzo (per Apple va bene una casella postale; per Google serve un indirizzo vero: valutare una domiciliazione)
- [ ] Inserire nome, indirizzo ed email in `client/src/lib/legal.ts` (Privacy e Termini)
- [ ] Apple Developer Program come persona (99 $ l'anno, senza D-U-N-S); Google Play Console personale (25 $ una volta)
- [ ] Google Play, account personale: prima della pubblicazione prova chiusa con almeno 12 tester per 14 giorni di fila (meglio 15–20 tester). Farla coincidere con la settimana di prova del punto 0, allungata a 14 giorni
- [ ] Più avanti, quando le entrate lo giustificano: SRL semplificata, D-U-N-S, account da organizzazione e trasferimento delle app (si tengono utenti e recensioni)

## 0. Prima del lancio: una settimana di prova dell'app completa

Quando l'app sarà finita (sul server vero e impacchettata per iPhone e Android), usarla per **7 giorni** come la userebbe un cliente, prima di pubblicarla. Meglio in 3–5 persone, con telefoni diversi (iPhone e Android, vecchi e nuovi). Ogni problema si segna con: giorno, telefono, cosa si stava facendo, cosa è successo, schermata.

**Giorno 1: inizio**
- [ ] Registrazione, accesso, uscita, password dimenticata (arriva l'email?)
- [ ] Primi passi e primi capi: foto, rimozione dello sfondo, riconoscimento con l'IA, video con più capi
- [ ] Le foto si vedono anche chiudendo e riaprendo l'app, e su un secondo telefono con lo stesso account

**Giorni 2–3: uso di tutti i giorni**
- [ ] Oggi: meteo della propria città, Dress me, Stylist AI (5 creazioni gratuite al mese), "Indossato"
- [ ] Outfit, agenda, valigia, bucato, wishlist, trucchi, statistiche
- [ ] Obiettivi, punti e livelli: i punti arrivano davvero dopo i tempi previsti

**Giorni 4–5: Premium e pagamenti (in modalità di prova degli store)**
- [ ] Acquisto mensile e annuale, prova gratuita, rinnovo, disdetta, ripristino degli acquisti
- [ ] Le funzioni Premium si sbloccano subito e si bloccano alla scadenza (armocromia, temi, icone, consulente)
- [ ] Il giorno di Premium del livello 4
- [ ] Il pannello Incassi mostra abbonati, incassi e costi giusti

**Giorno 6: casi difficili**
- [ ] Senza internet o con rete lenta, in metro o in aereo
- [ ] Armadio grande (200 capi o più): velocità di apertura e di scorrimento
- [ ] Testo grande, modalità scura, riduci animazioni
- [ ] Elimina account ed esporta i dati

**Giorno 7: bilancio**
- [ ] Controllare i costi reali della settimana (OpenAI, Render) contro il piano dei conti
- [ ] Controllare gli errori nei log del server
- [ ] Decidere cosa sistemare prima del lancio e cosa dopo; se si cambia molto, rifare la prova sui punti toccati


## 1. Abbonamento Premium

**Stato (17 dicembre 2026):** pagina Premium, blocchi e pannello Incassi pronti; l'acquisto arriverà con l'app negli store (RevenueCat). Stripe tolto del tutto il 17 dicembre 2026.

**Fatto:**
- Prezzi: 6,99 € al mese o 49,99 € all'anno (IVA inclusa; alzati il 17 dicembre 2026 da 4,99 € e 34,99 € dopo il confronto con i concorrenti), 7 giorni di prova al primo abbonamento. Conti nel foglio "Armadio – Piano dei conti" (foglio Prezzi per il confronto): a ogni abbonato restano circa 3,92 € al mese; servono circa 336 utenti attivi (con il 4% di paganti e la pubblicità con ricompensa) per coprire circa 53 € di costi fissi. Creare questi prezzi in App Store Connect e Google Play Console. Dopo il lancio provare due prezzi con RevenueCat per 4–6 settimane.
- Server (`server/billing.ts`): stato del Premium dal documento protetto `sys_sub` (lo scriverà il collegamento con gli store). Il Premium vale anche durante il giorno in regalo del livello 4 e per le email in `PREMIUM_EMAILS`.
- Blocchi veri sul server: armocromia, consulente e consigli AI solo Premium; Stylist AI senza Premium 5 creazioni al mese (`STYLIST_FREE_MONTHLY`, deciso il 17 dicembre), senza armocromia e trucchi; limite AI giornaliero 20 gratis / 60 Premium.
- App: pagina Premium (piani, confronto Gratis/Premium, stato e disdetta), lucchetto sull'armocromia (la stagione salvata resta e torna con il Premium), tema "La mia armocromia", icone Vetro e Pixel e consulente portano alla pagina Premium; le etichette Premium sono cliccabili.
- "Gestisci o disdici" apre la pagina degli abbonamenti di Apple o Google. Eliminare l'account non disdice l'abbonamento dello store: scriverlo nella pagina di eliminazione quando arriva RevenueCat.
- Pannello **Incassi** (Tu > Incassi, solo per `ADMIN_EMAILS`): abbonati, incassato, IVA, commissioni degli store (stima, `STORE_FEE_RATE`), costo IA, costi fissi, utile e quota per socio, ultimi 6 mesi, ultimi pagamenti.
- Anteprima: nessun pagamento, il Premium si prova con un interruttore.

**Camerino virtuale (manichino con la foto dell'utente): costruito e poi tolto il 17 dicembre 2026, da riprendere più avanti.** Il codice del server è pronto ma spento (`server/tryon.ts`, servizio FASHN `tryon-max`, circa 0,075 $ a prova, 15 prove al mese con il Premium, foto e prove in documenti protetti con consenso). Quando si riprende:
- [ ] Rimettere l'interfaccia (fascia in Armadio, "Provalo su di me" su capi e outfit) e registrare le rotte nel server
- [ ] Prova di qualità con foto vere (confrontare FASHN e Google/Gemini) e scelta del fornitore, meglio con server in Europa: FASHN conserva i registri delle richieste senza un modo automatico per cancellarli
- [ ] Aggiornare di nuovo la pagina Privacy e il piano dei conti (con 8 prove al mese il margine per abbonato scende di circa 0,5 €)

**Foto fuori dai documenti (fatto il 17 dicembre 2026):** prima ogni apertura dell'app riscaricava tutto l'armadio con le foto (circa 6 MB per utente: con 10.000 utenti al giorno circa 1.800 GB al mese di traffico, circa 270 $ al mese su Render). Ora le foto stanno nella tabella `user_blobs` e si scaricano una volta sola. Il pannello Incassi mostra lo spazio usato dalle foto.
- [ ] Dopo l'aggiornamento sul server: `npm run db:push` (nuova tabella `user_blobs`)
- [ ] Con l'app impacchettata (Capacitor) l'app e il server avranno indirizzi diversi: controllare cookie e accesso alle foto (CORS)
- [x] Meteo gratuito (17 dicembre 2026): previsioni dal MET Norway (gratis anche per uso commerciale, CC BY 4.0, fonte citata nella scheda Meteo) e ricerca città su un elenco locale GeoNames con i nomi in italiano. Open-Meteo non si usa più (il suo piano gratuito non vale per app con abbonamenti). Dati meteo tenuti in memoria almeno 3 ore, come chiede il MET.
- [ ] Provare il meteo sul server vero (da qui il MET non era raggiungibile: provato con dati di esempio nel formato ufficiale) e mettere `WEATHER_CONTACT` nel `.env`

**Tetti contro gli usi estremi (17 dicembre 2026):** senza Premium al massimo 300 richieste AI al mese (oltre alle 20 al giorno) e 100 domande a Filo al mese; con il Premium al massimo 30 outfit dello Stylist al giorno. Contati dal server. Con questi tetti, anche usando tutto al massimo, un abbonato costa circa 2,70 € al mese di IA, meno dei circa 2,84 € netti che lascia (foglio "Costi per utenti" del piano dei conti).

**Costi dell'IA (17 dicembre 2026):** la richiesta dello Stylist è riordinata per la cache di OpenAI (prima regole e formato, poi l'armadio, in fondo la richiesta del giorno): le richieste ravvicinate, come "Cambia", pagano la parte iniziale il 90% in meno.
- [ ] Con la chiave di OpenAI: provare lo Stylist con il ragionamento breve (`fast`), che accorcia la risposta (la parte più cara) e lo rende più veloce; tenerlo solo se gli outfit restano curati

**Decisione del 17 dicembre 2026:** l'app sarà **solo su App Store e Google Play**, non sul web. Gli abbonamenti dentro l'app passano da Apple e Google (commissione 15%; IVA e imposte le gestiscono gli store). Il codice di Stripe è stato tolto (decisione del 17 dicembre 2026).

**Da fare quando si riparte:**
- [ ] Impacchettare l'app per iOS e Android con Capacitor (tiene il codice attuale)
- [ ] Collegare RevenueCat (plugin ufficiale per Capacitor; gratis fino a 2.500 $ di incassi al mese, poi 1%): acquisto e ripristino nella pagina Premium, webhook di RevenueCat al server che aggiorna `sys_sub`, pannello Incassi con i dati degli store
- [ ] Creare gli abbonamenti in App Store Connect e Google Play Console; iscriversi al Small Business Program di Apple
- [ ] Piano dei conti già aggiornato: 100% dei pagamenti dagli store, margine 3,92 € per abbonato al mese, pareggio a circa 336 utenti attivi

**Da fare (resta valido):**
- [ ] Con un consulente: diritto di recesso di 14 giorni per i contenuti digitali (per gli acquisti negli store valgono le regole di Apple e Google), termini d'uso e privacy aggiornati, fatture/corrispettivi e regime IVA (OSS per i clienti UE)
- [ ] Pubblicità e video premio per lo Stylist gratuito (oggi 5 creazioni al mese): vedi il piano al punto 10
- [ ] Beauty automatico in valigia: ancora senza lucchetto
- [ ] Limite di capi (es. 100) e statistiche avanzate nel Premium: da decidere

### Cosa resta gratis
- Armadio con un limite generoso (es. 100 capi), categorie personalizzate, etichette, note, filtri, bucato
- Crea outfit a righe, Dress me, meteo, scelta della stagione, agenda
- Rimozione dello sfondo sul dispositivo con l'AI (Silueta, licenza Apache 2.0) e ritocco a mano; il vecchio script con remove.bg è stato tolto
- Modalità chiara / scura / automatica (già fatta)

### Cosa va nel Premium
- **Temi d'accento** curati (Argilla è il tema base gratuito, Oro è il premio del livello 5; Cipria, Notte e Lavanda sono stati tolti)
- **Icone Vetro e Pixel** (per tutti restano le Morbide)
- **Tema della mia armocromia**: l'app si colora con la palette della stagione dell'utente
- **Stylist AI** (deciso il 16 dicembre 2026, da costruire insieme a pagamenti e pubblicità):
  - gratis (sostituito il 17 dicembre 2026 da 5 creazioni al mese, senza video): 1 creazione al giorno, poi 2 in più per ogni video pubblicitario visto fino in fondo, massimo 2 video al giorno (quindi al massimo 5 creazioni al giorno)
  - il video parte solo se lo sceglie l'utente; se il video non è disponibile o viene interrotto, le 2 creazioni non si sbloccano
  - finite le creazioni, proporre Dress me (gratis, senza AI); dopo il secondo video, invito al Premium
  - Premium: senza video e senza pubblicità, con un limite giornaliero alto contro gli abusi; trucco e armocromia solo qui
  - i contatori vanno tenuti dal server; i video premio di solito richiedono l'app negli store
  - da controllare dopo 2 mesi: se gli abbonati sono meno di 2 su 100, scendere a 1 creazione per video
- Consigli con l'AI in "Il pezzo giusto" (più avanti)
- **Armocromia**: si scopre solo con il selfie e l'AI (il test a domande gratuito è stato tolto). Deciso: **tutta l'armocromia è Premium**, anche "Conosco già la mia stagione" (scelta manuale). Chi non ha il Premium vede solo la presentazione con il lucchetto: niente stagione, palette, consigli, analisi dell'armadio, tema "La mia armocromia" né uso dei colori negli abbinamenti e nello Stylist. Oggi le etichette Premium sono solo segnali: il blocco vero va costruito insieme ai pagamenti.
- Consulente stile con foto
- **Trucchi** (deciso il 16 dicembre 2026; per ora solo etichette, nessun blocco):
  - gratis: beauty case senza limite di prodotti, riconoscimento dalla foto (con il limite AI giornaliero già previsto per tutti), avviso dei prodotti da sostituire, "Trucco abbinato" con Cambia e Scegli, trucchi in Crea outfit e agenda, wishlist
  - Premium: trucco in base all'armocromia, trucco dallo Stylist AI, beauty automatico in valigia
  - un solo abbonamento per tutto; aggiungere trucchi resta sempre gratis
- Capi e lookbook illimitati, statistiche avanzate

### Prezzo (ipotesi da verificare)
- Deciso il 17 dicembre 2026: 6,99 € al mese oppure 49,99 € all'anno (vedi punto 1 e foglio Prezzi)
- Prova gratuita di 7 giorni, proposta dopo i primi 10 capi caricati
- Fatto il confronto (dicembre 2026): Acloset Basic 3,99 $/mese e Premium 9,99 $/mese, Indyx Insider 12,99 $/mese o 74,99 $/anno, app di stylist IA 9,99–27 $/mese

### Da costruire (fatto il 17 dicembre, vedi sopra; restano i punti "Da fare")
- Pagina "Premium" con confronto Gratis / Premium e prezzi
- Lucchetti sulle funzioni riservate e contatori per i limiti AI gratuiti
- Server: campo `premium` sull'utente, controllo dei limiti sulle rotte `/api/ai/*`
- Pagamenti: solo App Store e Google Play (abbonamenti dentro l'app, commissione 15%), tramite RevenueCat
- Aggiornare termini d'uso e privacy; verificare con un consulente le regole su recesso e contenuti digitali

## 2. Ricompense degli obiettivi (seconda parte)

**Già fatto:** medaglie (bronzo, argento, oro), livelli e punti, serie di giorni con un giorno libero a settimana, bilancio dei risultati, card 9:16 da condividere nelle storie. Primi passi: 8 obiettivi base per imparare l'app (10 punti ciascuno, 50 extra a fine percorso). Premi dei livelli, sbloccati per sempre al livello più alto raggiunto: liv. 2 stili delle card, liv. 3 frasi del giorno speciali (consigli pratici e curiosità di moda), liv. 4 un giorno di Premium (24 ore, da attivare), liv. 5 stella dorata sulla foto e tema Oro. Il livello 6 (Icona) è stato tolto: il massimo è il livello 5 (Musa).

**Giorno di Premium (livello 4):** si attiva e si misura sul server (`POST/GET /api/rewards/premium-gift`, documento protetto `sys_premgift` che il client non può scrivere e che "Svuota l'armadio" non cancella). Il server ricalcola livello e punti dai dati salvati e usa il proprio orologio: cambiare l'ora del telefono non allunga il regalo. In Oggi c'è la fascia "Premium attivo · scade tra…" e alla scadenza un avviso una sola volta. **Da completare con i pagamenti:** sbloccare davvero le funzioni Premium durante le 24 ore; collegare il Premium vero.

**Verifica sul server di punti e obiettivi (fatta, `server/rewards.ts`):** il server tiene un registro protetto (`sys_ledger`) con l'ora del server in cui vede per la prima volta ogni obiettivo, capo, outfit, giorno pianificato e ogni "indossato". Punti, livello, medaglie e premi si calcolano solo da lì (`GET /api/rewards/status`), non da `doneAt` scritto dall'app. Regole:
- "Indossato" conta solo se segnato al massimo 2 giorni dopo (niente date nel passato);
- un obiettivo conta solo dopo 24 ore dall'inizio (le pause acquisti dopo i loro giorni, il costo per utilizzo dopo 7 giorni);
- outfit nuovi: al massimo 3 al giorno contano per gli obiettivi;
- al massimo 4 obiettivi premiati ogni 30 giorni, di cui 1 obiettivo libero;
- le settimane pianificate valgono una volta sola anche con più obiettivi, e contano solo i giorni pianificati prima o durante quel giorno.
Limite che resta: il server non può sapere se una persona ha davvero indossato un capo; può solo impedire date nel passato e ritmi impossibili.

**Da fare più avanti, insieme al Premium:**
- Sblocchi: completando obiettivi si sblocca per sempre un tema d'accento o il tema dell'armocromia
- Crediti AI extra: es. un obiettivo raggiunto = 5 richieste in più allo Stylist AI
- Giorni di Premium in regalo: es. 3 obiettivi raggiunti = 7 giorni di Premium

**Da fare più avanti, con partner:**
- Sconti su servizi coerenti con l'app: sarte e riparazioni, lavanderie ecologiche, piattaforme dell'usato, eventi di scambio di vestiti (mai buoni per comprare capi nuovi)
- Un gesto concreto, es. un albero piantato con un partner ogni tot obiettivi raggiunti dalla comunità (serve uno sponsor o un budget)

**Premi specifici per ogni obiettivo (proposta da confermare):**

| Obiettivo | Subito (gratis) | Più avanti (Premium o partner) |
|---|---|---|
| Usa il tuo armadio | "Report armadio": capi usati davvero, mai usati, colore più indossato | 7 giorni di Premium la prima volta |
| Rimetti in circolo i dimenticati | Card "Riscoperta" con i capi tornati in uso | Sconto da una sarta o riparazioni partner |
| Pausa acquisti | Card "Ho risparmiato circa X €" | Sconto lavanderia ecologica o un albero piantato |
| Solo seconda mano | Etichetta "Seconda vita" sui capi usati nell'armadio | Sconto su una piattaforma dell'usato partner |
| Nuove combinazioni | Nuovi stili grafici per le card da condividere | 5 richieste extra allo Stylist AI |
| Settimana pianificata | "Settimana d'oro" con medaglia speciale ogni 4 settimane di fila | Richieste extra allo Stylist AI |
| Costo per uso | Classifica dei capi che rendono di più | Tema d'accento "Oro" sbloccato per sempre |
| Obiettivo libero | Solo punti e medaglia | Nessun premio di valore |

**Regole per i premi di valore:**
- L'obiettivo libero non dà premi di valore: i progressi li segna l'utente, sarebbe troppo facile barare
- Tetto: al massimo un premio Premium o partner al mese per persona (anche "Pausa acquisti" e "Seconda mano" dipendono da ciò che l'utente inserisce)

**Nota tecnica:** oggi punti, livelli e medaglie si calcolano sul dispositivo dai dati dell'utente. Quando le ricompense avranno un valore reale (Premium, crediti, sconti), vanno calcolate e convalidate sul server, per evitare che qualcuno se le assegni da solo.

## 3. Personalizzazione dell'app da parte dell'utente

**Già fatto:** modalità chiara / scura / automatica, dimensione della griglia dei capi, nome nel saluto, categorie ed etichette personali, foto o avatar, motto, stile delle icone (Morbide per tutti; Vetro e Pixel nel Premium), dimensione del testo, riduci animazioni, **temi dell'app** (Argilla, Oro) e **tema "La mia armocromia"**. Oggi sono gratuiti: decidere se spostare temi e stili delle icone nel Premium.

**Da fare più avanti:**
- **Schermata Oggi su misura**: scegliere quali sezioni vedere (meteo, obiettivi, capi dimenticati, strumenti) e in che ordine
- **Strumenti preferiti**: riordinare le schede degli strumenti e nascondere quelle che non si usano
- **Dimensione del testo**: normale, grande, molto grande (utile anche per l'accessibilità)
- **Icona dell'app alternativa** (solo per le app su App Store e Google Play), magari come premio o nel Premium
- Salvare tutte le scelte nel profilo, così si ritrovano su ogni dispositivo

## 4. Diario di stile

- Dopo una giornata, un tocco per dire come ci si è sentiti nell'outfit (a disagio, bene, benissimo) e una nota facoltativa
- Nella scheda di ogni outfit e di ogni capo: media delle sensazioni e ultime note
- Col tempo l'app impara cosa fa stare bene la persona e lo usa negli abbinamenti (Dress me e Stylist AI preferiscono i capi e gli outfit "benissimo", propongono meno quelli "a disagio")
- Promemoria gentile la sera, solo se l'utente lo attiva
- I contenuti sono personali: salvarli nel profilo privato e includerli nell'esportazione dei dati

## 5. Collegamento al calendario (Google / Apple)

**Idea:** l'app legge gli eventi dei prossimi giorni, capisce l'occasione e prepara in automatico un outfit nell'agenda di Armadio.

**Come funzionerebbe**
1. Ogni giorno l'app legge titolo, data e ora degli eventi dei prossimi 7 giorni
2. Dal titolo riconosce l'occasione con regole sulle parole chiave (es. "cena" → Cena fuori, "matrimonio" → Matrimonio, "colloquio/riunione" → Lavoro, "palestra" → Sport)
3. Dress me compone l'outfit con il meteo previsto per quel giorno e lo mette nell'agenda con il nome dell'evento
4. L'utente lo vede in "Questa settimana" e può cambiarlo

**Gratis o Premium**
- Gratis per tutti: collegamento al calendario e outfit automatici con le regole (nessun costo di AI)
- Premium: "Stylist AI per i tuoi eventi", per gli eventi poco chiari e per outfit più curati (ogni richiesta all'AI ha un costo)

**Google Calendar**
- Accesso con Google e permesso di sola lettura degli eventi (`calendar.events.readonly`)
- È un permesso "sensibile": serve la verifica dell'app da parte di Google (proprietà del dominio, motivazione, video dimostrativo; di solito 3-5 giorni lavorativi). Da pianificare prima del lancio

**Calendario Apple**
- App per iPhone: lettura del calendario del telefono con il permesso dell'utente
- App web: iscrizione tramite link del calendario (funziona anche con Google e Outlook) oppure CalDAV con password specifica per l'app (più scomodo)

**Privacy**
- Leggere solo titolo, data e ora degli eventi dei giorni successivi, senza conservarli oltre il necessario
- Possibilità di scollegare il calendario in qualsiasi momento
- Aggiornare la privacy policy


## 6. "Il pezzo giusto" (ex "Per te")

**Già fatto (16 dicembre 2026):** riattivata con un altro nome, nella barra in basso tra Outfit e Obiettivi, voce "Idee" (vista `vPezzo`). Idee scelte con regole nostre (capi mancanti, preferiti, stile, gusti, armocromia), senza AI e senza costi. Disegni al posto delle foto e tasto "Cercalo su eBay", anche in wishlist. Nella wishlist l'utente può aggiungere una foto o uno screenshot e il link: restano privati.

**Da fare più avanti:**
- [ ] Iscrizione a eBay Partner Network e link con codice partner, con la scritta "pubblicità" vicino ai link
- [ ] Richiesta di accesso al catalogo eBay (Buy API) per le foto vere: approvazione non garantita. Regole: contenuti eBay separati dagli altri, dati non più vecchi di 6 ore, via gli annunci chiusi, niente modifiche alle foto. Chiedere se si possono mostrare accanto ai capi dell'utente e se si può usare l'AI
- [ ] Se eBay nega il catalogo: restano i link di ricerca, foto da negozi affiliati per i capi nuovi, nuova richiesta con i numeri di utilizzo
- [ ] Consigli con l'AI solo Premium (`/api/ai/recs` è ancora nel server, non usato)

## 7. Video per caricare più capi e trucchi insieme: costi e controlli

**Già fatto (16 dicembre 2026):** da Aggiungi si carica un video (massimo 2 minuti) o fino a 15 foto; l'AI riconosce capi e trucchi e l'utente conferma l'elenco. Limite provvisorio: **3 video al mese per utente**, contati dal server (`VIDEO_MONTHLY_LIMIT`, documento protetto `sys_video`). Un video conta solo se l'AI risponde. Le foto insieme non hanno un limite mensile, solo quello giornaliero dell'AI.

**Da controllare prima del lancio:**
- [ ] Prova con video veri (iPhone e Android): quanti capi riconosce e se i ritagli sono giusti
- [ ] Costo reale per video nel pannello OpenAI. Stima: 3-5 centesimi di dollaro per un video breve, 8-15 per uno da 2 minuti con i vecchi prezzi di `gpt-5`; con `gpt-6-luna` molto meno di 1 centesimo a video
- [x] Modello sostituito (16 dicembre 2026): `gpt-5` è stato spento da OpenAI l'11 dicembre 2026. Ora si usa `gpt-6-luna`, economico, per tutti
- [ ] Provare la qualità di `gpt-6-luna` con foto, video, Stylist AI e armocromia veri. Se non basta: `OPENAI_MODEL=gpt-6.2-sol` (circa 20 volte più caro)
- [ ] Tetto di spesa mensile nell'account OpenAI

**Da decidere:**
- [ ] Se 3 video al mese è il numero giusto, guardando quanti ne usano davvero i primi utenti
- [ ] Se dare più video nel Premium
- [ ] Se mettere un limite mensile anche alle foto caricate insieme
- [ ] Se dare più video il primo mese, quando si riempie l'armadio

## 8. "Tutto pronto per…"

**Già fatto (16 dicembre 2026):** per i giorni con un look e una nota, l'app controlla capi da lavare, capi usati in un look prima, trucchi che scadono, scarpe e capospalla mancanti, meteo. Dall'ora di uscita calcola quando iniziare e crea un file di promemoria per il calendario. Regole in `shared/ready.ts`, nessun costo AI.

**Da fare più avanti:**
- [ ] Notifiche vere sul telefono (servono l'app online e il consenso dell'utente)
- [ ] Eventi presi da Google Calendar o dal calendario Apple (vedi punto 5)
- [ ] Verificare con i primi utenti se i 2 giorni di anticipo per il bucato vanno bene

## 9. "Vendilo"

**Già fatto (16 dicembre 2026):** dalla scheda del capo l'app prepara titolo, descrizione e prezzo indicativo (regole in `shared/sell.ts`, nessun costo AI). L'utente pubblica da sé su eBay, segna il capo in vendita e poi venduto; l'incasso resta in Statistiche. Le note private non finiscono nell'annuncio.

**Da fare più avanti:**
- [ ] Verificare i prezzi indicativi con vendite vere (oggi: dal 10% al 70% del prezzo pagato, in base alle condizioni)
- [ ] Controllare che i collegamenti a eBay (vendita, già venduti, cerca usato) aprano la pagina giusta su telefono
- [ ] **Solo eBay per ora** (deciso il 16 dicembre 2026). Quando l'app è online: iscriversi a eBay Partner Network, che paga per chi **compra**, non per chi vende; mettere i link in "Cerca usato" e nella wishlist, segnalati come pubblicità
- [ ] Vinted rimandato: niente programma di affiliazione aperto e pubblicazione automatica solo per venditori professionali selezionati. Riparlarne con molti utenti attivi; nome e logo solo con autorizzazione
- [ ] Vendere anche più capi insieme

## 10. Pubblicità e conti

Deciso il 16 dicembre 2026, da costruire insieme ai pagamenti:
- poca pubblicità: niente nei primi 3 giorni, un solo banner per schermata e mai in Oggi, mai mentre si carica un capo, si crea un outfit o ci si prepara; nessuna con il Premium
- meglio i video scelti dall'utente (per lo Stylist AI vedi il punto 1)

**Piano della pubblicità con ricompensa (17 dicembre 2026), da fare con l'app negli store:**
- Solo **video con ricompensa** (rewarded) di Google AdMob, scelti dall'utente; niente banner né annunci a schermo intero all'inizio
- Ricompense (da confermare): 1 video = +1 creazione dello Stylist, oppure +10 domande a Filo, oppure +1 video con più capi. Al massimo 2–3 video al giorno per persona
- Le ricompense restano più piccole del Premium: un video non sblocca mai armocromia, consulente, temi o icone
- Restano valide le regole sopra: niente nei primi 3 giorni, mai mentre si carica un capo o si crea un outfit, nessuna pubblicità con il Premium; se il video non c'è o viene interrotto, niente ricompensa
- Stima: video con ricompensa in Italia circa 8–15 $ ogni 1.000 visualizzazioni (stima di settore), cioè circa 1 centesimo a video; una creazione dello Stylist costa circa 0,001 €. Nel piano dei conti (foglio Ipotesi, righe "Pubblicità con ricompensa"): con 1 utente gratuito su 4 che guarda 10 video al mese, la pubblicità copre il costo dell'IA dei gratuiti e porta il pareggio da circa 579 a circa 475 utenti
- [ ] Consenso: modulo di Google (UMP, certificato e collegato al TCF) al primo avvio per Europa, Regno Unito e Svizzera; su iPhone anche la richiesta di tracciamento di Apple (senza consenso gli annunci girano ma rendono meno)
- [x] Pagina Privacy riscritta (20 dicembre 2026, italiano e inglese): video con ricompensa di Google AdMob e consenso, abbonamenti tramite App Store, Google Play e RevenueCat, link a eBay, identificativi del dispositivo; in Profilo c'è "Preferenze pubblicità" per riaprire il modulo di consenso di Google
- [ ] Prima di pubblicarla: farla controllare da un legale, in particolare la scelta sugli utenti tra 14 e 17 anni (iscrizione consentita dai 14): decidere se a loro mostrare solo annunci non personalizzati, chiedendo la data di nascita o la conferma di avere 18 anni
- [x] Termini aggiornati (20 dicembre 2026, italiano e inglese): Premium (prezzi, prova, rinnovo, disdetta e rimborsi dagli store), limiti dell'AI, punti e livelli senza valore in denaro, video con ricompensa, link a eBay. Se cambiano prezzi o giorni di prova, aggiornare anche il punto 3 dei Termini
- **Pronto nel codice (20 dicembre 2026):** quando finiscono le 5 creazioni gratuite dello Stylist AI compare "Guarda un video · +1 creazione", al massimo **3 video al giorno** (`ADS_DAILY_LIMIT`), mai con il Premium né nei primi 3 giorni dall'iscrizione (`ADS_MIN_ACCOUNT_DAYS`). Il server (`server/ads.ts`) dà la ricompensa solo dopo la verifica lato server di AdMob (firma di Google controllata con le chiavi pubbliche, transazioni ripetute ignorate). Nel prototipo c'è un finto video di 5 secondi; in locale lo stesso con `ADS_DEV_REWARDS=1`
- [ ] Per accenderlo nell'app degli store: installare `@capacitor-community/admob` con il consenso UMP, creare in AdMob l'unità "video con ricompensa" con la verifica lato server verso `https://<dominio>/api/ads/admob-ssv`, poi nel `.env` `ADMOB_SSV=on` e `ADMOB_REWARDED_ID=<id dell'unità>`
- [ ] Dopo un mese: guardare guadagno per video, quante persone li guardano e se gli abbonamenti calano; se calano, ridurre le ricompense
- [ ] Controllo legale di termini, privacy e uso del nome eBay
- [ ] Con almeno 10.000 utenti attivi servono circa 2 abbonati ogni 100 per andare in pari (stime, imposte e INPS esclusi)

## 11. Accesso con Apple e Google, statistiche, errori, Scrivici, recensioni (fatto il 20 dicembre 2026)
Il codice è pronto (server/social.ts, server/insights.ts, pagina di accesso, Tu › Aiuto, pannello "Uso dell'app" per i soci). Resta da:
- [ ] **Google**: in Google Cloud Console creare la schermata di consenso OAuth e tre id cliente (Web, iOS, Android con l'impronta SHA-1 della firma di Play). Metterli in GOOGLE_CLIENT_IDS e quello web in GOOGLE_WEB_CLIENT_ID
- [ ] **Apple**: nell'account sviluppatore attivare "Sign in with Apple" sul bundle id (es. it.armadio.app) e metterlo in APPLE_CLIENT_IDS. Per il sito web serve anche un Services ID con il dominio verificato (APPLE_WEB_CLIENT_ID). Su iPhone, se c'è "Accedi con Google", Apple **obbliga** ad avere anche "Accedi con Apple": c'è già
- [ ] **Plugin dell'app** (Capacitor): `npm i @capgo/capacitor-social-login @capacitor-community/in-app-review` e `npx cap sync`; configurare il plugin con gli id di Google e Apple
- [ ] **Eliminazione account con Apple**: Apple chiede di revocare il collegamento quando l'utente elimina l'account. Da aggiungere quando arriva l'app: il server chiama `https://appleid.apple.com/auth/revoke` con una chiave "Sign in with Apple" (file .p8, solo nel .env)
- [ ] **Recensioni**: dopo la pubblicazione mettere APP_STORE_ID e PLAY_PACKAGE nel .env. La finestra si apre da sola solo nei momenti buoni (3° outfit salvato, obiettivo raggiunto, una settimana di uso), mai nei primi 3 giorni, al massimo ogni 120 giorni e 3 volte in tutto. Apple e Google decidono comunque se mostrarla
- [ ] **Scrivici**: FEEDBACK_EMAIL è già u5288456978@gmail.com; manca solo RESEND_API_KEY per ricevere i messaggi anche per email; si leggono sempre in Tu › Uso dell'app › Messaggi
- [ ] Rispondere ai messaggi entro qualche giorno: per le recensioni conta molto

## 12-bis. "Chiedi un parere a un'amica o a un amico" (fatto il 20 dicembre 2026)
Da un outfit, da un look di Dress me o da un capo della wishlist si crea un link; chi lo riceve risponde dal browser senza app né account, le risposte arrivano in Outfit › Pareri ricevuti (server/ask.ts). Link valido 7 giorni, tutto cancellato dopo 30 giorni, massimo 10 domande al giorno.
- [ ] Impostare APP_URL con il dominio vero: i link e l'anteprima su WhatsApp lo usano
- [ ] Quando ci sono gli store: la pagina di chi risponde mostra i pulsanti App Store e Google Play (APP_STORE_ID, PLAY_PACKAGE). Con "Invita un amico o un'amica" il link potrà portare anche il codice di invito
- [ ] Notifica sul telefono quando arriva una risposta (serve il collegamento alle notifiche push dell'app)
- [ ] Plugin Capacitor Share (`@capacitor/share`) per il pannello di condivisione nativo

## 12-ter. Inglese, notifiche, verifica dell'email, età minima (fatto il 20 dicembre 2026)
- **Inglese**: l'app si apre nella lingua del telefono (italiano, altrimenti inglese); si cambia in Tu › Personalizza profilo › Lingua, o in fondo alla pagina di accesso. I testi si traducono con il dizionario `client/src/armadio/en.json` (italiano → inglese) e `i18n-core.js`. **Quando aggiungete testi nuovi all'app, aggiungete la traduzione in en.json** (gli script sono in `scripts/i18n`). Privacy e Termini usano le loro versioni inglesi. Le risposte dell'AI arrivano in inglese (intestazione X-Lang)
- [ ] Far rileggere i testi inglesi a una persona madrelingua prima del lancio nei paesi anglofoni
- [ ] Schede degli store anche in inglese (descrizione, screenshot)
- **Notifiche**: locali sul telefono (`@capacitor/local-notifications`, da installare con l'app): outfit del mattino all'ora scelta, eventi la sera prima, valigia 2 giorni prima, serie di giorni alle 21. Si attivano in Tu › Aiuto › Notifiche
- [ ] Notifiche dal server (risposte ai pareri, Premium in scadenza): servono Firebase Cloud Messaging e le chiavi APNs di Apple
- **Verifica dell'email**: link valido 48 ore dopo la registrazione e dopo il cambio di email; senza conferma niente video con ricompensa né link dei pareri. Apple e Google valgono come verificati
- **Età minima 14 anni**: casella obbligatoria alla registrazione (anche con Apple/Google); la conferma si salva con la data
- [ ] Controllare che le email di Resend non finiscano nello spam (dominio con SPF e DKIM)

## 12-quater. Uso senza connessione, test automatici, avvisi (fatto il 20 dicembre 2026)
- **Senza connessione**: l'app tiene nel telefono una copia dei dati dell'account; senza rete si apre lo stesso e le modifiche restano in coda finché torna la connessione. Nel sito web funziona se la pagina è già aperta; nell'app degli store sempre (i file dell'app sono nel telefono)
- **Test automatici**: `npm test` (cartella tests/). Su GitHub partono da soli a ogni modifica (scheda "Actions" del repository): se qualcosa diventa rosso, non pubblicate quella versione
- **Avvisi**: email ai soci se in un'ora ci sono più di 20 errori del server o 50 dell'app (ALERT_EMAILS)
- [ ] Creare un controllo gratuito su UptimeRobot (o simili) che apre `https://<dominio>/api/health` ogni 5 minuti e vi scrive se il server è spento
- [ ] Attivare i backup automatici del database sul servizio che lo ospita

## 12-quinquies. Ripristino dei dati e accessibilità (fatto il 21 dicembre 2026)
- **Ripristino**: Tu › Account e dati › «Ripristina da un file» ricarica il file di «Scarica i miei dati» (anche su un altro account). Sostituisce gli elementi con lo stesso nome; Premium, punti e livelli non si ripristinano da file
- **Accessibilità**: controllo automatico WCAG 2 AA (axe) su tutte le pagine principali e sulle finestre, in chiaro e in scuro: nessun problema rimasto. Corretti contrasti, zoom con due dita di nuovo permesso, finestre annunciate dal lettore di schermo, tasto Esc e ritorno al pulsante di partenza
- [ ] Prova a mano con VoiceOver (iPhone) e TalkBack (Android) quando c'è l'app

## 12. "Invita un amico o un'amica" (da fare)
Testi sempre per tutti: "amico o amica", mai solo al femminile.
Idea: ogni utente ha un link o un codice personale da condividere. Quando la persona invitata si iscrive con quel codice e usa davvero l'app (es. 5 capi caricati e 3 giorni di uso), **tutti e due** ricevono 1 settimana di Premium.
- [ ] Codice personale in Tu (es. ANNA-7K2P) e pulsante Condividi (messaggio già scritto + link all'app negli store)
- [ ] Campo "Hai un codice di invito?" alla registrazione, e link che apre l'app con il codice già inserito
- [ ] Premio solo dopo l'uso vero della persona invitata, per evitare account falsi; massimo 10 inviti premiati all'anno per utente; mai premi in soldi
- [ ] Il Premium regalato si somma e non si rinnova da solo; nessun premio se la persona invitata aveva già un account
- [ ] Contatore "Persone invitate" e una medaglia nella pagina Obiettivi
- [ ] Nei conti: ogni settimana regalata costa solo l'IA usata in più (stima nel foglio); misurare quante persone arrivano dagli inviti nel pannello "Uso dell'app"
- [ ] Aggiornare Termini (regole del premio) e Privacy (chi ha invitato chi)

## 13. Altre cose in sospeso
- **Foto dei prodotti** nei consigli: solo tramite fonti con licenza (affiliazioni o accordi diretti)

## Server online (Render)

- [x] `render.yaml` pronto: Render → New → Blueprint → repository `fedefrax/app2.0`. Regione Francoforte, tabelle create a ogni build (`drizzle-kit push`), `SESSION_SECRET` e `STATS_SECRET` generate da Render, `APP_URL` presa da `RENDER_EXTERNAL_URL`
- [ ] Inserire in Render le tre chiavi: `DATABASE_URL` (Neon), `OPENAI_API_KEY`, `RESEND_API_KEY`
- [ ] Senza dominio Resend spedisce solo all'email dell'account Resend: durante i test impostare `SKIP_EMAIL_VERIFY=1` su Render; toglierlo quando il dominio è collegato. Finché manca il dominio, il recupero password non arriva agli altri utenti
- [ ] Codice di invito: impostare `SIGNUP_CODE` in Render → Environment durante i test, toglierlo alla pubblicazione
- [ ] Prima dei tester: passare da `free` (si spegne dopo 15 minuti, poi impiega circa un minuto a ripartire) a `starter` (7 $/mese, sempre acceso)
- [ ] Database Neon: 1 GB gratis; le foto sono nel database, quindi con molti utenti passare al piano a consumo o spostare le foto in un archivio a parte

## Aggiornamenti di sicurezza delle librerie

- [x] `npm audit fix` (22 dic 2026): le segnalazioni delle librerie usate dal server sono scese da 25 a 7
- [ ] Restano due aggiornamenti grossi da fare con calma e provare bene: `drizzle-orm` 0.45 (con `drizzle-kit`) e `zod` 4 (cambia il modo di scrivere i messaggi di errore)

## Da modificare: prima pagina dell'introduzione ("Partiamo da te", 1/9)

- [ ] Rivedere la pagina (richiesta di Federico, 22 dic 2026). Punti notati:
  - il titolo dice "Benvenuta in Armadio" prima che la persona scelga come vuole che l'app le parli: usare una forma neutra ("Ti diamo il benvenuto")
  - "Al femminile" è già selezionato di default: meglio nessuna scelta, oppure "In modo neutro"
  - il testo dice "Sette domande" ma il contatore arriva a 9 pagine
  - sul computer la pagina è quasi vuota: troppo spazio tra le domande e il pulsante "Avanti"

## Filtro dei contenuti inadatti

- [x] "Chiedi un parere": foto, domanda, etichette, nome e commenti degli amici passano dal filtro gratuito di OpenAI (`omni-moderation-latest`) prima di essere condivisi. Se il filtro non risponde, il contenuto non viene pubblicato
- [ ] Le foto dell'armadio restano private e non passano dal filtro: valutare se aggiungerlo quando ci saranno funzioni pubbliche (profili, community)
- [x] "Segnala" nella pagina pubblica del parere: motivo + nota; arriva tra i Messaggi del pannello soci e per email; con 2 segnalazioni da persone diverse la domanda si nasconde da sola; i soci possono nasconderla o rimetterla visibile
- [ ] Valutare: chi pubblica può eliminare un singolo commento ricevuto (oggi può chiudere o eliminare la domanda)

## Regole degli store (22 dic 2026)

- [x] Apple 5.1.2(i): schermata di consenso prima della prima richiesta AI (cosa parte, verso OpenAI, Consenti / Non ora); revoca da Tu › Account e dati › AI e privacy
- [x] Apple 3.1.1 / 3.1.2: "Ripristina acquisti" e nota sul rinnovo automatico con link a Termini e Privacy nella pagina Premium. Il ripristino vero chiama RevenueCat (`Purchases.restorePurchases`) quando c'è l'app per telefono
- [x] Google Play, contenuti generati con l'AI: "Segnala" sotto le risposte di Stylist, armocromia, consulente, consigli e assistente → Messaggi del pannello soci ed email
- [ ] Google Play: pagina web pubblica per chiedere l'eliminazione dell'account (indirizzo da mettere nel modulo "Sicurezza dei dati")
- [ ] Revisori: account di prova con codice di invito nelle note per la revisione (Apple e Google)
- [ ] Moduli privacy degli store ("Sicurezza dei dati" e "Privacy dell'app") uguali all'informativa
- [ ] iPhone: finestra "Consenti di tracciarti" (App Tracking Transparency) prima della pubblicità AdMob

## Fase 2, dopo la pubblicazione: widget

- [ ] Widget "Outfit di oggi" (schermata Home, iPhone e Android): foto dei capi del look scelto + meteo; tocco → Oggi; su iPhone pulsante "Indossato"
- [ ] Poi, se piace: widget piccoli "Serie di giorni" e "Prossimo evento", e quelli della schermata di blocco
- Serve l'app per telefono (Capacitor) e codice nativo a parte: Swift (WidgetKit) per iPhone, Kotlin per Android; l'app passa al widget i dati di oggi (App Group su iPhone)

## Backup del database

- [x] Backup notturno cifrato con GitHub Actions (`.github/workflows/backup.yml`), conservato 14 giorni; guida in `scripts/backup/RIPRISTINO.md`
- [ ] Impostare i segreti `DATABASE_URL` e `BACKUP_PASSPHRASE` nel repository e lanciare la prima prova
- [ ] Quando il database supera circa 30 MB: spostare i backup su un archivio esterno (es. Cloudflare R2)
