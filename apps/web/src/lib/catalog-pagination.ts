export const SERVER_CATALOG_CHUNK_LIMIT = 96; // 8 UI pages of 12 items (divisible by 2 and 3 columns)

export interface ServerCatalogMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function computeServerCatalogPage(
  uiPage: number,
  perPage: number,
  chunkLimit = SERVER_CATALOG_CHUNK_LIMIT,
): { serverPage: number; sliceOffset: number } {
  const safeUiPage = Math.max(1, Math.floor(uiPage));
  const safePerPage = Math.max(1, Math.floor(perPage));
  const safeChunk = Math.max(safePerPage, Math.floor(chunkLimit));
  const globalStart = (safeUiPage - 1) * safePerPage;
  const serverPage = Math.floor(globalStart / safeChunk) + 1;
  const sliceOffset = globalStart % safeChunk;
  return { serverPage, sliceOffset };
}

export function sliceCatalogVisibleItems<T>(
  chunkItems: T[],
  uiPage: number,
  perPage: number,
  serverMeta: ServerCatalogMeta | null,
  chunkLimit = SERVER_CATALOG_CHUNK_LIMIT,
): {
  serverPaged: boolean;
  totalItems: number;
  totalPages: number;
  safeCurrentPage: number;
  visibleItems: T[];
} {
  const safePerPage = Math.max(1, Math.floor(perPage));
  const serverPaged = Boolean(
    serverMeta && serverMeta.total > chunkItems.length && serverMeta.limit >= safePerPage,
  );
  if (!serverPaged || !serverMeta) {
    const totalItems = chunkItems.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / safePerPage));
    const safeCurrentPage = Math.min(Math.max(1, Math.floor(uiPage)), totalPages);
    const start = (safeCurrentPage - 1) * safePerPage;
    return {
      serverPaged: false,
      totalItems,
      totalPages,
      safeCurrentPage,
      visibleItems: chunkItems.slice(start, start + safePerPage),
    };
  }

  const effectiveLimit = Math.max(safePerPage, serverMeta.limit || chunkLimit);
  const totalItems = Math.max(chunkItems.length, serverMeta.total);
  const totalPages = Math.max(1, Math.ceil(totalItems / safePerPage));
  const safeCurrentPage = Math.min(Math.max(1, Math.floor(uiPage)), totalPages);
  const { serverPage, sliceOffset } = computeServerCatalogPage(safeCurrentPage, safePerPage, effectiveLimit);
  const visibleItems =
    serverPage === serverMeta.page ? chunkItems.slice(sliceOffset, sliceOffset + safePerPage) : [];

  return {
    serverPaged: true,
    totalItems,
    totalPages,
    safeCurrentPage,
    visibleItems,
  };
}
