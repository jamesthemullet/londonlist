import { render, screen, waitFor } from '@testing-library/react';
import { useQuery } from '@apollo/client/react';
import Home, { buildWebSiteJsonLd, formatStatNumber } from '../../pages/index';

jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
}));

jest.mock('../../hooks/use-auth-header', () => ({
  useAuthHeader: () => ({}),
}));

jest.mock('../../hooks/use-plan-limits', () => ({
  usePlanLimits: () => ({ freeListLimit: 3, freeItemLimit: 20 }),
}));

jest.mock('../../context/AppContext', () => ({
  useAppContext: jest.fn(),
}));

jest.mock('../../components/search/place-search', () => ({
  __esModule: true,
  default: ({ listId, itemCount }: { listId?: string; itemCount?: number }) => (
    <div data-testid="place-search" data-list-id={listId} data-item-count={itemCount} />
  ),
}));

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

import { useAppContext } from '../../context/AppContext';
const mockUseAppContext = useAppContext as jest.Mock;
const mockUseQuery = useQuery as unknown as jest.Mock;

const PUBLIC_LISTS = [
  { documentId: 'doc-1', name: 'Weekend Wanders', username: 'alice' },
  { documentId: 'doc-2', name: 'Museums Tour', username: 'bob' },
];

function mockFetch(data: object, ok = true) {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(data),
  } as Response);
}

function mockFetchByUrl(urlMap: Record<string, object>) {
  global.fetch = jest.fn().mockImplementation((url: string) => {
    const match = Object.keys(urlMap).find((k) => url.includes(k));
    const data = match ? urlMap[match] : {};
    return Promise.resolve({ ok: true, json: () => Promise.resolve(data) } as Response);
  });
}

function mockListQueries({
  lists = [{ documentId: 'list-1' }],
  items = [],
}: {
  lists?: Array<{ documentId: string }>;
  items?: Array<{ completed: boolean; visitedAt: string | null }>;
} = {}) {
  mockUseQuery.mockImplementation((query: { definitions: [{ name: { value: string } }] }) => {
    const name = query.definitions[0]?.name?.value;
    if (name === 'GetMyLists') return { data: { myLists: lists } };
    return { data: { listItems: items } };
  });
}

beforeEach(() => {
  mockUseAppContext.mockReturnValue({ user: null, setUser: jest.fn(), initialized: true });
  mockListQueries();
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('Home page — public lists', () => {
  it('renders "Community lists" section after fetching public lists', async () => {
    mockFetch({ data: PUBLIC_LISTS });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Community lists')).toBeInTheDocument();
    });

    expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    expect(screen.getByText('Museums Tour')).toBeInTheDocument();
  });

  it('renders author names alongside list names', async () => {
    mockFetch({ data: PUBLIC_LISTS });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('by alice')).toBeInTheDocument();
    });

    expect(screen.getByText('by bob')).toBeInTheDocument();
  });

  it('links each list to /list/:username/:documentId', async () => {
    mockFetch({ data: PUBLIC_LISTS });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Weekend Wanders')).toBeInTheDocument();
    });

    const link = screen.getByText('Weekend Wanders').closest('a');
    expect(link).toHaveAttribute('href', '/list/alice/doc-1');
  });

  it('links each author to their profile page without nesting anchors', async () => {
    mockFetch({ data: PUBLIC_LISTS });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('by alice')).toBeInTheDocument();
    });

    const authorLink = screen.getByText('by alice').closest('a');
    expect(authorLink).toHaveAttribute('href', '/profile/alice');
    // the author link must not be inside another anchor
    expect(authorLink?.closest('a')?.parentElement?.closest('a')).toBeNull();
  });

  it('omits the author link when a public list has no username', async () => {
    mockFetch({ data: [{ documentId: 'doc-3', name: 'No Author List', username: null }] });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('No Author List')).toBeInTheDocument();
    });

    expect(screen.queryByText(/^by /)).not.toBeInTheDocument();
  });

  it('does not render "Community lists" section when the API returns an empty array', async () => {
    mockFetch({ data: [] });

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(screen.queryByText('Community lists')).not.toBeInTheDocument();
  });

  it('does not render "Community lists" section when the API call fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(screen.queryByText('Community lists')).not.toBeInTheDocument();
  });

  it('fetches from the public lists endpoint', async () => {
    mockFetch({ data: [] });

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/lists/public'),
      );
    });
  });
});

