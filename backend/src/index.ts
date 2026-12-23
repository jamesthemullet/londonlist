import { isOwnedBy } from './lib/ownership';
import { grantPermissions } from './lib/grant-permissions';
import { typeDefs } from './graphql/type-defs';
import { createQueryResolvers } from './graphql/queries';
import { createMutationResolvers } from './graphql/mutations';
import { resolversConfig } from './graphql/resolvers-config';
import { requireUser } from './graphql/require-user';

export { isOwnedBy, requireUser };

export default {
  register({ strapi }) {
    const extensionService = strapi.plugin('graphql').service('extension');

    extensionService.shadowCRUD('api::list.list').disable();
    extensionService.shadowCRUD('api::list-item.list-item').disable();
    extensionService.shadowCRUD('api::city-interest.city-interest').disable();

    extensionService.use(() => ({
      typeDefs,
      resolvers: {
        Query: createQueryResolvers(strapi),
        Mutation: createMutationResolvers(strapi),
      },
      resolversConfig,
    }));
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
