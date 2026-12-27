import Cookie from 'js-cookie';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { usePlanLimits } from '../hooks/use-plan-limits';
import { buildOgImageUrl } from '../lib/og-image';
import { safeJsonLd } from '../lib/json-ld';
import { API_URL, SITE_URL } from '../lib/site';
import styles from './pricing.module.css';
const OG_IMAGE = buildOgImageUrl({ title: 'Pricing — London List' }, SITE_URL);

const PRO_FEATURES = [
  'Everything in Free',
  'Unlimited lists',
  'View counts on each public list',
  'Aggregate view analytics across all lists',
  'Export any list to CSV',
  'Early access to new features',
  'Priority support',
];

type BillingPeriod = 'monthly' | 'annual';

export function buildPricingJsonLd(siteUrl: string, freeListLimit = 3): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'London List',
    description:
      'Build your London bucket list. Track places to visit, create curated lists, and share your London adventures.',
    url: siteUrl,
    applicationCategory: 'WebApplication',
    operatingSystem: 'Web',
    offers: [
      {
        '@type': 'Offer',
        name: 'Free',
        price: '0',
        priceCurrency: 'GBP',
        description: `Up to ${freeListLimit} lists, place search, progress tracking, and sharing.`,
      },
      {
        '@type': 'Offer',
        name: 'Pro — Monthly',
        price: '3.99',
        priceCurrency: 'GBP',
        billingIncrement: 'P1M',
        description:
          'Unlimited lists, view analytics, early access and priority support.',
      },
      {
        '@type': 'Offer',
        name: 'Pro — Annual',
        price: '39.99',
        priceCurrency: 'GBP',
        billingIncrement: 'P1Y',
        description:
          'Unlimited lists, view analytics, early access and priority support. Save 2 months vs monthly.',
      },
    ],
  };
}

export function buildPricingFaqItems(freeListLimit: number) {
  return [
    {
      question: 'How does the 14-day free trial work?',
      answer:
        'Click "Start 14-day free trial" and you will get full Pro access immediately — no charge today. Your card is only billed after the 14 days are up. Cancel before the trial ends and you will never be charged.',
    },
    {
      question: 'Can I try London List for free?',
      answer: `Yes — the Free plan is unlimited in time. Create up to ${freeListLimit} lists, track your London adventures, and share them with friends at no cost.`,
    },
    {
      question: 'Can I cancel anytime?',
      answer:
        'Yes — there is no lock-in. If you cancel, you will keep Pro access until the end of your current billing period.',
    },
    {
      question: 'What counts as a list?',
      answer:
        'Each named collection of places is one list — for example "Weekend Museums" or "Hidden Pubs". You can add as many places as you like to each list.',
    },
    {
      question: 'What is the difference between monthly and annual billing?',
      answer:
        'Monthly billing is charged at £3.99/month. Annual billing is charged as a single payment of £39.99/year — equivalent to £3.33/month, saving you the cost of 2 months compared to paying monthly.',
    },
  ];
}

