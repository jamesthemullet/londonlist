import indexPlugin, { isOwnedBy, requireUser } from './index';

describe('isOwnedBy', () => {
  it('returns true when the document user id matches', () => {
    expect(isOwnedBy({ user: { id: 1 } }, 1)).toBe(true);
  });

  it('returns false when the document user id does not match', () => {
    expect(isOwnedBy({ user: { id: 2 } }, 1)).toBe(false);
  });

  it('returns false when the document has no user', () => {
    expect(isOwnedBy({ user: null }, 1)).toBe(false);
  });

  it('returns false when the document itself is null', () => {
    expect(isOwnedBy(null, 1)).toBe(false);
  });
});

describe('requireUser', () => {
  it('returns the user when context.state.user is set', () => {
    const user = { id: 7 };
    expect(requireUser({ state: { user } })).toBe(user);
  });

  it('throws Forbidden access when there is no user', () => {
    expect(() => requireUser({ state: {} })).toThrow('Forbidden access');
  });

  it('throws Forbidden access when state is missing', () => {
    expect(() => requireUser({})).toThrow('Forbidden access');
  });
});

type Resolve = (parent: unknown, args: unknown, context: unknown) => Promise<unknown>;

type ResolverMap = {
  Query: {
    myLists: { resolve: Resolve };
    listItems: { resolve: Resolve };
    place: { resolve: Resolve };
    placesByArea: { resolve: Resolve };
    relatedPlaces: { resolve: Resolve };
    allPlaces: { resolve: Resolve };
  };
  Mutation: {
    createListItem: { resolve: Resolve };
    updateListItem: { resolve: Resolve };
    deleteListItem: { resolve: Resolve };
    createMyList: { resolve: Resolve };
    updateMyList: { resolve: Resolve };
    deleteMyList: { resolve: Resolve };
    copyPublicList: { resolve: Resolve };
    submitCityInterest: { resolve: Resolve };
  };
};

type Extension = {
  typeDefs: string;
  resolvers: ResolverMap;
  resolversConfig: Record<string, { auth: boolean }>;
};

function getExtension(strapi: unknown): Extension {
  const use = jest.fn();
  const shadowCRUD = jest.fn(() => ({ disable: jest.fn(), disableQueries: jest.fn() }));
  const mockStrapi = {
    ...(strapi as object),
    plugin: jest.fn(() => ({ service: jest.fn(() => ({ use, shadowCRUD })) })),
  };

  (indexPlugin as { register: (args: { strapi: unknown }) => void }).register({ strapi: mockStrapi });

  const factory = use.mock.calls[0][0] as () => Extension;
  return factory();
}

function getResolvers(strapi: unknown): ResolverMap {
  return getExtension(strapi).resolvers;
}

describe('register — shadowCRUD', () => {
  it('disables shadowCRUD for api::list.list', () => {
    const disableList = jest.fn();
    const shadowCRUD = jest.fn((uid: string) => ({
      disable: uid === 'api::list.list' ? disableList : jest.fn(),
      disableQueries: jest.fn(),
    }));
    const mockStrapi = {
      plugin: jest.fn(() => ({ service: jest.fn(() => ({ use: jest.fn(), shadowCRUD })) })),
    };
    (indexPlugin as { register: (args: { strapi: unknown }) => void }).register({ strapi: mockStrapi });
    expect(shadowCRUD).toHaveBeenCalledWith('api::list.list');
    expect(disableList).toHaveBeenCalled();
  });

  it('disables shadowCRUD for api::list-item.list-item', () => {
    const disableItem = jest.fn();
    const shadowCRUD = jest.fn((uid: string) => ({
      disable: uid === 'api::list-item.list-item' ? disableItem : jest.fn(),
      disableQueries: jest.fn(),
    }));
    const mockStrapi = {
      plugin: jest.fn(() => ({ service: jest.fn(() => ({ use: jest.fn(), shadowCRUD })) })),
    };
    (indexPlugin as { register: (args: { strapi: unknown }) => void }).register({ strapi: mockStrapi });
    expect(shadowCRUD).toHaveBeenCalledWith('api::list-item.list-item');
    expect(disableItem).toHaveBeenCalled();
  });

});

