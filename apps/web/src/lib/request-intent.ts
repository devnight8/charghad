// Persist a random operation key until a definitive response. Never store an address or token.
export async function requestIntent(scope: string, inputs: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(inputs));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const slot = 'charghad:' + scope + ':' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const allocate = () => {
    const prior = localStorage.getItem(slot);
    if (prior) return prior;
    const key = crypto.randomUUID();
    localStorage.setItem(slot, key);
    return key;
  };
  const key = typeof navigator !== 'undefined' && navigator.locks
    ? await navigator.locks.request(slot, allocate)
    : allocate();
  return { key, finish() {
    try {
      if (localStorage.getItem(slot) === key) localStorage.removeItem(slot);
    } catch { /* Safe to replay the same request if storage becomes unavailable. */ }
  } };
}
