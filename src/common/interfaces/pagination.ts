export interface PagingMeta {
  count: number;
  startIndex: number;
  endIndex: number;
  hasNextPage: boolean;
}

export interface PaginatedData<T> {
  pagingMeta: PagingMeta;
  data: T[];
}
