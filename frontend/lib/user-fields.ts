import { gql } from '@apollo/client';

export type UserFields = {
  id: string;
  documentId: string;
  username: string;
  email: string;
  isPro: boolean;
};

export const USER_FIELDS_FRAGMENT = gql`
  fragment UserFields on UsersPermissionsMe {
    id
    documentId
    username
    email
    isPro
  }
`;
