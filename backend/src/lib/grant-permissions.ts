export async function grantPermissions(strapi) {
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
