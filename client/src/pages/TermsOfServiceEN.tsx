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
          <li>catalogue your clothes, shoes, accessories and make-up with photos and details;</li>
          <li>build outfits, plan them in a calendar and pack for trips;</li>
          <li>use artificial intelligence features: item recognition from photos and videos, outfit suggestions based on occasion, weather and taste (Stylist AI), the "Filo" assistant, colour analysis (armocromia) and a style advisor;</li>
          <li>follow goals, earn points and level up;</li>
          <li>get an indicative size estimate.</li>
        </ul>
        <p>
          The App is free to use. Some features are reserved for the Premium subscription (section 3) or have
          usage limits for non-subscribers (section 6).
        </p>
      </Section>

      <Section title="3. Premium subscription">
        <ul>
          <li>
            Premium unlocks colour analysis, the style advisor, tailored make-up, extra themes and icons, and higher
            limits for Stylist AI and Filo. The current list is on the App's Premium page.
          </li>
          <li>
            It is purchased in the App through Apple's App Store or Google Play, renewing monthly or yearly. Price,
            duration and VAT are shown in the App and in the store before purchase (currently €6.99 per month or
            €49.99 per year, VAT included).
          </li>
          <li>
            Your first subscription may include a free trial (currently 7 days). Unless you cancel at least 24 hours
            before it ends, payment for the chosen plan starts.
          </li>
          <li>
            The subscription renews automatically unless cancelled at least 24 hours before the end of the period.
            Cancel it in your Apple or Google account settings (in the App: Premium, "Gestisci o disdici"): Premium
            stays active until the end of the period already paid.
          </li>
          <li>Deleting your account does not cancel the subscription: cancel it in the store settings.</li>
          <li>
            Payments, refunds and withdrawal are handled by Apple or Google under their terms. Your statutory consumer
            rights are not affected.
          </li>
          <li>
            If we change the price, we will tell you in advance through the store; the new price applies from the
            next renewal and, where the store requires it, only if you accept it.
          </li>
        </ul>
      </Section>

      <Section title="4. Account">
        <ul>
          <li>You must be at least 14 years old to sign up.</li>
          <li>You must provide a valid email address and keep it up to date.</li>
          <li>You are responsible for keeping your password confidential and for activity on your account. If you think someone has accessed it, change your password from the Profile page right away.</li>
          <li>You can delete your account at any time from the Profile page: your data is deleted as described in the <Link href="/privacy/en">Privacy Policy</Link>.</li>
        </ul>
      </Section>

      <Section title="5. Acceptable use">
        <p>When using the App you agree not to:</p>
        <ul>
          <li>upload illegal or offensive content, or content that infringes others' rights (for example photos of other people without their consent);</li>
          <li>try to access other users' accounts or data, or circumvent security measures and usage limits;</li>
          <li>use the App in an automated way or for unauthorised commercial purposes;</li>
          <li>obtain points, levels or rewards through tricks, multiple accounts or automated tools;</li>
          <li>interfere with the App's operation or distribute malicious software.</li>
        </ul>
        <p>
          "Ask for an opinion" creates a public link: anyone who receives it can see the image and the question and
          answer. Share it only with people you trust and do not use it for spam or to collect other people's data.
          You can close or delete the link at any time; it expires after 7 days anyway.
        </p>
      </Section>

      <Section title="6. Artificial intelligence and usage limits">
        <p>
          AI features rely on third-party services (OpenAI). Results are generated automatically and may
          contain errors, for example when recognising an item or suggesting a combination: the final
          choice is always yours. Colour analysis and the style advisor give style tips, not professional advice.
        </p>
        <p>
          To keep the service available to everyone, AI features have usage limits, higher with Premium (for
          example a number of Stylist AI creations per month or per day). Current limits are shown in the App,
          which tells you when you reach them.
        </p>
      </Section>

      <Section title="7. Points, levels and rewarded videos">
        <ul>
          <li>
            Points, levels, medals and rewards (for example colour themes or a day of Premium) only work inside the
            App: they have no cash value and cannot be transferred or exchanged.
          </li>
          <li>
            Without Premium, you can choose to watch a short advertising video to get a reward, for example one extra
            Stylist AI creation. Watching is always optional, there is a daily maximum, and the reward is given only if
            the video is completed and confirmed by the advertising provider.
          </li>
          <li>
            We may change or suspend points, rewards and rewarded videos, without removing rewards already earned
            except in case of abuse.
          </li>
        </ul>
      </Section>

      <Section title="8. Your content">
        <p>
          The photos and data you upload remain yours. You only grant us a non-exclusive, free,
          non-transferable permission to store and process them (including through the providers listed
          in the Privacy Policy, such as the artificial intelligence service) for the sole purpose of
          letting you use the App. The permission ends when you delete the content or your account. Your
          content is not visible to other users and we do not use it for advertising.
        </p>
        <p>
          You are responsible for the content you upload and confirm you have the right to do so. We may
          remove content that breaches these Terms.
        </p>
      </Section>

      <Section title="9. Third-party links and sites">
        <p>
          Some buttons, such as "Cercalo su eBay" or the links to sell an item, open third-party sites. We are not a
          party to purchases or sales you make there: those sites' terms apply. Prices and values shown in the App
          are estimates only.
        </p>
      </Section>

      <Section title="10. Service availability">
        <p>
          We do our best to keep the App running without interruption, but there may be pauses for
          maintenance, updates or technical problems, including those of external providers. We may
          change or discontinue individual features; if we were to close the service, we would give you
          reasonable notice so you can download your data and cancel your subscription.
        </p>
      </Section>

      <Section title="11. Liability">
        <p>
          To the extent permitted by law, we are not liable for indirect damages arising from the use of,
          or inability to use, the App. This limitation does not apply in cases of wilful misconduct or
          gross negligence and does not reduce your rights under applicable consumer law.
        </p>
      </Section>

      <Section title="12. Account suspension">
        <p>
          In case of serious or repeated breaches of these Terms we may suspend or close the account,
          telling you the reason where possible.
        </p>
      </Section>

      <Section title="13. Intellectual property">
        <p>
          The App's software, design and brand belong to its owner. You may use the App for personal use
          only; you may not copy, modify or resell it.
        </p>
      </Section>

      <Section title="14. Changes to these Terms">
        <p>
          We may update these Terms. We will notify you of significant changes in the App or by email
          before they take effect. If you do not accept them, you can delete your account.
        </p>
      </Section>

      <Section title="15. Governing law and disputes">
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

      <Section title="16. Contact">
        <p>
          For questions about these Terms write to <Fill value={LEGAL.contactEmail} label="contact email to be completed" />.
        </p>
      </Section>
    </LegalPage>
  );
}
