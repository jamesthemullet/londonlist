import { FREE_LIST_LIMIT, FREE_ITEM_LIMIT } from '../lib/plan-limits';
import { findUserByUsername } from '../lib/find-user-by-username';
import { isOwnedBy, assertOwned } from '../lib/ownership';
import { throwLimitError } from '../lib/limit-error';
import { requireUser } from './require-user';

export function createMutationResolvers(strapi) {
  return {
    updateListItem: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        assertOwned(
          await strapi.documents('api::list-item.list-item').findOne({
            documentId: args.documentId,
            populate: ['user'],
          }),
          user.id,
        );

        const { completed, visitedAt, notes } = args.data ?? {};
        return strapi.documents('api::list-item.list-item').update({
          documentId: args.documentId,
          data: { completed, visitedAt, notes },
        });
      },
    },
    deleteListItem: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        assertOwned(
          await strapi.documents('api::list-item.list-item').findOne({
            documentId: args.documentId,
            populate: ['user'],
          }),
          user.id,
        );

        return strapi.documents('api::list-item.list-item').delete({
          documentId: args.documentId,
        });
      },
    },
    createListItem: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        const { list: listDocumentId, ...itemData } = args.data;

        if (listDocumentId) {
          assertOwned(
            await strapi.documents('api::list.list').findOne({
              documentId: listDocumentId,
              populate: ['user'],
            }),
            user.id,
          );

          const fullUser = await strapi.db
            .query('plugin::users-permissions.user')
            .findOne({ where: { id: user.id } });

          if (!fullUser?.isPro) {
            const existingItems = await strapi.documents('api::list-item.list-item').findMany({
              filters: { list: { documentId: { $eq: listDocumentId } } },
              fields: ['documentId'],
            });
            if (existingItems.length >= FREE_ITEM_LIMIT) {
              throwLimitError('Free plan item limit reached', 'FREE_ITEM_LIMIT_REACHED');
            }
          }
        }

        return strapi.documents('api::list-item.list-item').create({
          data: {
            ...itemData,
            user: user.id,
            list: listDocumentId ?? null,
          },
        });
      },
    },
    createMyList: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        const fullUser = await strapi.db
          .query('plugin::users-permissions.user')
          .findOne({ where: { id: user.id } });

        const existingLists = await strapi.documents('api::list.list').findMany({
          filters: { user: { id: { $eq: user.id } } },
        });

        if (!fullUser?.isPro && existingLists.length >= FREE_LIST_LIMIT) {
          throwLimitError('Free plan limit reached', 'FREE_LIST_LIMIT_REACHED');
        }

        // On first list creation, migrate any pre-existing unassigned items into it. They are
        // linked as part of the create because db.query().updateMany() cannot set relations.
        const itemsToAdopt =
          existingLists.length === 0
            ? await strapi.documents('api::list-item.list-item').findMany({
                filters: { user: { id: { $eq: user.id } }, list: { id: { $null: true } } },
                fields: ['documentId'],
              })
            : [];

        return strapi.documents('api::list.list').create({
          data: {
            name: args.name,
            description: args.description ?? null,
            isPublic: false,
            user: user.id,
            list_items: itemsToAdopt.map((item) => item.documentId),
          },
        });
      },
    },
    updateMyList: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        assertOwned(
          await strapi.documents('api::list.list').findOne({
            documentId: args.documentId,
            populate: ['user'],
          }),
          user.id,
        );

        const updateData: Record<string, unknown> = {};
        if (args.name !== undefined) updateData.name = args.name;
        if (args.isPublic !== undefined) updateData.isPublic = args.isPublic;
        if (args.description !== undefined) updateData.description = args.description;

        return strapi.documents('api::list.list').update({
          documentId: args.documentId,
          data: updateData,
        });
      },
    },
    deleteMyList: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        assertOwned(
          await strapi.documents('api::list.list').findOne({
            documentId: args.documentId,
            populate: ['user'],
          }),
          user.id,
        );

        await strapi.db.query('api::list-item.list-item').deleteMany({
          where: { list: { document_id: args.documentId } },
        });

        await strapi.documents('api::list.list').delete({ documentId: args.documentId });
        return true;
      },
    },
    submitCityInterest: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        const existing = await strapi.documents('api::city-interest.city-interest').findMany({
          filters: { user: { id: { $eq: user.id } } },
          limit: 1,
        });

        if (existing.length > 0) return true;

        const city = (args.city ?? '').trim();
        if (!city) return false;

        await strapi.documents('api::city-interest.city-interest').create({
          data: { city, user: user.id } as unknown as never,
        });

        return true;
      },
    },
    copyPublicList: {
      async resolve(_parent, args, context) {
        const user = requireUser(context);

        const sourceUser = await findUserByUsername(strapi, args.sourceUsername);
        if (!sourceUser) throw new Error('Source user not found');

        const sourceList = await strapi.documents('api::list.list').findOne({
          documentId: args.sourceDocumentId,
          populate: ['user'],
        });

        if (!sourceList || !isOwnedBy(sourceList, sourceUser.id)) {
          throw new Error('List not found');
        }

        if (!sourceList.isPublic) {
          throw new Error('List is private');
        }

        const fullUser = await strapi.db
          .query('plugin::users-permissions.user')
          .findOne({ where: { id: user.id } });

        const existingLists = await strapi.documents('api::list.list').findMany({
          filters: { user: { id: { $eq: user.id } } },
          fields: ['documentId'],
        });

        if (!fullUser?.isPro && existingLists.length >= FREE_LIST_LIMIT) {
          throwLimitError('Free plan list limit reached', 'FREE_LIST_LIMIT_REACHED');
        }

        const typedSourceList = sourceList as typeof sourceList & {
          description?: string | null;
        };

        const newList = await strapi.documents('api::list.list').create({
          data: {
            name: sourceList.name,
            description: typedSourceList.description ?? null,
            isPublic: false,
            user: user.id,
          } as unknown as never,
        });

        const sourceItems = await strapi.documents('api::list-item.list-item').findMany({
          filters: { list: { documentId: { $eq: args.sourceDocumentId } } },
          sort: 'createdAt:asc',
        });

        const itemLimit = fullUser?.isPro ? sourceItems.length : FREE_ITEM_LIMIT;
        const itemsToCopy = sourceItems.slice(0, itemLimit);

        await Promise.all(
          itemsToCopy.map((item) => {
            const typedItem = item as typeof item & { area?: string | null };
            return strapi.documents('api::list-item.list-item').create({
              data: {
                osm_id: item.osm_id,
                name: item.name,
                lat: item.lat ?? null,
                lng: item.lng ?? null,
                category: item.category ?? null,
                area: typedItem.area ?? null,
                completed: false,
                user: user.id,
                list: newList.documentId,
              } as unknown as never,
            });
          }),
        );

        await strapi.documents('api::list.list').update({
          documentId: args.sourceDocumentId,
          data: { copyCount: ((sourceList as { copyCount?: number }).copyCount ?? 0) + 1 } as unknown as never,
        });

        return {
          ...newList,
          itemCount: itemsToCopy.length,
          completedCount: 0,
        };
      },
    },
  };
}
