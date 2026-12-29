import nextConfig from '../next.config.js';

async function getCspDirective(name: string) {
  const [{ headers }] = await nextConfig.headers();
  const csp = headers.find(({ key }: { key: string }) => key === 'Content-Security-Policy').value;
  return csp.split('; ').find((directive: string) => directive.startsWith(`${name} `));
}

describe('Content-Security-Policy', () => {
  it('lets the Cloudflare Web Analytics beacon load', async () => {
    expect((await getCspDirective('script-src')).split(' ')).toContain(
      'https://static.cloudflareinsights.com'
    );
  });

  it('lets the Cloudflare Web Analytics beacon send its data', async () => {
    expect((await getCspDirective('connect-src')).split(' ')).toContain(
      'https://cloudflareinsights.com'
    );
  });
});
