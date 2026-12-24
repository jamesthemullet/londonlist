import styles from '../../pages/my-list.module.css';

type Props = {
  listName: string;
  canDelete: boolean;
  isConfirming: boolean;
  onOpenConfirm: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
};

/** Danger-zone delete control for the active list, with an inline confirmation step. */
export default function DeleteListControl({
  listName,
  canDelete,
  isConfirming,
  onOpenConfirm,
  onConfirmDelete,
  onCancelDelete,
}: Props) {
  return (
    <div className={styles.dangerZone}>
      {isConfirming ? (
        <div
          className={styles.deleteConfirm}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-heading"
        >
          <p id="delete-confirm-heading" className={styles.deleteConfirmText}>
            Delete &quot;{listName}&quot;? This cannot be undone.
          </p>
          <div className={styles.buttonGroup}>
            <button type="button" className={styles.buttonPrimary} onClick={onConfirmDelete}>
              Yes, delete
            </button>
            <button type="button" className={styles.button} onClick={onCancelDelete}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        canDelete && (
          <button type="button" className={styles.deleteLink} onClick={onOpenConfirm}>
            Delete this list
          </button>
        )
      )}
    </div>
  );
}
