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
            solo in forma cifrata (non è leggibile da nessuno, nemmeno da noi).
          </li>
          <li>
            <strong>Contenuti del guardaroba:</strong> foto dei capi, nome, categoria, colore, marca,
            stagione e note; outfit creati e giorni in cui li hai pianificati.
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
            <strong>Sicurezza e prevenzione degli abusi</strong> (limiti ai tentativi di accesso e alle
            richieste AI, registri tecnici): legittimo interesse, art. 6.1.f GDPR.
          </li>
          <li>
            <strong>Obblighi di legge</strong>, se presenti: art. 6.1.c GDPR.
          </li>
        </ul>
        <p>Non usiamo i tuoi dati per pubblicità, profilazione commerciale o vendita a terzi.</p>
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
            per l'armocromia non viene salvato: conserviamo solo la stagione cromatica risultante. Vedi la{" "}
            <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">privacy policy di OpenAI</a>.
          </li>
          <li>
            <strong>FASHN</strong> (Regno Unito): solo se usi il camerino virtuale del Premium e dai il
            consenso. Riceve la tua foto a figura intera e la foto del capo da provare, e restituisce
            l'immagine della prova. La tua foto e le prove restano salvate nel tuo account e le cancelli
            quando vuoi dal camerino. FASHN conserva i registri delle richieste: per chiederne la
            cancellazione puoi scriverci, oppure scrivere a legal@fashn.ai. Vedi la{" "}
            <a href="https://fashn.ai/privacy" target="_blank" rel="noopener noreferrer">privacy policy di FASHN</a>.
          </li>
          <li>
            <strong>Shopify</strong> (Canada): quando apri un capo consigliato, il nome del capo cercato
            viene inviato al catalogo Shopify per mostrarti prodotti dei negozi. Non inviamo il tuo nome,
            la tua email né il contenuto del tuo armadio. Le foto dei prodotti vengono caricate dai server
            di Shopify quando le guardi. Vedi la{" "}
            <a href="https://www.shopify.com/legal/privacy" target="_blank" rel="noopener noreferrer">privacy policy di Shopify</a>.
          </li>
          <li>
            <strong>Resend</strong> (USA): invio delle email per reimpostare la password (riceve il tuo
            indirizzo email e il tuo nome).
          </li>
          <li>
            <strong>Open-Meteo</strong> (Svizzera): meteo e ricerca della città. Riceve il nome della
            città che cerchi o le coordinate approssimative, se scegli di usare la tua posizione.
          </li>
          <li>
            <strong>Hosting e database:</strong> <Fill value={LEGAL.hostingProvider} label="fornitore di hosting e database da completare" />,
            dove sono conservati l'account, i contenuti e le foto dei tuoi capi.
          </li>
        </ul>
      </Section>

      <Section title="5. Trasferimenti fuori dall'Unione Europea">
        <p>
          Alcuni fornitori si trovano fuori dallo Spazio Economico Europeo. La Svizzera e il Canada
          beneficiano di una decisione di adeguatezza della Commissione europea. Per gli Stati Uniti i
          trasferimenti avvengono sulla base delle garanzie previste dagli artt. 44 e seguenti del GDPR,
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
          soli al trattamento dei dati nei servizi online (art. 2-quinquies del D.lgs. 196/2003).
        </p>
      </Section>

      <Section title="9. Sicurezza">
        <p>
          Proteggiamo i dati con misure tecniche e organizzative adeguate: password cifrate, connessioni
          protette (HTTPS), accesso ai dati limitato al solo proprietario dell'account, blocco dei tentativi
          di accesso ripetuti e chiusura degli altri accessi quando cambi password.
        </p>
      </Section>

      <Section title="10. Cookie">
        <p>
          Usiamo solo un cookie tecnico di sessione ("armadio.sid"), necessario per mantenerti collegato, e
          la memoria del browser per ricordare la città scelta per il meteo. Non usiamo cookie di
          profilazione, di statistica o di terze parti: per questo non ti chiediamo un consenso ai cookie.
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
