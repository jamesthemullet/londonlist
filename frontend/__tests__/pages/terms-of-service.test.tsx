import { render, screen } from '@testing-library/react';
import TermsOfServicePage from '../../pages/terms-of-service';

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

describe('TermsOfServicePage', () => {
  it('renders the page heading', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/terms of service/i);
  });

  it('renders the last updated date', () => {
    render(<TermsOfServicePage />);
    expect(screen.getAllByText(/last updated/i).length).toBeGreaterThan(0);
  });

  it('renders the "The Service" section', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('heading', { name: /1\. the service/i })).toBeInTheDocument();
  });

  it('renders the "Your account" section', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('heading', { name: /2\. your account/i })).toBeInTheDocument();
  });

  it('renders the "Your content" section', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('heading', { name: /3\. your content/i })).toBeInTheDocument();
  });

  it('renders the "Subscriptions and payments" section', () => {
    render(<TermsOfServicePage />);
    expect(
      screen.getByRole('heading', { name: /4\. subscriptions and payments/i }),
    ).toBeInTheDocument();
  });

  it('renders the "Limitation of liability" section', () => {
    render(<TermsOfServicePage />);
    expect(
      screen.getByRole('heading', { name: /6\. limitation of liability/i }),
    ).toBeInTheDocument();
  });

  it('renders the "Governing law" section', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('heading', { name: /7\. governing law/i })).toBeInTheDocument();
  });

  it('renders the "Changes to these Terms" section', () => {
    render(<TermsOfServicePage />);
    expect(
      screen.getByRole('heading', { name: /8\. changes to these terms/i }),
    ).toBeInTheDocument();
  });

  it('renders the 14-day free trial mention', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByText(/14-day free trial/i)).toBeInTheDocument();
  });

  it('renders a link to Privacy Policy', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/privacy-policy',
    );
  });

  it('renders contact email link', () => {
    render(<TermsOfServicePage />);
    expect(screen.getByRole('link', { name: /hello@londonlist/i })).toBeInTheDocument();
  });
});