export function buildPricingFaqJsonLd(items: { question: string; answer: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export default function PricingPage() {
  const { user, setUser } = useAppContext();
  const { freeListLimit } = usePlanLimits();
  const FREE_FEATURES = [
    `Up to ${freeListLimit} lists`,
    'Public & private lists',
    'Place search across London',
    'Progress tracking & completion',
    'Monthly explorer streak',
    'Share your list with friends',
  ];
  const faqItems = buildPricingFaqItems(freeListLimit);
  const router = useRouter();
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const checkoutStatus = router.query.checkout;
  const sessionId = router.query.session_id;

  useEffect(() => {
    if (checkoutStatus !== 'success' || typeof sessionId !== 'string' || !user || user.isPro) {
      return;
    }

    const token = Cookie.get('token');
    if (!token) return;

    fetch(`${API_URL}/api/stripe/confirm-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data?.isPro) {
          setUser({ ...user, isPro: true });
        } else {
          setConfirmError(true);
        }
      })
      .catch(() => {
        setConfirmError(true);
      });
  }, [checkoutStatus, sessionId, user, setUser]);

  const handleManageSubscription = async () => {
    const token = Cookie.get('token');
    if (!token) {
      router.push('/login');
      return;
    }

    setPortalError(null);
    setIsOpeningPortal(true);
    try {
      const response = await fetch(`${API_URL}/api/stripe/customer-portal`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to open billing portal');
      const { url } = await response.json();
      if (!url) throw new Error('Failed to open billing portal');
      window.location.href = url;
    } catch {
      setPortalError('Something went wrong opening the billing portal. Please try again.');
      setIsOpeningPortal(false);
    }
  };

  const handleUpgrade = async () => {
    const token = Cookie.get('token');
    if (!token) {
      router.push('/login');
      return;
    }

    setCheckoutError(null);
    setIsRedirecting(true);
    try {
      const response = await fetch(`${API_URL}/api/stripe/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ billingPeriod }),
      });
      if (!response.ok) throw new Error('Failed to start checkout');
      const { url } = await response.json();
      if (!url) throw new Error('Failed to start checkout');
      window.location.href = url;
    } catch {
      setCheckoutError('Something went wrong starting checkout. Please try again.');
      setIsRedirecting(false);
    }
  };

  const monthlyEquivalent = billingPeriod === 'annual' ? '£3.33' : '£3.99';
  const annualTotal = '£39.99';
  const trialNoteText =
    billingPeriod === 'annual'
      ? `14 days free — then ${annualTotal}/year. Cancel anytime.`
      : '14 days free — then £3.99/month. Cancel anytime.';

  return (
    <>
      <Head>
        <title>Pricing — London List</title>
        <meta name="description" content="Simple pricing for London List. Start free, upgrade to Pro for unlimited lists, analytics and more." />
        <link rel="canonical" href={`${SITE_URL}/pricing`} />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:site_name" key="og:site_name" content="London List" />
        <meta property="og:title" key="og:title" content="Pricing — London List" />
        <meta property="og:description" key="og:description" content="Simple pricing for London List. Start free, upgrade to Pro for unlimited lists, analytics and more." />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/pricing`} />
        <meta property="og:image" key="og:image" content={OG_IMAGE} />
        <meta property="og:locale" key="og:locale" content="en_GB" />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content="Pricing — London List" />
        <meta name="twitter:description" key="twitter:description" content="Simple pricing for London List. Start free, upgrade to Pro for unlimited lists, analytics and more." />
        <meta name="twitter:image" key="twitter:image" content={OG_IMAGE} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildPricingJsonLd(SITE_URL, freeListLimit)) }} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildPricingFaqJsonLd(faqItems)) }} />
      </Head>
      <div className={styles.main}>
        <div className={styles.hero}>
          <h1 className={styles.heading}>Simple, honest pricing</h1>
          <p className={styles.subheading}>
            Start free. Upgrade when you need more.
          </p>
          {checkoutStatus === 'success' && !confirmError && (
            <p className={styles.ctaNote}>
              Payment successful! It may take a moment for Pro features to unlock.
            </p>
          )}
          {confirmError && (
            <p role="alert" className={styles.checkoutErrorMessage}>
              Something went wrong confirming your payment. Please try refreshing or{' '}
              <a href="mailto:hello@londonlist.co.uk">contact support</a>.
            </p>
          )}
        </div>

        <fieldset className={styles.billingToggle}>
          <legend className={styles.billingLegend}>Billing period</legend>
          <button
            type="button"
            className={`${styles.toggleOption} ${billingPeriod === 'monthly' ? styles.toggleActive : ''}`}
            onClick={() => setBillingPeriod('monthly')}
            aria-pressed={billingPeriod === 'monthly'}
          >
            Monthly
          </button>
          <button
            type="button"
            className={`${styles.toggleOption} ${billingPeriod === 'annual' ? styles.toggleActive : ''}`}
            onClick={() => setBillingPeriod('annual')}
            aria-pressed={billingPeriod === 'annual'}
          >
            Annual
            <span className={styles.savingsBadge}>Save 2 months</span>
          </button>
        </fieldset>

        <div className={styles.cards}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.tierName}>Free</h2>
              <div className={styles.price}>
                <span className={styles.amount}>£0</span>
                <span className={styles.period}>forever</span>
              </div>
            </div>
            <ul className={styles.featureList}>
              {FREE_FEATURES.map((feature) => (
                <li key={feature} className={styles.featureItem}>
                  <span className={styles.checkIcon} aria-hidden="true">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
            <div className={styles.cardCta}>
              {user ? (
                <Link href="/my-list" className={styles.ctaSecondary}>
                  Go to My Lists
                </Link>
              ) : (
                <Link href="/register" className={styles.ctaSecondary}>
                  Get started free
                </Link>
              )}
            </div>
          </div>

          <div className={`${styles.card} ${styles.cardPro}`}>
            {user?.isPro && <div className={styles.badge}>Your plan</div>}
            <div className={styles.cardHeader}>
              <h2 className={styles.tierName}>Pro</h2>
              <div className={styles.price}>
                {billingPeriod === 'annual' ? (
                  <>
                    <span className={styles.amountStrike}>£3.99</span>
                    <span className={styles.amount}>{monthlyEquivalent}</span>
                    <span className={styles.period}>/month</span>
                  </>
                ) : (
                  <>
                    <span className={styles.amount}>{monthlyEquivalent}</span>
                    <span className={styles.period}>/month</span>
                  </>
                )}
              </div>
              {billingPeriod === 'annual' && (
                <p className={styles.annualNote}>Billed as {annualTotal}/year</p>
              )}
            </div>
            <ul className={styles.featureList}>
              {PRO_FEATURES.map((feature) => (
                <li key={feature} className={styles.featureItem}>
                  <span className={styles.checkIcon} aria-hidden="true">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
            <div className={styles.cardCta}>
              {user?.isPro ? (
                <div className={styles.proCta}>
                  <p className={styles.ctaNote}>You&rsquo;re on Pro. Thank you!</p>
                  <button
                    type="button"
                    className={styles.ctaSecondary}
                    onClick={handleManageSubscription}
                    disabled={isOpeningPortal}
                  >
                    {isOpeningPortal ? 'Opening…' : 'Manage subscription'}
                  </button>
                  {portalError && <p className={styles.ctaNote}>{portalError}</p>}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.ctaPrimary}
                    onClick={handleUpgrade}
                    disabled={isRedirecting}
                  >
                    {isRedirecting ? 'Redirecting…' : 'Start 14-day free trial'}
                  </button>
                  <p className={styles.trialNote}>{trialNoteText}</p>
                  {!user && (
                    <p className={styles.ctaNote}>You&rsquo;ll need to sign in first.</p>
                  )}
                  {checkoutStatus === 'cancelled' && (
                    <p className={styles.ctaNote}>Checkout cancelled — no charge was made.</p>
                  )}
                  {checkoutError && <p className={styles.ctaNote}>{checkoutError}</p>}
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.faq}>
          <h2 className={styles.faqHeading}>Common questions</h2>
          <dl className={styles.faqList}>
            {faqItems.map((item) => (
              <div key={item.question} className={styles.faqItem}>
                <dt className={styles.faqQuestion}>{item.question}</dt>
                <dd className={styles.faqAnswer}>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}
