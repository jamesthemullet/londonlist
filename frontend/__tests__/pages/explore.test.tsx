import { render, screen, fireEvent } from '@testing-library/react';
import ExplorePage, { deriveAllCategories, sortLists, buildExplorePageJsonLd, getServerSideProps, buildFeaturedAreas, FEATURED_AREA_KEYS, buildFeaturedCategories, FEATURED_CATEGORY_KEYS } from '../../pages/explore';

jest.mock('../../context/AppContext', () => ({
  useAppContext: jest.fn(),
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

import { useAppContext } from '../../context/AppContext';
const mockUseAppContext = useAppContext as jest.Mock;

const LISTS = [
  {
    documentId: 'doc-1',
    name: 'Weekend Wanders',
    username: 'alice',
    itemCount: 5,
    viewCount: 20,
    categories: ['park', 'museum'],
  },
  {
    documentId: 'doc-2',
    name: 'Museum Trail',
    username: 'bob',
    itemCount: 8,
    viewCount: 100,
    categories: ['museum'],
  },
  {
    documentId: 'doc-3',
    name: 'Hidden Gems',
    username: 'alice',
    itemCount: 3,
    viewCount: 5,
    categories: ['restaurant', 'cafe'],
  },
];

beforeEach(() => {
  mockUseAppContext.mockReturnValue({ user: null, initialized: true });
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('ExplorePage — rendering', () => {
  it('renders the page heading', () => {
    render(<ExplorePage lists={[]} />);
    expect(screen.getByRole('heading', { name: /explore london lists/i })).toBeInTheDocument();
  });

  it('renders a list card for each public list', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    expect(screen.getByText('Museum Trail')).toBeInTheDocument();
    expect(screen.getByText('Hidden Gems')).toBeInTheDocument();
  });

  it('shows author name on each card', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getAllByText('by alice')).toHaveLength(2);
    expect(screen.getByText('by bob')).toBeInTheDocument();
  });

  it('links each card to /list/:username/:documentId', () => {
    render(<ExplorePage lists={LISTS} />);
    const link = screen.getByText('Weekend Wanders').closest('a');
    expect(link).toHaveAttribute('href', '/list/alice/doc-1');
  });

  it('shows the list count', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('3 lists')).toBeInTheDocument();
  });

  it('shows singular "list" when there is exactly one result', () => {
    render(<ExplorePage lists={[LISTS[0]]} />);
    expect(screen.getByText('1 list')).toBeInTheDocument();
  });

  it('shows empty message when there are no lists', () => {
    render(<ExplorePage lists={[]} />);
    expect(screen.getByText(/no public lists yet/i)).toBeInTheDocument();
  });
});

describe('ExplorePage — item counts', () => {
  it('shows item count on each card', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('5 places')).toBeInTheDocument();
    expect(screen.getByText('8 places')).toBeInTheDocument();
    expect(screen.getByText('3 places')).toBeInTheDocument();
  });

  it('shows singular "place" when item count is 1', () => {
    const singleItem = [{ ...LISTS[0], itemCount: 1, categories: [] as string[] }];
    render(<ExplorePage lists={singleItem} />);
    expect(screen.getByText('1 place')).toBeInTheDocument();
  });

  it('does not show item count for lists with 0 items', () => {
    const emptyList = [{ ...LISTS[0], itemCount: 0, categories: [] as string[] }];
    render(<ExplorePage lists={emptyList} />);
    expect(screen.queryByText(/\d+ place/)).not.toBeInTheDocument();
  });

  it('shows category list on each card', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('park · museum')).toBeInTheDocument();
    // "museum" appears in both a chip button and the Museum Trail card; both should be present
    expect(screen.getAllByText('museum').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('restaurant · cafe')).toBeInTheDocument();
  });

  it('caps displayed categories at 4', () => {
    const manyCategories = [
      {
        ...LISTS[0],
        categories: ['restaurant', 'cafe', 'park', 'museum', 'bar'],
      },
    ];
    render(<ExplorePage lists={manyCategories} />);
    expect(screen.getByText('restaurant · cafe · park · museum')).toBeInTheDocument();
  });

  it('does not show category line when categories array is empty', () => {
    const noCategories = [{ ...LISTS[0], categories: [] as string[] }];
    render(<ExplorePage lists={noCategories} />);
    // No category text like "park · museum" should appear in a card
    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });
});

