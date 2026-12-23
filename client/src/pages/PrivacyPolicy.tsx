import { LegalPage, Section, Fill } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export default function PrivacyPolicy() {
  const email = <Fill value={LEGAL.contactEmail} label="email di contatto da completare" />;

  return (
    <LegalPage
      title="Informativa sulla Privacy"
      updated={`Ultimo aggiornamento: ${LEGAL.lastUpdated}`}
      switchHref="/privacy/en"
      switchLabel="English"
    >
      <p>
        Questa informativa spiega quali dati personali tratta l'app "Armadio", perché, con
        chi li condivide e come puoi esercitare i tuoi diritti, ai sensi del Regolamento (UE) 2016/679
        ("GDPR") e del D.lgs. 196/2003.
      </p>

      <Section title="1. Titolare del trattamento">
        <p>
          Il titolare del trattamento è <Fill value={LEGAL.controllerName} label="nome o ragione sociale da completare" />,
          con sede in <Fill value={LEGAL.controllerAddress} label="indirizzo da completare" />.
        </p>
        <p>Per qualsiasi richiesta sulla privacy puoi scrivere a: {email}.</p>
      </Section>

      <Section title="2. Quali dati trattiamo">
        <ul>
          <li>
            <strong>Dati dell'account:</strong> nome, indirizzo email e password. La password è salvata
            solo in forma cifrata (non è leggibile da nessuno, nemmeno da noi). Per confermare l'email ti
            mandiamo un link: salviamo se e quando l'hai confermata.
          </li>
          <li>
            <strong>Accesso con Apple o con Google:</strong> se scegli questi pulsanti, Apple o Google ci
            confermano la tua identità e ci comunicano la tua email (con Apple può essere un indirizzo
            anonimo che inoltra i messaggi), il nome se lo condividi e un codice che identifica il tuo
            account presso di loro. Non riceviamo la tua password di Apple o di Google.
          </li>
          <li>
            <strong>Contenuti del guardaroba:</strong> foto dei capi, nome, categoria, colore, marca,
            stagione e note; outfit creati e giorni in cui li hai pianificati. Lo sfondo delle foto
            viene tolto da un modello di intelligenza artificiale che funziona direttamente sul tuo
            dispositivo: per questa operazione la foto non viene inviata a nessun servizio esterno.
          </li>
          <li>
            <strong>Preferenze di stile:</strong> le risposte al questionario iniziale (stili, colori,
            occasioni, vestibilità).
          </li>
          <li>
            <strong>Posizione approssimativa:</strong> se lo consenti, la posizione del dispositivo, oppure
            quella stimata dal tuo indirizzo IP, o la città che scegli a mano, solo per mostrarti il meteo
            e suggerire outfit adatti. Non la salviamo nel tuo account.
          </li>
          <li>
            <strong>Abbonamento Premium:</strong> se ti abboni, il pagamento avviene con l'App Store di
            Apple o con Google Play. Noi non riceviamo né conserviamo i dati della tua carta: riceviamo solo
            lo stato dell'abbonamento (piano, scadenza, prova gratuita, rinnovo o disdetta).
          </li>
          <li>
            <strong>Pubblicità con ricompensa:</strong> se non hai il Premium puoi scegliere di guardare un
            breve video per ottenere una creazione in più dello Stylist AI. Solo in quel caso Google AdMob
            tratta i dati del dispositivo descritti al punto 4. Noi conserviamo quanti video hai guardato
            oggi e il codice della conferma inviata da Google.
          </li>
          <li>
            <strong>Statistiche d'uso:</strong> per capire quante persone usano l'app e quali funzioni
            servono davvero, contiamo i giorni in cui l'app viene aperta e quante volte vengono usate le
            funzioni (ad esempio "outfit salvato" o "Dress me"). Al posto del tuo account usiamo un codice
            pseudonimo calcolato con una chiave segreta del nostro server; non registriamo cosa contengono
            i tuoi capi o i tuoi outfit e non usiamo servizi di analisi esterni.
          </li>
          <li>
            <strong>Pareri di amici e amiche:</strong> se usi "Chiedi un parere", salviamo l'immagine del collage
            scelto, la domanda e, se vuoi, il tuo nome, e creiamo un link casuale. Chi apre il link vede solo
            queste cose. Delle persone che rispondono salviamo la risposta, il commento e il nome se li
            scrivono, e un codice casuale del loro browser per permettere di cambiare idea; non chiediamo
            email né account. Chi riceve il link può segnalare un contenuto inadatto: salviamo il motivo,
            l'eventuale nota e lo stesso codice casuale, e lo comunichiamo a chi gestisce l'app insieme alla
            domanda e all'email dell'account che l'ha pubblicata, per poterla controllare.
          </li>
          <li>
            <strong>Notifiche:</strong> se le attivi, i promemoria (outfit del mattino, eventi, viaggi, serie di
            giorni) li prepara il tuo telefono con i dati che sono già nell'app: non usiamo servizi di notifiche
            esterni e non mandiamo dati a nessuno. Puoi spegnerle in qualsiasi momento.
          </li>
          <li>
            <strong>Segnalazioni di errore:</strong> se l'app si blocca o va in errore, ci invia il
            messaggio dell'errore, la pagina in cui è avvenuto, la versione dell'app e il tipo di
            dispositivo e browser, senza il tuo nome, la tua email o i contenuti del tuo armadio.
          </li>
          <li>
            <strong>Messaggi che ci scrivi:</strong> se usi "Scrivici", il testo del messaggio, l'email a
            cui risponderti, l'email del tuo account e, se lo scegli, le informazioni tecniche (versione,
            dispositivo, pagina). Se segnali una risposta dell'AI, riceviamo il motivo, l'eventuale nota, il
            testo della risposta e l'email del tuo account.
          </li>
          <li>
            <strong>Permesso per l'AI:</strong> se lo dai, salviamo la data in cui l'hai dato. Senza permesso
            non inviamo nulla a OpenAI e le funzioni AI restano spente; puoi revocarlo da Tu › Account e dati ›
            AI e privacy.
          </li>
          <li>
            <strong>Dati tecnici:</strong> cookie di sessione per mantenerti collegato, indirizzo IP e
            registri del server, usati per la sicurezza (ad esempio per bloccare tentativi di accesso
            ripetuti) e per risolvere problemi.
          </li>
        </ul>
        <p>
          L'app non è pensata per raccogliere dati sensibili. Ti chiediamo di non caricare foto in cui
          sono riconoscibili persone, documenti o altre informazioni personali.
        </p>
      </Section>

      <Section title="3. Perché li trattiamo e su quale base giuridica">
        <ul>
          <li>
            <strong>Fornirti il servizio</strong> (account, guardaroba, outfit, calendario, recupero della
            password): esecuzione del contratto, art. 6.1.b GDPR.
          </li>
          <li>
            <strong>Funzioni di intelligenza artificiale</strong> (analisi delle foto, outfit suggeriti,
            consulente di stile) e <strong>uso della posizione</strong> per il meteo: il tuo consenso,
            art. 6.1.a GDPR, che dai alla registrazione e puoi revocare in qualsiasi momento eliminando
            l'account o non usando queste funzioni.
          </li>
          <li>
            <strong>Abbonamento Premium</strong> (attivazione, rinnovo, disdetta): esecuzione del
            contratto, art. 6.1.b GDPR.
          </li>
          <li>
            <strong>Pubblicità con ricompensa:</strong> il video parte solo se lo scegli tu. Gli annunci
            personalizzati richiedono il tuo consenso (art. 6.1.a GDPR e art. 122 del D.lgs. 196/2003), che
            ti chiediamo con il modulo di Google al primo avvio e che puoi cambiare quando vuoi da Profilo,
            "Preferenze pubblicità". Se non acconsenti, vedi solo annunci non personalizzati o limitati.
            Su iPhone ti chiediamo anche il permesso di tracciamento di Apple.
          </li>
          <li>
            <strong>Accesso con Apple o con Google:</strong> esecuzione del contratto, art. 6.1.b GDPR (è
            il modo di accedere che scegli tu).
          </li>
          <li>
            <strong>Statistiche d'uso pseudonime e segnalazioni di errore</strong> per migliorare l'app e
            correggere i problemi: legittimo interesse, art. 6.1.f GDPR. Puoi opporti in qualsiasi momento
            scrivendoci (punto 7).
          </li>
          <li>
            <strong>Pareri di amici e amiche:</strong> esecuzione del contratto per chi crea la domanda (art. 6.1.b
            GDPR); per chi risponde, il suo consenso dato inviando la risposta (art. 6.1.a GDPR).
          </li>
          <li>
            <strong>Rispondere ai tuoi messaggi</strong> inviati con "Scrivici": esecuzione del contratto e
            legittimo interesse, art. 6.1.b e 6.1.f GDPR.
          </li>
          <li>
            <strong>Sicurezza e prevenzione degli abusi</strong> (limiti ai tentativi di accesso e alle
            richieste AI, registri tecnici): legittimo interesse, art. 6.1.f GDPR.
          </li>
          <li>
            <strong>Obblighi di legge</strong>, se presenti: art. 6.1.c GDPR.
          </li>
        </ul>
        <p>
          Non vendiamo i tuoi dati e non li condividiamo con inserzionisti. Il contenuto del tuo armadio, le
          tue foto, le tue preferenze di stile e la tua armocromia non vengono mai usati per la pubblicità.
          Con il Premium non vedi pubblicità.
        </p>
      </Section>

      <Section title="4. Con chi condividiamo i dati">
        <p>
          Per far funzionare l'app ci affidiamo ai seguenti fornitori, che trattano i dati per nostro
          conto e solo per lo scopo indicato:
        </p>
        <ul>
          <li>
            <strong>OpenAI</strong> (USA): riconoscimento dei capi dalla foto, stylist, consulente
            di stile, analisi dell'armocromia da selfie e consigli di acquisto. Riceve le foto e le
            informazioni sui capi e sulle tue preferenze di stile necessarie alla richiesta. Il selfie
            per l'armocromia non viene salvato: conserviamo solo la stagione cromatica risultante. OpenAI controlla
            anche, con un filtro automatico, le foto, la domanda e i commenti di "Chiedi un parere" prima che
            vengano condivisi, per bloccare contenuti inadatti. Vedi la{" "}
            <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">privacy policy di OpenAI</a>.
          </li>
          <li>
            <strong>Apple</strong> (App Store) e <strong>Google</strong> (Google Play): gestiscono il
            pagamento dell'abbonamento Premium come venditori, secondo le loro informative. Ricevono i dati
            del tuo account Apple o Google, non i contenuti dell'app.
          </li>
          <li>
            <strong>RevenueCat</strong> (USA): ci comunica lo stato dell'abbonamento acquistato tramite gli
            store. Riceve un codice anonimo dell'utente e i dati dell'acquisto, non il tuo nome, la tua email
            o il tuo armadio. Vedi la{" "}
            <a href="https://www.revenuecat.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy di RevenueCat</a>.
          </li>
          <li>
            <strong>Google AdMob</strong> (Google Ireland Ltd., con trasferimenti verso Google LLC, USA): mostra
            i video con ricompensa e ci conferma quando un video è stato guardato. Tratta, in qualità di
            titolare autonomo per i propri scopi pubblicitari, l'identificativo pubblicitario del dispositivo
            (se lo consenti), l'indirizzo IP, il modello e il sistema operativo del dispositivo e le
            interazioni con l'annuncio. Per ricevere la conferma gli comunichiamo un codice del tuo account,
            non il tuo nome né la tua email. Vedi{" "}
            <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">come Google usa i dati delle app dei partner</a>.
          </li>
          <li>
            <strong>Apple</strong> (Accedi con Apple) e <strong>Google</strong> (Accedi con Google): se scegli
            di entrare così, confermano la tua identità secondo le loro informative. Non ricevono i contenuti
            dell'app.
          </li>
          <li>
            <strong>Resend</strong> (USA): invio delle email per confermare il tuo indirizzo e per reimpostare la
            password (riceve il tuo indirizzo email e il tuo nome) e inoltro a noi dei messaggi di "Scrivici".
          </li>
          <li>
            <strong>MET Norway</strong> (Norvegia, istituto meteorologico pubblico): previsioni del meteo.
            Riceve dal nostro server solo le coordinate approssimative della città (circa 1 km), mai il tuo
            nome, la tua email o il tuo indirizzo IP. La ricerca della città avviene sul nostro server,
            senza servizi esterni.
          </li>
          <li>
            <strong>Hosting e database:</strong> <Fill value={LEGAL.hostingProvider} label="fornitore di hosting e database da completare" />,
            dove sono conservati l'account, i contenuti e le foto dei tuoi capi.
          </li>
        </ul>
      </Section>

      <Section title="4-bis. Link a siti esterni">
        <p>
          Alcuni pulsanti, come "Cercalo su eBay", aprono siti di terzi. Quando li usi lasci l'app: vale
          l'informativa di quel sito. Noi inviamo solo il testo della ricerca (nome e colore del capo), non i
          tuoi dati personali.
        </p>
      </Section>

      <Section title="5. Trasferimenti fuori dall'Unione Europea">
        <p>
          Alcuni fornitori (OpenAI, Resend, RevenueCat e Google) si trovano o trasferiscono dati negli Stati
          Uniti, fuori dallo Spazio Economico Europeo. Render e Neon conservano i dati in Germania, ma sono
          società con sede negli Stati Uniti. Questi trasferimenti avvengono sulla base delle garanzie previste dagli artt. 44 e seguenti del GDPR,
          come l'adesione del fornitore al Data Privacy Framework UE-USA o le Clausole Contrattuali Standard.
        </p>
      </Section>

      <Section title="6. Per quanto tempo conserviamo i dati">
        <ul>
          <li>
            <strong>Account e contenuti:</strong> finché hai un account. Se lo elimini, cancelliamo subito
            dal database l'account, i capi, le foto, gli outfit, il calendario e le preferenze.
          </li>
          <li>
            <strong>Conteggi della pubblicità e delle funzioni AI</strong> (video guardati oggi, ultimi codici
            di conferma di Google, creazioni usate nel mese): finché hai un account; si azzerano ogni giorno o
            ogni mese.
          </li>
          <li>
            <strong>Abbonamento:</strong> lo stato dell'abbonamento finché hai un account. Eliminare l'account
            non disdice l'abbonamento: va disdetto dalle impostazioni del tuo account Apple o Google. I dati
            dei pagamenti sono conservati da Apple e Google secondo i loro termini e gli obblighi di legge.
          </li>
          <li>
            <strong>Statistiche d'uso e segnalazioni di errore:</strong> 13 mesi, poi vengono cancellate
            automaticamente. Le statistiche sono pseudonime e non sono collegate al tuo nome o alla tua email.
          </li>
          <li>
            <strong>Pareri di amici e amiche:</strong> il link scade dopo 7 giorni (o prima, se lo chiudi); domanda,
            immagini e risposte vengono cancellate dopo 30 giorni, quando elimini la domanda o il tuo account.
          </li>
          <li>
            <strong>Messaggi di "Scrivici":</strong> 24 mesi, per seguire la conversazione e i problemi
            segnalati; puoi chiederne prima la cancellazione.
          </li>
          <li>
            <strong>Capi eliminati:</strong> la foto viene cancellata insieme al capo.
          </li>
          <li>
            <strong>Link per reimpostare la password:</strong> valido 1 ora e utilizzabile una sola volta.
          </li>
          <li>
            <strong>Cookie di sessione:</strong> fino a 30 giorni, oppure finché esci dall'account.
          </li>
          <li>
            <strong>Registri tecnici:</strong> per il tempo strettamente necessario alla sicurezza e alla
            risoluzione dei problemi.
          </li>
          <li>
            Eventuali copie di backup del fornitore di hosting vengono sovrascritte secondo i tempi del fornitore.
          </li>
        </ul>
      </Section>

      <Section title="7. I tuoi diritti">
        <p>
          Hai diritto di accedere ai tuoi dati, rettificarli, cancellarli, limitarne il trattamento,
          opporti, riceverli in un formato leggibile (portabilità) e revocare il consenso in qualsiasi
          momento, senza effetti sui trattamenti già svolti (artt. 15-22 GDPR).
        </p>
        <p>Molti di questi diritti puoi esercitarli direttamente dall'app, nella pagina Profilo:</p>
        <ul>
          <li>"Modifica nome" e "Cambia email" per correggere i tuoi dati;</li>
          <li>"Preferenze pubblicità" per dare o togliere il consenso agli annunci personalizzati;</li>
          <li>"Scarica i miei dati" per ricevere una copia di tutti i tuoi dati in formato JSON;</li>
          <li>"Elimina account" per cancellare l'account e tutti i contenuti.</li>
        </ul>
        <p>
          Per le altre richieste scrivi a {email}. Hai anche diritto di proporre reclamo al Garante per la
          protezione dei dati personali (
          <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">www.garanteprivacy.it</a>).
        </p>
      </Section>

      <Section title="8. Età minima">
        <p>
          Per registrarti devi avere almeno 14 anni, l'età minima prevista in Italia per acconsentire da
          soli al trattamento dei dati nei servizi online (art. 2-quinquies del D.lgs. 196/2003). Alla
          registrazione ti chiediamo di confermarlo e conserviamo la data della conferma e dell'accettazione
          di Termini e Privacy. Se scopriamo che un account appartiene a una persona più giovane, lo eliminiamo.
        </p>
      </Section>

      <Section title="9. Sicurezza">
        <p>
          Proteggiamo i dati con misure tecniche e organizzative adeguate: password cifrate, connessioni
          protette (HTTPS), accesso ai dati limitato al solo proprietario dell'account, blocco dei tentativi
          di accesso ripetuti e chiusura degli altri accessi quando cambi password.
        </p>
      </Section>

      <Section title="10. Cookie e identificativi del dispositivo">
        <p>
          Usiamo un cookie tecnico di sessione ("armadio.sid"), necessario per mantenerti collegato, e la
          memoria del dispositivo per ricordare preferenze come la città del meteo. Per questi non serve il
          consenso.
        </p>
        <p>
          Nell'app per iPhone e Android, Google AdMob può usare l'identificativo pubblicitario del dispositivo e
          tecnologie simili per mostrare e misurare i video con ricompensa. Le usa in modo personalizzato solo
          con il tuo consenso, raccolto con un modulo certificato (IAB TCF) al primo avvio e modificabile da
          Profilo, "Preferenze pubblicità". Puoi anche azzerare o limitare l'identificativo pubblicitario nelle
          impostazioni del telefono. Non usiamo cookie di statistica o di profilazione nostri.
        </p>
      </Section>

      <Section title="11. Modifiche">
        <p>
          Possiamo aggiornare questa informativa. In caso di modifiche importanti te lo comunicheremo
          nell'app o via email. La data dell'ultimo aggiornamento è indicata in alto.
        </p>
      </Section>
    </LegalPage>
  );
}
