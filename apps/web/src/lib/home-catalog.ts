import { fetchHomeCategories, fetchLiveProducts } from './api';

const latest = { sort: 'newest', limit: 8 };
const offerQuery = { sort: 'newest', limit: 4 };

export async function fetchHomeCatalog() {
  const [all, chador, manto, scarf, offers, categories] = await Promise.all([
    fetchLiveProducts(latest, [], 60),
    fetchLiveProducts({ ...latest, category: 'chador', includeDescendants: true }, [], 60),
    fetchLiveProducts({ ...latest, category: 'abaya-manteau', includeDescendants: true }, [], 60),
    fetchLiveProducts({ ...latest, category: 'scarves-and-shawls', includeDescendants: true }, [], 60),
    fetchLiveProducts({ ...offerQuery, specialOffer: true }, [], 60),
    fetchHomeCategories(),
  ]);
  return { latest: { all, chador, manto, scarf }, offers, categories };
}

export type HomeCatalog = Awaited<ReturnType<typeof fetchHomeCatalog>>;
