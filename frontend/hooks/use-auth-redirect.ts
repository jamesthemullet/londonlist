import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { useAppContext } from '../context/AppContext';

export function useRequireAuth(redirectTo: string): void {
  const { user, initialized } = useAppContext();
  const router = useRouter();

  useEffect(() => {
    if (initialized && !user) {
      router.push(redirectTo);
    }
  }, [initialized, user, router, redirectTo]);
}

export function useRedirectIfAuthed(redirectTo: string, skip = false): void {
  const { user, initialized } = useAppContext();
  const router = useRouter();

  useEffect(() => {
    if (initialized && user && !skip) {
      router.replace(redirectTo);
    }
  }, [initialized, user, skip, router, redirectTo]);
}
