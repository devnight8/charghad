'use client';

import { useEffect, useState } from 'react';
import { LogIn } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const PREVIEW_ENABLED = process.env.NEXT_PUBLIC_PREVIEW === 'true';

export function PreviewGitHubLink() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!PREVIEW_ENABLED) return;
    const request = new AbortController();
    void fetch(`${API_URL}/auth/preview-github/status`, { signal: request.signal })
      .then(async (response) => {
        if (response.ok && (await response.json()).enabled && !request.signal.aborted) setEnabled(true);
      })
      .catch(() => {});
    return () => request.abort();
  }, []);

  if (!PREVIEW_ENABLED || !enabled) return null;

  return (
    <a href={`${API_URL}/auth/preview-github/start`} className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800 hover:border-pink-200 hover:text-pink-700">
      <LogIn aria-hidden="true" className="h-4 w-4" />
      ورود کامل مدیر با GitHub
    </a>
  );
}
