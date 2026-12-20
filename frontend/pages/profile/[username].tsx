import Head from 'next/head';
import Link from 'next/link';
import type { GetServerSideProps } from 'next';
import ShareButtons from '../../components/share-buttons/share-buttons';
import { useAppContext } from '../../context/AppContext';
import { buildOgImageUrl } from '../../lib/og-image';
import { safeJsonLd } from '../../lib/json-ld';
import { API_URL, SITE_URL } from '../../lib/site';
import styles from './[username].module.css';

export function buildProfileJsonLd(
  username: string,
  lists: PublicList[],
  siteUrl: string,
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: `${username}'s London Lists`,
    url: `${siteUrl}/profile/${username}`,
    mainEntity: {
      '@type': 'Person',
      name: username,
      url: `${siteUrl}/profile/${username}`,
    },
    hasPart: lists.map((list) => ({
      '@type': 'ItemList',
      name: list.name,
      url: `${siteUrl}/list/${username}/${list.documentId}`,
      numberOfItems: list.itemCount,
    })),
  };
}

type PublicList = {
  documentId: string;
  name: string;
  description?: string | null;
  itemCount: number;
  completedCount: number;
};

type ProfileData = {
  username: string;
  lists: PublicList[];
};

type Props = {
  profileData: ProfileData | null;
  username: string;
};

export default function ProfilePage({ profileData, username }: Props) {
  const { user, initialized } = useAppContext();

  const lists = profileData?.lists ?? [];
  const totalPlaces = lists.reduce((sum, l) => sum + l.itemCount, 0);
  const totalVisited = lists.reduce((sum, l) => sum + l.completedCount, 0);
  const listWord = lists.length === 1 ? 'list' : 'lists';
  const placeWord = totalPlaces === 1 ? 'place' : 'places';

  const ogTitle = `${username}'s London Lists`;
  const ogDescription = `${username} has ${lists.length} public ${listWord} on London List — ${totalPlaces} ${placeWord}, ${totalVisited} visited.`;
  const ogUrl = `${SITE_URL}/profile/${username}`;
  const ogImage = buildOgImageUrl(
    { title: ogTitle, username, itemCount: totalPlaces, doneCount: totalVisited },
    SITE_URL,
  );

  return (
    <>
      <Head>
        <title>{ogTitle} — London List</title>
        <meta name="description" content={ogDescription} />
        <link rel="canonical" href={ogUrl} />
        <meta property="og:title" key="og:title" content={ogTitle} />
        <meta property="og:description" key="og:description" content={ogDescription} />
        <meta property="og:url" key="og:url" content={ogUrl} />
        <meta property="og:type" key="og:type" content="profile" />
        <meta property="og:image" key="og:image" content={ogImage} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content={ogTitle} />
        <meta name="twitter:description" key="twitter:description" content={ogDescription} />
        <meta name="twitter:image" key="twitter:image" content={ogImage} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildProfileJsonLd(username, lists, SITE_URL)) }} />
      </Head>
      <div className={styles.main}>
        <h1 className={styles.heading}>{username}&apos;s London Lists</h1>
        <p className={styles.stats}>
          {lists.length} public {listWord} &middot; {totalPlaces} {placeWord} &middot;{' '}
          {totalVisited} visited
        </p>

        {lists.length === 0 ? (
          <p className={styles.empty}>No public lists yet.</p>
        ) : (
          <ul className={styles.listGrid}>
            {lists.map((list) => {
              const todoCount = list.itemCount - list.completedCount;
              return (
                <li key={list.documentId}>
                  <Link
                    href={`/list/${username}/${list.documentId}`}
                    className={styles.listCard}
                    aria-label={`${list.name} — ${list.itemCount} places`}
                  >
                    <span className={styles.listName}>{list.name}</span>
                    {list.description && (
                      <span className={styles.listDescription}>{list.description}</span>
                    )}
                    <span className={styles.listMeta}>
                      {todoCount > 0 && (
                        <span className={styles.todoCount}>{todoCount} to do</span>
                      )}
                      {list.completedCount > 0 && (
                        <span className={styles.doneCount}>{list.completedCount} done</span>
                      )}
                      {list.itemCount === 0 && (
                        <span className={styles.emptyCount}>empty</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {initialized && user?.username === username && (
          <section className={styles.shareSection} aria-label="Share your profile">
            <h2 className={styles.shareSectionHeading}>Share your profile</h2>
            <p className={styles.shareSectionText}>
              Let friends and family discover your London lists.
            </p>
            <ShareButtons
              url={`${SITE_URL}/profile/${username}`}
              title={`${username}'s London Lists on London List`}
            />
          </section>
        )}
      </div>

      {initialized && !user && (
        <aside className={styles.conversionBanner}>
          <p className={styles.conversionHeadline}>
            Inspired by {username}&apos;s lists?
          </p>
          <p className={styles.conversionTagline}>
            Build your own London bucket list — it&apos;s free.
          </p>
          <Link href="/register?ref=profile" className={styles.conversionCta}>
            Create your list
          </Link>
        </aside>
      )}
    </>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const { username } = context.params as { username: string };

  try {
    const res = await fetch(`${API_URL}/api/lists/public/${username}`);
    if (res.status === 404) {
      return { notFound: true };
    }
    if (res.ok) {
      const data: ProfileData = await res.json();
      return { props: { profileData: data, username } };
    }
    return { notFound: true };
  } catch {
    return { notFound: true };
  }
};