describe('Home page — logged-out hero', () => {
  beforeEach(() => {
    mockFetch({ data: [] });
    mockUseAppContext.mockReturnValue({ user: null, setUser: jest.fn(), initialized: true });
  });

  it('shows the marketing headline for logged-out users', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Your London bucket list, beautifully organised',
    );
  });

  it('shows "Create your free list" CTA linking to /register', () => {
    render(<Home />);
    const link = screen.getByRole('link', { name: 'Create your free list' });
    expect(link).toHaveAttribute('href', '/register');
  });

  it('shows "Log in" link for existing users', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('shows feature highlights', () => {
    render(<Home />);
    expect(screen.getByText('Discover London')).toBeInTheDocument();
    expect(screen.getByText('Track your visits')).toBeInTheDocument();
    expect(screen.getByText('Share with friends')).toBeInTheDocument();
  });

  it('does not show the place search box for logged-out users', () => {
    render(<Home />);
    expect(screen.queryByTestId('place-search')).not.toBeInTheDocument();
  });
});

describe('Home page — starter lists teaser', () => {
  beforeEach(() => {
    mockFetch({ data: [] });
    mockUseAppContext.mockReturnValue({ user: null, setUser: jest.fn(), initialized: true });
  });

  it('shows the "Start with a ready-made list" heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { name: /start with a ready-made list/i })).toBeInTheDocument();
  });

  it('renders exactly 3 featured template cards', () => {
    render(<Home />);
    const section = screen.getByRole('region', { name: /starter lists/i });
    const links = section.querySelectorAll('a[href^="/templates/"]');
    expect(links).toHaveLength(3);
  });

  it('renders template names as card links to their detail pages', () => {
    render(<Home />);
    const link = screen.getByRole('link', { name: /london weekend icons/i });
    expect(link).toHaveAttribute('href', '/templates/london-weekend-icons');
  });

  it('shows a place count on each template card', () => {
    render(<Home />);
    const counts = screen.getAllByText(/\d+ places/i);
    expect(counts.length).toBeGreaterThanOrEqual(3);
  });

  it('renders a "Browse all starter lists" link to /templates', () => {
    render(<Home />);
    const link = screen.getByRole('link', { name: /browse all starter lists/i });
    expect(link).toHaveAttribute('href', '/templates');
  });

  it('does not show the starter lists section for logged-in users', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });
    render(<Home />);
    expect(screen.queryByRole('heading', { name: /start with a ready-made list/i })).not.toBeInTheDocument();
  });
});

describe('Home page — logged-in hero', () => {
  beforeEach(() => {
    mockFetch({ data: [] });
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });
  });

  it('shows the search prompt headline for logged-in users', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'What do you want to do in London?',
    );
  });

  it('shows the place search box for logged-in users', () => {
    render(<Home />);
    expect(screen.getByTestId('place-search')).toBeInTheDocument();
  });

  it('targets the first list when adding places from the search box', () => {
    mockListQueries({
      lists: [{ documentId: 'list-9' }],
      items: [{ completed: false, visitedAt: null }],
    });
    render(<Home />);
    const search = screen.getByTestId('place-search');
    expect(search).toHaveAttribute('data-list-id', 'list-9');
    expect(search).toHaveAttribute('data-item-count', '1');
  });

  it('shows "View your list" link', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /view your list/i })).toHaveAttribute('href', '/my-list');
  });

  it('does not show the marketing headline for logged-in users', () => {
    render(<Home />);
    expect(screen.queryByText('Your London bucket list, beautifully organised')).not.toBeInTheDocument();
  });

  it('does not show feature highlights for logged-in users', () => {
    render(<Home />);
    expect(screen.queryByText('Discover London')).not.toBeInTheDocument();
  });
});

