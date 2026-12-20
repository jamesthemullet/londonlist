import Head from 'next/head';
import Link from 'next/link';
import { buildOgImageUrl } from '../lib/og-image';
import { SITE_URL } from '../lib/site';
import styles from './legal.module.css';

const LAST_UPDATED = '8 December 2026';

export default function PrivacyPolicyPage() {
  const ogImage = buildOgImageUrl({ title: 'Privacy Policy — London List' }, SITE_URL);
  return (
    <>
      <Head>
        <title>Privacy Policy — London List</title>
        <meta
          name="description"
          content="London List privacy policy. Learn how we collect, use, and protect your personal data."
        />
        <link rel="canonical" href={`${SITE_URL}/privacy-policy`} />
        <meta property="og:title" key="og:title" content="Privacy Policy — London List" />
        <meta property="og:description" key="og:description" content="London List privacy policy." />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/privacy-policy`} />
        <meta property="og:image" key="og:image" content={ogImage} />
      </Head>
      <div className={styles.main}>
        <h1 className={styles.heading}>Privacy Policy</h1>
        <p className={styles.meta}>Last updated: {LAST_UPDATED}</p>

        <section className={styles.section} aria-labelledby="intro-heading">
          <div className={styles.body}>
            <p>
              London List (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to
              protecting your personal data. This policy explains what information we collect, how we
              use it, and your rights under UK GDPR and the Data Protection Act 2018.
            </p>
            <p>
              By using London List you agree to this policy. If you have questions, contact us at{' '}
              <a href="mailto:hello@londonlist.co.uk">hello@londonlist.co.uk</a>.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="collect-heading">
          <h2 id="collect-heading" className={styles.sectionHeading}>
            What data we collect
          </h2>
          <div className={styles.body}>
            <p>
              We collect only the data needed to provide the service:
            </p>
            <ul>
              <li>
                <strong>Account data:</strong> your username, email address, and hashed password
                when you register.
              </li>
              <li>
                <strong>Content data:</strong> the lists, place names, notes, and completion
                records you create.
              </li>
              <li>
                <strong>Payment data:</strong> subscription status (Pro or Free). Payment card
                details are handled by Stripe and never stored by us.
              </li>
              <li>
                <strong>Usage data:</strong> view counts on your public lists and your monthly
                activity streak.
              </li>
              <li>
                <strong>Technical data:</strong> server logs (IP address, browser type, pages
                visited) retained for up to 30 days for security and debugging.
              </li>
              <li>
                <strong>Cookies:</strong> a single session cookie (&ldquo;token&rdquo;) that keeps
                you logged in. No tracking or advertising cookies.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="use-heading">
          <h2 id="use-heading" className={styles.sectionHeading}>
            How we use your data
          </h2>
          <div className={styles.body}>
            <ul>
              <li>To provide and improve the London List service.</li>
              <li>To process your subscription via Stripe.</li>
              <li>To send transactional emails (password reset, subscription receipts).</li>
              <li>To detect and prevent fraud or abuse.</li>
              <li>To comply with legal obligations.</li>
            </ul>
            <p>
              We do not sell your data. We do not use your data for advertising.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="sharing-heading">
          <h2 id="sharing-heading" className={styles.sectionHeading}>
            Who we share data with
          </h2>
          <div className={styles.body}>
            <p>We share data only with the third-party processors listed below:</p>
            <ul>
              <li>
                <strong>Stripe</strong> — payment processing. Stripe&rsquo;s privacy policy is at{' '}
                <a
                  href="https://stripe.com/gb/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  stripe.com/gb/privacy
                </a>
                .
              </li>
              <li>
                <strong>Cloudflare</strong> — web hosting and edge infrastructure.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="retention-heading">
          <h2 id="retention-heading" className={styles.sectionHeading}>
            Data retention
          </h2>
          <div className={styles.body}>
            <p>
              We keep your account data for as long as your account is active. If you delete your
              account, all your data is permanently deleted within 30 days. Server logs are deleted
              after 30 days. Stripe retains payment records as required by financial regulations.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="rights-heading">
          <h2 id="rights-heading" className={styles.sectionHeading}>
            Your rights
          </h2>
          <div className={styles.body}>
            <p>Under UK GDPR you have the right to:</p>
            <ul>
              <li>
                <strong>Access</strong> — request a copy of the personal data we hold about you.
              </li>
              <li>
                <strong>Rectification</strong> — ask us to correct inaccurate data.
              </li>
              <li>
                <strong>Erasure</strong> — ask us to delete your data (you can also do this via
                Account Settings &rarr; Delete account).
              </li>
              <li>
                <strong>Portability</strong> — request your data in a structured, machine-readable
                format.
              </li>
              <li>
                <strong>Object</strong> — object to processing based on legitimate interests.
              </li>
            </ul>
            <p>
              To exercise any of these rights, email{' '}
              <a href="mailto:hello@londonlist.co.uk">hello@londonlist.co.uk</a>. We will respond
              within 30 days. You also have the right to lodge a complaint with the{' '}
              <a
                href="https://ico.org.uk"
                target="_blank"
                rel="noopener noreferrer"
              >
                Information Commissioner&rsquo;s Office (ICO)
              </a>
              .
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="cookies-heading">
          <h2 id="cookies-heading" className={styles.sectionHeading}>
            Cookies
          </h2>
          <div className={styles.body}>
            <p>
              We use a single strictly-necessary cookie (&ldquo;token&rdquo;) to keep you logged
              in. This cookie is not used for tracking or advertising. No third-party cookies are
              set by London List.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="changes-heading">
          <h2 id="changes-heading" className={styles.sectionHeading}>
            Changes to this policy
          </h2>
          <div className={styles.body}>
            <p>
              We may update this policy from time to time. When we make significant changes we will
              update the &ldquo;Last updated&rdquo; date above. Continued use of the service after
              changes constitutes acceptance of the revised policy.
            </p>
          </div>
        </section>

        <div className={styles.contact}>
          <h2 className={styles.contactHeading}>Contact us</h2>
          <p className={styles.contactText}>
            For privacy questions or data requests:{' '}
            <a href="mailto:hello@londonlist.co.uk">hello@londonlist.co.uk</a>
            <br />
            See also our{' '}
            <Link href="/terms-of-service">Terms of Service</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