describe('register — GraphQL schema', () => {
  // Strapi refuses to start if a resolver has no matching field in the schema.
  it.each(['Query', 'Mutation'] as const)('declares a schema field for every %s resolver', (type) => {
    const { typeDefs, resolvers } = getExtension({});
    const body = typeDefs.split(`extend type ${type} {`)[1]?.split('}')[0] ?? '';
    const declared = [...body.matchAll(/^\s*(\w+)\s*[(:]/gm)].map((match) => match[1]);

    const undeclared = Object.keys(resolvers[type]).filter((field) => !declared.includes(field));

    expect(undeclared).toEqual([]);
  });
});

describe('GraphQL resolvers — ownership checks', () => {
  const context = { state: { user: { id: 1 } } };

  describe('listItems', () => {
    it('throws Forbidden access when the requested list is not owned by the caller', async () => {
      const listDocuments = { findOne: jest.fn().mockResolvedValue({ user: { id: 2 } }) };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      await expect(
        resolvers.Query.listItems.resolve(
          null,
          { filters: { list: { documentId: { eq: 'list-1' } } } },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
    });

    it('throws Forbidden access when the requested list does not exist', async () => {
      const listDocuments = { findOne: jest.fn().mockResolvedValue(null) };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      await expect(
        resolvers.Query.listItems.resolve(
          null,
          { filters: { list: { documentId: { eq: 'list-1' } } } },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
    });

    it('returns the list items when the list is owned by the caller', async () => {
      const listItems = [{ documentId: 'item-1' }];
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 }, list_items: listItems }),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      const result = await resolvers.Query.listItems.resolve(
        null,
        { filters: { list: { documentId: { eq: 'list-1' } } } },
        context,
      );

      expect(result).toBe(listItems);
    });

    it('scopes to the calling user and sorts by createdAt:desc when no list filter is given', async () => {
      const items = [{ documentId: 'item-1' }];
      const listItemDocuments = { findMany: jest.fn().mockResolvedValue(items) };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list-item.list-item' ? listItemDocuments : {})),
      });

      const result = await resolvers.Query.listItems.resolve(null, {}, context);

      expect(listItemDocuments.findMany).toHaveBeenCalledWith({
        filters: { user: { id: { $eq: 1 } } },
        sort: 'createdAt:desc',
      });
      expect(result).toBe(items);
    });

    it('uses the given sort when no list filter is given', async () => {
      const listItemDocuments = { findMany: jest.fn().mockResolvedValue([]) };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list-item.list-item' ? listItemDocuments : {})),
      });

      await resolvers.Query.listItems.resolve(null, { sort: 'name:asc' }, context);

      expect(listItemDocuments.findMany).toHaveBeenCalledWith({
        filters: { user: { id: { $eq: 1 } } },
        sort: 'name:asc',
      });
    });
  });

  describe('updateListItem', () => {
    it('throws Forbidden access when the item is not owned by the caller', async () => {
      const listItemDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 2 } }),
        update: jest.fn(),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      await expect(
        resolvers.Mutation.updateListItem.resolve(
          null,
          { documentId: 'item-1', data: { completed: true } },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
      expect(listItemDocuments.update).not.toHaveBeenCalled();
    });

    it('throws Forbidden access when the item does not exist', async () => {
      const listItemDocuments = { findOne: jest.fn().mockResolvedValue(null), update: jest.fn() };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      await expect(
        resolvers.Mutation.updateListItem.resolve(
          null,
          { documentId: 'item-1', data: { completed: true } },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
    });

    it('updates the item when owned by the caller', async () => {
      const listItemDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 } }),
        update: jest.fn().mockResolvedValue({ documentId: 'item-1', completed: true }),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      const result = await resolvers.Mutation.updateListItem.resolve(
        null,
        { documentId: 'item-1', data: { completed: true } },
        context,
      );

      expect(listItemDocuments.update).toHaveBeenCalledWith({
        documentId: 'item-1',
        data: { completed: true, visitedAt: undefined, notes: undefined },
      });
      expect(result).toEqual({ documentId: 'item-1', completed: true });
    });

    it('strips disallowed fields (list, user) from the update payload', async () => {
      const listItemDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 } }),
        update: jest.fn().mockResolvedValue({ documentId: 'item-1', completed: false }),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      await resolvers.Mutation.updateListItem.resolve(
        null,
        {
          documentId: 'item-1',
          data: { completed: false, list: 'other-list-id', user: 999 },
        },
        context,
      );

      expect(listItemDocuments.update).toHaveBeenCalledWith({
        documentId: 'item-1',
        data: { completed: false, visitedAt: undefined, notes: undefined },
      });
    });
  });

  describe('deleteListItem', () => {
    it('throws Forbidden access when the item is not owned by the caller', async () => {
      const listItemDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 2 } }),
        delete: jest.fn(),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      await expect(
        resolvers.Mutation.deleteListItem.resolve(null, { documentId: 'item-1' }, context),
      ).rejects.toThrow('Forbidden access');
      expect(listItemDocuments.delete).not.toHaveBeenCalled();
    });

    it('throws Forbidden access when the item does not exist', async () => {
      const listItemDocuments = { findOne: jest.fn().mockResolvedValue(null), delete: jest.fn() };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      await expect(
        resolvers.Mutation.deleteListItem.resolve(null, { documentId: 'item-1' }, context),
      ).rejects.toThrow('Forbidden access');
    });

    it('deletes the item when owned by the caller', async () => {
      const listItemDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 } }),
        delete: jest.fn().mockResolvedValue({ documentId: 'item-1' }),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) =>
          uid === 'api::list-item.list-item' ? listItemDocuments : {},
        ),
      });

      const result = await resolvers.Mutation.deleteListItem.resolve(
        null,
        { documentId: 'item-1' },
        context,
      );

      expect(listItemDocuments.delete).toHaveBeenCalledWith({ documentId: 'item-1' });
      expect(result).toEqual({ documentId: 'item-1' });
    });
  });

  describe('createMyList', () => {
    function strapiFor(options: {
      isPro?: boolean;
      existingLists?: unknown[];
      created?: unknown;
      unassignedItems?: unknown[];
    }) {
      const listDocuments = {
        findMany: jest.fn().mockResolvedValue(options.existingLists ?? []),
        create: jest.fn().mockResolvedValue(options.created ?? { documentId: 'new-list' }),
      };
      const listItemDocuments = { findMany: jest.fn().mockResolvedValue(options.unassignedItems ?? []) };
      return {
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : listItemDocuments)),
        db: {
          query: jest.fn((uid: string) => {
            if (uid === 'plugin::users-permissions.user') {
              return { findOne: jest.fn().mockResolvedValue({ id: 1, isPro: options.isPro ?? false }) };
            }
            return {};
          }),
        },
        listDocuments,
        listItemDocuments,
      };
    }

    it('throws the free-plan list limit error when a non-pro user is at the limit', async () => {
      const strapi = strapiFor({
        isPro: false,
        existingLists: [{ documentId: 'l1' }, { documentId: 'l2' }, { documentId: 'l3' }],
      });
      const resolvers = getResolvers(strapi);

      await expect(
        resolvers.Mutation.createMyList.resolve(null, { name: 'Weekend trip' }, context),
      ).rejects.toMatchObject({
        message: 'Free plan limit reached',
        extensions: { code: 'FREE_LIST_LIMIT_REACHED' },
      });
      expect(strapi.listDocuments.create).not.toHaveBeenCalled();
    });

    it('creates the list for a non-pro user under the limit', async () => {
      const strapi = strapiFor({ isPro: false, existingLists: [{ documentId: 'l1' }] });
      const resolvers = getResolvers(strapi);

      const result = await resolvers.Mutation.createMyList.resolve(
        null,
        { name: 'Weekend trip', description: 'Fun stuff' },
        context,
      );

      expect(strapi.listDocuments.create).toHaveBeenCalledWith({
        data: { name: 'Weekend trip', description: 'Fun stuff', isPublic: false, user: 1, list_items: [] },
      });
      expect(result).toEqual({ documentId: 'new-list' });
    });

    it('creates the list for a pro user even at or above the free limit', async () => {
      const strapi = strapiFor({
        isPro: true,
        existingLists: [{ documentId: 'l1' }, { documentId: 'l2' }, { documentId: 'l3' }],
      });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.createMyList.resolve(null, { name: 'Weekend trip' }, context);

      expect(strapi.listDocuments.create).toHaveBeenCalled();
    });

    it('migrates pre-existing unassigned items when creating the first list', async () => {
      const strapi = strapiFor({
        isPro: false,
        existingLists: [],
        unassignedItems: [{ documentId: 'item-1' }, { documentId: 'item-2' }],
      });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.createMyList.resolve(null, { name: 'First list' }, context);

      expect(strapi.listItemDocuments.findMany).toHaveBeenCalledWith({
        filters: { user: { id: { $eq: 1 } }, list: { id: { $null: true } } },
        fields: ['documentId'],
      });
      expect(strapi.listDocuments.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ list_items: ['item-1', 'item-2'] }),
      });
    });

    it('does not migrate unassigned items when the user already has a list', async () => {
      const strapi = strapiFor({ isPro: false, existingLists: [{ documentId: 'l1' }] });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.createMyList.resolve(null, { name: 'Another list' }, context);

      expect(strapi.listItemDocuments.findMany).not.toHaveBeenCalled();
    });
  });

  describe('updateMyList', () => {
    it('throws Forbidden access when the list is not owned by the caller', async () => {
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 2 } }),
        update: jest.fn(),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      await expect(
        resolvers.Mutation.updateMyList.resolve(
          null,
          { documentId: 'list-1', name: 'New name' },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
      expect(listDocuments.update).not.toHaveBeenCalled();
    });

    it('throws Forbidden access when the list does not exist', async () => {
      const listDocuments = { findOne: jest.fn().mockResolvedValue(null), update: jest.fn() };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      await expect(
        resolvers.Mutation.updateMyList.resolve(
          null,
          { documentId: 'list-1', name: 'New name' },
          context,
        ),
      ).rejects.toThrow('Forbidden access');
    });

    it('updates only the fields provided when owned by the caller', async () => {
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 } }),
        update: jest.fn().mockResolvedValue({ documentId: 'list-1', isPublic: true }),
      };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
      });

      const result = await resolvers.Mutation.updateMyList.resolve(
        null,
        { documentId: 'list-1', isPublic: true },
        context,
      );

      expect(listDocuments.update).toHaveBeenCalledWith({
        documentId: 'list-1',
        data: { isPublic: true },
      });
      expect(result).toEqual({ documentId: 'list-1', isPublic: true });
    });
  });

  describe('deleteMyList', () => {
    it('throws Forbidden access when the list is not owned by the caller', async () => {
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 2 } }),
        delete: jest.fn(),
      };
      const listItemQuery = { deleteMany: jest.fn() };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
        db: { query: jest.fn(() => listItemQuery) },
      });

      await expect(
        resolvers.Mutation.deleteMyList.resolve(null, { documentId: 'list-1' }, context),
      ).rejects.toThrow('Forbidden access');
      expect(listDocuments.delete).not.toHaveBeenCalled();
      expect(listItemQuery.deleteMany).not.toHaveBeenCalled();
    });

    it('throws Forbidden access when the list does not exist', async () => {
      const listDocuments = { findOne: jest.fn().mockResolvedValue(null), delete: jest.fn() };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
        db: { query: jest.fn(() => ({ deleteMany: jest.fn() })) },
      });

      await expect(
        resolvers.Mutation.deleteMyList.resolve(null, { documentId: 'list-1' }, context),
      ).rejects.toThrow('Forbidden access');
    });

    it('deletes the list and its items when owned by the caller', async () => {
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue({ user: { id: 1 } }),
        delete: jest.fn().mockResolvedValue(undefined),
      };
      const listItemQuery = { deleteMany: jest.fn().mockResolvedValue(undefined) };
      const resolvers = getResolvers({
        documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
        db: { query: jest.fn(() => listItemQuery) },
      });

      const result = await resolvers.Mutation.deleteMyList.resolve(
        null,
        { documentId: 'list-1' },
        context,
      );

      expect(listItemQuery.deleteMany).toHaveBeenCalledWith({
        where: { list: { document_id: 'list-1' } },
      });
      expect(listDocuments.delete).toHaveBeenCalledWith({ documentId: 'list-1' });
      expect(result).toBe(true);
    });
  });

  describe('copyPublicList', () => {
    function strapiFor(options: {
      sourceUser?: { id: number; username: string };
      sourceList?: unknown;
      isPro?: boolean;
      existingLists?: unknown[];
      sourceItems?: unknown[];
    }) {
      const listDocuments = {
        findOne: jest.fn().mockResolvedValue(options.sourceList ?? null),
        findMany: jest.fn().mockResolvedValue(options.existingLists ?? []),
        create: jest.fn().mockResolvedValue({ documentId: 'new-list' }),
        update: jest.fn().mockResolvedValue({}),
      };
      const listItemDocuments = {
        findMany: jest.fn().mockResolvedValue(options.sourceItems ?? []),
        create: jest.fn().mockResolvedValue({ documentId: 'new-item' }),
      };
      const userQuery = {
        findMany: jest.fn().mockResolvedValue(options.sourceUser ? [options.sourceUser] : []),
        findOne: jest.fn().mockResolvedValue({ id: 1, isPro: options.isPro ?? false }),
      };
      return {
        documents: jest.fn((uid: string) => {
          if (uid === 'api::list.list') return listDocuments;
          if (uid === 'api::list-item.list-item') return listItemDocuments;
          return {};
        }),
        db: { query: jest.fn(() => userQuery) },
        listDocuments,
      };
    }

    it('throws Source user not found when the source username does not resolve', async () => {
      const strapi = strapiFor({ sourceUser: undefined });
      const resolvers = getResolvers(strapi);

      await expect(
        resolvers.Mutation.copyPublicList.resolve(
          null,
          { sourceDocumentId: 'list-1', sourceUsername: 'nobody' },
          context,
        ),
      ).rejects.toThrow('Source user not found');
      expect(strapi.listDocuments.create).not.toHaveBeenCalled();
    });

    it('throws List not found when the source list does not exist or is not owned by the source user', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: null,
      });
      const resolvers = getResolvers(strapi);

      await expect(
        resolvers.Mutation.copyPublicList.resolve(
          null,
          { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
          context,
        ),
      ).rejects.toThrow('List not found');
      expect(strapi.listDocuments.create).not.toHaveBeenCalled();
    });

    it('throws List is private when the source list is not public', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: false, name: 'Private List' },
      });
      const resolvers = getResolvers(strapi);

      await expect(
        resolvers.Mutation.copyPublicList.resolve(
          null,
          { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
          context,
        ),
      ).rejects.toThrow('List is private');
      expect(strapi.listDocuments.create).not.toHaveBeenCalled();
    });

    it('throws the free-plan list limit error when a non-pro caller is at the limit', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
        isPro: false,
        existingLists: [{ documentId: 'l1' }, { documentId: 'l2' }, { documentId: 'l3' }],
      });
      const resolvers = getResolvers(strapi);

      await expect(
        resolvers.Mutation.copyPublicList.resolve(
          null,
          { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
          context,
        ),
      ).rejects.toMatchObject({
        message: 'Free plan list limit reached',
        extensions: { code: 'FREE_LIST_LIMIT_REACHED' },
      });
      expect(strapi.listDocuments.create).not.toHaveBeenCalled();
    });

    it('increments copyCount on the source list after a successful copy', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List', copyCount: 2 },
      });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      expect(strapi.listDocuments.update).toHaveBeenCalledWith(
        expect.objectContaining({
          documentId: 'list-1',
          data: expect.objectContaining({ copyCount: 3 }),
        }),
      );
    });

    it('increments copyCount from 0 when the source list has no existing copyCount', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
      });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      expect(strapi.listDocuments.update).toHaveBeenCalledWith(
        expect.objectContaining({
          documentId: 'list-1',
          data: expect.objectContaining({ copyCount: 1 }),
        }),
      );
    });

    it('copies item fields onto the new list and resets completed to false', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
        sourceItems: [
          {
            documentId: 'item-1',
            osm_id: 'node/123',
            name: 'The British Museum',
            lat: 51.5,
            lng: -0.1,
            category: 'museum',
            area: 'bloomsbury',
            completed: true,
          },
        ],
      });
      const resolvers = getResolvers(strapi);

      const result = await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      const itemDocuments = strapi.documents('api::list-item.list-item') as {
        create: jest.Mock;
      };
      expect(itemDocuments.create).toHaveBeenCalledTimes(1);
      expect(itemDocuments.create).toHaveBeenCalledWith({
        data: {
          osm_id: 'node/123',
          name: 'The British Museum',
          lat: 51.5,
          lng: -0.1,
          category: 'museum',
          area: 'bloomsbury',
          completed: false,
          user: 1,
          list: 'new-list',
        },
      });
      expect(result).toMatchObject({ itemCount: 1, completedCount: 0 });
    });

    it('defaults missing lat/lng/category/area to null when copying an item', async () => {
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
        sourceItems: [{ documentId: 'item-1', osm_id: 'node/123', name: 'Mystery Spot' }],
      });
      const resolvers = getResolvers(strapi);

      await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      const itemDocuments = strapi.documents('api::list-item.list-item') as {
        create: jest.Mock;
      };
      expect(itemDocuments.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          lat: null,
          lng: null,
          category: null,
          area: null,
          completed: false,
        }),
      });
    });

    it('truncates copied items to FREE_ITEM_LIMIT for a non-pro caller', async () => {
      const sourceItems = Array.from({ length: 25 }, (_, i) => ({
        documentId: `item-${i}`,
        osm_id: `node/${i}`,
        name: `Place ${i}`,
      }));
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
        isPro: false,
        sourceItems,
      });
      const resolvers = getResolvers(strapi);

      const result = await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      const itemDocuments = strapi.documents('api::list-item.list-item') as {
        create: jest.Mock;
      };
      expect(itemDocuments.create).toHaveBeenCalledTimes(20);
      expect(result).toMatchObject({ itemCount: 20, completedCount: 0 });
    });

    it('copies every item for a pro caller, past the free item limit', async () => {
      const sourceItems = Array.from({ length: 25 }, (_, i) => ({
        documentId: `item-${i}`,
        osm_id: `node/${i}`,
        name: `Place ${i}`,
      }));
      const strapi = strapiFor({
        sourceUser: { id: 2, username: 'bob' },
        sourceList: { user: { id: 2 }, isPublic: true, name: 'Public List' },
        isPro: true,
        sourceItems,
      });
      const resolvers = getResolvers(strapi);

      const result = await resolvers.Mutation.copyPublicList.resolve(
        null,
        { sourceDocumentId: 'list-1', sourceUsername: 'bob' },
        context,
      );

      const itemDocuments = strapi.documents('api::list-item.list-item') as {
        create: jest.Mock;
      };
      expect(itemDocuments.create).toHaveBeenCalledTimes(25);
      expect(result).toMatchObject({ itemCount: 25, completedCount: 0 });
    });
  });
});

