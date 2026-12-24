import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import DeleteListControl from '../components/delete-list-control/delete-list-control';
import ListHeaderControls from '../components/list-header-controls/list-header-controls';
import ListSharePanel from '../components/list-share-panel/list-share-panel';
import MyList from '../components/my-list/my-list';
import MyListTabs from '../components/my-list-tabs/my-list-tabs';
import PlaceSearch from '../components/search/place-search';
import UpgradeModal from '../components/upgrade-modal/upgrade-modal';
import CityInterestPrompt from '../components/city-interest-prompt/city-interest-prompt';
import WelcomeChecklist from '../components/welcome-checklist/welcome-checklist';
import { useAppContext } from '../context/AppContext';
import { useAuthHeader } from '../hooks/use-auth-header';
import { useRequireAuth } from '../hooks/use-auth-redirect';
import { usePlanLimits } from '../hooks/use-plan-limits';
import { getGraphQLErrorCode } from '../lib/graphql-error';
import { SITE_URL, buildListUrl } from '../lib/site';
import styles from './my-list.module.css';

type List = {
  documentId: string;
  name: string;
  description?: string | null;
  isPublic: boolean;
  viewCount: number;
  copyCount: number;
  itemCount: number;
  completedCount: number;
};

type MyListsData = {
  myLists: List[];
};

const LIST_FIELDS_FRAGMENT = gql`
  fragment ListFields on ListEntity {
    documentId
    name
    description
    isPublic
    viewCount
    copyCount
  }
`;

export const GET_MY_LISTS = gql`
  query GetMyLists {
    myLists {
      ...ListFields
      itemCount
      completedCount
    }
  }
  ${LIST_FIELDS_FRAGMENT}
`;

const CREATE_MY_LIST = gql`
  mutation CreateMyList($name: String!) {
    createMyList(name: $name) {
      ...ListFields
    }
  }
  ${LIST_FIELDS_FRAGMENT}
`;

const UPDATE_MY_LIST = gql`
  mutation UpdateMyList($documentId: ID!, $name: String, $isPublic: Boolean, $description: String) {
    updateMyList(documentId: $documentId, name: $name, isPublic: $isPublic, description: $description) {
      ...ListFields
    }
  }
  ${LIST_FIELDS_FRAGMENT}
`;

const DELETE_MY_LIST = gql`
  mutation DeleteMyList($documentId: ID!) {
    deleteMyList(documentId: $documentId)
  }
`;

function ProStatsCard({ lists, isPro }: { lists: List[]; isPro: boolean }) {
  const publicLists = lists.filter((l) => l.isPublic);
  const hasPublicLists = publicLists.length > 0;
  const totalItems = lists.reduce((sum, l) => sum + (l.itemCount ?? 0), 0);

  if (!isPro && !hasPublicLists) return null;
  if (isPro && !hasPublicLists && totalItems === 0) return null;

  if (!isPro) {
    const totalViews = publicLists.reduce((sum, l) => sum + (l.viewCount ?? 0), 0);

    if (totalViews > 0) {
      const listWord = publicLists.length === 1 ? 'list' : 'lists';
      const hasOrHave = publicLists.length === 1 ? 'has' : 'have';
      return (
        <aside className={styles.statsCard} aria-label="List analytics">
          <p className={styles.statsLockedText}>
            Your public {listWord} {hasOrHave} been viewed{' '}
            <strong>{totalViews.toLocaleString()}</strong>{' '}
            {totalViews === 1 ? 'time' : 'times'} in total.
          </p>
          <p className={styles.statsLockedText}>
            <Link href="/pricing" className={styles.statsUpgradeLink}>
              Upgrade to Pro
            </Link>{' '}
            to unlock per-list analytics and see your most-viewed list.
          </p>
        </aside>
      );
    }

    return (
      <aside className={styles.statsCard} aria-label="List analytics">
        <p className={styles.statsLockedText}>
          <Link href="/pricing" className={styles.statsUpgradeLink}>
            Upgrade to Pro to unlock list analytics
          </Link>
          {' '}and see how many times your lists have been viewed.
        </p>
      </aside>
    );
  }

  const totalCompleted = lists.reduce((sum, l) => sum + (l.completedCount ?? 0), 0);
  const completionRate = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;
  const totalViews = publicLists.reduce((sum, l) => sum + (l.viewCount ?? 0), 0);
  const totalCopies = publicLists.reduce((sum, l) => sum + (l.copyCount ?? 0), 0);
  const topList =
    publicLists.length > 1
      ? publicLists.reduce((best, l) =>
          (l.viewCount ?? 0) > (best.viewCount ?? 0) ? l : best,
        )
      : null;

  return (
    <aside className={styles.statsCard} aria-label="List analytics">
      <h2 className={styles.statsHeading}>Your stats</h2>
      <dl className={styles.statsList}>
        {totalItems > 0 && (
          <div className={styles.statItem}>
            <dt className={styles.statLabel}>Places saved</dt>
            <dd className={styles.statValue}>{totalItems.toLocaleString()}</dd>
          </div>
        )}
        {totalItems > 0 && (
          <div className={styles.statItem}>
            <dt className={styles.statLabel}>Completed</dt>
            <dd className={styles.statValue}>
              {totalCompleted.toLocaleString()}
              {' '}
              <span className={styles.statCount}>({completionRate}%)</span>
            </dd>
          </div>
        )}
        {hasPublicLists && (
          <div className={styles.statItem}>
            <dt className={styles.statLabel}>Total views</dt>
            <dd className={styles.statValue}>{totalViews.toLocaleString()}</dd>
          </div>
        )}
        {topList && (topList.viewCount ?? 0) > 0 && (
          <div className={styles.statItem}>
            <dt className={styles.statLabel}>Most viewed</dt>
            <dd className={styles.statValue}>
              {topList.name}
              {' '}
              <span className={styles.statCount}>
                ({topList.viewCount?.toLocaleString()} views)
              </span>
            </dd>
          </div>
        )}
        {totalCopies > 0 && (
          <div className={styles.statItem}>
            <dt className={styles.statLabel}>Times copied</dt>
            <dd className={styles.statValue}>{totalCopies.toLocaleString()}</dd>
          </div>
        )}
      </dl>
    </aside>
  );
}