describe('Home page — Pro upgrade nudge', () => {
  beforeEach(() => {
    mockFetch({ data: [] });
  });

  it('shows the upgrade nudge for free users', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });

    render(<Home />);

    expect(screen.getByRole('complementary', { name: /upgrade to pro/i })).toBeInTheDocument();
    expect(screen.getByText(/free plan/i)).toBeInTheDocument();
  });

  it('upgrade nudge links to the pricing page', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });

    render(<Home />);

    const link = screen.getByRole('link', { name: /upgrade to pro for unlimited lists/i });
    expect(link).toHaveAttribute('href', '/pricing');
  });

  it('does not show the upgrade nudge for Pro users', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '2', documentId: 'u2', email: 'b@b.com', username: 'bob', isPro: true },
      setUser: jest.fn(),
      initialized: true,
    });

    render(<Home />);

    expect(screen.queryByRole('complementary', { name: /upgrade to pro/i })).not.toBeInTheDocument();
  });

  it('does not show the upgrade nudge for logged-out users', () => {
    mockUseAppContext.mockReturnValue({
      user: null,
      setUser: jest.fn(),
      initialized: true,
    });

    render(<Home />);

    expect(screen.queryByRole('complementary', { name: /upgrade to pro/i })).not.toBeInTheDocument();
  });
});

describe('Home page — welcome back banner', () => {
  beforeEach(() => {
    mockFetch({ data: [] });
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows no banner when the user has no items yet', () => {
    mockListQueries({ lists: [], items: [] });

    render(<Home />);

    expect(screen.queryByText(/streak/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/places from/i)).not.toBeInTheDocument();
  });

  it('shows the at-risk streak message when the streak is at risk', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-25T12:00:00Z'));
    mockListQueries({
      lists: [{ documentId: 'list-1' }],
      items: [{ completed: true, visitedAt: '2026-05-10T12:00:00Z' }],
    });

    render(<Home />);

    expect(
      screen.getByText(/Your 1-month streak is at risk — visit somewhere before the end of the month!/),
    ).toBeInTheDocument();
  });

  it('shows the streak badge when there is an active streak with no milestone left', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-15T12:00:00Z'));
    mockListQueries({
      lists: [{ documentId: 'list-1' }],
      items: [
        { completed: true, visitedAt: '2026-06-05T12:00:00Z' },
        { completed: true, visitedAt: '2026-06-06T12:00:00Z' },
      ],
    });

    render(<Home />);

    expect(screen.getByText('1-month streak')).toBeInTheDocument();
    expect(screen.queryByText(/places from/i)).not.toBeInTheDocument();
  });

  it('shows the next-milestone message when there is progress but no active streak', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-15T12:00:00Z'));
    mockListQueries({
      lists: [{ documentId: 'list-1' }],
      items: [
        { completed: true, visitedAt: '2026-01-10T12:00:00Z' },
        { completed: false, visitedAt: null },
        { completed: false, visitedAt: null },
        { completed: false, visitedAt: null },
      ],
    });

    render(<Home />);

    expect(screen.getByText("You're 1 place from 50% of your list.")).toBeInTheDocument();
  });

  it('links the banner to /my-list', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-15T12:00:00Z'));
    mockListQueries({
      lists: [{ documentId: 'list-1' }],
      items: [
        { completed: true, visitedAt: '2026-01-10T12:00:00Z' },
        { completed: false, visitedAt: null },
        { completed: false, visitedAt: null },
        { completed: false, visitedAt: null },
      ],
    });

    render(<Home />);

    const banner = screen.getByText("You're 1 place from 50% of your list.").closest('a');
    expect(banner).toHaveAttribute('href', '/my-list');
  });
});