describe('myLists', () => {
  const context = { state: { user: { id: 1 } } };

  it('scopes to the calling user and sorts by createdAt:asc', async () => {
    const listDocuments = { findMany: jest.fn().mockResolvedValue([]) };
    const resolvers = getResolvers({
      documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
    });

    await resolvers.Query.myLists.resolve(null, {}, context);

    expect(listDocuments.findMany).toHaveBeenCalledWith({
      filters: { user: { id: { $eq: 1 } } },
      populate: { list_items: { fields: ['documentId', 'completed'] } },
      sort: 'createdAt:asc',
    });
  });

  it('computes itemCount and completedCount from the populated list items', async () => {
    const listDocuments = {
      findMany: jest.fn().mockResolvedValue([
        {
          documentId: 'list-1',
          list_items: [{ completed: true }, { completed: false }, { completed: true }],
        },
        { documentId: 'list-2', list_items: [] },
      ]),
    };
    const resolvers = getResolvers({
      documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
    });

    const result = await resolvers.Query.myLists.resolve(null, {}, context);

    expect(result).toEqual([
      expect.objectContaining({ documentId: 'list-1', itemCount: 3, completedCount: 2 }),
      expect.objectContaining({ documentId: 'list-2', itemCount: 0, completedCount: 0 }),
    ]);
  });

  it('defaults itemCount and completedCount to 0 when list_items is missing', async () => {
    const listDocuments = {
      findMany: jest.fn().mockResolvedValue([{ documentId: 'list-1' }]),
    };
    const resolvers = getResolvers({
      documents: jest.fn((uid: string) => (uid === 'api::list.list' ? listDocuments : {})),
    });

    const result = await resolvers.Query.myLists.resolve(null, {}, context);

    expect(result).toEqual([expect.objectContaining({ itemCount: 0, completedCount: 0 })]);
  });
});

