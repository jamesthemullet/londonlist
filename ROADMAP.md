# Product Roadmap — London List

The core product is now live at https://londonlist.orange-sky-0189.workers.dev. Users can search places,
save them to named lists, browse by area or category, share lists publicly, copy templates,
and upgrade to Pro via Stripe. The focus shifts to monetisation, deeper engagement, and
SEO-driven acquisition.

Every feature is scored against four jobs:

- **Acquisition** — brings new visitors in
- **Engagement** — deepens a single visit
- **Retention** — earns a repeat visit
- **Monetisation** — generates revenue

## Shipped

### Individual place pages — *Acquisition, SEO*
- [x] GraphQL query for a single place by slug/ID.
- [x] Place detail page (`pages/place/[type]/[id].tsx`) with structured data and add-to-list.

### Related/nearby places — *Engagement, Retention*
- [x] GraphQL query: places sharing category/area with a given place.
- [x] Related-places component on the place detail page.

### Browse by area — *Acquisition, Engagement*
- [x] GraphQL query: places filtered by area.
- [x] Area listing page + area filter UI (`pages/area/[area].tsx`).

### List sharing — *Acquisition, Fun*
- [x] Shareable-slug field/endpoint for a user's list.
- [x] Read-only shared-list page (`pages/list/[username]/[listId].tsx`).
- [x] "Share my list" UI — copy link and social share buttons.

## Now (highest priority)

### Affiliate revenue activation — *Monetisation*
Booking links (OpenTable, Booking.com, Viator) are wired but inactive until affiliate
accounts are registered. See GitHub issue #239 (`needs-human`).

- [ ] **(human: routines skip this)** Viator: apply at https://www.viator.com/partner, then set
  `NEXT_PUBLIC_VIATOR_PARTNER_ID` in production once approved. About 8% commission on tour and
  ticket bookings from the "Find tours & tickets" links.

### Working account emails — *Retention, Reliability*
Strapi can't send email: a test from its admin panel failed on 29 December 2026, and no email
provider is configured, so "Forgot Password?" emails can't be delivered either. Send through
Resend's web API, as pubdbapi does. **Keep email confirmation off until the last step**, or new
users won't be able to log in.

- [ ] **(human: routines skip this)** In Resend, pick a verified domain to send from and create an
  API key. In Render, set `RESEND_API_KEY` and `EMAIL_FROM` on the backend.
- [x] Add a small local Strapi email provider that calls Resend's web API, set up in
  `backend/config/env/production/plugins.js` from `RESEND_API_KEY` and `EMAIL_FROM`, with tests.
- [ ] **(human: routines skip this)** Once that's deployed, send a test email from Strapi admin
  (Settings → Email Plugin → Configuration). Under Users & Permissions, set the sender address in
  both Email templates, and set the reset password page in Advanced settings to the live
  `/reset-password` URL. Then reset a password on the site from start to finish.
- [ ] Sign-up copes with email confirmation: `frontend/pages/register.tsx` expects a login token
  straight away, but there won't be one until the user confirms. Show "Check your email to confirm
  your account" instead, with tests.
- [ ] **(human: routines skip this)** Turn on email confirmation in Strapi's Advanced settings, set
  its redirect to the live `/login` page, and test with a new account.

### Upgrade conversion — *Monetisation*
- [x] Near-limit upgrade nudge when a free user approaches the place or list limit.
- [x] Annual plan option on the pricing page alongside the monthly plan.

### Analytics — *all jobs*
There are no analytics on the site yet, so there's no way to tell whether Pro upgrades, list
sharing or the booking links get used. Add Cloudflare Web Analytics: it's free and cookieless, so
it needs no consent banner.

- [ ] **(human: routines skip this)** Create a Cloudflare Web Analytics site for londonlist and set
  its beacon token as `NEXT_PUBLIC_CF_BEACON_TOKEN` in production.
- [x] Load the Cloudflare beacon script in `frontend/pages/_document.tsx` when
  `NEXT_PUBLIC_CF_BEACON_TOKEN` is set, and render nothing when it isn't.

### Discovery & SEO — *Acquisition*
- [x] Schema.org `BreadcrumbList` on place and area pages.
- [ ] `hreflang` / language meta once internationalisation is considered.
- [x] Proper HTTP 404 for every unknown slug (currently some pages soft-404 with 200).

### Gauge demand for other cities — *Acquisition, Retention*
Early users want to share lists for places they've been on holiday (Tokyo, Paris…), but the app,
search and brand are London-only. Before committing to a multi-city build or a rebrand, measure
whether the demand is real. No new data model or search changes — just a lightweight signal.

- [x] A dismissible "Want lists for other cities? Tell us which" prompt on My List, posting the
  city name (free text) to a new `city-interest` Strapi collection, with each user counted once.
  Hide it after they've answered.
- [x] Log the same signal when search returns no London results, as a hint that people are
  looking beyond London. Counting only, no UI.
- [ ] After ~4–6 weeks, review the responses and decide: stay London-only, add other-city lists
  as an experiment (possibly a Pro perk), or plan an umbrella rebrand with London as the
  flagship city.

## Yarn 4 migration — *Tech debt*

Yarn 1 is frozen (security fixes only), and Cloudflare Workers Builds defaults to Yarn 4. Until this
is done, a Cloudflare build needs `"packageManager": "yarn@1.22.22"` to stay on Yarn 1. Migrate `frontend/` and `backend/` (each has its own `yarn.lock`).
**Wait until the trial run in croydon-chicken-mile has landed cleanly**, then follow the same steps.

- [ ] Switch to Yarn 4 in one PR: `corepack enable` + `yarn set version stable`; add `.yarnrc.yml` with
  `nodeLinker: node-modules` (not Plug'n'Play); set `packageManager` to the exact Yarn 4 version; replace
  glob `resolutions` keys (`**/pkg` → `pkg`); regenerate `yarn.lock`; in CI run `corepack enable`
  before install and change `--frozen-lockfile` to `--immutable`. The lockfile diff is big but mechanical,
  so keep everything else out of this PR. Check that install, build, lint and tests pass locally and on the
  hosting build.
- [ ] Update docs and scripts for Yarn 4 commands (`yarn upgrade` → `yarn up`, README setup steps).

---
*London List — product roadmap, updated December 2026*
