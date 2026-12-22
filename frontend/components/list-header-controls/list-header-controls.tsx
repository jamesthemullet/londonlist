import type { RefObject } from 'react';
import styles from '../../pages/my-list.module.css';

type Props = {
  listName: string;
  description: string | null | undefined;
  isRenaming: boolean;
  renameValue: string;
  onChangeRenameValue: (value: string) => void;
  onSaveRename: () => void;
  onCancelRename: () => void;
  onOpenRename: () => void;
  renameInputRef: RefObject<HTMLInputElement | null>;
  isEditingDescription: boolean;
  descriptionValue: string;
  onChangeDescriptionValue: (value: string) => void;
  onSaveDescription: () => void;
  onCancelDescription: () => void;
  onOpenDescription: () => void;
};

/** Rename and description editing controls shown above the active list. */
export default function ListHeaderControls({
  listName,
  description,
  isRenaming,
  renameValue,
  onChangeRenameValue,
  onSaveRename,
  onCancelRename,
  onOpenRename,
  renameInputRef,
  isEditingDescription,
  descriptionValue,
  onChangeDescriptionValue,
  onSaveDescription,
  onCancelDescription,
  onOpenDescription,
}: Props) {
  return (
    <div className={styles.listHeader}>
      <div className={styles.listHeaderRow}>
        <div className={styles.listTitleBlock}>
          {isRenaming ? (
            <form
              className={styles.inlineForm}
              onSubmit={(e) => {
                e.preventDefault();
                onSaveRename();
              }}
              aria-label={`Rename list "${listName}"`}
            >
              <label htmlFor="rename-list" className={styles.srOnly}>
                New name for &quot;{listName}&quot;
              </label>
              <input
                id="rename-list"
                ref={renameInputRef}
                type="text"
                value={renameValue}
                onChange={(e) => onChangeRenameValue(e.target.value)}
                className={styles.renameInput}
                maxLength={80}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onCancelRename();
                }}
              />
              <div className={styles.buttonGroup}>
                <button type="submit" className={styles.buttonPrimary} disabled={!renameValue.trim()}>
                  Save
                </button>
                <button type="button" className={styles.button} onClick={onCancelRename}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <h2 className={styles.listName}>{listName}</h2>
          )}

          {isEditingDescription ? (
            <form
              className={styles.descriptionForm}
              onSubmit={(e) => {
                e.preventDefault();
                onSaveDescription();
              }}
              aria-label="Edit list description"
            >
              <label htmlFor="list-description" className={styles.descriptionLabel}>
                Description{' '}
                <span className={styles.descriptionHint}>
                  ({300 - descriptionValue.length} characters remaining)
                </span>
              </label>
              <textarea
                id="list-description"
                value={descriptionValue}
                onChange={(e) => onChangeDescriptionValue(e.target.value)}
                className={styles.descriptionTextarea}
                placeholder="Tell visitors what this list is about…"
                maxLength={300}
                rows={3}
              />
              <div className={styles.buttonGroup}>
                <button type="submit" className={styles.buttonPrimary}>
                  Save description
                </button>
                <button type="button" className={styles.button} onClick={onCancelDescription}>
                  Cancel
                </button>
              </div>
            </form>
          ) : description ? (
            <p className={styles.description}>{description}</p>
          ) : (
            <p className={styles.descriptionEmpty}>No description yet.</p>
          )}
        </div>

        {!isRenaming && !isEditingDescription && (
          <div className={styles.buttonGroup}>
            <button type="button" className={styles.button} onClick={onOpenRename}>
              Rename
            </button>
            <button type="button" className={styles.button} onClick={onOpenDescription}>
              {description ? 'Edit description' : 'Add description'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