describe('createListItem', () => {
  const context = { state: { user: { id: 1 } } };

  function getCreateListItemResolvers(options: {
    list?: { user: { id: number } } | null;
    isPro?: boolean;
    existingItemCount?: number;
  }) {
    const listDocuments = { findOne: jest.fn().mockResolvedValue(options.list ?? null) };
    const listItemDocuments = {
      findMany: jest.fn().mockResolvedValue(
        Array.from({ length: options.existingItemCount ?? 0 }, (_, i) => ({ documentId: `item-${i}` })),
      ),
      create: jest.fn().mockResolvedValue({ documentId: 'new-item' }),
    };
    const findOne = jest.fn().mockResolvedValue(
      options.isPro === undefined ? null : { id: 1, isPro: options.isPro },
    );
    const resolvers = getResolvers({
      documents: jest.fn((uid: string) => {
        if (uid === 'api::list.list') return listDocuments;
        if (uid === 'api::list-item.list-item') return listItemDocuments;
        return {};
      }),
      db: { query: jest.fn(() => ({ findOne })) },
    });

    return { resolvers, listDocuments, listItemDocuments };
  }

  it('throws Forbidden access when the list is not owned by the caller', async () => {
    const { resolvers, listItemDocuments } = getCreateListItemResolvers({
      list: { user: { id: 2 } },
    });

    await expect(
      resolvers.Mutation.createListItem.resolve(
        null,
        { data: { name: 'Item', list: 'list-1' } },
        context,
      ),
    ).rejects.toThrow('Forbidden access');
    expect(listItemDocuments.create).not.toHaveBeenCalled();
  });

  it('throws Forbidden access when the list does not exist', async () => {
    const { resolvers, listItemDocuments } = getCreateListItemResolvers({ list: null });

    await expect(
      resolvers.Mutation.createListItem.resolve(
        null,
        { data: { name: 'Item', list: 'list-1' } },
        context,
      ),
    ).rejects.toThrow('Forbidden access');
    expect(listItemDocuments.create).not.toHaveBeenCalled();
  });

  it('throws Free plan item limit reached when a non-Pro owner is at the limit', async () => {
    const { resolvers, listItemDocuments } = getCreateListItemResolvers({
      list: { user: { id: 1 } },
      isPro: false,
      existingItemCount: 20,
    });

    await expect(
      resolvers.Mutation.createListItem.resolve(
        null,
        { data: { name: 'Item', list: 'list-1' } },
        context,
      ),
    ).rejects.toMatchObject({
      message: 'Free plan item limit reached',
      extensions: { code: 'FREE_ITEM_LIMIT_REACHED' },
    });
    expect(listItemDocuments.create).not.toHaveBeenCalled();
  });

  it('creates the item for a non-Pro owner under the free item limit', async () => {
    const { resolvers, listItemDocuments } = getCreateListItemResolvers({
      list: { user: { id: 1 } },
      isPro: false,
      existingItemCount: 19,
    });

    const result = await resolvers.Mutation.createListItem.resolve(
      null,
      { data: { name: 'Item', list: 'list-1' } },
      context,
    );

    expect(listItemDocuments.create).toHaveBeenCalledWith({
      data: { name: 'Item', user: 1, list: 'list-1' },
    });
    expect(result).toEqual({ documentId: 'new-item' });
  });

  it('creates the item for a Pro owner without checking the free item limit', async () => {
    const { resolvers, listItemDocuments } = getCreateListItemResolvers({
      list: { user: { id: 1 } },
      isPro: true,
    });

    await resolvers.Mutation.createListItem.resolve(
      null,
      { data: { name: 'Item', list: 'list-1' } },
      context,
    );

    expect(listItemDocuments.findMany).not.toHaveBeenCalled();
    expect(listItemDocuments.create).toHaveBeenCalledWith({
      data: { name: 'Item', user: 1, list: 'list-1' },
    });
  });

  it('creates the item with no list and skips ownership/limit checks when no list is supplied', async () => {
    const { resolvers, listDocuments, listItemDocuments } = getCreateListItemResolvers({});

    const result = await resolvers.Mutation.createListItem.resolve(
      null,
      { data: { name: 'Item' } },
      context,
    );

    expect(listDocuments.findOne).not.toHaveBeenCalled();
    expect(listItemDocuments.create).toHaveBeenCalledWith({
      data: { name: 'Item', user: 1, list: null },
    });
    expect(result).toEqual({ documentId: 'new-item' });
  });
});

