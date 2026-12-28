import { render, screen } from '@testing-library/react';
import NotFoundPage from '../../pages/404';

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('NotFoundPage', () => {
  it('renders the heading and a link back home', () => {
    render(<NotFoundPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to London List' })).toHaveAttribute('href', '/');
  });
});
