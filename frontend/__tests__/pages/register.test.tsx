import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMutation } from '@apollo/client/react';
import { useRouter } from 'next/router';
import Cookie from 'js-cookie';
import RegisterRoute from '../../pages/register';

jest.mock('@apollo/client', () => ({
  gql: (strings: TemplateStringsArray) => strings,
}));

jest.mock('@apollo/client/react', () => ({
  useMutation: jest.fn(),
}));

jest.mock('../../context/AppContext', () => ({
  useAppContext: jest.fn(),
}));

jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}));

jest.mock('js-cookie', () => ({
  __esModule: true,
  default: { set: jest.fn() },
}));

jest.mock('../../components/Loader', () => ({
  __esModule: true,
  default: () => <div data-testid="loader" />,
}));

import { useAppContext } from '../../context/AppContext';
const mockUseAppContext = useAppContext as jest.Mock;
const mockUseMutation = useMutation as jest.Mock;
const mockUseRouter = useRouter as jest.Mock;
const mockCookieSet = (Cookie as unknown as { set: jest.Mock }).set;

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockSetUser = jest.fn();

async function fillForm(username: string, email: string, password: string) {
  if (username) await userEvent.type(screen.getByLabelText('Username'), username);
  if (email) await userEvent.type(screen.getByLabelText('Email'), email);
  if (password) await userEvent.type(screen.getByLabelText('Password'), password);
}

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  mockSetUser.mockReset();
  mockCookieSet.mockReset();
  mockUseRouter.mockReturnValue({ push: mockPush, replace: mockReplace, query: {} });
  mockUseAppContext.mockReturnValue({ user: null, setUser: mockSetUser, initialized: true });
  mockUseMutation.mockReturnValue([jest.fn(), { loading: false, error: null }]);
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('RegisterRoute — rendering', () => {
  it('renders the Sign Up form heading as an h1', () => {
    render(<RegisterRoute />);
    expect(screen.getByRole('heading', { name: 'Sign Up', level: 1 })).toBeInTheDocument();
  });

  it('renders the username field', () => {
    render(<RegisterRoute />);
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
  });

  it('renders the email field', () => {
    render(<RegisterRoute />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('renders the password field', () => {
    render(<RegisterRoute />);
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('renders the Sign Up submit button', () => {
    render(<RegisterRoute />);
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeInTheDocument();
  });

  it('shows a username format hint', () => {
    render(<RegisterRoute />);
    expect(screen.getByText(/3.20 characters/i)).toBeInTheDocument();
  });

  it('links the username hint to the username input via aria-describedby', () => {
    render(<RegisterRoute />);
    const usernameInput = screen.getByLabelText('Username');
    expect(usernameInput).toHaveAttribute('aria-describedby', 'username-hint');
    expect(document.getElementById('username-hint')).toBeInTheDocument();
    expect(document.getElementById('username-hint')).toHaveTextContent(/3.20 characters/i);
  });

});

describe('RegisterRoute — form validation', () => {
  it('submit button is initially disabled when all fields are empty', () => {
    render(<RegisterRoute />);
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when only username is filled', async () => {
    render(<RegisterRoute />);
    await userEvent.type(screen.getByLabelText('Username'), 'londonexplorer');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when username is too short', async () => {
    render(<RegisterRoute />);
    await fillForm('ab', 'user@example.com', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when username has invalid characters', async () => {
    render(<RegisterRoute />);
    await fillForm('hello world', 'user@example.com', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when username is too long', async () => {
    render(<RegisterRoute />);
    await fillForm('a'.repeat(21), 'user@example.com', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when email is invalid', async () => {
    render(<RegisterRoute />);
    await fillForm('londonexplorer', 'notanemail', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is disabled when password is too short', async () => {
    render(<RegisterRoute />);
    await fillForm('londonexplorer', 'user@example.com', 'short');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeDisabled();
  });

  it('submit button is enabled when all fields are valid', async () => {
    render(<RegisterRoute />);
    await fillForm('londonexplorer', 'user@example.com', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeEnabled();
  });

  it('accepts usernames with underscores and hyphens', async () => {
    render(<RegisterRoute />);
    await fillForm('london_explorer-99', 'user@example.com', 'password123');
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeEnabled();
  });
});

describe('RegisterRoute — loading state', () => {
  it('renders the Loader while the mutation is in flight', () => {
    mockUseMutation.mockReturnValue([jest.fn(), { loading: true, error: null }]);
    render(<RegisterRoute />);
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('does not render the form while loading', () => {
    mockUseMutation.mockReturnValue([jest.fn(), { loading: true, error: null }]);
    render(<RegisterRoute />);
    expect(screen.queryByRole('heading', { name: 'Sign Up' })).not.toBeInTheDocument();
  });
});

describe('RegisterRoute — error state', () => {
  it('displays an error message when the mutation returns an error', () => {
    mockUseMutation.mockReturnValue([
      jest.fn(),
      { loading: false, error: { message: 'Email already taken' } },
    ]);
    render(<RegisterRoute />);
    expect(screen.getByText('Error: Email already taken')).toBeInTheDocument();
  });
});

describe('RegisterRoute — successful registration', () => {
  it('calls setUser and redirects to /my-list after successful registration', async () => {
    const fakeUser = {
      id: '1',
      documentId: 'doc-1',
      username: 'londonexplorer',
      email: 'bob@test.com',
      isPro: false,
    };
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockSetUser).toHaveBeenCalledWith(fakeUser);
      expect(mockPush).toHaveBeenCalledWith('/my-list');
    });
  });

  it('calls the mutation with the chosen username, not the email address', async () => {
    const fakeUser = {
      id: '1',
      documentId: 'doc-1',
      username: 'londonexplorer',
      email: 'bob@test.com',
      isPro: false,
    };
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        variables: { username: 'londonexplorer', email: 'bob@test.com', password: 'password123' },
      });
    });
  });

  it('stores the JWT in a cookie after successful registration', async () => {
    const fakeUser = {
      id: '1',
      documentId: 'doc-1',
      username: 'londonexplorer',
      email: 'bob@test.com',
      isPro: false,
    };
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockCookieSet).toHaveBeenCalledWith('token', 'reg-jwt', expect.any(Object));
    });
  });

  it('does not call the mutation when the form is submitted while invalid', async () => {
    const mockRegister = jest.fn();
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    const { container } = render(<RegisterRoute />);

    // leave the form empty/invalid and submit the <form> directly, bypassing
    // the disabled Sign Up button
    const form = container.querySelector('form');
    if (!form) throw new Error('form not found');
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  it('does not set the user or redirect when the mutation resolves without a user', async () => {
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: null } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalled();
    });
    expect(mockSetUser).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockCookieSet).not.toHaveBeenCalled();
  });
});

