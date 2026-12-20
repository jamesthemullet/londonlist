import Head from 'next/head';
import Link from 'next/link';
import { buildOgImageUrl } from '../lib/og-image';
import { SITE_URL } from '../lib/site';
import styles from './legal.module.css';

const LAST_UPDATED = '8 December 2026';

export default function TermsOfServicePage() {
  const ogImage = buildOgImageUrl({ title: 'Terms of Service — London List' }, SITE_URL);
  return (
    <>
      <Head>
        <title>Terms of Service — London List</title>
        <meta
          name="description"
          content="London List terms of service. Read our terms before using the service."
        />
        <link rel="canonical" href={`${SITE_URL}/terms-of-service`} />
        <meta property="og:title" key="og:title" content="Terms of Service — London List" />
        <meta property="og:description" key="og:description" content="London List terms of service." />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/terms-of-service`} />
        <meta property="og:image" key="og:image" content={ogImage} />
      </Head>
      <div className={styles.main}>
        <h1 className={styles.heading}>Terms of Service</h1>
        <p className={styles.meta}>Last updated: {LAST_UPDATED}</p>

        <section className={styles.section}>
          <div className={styles.body}>
            <p>
              By accessing or using London List (&ldquo;the Service&rdquo;) you agree to be bound
              by these Terms of Service. Please read them carefully. If you do not agree, do not
              use the Service.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="service-heading">
          <h2 id="service-heading" className={styles.sectionHeading}>
            1. The Service
          </h2>
          <div className={styles.body}>
            <p>
              London List is a web application that lets you create, track, and share curated lists
              of places to visit in London. The Service is provided &ldquo;as is&rdquo; without
              warranty of any kind. We may update or modify the Service at any time.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="accounts-heading">
          <h2 id="accounts-heading" className={styles.sectionHeading}>
            2. Your account
          </h2>
          <div className={styles.body}>
            <ul>
              <li>You must be 13 years or older to create an account.</li>
              <li>
                You are responsible for keeping your password secure. We are not liable for
                unauthorised access resulting from your failure to protect your credentials.
              </li>
              <li>
                You may not create accounts for others without their permission or use the Service
                for unlawful purposes.
              </li>
              <li>
                We reserve the right to suspend or terminate accounts that violate these Terms.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="content-heading">
          <h2 id="content-heading" className={styles.sectionHeading}>
            3. Your content
          </h2>
          <div className={styles.body}>
            <p>
              You retain ownership of the lists and notes you create. By making a list public you
              grant London List a non-exclusive, royalty-free licence to display that content on
              the Service and in search engines.
            </p>
            <p>You must not post content that is:</p>
            <ul>
              <li>Unlawful, harmful, threatening, or harassing.</li>
              <li>Infringing on third-party intellectual property rights.</li>
              <li>Spam or misleading information.</li>
            </ul>
            <p>
              We reserve the right to remove content that violates these Terms.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="subscriptions-heading">
          <h2 id="subscriptions-heading" className={styles.sectionHeading}>
            4. Subscriptions and payments
          </h2>
          <div className={styles.body}>
            <p>
              London List offers a Free plan and a paid Pro plan. Pro subscriptions are billed
              monthly or annually via Stripe.
            </p>
            <ul>
              <li>
                <strong>Free trial:</strong> New Pro subscribers receive a 14-day free trial. Your
                card is not charged until the trial ends.
              </li>
              <li>
                <strong>Cancellation:</strong> You may cancel at any time via Account Settings.
                You will retain Pro access until the end of your current billing period. We do not
                issue pro-rata refunds.
              </li>
              <li>
                <strong>Price changes:</strong> We will give at least 30 days&rsquo; notice of
                price increases for existing subscribers.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="intellectual-heading">
          <h2 id="intellectual-heading" className={styles.sectionHeading}>
            5. Intellectual property
          </h2>
          <div className={styles.body}>
            <p>
              The London List name, logo, design, and software are our intellectual property. You
              may not copy, modify, or distribute them without our written permission.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="liability-heading">
          <h2 id="liability-heading" className={styles.sectionHeading}>
            6. Limitation of liability
          </h2>
          <div className={styles.body}>
            <p>
              To the maximum extent permitted by law, London List is not liable for any indirect,
              incidental, or consequential damages arising from your use of the Service. Our total
              liability for any claim is limited to the amount you paid us in the 12 months
              preceding the claim.
            </p>
            <p>
              Nothing in these Terms excludes or limits our liability for death or personal injury
              caused by negligence, or for fraud or fraudulent misrepresentation.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="governing-heading">
          <h2 id="governing-heading" className={styles.sectionHeading}>
            7. Governing law
          </h2>
          <div className={styles.body}>
            <p>
              These Terms are governed by the laws of England and Wales. Any disputes will be
              subject to the exclusive jurisdiction of the courts of England and Wales.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="changes-heading">
          <h2 id="changes-heading" className={styles.sectionHeading}>
            8. Changes to these Terms
          </h2>
          <div className={styles.body}>
            <p>
              We may update these Terms from time to time. We will notify you of material changes
              by updating the &ldquo;Last updated&rdquo; date and, where appropriate, by emailing
              registered users. Continued use of the Service after changes constitutes acceptance
              of the revised Terms.
            </p>
          </div>
        </section>

        <div className={styles.contact}>
          <h2 className={styles.contactHeading}>Contact us</h2>
          <p className={styles.contactText}>
            Questions about these Terms:{' '}
            <a href="mailto:hello@londonlist.co.uk">hello@londonlist.co.uk</a>
            <br />
            See also our{' '}
            <Link href="/privacy-policy">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