describe('ExplorePage — view counts', () => {
  it('shows view count on cards that have views', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('100 views')).toBeInTheDocument();
    expect(screen.getByText('20 views')).toBeInTheDocument();
    expect(screen.getByText('5 views')).toBeInTheDocument();
  });

  it('shows singular "view" when view count is 1', () => {
    const oneView = [{ ...LISTS[0], viewCount: 1, categories: [] as string[] }];
    render(<ExplorePage lists={oneView} />);
    expect(screen.getByText('1 view')).toBeInTheDocument();
  });

  it('does not show view count when viewCount is 0', () => {
    const noViews = [{ ...LISTS[0], viewCount: 0, categories: [] as string[] }];
    render(<ExplorePage lists={noViews} />);
    expect(screen.queryByText(/^\d+ views?$/)).not.toBeInTheDocument();
  });

  it('does not show view count when viewCount is missing', () => {
    const noViewCount = [{ documentId: 'x', name: 'A List', username: 'u', itemCount: 2, categories: [] as string[] }];
    render(<ExplorePage lists={noViewCount} />);
    expect(screen.queryByText(/^\d+ views?$/)).not.toBeInTheDocument();
  });
});

describe('ExplorePage — category filter', () => {
  it('renders category filter chips', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'museum' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'park' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'restaurant' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'cafe' })).toBeInTheDocument();
  });

  it('does not render category filter when no lists have categories', () => {
    const noCatLists = LISTS.map((l) => ({ ...l, categories: [] as string[] }));
    render(<ExplorePage lists={noCatLists} />);
    expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
  });

  it('filters lists by category when a chip is clicked', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    expect(screen.getByText('Museum Trail')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Gems')).not.toBeInTheDocument();
  });

  it('shows all lists when "All" chip is clicked', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    expect(screen.getByText('Museum Trail')).toBeInTheDocument();
    expect(screen.getByText('Hidden Gems')).toBeInTheDocument();
  });

  it('deselects a category chip when clicked again', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.queryByText('Hidden Gems')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.getByText('Hidden Gems')).toBeInTheDocument();
  });

  it('shows no-match message when category filter + search have no results', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'park' }));
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'museum' } });
    expect(screen.getByText(/no lists match your filters/i)).toBeInTheDocument();
  });

  it('combines category filter and text search correctly', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'weekend' } });
    expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    expect(screen.queryByText('Museum Trail')).not.toBeInTheDocument();
  });

  it('the "All" chip has aria-pressed=true by default', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('a category chip has aria-pressed=false when not active', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByRole('button', { name: 'museum' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('sets aria-pressed=true on a clicked chip and false on "All"', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.getByRole('button', { name: 'museum' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('restores aria-pressed=true on "All" after deselecting a chip', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'museum' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('updates count correctly after category filter', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    expect(screen.getByText('2 lists')).toBeInTheDocument();
  });
});

describe('ExplorePage — search', () => {
  it('filters list cards by name', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'museum' } });
    expect(screen.getByText('Museum Trail')).toBeInTheDocument();
    expect(screen.queryByText('Weekend Wanders')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden Gems')).not.toBeInTheDocument();
  });

  it('filters list cards by username', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'bob' } });
    expect(screen.getByText('Museum Trail')).toBeInTheDocument();
    expect(screen.queryByText('Weekend Wanders')).not.toBeInTheDocument();
  });

  it('search is case-insensitive', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'HIDDEN' } });
    expect(screen.getByText('Hidden Gems')).toBeInTheDocument();
  });

  it('shows no-match message when search finds nothing', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'zzznomatch' } });
    expect(screen.getByText(/no lists match your filters/i)).toBeInTheDocument();
    expect(screen.queryByText('Weekend Wanders')).not.toBeInTheDocument();
  });

  it('updates the count as search narrows results', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'alice' } });
    expect(screen.getByText('2 lists')).toBeInTheDocument();
  });
});

