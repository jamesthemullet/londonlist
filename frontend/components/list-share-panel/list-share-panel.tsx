import Link from 'next/link';
import ListVisibilityToggle from '../list-visibility-toggle/list-visibility-toggle';
import ShareButtons from '../share-buttons/share-buttons';
import styles from '../../pages/my-list.module.css';

type Props = {
  listName: string;
  isPublic: boolean;
  onToggleVisibility: () => void;
  shareUrl: string;
  publicListUrl: string;
  username: string;
  copied: boolean;
  onCopyLink: () => void;
  isPro: boolean;
  viewCount: number;
  copyCount: number;
};

/** Visibility toggle, share link/buttons and view/copy stats for the active list. */
export default function ListSharePanel({
  listName,
  isPublic,
  onToggleVisibility,
  shareUrl,
  publicListUrl,
  username,
  copied,
  onCopyLink,
  isPro,
  viewCount,
  copyCount,
}: Props) {
  return (
    <section className={styles.panel} aria-labelledby="visibility-heading">
      <h3 id="visibility-heading" className={styles.panelHeading}>
        Visibility
      </h3>
      <ListVisibilityToggle isPublic={isPublic} onToggle={onToggleVisibility} listName={listName} />
      {isPublic ? (
        <>
          <div className={styles.shareRow}>
            <input
              className={styles.shareUrl}
              readOnly
              value={shareUrl}
              aria-label="Public list URL"
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className={styles.copyButton}
              onClick={onCopyLink}
              aria-label={copied ? 'Link copied' : 'Copy link to clipboard'}
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
          <div className={styles.shareButtons}>
            <ShareButtons url={publicListUrl} title={`${listName} — ${username}'s London List`} showCopyLink={false} />
          </div>
          {isPro ? (
            <p className={styles.panelText}>
              <span className={styles.viewCountNumber}>{viewCount ?? 0}</span> {viewCount === 1 ? 'view' : 'views'}
              {(copyCount ?? 0) > 0 && (
                <>
                  {' · '}
                  <span className={styles.viewCountNumber}>{copyCount}</span> {copyCount === 1 ? 'copy' : 'copies'}
                </>
              )}
            </p>
          ) : (
            <>
              {(copyCount ?? 0) > 0 && (
                <p className={styles.panelText}>
                  <span className={styles.viewCountNumber}>{copyCount}</span>{' '}
                  {copyCount === 1 ? 'person copied' : 'people copied'} this list.
                </p>
              )}
              <p className={styles.panelText}>
                <Link href="/pricing" className={styles.inlineLink}>
                  Upgrade to Pro
                </Link>{' '}
                to see how many times your list has been viewed.
              </p>
            </>
          )}
        </>
      ) : (
        <p className={styles.panelText}>Only you can see this list. Make this list public to share it with others.</p>
      )}
    </section>
  );
}
