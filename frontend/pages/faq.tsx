import Head from 'next/head';
import Link from 'next/link';
import { buildOgImageUrl } from '../lib/og-image';
import { safeJsonLd } from '../lib/json-ld';
import { SITE_URL } from '../lib/site';
import styles from './faq.module.css';

const OG_IMAGE = buildOgImageUrl({ title: 'FAQ — London List' }, SITE_URL);

type FaqItem = {
  q: string;
  a: string | React.ReactNode;
};

type FaqSection = {
  heading: string;
  items: FaqItem[];
};

export const FAQ_SECTIONS: FaqSection[] = [
  {
    heading: 'Getting started',
    items: [
      {
        q: 'What is London List?',
        a: 'London List is a web app for building, tracking and sharing curated lists of things to do in London — restaurants to try, museums to visit, parks to explore, hidden gems, and more. Create a free account and start adding places in seconds.',
      },
      {
        q: 'Is London List free to use?',
        a: 'Yes. The free plan lets you create up to 3 lists, search hundreds of London places, track your visits, and share your lists publicly. No credit card required.',
      },
      {
        q: 'Do I need to download an app?',
        a: 'No. London List works entirely in your browser on desktop and mobile. There is nothing to install.',
      },
      {
        q: 'How do I add places to my list?',
        a: 'Sign up or log in, go to My Lists, and use the search bar to find any London place — restaurants, museums, parks, bars, galleries, and more. Click the add button to save it to any list.',
      },
    ],
  },
  {
    heading: 'Lists and places',
    items: [
      {
        q: 'How many lists can I create?',
        a: 'Free users can create up to 3 lists. Upgrade to Pro for unlimited lists.',
      },
      {
        q: 'Can I make my list private?',
        a: 'Yes. Each list has a visibility toggle. Set it to private and only you can see it — perfect for work-in-progress or personal bucket lists you are not ready to share.',
      },
      {
        q: 'How do I share my list?',
        a: 'From My Lists, toggle your list to Public, then use the Share button to copy the link or share it directly on social media. Anyone with the link can view your list without signing up.',
      },
      {
        q: 'Can I copy someone else\'s list?',
        a: 'Yes. On any public list page or the Starter Lists page, click "Copy to my lists" to save it to your own account. You can then customise it however you like.',
      },
      {
        q: 'How do I mark a place as visited?',
        a: 'On My Lists, tick the checkbox next to any place to mark it as visited. Your progress is tracked across all your lists.',
      },
    ],
  },
  {
    heading: 'Pro plan',
    items: [
      {
        q: 'What does the Pro plan include?',
        a: 'Pro gives you unlimited lists, view counts on each of your public lists, aggregate analytics across all your lists, early access to new features, and priority support.',
      },
      {
        q: 'How much does Pro cost?',
        a: 'Pro is £3.99/month or £39.99/year (saving two months versus the monthly price). You can switch between plans or cancel at any time.',
      },
      {
        q: 'Is there a free trial?',
        a: 'Yes. Pro includes a free trial so you can explore all the premium features before you are charged. See the pricing page for the current trial length.',
      },
      {
        q: 'How do I upgrade to Pro?',
        a: 'Go to the Pricing page and click "Start free trial". You will be taken to a secure Stripe checkout. Your plan activates immediately after payment.',
      },
      {
        q: 'Can I cancel my subscription?',
        a: 'Yes, cancel any time from your Account page. You keep Pro access until the end of the current billing period, then revert to the free plan — your lists and data are always kept.',
      },
    ],
  },
  {
    heading: 'Privacy and data',
    items: [
      {
        q: 'Is my data safe?',
        a: 'Yes. We store only the data you provide — your email, username, and the places you save. We do not sell your personal data to third parties.',
      },
      {
        q: 'Can I delete my account?',
        a: 'Yes. Go to your Account page and select "Delete account". This permanently removes your account and all associated data.',
      },
      {
        q: 'What information is public when I share a list?',
        a: 'When you make a list public, the list name, place names, your visit progress, and your username are visible. Your email address is never shown publicly.',
      },
    ],
  },
];

export function buildFaqJsonLd(sections: FaqSection[], siteUrl: string): object {
  const mainEntity = sections
    .flatMap((s) => s.items)
    .map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: typeof item.a === 'string' ? item.a : String(item.a),
      },
    }));

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    name: 'London List — Frequently Asked Questions',
    url: `${siteUrl}/faq`,
    mainEntity,
  };
}

type AccordionItemProps = {
  item: FaqItem;
  id: string;
};

function AccordionItem({ item, id }: AccordionItemProps) {
  return (
    <div className={styles.item}>
      <dt>
        <button
          type="button"
          className={styles.question}
          aria-expanded="true"
          aria-controls={`${id}-answer`}
          id={`${id}-btn`}
        >
          {item.q}
        </button>
      </dt>
      <dd
        className={styles.answer}
        id={`${id}-answer`}
      >
        <p>{item.a}</p>
      </dd>
    </div>
  );
}

export default function FaqPage() {
  const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, SITE_URL);

  return (
    <>
      <Head>
        <title>FAQ — London List</title>
        <meta
          name="description"
          content="Answers to the most common questions about London List — how it works, what's free, Pro plan details, and more."
        />
        <link rel="canonical" href={`${SITE_URL}/faq`} />
        <meta property="og:title" key="og:title" content="FAQ — London List" />
        <meta
          property="og:description"
          key="og:description"
          content="Answers to common questions about London List — getting started, lists, the Pro plan, privacy, and more."
        />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/faq`} />
        <meta property="og:image" key="og:image" content={OG_IMAGE} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content="FAQ — London List" />
        <meta
          name="twitter:description"
          key="twitter:description"
          content="Answers to common questions about London List — getting started, lists, the Pro plan, privacy, and more."
        />
        <meta name="twitter:image" key="twitter:image" content={OG_IMAGE} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      </Head>

      <main className={styles.main}>
        <div className={styles.hero}>
          <h1 className={styles.heading}>Frequently asked questions</h1>
          <p className={styles.subheading}>
            Everything you need to know about London List. Can&apos;t find an answer?{' '}
            <Link href="/register" className={styles.link}>
              Sign up free
            </Link>{' '}
            and explore for yourself.
          </p>
        </div>

        {FAQ_SECTIONS.map((section) => (
          <section key={section.heading} className={styles.section}>
            <h2 className={styles.sectionHeading}>{section.heading}</h2>
            <dl className={styles.list}>
              {section.items.map((item, i) => (
                <AccordionItem
                  key={item.q}
                  item={item}
                  id={`faq-${section.heading.toLowerCase().replace(/\s+/g, '-')}-${i}`}
                />
              ))}
            </dl>
          </section>
        ))}

        <div className={styles.cta}>
          <p className={styles.ctaText}>Ready to build your London bucket list?</p>
          <Link href="/register" className={styles.ctaButton}>
            Create your free account
          </Link>
          <p className={styles.ctaNote}>
            Free plan available · No credit card required ·{' '}
            <Link href="/pricing" className={styles.link}>
              See all plans
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
