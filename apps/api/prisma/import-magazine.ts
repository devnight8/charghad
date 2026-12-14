import { PrismaClient } from '@prisma/client';
import { MAGAZINE_ARTICLES, articleSectionsToHtml } from '../../web/src/data/magazine';

import 'dotenv/config';
import { databaseAdapter } from '../src/prisma/adapter';

const prisma = new PrismaClient({ adapter: databaseAdapter() });
const importKey = 'magazine-articles-imported';

async function main() {
  const imported = await prisma.$transaction(async (tx) => {
    const marker = await tx.siteSetting.createMany({
      data: { key: importKey, value: true },
      skipDuplicates: true,
    });
    if (!marker.count) return null;

    const importedAt = Date.now();
    return tx.blogPost.createMany({
      data: MAGAZINE_ARTICLES.map((article, index) => ({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        content: articleSectionsToHtml(article.sections),
        coverImageUrl: article.coverImage,
        categoryName: article.category,
        isPublished: true,
        publishedAt: new Date(importedAt - index),
      })),
      skipDuplicates: true,
    });
  });
  console.log(imported ? `Imported ${imported.count} magazine articles.` : 'Magazine articles already imported.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
