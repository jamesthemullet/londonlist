import { test, expect } from '@playwright/test';
import type { Route, Request as PlaywrightRequest } from '@playwright/test';

const GRAPHQL_URL = '**/graphql';
const PHOTON_URL = 'https://photon.komoot.io/**';

const MOCK_USER = {
  __typename: 'UsersPermissionsMe',
  id: '1',
  documentId: 'doc_abc123',
  username: 'testuser',
  email: 'test@example.com',
  isPro: false,
};

const MOCK_LIST = {
  __typename: 'ListEntity',
  documentId: 'list_abc123',
  name: 'My List',
  description: null as string | null,
  isPublic: false,
  viewCount: 0,
  itemCount: 1,
  completedCount: 0,
};

const MOCK_ITEM = {
  __typename: 'ListItem',
  documentId: 'item_1',
  name: 'Tate Modern',
  category: 'museum',
  completed: false,
  osm_id: 'node/123',
  visitedAt: null as string | null,
  notes: null as string | null,
  lat: null as number | null,
  lng: null as number | null,
};

const PHOTON_FEATURE = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-0.1276, 51.5194] },
  properties: {
    osm_id: 456,
    osm_type: 'N',
    name: 'Tate Modern',
    street: 'Bankside',
    city: 'London',
    osm_key: 'tourism',
    osm_value: 'museum',
  },
};

async function handleGraphql(
  route: Route,
  request: PlaywrightRequest,
  operations: Record<string, unknown>,
) {
  const body = request.postDataJSON() as { operationName?: string | null; query?: string } | null;
  const op = body?.operationName ?? null;
  const query = body?.query ?? '';

  if (op !== null && op in operations) {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ data: operations[op] }),
    });
    return;
  }

  if (op === null && query.includes('me {') && '__me' in operations) {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ data: { me: operations['__me'] } }),
    });
    return;
  }

  await route.continue();
}

