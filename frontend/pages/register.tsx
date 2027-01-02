import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import Cookie from 'js-cookie';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { type FormEvent, useState } from 'react';
import Loader from '../components/Loader';
import { Button } from '../components/core/button/button';
import { useAppContext } from '../context/AppContext';
import { useRedirectIfAuthed } from '../hooks/use-auth-redirect';
import { buildOgImageUrl } from '../lib/og-image';
import { SITE_URL } from '../lib/site';
import { getSafeNext } from '../lib/nav';
import { USER_FIELDS_FRAGMENT, type UserFields } from '../lib/user-fields';
import styles from './register.module.css';

const COPY_PUBLIC_LIST = gql`
  mutation CopyPublicList($sourceDocumentId: ID!, $sourceUsername: String!) {
    copyPublicList(sourceDocumentId: $sourceDocumentId, sourceUsername: $sourceUsername) {
      documentId
      name
    }
  }
`;

type RegisterMutationData = {
  register: {
    jwt: string | null;
    user: UserFields;
  };
};

type RegisterMutationVariables = {
  username: string;
  email: string;
  password: string;
};

const REGISTER_MUTATION = gql`
  mutation Register($username: String!, $email: String!, $password: String!) {
    register(input: { username: $username, email: $email, password: $password }) {
      jwt
      user {
        ...UserFields
      }
    }
  }
  ${USER_FIELDS_FRAGMENT}
`;

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,20}$/;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function RegisterRoute() {
  const { user, initialized, setUser } = useAppContext();
  const router = useRouter();
  const nextPath = getSafeNext(router.query);

  useRedirectIfAuthed(initialized, user, nextPath ?? '/my-list');

  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [registerMutation, { loading, error }] = useMutation<
    RegisterMutationData,
    RegisterMutationVariables
  >(REGISTER_MUTATION);
  const [copyPublicListMutation] = useMutation(COPY_PUBLIC_LIST);

  const isUsernameValid = USERNAME_PATTERN.test(formData.username);
  const isEmailValid = isValidEmail(formData.email);
  const isPasswordValid = formData.password.length >= 8;
  const isFormValid = isUsernameValid && isEmailValid && isPasswordValid;

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    const { username, email, password } = formData;
    const { data } = await registerMutation({
      variables: { username, email, password },
    });
    if (data?.register.user && !data.register.jwt) {
      setConfirmationEmail(email);
      return;
    }
    if (data?.register.user && data.register.jwt) {
      const jwt = data.register.jwt;
      Cookie.set('token', jwt, {
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      });

      const ref = router.query?.ref;
      const srcUsername = router.query?.srcUsername as string | undefined;
      const srcListId = router.query?.srcListId as string | undefined;

      if (ref === 'copy-list' && srcUsername && srcListId) {
        try {
          await copyPublicListMutation({
            variables: { sourceDocumentId: srcListId, sourceUsername: srcUsername },
            context: { headers: { Authorization: `Bearer ${jwt}` } },
          });
        } catch {
          // Copy failed; proceed to my-list anyway so the user can start fresh
        }
      }

      // Set the user only after the copy attempt: setting it earlier lets useRedirectIfAuthed
      // navigate away while the copy is still in flight, so the copied list could be
      // missing when My List first loads.
      setUser(data.register.user);
      router.push(nextPath ?? '/my-list');
    }
  };

  if (loading) return <Loader />;

  if (confirmationEmail) {
    return (
      <>
        <Head>
          <title>Check your email — London List</title>
          <meta name="robots" content="noindex" />
        </Head>
        <div className={styles.container}>
          <div role="status">
            <h1>Check your email</h1>
            <p>
              We&apos;ve sent a confirmation link to <strong>{confirmationEmail}</strong>. Open it to
              confirm your account, then log in.
            </p>
            <p className={styles.hint}>
              Can&apos;t find it? Check your spam folder.
            </p>
            <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}>
              Go to log in
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Create your free account — London List</title>
        <meta
          name="description"
          content="Sign up free and start building your London bucket list. Track places to visit, share lists with friends, and explore the city."
        />
        <link rel="canonical" href={`${SITE_URL}/register`} />
        <meta property="og:title" key="og:title" content="Create your free account — London List" />
        <meta
          property="og:description"
          key="og:description"
          content="Sign up free and start building your London bucket list. Track places to visit, share lists with friends, and explore the city."
        />
        <meta property="og:type" key="og:type" content="website" />
        <meta property="og:url" key="og:url" content={`${SITE_URL}/register`} />
        <meta property="og:image" key="og:image" content={buildOgImageUrl({ title: 'Create your free account' }, SITE_URL)} />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content="Create your free account — London List" />
        <meta
          name="twitter:description"
          key="twitter:description"
          content="Sign up free and start building your London bucket list. Track places to visit, share lists with friends, and explore the city."
        />
        <meta name="twitter:image" key="twitter:image" content={buildOgImageUrl({ title: 'Create your free account' }, SITE_URL)} />
      </Head>
      <div className={styles.container}>
      <div>
        <h1>Sign Up</h1>
        {router.query?.ref === 'copy-list' && router.query?.srcUsername && (
          <aside className={styles.copyListBanner} aria-label="Copy list context">
            <p className={styles.copyListBannerHeadline}>
              You&apos;re copying {router.query.srcUsername}&apos;s London list
            </p>
            <p className={styles.copyListBannerSub}>
              Sign up free and it&apos;ll be added to your account automatically.
            </p>
          </aside>
        )}
        <form onSubmit={handleRegister} className={styles.form}>
          <div className={styles.fieldGroup}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              name="username"
              placeholder="e.g. london_explorer"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className={styles.input}
              autoComplete="username"
              aria-describedby="username-hint"
            />
            <p id="username-hint" className={styles.hint}>3–20 characters: letters, numbers, underscores, hyphens.</p>
          </div>
          <div className={styles.fieldGroup}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className={styles.input}
              autoComplete="email"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className={styles.input}
              autoComplete="new-password"
            />
          </div>
          {error && <p className={styles.error} role="alert">Error: {error.message}</p>}
          <Button type="submit" disabled={!isFormValid}>
            Sign Up
          </Button>
          <p className={styles.consent}>
            By signing up you agree to our{' '}
            <Link href="/terms-of-service">Terms of Service</Link> and{' '}
            <Link href="/privacy-policy">Privacy Policy</Link>.
          </p>
        </form>
      </div>
      </div>
    </>
  );
}
