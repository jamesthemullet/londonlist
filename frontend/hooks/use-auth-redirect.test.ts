import { renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { useRedirectIfAuthed, useRequireAuth } from './use-auth-redirect';

jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}));

const mockUseRouter = useRouter as jest.Mock;
const mockPush = jest.fn();
const mockReplace = jest.fn();

beforeEach(() => {
  mockUseRouter.mockReturnValue({ push: mockPush, replace: mockReplace });
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('useRequireAuth', () => {
  it('redirects when initialized and logged out', () => {
    renderHook(() => useRequireAuth(true, null, '/login'));
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('does not redirect while not yet initialized', () => {
    renderHook(() => useRequireAuth(false, null, '/login'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('does not redirect when logged in', () => {
    renderHook(() => useRequireAuth(true, { id: '1' }, '/login'));
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe('useRedirectIfAuthed', () => {
  it('redirects when initialized and logged in', () => {
    renderHook(() => useRedirectIfAuthed(true, { id: '1' }, '/my-list'));
    expect(mockReplace).toHaveBeenCalledWith('/my-list');
  });

  it('does not redirect while not yet initialized', () => {
    renderHook(() => useRedirectIfAuthed(false, { id: '1' }, '/my-list'));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when logged out', () => {
    renderHook(() => useRedirectIfAuthed(true, null, '/my-list'));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when guard is false', () => {
    renderHook(() => useRedirectIfAuthed(true, { id: '1' }, '/my-list', false));
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
