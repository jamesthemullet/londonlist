export function throwLimitError(message: string, code: string): never {
  const err = new Error(message) as Error & { extensions?: Record<string, unknown> };
  err.extensions = { code };
  throw err;
}
