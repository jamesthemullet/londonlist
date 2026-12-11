import { useRouter } from 'next/router';
import { useEffect } from 'react';

export function useRequireAuth(initialized: boolean, user: unknown, redirectTo: string): void {
  const router = useRouter();

  useEffect(() => {
    if (initialized && !user) {
      router.push(redirectTo);
    }
  }, [initialized, user, router, redirectTo]);
}

export function useRedirectIfAuthed(
  initialized: boolean,
  user: unknown,
  redirectTo: string,
  guard = true,
): void {
  const router = useRouter();

  useEffect(() => {
    if (initialized && user && guard) {
      router.replace(redirectTo);
    }
  }, [initialized, user, guard, router, redirectTo]);
}
