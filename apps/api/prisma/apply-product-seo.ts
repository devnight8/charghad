import { PrismaClient } from '@prisma/client';
import { productSeoContent } from './product-seo-content';

import 'dotenv/config';
import { databaseAdapter } from '../src/prisma/adapter';

const prisma = new PrismaClient({ adapter: databaseAdapter() });

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set before applying product SEO content.');
  }

  const updates = Object.entries(productSeoContent).map(([slug, content]) =>
    prisma.product.update({
      where: { slug },
      data: content,
      select: { id: true },
    }),
  );

  await prisma.$transaction(updates);
  console.log(`Applied SEO descriptions and metadata to ${updates.length} products.`);
}

main()
  .catch((error: unknown) => {
    console.error('Failed to apply product SEO content:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
