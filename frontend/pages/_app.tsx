import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import type { AppProps } from 'next/app';
import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import { AppProvider } from '../context/AppContext';

import Layout from '../components/layout/layout';
import '../styles/globals.css';
import 'leaflet/dist/leaflet.css';
import { API_URL } from '../lib/site';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' });
const plexMono = IBM_Plex_Mono({ weight: ['400', '500', '600'], subsets: ['latin'], variable: '--font-plex-mono' });

const httpLink = new HttpLink({
  uri: `${API_URL}/graphql`,
});

export const client = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
  defaultOptions: {
    mutate: {
      errorPolicy: 'all',
    },
    query: {
      errorPolicy: 'all',
    },
  },
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ApolloProvider client={client}>
      <AppProvider>
        {/* Font variables are applied to <html> too so portals and body inherit them */}
        <style jsx global>{`
          :root {
            --font-archivo: ${archivo.style.fontFamily};
            --font-plex-mono: ${plexMono.style.fontFamily};
          }
        `}</style>
        <Layout>
          <Component {...pageProps} />
        </Layout>
      </AppProvider>
    </ApolloProvider>
  );
}
