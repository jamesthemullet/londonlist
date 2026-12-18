export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://londonlist.orange-sky-0189.workers.dev';
export const API_URL = process.env.STRAPI_URL || 'http://127.0.0.1:1337';

export function buildListUrl(username: string, listId: string, baseUrl: string = SITE_URL): string {
  return `${baseUrl}/list/${username}/${listId}`;
}
