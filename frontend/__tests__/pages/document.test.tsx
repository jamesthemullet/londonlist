import { render } from '@testing-library/react';
import { CloudflareBeacon } from '../../pages/_document';

describe('CloudflareBeacon', () => {
  it('renders nothing without a token', () => {
    const { container } = render(<CloudflareBeacon />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the beacon script with the token', () => {
    const { container } = render(<CloudflareBeacon token="abc123" />);
    const script = container.querySelector('script');
    expect(script).toHaveAttribute('src', 'https://static.cloudflareinsights.com/beacon.min.js');
    expect(script).toHaveAttribute('data-cf-beacon', JSON.stringify({ token: 'abc123' }));
  });
});
