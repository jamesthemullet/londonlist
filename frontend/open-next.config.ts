import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No ISR in this app (pages are SSR or fully static), so no incremental cache,
// queue or tag cache is needed (https://opennext.js.org/cloudflare/caching).
export default defineCloudflareConfig({});
