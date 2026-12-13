import { render, screen } from '@testing-library/react';
import PrivacyPolicyPage from '../../pages/privacy-policy';

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

jest.mock('../../lib/og-image', () => ({
  buildOgImageUrl: jest.fn(() => 'https://example.com/og.png'),
}));

jest.mock('../../lib/site', () => ({
  SITE_URL: 'https://londonlist.vercel.app',
}));

describe('PrivacyPolicyPage', () => {
  it('renders the page heading', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/privacy policy/i);
  });

  it('renders the last updated date', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getAllByText(/last updated/i).length).toBeGreaterThan(0);
  });

  it('renders the "What data we collect" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /what data we collect/i })).toBeInTheDocument();
  });

  it('renders the "How we use your data" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /how we use your data/i })).toBeInTheDocument();
  });

  it('renders the "Who we share data with" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /who we share data with/i })).toBeInTheDocument();
  });

  it('renders the "Your rights" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /your rights/i })).toBeInTheDocument();
  });

  it('renders the "Cookies" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /^cookies$/i })).toBeInTheDocument();
  });

  it('renders the "Changes to this policy" section', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('heading', { name: /changes to this policy/i })).toBeInTheDocument();
  });

  it('renders a link to the ICO', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('link', { name: /information commissioner/i })).toBeInTheDocument();
  });

  it('renders a link to Stripe privacy policy', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('link', { name: /stripe\.com\/gb\/privacy/i })).toBeInTheDocument();
  });

  it('renders a link to Terms of Service', () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole('link', { name: /terms of service/i })).toHaveAttribute(
      'href',
      '/terms-of-service',
    );
  });

  it('renders contact email link', () => {
    render(<PrivacyPolicyPage />);
    const emailLinks = screen.getAllByRole('link', { name: /hello@londonlist/i });
    expect(emailLinks.length).toBeGreaterThan(0);
  });
});
