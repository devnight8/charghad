import { fetchLiveProducts } from './api';

const latest = { sort: 'newest', limit: 4 };

export async function fetchHomeCatalog() {
  const [all, chador, manto, scarf, offers] = await Promise.all([
    fetchLiveProducts(latest, []),
    fetchLiveProducts({ ...latest, category: 'chador', includeDescendants: true }, []),
    fetchLiveProducts({ ...latest, category: 'abaya-manto', includeDescendants: true }, []),
    fetchLiveProducts({ ...latest, category: 'scarves-and-shawls', includeDescendants: true }, []),
    fetchLiveProducts({ ...latest, specialOffer: true }, []),
  ]);
  return { latest: { all, chador, manto, scarf }, offers };
}

export type HomeCatalog = Awaited<ReturnType<typeof fetchHomeCatalog>>;