describe('ExplorePage — conversion CTA', () => {
  it('shows CTA banner for unauthenticated initialized users', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: true });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText(/build your own list/i)).toBeInTheDocument();
  });

  it('CTA links to /register with ref param', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: true });
    render(<ExplorePage lists={LISTS} />);
    const link = screen.getByText(/build your own list/i).closest('a');
    expect(link).toHaveAttribute('href', '/register?ref=explore');
  });

  it('does not show CTA banner when user is logged in', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      initialized: true,
    });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText(/build your own list/i)).not.toBeInTheDocument();
  });

  it('does not show CTA banner before auth is initialized', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: false });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText(/build your own list/i)).not.toBeInTheDocument();
  });
});

describe('ExplorePage — Pro featured badge', () => {
  const LISTS_WITH_FEATURED = [
    { ...LISTS[0], isFeatured: true },
    { ...LISTS[1], isFeatured: false },
    { ...LISTS[2] },
  ];

  it('shows "Featured" badge on lists with isFeatured=true', () => {
    render(<ExplorePage lists={LISTS_WITH_FEATURED} />);
    expect(screen.getByText('Featured')).toBeInTheDocument();
  });

  it('shows only one "Featured" badge when only one list is featured', () => {
    render(<ExplorePage lists={LISTS_WITH_FEATURED} />);
    expect(screen.getAllByText('Featured')).toHaveLength(1);
  });

  it('does not show any featured badge when no lists are featured', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText('Featured')).not.toBeInTheDocument();
  });

  it('shows featured badge for every featured list', () => {
    const allFeatured = LISTS.map((l) => ({ ...l, isFeatured: true }));
    render(<ExplorePage lists={allFeatured} />);
    expect(screen.getAllByText('Featured')).toHaveLength(3);
  });

  it('featured badge is aria-hidden (text is already visible)', () => {
    render(<ExplorePage lists={LISTS_WITH_FEATURED} />);
    const badge = screen.getByText('Featured');
    expect(badge).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ExplorePage — Pro upgrade nudge', () => {
  it('shows upgrade nudge for logged-in non-Pro users', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      initialized: true,
    });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText(/upgrade to pro/i)).toBeInTheDocument();
  });

  it('upgrade nudge links to pricing with ref param', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      initialized: true,
    });
    render(<ExplorePage lists={LISTS} />);
    const link = screen.getByText(/upgrade to pro/i).closest('a');
    expect(link).toHaveAttribute('href', '/pricing?ref=explore-nudge');
  });

  it('does not show upgrade nudge for Pro users', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: true },
      initialized: true,
    });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText(/upgrade to pro/i)).not.toBeInTheDocument();
  });

  it('does not show upgrade nudge for logged-out users', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: true });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText(/upgrade to pro/i)).not.toBeInTheDocument();
  });

  it('does not show upgrade nudge before auth is initialized', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: false });
    render(<ExplorePage lists={LISTS} />);
    expect(screen.queryByText(/upgrade to pro/i)).not.toBeInTheDocument();
  });
});

describe('deriveAllCategories', () => {
  it('returns sorted unique categories from all lists', () => {
    const result = deriveAllCategories(LISTS);
    expect(result).toEqual(['cafe', 'museum', 'park', 'restaurant']);
  });

  it('deduplicates categories that appear in multiple lists', () => {
    const result = deriveAllCategories(LISTS);
    expect(result.filter((c) => c === 'museum')).toHaveLength(1);
  });

  it('returns empty array when no lists have categories', () => {
    const noCats = LISTS.map((l) => ({ ...l, categories: [] as string[] }));
    expect(deriveAllCategories(noCats)).toEqual([]);
  });

  it('returns empty array for empty list', () => {
    expect(deriveAllCategories([])).toEqual([]);
  });
});

