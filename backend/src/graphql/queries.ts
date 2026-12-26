import { FREE_LIST_LIMIT, FREE_ITEM_LIMIT } from '../lib/plan-limits';
import { assertOwned } from '../lib/ownership';
import { toUniquePlaces } from '../lib/to-unique-places';
import { requireUser } from './require-user';

export function createQueryResolvers(strapi) {
  return {
    planLimits: {
      resolve() {
        return { freeListLimit: FREE_LIST_LIMIT, freeItemLimit: FREE_ITEM_LIMIT };
      },
    },
    place: {
      async resolve(_parent, args) {
        const [item] = await strapi.documents('api::list-item.list-item').findMany({
          filters: { osm_id: { $eq: args.osm_id }, list: { isPublic: { $eq: true } } },
          sort: 'createdAt:asc',
          limit: 1,
        });

        if (!item) return null;

        return {
          osm_id: item.osm_id,
          name: item.name,
          category: item.category ?? null,
          area: item.area ?? null,
          lat: item.lat ?? null,
          lng: item.lng ?? null,
        };
      },
    },
    placesByArea: {
      async resolve(_parent, args) {
        const AREA_CAP = 200;
        const items = await strapi.documents('api::list-item.list-item').findMany({
          filters: { area: { $eq: args.area }, list: { isPublic: { $eq: true } } },
          sort: 'createdAt:asc',
          limit: AREA_CAP * 3,
        });

        const places = items.map((item) => ({
          osm_id: item.osm_id,
          name: item.name,
          category: item.category ?? null,
          area: item.area ?? null,
          lat: item.lat ?? null,
          lng: item.lng ?? null,
        }));

        return toUniquePlaces(places, AREA_CAP);
      },
    },
    relatedPlaces: {
      async resolve(_parent, args) {
        const cap = Math.min(args.limit ?? 6, 12);

        const [target] = await strapi.documents('api::list-item.list-item').findMany({
          filters: { osm_id: { $eq: args.osm_id }, list: { isPublic: { $eq: true } } },
          limit: 1,
        });

        if (!target?.category) return [];

        const candidates = await strapi.documents('api::list-item.list-item').findMany({
          filters: {
            category: { $eq: target.category },
            osm_id: { $ne: args.osm_id },
            list: { isPublic: { $eq: true } },
          },
          sort: 'createdAt:desc',
        });

        const results = candidates.map((item) => ({
          osm_id: item.osm_id,
          name: item.name,
          category: item.category ?? null,
          lat: item.lat ?? null,
          lng: item.lng ?? null,
        }));

        return toUniquePlaces(results, cap);
      },
    },
    allPlaces: {
      async resolve(_parent, args) {
        const cap = Math.min(args.limit ?? 500, 2000);

        const items = await strapi.documents('api::list-item.list-item').findMany({
          filters: { list: { isPublic: { $eq: true } } },
          sort: 'createdAt:asc',
          limit: cap * 3,
        });

        const places = items.map((item) => ({
          osm_id: item.osm_id,
          name: item.name,
          category: item.category ?? null,
          area: item.area ?? null,
          lat: item.lat ?? null,
          lng: item.lng ?? null,
        }));

        return toUniquePlaces(places, cap);
      },
    },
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
    myLists: {
      async resolve(_parent, _args, context) {
        const user = requireUser(context);

        const lists = await strapi.documents('api::list.list').findMany({
          filters: { user: { id: { $eq: user.id } } },
          populate: { list_items: { fields: ['documentId', 'completed'] } },
          sort: 'createdAt:asc',
        });

        return lists.map((list) => {
          const items = (list as { list_items?: { completed?: boolean }[] }).list_items ?? [];
          return {
            ...list,
            itemCount: items.length,
            completedCount: items.filter((i) => i.completed).length,
          };
        });
      },
    },
  };
}