describe('public place queries', () => {
  const anonymousContext = {};

  function strapiWithListItems(items: unknown[]) {
    const findMany = jest.fn().mockResolvedValue(items);
    const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });
    return { resolvers, findMany };
  }

  describe('place', () => {
    it('returns null when no item matches the osm_id', async () => {
      const { resolvers } = strapiWithListItems([]);

      const result = await resolvers.Query.place.resolve(null, { osm_id: 'missing' }, anonymousContext);

      expect(result).toBeNull();
    });

    it('returns the place for an anonymous caller with no user in context', async () => {
      const item = {
        osm_id: 'x1',
        name: 'Tower Bridge',
        category: 'landmark',
        area: 'Southwark',
        lat: 51.5,
        lng: -0.08,
      };
      const { resolvers } = strapiWithListItems([item]);

      const result = await resolvers.Query.place.resolve(null, { osm_id: 'x1' }, anonymousContext);

      expect(result).toEqual(item);
    });
  });

  describe('placesByArea', () => {
    it('dedupes items that share the same osm_id', async () => {
      const items = [
        { osm_id: 'a', name: 'A', category: null, area: 'Soho', lat: null, lng: null },
        { osm_id: 'a', name: 'A dup', category: null, area: 'Soho', lat: null, lng: null },
        { osm_id: 'b', name: 'B', category: null, area: 'Soho', lat: null, lng: null },
      ];
      const { resolvers } = strapiWithListItems(items);

      const result = await resolvers.Query.placesByArea.resolve(null, { area: 'Soho' }, anonymousContext);

      expect(result).toEqual([
        { osm_id: 'a', name: 'A', category: null, area: 'Soho', lat: null, lng: null },
        { osm_id: 'b', name: 'B', category: null, area: 'Soho', lat: null, lng: null },
      ]);
    });
  });

  describe('relatedPlaces', () => {
    it('returns an empty array when the target place has no category', async () => {
      const { resolvers } = strapiWithListItems([{ osm_id: 'x', category: null }]);

      const result = await resolvers.Query.relatedPlaces.resolve(null, { osm_id: 'x' }, anonymousContext);

      expect(result).toEqual([]);
    });

    it('caps results at 12 even when a higher limit is requested', async () => {
      const target = { osm_id: 'x', category: 'museum' };
      const candidates = Array.from({ length: 20 }, (_, i) => ({
        osm_id: `c${i}`,
        name: `C${i}`,
        category: 'museum',
        lat: null,
        lng: null,
      }));
      let call = 0;
      const findMany = jest.fn(() => {
        call += 1;
        return Promise.resolve(call === 1 ? [target] : candidates);
      });
      const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });

      const result = await resolvers.Query.relatedPlaces.resolve(
        null,
        { osm_id: 'x', limit: 50 },
        anonymousContext,
      );

      expect(result).toHaveLength(12);
    });
  });

  describe('allPlaces', () => {
    it('dedupes items that share the same osm_id and caps at the requested limit', async () => {
      const items = [
        { osm_id: 'a', name: 'A', category: null, area: null, lat: null, lng: null },
        { osm_id: 'a', name: 'A dup', category: null, area: null, lat: null, lng: null },
        { osm_id: 'b', name: 'B', category: null, area: null, lat: null, lng: null },
        { osm_id: 'c', name: 'C', category: null, area: null, lat: null, lng: null },
      ];
      const { resolvers } = strapiWithListItems(items);

      const result = await resolvers.Query.allPlaces.resolve(null, { limit: 2 }, anonymousContext);

      expect(result).toEqual([
        { osm_id: 'a', name: 'A', category: null, area: null, lat: null, lng: null },
        { osm_id: 'b', name: 'B', category: null, area: null, lat: null, lng: null },
      ]);
    });

    it('never requests more than the hard cap of 2000, regardless of the requested limit', async () => {
      const { resolvers, findMany } = strapiWithListItems([]);

      await resolvers.Query.allPlaces.resolve(null, { limit: 50000 }, anonymousContext);

      expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ limit: 6000 }));
    });
  });
});