describe('sortLists', () => {
  const input = [
    { documentId: 'a', name: 'Zoos', username: 'x', itemCount: 2, viewCount: 50, categories: [] as string[] },
    { documentId: 'b', name: 'Art Galleries', username: 'y', itemCount: 10, viewCount: 10, categories: [] as string[] },
    { documentId: 'c', name: 'Markets', username: 'z', itemCount: 5, viewCount: 200, categories: [] as string[] },
  ];

  it('sorts by most-places descending', () => {
    const result = sortLists(input, 'most-places');
    expect(result.map((l) => l.itemCount)).toEqual([10, 5, 2]);
  });

  it('sorts by fewest-places ascending', () => {
    const result = sortLists(input, 'fewest-places');
    expect(result.map((l) => l.itemCount)).toEqual([2, 5, 10]);
  });

  it('sorts alphabetically by name', () => {
    const result = sortLists(input, 'alphabetical');
    expect(result.map((l) => l.name)).toEqual(['Art Galleries', 'Markets', 'Zoos']);
  });

  it('sorts by most-viewed descending', () => {
    const result = sortLists(input, 'most-viewed');
    expect(result.map((l) => l.viewCount)).toEqual([200, 50, 10]);
  });

  it('treats missing viewCount as 0 for most-viewed', () => {
    const withMissing = [
      { documentId: 'a', name: 'A', username: 'x', itemCount: 1, categories: [] as string[] },
      { documentId: 'b', name: 'B', username: 'y', itemCount: 1, viewCount: 5, categories: [] as string[] },
    ];
    const result = sortLists(withMissing, 'most-viewed');
    expect(result[0].viewCount).toBe(5);
  });

  it('does not mutate the original array', () => {
    const original = [...input];
    sortLists(input, 'most-places');
    expect(input).toEqual(original);
  });

  it('returns empty array unchanged', () => {
    expect(sortLists([], 'most-places')).toEqual([]);
  });

  it('handles ties in itemCount by preserving relative order for most-places', () => {
    const tied = [
      { documentId: 'x', name: 'B', username: 'u', itemCount: 5, categories: [] as string[] },
      { documentId: 'y', name: 'A', username: 'u', itemCount: 5, categories: [] as string[] },
    ];
    const result = sortLists(tied, 'most-places');
    expect(result.map((l) => l.itemCount)).toEqual([5, 5]);
  });
});

describe('ExplorePage — sort controls', () => {
  it('renders the sort select with default "Most places" option selected', () => {
    render(<ExplorePage lists={LISTS} />);
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    expect(select).toHaveValue('most-places');
  });

  it('renders all four sort options including most-viewed', () => {
    render(<ExplorePage lists={LISTS} />);
    const options = screen.getAllByRole('option');
    const values = options.map((o) => (o as HTMLOptionElement).value);
    expect(values).toContain('most-places');
    expect(values).toContain('fewest-places');
    expect(values).toContain('alphabetical');
    expect(values).toContain('most-viewed');
  });

  it('renders a visible "Sort by" label', () => {
    render(<ExplorePage lists={LISTS} />);
    expect(screen.getByText('Sort by')).toBeInTheDocument();
  });

  it('defaults to most-places order (Museum Trail with 8 appears before Weekend Wanders with 5)', () => {
    render(<ExplorePage lists={LISTS} />);
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Museum Trail', 'Hidden Gems'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const museumIdx = names.findIndex((n) => n?.includes('Museum Trail'));
    const weekendIdx = names.findIndex((n) => n?.includes('Weekend Wanders'));
    expect(museumIdx).toBeLessThan(weekendIdx);
  });

  it('re-orders to alphabetical when A–Z is selected', () => {
    render(<ExplorePage lists={LISTS} />);
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    fireEvent.change(select, { target: { value: 'alphabetical' } });
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Museum Trail', 'Hidden Gems'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const hiddenIdx = names.findIndex((n) => n?.includes('Hidden Gems'));
    const museumIdx = names.findIndex((n) => n?.includes('Museum Trail'));
    const weekendIdx = names.findIndex((n) => n?.includes('Weekend Wanders'));
    expect(hiddenIdx).toBeLessThan(museumIdx);
    expect(museumIdx).toBeLessThan(weekendIdx);
  });

  it('re-orders to fewest-places when selected (Hidden Gems with 3 appears first)', () => {
    render(<ExplorePage lists={LISTS} />);
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    fireEvent.change(select, { target: { value: 'fewest-places' } });
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Museum Trail', 'Hidden Gems'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const hiddenIdx = names.findIndex((n) => n?.includes('Hidden Gems'));
    const museumIdx = names.findIndex((n) => n?.includes('Museum Trail'));
    expect(hiddenIdx).toBeLessThan(museumIdx);
  });

  it('re-orders to most-viewed when selected (Museum Trail with 100 views appears first)', () => {
    render(<ExplorePage lists={LISTS} />);
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    fireEvent.change(select, { target: { value: 'most-viewed' } });
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Museum Trail', 'Hidden Gems'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const museumIdx = names.findIndex((n) => n?.includes('Museum Trail'));
    const hiddenIdx = names.findIndex((n) => n?.includes('Hidden Gems'));
    expect(museumIdx).toBeLessThan(hiddenIdx);
  });

  it('applies sort after category filter', () => {
    render(<ExplorePage lists={LISTS} />);
    fireEvent.click(screen.getByRole('button', { name: 'museum' }));
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    fireEvent.change(select, { target: { value: 'fewest-places' } });
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Museum Trail'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const weekendIdx = names.findIndex((n) => n?.includes('Weekend Wanders'));
    const museumIdx = names.findIndex((n) => n?.includes('Museum Trail'));
    expect(weekendIdx).toBeLessThan(museumIdx);
  });

  it('applies sort after text search', () => {
    render(<ExplorePage lists={LISTS} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'alice' } });
    const select = screen.getByRole('combobox', { name: /sort lists/i });
    fireEvent.change(select, { target: { value: 'alphabetical' } });
    const cards = screen.getAllByRole('link').filter((el) =>
      ['Weekend Wanders', 'Hidden Gems'].some((name) =>
        el.textContent?.includes(name),
      ),
    );
    const names = cards.map((c) => c.textContent);
    const hiddenIdx = names.findIndex((n) => n?.includes('Hidden Gems'));
    const weekendIdx = names.findIndex((n) => n?.includes('Weekend Wanders'));
    expect(hiddenIdx).toBeLessThan(weekendIdx);
  });
});

