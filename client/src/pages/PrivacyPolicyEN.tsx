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
            in encrypted (hashed) form and cannot be read by anyone, including us. To confirm your email we send
            you a link: we store whether and when you confirmed it.
          </li>
          <li>
            <strong>Sign in with Apple or Google:</strong> if you use these buttons, Apple or Google confirm
            your identity and share your email (with Apple this may be a private relay address), your name if
            you choose to share it, and a code that identifies your account with them. We never receive your
            Apple or Google password.
          </li>
          <li>
            <strong>Wardrobe content:</strong> photos of your items, name, category, colour, brand, season
            and notes; the outfits you create and the days you plan them for. The background of your
            photos is removed by an artificial intelligence model that runs directly on your device: for
            this step the photo is not sent to any external service.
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
            <strong>Premium subscription:</strong> if you subscribe, payment is made through Apple's App Store
            or Google Play. We never receive or store your card details: we only receive the subscription
            status (plan, expiry, free trial, renewal or cancellation).
          </li>
          <li>
            <strong>Rewarded ads:</strong> without Premium you can choose to watch a short video to get one
            extra Stylist AI creation. Only in that case does Google AdMob process the device data described in
            section 4. We keep how many videos you watched today and the code of the confirmation sent by Google.
          </li>
          <li>
            <strong>Usage statistics:</strong> to understand how many people use the app and which features
            matter, we count the days the app is opened and how often features are used (for example "outfit
            saved" or "Dress me"). Instead of your account we use a pseudonymous code computed with a secret
            key on our server; we do not record what your items or outfits contain and we use no external
            analytics services.
          </li>
          <li>
            <strong>Friends' opinions:</strong> if you use "Ask for an opinion", we store the collage image you
            chose, the question and, if you want, your name, and create a random link. Anyone who opens the link
            sees only these. For the people who answer we store their answer, their comment and name if they write
            them, and a random code from their browser so they can change their mind; we ask for no email or account.
            Anyone who receives the link can report inappropriate content: we store the reason, any note and the same
            random code, and pass it to the people who run the app together with the question and the email of the
            account that posted it, so they can review it.
          </li>
          <li>
            <strong>Notifications:</strong> if you turn them on, the reminders (morning outfit, events, trips, day
            streak) are prepared by your phone with data already in the app: we use no external notification
            services and send data to no one. You can turn them off at any time.
          </li>
          <li>
            <strong>Error reports:</strong> if the app crashes or hits an error, it sends us the error message,
            the page where it happened, the app version and the device and browser type, without your name,
            your email or your wardrobe content.
          </li>
          <li>
            <strong>Messages you send us:</strong> if you use "Write to us", the message text, the email to
            reply to, your account email and, if you choose, technical details (version, device, page). If you
            report an AI answer, we receive the reason, any note, the text of the answer and your account email.
          </li>
          <li>
            <strong>Permission for AI:</strong> if you give it, we store the date you gave it. Without permission we
            send nothing to OpenAI and AI features stay off; you can withdraw it from You › Account and data ›
            AI and privacy.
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
            <strong>Premium subscription</strong> (activation, renewal, cancellation): performance of a
            contract, Art. 6(1)(b) GDPR.
          </li>
          <li>
            <strong>Rewarded ads:</strong> a video only starts if you choose it. Personalised ads require your
            consent (Art. 6(1)(a) GDPR and Art. 122 of Legislative Decree 196/2003), which we ask with Google's
            form at first launch and which you can change at any time in Profile, "Preferenze pubblicità". If you
            don't consent, you only see non-personalised or limited ads. On iPhone we also ask for Apple's
            tracking permission.
          </li>
          <li>
            <strong>Sign in with Apple or Google:</strong> performance of the contract, Art. 6(1)(b) GDPR (it is
            the sign-in method you choose).
          </li>
          <li>
            <strong>Pseudonymous usage statistics and error reports</strong> to improve the app and fix
            problems: legitimate interest, Art. 6(1)(f) GDPR. You can object at any time by writing to us
            (section 7).
          </li>
          <li>
            <strong>Friends' opinions:</strong> performance of the contract for the person asking (Art. 6(1)(b)
            GDPR); for the person answering, their consent given by sending the answer (Art. 6(1)(a) GDPR).
          </li>
          <li>
            <strong>Replying to your messages</strong> sent with "Write to us": performance of the contract
            and legitimate interest, Art. 6(1)(b) and 6(1)(f) GDPR.
          </li>
          <li>
            <strong>Security and abuse prevention</strong> (limits on sign-in attempts and AI requests,
            technical logs): legitimate interest, Art. 6(1)(f) GDPR.
          </li>
          <li>
            <strong>Legal obligations</strong>, where applicable: Art. 6(1)(c) GDPR.
          </li>
        </ul>
        <p>
          We do not sell your data or share it with advertisers. Your wardrobe, photos, style preferences and
          colour analysis are never used for advertising. With Premium you see no ads.
        </p>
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
            stored: we keep only the resulting colour season. OpenAI also runs an automatic filter on the photos,
            question and comments of "Ask for an opinion" before they are shared, to block inappropriate content. See{" "}
            <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">OpenAI's privacy policy</a>.
          </li>
          <li>
            <strong>Apple</strong> (App Store) and <strong>Google</strong> (Google Play): they handle the Premium
            subscription payment as sellers, under their own privacy policies. They receive your Apple or Google
            account data, not the app's content.
          </li>
          <li>
            <strong>RevenueCat</strong> (USA): tells us the status of subscriptions bought through the stores.
            It receives an anonymous user code and purchase data, not your name, email or wardrobe. See{" "}
            <a href="https://www.revenuecat.com/privacy" target="_blank" rel="noopener noreferrer">RevenueCat's privacy policy</a>.
          </li>
          <li>
            <strong>Google AdMob</strong> (Google Ireland Ltd., with transfers to Google LLC, USA): shows rewarded
            videos and confirms to us when a video has been watched. As an independent controller for its own
            advertising purposes, it processes the device's advertising identifier (if you allow it), IP address,
            device model and operating system, and ad interactions. To receive the confirmation we pass it a code
            for your account, never your name or email. See{" "}
            <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses data from partner apps</a>.
          </li>
          <li>
            <strong>Resend</strong> (USA): sending emails to confirm your address and to reset your password (receives your email address and name)
            and forwarding "Write to us" messages to us.
          </li>
          <li>
            <strong>Apple</strong> (Sign in with Apple) and <strong>Google</strong> (Sign in with Google): if you
            choose to sign in this way, they confirm your identity under their own privacy policies. They do not
            receive the app's content.
          </li>
          <li>
            <strong>MET Norway</strong> (Norway, public meteorological institute): weather forecasts. It
            receives from our server only the approximate coordinates of your city (about 1 km), never your
            name, email or IP address. City search runs on our server, with no external service.
          </li>
          <li>
            <strong>Hosting and database:</strong> <Fill value={LEGAL.hostingProviderEn} label="hosting and database provider to be completed" />,
            where your account, content and photos are stored.
          </li>
        </ul>
      </Section>

      <Section title="4a. Links to external sites">
        <p>
          Some buttons, such as "Cercalo su eBay", open third-party sites. When you use them you leave the app
          and that site's privacy policy applies. We only send the search text (item name and colour), not your
          personal data.
        </p>
      </Section>

      <Section title="5. Transfers outside the European Union">
        <p>
          Some providers (OpenAI, Resend, RevenueCat and Google) are located in, or transfer data to, the
          United States, outside the European Economic Area. Render and Neon store the data in Germany, but they are
          companies based in the United States. These transfers rely on the safeguards in Articles 44 et seq. GDPR, such as the provider's participation in the
          EU-US Data Privacy Framework or Standard Contractual Clauses.
        </p>
      </Section>

      <Section title="6. How long we keep data">
        <ul>
          <li>
            <strong>Account and content:</strong> for as long as you have an account. If you delete it, we
            immediately delete your account, items, photos, outfits, calendar and preferences from our database.
          </li>
          <li>
            <strong>Ad and AI usage counters</strong> (videos watched today, latest Google confirmation codes,
            creations used this month): for as long as you have an account; they reset daily or monthly.
          </li>
          <li>
            <strong>Subscription:</strong> the subscription status for as long as you have an account. Deleting
            your account does not cancel the subscription: cancel it in your Apple or Google account settings.
            Payment data is kept by Apple and Google under their terms and legal obligations.
          </li>
          <li><strong>Usage statistics and error reports:</strong> 13 months, then deleted automatically. Statistics are pseudonymous and not linked to your name or email.</li>
          <li><strong>Friends' opinions:</strong> the link expires after 7 days (or sooner if you close it); the question, images and answers are deleted after 30 days, when you delete the question or when you delete your account.</li>
          <li><strong>"Write to us" messages:</strong> 24 months, to follow up on the conversation and reported problems; you can ask us to delete them sooner.</li>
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
          <li>"Preferenze pubblicità" to give or withdraw consent to personalised ads;</li>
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
          other EU countries must meet the minimum age set by their national law. When you sign up we ask you
          to confirm this and we keep the date of that confirmation and of your acceptance of the Terms and
          Privacy Policy. If we find that an account belongs to someone younger, we delete it.
        </p>
      </Section>

      <Section title="9. Security">
        <p>
          We protect data with appropriate technical and organisational measures: hashed passwords,
          encrypted connections (HTTPS), data access limited to the account owner, blocking of repeated
          sign-in attempts, and signing out other devices when you change your password.
        </p>
      </Section>

      <Section title="10. Cookies and device identifiers">
        <p>
          We use a technical session cookie ("armadio.sid"), needed to keep you signed in, and device storage to
          remember preferences such as the weather city. These do not require consent.
        </p>
        <p>
          In the iPhone and Android app, Google AdMob may use the device's advertising identifier and similar
          technologies to show and measure rewarded videos. It uses them for personalisation only with your
          consent, collected with a certified form (IAB TCF) at first launch and changeable in Profile,
          "Preferenze pubblicità". You can also reset or limit the advertising identifier in your phone settings.
          We do not use our own analytics or profiling cookies.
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
