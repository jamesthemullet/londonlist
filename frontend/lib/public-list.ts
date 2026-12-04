export type PublicList = {
  documentId: string;
  name: string;
  description?: string | null;
  username: string | null;
  itemCount: number;
  viewCount?: number;
  categories: string[];
  isFeatured?: boolean;
};
