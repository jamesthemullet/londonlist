import { FREE_ITEM_LIMIT } from '../lib/plan-limits';
import { assertOwned } from '../lib/ownership';
import { requireUser } from '../lib/require-user';
import { throwLimitError } from '../lib/limit-error';

export function createListItemResolvers(strapi) {
  return {
    Query: {
      listItems: {
        async resolve(_parent, args, context) {
          const user = requireUser(context);

          const listDocumentId = args.filters?.list?.documentId?.eq;

          if (listDocumentId) {
            // Fetch items via the list relation to ensure correct scoping
            const list = assertOwned(
              await strapi.documents('api::list.list').findOne({
                documentId: listDocumentId,
                populate: {
                  user: true,
                  list_items: { sort: 'createdAt:desc' },
                },
              }),
              user.id,
            );

            return (list.list_items as unknown[]) ?? [];
          }

          return strapi.documents('api::list-item.list-item').findMany({
            filters: { user: { id: { $eq: user.id } } },
            sort: args.sort ?? 'createdAt:desc',
          });
        },
      },
    },
    Mutation: {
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
    },
  };
}
