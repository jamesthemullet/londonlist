import { FREE_LIST_LIMIT, FREE_ITEM_LIMIT } from '../lib/plan-limits';

export const planLimitsQuery = {
  planLimits: {
    resolve() {
      return { freeListLimit: FREE_LIST_LIMIT, freeItemLimit: FREE_ITEM_LIMIT };
    },
  },
};
