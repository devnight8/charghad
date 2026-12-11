import { HomeClient } from '@/components/home/HomeClient';
import { fetchMagazineArticles } from '@/lib/magazine-api';

export default async function HomePage() {
  const articles = await fetchMagazineArticles();
  return <HomeClient articles={articles.slice(0, 4)} />;
}
