import { isOwnedBy, assertOwned } from './ownership';

describe('isOwnedBy', () => {
  it('returns true when the document user id matches', () => {
    expect(isOwnedBy({ user: { id: 1 } }, 1)).toBe(true);
  });

  it('returns false when the document user id does not match', () => {
    expect(isOwnedBy({ user: { id: 2 } }, 1)).toBe(false);
  });

  it('returns false when the document has no user', () => {
    expect(isOwnedBy({ user: null }, 1)).toBe(false);
  });

  it('returns false when the document itself is null', () => {
    expect(isOwnedBy(null, 1)).toBe(false);
  });
});

describe('assertOwned', () => {
  it('returns the document when owned by userId', () => {
    const doc = { user: { id: 1 } };
    expect(assertOwned(doc, 1)).toBe(doc);
  });

  it('throws Forbidden access when the document is null', () => {
    expect(() => assertOwned(null, 1)).toThrow('Forbidden access');
  });

  it('throws Forbidden access when the document is owned by someone else', () => {
    expect(() => assertOwned({ user: { id: 2 } }, 1)).toThrow('Forbidden access');
  });
});
