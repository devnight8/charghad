import { V2HomeClient } from '@/components/v2/V2HomeClient';
import { fetchMagazineArticles } from '@/lib/magazine-api';

export default async function V2HomePage() {
  const articles = await fetchMagazineArticles();
  return <V2HomeClient articles={articles.slice(0, 4)} />;
}