describe('RegisterRoute — already logged-in redirect', () => {
  it('redirects to /my-list when user is already logged in and auth is initialised', async () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', username: 'alice' },
      initialized: true,
      setUser: mockSetUser,
    });
    render(<RegisterRoute />);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/my-list');
    });
  });

  it('does not redirect when initialized is false', () => {
    mockUseAppContext.mockReturnValue({
      user: { id: '1', username: 'alice' },
      initialized: false,
      setUser: mockSetUser,
    });
    render(<RegisterRoute />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when user is null', () => {
    render(<RegisterRoute />);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe('RegisterRoute — copy-list banner', () => {
  it('shows a contextual banner when ref=copy-list and srcUsername are in query params', () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { ref: 'copy-list', srcUsername: 'alice', srcListId: 'list-abc' },
    });
    render(<RegisterRoute />);
    expect(screen.getByText(/You're copying alice's London list/i)).toBeInTheDocument();
    expect(screen.getByText(/Sign up free and it'll be added to your account automatically/i)).toBeInTheDocument();
  });

  it('does not show the banner when ref is absent', () => {
    render(<RegisterRoute />);
    expect(screen.queryByText(/You're copying/i)).not.toBeInTheDocument();
  });

  it('does not show the banner when ref is not copy-list', () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { ref: 'profile' },
    });
    render(<RegisterRoute />);
    expect(screen.queryByText(/You're copying/i)).not.toBeInTheDocument();
  });

  it('does not show the banner when srcUsername is absent even if ref is copy-list', () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { ref: 'copy-list' },
    });
    render(<RegisterRoute />);
    expect(screen.queryByText(/You're copying/i)).not.toBeInTheDocument();
  });
});

describe('RegisterRoute — copy-list flow', () => {
  const fakeUser = {
    id: '1',
    documentId: 'doc-1',
    username: 'londonexplorer',
    email: 'bob@test.com',
    isPro: false,
  };

  it('calls copyPublicList mutation when ref=copy-list params are present', async () => {
    const mockMutationFn = jest.fn()
      .mockResolvedValueOnce({ data: { register: { jwt: 'reg-jwt', user: fakeUser } } })
      .mockResolvedValueOnce({ data: {} });

    mockUseMutation.mockReturnValue([mockMutationFn, { loading: false, error: null }]);

    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { ref: 'copy-list', srcUsername: 'alice', srcListId: 'list-abc' },
    });

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockMutationFn).toHaveBeenCalledWith({
        variables: { sourceDocumentId: 'list-abc', sourceUsername: 'alice' },
        context: { headers: { Authorization: 'Bearer reg-jwt' } },
      });
    });
  });

  it('still redirects to /my-list if the copy mutation fails', async () => {
    const mockMutationFn = jest.fn()
      .mockResolvedValueOnce({ data: { register: { jwt: 'reg-jwt', user: fakeUser } } })
      .mockRejectedValueOnce(new Error('List is private'));

    mockUseMutation.mockReturnValue([mockMutationFn, { loading: false, error: null }]);

    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { ref: 'copy-list', srcUsername: 'alice', srcListId: 'list-abc' },
    });

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/my-list');
    });
  });

  it('does not call copyPublicList when ref is not copy-list', async () => {
    const mockMutationFn = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });

    mockUseMutation.mockReturnValue([mockMutationFn, { loading: false, error: null }]);

    render(<RegisterRoute />);

    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/my-list');
    });
    expect(mockMutationFn).toHaveBeenCalledTimes(1);
    expect(mockMutationFn).toHaveBeenCalledWith({
      variables: { username: 'londonexplorer', email: 'bob@test.com', password: 'password123' },
    });
  });
});