describe('buildExplorePageJsonLd', () => {
  const SITE_URL = 'https://example.com';

  it('returns a CollectionPage schema type', () => {
    const result = buildExplorePageJsonLd([], SITE_URL) as Record<string, unknown>;
    expect(result['@type']).toBe('CollectionPage');
    expect(result['@context']).toBe('https://schema.org');
  });

  it('sets the name to "Explore London Lists"', () => {
    const result = buildExplorePageJsonLd([], SITE_URL) as Record<string, unknown>;
    expect(result.name).toBe('Explore London Lists');
  });

  it('sets the url to the explore page', () => {
    const result = buildExplorePageJsonLd([], SITE_URL) as Record<string, unknown>;
    expect(result.url).toBe('https://example.com/explore');
  });

  it('returns empty hasPart when no lists are provided', () => {
    const result = buildExplorePageJsonLd([], SITE_URL) as Record<string, unknown>;
    expect(result.hasPart).toEqual([]);
  });

  it('includes an ItemList entry for each list with a username', () => {
    const result = buildExplorePageJsonLd(LISTS, SITE_URL) as Record<string, unknown>;
    const parts = result.hasPart as Array<Record<string, unknown>>;
    expect(parts).toHaveLength(3);
    expect(parts[0]['@type']).toBe('ItemList');
  });

  it('sets the correct URL for each list', () => {
    const result = buildExplorePageJsonLd([LISTS[0]], SITE_URL) as Record<string, unknown>;
    const parts = result.hasPart as Array<Record<string, unknown>>;
    expect(parts[0].url).toBe('https://example.com/list/alice/doc-1');
  });

  it('sets numberOfItems from itemCount', () => {
    const result = buildExplorePageJsonLd([LISTS[0]], SITE_URL) as Record<string, unknown>;
    const parts = result.hasPart as Array<Record<string, unknown>>;
    expect(parts[0].numberOfItems).toBe(5);
  });

  it('excludes lists without a username', () => {
    const listsWithNull = [
      ...LISTS,
      { documentId: 'doc-anon', name: 'Anon list', username: null as string | null, itemCount: 2, categories: [] as string[] },
    ];
    const result = buildExplorePageJsonLd(listsWithNull, SITE_URL) as Record<string, unknown>;
    const parts = result.hasPart as Array<Record<string, unknown>>;
    expect(parts).toHaveLength(3);
  });

  it('uses the provided siteUrl as the base for all URLs', () => {
    const result = buildExplorePageJsonLd([LISTS[0]], 'https://londonlist.co.uk') as Record<string, unknown>;
    const parts = result.hasPart as Array<Record<string, unknown>>;
    expect(parts[0].url).toContain('https://londonlist.co.uk');
    expect(result.url).toBe('https://londonlist.co.uk/explore');
  });
});

