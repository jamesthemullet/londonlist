import { renderHook, act } from '@testing-library/react';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useMutation } from '@apollo/client/react';
import { useCopyList } from './use-copy-list';

jest.mock('@apollo/client', () => ({
  gql: (strings: TemplateStringsArray) => strings,
}));

jest.mock('@apollo/client/react', () => ({
  useMutation: jest.fn(),
}));

jest.mock('./use-auth-header', () => ({
  useAuthHeader: () => ({ Authorization: 'Bearer test-token' }),
}));

const mockUseMutation = useMutation as jest.Mock;

const ITEMS = [
  { osm_id: 'node/1', name: 'British Museum', category: 'museum' },
  { osm_id: 'node/2', name: 'Tate Modern', category: 'museum' },
];

function setupMutationMocks(
  createMyListFn: jest.Mock,
  createListItemFn: jest.Mock,
) {
  let callIdx = 0;
  mockUseMutation.mockImplementation(() => {
    const result = callIdx % 2 === 0 ? [createMyListFn, {}] : [createListItemFn, {}];
    callIdx++;
    return result;
  });
}

afterEach(() => {
  jest.resetAllMocks();
});

describe('useCopyList', () => {
  it('starts in idle state', () => {
    setupMutationMocks(jest.fn(), jest.fn());
    const { result } = renderHook(() => useCopyList('My List', ITEMS));
    expect(result.current.copyState).toBe('idle');
  });

  it('transitions to copying then done on success', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: 'list-1' } },
    });
    const createItemMock = jest.fn().mockResolvedValue({ data: {} });
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('My List', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(result.current.copyState).toBe('done');
    expect(createListMock).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { name: 'My List' } }),
    );
    expect(createItemMock).toHaveBeenCalledTimes(ITEMS.length);
  });

  it('calls each item mutation with correct variables', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: 'list-abc' } },
    });
    const createItemMock = jest.fn().mockResolvedValue({ data: {} });
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('Weekend Plan', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(createItemMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: { osm_id: 'node/1', name: 'British Museum', category: 'museum', list: 'list-abc' },
      }),
    );
    expect(createItemMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: { osm_id: 'node/2', name: 'Tate Modern', category: 'museum', list: 'list-abc' },
      }),
    );
  });

  it('sets error state when createMyList returns no documentId', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: null } },
    });
    const createItemMock = jest.fn();
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('My List', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(result.current.copyState).toBe('error');
    expect(createItemMock).not.toHaveBeenCalled();
  });

  it('sets error state when a createListItem mutation errors', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: 'list-1' } },
    });
    const createItemMock = jest.fn().mockResolvedValue({
      error: new CombinedGraphQLErrors({ errors: [{ message: 'Failed' }] }),
    });
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('My List', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(result.current.copyState).toBe('error');
  });

  it('sets error state when createMyList throws', async () => {
    const createListMock = jest.fn().mockRejectedValue(new Error('Network error'));
    const createItemMock = jest.fn();
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('My List', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(result.current.copyState).toBe('error');
  });

  describe('FREE_LIST_LIMIT_REACHED', () => {
    const limitError = new CombinedGraphQLErrors({
      errors: [{ message: 'Limit', extensions: { code: 'FREE_LIST_LIMIT_REACHED' } }],
    });

    it('sets limit_reached state when no onLimitReached callback is provided', async () => {
      const createListMock = jest.fn().mockResolvedValue({ error: limitError });
      const createItemMock = jest.fn();
      setupMutationMocks(createListMock, createItemMock);

      const { result } = renderHook(() => useCopyList('My List', ITEMS));

      await act(async () => {
        await result.current.handleCopy();
      });

      expect(result.current.copyState).toBe('limit_reached');
      expect(createItemMock).not.toHaveBeenCalled();
    });

    it('calls onLimitReached callback and resets to idle when provided', async () => {
      const createListMock = jest.fn().mockResolvedValue({ error: limitError });
      const createItemMock = jest.fn();
      setupMutationMocks(createListMock, createItemMock);

      const onLimitReached = jest.fn();
      const { result } = renderHook(() =>
        useCopyList('My List', ITEMS, { onLimitReached }),
      );

      await act(async () => {
        await result.current.handleCopy();
      });

      expect(onLimitReached).toHaveBeenCalledTimes(1);
      expect(result.current.copyState).toBe('idle');
      expect(createItemMock).not.toHaveBeenCalled();
    });
  });

  it('passes auth header in mutation context', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: 'list-1' } },
    });
    const createItemMock = jest.fn().mockResolvedValue({ data: {} });
    setupMutationMocks(createListMock, createItemMock);

    const { result } = renderHook(() => useCopyList('My List', ITEMS));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(createListMock).toHaveBeenCalledWith(
      expect.objectContaining({
        context: { headers: { Authorization: 'Bearer test-token' } },
      }),
    );
  });

  it('coerces undefined category to null for list item mutations', async () => {
    const createListMock = jest.fn().mockResolvedValue({
      data: { createMyList: { documentId: 'list-1' } },
    });
    const createItemMock = jest.fn().mockResolvedValue({ data: {} });
    setupMutationMocks(createListMock, createItemMock);

    const itemsWithNullCategory = [{ osm_id: 'node/3', name: 'Some Place', category: undefined as string | null | undefined }];
    const { result } = renderHook(() => useCopyList('My List', itemsWithNullCategory));

    await act(async () => {
      await result.current.handleCopy();
    });

    expect(createItemMock).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({ category: null }),
      }),
    );
  });
});
