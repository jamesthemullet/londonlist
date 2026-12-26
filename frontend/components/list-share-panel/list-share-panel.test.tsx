import { fireEvent, render, screen } from '@testing-library/react';
import ListSharePanel from './list-share-panel';

const baseProps = {
  listName: 'Pubs',
  isPublic: true,
  onToggleVisibility: jest.fn(),
  shareUrl: 'https://example.com/list/jo/1',
  publicListUrl: 'https://example.com/list/jo/1',
  username: 'jo',
  copied: false,
  onCopyLink: jest.fn(),
  isPro: false,
  viewCount: 0,
  copyCount: 0,
};

describe('ListSharePanel', () => {
  it('shows a private message when the list is not public', () => {
    render(<ListSharePanel {...baseProps} isPublic={false} />);
    expect(screen.getByText(/Only you can see this list/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Public list URL')).not.toBeInTheDocument();
  });

  it('selects the URL on focus and copies on click', () => {
    const onCopyLink = jest.fn();
    render(<ListSharePanel {...baseProps} onCopyLink={onCopyLink} />);
    const input = screen.getByLabelText('Public list URL') as HTMLInputElement;
    const select = jest.spyOn(input, 'select');
    fireEvent.focus(input);
    expect(select).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Copy link to clipboard' }));
    expect(onCopyLink).toHaveBeenCalled();
  });

  it('shows copied state', () => {
    render(<ListSharePanel {...baseProps} copied />);
    expect(screen.getByRole('button', { name: 'Link copied' })).toHaveTextContent('Copied!');
  });

  it('shows an upgrade prompt and copy count for free users', () => {
    render(<ListSharePanel {...baseProps} copyCount={1} />);
    expect(screen.getByText(/person copied/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Upgrade to Pro' })).toHaveAttribute('href', '/pricing');
  });

  it('shows plural copy text for free users', () => {
    render(<ListSharePanel {...baseProps} copyCount={3} />);
    expect(screen.getByText(/people copied/)).toBeInTheDocument();
  });

  it('shows singular views and copies for Pro users', () => {
    const { container } = render(<ListSharePanel {...baseProps} isPro viewCount={1} copyCount={1} />);
    expect(container.querySelector('p')?.textContent).toBe('1 view · 1 copy');
  });

  it('falls back to zero views when counts are missing', () => {
    const { container } = render(
      <ListSharePanel {...baseProps} isPro viewCount={undefined as unknown as number} copyCount={undefined as unknown as number} />,
    );
    expect(container.querySelector('p')?.textContent).toBe('0 views');
  });

  it('hides the free copy count when missing', () => {
    render(<ListSharePanel {...baseProps} copyCount={undefined as unknown as number} />);
    expect(screen.queryByText(/copied/)).not.toBeInTheDocument();
  });

  it('pluralises Pro views and copies and omits copies when zero', () => {
    const { rerender } = render(<ListSharePanel {...baseProps} isPro viewCount={5} copyCount={2} />);
    expect(document.querySelector('p')?.textContent).toBe('5 views · 2 copies');
    rerender(<ListSharePanel {...baseProps} isPro viewCount={5} copyCount={0} />);
    expect(document.querySelector('p')?.textContent).toBe('5 views');
  });
});