describe('sortLists — featured-first ordering', () => {
  const base = [
    { documentId: 'a', name: 'Zoos', username: 'x', itemCount: 2, viewCount: 50, categories: [] as string[] },
    { documentId: 'b', name: 'Art Galleries', username: 'y', itemCount: 10, viewCount: 10, categories: [] as string[], isFeatured: true },
    { documentId: 'c', name: 'Markets', username: 'z', itemCount: 5, viewCount: 200, categories: [] as string[], isFeatured: false },
  ];

  it('puts featured lists before non-featured for most-places sort', () => {
    const result = sortLists(base, 'most-places');
    expect(result[0].documentId).toBe('b');
  });

  it('puts featured lists before non-featured for fewest-places sort', () => {
    const result = sortLists(base, 'fewest-places');
    expect(result[0].documentId).toBe('b');
  });

  it('puts featured lists before non-featured for alphabetical sort', () => {
    const result = sortLists(base, 'alphabetical');
    expect(result[0].documentId).toBe('b');
  });

  it('puts featured lists before non-featured for most-viewed sort', () => {
    const result = sortLists(base, 'most-viewed');
    expect(result[0].documentId).toBe('b');
  });

  it('within featured group, applies the chosen sort (most-places)', () => {
    const input = [
      { documentId: 'a', name: 'Z', username: 'x', itemCount: 2, categories: [] as string[], isFeatured: true },
      { documentId: 'b', name: 'A', username: 'y', itemCount: 10, categories: [] as string[], isFeatured: true },
    ];
    const result = sortLists(input, 'most-places');
    expect(result[0].documentId).toBe('b');
  });

  it('within non-featured group, applies the chosen sort (alphabetical)', () => {
    const input = [
      { documentId: 'a', name: 'Zoos', username: 'x', itemCount: 2, categories: [] as string[] },
      { documentId: 'b', name: 'Art', username: 'y', itemCount: 10, categories: [] as string[] },
    ];
    const result = sortLists(input, 'alphabetical');
    expect(result[0].documentId).toBe('b');
  });

  it('all featured lists appear before all non-featured lists with multiple of each', () => {
    const input = [
      { documentId: 'nf1', name: 'B', username: 'x', itemCount: 5, categories: [] as string[] },
      { documentId: 'f1', name: 'C', username: 'y', itemCount: 3, categories: [] as string[], isFeatured: true },
      { documentId: 'nf2', name: 'A', username: 'z', itemCount: 8, categories: [] as string[] },
      { documentId: 'f2', name: 'D', username: 'w', itemCount: 1, categories: [] as string[], isFeatured: true },
    ];
    const result = sortLists(input, 'alphabetical');
    const featuredIds = result.filter((l) => l.isFeatured).map((l) => l.documentId);
    const nonFeaturedIds = result.filter((l) => !l.isFeatured).map((l) => l.documentId);
    const lastFeaturedIdx = result.findIndex((l) => l.documentId === featuredIds[featuredIds.length - 1]);
    const firstNonFeaturedIdx = result.findIndex((l) => l.documentId === nonFeaturedIds[0]);
    expect(lastFeaturedIdx).toBeLessThan(firstNonFeaturedIdx);
  });
});

