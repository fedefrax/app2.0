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
          <li>catalogare i tuoi capi, scarpe, accessori e trucchi con foto e dettagli;</li>
          <li>comporre outfit, pianificarli in agenda e preparare la valigia per i viaggi;</li>
          <li>usare funzioni di intelligenza artificiale: riconoscimento dei capi da foto e video, outfit suggeriti in base a occasione, meteo e gusti (Stylist AI), assistente "Filo", armocromia e consulente di stile;</li>
          <li>seguire obiettivi, guadagnare punti e salire di livello;</li>
          <li>calcolare indicativamente la tua taglia.</li>
        </ul>
        <p>
          L'App si usa gratis. Alcune funzioni sono riservate all'abbonamento Premium (punto 3) o hanno
          limiti di utilizzo per chi non lo ha (punto 6).
        </p>
      </Section>

      <Section title="3. Abbonamento Premium">
        <ul>
          <li>
            Il Premium sblocca armocromia, consulente di stile, trucco su misura, temi e icone aggiuntivi e
            limiti più alti per lo Stylist AI e per Filo. L'elenco aggiornato è nella pagina Premium dell'App.
          </li>
          <li>
            Si acquista dentro l'App con l'App Store di Apple o con Google Play, con rinnovo mensile o annuale.
            Prezzo, durata e IVA sono mostrati nell'App e nello store prima dell'acquisto (al momento 6,99 € al
            mese o 49,99 € all'anno, IVA inclusa).
          </li>
          <li>
            Al primo abbonamento può esserci una prova gratuita (oggi di 7 giorni). Se non la disdici almeno
            24 ore prima che finisca, parte il pagamento del piano scelto.
          </li>
          <li>
            L'abbonamento si rinnova automaticamente alla scadenza, salvo disdetta almeno 24 ore prima. Lo
            disdici dalle impostazioni del tuo account Apple o Google (in App: Premium, "Gestisci o disdici"):
            il Premium resta attivo fino alla fine del periodo già pagato.
          </li>
          <li>
            Eliminare l'account non disdice l'abbonamento: va disdetto dalle impostazioni dello store.
          </li>
          <li>
            Pagamenti, rimborsi e recesso sono gestiti da Apple o da Google secondo le loro condizioni. Restano
            salvi i diritti che la legge ti riconosce come consumatore.
          </li>
          <li>
            Se cambiamo il prezzo, te lo comunichiamo prima tramite lo store; il nuovo prezzo vale dal rinnovo
            successivo e, quando lo store lo richiede, solo se lo accetti.
          </li>
        </ul>
      </Section>

      <Section title="4. Account">
        <ul>
          <li>Per registrarti devi avere almeno 14 anni.</li>
          <li>Devi fornire un indirizzo email valido e tenerlo aggiornato.</li>
          <li>Sei responsabile della riservatezza della tua password e di quanto avviene con il tuo account. Se pensi che qualcuno vi abbia avuto accesso, cambia subito la password dal Profilo.</li>
          <li>Puoi eliminare l'account in qualsiasi momento dal Profilo: i tuoi dati vengono cancellati come descritto nella <Link href="/privacy">Privacy Policy</Link>.</li>
        </ul>
      </Section>

      <Section title="5. Regole d'uso">
        <p>Usando l'App ti impegni a non:</p>
        <ul>
          <li>caricare contenuti illegali, offensivi o che violano diritti di altri (ad esempio foto di altre persone senza il loro consenso);</li>
          <li>tentare di accedere ad account o dati di altri utenti, o aggirare le misure di sicurezza e i limiti di utilizzo;</li>
          <li>usare l'App in modo automatizzato o per scopi commerciali non autorizzati;</li>
          <li>ottenere punti, livelli o ricompense con trucchi, più account o strumenti automatici;</li>
          <li>interferire con il funzionamento dell'App o diffondere software dannoso.</li>
        </ul>
        <p>
          Con "Chiedi un parere" crei un link pubblico: chiunque lo riceva può vedere l'immagine e la domanda e
          rispondere. Condividilo solo con persone di cui ti fidi e non usarlo per spam o per raccogliere dati di
          altri. Puoi chiudere o cancellare il link in qualsiasi momento; scade comunque dopo 7 giorni.
        </p>
      </Section>

      <Section title="6. Intelligenza artificiale e limiti di utilizzo">
        <p>
          Le funzioni AI si basano su servizi di terze parti (OpenAI). I risultati sono generati
          automaticamente e possono contenere errori, ad esempio nel riconoscere un capo o nel suggerire un
          abbinamento: valuta sempre tu le tue scelte. L'armocromia e il consulente danno consigli di stile,
          non pareri professionali.
        </p>
        <p>
          Per garantire il servizio a tutti, le funzioni AI hanno limiti di utilizzo, più alti con il Premium
          (ad esempio un numero di creazioni dello Stylist AI al mese o al giorno). I limiti aggiornati sono
          indicati nell'App, che ti avvisa quando li raggiungi.
        </p>
      </Section>

      <Section title="7. Punti, livelli e video con ricompensa">
        <ul>
          <li>
            Punti, livelli, medaglie e premi (ad esempio temi di colore o un giorno di Premium) servono solo
            dentro l'App: non hanno valore in denaro, non si possono cedere né convertire.
          </li>
          <li>
            Se non hai il Premium, puoi scegliere di guardare un breve video pubblicitario per ottenere una
            ricompensa, ad esempio una creazione in più dello Stylist AI. Guardarlo è sempre facoltativo, c'è
            un numero massimo di video al giorno e la ricompensa arriva solo se il video viene completato e
            confermato dal fornitore della pubblicità.
          </li>
          <li>
            Possiamo cambiare o sospendere punti, premi e video con ricompensa, senza togliere i premi già
            ottenuti salvo in caso di abuso.
          </li>
        </ul>
      </Section>

      <Section title="8. I tuoi contenuti">
        <p>
          Le foto e i dati che carichi restano tuoi. Ci concedi solo il permesso, non esclusivo, gratuito e
          non trasferibile, di conservarli ed elaborarli (anche tramite i fornitori indicati nella Privacy
          Policy, come il servizio di intelligenza artificiale) al solo scopo di farti usare l'App. Il
          permesso termina quando elimini i contenuti o l'account. I tuoi contenuti non sono visibili ad
          altri utenti e non li usiamo per la pubblicità.
        </p>
        <p>
          Sei responsabile dei contenuti che carichi e garantisci di avere il diritto di farlo.
          Possiamo rimuovere contenuti che violano questi Termini.
        </p>
      </Section>

      <Section title="9. Link e siti di terzi">
        <p>
          Alcuni pulsanti, come "Cercalo su eBay" o i collegamenti per vendere un capo, aprono siti di terzi.
          Non siamo parte degli acquisti o delle vendite che fai lì: valgono le condizioni di quei siti.
          Prezzi e valori indicati nell'App sono solo stime.
        </p>
      </Section>

      <Section title="10. Disponibilità del servizio">
        <p>
          Facciamo il possibile perché l'App funzioni senza interruzioni, ma potrebbero esserci pause per
          manutenzione, aggiornamenti o problemi tecnici, anche dei fornitori esterni. Possiamo modificare
          o interrompere singole funzioni; se dovessimo chiudere il servizio, te lo comunicheremo con un
          preavviso ragionevole così da permetterti di scaricare i tuoi dati e di disdire l'abbonamento.
        </p>
      </Section>

      <Section title="11. Responsabilità">
        <p>
          Nei limiti consentiti dalla legge, non rispondiamo di danni indiretti derivanti dall'uso dell'App
          o dall'impossibilità di usarla. Questa limitazione non si applica in caso di dolo o colpa grave
          e non riduce i diritti che ti riconosce il Codice del Consumo (D.lgs. 206/2005).
        </p>
      </Section>

      <Section title="12. Sospensione dell'account">
        <p>
          In caso di violazioni gravi o ripetute di questi Termini possiamo sospendere o chiudere
          l'account, comunicandotene il motivo quando possibile.
        </p>
      </Section>

      <Section title="13. Proprietà intellettuale">
        <p>
          Il software, il design e il marchio dell'App appartengono al titolare. Puoi usare l'App solo per
          uso personale; non puoi copiarla, modificarla o rivenderla.
        </p>
      </Section>

      <Section title="14. Modifiche ai Termini">
        <p>
          Possiamo aggiornare questi Termini. Ti avviseremo delle modifiche importanti nell'App o via email
          prima che entrino in vigore. Se non le accetti, puoi eliminare l'account.
        </p>
      </Section>

      <Section title="15. Legge applicabile e controversie">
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

      <Section title="16. Contatti">
        <p>
          Per domande su questi Termini scrivi a <Fill value={LEGAL.contactEmail} label="email di contatto da completare" />.
        </p>
      </Section>
    </LegalPage>
  );
}
