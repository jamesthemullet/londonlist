import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useQuery, useMutation } from '@apollo/client/react';
import MyList from './my-list';

jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
}));

jest.mock('@apollo/client', () => ({
  gql: (strings: TemplateStringsArray) => strings,
}));

jest.mock('../../hooks/use-auth-header', () => ({
  useAuthHeader: () => ({}),
}));

jest.mock('../Loader', () => () => <div data-testid="loader" />);
jest.mock('../progress-bar/progress-bar', () => ({ note }: { note?: string | null }) =>
  note ? <p>{note}</p> : null,
);

jest.mock('next/dynamic', () => () => {
  const MockListMap = ({ items }: { items: { documentId: string }[] }) => (
    <div data-testid="list-map-mock" data-item-count={items.length} />
  );
  MockListMap.displayName = 'ListMap';
  return MockListMap;
});

jest.mock('../booking-links/booking-links', () => ({
  __esModule: true,
  default: ({ name, category }: { name: string; category: string | null }) => (
    <div data-testid="booking-links" data-name={name} data-category={category ?? ''} />
  ),
}));

jest.mock('../../lib/export-csv', () => ({
  buildCsvContent: jest.fn(() => 'csv-content'),
  downloadCsv: jest.fn(),
  sanitiseFilename: jest.fn((name: string) => name.toLowerCase().replace(/\s+/g, '-')),
}));

jest.mock('../open-in-maps-button/open-in-maps-button', () => ({
  __esModule: true,
  default: ({ places }: { places: { lat: number; lng: number }[] }) => (
    <div data-testid="open-in-maps-mock" data-place-count={places.length} />
  ),
}));

const mockUseQuery = useQuery as unknown as jest.Mock;
const mockUseMutation = useMutation as unknown as jest.Mock;

const THIS_MONTH_DATE = new Date();
THIS_MONTH_DATE.setDate(1);
const THIS_MONTH_ISO = THIS_MONTH_DATE.toISOString();

const TODO_ITEMS = [
  { documentId: 'item-1', name: 'British Museum', category: 'museum', completed: false, osm_id: '123', visitedAt: null as string | null },
  { documentId: 'item-2', name: 'Hyde Park', category: 'park', completed: false, osm_id: '456', visitedAt: null as string | null },
];

const DONE_ITEMS = [
  { documentId: 'item-3', name: 'Tower of London', category: 'attraction', completed: true, osm_id: '789', visitedAt: THIS_MONTH_ISO },
];

function setupMutations() {
  const mockToggle = jest.fn().mockResolvedValue({});
  const mockDelete = jest.fn().mockResolvedValue({});
  const mockUpdateNotes = jest.fn().mockResolvedValue({});
  mockUseMutation
    .mockReturnValueOnce([mockToggle, {}])
    .mockReturnValueOnce([mockDelete, {}])
    .mockReturnValueOnce([mockUpdateNotes, {}]);
  return { mockToggle, mockDelete, mockUpdateNotes };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('MyList — loading and error states', () => {
  it('shows a loader while the query is in flight', () => {
    mockUseMutation.mockReturnValue([jest.fn(), {}]);
    mockUseQuery.mockReturnValue({ loading: true, data: undefined, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('shows an error message when the query fails', () => {
    mockUseMutation.mockReturnValue([jest.fn(), {}]);
    mockUseQuery.mockReturnValue({ loading: false, data: undefined, error: new Error('Network error') });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText('Error loading your list.')).toBeInTheDocument();
  });

  it('shows the empty-state prompt when there are no items', () => {
    mockUseMutation.mockReturnValue([jest.fn(), {}]);
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: [] }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText(/your list is empty/i)).toBeInTheDocument();
  });
});

describe('MyList — rendering items', () => {
  it('renders the "To do" section with uncompleted items', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByRole('heading', { name: 'To do' })).toBeInTheDocument();
    expect(screen.getByText('2 places')).toBeInTheDocument();
    expect(screen.getByText('British Museum')).toBeInTheDocument();
    expect(screen.getByText('Hyde Park')).toBeInTheDocument();
  });

  it('renders the "Done" section with completed items', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByRole('heading', { name: 'Done' })).toBeInTheDocument();
    expect(screen.getByText('1 place')).toBeInTheDocument();
    expect(screen.getByText('Tower of London')).toBeInTheDocument();
  });

  it('renders both sections when there is a mix of completed and incomplete items', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({
      loading: false,
      data: { listItems: [...TODO_ITEMS, ...DONE_ITEMS] },
      error: undefined,
    });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByRole('heading', { name: 'To do' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Done' })).toBeInTheDocument();
  });

  it('does not render a "Done" section when all items are incomplete', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByText(/^Done/)).not.toBeInTheDocument();
  });

  it('shows an empty "To do" message when all items are complete', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText(/Nothing left to do/)).toBeInTheDocument();
  });

  it('numbers places by their position in the whole list', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: [...TODO_ITEMS, ...DONE_ITEMS] }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const total = TODO_ITEMS.length + DONE_ITEMS.length;
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText(String(total).padStart(2, '0'))).toBeInTheDocument();
  });

  it('renders the item category when present', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText('museum')).toBeInTheDocument();
    expect(screen.getByText('park')).toBeInTheDocument();
  });
});