describe('Home page — site stats strip', () => {
  beforeEach(() => {
    mockUseAppContext.mockReturnValue({ user: null, setUser: jest.fn(), initialized: true });
  });

  it('renders stat numbers and labels when the stats API returns data', async () => {
    mockFetchByUrl({
      '/api/stats': { publicListCount: 42, placeCount: 1234, userCount: 89 },
      '/api/lists/public': { data: [] },
    });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('89')).toBeInTheDocument();
    });

    expect(screen.getByText('London explorers')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Public lists shared')).toBeInTheDocument();
    expect(screen.getByText('Places tracked')).toBeInTheDocument();
  });

  it('does not render the stats strip when the API returns zeros', async () => {
    mockFetchByUrl({
      '/api/stats': { publicListCount: 0, placeCount: 0, userCount: 0 },
      '/api/lists/public': { data: [] },
    });

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(screen.queryByText('London explorers')).not.toBeInTheDocument();
  });

  it('does not render the stats strip when the API call fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(screen.queryByText('London explorers')).not.toBeInTheDocument();
  });

  it('does not show the stats strip for logged-in users', async () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', documentId: 'u1', email: 'a@b.com', username: 'alice', isPro: false },
      setUser: jest.fn(),
      initialized: true,
    });
    mockFetchByUrl({
      '/api/stats': { publicListCount: 10, placeCount: 500, userCount: 50 },
      '/api/lists/public': { data: [] },
    });

    render(<Home />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(screen.queryByText('London explorers')).not.toBeInTheDocument();
  });
});

describe('formatStatNumber', () => {
  it('returns the number as a string for values under 1000', () => {
    expect(formatStatNumber(0)).toBe('0');
    expect(formatStatNumber(42)).toBe('42');
    expect(formatStatNumber(999)).toBe('999');
  });

  it('returns locale-formatted number for values under 1000', () => {
    expect(formatStatNumber(123)).toBe('123');
  });

  it('returns "1k+" for 1000', () => {
    expect(formatStatNumber(1000)).toBe('1k+');
  });

  it('returns "2k+" for 2500', () => {
    expect(formatStatNumber(2500)).toBe('2k+');
  });

  it('returns "10k+" for 10000', () => {
    expect(formatStatNumber(10000)).toBe('10k+');
  });
});

describe('buildWebSiteJsonLd', () => {
  const SITE = 'https://londonlist.vercel.app';

  it('returns a schema with @context of https://schema.org', () => {
    const result = buildWebSiteJsonLd(SITE) as Record<string, unknown>;
    expect(result['@context']).toBe('https://schema.org');
  });

  it('includes a WebSite node with the provided siteUrl', () => {
    const result = buildWebSiteJsonLd(SITE) as Record<string, unknown>;
    const graph = result['@graph'] as Array<Record<string, unknown>>;
    const website = graph.find((n) => n['@type'] === 'WebSite');
    expect(website).toBeDefined();
    expect(website?.url).toBe(SITE);
    expect(website?.name).toBe('London List');
  });

  it('includes a SearchAction pointing to the explore page', () => {
    const result = buildWebSiteJsonLd(SITE) as Record<string, unknown>;
    const graph = result['@graph'] as Array<Record<string, unknown>>;
    const website = graph.find((n) => n['@type'] === 'WebSite') as Record<string, unknown>;
    const action = website?.potentialAction as Record<string, unknown>;
    expect(action?.['@type']).toBe('SearchAction');
    expect(action?.target).toContain('/explore?q=');
  });

  it('includes an Organization node', () => {
    const result = buildWebSiteJsonLd(SITE) as Record<string, unknown>;
    const graph = result['@graph'] as Array<Record<string, unknown>>;
    const org = graph.find((n) => n['@type'] === 'Organization');
    expect(org).toBeDefined();
    expect(org?.name).toBe('London List');
    expect(org?.url).toBe(SITE);
  });
});
