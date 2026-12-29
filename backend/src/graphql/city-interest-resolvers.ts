import { requireUser } from '../lib/require-user';

export function createCityInterestResolvers(strapi) {
  return {
    Mutation: {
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
    },
  };
}
