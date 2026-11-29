if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL) {
  throw new Error(
    'FRONTEND_URL environment variable must be set in production — refusing to start with a CORS origin that falls back to localhost.',
  );
}

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s: string) => s.trim());

const vercelPreviewOrigin = /^https:\/\/londonlist-[a-z0-9]+-james-winfields-projects\.vercel\.app$/;

export default [
  'strapi::errors',
  'strapi::security',
  {
    name: 'strapi::cors',
    config: {
      origin: (ctx: { request: { header: { origin?: string } } }) => {
        const requestOrigin = ctx.request.header.origin;
        if (!requestOrigin) return allowedOrigins[0];
        const isPreview =
          process.env.NODE_ENV !== 'production' && vercelPreviewOrigin.test(requestOrigin);
        if (allowedOrigins.includes(requestOrigin) || isPreview) {
          return requestOrigin;
        }
        return allowedOrigins[0];
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
      headers: ['Content-Type', 'Authorization', 'Origin', 'Accept'],
      keepHeaderOnError: true,
    },
  },
  'strapi::poweredBy',
  'strapi::logger',
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      includeUnparsed: true,
    },
  },
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];
