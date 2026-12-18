import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// No ISR in this app (pages are SSR or fully static), so no incremental cache,
// queue or tag cache is needed (https://opennext.js.org/cloudflare/caching).
const config = defineCloudflareConfig({});

// Webpack, not Turbopack, for the Workers build: Turbopack's file traces leave out
// Next.js server files the OpenNext bundler still needs to resolve.
config.buildCommand = 'npx next build --webpack';

export default config;
