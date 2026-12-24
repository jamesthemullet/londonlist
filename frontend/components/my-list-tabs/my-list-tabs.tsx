import type { RefObject } from 'react';
import styles from '../../pages/my-list.module.css';

type TabListItem = {
  documentId: string;
  name: string;
  itemCount: number;
};

type Props = {
  lists: TabListItem[];
  activeListId: string | null;
  onSelectList: (documentId: string) => void;
  isCreatingNew: boolean;
  newListName: string;
  onChangeNewListName: (value: string) => void;
  onSubmitNewList: () => void;
  onCancelNewList: () => void;
  newListInputRef: RefObject<HTMLInputElement | null>;
  isAtListLimit: boolean;
  onOpenNewList: () => void;
};

/** Tab bar for switching between a user's lists, plus the "+ New list" control. */
export default function MyListTabs({
  lists,
  activeListId,
  onSelectList,
  isCreatingNew,
  newListName,
  onChangeNewListName,
  onSubmitNewList,
  onCancelNewList,
  newListInputRef,
  isAtListLimit,
  onOpenNewList,
}: Props) {
  return (
    <div className={styles.tabs} role="tablist" aria-label="Your lists">
      {lists.map((list) => (
        <button
          key={list.documentId}
          id={`tab-${list.documentId}`}
          type="button"
          role="tab"
          aria-selected={list.documentId === activeListId}
          className={list.documentId === activeListId ? styles.tabActive : styles.tab}
          onClick={() => onSelectList(list.documentId)}
        >
          {list.name}
          <span className={styles.tabCount} aria-hidden="true">
            {list.itemCount ?? 0}
          </span>
        </button>
      ))}
      {isCreatingNew ? (
        <form
          className={styles.newListForm}
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitNewList();
          }}
          aria-label="Create new list"
        >
          <label htmlFor="new-list-name" className={styles.srOnly}>
            New list name
          </label>
          <input
            id="new-list-name"
            ref={newListInputRef}
            type="text"
            value={newListName}
            onChange={(e) => onChangeNewListName(e.target.value)}
            className={styles.newListInput}
            placeholder="List name"
            maxLength={80}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onCancelNewList();
            }}
          />
          <button type="submit" className={styles.buttonPrimary} disabled={!newListName.trim()}>
            Create
          </button>
          <button type="button" className={styles.button} onClick={onCancelNewList}>
            Cancel
          </button>
        </form>
      ) : isAtListLimit ? (
        <button
          type="button"
          className={styles.tabNew}
          onClick={onOpenNewList}
          aria-label="Upgrade to Pro to create more lists"
        >
          + New list (Pro)
        </button>
      ) : (
        <button type="button" className={styles.tabNew} onClick={onOpenNewList}>
          + New list
        </button>
      )}
    </div>
  );
}
