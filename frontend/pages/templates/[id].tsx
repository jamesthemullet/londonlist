import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import type { GetStaticPaths, GetStaticProps } from 'next';
import BookingLinks from '../../components/booking-links/booking-links';
import UpgradeModal from '../../components/upgrade-modal/upgrade-modal';
import { TEMPLATES } from '../../lib/templates';
import type { Template } from '../../lib/templates';
import { buildOgImageUrl } from '../../lib/og-image';
import { safeJsonLd } from '../../lib/json-ld';
import { SITE_URL } from '../../lib/site';
import { useAppContext } from '../../context/AppContext';
import { useCopyList } from '../../hooks/use-copy-list';
import styles from './[id].module.css';

type Props = {
  template: Template;
  relatedTemplates: Template[];
};

export function buildTemplateJsonLd(template: Template, siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${template.name} — London Starter List`,
    description: template.description,
    url: `${siteUrl}/templates/${template.id}`,
    numberOfItems: template.items.length,
    itemListElement: template.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
    })),
  };
}

type CopyButtonProps = {
  template: Template;
  onLimitReached: () => void;
};

export function CopyButton({ template, onLimitReached }: CopyButtonProps) {
  const { user } = useAppContext();
  const { copyState, handleCopy } = useCopyList(template.name, template.items, { onLimitReached });

  if (!user) {
    return (
      <div className={styles.copySection}>
        <Link href="/register" className={styles.signInCta}>
          Sign up free to copy this list
        </Link>
        <p className={styles.signInNote}>No credit card needed · Cancel anytime</p>
      </div>
    );
  }

  if (copyState === 'done') {
    return (
      <div className={styles.copySection}>
        <p className={styles.copySuccess}>
          List copied!{' '}
          <Link href="/my-list" className={styles.copySuccessLink}>
            View your lists →
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.copySection}>
      <button
        type="button"
        className={styles.copyButton}
        onClick={handleCopy}
        disabled={copyState === 'copying'}
        aria-busy={copyState === 'copying'}
      >
        {copyState === 'copying' ? 'Copying…' : '+ Copy this list to my account'}
      </button>
      {copyState === 'error' && (
        <p className={styles.copyError}>Something went wrong. Please try again.</p>
      )}
    </div>
  );
}

export default function TemplateDetailPage({ template, relatedTemplates }: Props) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const jsonLd = buildTemplateJsonLd(template, SITE_URL);
  const pageTitle = `${template.name} — London Starter List`;
  const canonicalUrl = `${SITE_URL}/templates/${template.id}`;
  const ogImage = buildOgImageUrl({ title: template.name, itemCount: template.items.length }, SITE_URL);

  return (
    <>
      <Head>
        <title>{`${pageTitle} — London List`}</title>
        <meta name="description" content={template.description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" key="og:type" content="article" />
        <meta property="og:site_name" key="og:site_name" content="London List" />
        <meta property="og:title" key="og:title" content={pageTitle} />
        <meta property="og:description" key="og:description" content={template.description} />
        <meta property="og:url" key="og:url" content={canonicalUrl} />
        <meta property="og:image" key="og:image" content={ogImage} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content={pageTitle} />
        <meta name="twitter:description" key="twitter:description" content={template.description} />
        <meta name="twitter:image" key="twitter:image" content={ogImage} />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
      </Head>
      <div className={styles.main}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/templates" className={styles.breadcrumbLink}>
            Starter Lists
          </Link>
          <span className={styles.breadcrumbSep} aria-hidden="true">
            ›
          </span>
          <span aria-current="page">{template.name}</span>
        </nav>

        <div className={styles.hero}>
          <h1 className={styles.heading}>{template.name}</h1>
          <p className={styles.description}>{template.description}</p>
          <div className={styles.tags}>
            {template.tags.map((tag) => (
              <span key={tag} className={styles.tag}>
                {tag}
              </span>
            ))}
          </div>
        </div>

        <CopyButton template={template} onLimitReached={() => setShowUpgradeModal(true)} />

        <section className={styles.placesSection}>
          <h2 className={styles.placesHeading}>
            {template.items.length} place{template.items.length === 1 ? '' : 's'} in this list
          </h2>
          <ul className={styles.placeList} aria-label="Places in this list">
            {template.items.map((item, index) => (
              <li key={item.osm_id} className={styles.placeItem}>
                <span className={styles.placeNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <div className={styles.placeInfo}>
                  <span className={styles.placeName}>{item.name}</span>
                  {item.category && (
                    <span className={styles.placeCategory}>{item.category}</span>
                  )}
                  <BookingLinks name={item.name} category={item.category} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <CopyButton template={template} onLimitReached={() => setShowUpgradeModal(true)} />
      </div>

      {relatedTemplates.length > 0 && (
        <section className={styles.relatedSection} aria-label="More starter lists">
          <h2 className={styles.relatedHeading}>More starter lists</h2>
          <ul className={styles.relatedGrid}>
            {relatedTemplates.map((related) => (
              <li key={related.id}>
                <Link href={`/templates/${related.id}`} className={styles.relatedCard}>
                  <span className={styles.relatedName}>{related.name}</span>
                  <span className={styles.relatedCount}>
                    {related.items.length} place{related.items.length === 1 ? '' : 's'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.allTemplatesLink}>
            <Link href="/templates">Browse all starter lists →</Link>
          </p>
        </section>
      )}

      <UpgradeModal isOpen={showUpgradeModal} onClose={() => setShowUpgradeModal(false)} />
    </>
  );
}

export const getStaticPaths: GetStaticPaths = () => {
  return {
    paths: TEMPLATES.map((t) => ({ params: { id: t.id } })),
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<Props> = ({ params }) => {
  const id = params?.id as string;
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) {
    return { notFound: true };
  }
  const relatedTemplates = TEMPLATES.filter((t) => t.id !== id).slice(0, 3);
  return {
    props: { template, relatedTemplates },
  };
};
