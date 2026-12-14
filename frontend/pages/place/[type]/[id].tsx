import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import AddToListButton from '../../../components/add-to-list-button/add-to-list-button';
import BookingLinks from '../../../components/booking-links/booking-links';
import RelatedPlaces from '../../../components/related-places/related-places';
import type { PublicPlace } from '../../../lib/place';
import { buildOgImageUrl } from '../../../lib/og-image';
import { safeJsonLd, schemaTypeForCategory } from '../../../lib/json-ld';
import { API_URL, SITE_URL } from '../../../lib/site';
import styles from './[id].module.css';

const PLACE_QUERY = `
  query GetPlace($osm_id: String!) {
    place(osm_id: $osm_id) {
      osm_id
      name
      category
      lat
      lng
    }
  }
`;

const RELATED_PLACES_QUERY = `
  query GetRelatedPlaces($osm_id: String!, $limit: Int) {
    relatedPlaces(osm_id: $osm_id, limit: $limit) {
      osm_id
      name
      category
      lat
      lng
    }
  }
`;

export function buildBreadcrumbJsonLd(placeName: string, siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Explore', item: `${siteUrl}/explore` },
      { '@type': 'ListItem', position: 3, name: placeName },
    ],
  };
}

export function buildPlaceJsonLd(place: PublicPlace, siteUrl: string): object {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': schemaTypeForCategory(place.category),
    name: place.name,
    url: `${siteUrl}/place/${place.osm_id}`,
    containedInPlace: {
      '@type': 'City',
      name: 'London',
    },
  };
  if (place.category) {
    jsonLd.description = `A ${place.category} in London`;
  }
  if (place.lat != null && place.lng != null) {
    jsonLd.geo = {
      '@type': 'GeoCoordinates',
      latitude: place.lat,
      longitude: place.lng,
    };
  }
  return jsonLd;
}

type Props = {
  place: PublicPlace;
  relatedPlaces: PublicPlace[];
};

export default function PlaceDetailPage({ place, relatedPlaces }: Props) {
  const pageTitle = `${place.name} — London List`;
  const ogImage = buildOgImageUrl({ title: pageTitle }, SITE_URL);
  const pageDescription = place.category
    ? `${place.name} is a ${place.category} in London. Add it to your bucket list on London List.`
    : `${place.name} is a place in London. Add it to your bucket list on London List.`;
  const canonicalUrl = `${SITE_URL}/place/${place.osm_id}`;
  const jsonLd = buildPlaceJsonLd(place, SITE_URL);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(place.name, SITE_URL);

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" key="og:type" content="place" />
        <meta property="og:site_name" key="og:site_name" content="London List" />
        <meta property="og:title" key="og:title" content={pageTitle} />
        <meta property="og:description" key="og:description" content={pageDescription} />
        <meta property="og:url" key="og:url" content={canonicalUrl} />
        <meta property="og:image" key="og:image" content={ogImage} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content={pageTitle} />
        <meta name="twitter:description" key="twitter:description" content={pageDescription} />
        <meta name="twitter:image" key="twitter:image" content={ogImage} />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
      </Head>
      <div className={styles.main}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/explore" className={styles.breadcrumbLink}>
            Explore
          </Link>
          <span className={styles.breadcrumbSep} aria-hidden="true">
            ›
          </span>
          <span aria-current="page">{place.name}</span>
        </nav>
        <h1 className={styles.heading}>{place.name}</h1>
        {place.category && (
          <span className={styles.category}>{place.category}</span>
        )}
        {place.lat != null && place.lng != null && (
          <a
            className={styles.mapLink}
            href={`https://www.openstreetmap.org/${place.osm_id}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View on OpenStreetMap (opens in new tab)"
          >
            View on OpenStreetMap ↗
          </a>
        )}
        <AddToListButton
          osm_id={place.osm_id}
          name={place.name}
          category={place.category ?? null}
          lat={place.lat ?? null}
          lng={place.lng ?? null}
        />
        <BookingLinks name={place.name} category={place.category ?? null} />
        <RelatedPlaces places={relatedPlaces} />
      </div>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const { type, id } = context.params as { type: string; id: string };
  const osmId = `${type}/${id}`;

  try {
    const res = await fetch(`${API_URL}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: PLACE_QUERY,
        variables: { osm_id: osmId },
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return { notFound: true };

    const json = await res.json();
    const place: PublicPlace | null = json?.data?.place ?? null;
    if (!place) return { notFound: true };

    let relatedPlaces: PublicPlace[] = [];
    try {
      const relRes = await fetch(`${API_URL}/graphql`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: RELATED_PLACES_QUERY,
          variables: { osm_id: osmId, limit: 6 },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (relRes.ok) {
        const relJson = await relRes.json();
        relatedPlaces = relJson?.data?.relatedPlaces ?? [];
      }
    } catch {
      // non-critical
    }

    return { props: { place, relatedPlaces } };
  } catch {
    return { notFound: true };
  }
};
