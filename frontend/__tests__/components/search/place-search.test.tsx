import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMutation } from '@apollo/client/react';
import PlaceSearch from '../../../components/search/place-search';

jest.mock('@apollo/client/react', () => ({
  useMutation: jest.fn(),
}));

jest.mock('@apollo/client', () => ({
  gql: jest.fn((strings: TemplateStringsArray) => strings[0]),
}));

jest.mock('../../../hooks/use-auth-header', () => ({
  useAuthHeader: () => ({}),
}));

jest.mock('js-cookie', () => ({ get: jest.fn(() => 'fake-token') }));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

jest.mock('../../../hooks/use-debounce', () => ({
  __esModule: true,
  default: <T,>(value: T) => value,
}));

const mockUseMutation = useMutation as jest.Mock;

function setupMutation(fn = jest.fn()) {
  mockUseMutation.mockReturnValue([fn, {}]);
}

beforeEach(() => {
  setupMutation();
});

describe('PlaceSearch — item counter for free users', () => {
  it('shows item count progress for free users when under the limit', () => {
    render(<PlaceSearch listId="list-1" itemCount={5} isPro={false} freeItemLimit={20} />);
    expect(screen.getByText('5/20 places on free plan')).toBeInTheDocument();
  });

  it('does not show item counter for Pro users', () => {
    render(<PlaceSearch listId="list-1" itemCount={5} isPro={true} freeItemLimit={20} />);
    expect(screen.queryByText(/places on free plan/)).not.toBeInTheDocument();
  });

  it('does not show counter when itemCount is undefined', () => {
    render(<PlaceSearch listId="list-1" isPro={false} freeItemLimit={20} />);
    expect(screen.queryByText(/places on free plan/)).not.toBeInTheDocument();
  });
});

describe('PlaceSearch — near-limit warning', () => {
  it('shows a warning when at 75% of the item limit (15/20)', () => {
    render(<PlaceSearch listId="list-1" itemCount={15} isPro={false} freeItemLimit={20} />);
    expect(screen.getByText(/15\/20 places used/)).toBeInTheDocument();
    expect(screen.getByText(/5 remaining on free plan/)).toBeInTheDocument();
  });

  it('shows the upgrade link in the near-limit warning', () => {
    render(<PlaceSearch listId="list-1" itemCount={16} isPro={false} freeItemLimit={20} />);
    const link = screen.getByRole('link', { name: /Upgrade to Pro/i });
    expect(link).toHaveAttribute('href', '/pricing');
  });

  it('shows the quiet counter below the 75% threshold (14/20)', () => {
    render(<PlaceSearch listId="list-1" itemCount={14} isPro={false} freeItemLimit={20} />);
    expect(screen.getByText('14/20 places on free plan')).toBeInTheDocument();
    expect(screen.queryByText(/remaining on free plan/)).not.toBeInTheDocument();
  });

  it('does not show near-limit warning for Pro users', () => {
    render(<PlaceSearch listId="list-1" itemCount={16} isPro={true} freeItemLimit={20} />);
    expect(screen.queryByText(/remaining on free plan/)).not.toBeInTheDocument();
  });
});

describe('PlaceSearch — limit reached state', () => {
  it('shows the limit banner instead of the search input when at the free item limit', () => {
    render(<PlaceSearch listId="list-1" itemCount={20} isPro={false} freeItemLimit={20} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/reached the 20-place limit/)).toBeInTheDocument();
  });

  it('shows the upgrade link in the limit banner', () => {
    render(<PlaceSearch listId="list-1" itemCount={20} isPro={false} freeItemLimit={20} />);
    const link = screen.getByRole('link', { name: /Upgrade to Pro/i });
    expect(link).toHaveAttribute('href', '/pricing');
  });

  it('shows the 20/20 counter in the limit banner', () => {
    render(<PlaceSearch listId="list-1" itemCount={20} isPro={false} freeItemLimit={20} />);
    expect(screen.getByText('20/20 places')).toBeInTheDocument();
  });

  it('does not show limit banner for Pro users even when item count is at the limit', () => {
    render(<PlaceSearch listId="list-1" itemCount={20} isPro={true} freeItemLimit={20} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.queryByText(/reached the 20-place limit/)).not.toBeInTheDocument();
  });

  it('does not show limit banner when item count is below the limit', () => {
    render(<PlaceSearch listId="list-1" itemCount={19} isPro={false} freeItemLimit={20} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.queryByText(/reached the 20-place limit/)).not.toBeInTheDocument();
  });
});

describe('PlaceSearch — onLimitReached callback', () => {
  it('calls onLimitReached when the mutation returns FREE_ITEM_LIMIT_REACHED', async () => {
    const onLimitReached = jest.fn();
    const mutationFn = jest.fn().mockResolvedValue({
      data: null,
      error: new CombinedGraphQLErrors({
        errors: [{ message: 'Failed', extensions: { code: 'FREE_ITEM_LIMIT_REACHED' } }],
      }),
    });
    setupMutation(mutationFn);

    render(
      <PlaceSearch
        listId="list-1"
        itemCount={19}
        isPro={false}
        freeItemLimit={20}
        onLimitReached={onLimitReached}
      />
    );

    const user = userEvent.setup();
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            properties: { name: 'Tate Modern', osm_id: 1, osm_type: 'W', osm_key: 'tourism', osm_value: 'museum' },
            geometry: { coordinates: [-0.09, 51.5] },
          },
        ],
      }),
    }) as jest.Mock;

    try {
      await user.type(screen.getByRole('textbox'), 'tate');
      await user.click(await screen.findByRole('button', { name: /add tate modern to list/i }));
      expect(onLimitReached).toHaveBeenCalledTimes(1);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

describe('PlaceSearch — limit reached without a callback', () => {
  it('does not throw when onLimitReached is omitted', async () => {
    const user = userEvent.setup();
    setupMutation(
      jest.fn().mockResolvedValue({
        data: null,
        error: new CombinedGraphQLErrors({
          errors: [{ message: 'Failed', extensions: { code: 'FREE_ITEM_LIMIT_REACHED' } }],
        }),
      })
    );
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            properties: { name: 'Tate Modern', osm_id: 1, osm_type: 'W', osm_key: 'tourism' },
            geometry: { coordinates: [-0.09, 51.5] },
          },
        ],
      }),
    }) as jest.Mock;

    try {
      render(<PlaceSearch listId="list-1" itemCount={19} isPro={false} freeItemLimit={20} />);
      await user.type(screen.getByRole('textbox'), 'tate');
      await user.click(await screen.findByRole('button', { name: /add tate modern to list/i }));
      expect(screen.queryByText(/could not add/i)).not.toBeInTheDocument();
    } finally {
      global.fetch = originalFetch;
    }
  });
});

describe('PlaceSearch — search live region announcements', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise(() => {})) as jest.Mock;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('announces "Searching…" in the live status region while a search is in progress', async () => {
    const user = userEvent.setup();
    render(<PlaceSearch listId="list-1" itemCount={0} isPro={false} freeItemLimit={20} />);

    await user.type(screen.getByRole('textbox'), 'muse');

    expect(screen.getByRole('status')).toHaveTextContent('Searching…');
  });

  it('live region is empty before the query reaches 3 characters', async () => {
    const user = userEvent.setup();
    render(<PlaceSearch listId="list-1" itemCount={0} isPro={false} freeItemLimit={20} />);

    await user.type(screen.getByRole('textbox'), 'mu');

    expect(screen.getByRole('status')).toHaveTextContent('');
  });
});
