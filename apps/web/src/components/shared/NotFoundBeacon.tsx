'use client';

import { useEffect } from 'react';
import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

export function NotFoundBeacon() {
  useEffect(() => {
    try {
      const path = window.location.pathname;
      if (!path || path === '/') return;
      const key = `charghad_404_logged_${path}`;
      if (window.sessionStorage.getItem(key) === '1') return;
      window.sessionStorage.setItem(key, '1');

      void fetch(`${API_BASE}/seo/not-found`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path,
          referrer: document.referrer || undefined,
        }),
        keepalive: true,
      }).catch(() => {
        // Never disrupt user-facing 404 page
      });
    } catch {
      // Ignore storage or fetch errors
    }
  }, []);

  return null;
}
