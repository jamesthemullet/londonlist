import { SITE_URL, API_URL, buildListUrl } from '../site';

describe('site constants', () => {
  it('SITE_URL falls back to the workers.dev URL', () => {
    expect(SITE_URL).toBe(process.env.NEXT_PUBLIC_SITE_URL || 'https://londonlist.orange-sky-0189.workers.dev');
  });

  it('API_URL falls back to localhost', () => {
    expect(API_URL).toBe(process.env.STRAPI_URL || 'http://127.0.0.1:1337');
  });
});

describe('buildListUrl', () => {
  it('returns a full URL using SITE_URL by default', () => {
    expect(buildListUrl('alice', 'abc123')).toBe(`${SITE_URL}/list/alice/abc123`);
  });

  it('uses a custom base when provided', () => {
    expect(buildListUrl('alice', 'abc123', 'https://example.com')).toBe(
      'https://example.com/list/alice/abc123'
    );
  });

  it('handles an empty base (SSR fallback)', () => {
    expect(buildListUrl('alice', 'abc123', '')).toBe('/list/alice/abc123');
  });
});
