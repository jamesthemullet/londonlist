import { toUniquePlaces } from '../lib/to-unique-places';

export function createPlaceQueries(strapi) {
  return {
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
  };
}