describe('MyList — visit diary', () => {
  it('renders a visited date beneath a completed item that has visitedAt', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText(/^Visited /)).toBeInTheDocument();
  });

  it('does not render a visited date when visitedAt is null', () => {
    setupMutations();
    const itemWithoutDate = [{ ...DONE_ITEMS[0], visitedAt: null as string | null }];
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: itemWithoutDate }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByText(/^Visited /)).not.toBeInTheDocument();
  });

  it('shows the monthly summary when completed items were visited this month', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText(/place.*visited this month/i)).toBeInTheDocument();
  });

  it('does not show the monthly summary when no items were visited this month', () => {
    setupMutations();
    const oldDate = new Date(2000, 0, 1).toISOString();
    const itemOldVisit = [{ ...DONE_ITEMS[0], visitedAt: oldDate }];
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: itemOldVisit }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByText(/visited this month/i)).not.toBeInTheDocument();
  });

  it('uses plural "places" in the monthly summary when multiple items were visited this month', () => {
    setupMutations();
    const twoThisMonth = [
      { ...DONE_ITEMS[0], documentId: 'a', visitedAt: THIS_MONTH_ISO },
      { ...DONE_ITEMS[0], documentId: 'b', osm_id: '999', visitedAt: THIS_MONTH_ISO },
    ];
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: twoThisMonth }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByText(/2 places visited this month/i)).toBeInTheDocument();
  });
});

describe('MyList — interactions', () => {
  it('calls toggleComplete with completed: true and a visitedAt timestamp when a todo item is checked', () => {
    const { mockToggle } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);

    expect(mockToggle).toHaveBeenCalledWith({
      variables: { documentId: 'item-1', completed: true, visitedAt: expect.any(String) },
    });
  });

  it('calls toggleComplete with completed: false and visitedAt: null when a done item is unchecked', () => {
    const { mockToggle } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    expect(mockToggle).toHaveBeenCalledWith({
      variables: { documentId: 'item-3', completed: false, visitedAt: null },
    });
  });

  it('calls deleteItem with the correct documentId when Remove is clicked', () => {
    const { mockDelete } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const deleteButtons = screen.getAllByRole('button', { name: /^Remove / });
    fireEvent.click(deleteButtons[0]);

    expect(mockDelete).toHaveBeenCalledWith({
      variables: { documentId: 'item-1' },
    });
  });
});

describe('MyList — interactions (done items)', () => {
  it('calls deleteItem with the correct documentId when Remove is clicked on a done item', () => {
    const { mockDelete } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const deleteButton = screen.getByRole('button', { name: /^Remove / });
    fireEvent.click(deleteButton);

    expect(mockDelete).toHaveBeenCalledWith({
      variables: { documentId: 'item-3' },
    });
  });
});

describe('MyList — notes integration', () => {
  const TODO_WITH_NOTES = [
    { documentId: 'item-notes-1', name: 'Tate Modern', category: 'gallery', completed: false, osm_id: 'n1', visitedAt: null as string | null, notes: null as string | null },
  ];
  const DONE_WITH_NOTES = [
    { documentId: 'item-notes-2', name: 'Borough Market', category: 'market', completed: true, osm_id: 'n2', visitedAt: new Date().toISOString(), notes: null as string | null },
  ];

  it('calls updateNotes with the correct documentId and text when saving notes on a todo item', async () => {
    const user = userEvent.setup();
    const { mockUpdateNotes } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_WITH_NOTES }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Add note for Tate Modern' }));
    await user.type(screen.getByRole('textbox', { name: 'Notes for Tate Modern' }), 'Must see Turbine Hall');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(mockUpdateNotes).toHaveBeenCalledWith({
      variables: { documentId: 'item-notes-1', notes: 'Must see Turbine Hall' },
    });
  });

  it('calls updateNotes with the correct documentId and text when saving notes on a done item', async () => {
    const user = userEvent.setup();
    const { mockUpdateNotes } = setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_WITH_NOTES }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Add note for Borough Market' }));
    await user.type(screen.getByRole('textbox', { name: 'Notes for Borough Market' }), 'Go early on Saturday');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(mockUpdateNotes).toHaveBeenCalledWith({
      variables: { documentId: 'item-notes-2', notes: 'Go early on Saturday' },
    });
  });
});

const ITEMS_WITH_COORDS = [
  { documentId: 'item-map-1', name: 'British Museum', category: 'museum', completed: false, osm_id: '123', visitedAt: null as string | null, notes: null as string | null, lat: 51.5194, lng: -0.1269 },
  { documentId: 'item-map-2', name: 'Hyde Park', category: 'park', completed: false, osm_id: '456', visitedAt: null as string | null, notes: null as string | null, lat: 51.5074, lng: -0.1657 },
];

