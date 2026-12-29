import { isOwnedBy } from './lib/ownership';
import { requireUser } from './lib/require-user';
import { typeDefs } from './graphql/type-defs';
import { resolversConfig } from './graphql/resolvers-config';
import { planLimitsQuery } from './graphql/plan-limits-query';
import { createPlaceQueries } from './graphql/place-queries';
import { createListItemResolvers } from './graphql/list-item-resolvers';
import { createListResolvers } from './graphql/list-resolvers';
import { createCityInterestResolvers } from './graphql/city-interest-resolvers';

export { isOwnedBy, requireUser };

export default {
  register({ strapi }) {
    const extensionService = strapi.plugin('graphql').service('extension');

    extensionService.shadowCRUD('api::list.list').disable();
    extensionService.shadowCRUD('api::list-item.list-item').disable();
    extensionService.shadowCRUD('api::city-interest.city-interest').disable();

    extensionService.use(() => {
      const placeQueries = createPlaceQueries(strapi);
      const listItemResolvers = createListItemResolvers(strapi);
      const listResolvers = createListResolvers(strapi);
      const cityInterestResolvers = createCityInterestResolvers(strapi);

      return {
        typeDefs,
        resolvers: {
          Query: {
            ...planLimitsQuery,
            ...placeQueries,
            ...listItemResolvers.Query,
            ...listResolvers.Query,
          },
          Mutation: {
            ...listItemResolvers.Mutation,
            ...listResolvers.Mutation,
            ...cityInterestResolvers.Mutation,
          },
        },
        resolversConfig,
      };
    });
  },

  async bootstrap({ strapi }) {
    if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL) {
      throw new Error(
        'FRONTEND_URL environment variable is required in production. ' +
          'Set it to the comma-separated list of allowed frontend origins to avoid CORS falling back to localhost.'
      );
    }
    await grantPermissions(strapi);
  },
};

async function grantPermissions(strapi) {
  const authenticatedRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'authenticated' } });

  if (!authenticatedRole) return;

  const actions = [
    'api::stripe.stripe.createCheckoutSession',
    'api::stripe.stripe.confirmCheckoutSession',
    'api::stripe.stripe.createCustomerPortalSession',
  ];

  const actionsToDisable = [
    'api::list-item.list-item.find',
    'api::list-item.list-item.findOne',
    'api::list-item.list-item.create',
    'api::list-item.list-item.update',
    'api::list-item.list-item.delete',
    'api::list.list.find',
    'api::list.list.findOne',
    'api::list.list.create',
    'api::list.list.update',
    'api::list.list.delete',
  ];

  for (const action of actions) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: authenticatedRole.id } });

    if (!existing) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: { action, role: authenticatedRole.id, enabled: true },
      });
    } else if (existing.enabled === false) {
      await strapi.db.query('plugin::users-permissions.permission').update({
        where: { id: existing.id },
        data: { enabled: true },
      });
    }
  }

  for (const action of actionsToDisable) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: authenticatedRole.id } });

    if (existing?.enabled) {
      await strapi.db.query('plugin::users-permissions.permission').update({
        where: { id: existing.id },
        data: { enabled: false },
      });
    }
  }
}