describe('buildFeaturedAreas', () => {
  it('returns an entry for each key in FEATURED_AREA_KEYS', () => {
    const areas = buildFeaturedAreas();
    expect(areas).toHaveLength(FEATURED_AREA_KEYS.length);
  });

  it('each area has a label, emoji, key, and href', () => {
    const areas = buildFeaturedAreas();
    for (const area of areas) {
      expect(area.key).toBeTruthy();
      expect(area.label).toBeTruthy();
      expect(area.emoji).toBeTruthy();
      expect(area.href).toMatch(/^\/area\//);
    }
  });

  it('Shoreditch area has the correct href', () => {
    const areas = buildFeaturedAreas();
    const shoreditch = areas.find((a) => a.key === 'Shoreditch');
    expect(shoreditch).toBeDefined();
    expect(shoreditch?.href).toBe('/area/shoreditch');
  });

  it('South Bank area uses a URL-encoded slug', () => {
    const areas = buildFeaturedAreas();
    const southBank = areas.find((a) => a.key === 'South Bank');
    expect(southBank).toBeDefined();
    expect(southBank?.href).toMatch(/^\/area\//);
    expect(southBank?.href).not.toContain(' ');
  });
});

describe('ExplorePage — browse by area section', () => {
  it('renders the browse by area heading', () => {
    render(<ExplorePage lists={[]} />);
    expect(screen.getByRole('heading', { name: /browse london by area/i })).toBeInTheDocument();
  });

  it('renders a link for each featured area', () => {
    render(<ExplorePage lists={[]} />);
    for (const key of FEATURED_AREA_KEYS) {
      const areas = buildFeaturedAreas();
      const area = areas.find((a) => a.key === key);
      if (area) {
        expect(screen.getByRole('link', { name: new RegExp(area.label, 'i') })).toBeInTheDocument();
      }
    }
  });

  it('renders a "Browse all London areas" link pointing to /area', () => {
    render(<ExplorePage lists={[]} />);
    const link = screen.getByRole('link', { name: /browse all london areas/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/area');
  });

  it('area links point to the correct /area/[slug] path', () => {
    render(<ExplorePage lists={[]} />);
    const areas = buildFeaturedAreas();
    const shoreditch = areas.find((a) => a.key === 'Shoreditch');
    if (shoreditch) {
      const link = screen.getByRole('link', { name: /shoreditch/i });
      expect(link).toHaveAttribute('href', shoreditch.href);
    }
  });
});

describe('getServerSideProps', () => {
  beforeEach(() => { jest.resetAllMocks(); });

  it('returns lists from the API on a successful response', async () => {
    const data = [
      { documentId: 'doc-1', name: 'Weekend Wanders', username: 'alice', itemCount: 5, categories: [] as string[] },
    ];
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data }),
    });
    const result = await getServerSideProps({} as Parameters<typeof getServerSideProps>[0]);
    expect(result).toEqual({ props: { lists: data } });
  });

  it('returns empty lists array when the API response is not ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false });
    const result = await getServerSideProps({} as Parameters<typeof getServerSideProps>[0]);
    expect(result).toEqual({ props: { lists: [] } });
  });

  it('returns empty lists array when the API response has no data field', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    });
    const result = await getServerSideProps({} as Parameters<typeof getServerSideProps>[0]);
    expect(result).toEqual({ props: { lists: [] } });
  });

  it('returns empty lists array when fetch throws', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));
    const result = await getServerSideProps({} as Parameters<typeof getServerSideProps>[0]);
    expect(result).toEqual({ props: { lists: [] } });
  });
});

describe('buildFeaturedCategories', () => {
  it('returns an array of featured categories', () => {
    const cats = buildFeaturedCategories();
    expect(Array.isArray(cats)).toBe(true);
    expect(cats.length).toBeGreaterThan(0);
  });

  it('each entry has key, label, emoji, and href', () => {
    for (const cat of buildFeaturedCategories()) {
      expect(typeof cat.key).toBe('string');
      expect(typeof cat.label).toBe('string');
      expect(typeof cat.emoji).toBe('string');
      expect(cat.href).toMatch(/^\/explore\//);
    }
  });

  it('museum entry has correct href', () => {
    const cats = buildFeaturedCategories();
    const museum = cats.find((c) => c.key === 'museum');
    expect(museum).toBeDefined();
    expect(museum?.href).toBe('/explore/museum');
    expect(museum?.label).toBe('Museums');
  });

  it('returns one entry per FEATURED_CATEGORY_KEYS entry', () => {
    const cats = buildFeaturedCategories();
    expect(cats.length).toBe(FEATURED_CATEGORY_KEYS.length);
  });
});

describe('ExplorePage — browse by category section', () => {
  it('renders the browse by category heading', () => {
    render(<ExplorePage lists={[]} />);
    expect(screen.getByRole('heading', { name: /browse by category/i })).toBeInTheDocument();
  });

  it('renders a link for each featured category', () => {
    render(<ExplorePage lists={[]} />);
    const cats = buildFeaturedCategories();
    for (const cat of cats) {
      expect(screen.getByRole('link', { name: new RegExp(cat.label, 'i') })).toBeInTheDocument();
    }
  });

  it('category links point to the correct /explore/[category] path', () => {
    render(<ExplorePage lists={[]} />);
    const cats = buildFeaturedCategories();
    const museum = cats.find((c) => c.key === 'museum');
    if (museum) {
      const link = screen.getByRole('link', { name: /museums/i });
      expect(link).toHaveAttribute('href', '/explore/museum');
    }
  });
});
