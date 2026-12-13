import Head from "next/head";
import Link from "next/link";
import { useAppContext } from "../../context/AppContext";
import { AREA_META, encodeAreaSlug } from "../../lib/area-meta";
import { buildOgImageUrl } from "../../lib/og-image";
import { safeJsonLd } from "../../lib/json-ld";
import { SITE_URL } from "../../lib/site";
import styles from "./area.module.css";

export function buildAreaIndexJsonLd(siteUrl: string): object {
	return {
		"@context": "https://schema.org",
		"@type": "CollectionPage",
		name: "Browse London by Area",
		description:
			"Explore places across London's neighbourhoods and boroughs — museums, restaurants, parks, bars and more.",
		url: `${siteUrl}/area`,
	};
}

export function buildAreaIndexBreadcrumbJsonLd(siteUrl: string): object {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: [
			{ "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
			{ "@type": "ListItem", position: 2, name: "Explore", item: `${siteUrl}/explore` },
			{ "@type": "ListItem", position: 3, name: "Browse by area", item: `${siteUrl}/area` },
		],
	};
}

const OG_IMAGE = buildOgImageUrl({ title: 'Browse London by Area — London List' }, SITE_URL);

export default function AreaIndexPage() {
	const { user, initialized } = useAppContext();
	const areas = Object.entries(AREA_META);
	const jsonLd = buildAreaIndexJsonLd(SITE_URL);
	const breadcrumbJsonLd = buildAreaIndexBreadcrumbJsonLd(SITE_URL);

	return (
		<>
			<Head>
				<title>Browse London by Area — London List</title>
				<meta
					name="description"
					content="Explore places across London's neighbourhoods and boroughs — museums, restaurants, parks, bars and more."
				/>
				<link rel="canonical" href={`${SITE_URL}/area`} />
				<meta property="og:type" key="og:type" content="website" />
				<meta property="og:site_name" key="og:site_name" content="London List" />
				<meta
					property="og:title"
					key="og:title"
					content="Browse London by Area — London List"
				/>
				<meta
					property="og:description"
					key="og:description"
					content="Explore places across London's neighbourhoods and boroughs — museums, restaurants, parks, bars and more."
				/>
				<meta property="og:url" key="og:url" content={`${SITE_URL}/area`} />
				<meta property="og:locale" key="og:locale" content="en_GB" />
				<meta property="og:image" key="og:image" content={OG_IMAGE} />
				<meta name="twitter:card" key="twitter:card" content="summary_large_image" />
				<meta
					name="twitter:title"
					key="twitter:title"
					content="Browse London by Area — London List"
				/>
				<meta
					name="twitter:description"
					key="twitter:description"
					content="Explore places across London's neighbourhoods and boroughs."
				/>
				<meta name="twitter:image" key="twitter:image" content={OG_IMAGE} />
				{jsonLd && (
					// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS
					<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
				)}
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data; safeJsonLd escapes </script> to prevent XSS */}
				<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }} />
			</Head>
			<div className={styles.main}>
				<nav aria-label="Breadcrumb" className={styles.breadcrumb}>
					<Link href="/explore">Explore</Link>
					{" › "}
					<span aria-current="page">Browse by area</span>
				</nav>

				<div className={styles.hero}>
					<h1 className={styles.heading}>Browse London by Area</h1>
					<p className={styles.subheading}>
						Explore places across London&apos;s neighbourhoods and boroughs —
						museums, restaurants, parks, bars, and hidden gems.
					</p>
				</div>

				{initialized && !user && (
					<div className={styles.ctaBanner}>
						<p className={styles.ctaText}>
							Found somewhere you want to visit?{" "}
							<Link href="/register?ref=area-index">
								Build your own London list — it&apos;s free.
							</Link>
						</p>
					</div>
				)}

				<ul className={styles.grid} aria-label="London areas">
					{areas.map(([area, meta]) => (
						<li key={area}>
							<Link
								href={`/area/${encodeAreaSlug(area)}`}
								className={styles.card}
							>
								<span className={styles.emoji} aria-hidden="true">
									{meta.emoji}
								</span>
								<span className={styles.areaName}>{meta.label}</span>
								<span className={styles.areaDesc}>
									{meta.description.slice(0, 80)}…
								</span>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</>
	);
}
