export function isOwnedBy(doc: unknown, userId: number): boolean {
  return ((doc as { user?: { id: number } | null } | null)?.user?.id) === userId;
}

/**
 * Returns doc if it exists and is owned by userId, otherwise throws the same
 * "Forbidden access" error the resolvers use to hide ownership/existence from callers.
 */
export function assertOwned<T>(doc: T | null | undefined, userId: number): T {
  if (!doc || !isOwnedBy(doc, userId)) {
    throw new Error('Forbidden access');
  }
  return doc;
}