describe('RegisterRoute — ?next= redirect', () => {
  const fakeUser = {
    id: '1',
    documentId: 'doc-1',
    username: 'londonexplorer',
    email: 'bob@test.com',
    isPro: false,
  };

  it('redirects to ?next= path after successful registration', async () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { next: '/pricing' },
    });
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);
    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/pricing');
    });
  });

  it('falls back to /my-list when ?next= is an absolute URL', async () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { next: 'https://evil.com' },
    });
    const mockRegister = jest.fn().mockResolvedValue({
      data: { register: { jwt: 'reg-jwt', user: fakeUser } },
    });
    mockUseMutation.mockReturnValue([mockRegister, { loading: false, error: null }]);

    render(<RegisterRoute />);
    await fillForm('londonexplorer', 'bob@test.com', 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/my-list');
    });
  });

  it('redirects to ?next= path when already logged in', async () => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      query: { next: '/account' },
    });
    mockUseAppContext.mockReturnValue({
      user: { id: '1', username: 'alice' },
      initialized: true,
      setUser: mockSetUser,
    });

    render(<RegisterRoute />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/account');
    });
  });
});

describe('RegisterRoute — email confirmation', () => {
  it('shows a check-your-email message when no jwt is returned', async () => {
    const registerFn = jest.fn().mockResolvedValue({
      data: { register: { jwt: null, user: { id: '1', username: 'bob' } } },
    });
    mockUseMutation.mockReturnValue([registerFn, { loading: false, error: null }]);
    render(<RegisterRoute />);
    await fillForm('bob_smith', 'bob@example.com', 'password123');
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('bob@example.com')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to log in' })).toHaveAttribute('href', '/login');
    expect(mockCookieSet).not.toHaveBeenCalled();
    expect(mockSetUser).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('preserves a safe next path on the log in link', async () => {
    mockUseRouter.mockReturnValue({ push: mockPush, replace: mockReplace, query: { next: '/pricing' } });
    const registerFn = jest.fn().mockResolvedValue({
      data: { register: { jwt: null, user: { id: '1', username: 'bob' } } },
    });
    mockUseMutation.mockReturnValue([registerFn, { loading: false, error: null }]);
    render(<RegisterRoute />);
    await fillForm('bob_smith', 'bob@example.com', 'password123');
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
    expect(await screen.findByRole('link', { name: 'Go to log in' })).toHaveAttribute(
      'href',
      '/login?next=%2Fpricing',
    );
  });
});
