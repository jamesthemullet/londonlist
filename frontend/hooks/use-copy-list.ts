import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { getGraphQLErrorCode } from '../lib/graphql-error';
import { useAuthHeader } from './use-auth-header';

export type CopyState = 'idle' | 'copying' | 'done' | 'error' | 'limit_reached';

export type CopyItem = {
  osm_id: string;
  name: string;
  category?: string | null;
};

const CREATE_MY_LIST = gql`
  mutation CopyListHookCreateMyList($name: String!) {
    createMyList(name: $name) {
      documentId
      name
    }
  }
`;

const CREATE_LIST_ITEM = gql`
  mutation CopyListHookCreateListItem($osm_id: String!, $name: String!, $category: String, $list: ID) {
    createListItem(
      data: { osm_id: $osm_id, name: $name, category: $category, completed: false, list: $list }
    ) {
      documentId
    }
  }
`;

type Options = {
  onLimitReached?: () => void;
};

type UseCopyListResult = {
  copyState: CopyState;
  handleCopy: () => Promise<void>;
};

export function useCopyList(
  listName: string,
  items: CopyItem[],
  options?: Options,
): UseCopyListResult {
  const authHeader = useAuthHeader();
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [createMyList] = useMutation<{ createMyList: { documentId: string } }>(CREATE_MY_LIST);
  const [createListItem] = useMutation(CREATE_LIST_ITEM);

  async function handleCopy() {
    setCopyState('copying');
    try {
      const listResult = await createMyList({
        variables: { name: listName },
        context: { headers: authHeader },
      });
      const errCode = getGraphQLErrorCode(listResult);
      if (errCode === 'FREE_LIST_LIMIT_REACHED') {
        if (options?.onLimitReached) {
          setCopyState('idle');
          options.onLimitReached();
        } else {
          setCopyState('limit_reached');
        }
        return;
      }
      const newListId = listResult.data?.createMyList?.documentId;
      if (!newListId) {
        setCopyState('error');
        return;
      }
      for (const item of items) {
        const itemResult = await createListItem({
          variables: {
            osm_id: item.osm_id,
            name: item.name,
            category: item.category ?? null,
            list: newListId,
          },
          context: { headers: authHeader },
        });
        if (itemResult.error) {
          setCopyState('error');
          return;
        }
      }
      setCopyState('done');
    } catch {
      setCopyState('error');
    }
  }

  return { copyState, handleCopy };
}
