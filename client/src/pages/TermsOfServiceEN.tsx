import { Link } from "wouter";
import { LegalPage, Section, Fill } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export default function TermsOfServiceEN() {
  return (
    <LegalPage
      title="Terms of Service"
      updated={`Last updated: ${LEGAL.lastUpdatedEn}`}
      switchHref="/terms"
      switchLabel="Italiano"
    >
      <Section title="1. Who we are and acceptance">
        <p>
          "Armadio" (the "App") is provided by <Fill value={LEGAL.controllerName} label="name or company to be completed" />,
          based at <Fill value={LEGAL.controllerAddress} label="address to be completed" />. By creating an account
          you accept these Terms. If you do not accept them, do not use the App. If this version differs
          from the Italian one, the Italian version prevails.
        </p>
      </Section>

      <Section title="2. The service">
        <p>The App lets you:</p>
        <ul>
          <li>catalogue your clothes, shoes and accessories with photos and details;</li>
          <li>build outfits and plan them in a calendar;</li>
          <li>use artificial intelligence features: item recognition from photos, outfit suggestions based on occasion, weather and preferences, and a style advisor;</li>
          <li>get an indicative size estimate.</li>
        </ul>
        <p>
          The App is currently free. Some features, in particular artificial intelligence features, may
          become paid in the future: in that case you will be informed of prices and conditions in
          advance, and nothing will be charged without your explicit consent.
        </p>
      </Section>

      <Section title="3. Account">
        <ul>
          <li>You must be at least 14 years old to sign up.</li>
          <li>You must provide a valid email address and keep it up to date.</li>
          <li>You are responsible for keeping your password confidential and for activity on your account. If you think someone has accessed it, change your password from the Profile page right away.</li>
          <li>You can delete your account at any time from the Profile page: your data is deleted as described in the <Link href="/privacy/en">Privacy Policy</Link>.</li>
        </ul>
      </Section>

      <Section title="4. Acceptable use">
        <p>When using the App you agree not to:</p>
        <ul>
          <li>upload illegal or offensive content, or content that infringes others' rights (for example photos of other people without their consent);</li>
          <li>try to access other users' accounts or data, or circumvent security measures and usage limits;</li>
          <li>use the App in an automated way or for unauthorised commercial purposes;</li>
          <li>interfere with the App's operation or distribute malicious software.</li>
        </ul>
      </Section>

      <Section title="5. Your content">
        <p>
          The photos and data you upload remain yours. You only grant us a non-exclusive, free,
          non-transferable permission to store and process them (including through the providers listed
          in the Privacy Policy, such as the artificial intelligence service) for the sole purpose of
          letting you use the App. The permission ends when you delete the content or your account. Your
          content is not visible to other users.
        </p>
        <p>
          You are responsible for the content you upload and confirm you have the right to do so. We may
          remove content that breaches these Terms.
        </p>
      </Section>

      <Section title="6. Artificial intelligence">
        <p>
          AI features rely on third-party services (OpenAI). Results are generated automatically and may
          contain errors, for example when recognising an item or suggesting a combination: the final
          choice is always yours.
        </p>
        <p>
          To keep the service available to everyone, AI requests are subject to usage limits (for example
          a maximum number of requests per day). The App tells you when you reach a limit.
        </p>
      </Section>

      <Section title="7. Service availability">
        <p>
          We do our best to keep the App running without interruption, but there may be pauses for
          maintenance, updates or technical problems, including those of external providers. We may
          change or discontinue individual features; if we were to close the service, we would give you
          reasonable notice so you can download your data.
        </p>
      </Section>

      <Section title="8. Liability">
        <p>
          To the extent permitted by law, we are not liable for indirect damages arising from the use of,
          or inability to use, the App. This limitation does not apply in cases of wilful misconduct or
          gross negligence and does not reduce your rights under applicable consumer law.
        </p>
      </Section>

      <Section title="9. Account suspension">
        <p>
          In case of serious or repeated breaches of these Terms we may suspend or close the account,
          telling you the reason where possible.
        </p>
      </Section>

      <Section title="10. Intellectual property">
        <p>
          The App's software, design and brand belong to its owner. You may use the App for personal use
          only; you may not copy, modify or resell it.
        </p>
      </Section>

      <Section title="11. Changes to these Terms">
        <p>
          We may update these Terms. We will notify you of significant changes in the App or by email
          before they take effect. If you do not accept them, you can delete your account.
        </p>
      </Section>

      <Section title="12. Governing law and disputes">
        <p>
          These Terms are governed by Italian law. If you are a consumer, disputes fall under the
          jurisdiction of the courts of your place of residence, and the mandatory protections of the law
          of your EU country of residence still apply.
        </p>
        <p>
          You may also use the alternative dispute resolution (ADR) bodies provided for by Italian consumer
          law (Articles 141 et seq. of the Consumer Code) or by the law of your country.
        </p>
      </Section>

      <Section title="13. Contact">
        <p>
          For questions about these Terms write to <Fill value={LEGAL.contactEmail} label="contact email to be completed" />.
        </p>
      </Section>
    </LegalPage>
  );
}
