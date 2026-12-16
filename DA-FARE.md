# Da fare più avanti

Elenco delle idee decise ma rimandate. Aggiornato l'11 dicembre 2026.

## 1. Abbonamento Premium

**Stato:** da fare più avanti.

### Cosa resta gratis
- Armadio con un limite generoso (es. 100 capi), categorie personalizzate, etichette, note, filtri, bucato
- Crea outfit a righe, Dress me, meteo, scelta della stagione, agenda
- Rimozione dello sfondo sul dispositivo e ritocco a mano
- Modalità chiara / scura / automatica (già fatta)

### Cosa va nel Premium
- **Temi d'accento** curati (Argilla è il tema base gratuito, Oro è il premio del livello 5; Cipria, Notte e Lavanda sono stati tolti)
- **Icone Vetro e Pixel** (per tutti restano le Morbide)
- **Tema della mia armocromia**: l'app si colora con la palette della stagione dell'utente
- Stylist AI e "Per te" con l'AI senza limiti (gratis: es. 3 a settimana)
- **Armocromia**: si scopre solo con il selfie e l'AI (il test a domande gratuito è stato tolto). Deciso: **tutta l'armocromia è Premium**, anche "Conosco già la mia stagione" (scelta manuale). Chi non ha il Premium vede solo la presentazione con il lucchetto: niente stagione, palette, consigli, analisi dell'armadio, tema "La mia armocromia" né uso dei colori negli abbinamenti e nello Stylist. Oggi le etichette Premium sono solo segnali: il blocco vero va costruito insieme ai pagamenti.
- Consulente stile con foto
- Capi e lookbook illimitati, statistiche avanzate

### Prezzo (ipotesi da verificare)
- 3,99–4,99 € al mese oppure 29,99–39,99 € all'anno
- Prova gratuita di 7 giorni
- Confrontare con le app concorrenti prima di decidere

### Da costruire
- Pagina "Premium" con confronto Gratis / Premium e prezzi
- Lucchetti sulle funzioni riservate e contatori per i limiti AI gratuiti
- Server: campo `premium` sull'utente, controllo dei limiti sulle rotte `/api/ai/*`
- Pagamenti:
  - app web: Stripe (Checkout + webhook per attivare/disattivare il Premium)
  - app su App Store / Google Play: in genere gli abbonamenti digitali devono passare dai loro sistemi di pagamento (commissione)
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


## 6. Sezione "Per te" (tolta per ora)

La scheda "Per te" (consigli di capi da comprare, scelti in base ai gusti, allo stile e all'armocromia) è stata tolta dalla barra in basso.
Il codice è ancora nel progetto (vista `vPerTe`, endpoint AI dei consigli, salvataggio `recs`), solo non è raggiungibile.

Per rimetterla:
- aggiungere di nuovo `['perte', 'Per te', 'shopbag']` in `TABS` e `perte: vPerTe` in `VIEWS`;
- rimettere il link "Vedi idee" sotto "Ti mancano per questo stile";
- decidere prima: link ai negozi (Shopify o affiliazioni), foto con licenza, e se è una funzione Premium (usa l'AI).
## 7. Altre cose in sospeso
- **Shopify Catalog**: attivazione seguendo `PIANO-SHOPIFY.md` (il collegamento è spento per ora)
- **Scontorno con modello AI sul server** (es. rembg con un modello a licenza libera come BiRefNet) per le foto con sfondi difficili; verificare licenze e aggiornare la privacy
- **Foto dei prodotti** nei consigli: solo tramite fonti con licenza (Shopify Catalog, affiliazioni o accordi diretti)
