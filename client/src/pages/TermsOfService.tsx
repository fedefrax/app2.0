import { Link } from "wouter";
import { LegalPage, Section, Fill } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export default function TermsOfService() {
  return (
    <LegalPage
      title="Termini e Condizioni d'Uso"
      updated={`Ultimo aggiornamento: ${LEGAL.lastUpdated}`}
      switchHref="/terms/en"
      switchLabel="English"
    >
      <Section title="1. Chi siamo e accettazione">
        <p>
          "Armadio" (l'"App") è offerta da <Fill value={LEGAL.controllerName} label="nome o ragione sociale da completare" />,
          con sede in <Fill value={LEGAL.controllerAddress} label="indirizzo da completare" />. Creando un account
          accetti questi Termini. Se non li accetti, non usare l'App.
        </p>
      </Section>

      <Section title="2. Il servizio">
        <p>L'App ti permette di:</p>
        <ul>
          <li>catalogare i tuoi capi, scarpe e accessori con foto e dettagli;</li>
          <li>comporre outfit e pianificarli nel calendario;</li>
          <li>usare funzioni di intelligenza artificiale: riconoscimento dei capi dalle foto, outfit suggeriti in base a occasione, meteo e preferenze, consulente di stile;</li>
          <li>calcolare indicativamente la tua taglia.</li>
        </ul>
        <p>
          L'App è oggi gratuita. Alcune funzioni, in particolare quelle di intelligenza artificiale,
          potranno in futuro diventare a pagamento: in quel caso prezzi e condizioni ti saranno comunicati
          prima, e nulla ti sarà addebitato senza il tuo consenso esplicito.
        </p>
      </Section>

      <Section title="3. Account">
        <ul>
          <li>Per registrarti devi avere almeno 14 anni.</li>
          <li>Devi fornire un indirizzo email valido e tenerlo aggiornato.</li>
          <li>Sei responsabile della riservatezza della tua password e di quanto avviene con il tuo account. Se pensi che qualcuno vi abbia avuto accesso, cambia subito la password dal Profilo.</li>
          <li>Puoi eliminare l'account in qualsiasi momento dal Profilo: i tuoi dati vengono cancellati come descritto nella <Link href="/privacy">Privacy Policy</Link>.</li>
        </ul>
      </Section>

      <Section title="4. Regole d'uso">
        <p>Usando l'App ti impegni a non:</p>
        <ul>
          <li>caricare contenuti illegali, offensivi o che violano diritti di altri (ad esempio foto di altre persone senza il loro consenso);</li>
          <li>tentare di accedere ad account o dati di altri utenti, o aggirare le misure di sicurezza e i limiti di utilizzo;</li>
          <li>usare l'App in modo automatizzato o per scopi commerciali non autorizzati;</li>
          <li>interferire con il funzionamento dell'App o diffondere software dannoso.</li>
        </ul>
      </Section>

      <Section title="5. I tuoi contenuti">
        <p>
          Le foto e i dati che carichi restano tuoi. Ci concedi solo il permesso, non esclusivo, gratuito e
          non trasferibile, di conservarli ed elaborarli (anche tramite i fornitori indicati nella Privacy
          Policy, come il servizio di intelligenza artificiale) al solo scopo di farti usare l'App. Il
          permesso termina quando elimini i contenuti o l'account. I tuoi contenuti non sono visibili ad
          altri utenti.
        </p>
        <p>
          Sei responsabile dei contenuti che carichi e garantisci di avere il diritto di farlo.
          Possiamo rimuovere contenuti che violano questi Termini.
        </p>
      </Section>

      <Section title="6. Intelligenza artificiale">
        <p>
          Le funzioni AI si basano su servizi di terze parti (OpenAI). I risultati sono generati
          automaticamente e possono contenere errori, ad esempio nel riconoscere un capo o nel suggerire un
          abbinamento: valuta sempre tu le tue scelte.
        </p>
        <p>
          Per garantire il servizio a tutti, le richieste AI sono soggette a limiti di utilizzo (ad esempio
          un numero massimo di richieste al giorno). Se raggiungi il limite, l'App te lo indica.
        </p>
      </Section>

      <Section title="7. Disponibilità del servizio">
        <p>
          Facciamo il possibile perché l'App funzioni senza interruzioni, ma potrebbero esserci pause per
          manutenzione, aggiornamenti o problemi tecnici, anche dei fornitori esterni. Possiamo modificare
          o interrompere singole funzioni; se dovessimo chiudere il servizio, te lo comunicheremo con un
          preavviso ragionevole così da permetterti di scaricare i tuoi dati.
        </p>
      </Section>

      <Section title="8. Responsabilità">
        <p>
          Nei limiti consentiti dalla legge, non rispondiamo di danni indiretti derivanti dall'uso dell'App
          o dall'impossibilità di usarla. Questa limitazione non si applica in caso di dolo o colpa grave
          e non riduce i diritti che ti riconosce il Codice del Consumo (D.lgs. 206/2005).
        </p>
      </Section>

      <Section title="9. Sospensione dell'account">
        <p>
          In caso di violazioni gravi o ripetute di questi Termini possiamo sospendere o chiudere
          l'account, comunicandotene il motivo quando possibile.
        </p>
      </Section>

      <Section title="10. Proprietà intellettuale">
        <p>
          Il software, il design e il marchio dell'App appartengono al titolare. Puoi usare l'App solo per
          uso personale; non puoi copiarla, modificarla o rivenderla.
        </p>
      </Section>

      <Section title="11. Modifiche ai Termini">
        <p>
          Possiamo aggiornare questi Termini. Ti avviseremo delle modifiche importanti nell'App o via email
          prima che entrino in vigore. Se non le accetti, puoi eliminare l'account.
        </p>
      </Section>

      <Section title="12. Legge applicabile e controversie">
        <p>
          Questi Termini sono regolati dalla legge italiana. Se sei un consumatore, per eventuali
          controversie è competente il giudice del luogo in cui risiedi e restano salve le tutele
          inderogabili previste dalla legge del tuo Paese di residenza nell'Unione Europea.
        </p>
        <p>
          Puoi anche rivolgerti agli organismi di risoluzione alternativa delle controversie (ADR) previsti
          dagli artt. 141 e seguenti del Codice del Consumo.
        </p>
      </Section>

      <Section title="13. Contatti">
        <p>
          Per domande su questi Termini scrivi a <Fill value={LEGAL.contactEmail} label="email di contatto da completare" />.
        </p>
      </Section>
    </LegalPage>
  );
}