describe('MyList — map toggle', () => {
  it('shows the map by default when items have coordinates', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByTestId('list-map-mock')).toBeInTheDocument();
  });

  it('shows "Hide map" button by default when items exist', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.getByRole('button', { name: 'Hide map' })).toBeInTheDocument();
  });

  it('toggles label to "Show map" after clicking "Hide map"', async () => {
    const user = userEvent.setup();
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Hide map' }));

    expect(screen.getByRole('button', { name: 'Show map' })).toBeInTheDocument();
  });

  it('hides the map after clicking "Hide map"', async () => {
    const user = userEvent.setup();
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Hide map' }));

    expect(screen.queryByTestId('list-map-mock')).not.toBeInTheDocument();
  });

  it('shows the map again after clicking "Show map"', async () => {
    const user = userEvent.setup();
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Hide map' }));
    await user.click(screen.getByRole('button', { name: 'Show map' }));

    expect(screen.getByTestId('list-map-mock')).toBeInTheDocument();
  });

  it('sets aria-expanded=true on the toggle button initially', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const btn = screen.getByRole('button', { name: 'Hide map' });
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(btn).toHaveAttribute('aria-controls', 'list-map-region-list-1');
    expect(document.getElementById('list-map-region-list-1')).toBeInTheDocument();
  });

  it('sets aria-expanded=false after hiding the map', async () => {
    const user = userEvent.setup();
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: ITEMS_WITH_COORDS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    await user.click(screen.getByRole('button', { name: 'Hide map' }));

    expect(screen.getByRole('button', { name: 'Show map' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a "no coords" message by default when all items lack location data', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByTestId('list-map-mock')).not.toBeInTheDocument();
    expect(screen.getByText(/no places with location data/i)).toBeInTheDocument();
  });

  it('does not show the map toggle when the list is empty', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: [] }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByRole('button', { name: /show map|hide map/i })).not.toBeInTheDocument();
  });
});

describe('MyList — booking links', () => {
  it('renders BookingLinks for each incomplete item', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const bookingLinks = screen.getAllByTestId('booking-links');
    expect(bookingLinks).toHaveLength(TODO_ITEMS.length);
  });

  it('passes the item name and category to BookingLinks', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: TODO_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    const [firstLinks] = screen.getAllByTestId('booking-links');
    expect(firstLinks).toHaveAttribute('data-name', 'British Museum');
    expect(firstLinks).toHaveAttribute('data-category', 'museum');
  });

  it('does not render BookingLinks for completed items', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: DONE_ITEMS }, error: undefined });

    render(<MyList listId="list-1" listName="My List" />);

    expect(screen.queryByTestId('booking-links')).not.toBeInTheDocument();
  });

  it('renders BookingLinks only for incomplete items when list has a mix', () => {
    setupMutations();
    mockUseQuery.mockReturnValue({
      loading: false,
      data: { listItems: [...TODO_ITEMS, ...DONE_ITEMS] },
      error: undefined,
    });

    render(<MyList listId="list-1" listName="My List" />);

    const bookingLinks = screen.getAllByTestId('booking-links');
    expect(bookingLinks).toHaveLength(TODO_ITEMS.length);
  });
});

describe('MyList — export panel', () => {
  const { buildCsvContent, downloadCsv } = jest.requireMock('../../lib/export-csv');

  beforeEach(() => {
    (buildCsvContent as jest.Mock).mockClear();
    (downloadCsv as jest.Mock).mockClear();
    setupMutations();
    mockUseQuery.mockReturnValue({
      loading: false,
      data: { listItems: TODO_ITEMS },
      error: undefined,
    });
  });

  it('shows the export panel when items are present', () => {
    render(<MyList listId="list-1" listName="My List" />);
    expect(screen.getByRole('region', { name: /export list/i })).toBeInTheDocument();
  });

  it('does not show the export panel when list is empty', () => {
    mockUseQuery.mockReturnValue({ loading: false, data: { listItems: [] }, error: undefined });
    render(<MyList listId="list-1" listName="My List" />);
    expect(screen.queryByRole('region', { name: /export list/i })).not.toBeInTheDocument();
  });

  it('shows the "Download as CSV" button for Pro users', () => {
    render(<MyList listId="list-1" listName="My List" isPro />);
    expect(screen.getByRole('button', { name: /download as csv/i })).toBeInTheDocument();
  });

  it('does not show a download button for free users', () => {
    render(<MyList listId="list-1" listName="My List" isPro={false} />);
    expect(screen.queryByRole('button', { name: /download as csv/i })).not.toBeInTheDocument();
  });

  it('shows a Pro badge and upgrade link for free users', () => {
    render(<MyList listId="list-1" listName="My List" isPro={false} />);
    expect(screen.getByRole('link', { name: /upgrade to pro to export/i })).toBeInTheDocument();
    expect(screen.getByText('Pro')).toBeInTheDocument();
  });

  it('calls buildCsvContent and downloadCsv when export button is clicked', () => {
    render(<MyList listId="list-1" listName="My List" isPro />);
    fireEvent.click(screen.getByRole('button', { name: /download as csv/i }));
    expect(buildCsvContent).toHaveBeenCalledWith(TODO_ITEMS);
    expect(downloadCsv).toHaveBeenCalledWith('my-list.csv', 'csv-content');
  });
});
