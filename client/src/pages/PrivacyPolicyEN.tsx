import { LegalPage, Section, Fill } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export default function PrivacyPolicyEN() {
  const email = <Fill value={LEGAL.contactEmail} label="contact email to be completed" />;

  return (
    <LegalPage
      title="Privacy Policy"
      updated={`Last updated: ${LEGAL.lastUpdatedEn}`}
      switchHref="/privacy"
      switchLabel="Italiano"
    >
      <p>
        This policy explains what personal data the "Armadio" app processes, why, who it is
        shared with and how you can exercise your rights, under Regulation (EU) 2016/679 ("GDPR") and
        Italian Legislative Decree 196/2003. If this version differs from the Italian one, the Italian
        version prevails.
      </p>

      <Section title="1. Data controller">
        <p>
          The data controller is <Fill value={LEGAL.controllerName} label="name or company to be completed" />,
          based at <Fill value={LEGAL.controllerAddress} label="address to be completed" />.
        </p>
        <p>For any privacy request, write to: {email}.</p>
      </Section>

      <Section title="2. Data we process">
        <ul>
          <li>
            <strong>Account data:</strong> name, email address and password. The password is stored only
            in encrypted (hashed) form and cannot be read by anyone, including us.
          </li>
          <li>
            <strong>Wardrobe content:</strong> photos of your items, name, category, colour, brand, season
            and notes; the outfits you create and the days you plan them for.
          </li>
          <li>
            <strong>Style preferences:</strong> your answers to the initial questionnaire (styles, colours,
            occasions, fit).
          </li>
          <li>
            <strong>Approximate location:</strong> if you allow it, your device location, or one estimated
            from your IP address, or a city you choose, only to show the weather and suggest suitable
            outfits. It is not stored in your account.
          </li>
          <li>
            <strong>Technical data:</strong> a session cookie to keep you signed in, IP address and server
            logs, used for security (for example to block repeated sign-in attempts) and troubleshooting.
          </li>
        </ul>
        <p>
          The app is not designed to collect sensitive data. Please do not upload photos showing
          recognisable people, documents or other personal information.
        </p>
      </Section>

      <Section title="3. Purposes and legal bases">
        <ul>
          <li>
            <strong>Providing the service</strong> (account, wardrobe, outfits, calendar, password
            recovery): performance of a contract, Art. 6(1)(b) GDPR.
          </li>
          <li>
            <strong>Artificial intelligence features</strong> (photo analysis, suggested outfits, style
            advisor) and <strong>use of location</strong> for weather: your consent, Art. 6(1)(a) GDPR,
            given at sign-up and revocable at any time by deleting your account or not using these features.
          </li>
          <li>
            <strong>Security and abuse prevention</strong> (limits on sign-in attempts and AI requests,
            technical logs): legitimate interest, Art. 6(1)(f) GDPR.
          </li>
          <li>
            <strong>Legal obligations</strong>, where applicable: Art. 6(1)(c) GDPR.
          </li>
        </ul>
        <p>We do not use your data for advertising, commercial profiling or sale to third parties.</p>
      </Section>

      <Section title="4. Who we share data with">
        <p>
          To run the app we rely on the following providers, who process data on our behalf and only for
          the stated purpose:
        </p>
        <ul>
          <li>
            <strong>OpenAI</strong> (USA): item recognition from photos, stylist, style advisor, colour analysis
            (armocromia) from a selfie and shopping suggestions. It receives the photos and the information
            about your items and style preferences needed for each request. The colour-analysis selfie is not
            stored: we keep only the resulting colour season. See{" "}
            <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">OpenAI's privacy policy</a>.
          </li>
          <li>
            <strong>FASHN</strong> (United Kingdom): only if you use the Premium virtual fitting room and
            give your consent. It receives your full-body photo and the photo of the item to try on, and
            returns the try-on image. Your photo and try-ons stay in your account and you can delete them
            at any time from the fitting room. FASHN keeps request records: to ask for their deletion,
            write to us or to legal@fashn.ai. See{" "}
            <a href="https://fashn.ai/privacy" target="_blank" rel="noopener noreferrer">FASHN's privacy policy</a>.
          </li>
          <li>
            <strong>Shopify</strong> (Canada): when you open a suggested item, the item name is sent to the
            Shopify catalog to show you products from shops. We don't send your name, email or wardrobe.
            Product photos are loaded from Shopify's servers when you view them. See{" "}
            <a href="https://www.shopify.com/legal/privacy" target="_blank" rel="noopener noreferrer">Shopify's privacy policy</a>.
          </li>
          <li>
            <strong>Resend</strong> (USA): sending password reset emails (receives your email address and name).
          </li>
          <li>
            <strong>Open-Meteo</strong> (Switzerland): weather and city search. It receives the city you
            search for, or approximate coordinates if you choose to use your location.
          </li>
          <li>
            <strong>Hosting and database:</strong> <Fill value={LEGAL.hostingProvider} label="hosting and database provider to be completed" />,
            where your account, content and photos are stored.
          </li>
        </ul>
      </Section>

      <Section title="5. Transfers outside the European Union">
        <p>
          Some providers are located outside the European Economic Area. Switzerland and
          Canada benefit from a European Commission adequacy decision. Transfers to the United States
          rely on the safeguards in Articles 44 et seq. GDPR, such as the provider's participation in the
          EU-US Data Privacy Framework or Standard Contractual Clauses.
        </p>
      </Section>

      <Section title="6. How long we keep data">
        <ul>
          <li>
            <strong>Account and content:</strong> for as long as you have an account. If you delete it, we
            immediately delete your account, items, photos, outfits, calendar and preferences from our database.
          </li>
          <li><strong>Deleted items:</strong> the photo is deleted together with the item.</li>
          <li><strong>Password reset links:</strong> valid for 1 hour and usable only once.</li>
          <li><strong>Session cookie:</strong> up to 30 days, or until you sign out.</li>
          <li><strong>Technical logs:</strong> only as long as strictly necessary for security and troubleshooting.</li>
          <li>Any backup copies held by the hosting provider are overwritten according to the provider's schedule.</li>
        </ul>
      </Section>

      <Section title="7. Your rights">
        <p>
          You have the right to access, rectify and erase your data, restrict or object to processing,
          receive your data in a portable format, and withdraw consent at any time without affecting
          processing already carried out (Articles 15-22 GDPR).
        </p>
        <p>You can exercise many of these rights directly in the app, on the Profile page:</p>
        <ul>
          <li>"Modifica nome" and "Cambia email" to correct your data;</li>
          <li>"Scarica i miei dati" to download a copy of all your data in JSON format;</li>
          <li>"Elimina account" to delete your account and all content.</li>
        </ul>
        <p>
          For other requests write to {email}. You also have the right to lodge a complaint with the
          Italian Data Protection Authority (
          <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">www.garanteprivacy.it</a>)
          or the authority of your EU country of residence.
        </p>
      </Section>

      <Section title="8. Minimum age">
        <p>
          You must be at least 14 years old to sign up, the minimum age in Italy to consent on your own to
          data processing in online services (Art. 2-quinquies of Legislative Decree 196/2003). Users in
          other EU countries must meet the minimum age set by their national law.
        </p>
      </Section>

      <Section title="9. Security">
        <p>
          We protect data with appropriate technical and organisational measures: hashed passwords,
          encrypted connections (HTTPS), data access limited to the account owner, blocking of repeated
          sign-in attempts, and signing out other devices when you change your password.
        </p>
      </Section>

      <Section title="10. Cookies">
        <p>
          We only use a technical session cookie ("armadio.sid"), needed to keep you signed in, and browser
          storage to remember the city chosen for the weather. We do not use profiling, analytics or
          third-party cookies, so no cookie consent is required.
        </p>
      </Section>

      <Section title="11. Changes">
        <p>
          We may update this policy. We will notify you of significant changes in the app or by email. The
          date of the latest update is shown at the top.
        </p>
      </Section>
    </LegalPage>
  );
}
