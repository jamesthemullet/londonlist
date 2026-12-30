export function requireUser(context: { state?: { user?: unknown } }) {
  const user = context.state?.user as { id: number } | undefined;
  if (!user) throw new Error('Forbidden access');
  return user;
}
