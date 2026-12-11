import { throwLimitError } from './limit-error';

describe('throwLimitError', () => {
  it('throws an Error with the given message', () => {
    expect(() => throwLimitError('Free plan item limit reached', 'FREE_ITEM_LIMIT_REACHED')).toThrow(
      'Free plan item limit reached',
    );
  });

  it('sets extensions.code on the thrown error', () => {
    try {
      throwLimitError('Free plan limit reached', 'FREE_LIST_LIMIT_REACHED');
      throw new Error('expected throwLimitError to throw');
    } catch (err) {
      expect((err as Error & { extensions?: Record<string, unknown> }).extensions).toEqual({
        code: 'FREE_LIST_LIMIT_REACHED',
      });
    }
  });
});
