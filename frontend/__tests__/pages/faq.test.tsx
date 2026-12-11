import { render, screen } from '@testing-library/react';
import FaqPage, { buildFaqJsonLd, FAQ_SECTIONS } from '../../pages/faq';

jest.mock('../../lib/og-image', () => ({
  buildOgImageUrl: () => 'https://londonlist.vercel.app/api/og?title=FAQ',
}));

jest.mock('../../lib/json-ld', () => ({
  safeJsonLd: (obj: unknown) => JSON.stringify(obj),
}));

jest.mock('../../lib/site', () => ({
  SITE_URL: 'https://londonlist.vercel.app',
}));

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe('FaqPage — layout', () => {
  it('renders the main heading', () => {
    render(<FaqPage />);
    expect(screen.getByRole('heading', { name: /frequently asked questions/i, level: 1 })).toBeInTheDocument();
  });

  it('renders all section headings', () => {
    render(<FaqPage />);
    for (const section of FAQ_SECTIONS) {
      expect(screen.getByRole('heading', { name: section.heading, level: 2 })).toBeInTheDocument();
    }
  });

  it('renders every question as a button', () => {
    render(<FaqPage />);
    for (const section of FAQ_SECTIONS) {
      for (const item of section.items) {
        expect(screen.getByRole('button', { name: item.q })).toBeInTheDocument();
      }
    }
  });

  it('renders CTA link to register', () => {
    render(<FaqPage />);
    const links = screen.getAllByRole('link', { name: /create your free account/i });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]).toHaveAttribute('href', '/register');
  });

  it('renders link to pricing page', () => {
    render(<FaqPage />);
    const link = screen.getByRole('link', { name: /see all plans/i });
    expect(link).toHaveAttribute('href', '/pricing');
  });
});

describe('buildFaqJsonLd — structured data', () => {
  it('returns a FAQPage type', () => {
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://example.com') as Record<string, unknown>;
    expect(jsonLd['@type']).toBe('FAQPage');
    expect(jsonLd['@context']).toBe('https://schema.org');
  });

  it('includes the correct page URL', () => {
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://example.com') as Record<string, unknown>;
    expect(jsonLd.url).toBe('https://example.com/faq');
  });

  it('produces one Question entry per FAQ item', () => {
    const totalItems = FAQ_SECTIONS.reduce((sum, s) => sum + s.items.length, 0);
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://example.com') as Record<string, unknown>;
    const entities = jsonLd.mainEntity as Array<Record<string, unknown>>;
    expect(entities).toHaveLength(totalItems);
  });

  it('each Question has an acceptedAnswer', () => {
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://example.com') as Record<string, unknown>;
    const entities = jsonLd.mainEntity as Array<Record<string, unknown>>;
    for (const entity of entities) {
      expect(entity['@type']).toBe('Question');
      const answer = entity.acceptedAnswer as Record<string, unknown>;
      expect(answer['@type']).toBe('Answer');
      expect(typeof answer.text).toBe('string');
      expect((answer.text as string).length).toBeGreaterThan(0);
    }
  });

  it('question names match the FAQ_SECTIONS data', () => {
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://example.com') as Record<string, unknown>;
    const entities = jsonLd.mainEntity as Array<Record<string, unknown>>;
    const names = entities.map((e) => e.name);
    for (const section of FAQ_SECTIONS) {
      for (const item of section.items) {
        expect(names).toContain(item.q);
      }
    }
  });

  it('works with a custom site URL', () => {
    const jsonLd = buildFaqJsonLd(FAQ_SECTIONS, 'https://custom.example') as Record<string, unknown>;
    expect(jsonLd.url).toBe('https://custom.example/faq');
  });

  it('works with an empty sections array', () => {
    const jsonLd = buildFaqJsonLd([], 'https://example.com') as Record<string, unknown>;
    const entities = jsonLd.mainEntity as Array<Record<string, unknown>>;
    expect(entities).toHaveLength(0);
  });
});

describe('FAQ_SECTIONS data integrity', () => {
  it('has at least 4 sections', () => {
    expect(FAQ_SECTIONS.length).toBeGreaterThanOrEqual(4);
  });

  it('every section has a heading and at least one item', () => {
    for (const section of FAQ_SECTIONS) {
      expect(typeof section.heading).toBe('string');
      expect(section.heading.length).toBeGreaterThan(0);
      expect(section.items.length).toBeGreaterThan(0);
    }
  });

  it('every item has a non-empty question and answer', () => {
    for (const section of FAQ_SECTIONS) {
      for (const item of section.items) {
        expect(typeof item.q).toBe('string');
        expect(item.q.length).toBeGreaterThan(0);
        expect(item.a).toBeTruthy();
      }
    }
  });

  it('no duplicate questions across sections', () => {
    const allQuestions = FAQ_SECTIONS.flatMap((s) => s.items.map((i) => i.q));
    const unique = new Set(allQuestions);
    expect(unique.size).toBe(allQuestions.length);
  });
});