describe('resolversConfig', () => {
  it('allows anonymous access to public place queries and planLimits', () => {
    const { resolversConfig } = getExtension({});

    expect(resolversConfig['Query.planLimits']).toEqual({ auth: false });
    expect(resolversConfig['Query.place']).toEqual({ auth: false });
    expect(resolversConfig['Query.placesByArea']).toEqual({ auth: false });
    expect(resolversConfig['Query.relatedPlaces']).toEqual({ auth: false });
    expect(resolversConfig['Query.allPlaces']).toEqual({ auth: false });
  });

  it('does not grant anonymous access to authenticated queries', () => {
    const { resolversConfig } = getExtension({});

    expect(resolversConfig['Query.myLists']).toBeUndefined();
    expect(resolversConfig['Query.listItems']).toBeUndefined();
  });
});

describe('public list filtering', () => {
  describe('place', () => {
    it('only queries items from public lists', async () => {
      const findMany = jest.fn().mockResolvedValue([]);
      const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });

      await resolvers.Query.place.resolve(null, { osm_id: 'x1' }, {});

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({ list: { isPublic: { $eq: true } } }),
        }),
      );
    });
  });

  describe('placesByArea', () => {
    it('only queries items from public lists', async () => {
      const findMany = jest.fn().mockResolvedValue([]);
      const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });

      await resolvers.Query.placesByArea.resolve(null, { area: 'Hackney' }, {});

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({ list: { isPublic: { $eq: true } } }),
        }),
      );
    });

    it('caps results at 200 unique places', async () => {
      const items = Array.from({ length: 300 }, (_, i) => ({
        osm_id: `p${i}`,
        name: `Place ${i}`,
        category: null,
        area: 'Hackney',
        lat: null,
        lng: null,
      }));
      const findMany = jest.fn().mockResolvedValue(items);
      const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });

      const result = await resolvers.Query.placesByArea.resolve(null, { area: 'Hackney' }, {});

      expect((result as unknown[]).length).toBe(200);
    });
  });

  describe('allPlaces', () => {
    it('only queries items from public lists', async () => {
      const findMany = jest.fn().mockResolvedValue([]);
      const resolvers = getResolvers({ documents: jest.fn(() => ({ findMany })) });

      await resolvers.Query.allPlaces.resolve(null, {}, {});

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({ list: { isPublic: { $eq: true } } }),
        }),
      );
    });
  });
});

