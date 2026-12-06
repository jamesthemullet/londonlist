import { renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { useAppContext } from '../context/AppContext';
import { useRedirectIfAuthed, useRequireAuth } from './use-auth-redirect';

jest.mock('../context/AppContext', () => ({
  useAppContext: jest.fn(),
}));

jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}));

const mockUseAppContext = useAppContext as jest.Mock;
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
  it('redirects once initialized with no user', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: true });
    renderHook(() => useRequireAuth('/login?next=/account'));
    expect(mockPush).toHaveBeenCalledWith('/login?next=/account');
  });

  it('does not redirect before initialization', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: false });
    renderHook(() => useRequireAuth('/login'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('does not redirect once initialized with a user', () => {
    mockUseAppContext.mockReturnValue({ user: { id: '1' }, initialized: true });
    renderHook(() => useRequireAuth('/login'));
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe('useRedirectIfAuthed', () => {
  it('redirects once initialized with a user', () => {
    mockUseAppContext.mockReturnValue({ user: { id: '1' }, initialized: true });
    renderHook(() => useRedirectIfAuthed('/my-list'));
    expect(mockReplace).toHaveBeenCalledWith('/my-list');
  });

  it('does not redirect before initialization', () => {
    mockUseAppContext.mockReturnValue({ user: { id: '1' }, initialized: false });
    renderHook(() => useRedirectIfAuthed('/my-list'));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when there is no user', () => {
    mockUseAppContext.mockReturnValue({ user: null, initialized: true });
    renderHook(() => useRedirectIfAuthed('/my-list'));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when skip is true', () => {
    mockUseAppContext.mockReturnValue({ user: { id: '1' }, initialized: true });
    renderHook(() => useRedirectIfAuthed('/my-list', true));
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
