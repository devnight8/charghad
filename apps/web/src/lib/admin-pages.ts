// Never export a partial or shifting page set as a complete report.
export async function adminPages<T extends { id?: string; orderId?: string }>(
  endpoint: string, token: string, signal?: AbortSignal,
): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let expected: number | undefined;
  let summary: string | undefined;
  for (let page = 1; ; page++) {
    const response = await fetch(endpoint + (endpoint.includes('?') ? '&' : '?') + 'page=' + page + '&count=200', {
      signal, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Admin page unavailable');
    const data = await response.json();
    const snapshot = JSON.stringify(data.summary);
    if (data?.page !== page || !Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)
        || (page > 1 && (data.total !== expected || snapshot !== summary))) throw new Error('Page set changed');
    expected = data.total;
    summary = snapshot;
    for (const row of data.items as T[]) {
      const id = row.orderId || row.id;
      if (!id || seen.has(id)) throw new Error('Missing or duplicate row');
      seen.add(id);
      rows.push(row);
    }
    if (rows.length === expected) return rows;
    if (!data.items.length || rows.length > data.total || page >= data.totalPages) throw new Error('Incomplete page set');
  }
}