describe('bootstrap', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalFrontendUrl = process.env.FRONTEND_URL;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.FRONTEND_URL = originalFrontendUrl;
  });

  function strapiWithRoleAndPermission(options: {
    role?: { id: number; type: string } | null;
    existingPermission?: { id: number; enabled: boolean } | null;
  }) {
    const role = options.role === undefined ? { id: 10, type: 'authenticated' } : options.role;
    const roleQuery = { findOne: jest.fn().mockResolvedValue(role) };
    const permissionQuery = {
      findOne: jest.fn().mockResolvedValue(options.existingPermission ?? null),
      create: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };
    const strapi = {
      db: {
        query: jest.fn((uid: string) =>
          uid === 'plugin::users-permissions.role' ? roleQuery : permissionQuery,
        ),
      },
    };
    return { strapi, roleQuery, permissionQuery };
  }

  it('throws when NODE_ENV is production and FRONTEND_URL is not set', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.FRONTEND_URL;
    const { strapi } = strapiWithRoleAndPermission({});

    await expect(indexPlugin.bootstrap({ strapi })).rejects.toThrow(
      'FRONTEND_URL environment variable is required in production',
    );
  });

  it('does not throw in production once FRONTEND_URL is set', async () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = 'https://londonlist.vercel.app';
    const { strapi } = strapiWithRoleAndPermission({});

    await expect(indexPlugin.bootstrap({ strapi })).resolves.toBeUndefined();
  });

  it('does not throw outside production even when FRONTEND_URL is unset', async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.FRONTEND_URL;
    const { strapi } = strapiWithRoleAndPermission({});

    await expect(indexPlugin.bootstrap({ strapi })).resolves.toBeUndefined();
  });

  it('does nothing when the authenticated role does not exist', async () => {
    process.env.NODE_ENV = 'test';
    const { strapi, permissionQuery } = strapiWithRoleAndPermission({ role: null });

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.findOne).not.toHaveBeenCalled();
  });

  it('creates a Stripe permission that does not already exist', async () => {
    process.env.NODE_ENV = 'test';
    const { strapi, permissionQuery } = strapiWithRoleAndPermission({ existingPermission: null });

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'api::stripe.stripe.createCheckoutSession',
          role: 10,
          enabled: true,
        }),
      }),
    );
  });

  it('does not create list.list.find permissions (removed from allowed actions)', async () => {
    process.env.NODE_ENV = 'test';
    const { strapi, permissionQuery } = strapiWithRoleAndPermission({ existingPermission: null });

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'api::list.list.find' }),
      }),
    );
    expect(permissionQuery.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'api::list-item.list-item.find' }),
      }),
    );
  });

  it('re-enables a stripe permission that exists but is disabled', async () => {
    process.env.NODE_ENV = 'test';
    const { strapi, permissionQuery } = strapiWithRoleAndPermission({
      existingPermission: { id: 99, enabled: false },
    });

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 99 }, data: { enabled: true } }),
    );
  });

  it('leaves an already-enabled stripe permission untouched', async () => {
    process.env.NODE_ENV = 'test';
    const { strapi, permissionQuery } = strapiWithRoleAndPermission({
      existingPermission: { id: 99, enabled: true },
    });

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: { enabled: true } }),
    );
    expect(permissionQuery.create).not.toHaveBeenCalled();
  });

  it('disables an existing enabled list.list.find permission', async () => {
    process.env.NODE_ENV = 'test';
    const permissionQuery = {
      findOne: jest.fn().mockResolvedValue({ id: 42, enabled: true }),
      create: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };
    const roleQuery = { findOne: jest.fn().mockResolvedValue({ id: 10, type: 'authenticated' }) };
    const strapi = {
      db: {
        query: jest.fn((uid: string) =>
          uid === 'plugin::users-permissions.role' ? roleQuery : permissionQuery,
        ),
      },
    };

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { enabled: false } }),
    );
  });

  it('leaves an already-disabled list.list.find permission untouched', async () => {
    process.env.NODE_ENV = 'test';
    const permissionQuery = {
      findOne: jest.fn().mockResolvedValue({ id: 42, enabled: false }),
      create: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };
    const roleQuery = { findOne: jest.fn().mockResolvedValue({ id: 10, type: 'authenticated' }) };
    const strapi = {
      db: {
        query: jest.fn((uid: string) =>
          uid === 'plugin::users-permissions.role' ? roleQuery : permissionQuery,
        ),
      },
    };

    await indexPlugin.bootstrap({ strapi });

    expect(permissionQuery.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: { enabled: false } }),
    );
  });
});

