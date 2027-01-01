import { useQuery } from '@apollo/client/react';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GET_MY_LIST } from '../components/my-list/my-list';
import PlaceSearch from '../components/search/place-search';
import StreakBadge from '../components/streak-badge/streak-badge';
import { useAppContext } from '../context/AppContext';
import { useAuthHeader } from '../hooks/use-auth-header';
import { usePlanLimits } from '../hooks/use-plan-limits';
import { useStreak } from '../hooks/use-streak';
import { GET_MY_LISTS } from './my-list';
import { buildOgImageUrl } from '../lib/og-image';
import { safeJsonLd } from '../lib/json-ld';
import { TEMPLATES } from '../lib/templates';
import { API_URL, SITE_URL } from '../lib/site';
import type { PublicList } from '../lib/public-list';
import styles from './index.module.css';
const OG_IMAGE = buildOgImageUrl({ title: 'London List — Your London Bucket List App' }, SITE_URL);

export function buildWebSiteJsonLd(siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'London List',
        url: siteUrl,
        description:
          'Build your London bucket list. Add places to visit, track your adventures, and share curated lists with friends.',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/explore?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        name: 'London List',
        url: siteUrl,
      },
    ],
  };
}

const FEATURES = [
  {
    heading: 'Discover London',
    text: 'Search hundreds of places — museums, restaurants, parks, and hidden gems.',
  },
  {
    heading: 'Track your visits',
    text: 'Tick off places as you explore and watch your London adventures grow.',
  },
  {
    heading: 'Share with friends',
    text: 'Make your list public and inspire others to explore the city.',
  },
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

type SiteStats = {
  publicListCount: number;
  placeCount: number;
  userCount: number;
};

export function formatStatNumber(n: number): string {
  if (n >= 1000) return `${Math.floor(n / 1000).toLocaleString()}k+`;
  return n.toLocaleString();
}

export default function Home() {
  const { user } = useAppContext();
  const [publicLists, setPublicLists] = useState<PublicList[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/api/lists/public`)
      .then((res) => res.json())
      .then((json) => setPublicLists(json.data ?? []))
      .catch((err) => console.error('[homepage] failed to load public lists', err));
  }, []);

  return (
    <>
      <Head>
        <title>London List — Your London Bucket List App</title>
        <meta
          name="description"
          content="Build your London bucket list. Add places to visit, track your adventures, and share curated lists with friends. Free to use."
        />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:title" key="og:title" content="London List — Your London Bucket List App" />
        <meta
          property="og:description"
          key="og:description"
          content="Add places, track visits, and share your London adventures with friends. Create your free bucket list today."
        />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" key="og:image" content={OG_IMAGE} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content="London List — Your London Bucket List App" />
        <meta
          name="twitter:description"
          key="twitter:description"
          content="Add places, track visits, and share your London adventures. Free to use."
        />
        <meta name="twitter:image" key="twitter:image" content={OG_IMAGE} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildWebSiteJsonLd(SITE_URL)) }} />
      </Head>
      <div className={styles.main}>
        {user ? (
          <LoggedInHero isPro={user.isPro} />
        ) : (
          <LoggedOutHero />
        )}

        {publicLists.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionHeading}>Community lists</h2>
            <ul className={styles.listGrid}>
              {publicLists.map((list) => (
                <li key={list.documentId}>
                  <div className={styles.listCard}>
                    <Link
                      href={`/list/${list.username}/${list.documentId}`}
                      className={styles.listName}>
                      {list.name}
                    </Link>
                    {list.username && (
                      <Link
                        href={`/profile/${list.username}`}
                        className={styles.listAuthor}
                      >
                        by {list.username}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

const FEATURED_TEMPLATE_IDS = ['london-weekend-icons', 'london-museum-trail', 'london-food-trail'];
const FEATURED_TEMPLATES = TEMPLATES.filter((t) => FEATURED_TEMPLATE_IDS.includes(t.id));

const STAT_ITEMS = [
  { key: 'userCount' as const, label: 'London explorers' },
  { key: 'publicListCount' as const, label: 'Public lists shared' },
  { key: 'placeCount' as const, label: 'Places tracked' },
];

function SiteStatsStrip({ stats }: { stats: SiteStats | null }) {
  if (!stats) return null;
  return (
    <section className={styles.statsStrip} aria-label="London List by the numbers">
      {STAT_ITEMS.map(({ key, label }) => (
        <div key={key} className={styles.statCell}>
          <span className={styles.statNumber}>{formatStatNumber(stats[key])}</span>
          <span className={styles.statLabel}>{label}</span>
        </div>
      ))}
    </section>
  );
}

function LoggedOutHero() {
  const [stats, setStats] = useState<SiteStats | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/stats`)
      .then((res) => res.json())
      .then((json: SiteStats) => {
        if (json.userCount > 0 || json.placeCount > 0) setStats(json);
      })
      .catch((err) => console.error('[homepage] failed to load stats', err));
  }, []);

  return (
    <>
      <section className={styles.heroGrid}>
        <div className={styles.hero}>
          <h1 className={styles.heading}>Your London bucket list, beautifully organised</h1>
          <p className={styles.subheading}>
            Add places, track visits, and share your London adventures with friends and family.
          </p>
          <div className={styles.heroCtas}>
            <Link href="/register" className={styles.ctaPrimary}>
              Create your free list <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link href="/login" className={styles.ctaSecondary}>
              Log in
            </Link>
          </div>
        </div>
        <div className={styles.concretePanel} aria-hidden="true">
          <div className={styles.panelTop}>
            <span>Fig. 01</span>
            <span>London</span>
          </div>
          <div>
            51.5072° N
            <br />
            0.1276° W
          </div>
        </div>
      </section>

      <section className={styles.features} aria-label="Features">
        {FEATURES.map((f, i) => (
          <div key={f.heading} className={styles.feature}>
            <span className={styles.featureNumber} aria-hidden="true">{pad(i + 1)} —</span>
            <h2 className={styles.featureHeading}>{f.heading}</h2>
            <p className={styles.featureText}>{f.text}</p>
          </div>
        ))}
      </section>

      <SiteStatsStrip stats={stats} />

      <section className={styles.section} aria-label="Starter Lists">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionHeading}>Start with a ready-made list</h2>
            <p className={styles.sectionSubheading}>
              Copy a curated London itinerary to your account — free, instant, no setup needed.
            </p>
          </div>
          <Link href="/templates" className={styles.ctaPrimary}>
            Browse all starter lists <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
        <ul className={styles.directory}>
          <li className={styles.directoryHead} aria-hidden="true">
            <span>N°</span>
            <span>List</span>
            <span>Description</span>
            <span>Places</span>
          </li>
          {FEATURED_TEMPLATES.map((template, i) => (
            <li key={template.id}>
              <Link href={`/templates/${template.id}`} className={styles.directoryRow}>
                <span className={styles.directoryNumber} aria-hidden="true">{pad(i + 1)}</span>
                <span className={styles.directoryName}>{template.name}</span>
                <span className={styles.directoryDesc}>{template.description}</span>
                <span className={styles.directoryCount}>{template.items.length} places</span>
                <span className={styles.directoryArrow} aria-hidden="true">&rarr;</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

type MyList = {
  documentId: string;
};

type MyListsData = {
  myLists: MyList[];
};

type ListItem = {
  completed: boolean;
  visitedAt: string | null;
};

type ListItemsData = {
  listItems: ListItem[];
};

function nextMilestoneMessage(total: number, done: number): string | null {
  if (total === 0) return null;
  const pct = Math.round((done / total) * 100);
  const nextMilestone = [25, 50, 75, 100].find((m) => pct < m);
  if (!nextMilestone) return null;
  const remaining = Math.ceil((nextMilestone / 100) * total) - done;
  if (remaining <= 0) return null;
  return `You're ${remaining} ${remaining === 1 ? 'place' : 'places'} from ${nextMilestone}% of your list.`;
}

function LoggedInHero({ isPro }: { isPro: boolean }) {
  const authHeader = useAuthHeader();
  const { freeListLimit, freeItemLimit } = usePlanLimits();

  const { data: listsData } = useQuery<MyListsData>(GET_MY_LISTS, {
    context: { headers: authHeader },
  });
  const firstListId = listsData?.myLists[0]?.documentId;

  const { data: itemsData } = useQuery<ListItemsData>(GET_MY_LIST, {
    variables: { listDocumentId: firstListId },
    context: { headers: authHeader },
    skip: !firstListId,
  });

  const items = itemsData?.listItems ?? [];
  const { streak, atRisk } = useStreak(items);
  const done = items.filter((i) => i.completed).length;
  const milestoneMessage = nextMilestoneMessage(items.length, done);

  const showBanner = atRisk || streak > 0 || !!milestoneMessage;

  return (
    <div className={styles.loggedIn}>
      <div className={styles.hero}>
        <h1 className={styles.heading}>What do you want to do in London?</h1>
        <p className={styles.subheading}>Search for a place and add it to your list.</p>
      </div>
      {showBanner && (
        <Link href="/my-list" className={styles.welcomeBanner}>
          <StreakBadge streak={streak} atRisk={atRisk} />
          {!atRisk && milestoneMessage && <p className={styles.welcomeBannerText}>{milestoneMessage}</p>}
        </Link>
      )}
      <PlaceSearch
        label="Start here — search for a place in London"
        listId={firstListId}
        itemCount={items.length}
        isPro={isPro}
        freeItemLimit={freeItemLimit}
      />
      <p className={styles.loggedInActions}>
        <Link href="/my-list" className={styles.ctaSecondary}>View your list &rarr;</Link>
      </p>
      {!isPro && (
        <aside className={styles.proNudge} aria-label="Upgrade to Pro">
          <p className={styles.proNudgeText}>
            <span>
              <strong>Free plan:</strong> up to {freeListLimit} lists.
            </span>{' '}
            <Link href="/pricing" className={styles.proNudgeLink}>
              Upgrade to Pro for unlimited lists &rarr;
            </Link>
          </p>
        </aside>
      )}
    </div>
  );
}
