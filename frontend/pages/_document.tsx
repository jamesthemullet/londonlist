import Document, { Html, Head, Main, NextScript } from 'next/document';

export function CloudflareBeacon({ token }: { token?: string }) {
  if (!token) return null;
  return (
    <script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}

class MyDocument extends Document {
  render() {
    return (
      <Html lang="en">
        <Head />
        <body>
          <Main />
          <NextScript />
          <CloudflareBeacon token={process.env.NEXT_PUBLIC_CF_BEACON_TOKEN} />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