export default function MyListPage() {
  const { user, initialized } = useAppContext();
  const authHeader = useAuthHeader();
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const hasAutoCreated = useRef(false);

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionValue, setDescriptionValue] = useState('');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [createListError, setCreateListError] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [checklistDismissed, setChecklistDismissed] = useState(false);

  const newListInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useRequireAuth(initialized, user, '/login?next=/my-list');

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem('onboarding-checklist-dismissed');
      if (dismissed === '1') setChecklistDismissed(true);
    } catch {
      // localStorage not available (private browsing, etc.)
    }
  }, []);

  const handleChecklistDismiss = () => {
    setChecklistDismissed(true);
    try {
      localStorage.setItem('onboarding-checklist-dismissed', '1');
    } catch {
      // localStorage not available
    }
  };

  const { freeListLimit, freeItemLimit } = usePlanLimits();

  const { data, loading: listsLoading } = useQuery<MyListsData>(GET_MY_LISTS, {
    context: { headers: authHeader },
    skip: !initialized || !user,
    fetchPolicy: 'network-only',
  });

  const [createList] = useMutation<{ createMyList: List }>(CREATE_MY_LIST, {
    context: { headers: authHeader },
    refetchQueries: [{ query: GET_MY_LISTS, context: { headers: authHeader } }],
    awaitRefetchQueries: true,
  });

  const [updateList] = useMutation(UPDATE_MY_LIST, {
    context: { headers: authHeader },
    refetchQueries: [{ query: GET_MY_LISTS, context: { headers: authHeader } }],
  });

  const [deleteList] = useMutation(DELETE_MY_LIST, {
    context: { headers: authHeader },
    refetchQueries: [{ query: GET_MY_LISTS, context: { headers: authHeader } }],
  });

  const lists = data?.myLists ?? [];

  useEffect(() => {
    if (!listsLoading && lists.length === 0 && initialized && user && !hasAutoCreated.current) {
      hasAutoCreated.current = true;
      createList({ variables: { name: 'My List' } }).then((result) => {
        const newList = result.data?.createMyList;
        if (newList) setActiveListId(newList.documentId);
      });
    }
  }, [listsLoading, lists.length, initialized, user, createList]);

  const resolvedActiveListId =
    activeListId && lists.some((l) => l.documentId === activeListId)
      ? activeListId
      : lists[0]?.documentId ?? null;

  useEffect(() => {
    if (isCreatingNew) newListInputRef.current?.focus();
  }, [isCreatingNew]);

  useEffect(() => {
    if (isRenaming) renameInputRef.current?.focus();
  }, [isRenaming]);

  const activeList = lists.find((l) => l.documentId === resolvedActiveListId) ?? null;
  const isAtListLimit = !user?.isPro && lists.length >= freeListLimit;
  const isNearListLimit = !user?.isPro && lists.length > 0 && lists.length === freeListLimit - 1;
  const activeItemCount = activeList?.itemCount ?? 0;

  const handleOpenNewList = () => {
    if (isAtListLimit) {
      setShowUpgradeModal(true);
      return;
    }
    setNewListName('');
    setIsCreatingNew(true);
    setIsRenaming(false);
    setIsConfirmingDelete(false);
    setCreateListError(null);
  };

  const handleCreateNewList = async () => {
    const name = newListName.trim();
    if (!name) return;
    setIsCreatingNew(false);
    setNewListName('');
    setCreateListError(null);
    try {
      const result = await createList({ variables: { name } });
      const errCode = getGraphQLErrorCode(result);
      if (errCode === 'FREE_LIST_LIMIT_REACHED') {
        setShowUpgradeModal(true);
      } else if (errCode || !result.data?.createMyList) {
        setCreateListError('Could not create list. Please try again.');
      } else {
        setActiveListId(result.data.createMyList.documentId);
      }
    } catch {
      setCreateListError('Could not create list. Please try again.');
    }
  };

  const handleCancelNewList = () => {
    setIsCreatingNew(false);
    setNewListName('');
  };

  const handleOpenRename = () => {
    if (!activeList) return;
    setRenameValue(activeList.name);
    setIsRenaming(true);
    setIsCreatingNew(false);
    setIsConfirmingDelete(false);
  };

  const handleSaveRename = async () => {
    const name = renameValue.trim();
    if (!name || name === activeList?.name) {
      setIsRenaming(false);
      return;
    }
    setIsRenaming(false);
    await updateList({ variables: { documentId: activeList?.documentId, name } });
  };

  const handleCancelRename = () => {
    setIsRenaming(false);
    setRenameValue('');
  };

  const handleOpenDescription = () => {
    if (!activeList) return;
    setDescriptionValue(activeList.description ?? '');
    setIsEditingDescription(true);
    setIsRenaming(false);
    setIsConfirmingDelete(false);
  };

  const handleSaveDescription = async () => {
    const description = descriptionValue.trim() || null;
    setIsEditingDescription(false);
    await updateList({ variables: { documentId: activeList?.documentId, description } });
  };

  const handleCancelDescription = () => {
    setIsEditingDescription(false);
    setDescriptionValue('');
  };

  const handleOpenDeleteConfirm = () => {
    setIsConfirmingDelete(true);
    setIsRenaming(false);
    setIsCreatingNew(false);
  };

  const handleConfirmDelete = async () => {
    if (!activeList) return;
    setIsConfirmingDelete(false);
    await deleteList({ variables: { documentId: activeList.documentId } });
  };

  const handleCancelDelete = () => {
    setIsConfirmingDelete(false);
  };

  const handleCopyLink = async () => {
    if (!activeList || !user) return;
    const url = buildListUrl(user.username, activeList.documentId, window.location.origin);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available in this context
    }
  };

  const handleToggleVisibility = async () => {
    if (!activeList) return;
    await updateList({
      variables: { documentId: activeList.documentId, isPublic: !activeList.isPublic },
    });
  };

  if (!initialized || !user) return null;

  const isPro = user.isPro ?? false;
  const publicListUrl = activeList
    ? buildListUrl(user.username, activeList.documentId)
    : '';
  const usagePips = Array.from({ length: freeListLimit }, (_, i) => i < lists.length);

  const listHeader = activeList && (
    <ListHeaderControls
      listName={activeList.name}
      description={activeList.description}
      isRenaming={isRenaming}
      renameValue={renameValue}
      onChangeRenameValue={setRenameValue}
      onSaveRename={handleSaveRename}
      onCancelRename={handleCancelRename}
      onOpenRename={handleOpenRename}
      renameInputRef={renameInputRef}
      isEditingDescription={isEditingDescription}
      descriptionValue={descriptionValue}
      onChangeDescriptionValue={setDescriptionValue}
      onSaveDescription={handleSaveDescription}
      onCancelDescription={handleCancelDescription}
      onOpenDescription={handleOpenDescription}
    />
  );

  const listSettings = activeList && (
    <>
      <ListSharePanel
        listName={activeList.name}
        isPublic={activeList.isPublic}
        onToggleVisibility={handleToggleVisibility}
        shareUrl={buildListUrl(
          user.username,
          activeList.documentId,
          typeof window !== 'undefined' ? window.location.origin : '',
        )}
        publicListUrl={publicListUrl}
        username={user.username}
        copied={copied}
        onCopyLink={handleCopyLink}
        isPro={isPro}
        viewCount={activeList.viewCount ?? 0}
        copyCount={activeList.copyCount ?? 0}
      />
      <DeleteListControl
        listName={activeList.name}
        canDelete={lists.length > 1}
        isConfirming={isConfirmingDelete}
        onOpenConfirm={handleOpenDeleteConfirm}
        onConfirmDelete={handleConfirmDelete}
        onCancelDelete={handleCancelDelete}
      />
    </>
  );

  return (
    <>
      <Head>
        <title>My Lists — London List</title>
        <meta name="description" content="Your London to-do lists" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className={styles.page}>
        <div className={styles.pageHeader}>
          <div className={styles.headingGroup}>
            <h1 className={styles.heading}>My Lists</h1>
            <Link href={`/profile/${user.username}`} className={styles.profileLink}>
              View your public profile &rarr;
            </Link>
          </div>
          {!isPro && (
            <section className={styles.usage} aria-label="List usage">
              <span className={styles.usageCount}>
                {lists.length}/{freeListLimit} lists used
              </span>
              <span className={styles.usagePips} aria-hidden="true">
                {usagePips.map((used, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: pips are positional and never reorder
                    key={i}
                    className={used ? styles.pipUsed : styles.pip}
                  />
                ))}
              </span>
              <Link href="/pricing" className={styles.inlineLink}>
                {lists.length >= freeListLimit ? 'Upgrade now' : 'Upgrade for unlimited'}
              </Link>
            </section>
          )}
        </div>

        {isNearListLimit && (
          <div className={styles.nearLimitBanner} role="status" aria-label="Approaching list limit">
            <span className={styles.nearLimitText}>
              You&rsquo;ve used {lists.length} of {freeListLimit} lists on the free plan — 1 slot remaining.{' '}
              <Link href="/pricing" className={styles.nearLimitLink}>
                Upgrade to Pro
              </Link>{' '}
              for unlimited lists.
            </span>
          </div>
        )}

        <MyListTabs
          lists={lists}
          activeListId={resolvedActiveListId}
          onSelectList={(documentId) => {
            setActiveListId(documentId);
            setIsRenaming(false);
            setIsEditingDescription(false);
            setIsConfirmingDelete(false);
          }}
          isCreatingNew={isCreatingNew}
          newListName={newListName}
          onChangeNewListName={setNewListName}
          onSubmitNewList={handleCreateNewList}
          onCancelNewList={handleCancelNewList}
          newListInputRef={newListInputRef}
          isAtListLimit={isAtListLimit}
          onOpenNewList={handleOpenNewList}
        />

        {createListError && (
          <p className={styles.createListError} role="alert">
            {createListError}
          </p>
        )}

        {activeList && (
          <div role="tabpanel" aria-labelledby={`tab-${resolvedActiveListId}`}>
            <MyList
              listId={activeList.documentId}
              listName={activeList.name}
              shareUrl={activeList.isPublic ? publicListUrl : undefined}
              isPro={isPro}
              header={listHeader}
              search={
                <PlaceSearch
                  label="Add a place"
                  listId={activeList.documentId}
                  itemCount={activeItemCount}
                  isPro={isPro}
                  freeItemLimit={freeItemLimit}
                  onLimitReached={() => setShowUpgradeModal(true)}
                />
              }
              sidebarTop={
                <>
                  {!checklistDismissed && (
                    <WelcomeChecklist
                      hasAddedPlace={lists.some((l) => l.itemCount > 0)}
                      hasPublicList={lists.some((l) => l.isPublic)}
                      hasMultipleLists={lists.length > 1}
                      isPro={isPro}
                      onDismiss={handleChecklistDismiss}
                    />
                  )}
                  <CityInterestPrompt />
                  <ProStatsCard lists={lists} isPro={isPro} />
                </>
              }
              sidebarBottom={listSettings}
            />
          </div>
        )}
      </div>
      <UpgradeModal isOpen={showUpgradeModal} onClose={() => setShowUpgradeModal(false)} />
    </>
  );
}