test.describe('My list item management', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.clearCookies();
    await page.route(PHOTON_URL, (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ features: [PHOTON_FEATURE] }),
      }),
    );
  });

  test('can add a place to the list via search', async ({ page }) => {
    let itemAdded = false;

    await page.route(GRAPHQL_URL, (route, request) =>
      handleGraphql(route, request, {
        __me: MOCK_USER,
        GetMyLists: { myLists: [MOCK_LIST] },
        GetMyList: { listItems: itemAdded ? [MOCK_ITEM] : [] },
        CreateListItem: {
          createListItem: { documentId: 'item_1', name: 'Tate Modern' },
        },
      }),
    );
    await page.route(GRAPHQL_URL, async (route, request) => {
      const body = request.postDataJSON() as { operationName?: string } | null;
      if (body?.operationName === 'CreateListItem') itemAdded = true;
      await route.fallback();
    });

    await page.context().addCookies([
      { name: 'token', value: 'fake_token', url: 'http://localhost:3000' },
    ]);

    await page.goto('/my-list');
    await expect(page.getByRole('tab', { name: 'My List' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Your list is empty.')).toBeVisible();

    await page.getByLabel('Add a place').fill('Tate Modern');
    await expect(page.getByRole('button', { name: 'Add Tate Modern to list' })).toBeVisible({
      timeout: 5000,
    });

    await page.getByRole('button', { name: 'Add Tate Modern to list' }).click();
    await expect(page.getByRole('button', { name: 'Added Tate Modern to list' })).toBeVisible();

    await expect(page.getByRole('heading', { name: 'To do' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('1 place', { exact: true })).toBeVisible();
  });

  test('can remove an item from the list', async ({ page }) => {
    let deleted = false;

    await page.route(GRAPHQL_URL, (route, request) =>
      handleGraphql(route, request, {
        __me: MOCK_USER,
        GetMyLists: { myLists: [MOCK_LIST] },
        GetMyList: { listItems: deleted ? [] : [MOCK_ITEM] },
        DeleteListItem: { deleteListItem: { documentId: MOCK_ITEM.documentId } },
      }),
    );
    await page.route(GRAPHQL_URL, async (route, request) => {
      const body = request.postDataJSON() as { operationName?: string } | null;
      if (body?.operationName === 'DeleteListItem') deleted = true;
      await route.fallback();
    });

    await page.context().addCookies([
      { name: 'token', value: 'fake_token', url: 'http://localhost:3000' },
    ]);

    await page.goto('/my-list');
    await expect(page.getByText('Tate Modern')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Remove Tate Modern' }).click();

    await expect(page.getByText('Your list is empty.')).toBeVisible({ timeout: 5000 });
  });

  test('toggling a list to public reveals the shareable link', async ({ page }) => {
    let isPublic = false;

    await page.route(GRAPHQL_URL, (route, request) =>
      handleGraphql(route, request, {
        __me: MOCK_USER,
        GetMyLists: { myLists: [{ ...MOCK_LIST, isPublic }] },
        GetMyList: { listItems: [MOCK_ITEM] },
        UpdateMyList: { updateMyList: { ...MOCK_LIST, isPublic: true } },
      }),
    );
    await page.route(GRAPHQL_URL, async (route, request) => {
      const body = request.postDataJSON() as { operationName?: string } | null;
      if (body?.operationName === 'UpdateMyList') isPublic = true;
      await route.fallback();
    });

    await page.context().addCookies([
      { name: 'token', value: 'fake_token', url: 'http://localhost:3000' },
    ]);

    await page.goto('/my-list');
    await expect(page.getByRole('tab', { name: 'My List' })).toBeVisible({ timeout: 5000 });

    await expect(page.getByText('Make this list public to share it with others.')).toBeVisible();

    await page.getByRole('radio', { name: 'Public' }).click();

    await expect(page.getByLabel('Public list URL')).toBeVisible({ timeout: 5000 });
  });

  test('marking an item as done moves it to the Done section and updates progress', async ({
    page,
  }) => {
    let completed = false;
    const secondItem = { ...MOCK_ITEM, documentId: 'item_2', name: 'Borough Market' };

    await page.route(GRAPHQL_URL, (route, request) =>
      handleGraphql(route, request, {
        __me: MOCK_USER,
        GetMyLists: { myLists: [{ ...MOCK_LIST, itemCount: 2 }] },
        GetMyList: {
          listItems: completed
            ? [
                { ...MOCK_ITEM, completed: true, visitedAt: '2026-12-01T00:00:00.000Z' },
                secondItem,
              ]
            : [MOCK_ITEM, secondItem],
        },
        ToggleComplete: {
          updateListItem: {
            documentId: MOCK_ITEM.documentId,
            completed: true,
            visitedAt: '2026-12-01T00:00:00.000Z',
          },
        },
      }),
    );
    await page.route(GRAPHQL_URL, async (route, request) => {
      const body = request.postDataJSON() as { operationName?: string } | null;
      if (body?.operationName === 'ToggleComplete') completed = true;
      await route.fallback();
    });

    await page.context().addCookies([
      { name: 'token', value: 'fake_token', url: 'http://localhost:3000' },
    ]);

    await page.goto('/my-list');
    await expect(page.getByText('Tate Modern')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('0 of 2 visited — 0%')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Done', level: 3 })).not.toBeVisible();

    await page.getByRole('checkbox', { name: 'Mark Tate Modern as visited' }).click();

    await expect(page.getByText('1 of 2 visited — 50%')).toBeVisible({ timeout: 5000 });
    const doneSection = page
      .getByRole('heading', { name: 'Done', level: 3 })
      .locator('..')
      .locator('..');
    await expect(doneSection.getByText('Tate Modern')).toBeVisible();
    const todoSection = page
      .getByRole('heading', { name: 'To do', level: 3 })
      .locator('..')
      .locator('..');
    await expect(todoSection.getByText('Borough Market')).toBeVisible();
    await expect(todoSection.getByText('Tate Modern')).not.toBeVisible();
  });

  test('saving a note on an item persists it', async ({ page }) => {
    let savedNotes: string | null = null;

    await page.route(GRAPHQL_URL, (route, request) =>
      handleGraphql(route, request, {
        __me: MOCK_USER,
        GetMyLists: { myLists: [MOCK_LIST] },
        GetMyList: { listItems: [{ ...MOCK_ITEM, notes: savedNotes }] },
        UpdateItemNotes: {
          updateListItem: { documentId: MOCK_ITEM.documentId, notes: savedNotes },
        },
      }),
    );
    await page.route(GRAPHQL_URL, async (route, request) => {
      const body = request.postDataJSON() as {
        operationName?: string;
        variables?: { notes?: string | null };
      } | null;
      if (body?.operationName === 'UpdateItemNotes') {
        savedNotes = body.variables?.notes ?? null;
      }
      await route.fallback();
    });

    await page.context().addCookies([
      { name: 'token', value: 'fake_token', url: 'http://localhost:3000' },
    ]);

    await page.goto('/my-list');
    await expect(page.getByText('Tate Modern')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Add note for Tate Modern' }).click();
    await page.getByLabel('Notes for Tate Modern').fill('Great views from the terrace');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page.getByText('Great views from the terrace')).toBeVisible({ timeout: 5000 });

    await page.reload();

    await expect(page.getByText('Great views from the terrace')).toBeVisible({ timeout: 5000 });
  });
});