describe('register — shadowCRUD city-interest', () => {
  it('disables shadowCRUD for api::city-interest.city-interest', () => {
    const disableCityInterest = jest.fn();
    const shadowCRUD = jest.fn((uid: string) => ({
      disable: uid === 'api::city-interest.city-interest' ? disableCityInterest : jest.fn(),
      disableQueries: jest.fn(),
    }));
    const mockStrapi = {
      plugin: jest.fn(() => ({ service: jest.fn(() => ({ use: jest.fn(), shadowCRUD })) })),
    };
    (indexPlugin as { register: (args: { strapi: unknown }) => void }).register({ strapi: mockStrapi });
    expect(shadowCRUD).toHaveBeenCalledWith('api::city-interest.city-interest');
    expect(disableCityInterest).toHaveBeenCalled();
  });
});

describe('Mutation.submitCityInterest', () => {
  const context = { state: { user: { id: 1 } } };

  it('throws Forbidden access when not authenticated', async () => {
    const resolvers = getResolvers({});
    await expect(
      resolvers.Mutation.submitCityInterest.resolve(null, { city: 'Paris' }, { state: {} }),
    ).rejects.toThrow('Forbidden access');
  });

  it('creates a city interest entry and returns true for a new submission', async () => {
    const cityInterestDocuments = {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ city: 'Paris' }),
    };
    const resolvers = getResolvers({
      documents: jest.fn(() => cityInterestDocuments),
    });

    const result = await resolvers.Mutation.submitCityInterest.resolve(
      null,
      { city: 'Paris' },
      context,
    );

    expect(result).toBe(true);
    expect(cityInterestDocuments.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ city: 'Paris' }) }),
    );
  });

  it('returns true without creating when user already submitted', async () => {
    const cityInterestDocuments = {
      findMany: jest.fn().mockResolvedValue([{ city: 'Tokyo' }]),
      create: jest.fn(),
    };
    const resolvers = getResolvers({
      documents: jest.fn(() => cityInterestDocuments),
    });

    const result = await resolvers.Mutation.submitCityInterest.resolve(
      null,
      { city: 'Paris' },
      context,
    );

    expect(result).toBe(true);
    expect(cityInterestDocuments.create).not.toHaveBeenCalled();
  });

  it('returns false when city is blank', async () => {
    const cityInterestDocuments = {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
    };
    const resolvers = getResolvers({
      documents: jest.fn(() => cityInterestDocuments),
    });

    const result = await resolvers.Mutation.submitCityInterest.resolve(
      null,
      { city: '   ' },
      context,
    );

    expect(result).toBe(false);
    expect(cityInterestDocuments.create).not.toHaveBeenCalled();
  });

  it('trims whitespace from city before saving', async () => {
    const cityInterestDocuments = {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ city: 'Tokyo' }),
    };
    const resolvers = getResolvers({
      documents: jest.fn(() => cityInterestDocuments),
    });

    await resolvers.Mutation.submitCityInterest.resolve(
      null,
      { city: '  Tokyo  ' },
      context,
    );

    expect(cityInterestDocuments.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ city: 'Tokyo' }) }),
    );
  });
});
