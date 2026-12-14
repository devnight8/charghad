/**
 * Charghad Hejab — WordPress / WooCommerce catalog and blog importer
 *
 * REST API mode imports products, variations, category hierarchy, attributes, and published posts.
 * Create a read-only WooCommerce REST API key before using it.
 *
 * Usage Mode 1 (WooCommerce REST API):
 *   $env:WP_URL="https://charghadhejab.com"
 *   $env:WP_CONSUMER_KEY="ck_xxxx"
 *   $env:WP_CONSUMER_SECRET="cs_xxxx"
 *   npm run db:import-wp
 *
 * CSV mode imports basic product data only.
 * Usage Mode 2 (WooCommerce CSV Export — Products -> Export in WordPress):
 *   npm run db:import-wp -- --csv "C:\path\to\wc-products.csv"
 */

import { readFileSync } from 'fs';
import {
  AttributeDisplayType,
  PrismaClient,
  ProductStatus,
  ProductType,
} from '@prisma/client';

import 'dotenv/config';
import { databaseAdapter } from '../src/prisma/adapter';

const prisma = new PrismaClient({ adapter: databaseAdapter() });

function parsePrice(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
  if (typeof val !== 'string') return 0;
  const cleaned = val.replace(/[^\d]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

function slugifySafe(input: string, fallbackPrefix: string): string {
  const decoded = decodeURIComponent(input || '').trim().toLowerCase();
  const normalized = decoded
    .replace(/\s+/g, '-')
    .replace(/[^\u0600-\u06FFa-z0-9\-_]/g, '');
  return normalized || `${fallbackPrefix}-${Date.now()}`;
}

async function ensureAttributeValue(attrName: string, valueLabel: string): Promise<string> {
  const isColor = attrName.includes('رنگ') || attrName.toLowerCase().includes('color');
  const attrSlug = getAttributeSlug(attrName);

  const attr = await prisma.attribute.upsert({
    where: { slug: attrSlug },
    update: {},
    create: {
      name: attrName,
      slug: attrSlug,
      displayType: isColor ? AttributeDisplayType.COLOR_SWATCH : AttributeDisplayType.PILL,
    },
  });

  const valSlug = slugifySafe(valueLabel, 'val');
  const attrVal = await prisma.attributeValue.upsert({
    where: { attributeId_slug: { attributeId: attr.id, slug: valSlug } },
    update: { label: valueLabel },
    create: { attributeId: attr.id, label: valueLabel, slug: valSlug },
  });

  return attrVal.id;
}

function getAttributeSlug(attrName: string): string {
  const isColor = attrName.includes('رنگ') || attrName.toLowerCase().includes('color');
  return attrName.includes('قد')
    ? 'length-type'
    : attrName.includes('قواره')
      ? 'dimension'
      : isColor
        ? 'color'
        : slugifySafe(attrName, 'attr');
}

async function importFromWooApi() {
  const baseUrl = (process.env.WP_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const key = process.env.WP_CONSUMER_KEY;
  const secret = process.env.WP_CONSUMER_SECRET;

  if (!key || !secret) {
    console.error(
      'Missing WP_CONSUMER_KEY / WP_CONSUMER_SECRET. Either set them or run with --csv <file>.',
    );
    process.exit(1);
  }

  const authHeader = `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;

  async function wcGet<T>(path: string): Promise<T> {
    const res = await fetch(`${baseUrl}/wp-json/wc/v3/${path}`, {
      headers: { Authorization: authHeader },
    });
    if (!res.ok) {
      throw new Error(`WooCommerce API ${res.status} on ${path}`);
    }
    return res.json() as Promise<T>;
  }

  async function wcGetAll<T>(path: string): Promise<T[]> {
    const records: T[] = [];
    for (let page = 1; ; page++) {
      const batch = await wcGet<T[]>(`${path}?per_page=100&page=${page}`);
      records.push(...batch);
      if (batch.length < 100) return records;
    }
  }

  async function wpGetAll<T>(path: string): Promise<T[]> {
    const records: T[] = [];
    for (let page = 1; ; page++) {
      const separator = path.includes('?') ? '&' : '?';
      const res = await fetch(
        `${baseUrl}/wp-json/wp/v2/${path}${separator}per_page=100&page=${page}&_embed=true`,
      );
      if (!res.ok) {
        throw new Error(`WordPress API ${res.status} on ${path} (page ${page})`);
      }
      const batch = (await res.json()) as T[];
      records.push(...batch);
      const totalPages = Number(res.headers.get('X-WP-TotalPages')) || 1;
      if (page >= totalPages) return records;
    }
  }

  // Import categories first so product and blog references can be resolved.
  console.log('1/5 Fetching WooCommerce categories...');
  const wooCategories = await wcGetAll<{
    id: number;
    name: string;
    slug: string;
    parent: number;
    menu_order?: number;
    image?: { src?: string };
    description?: string;
  }>('products/categories');
  const catIdByWpId = new Map<number, string>();

  for (const c of wooCategories) {
    const slug = slugifySafe(c.slug || c.name, `cat-${c.id}`);
    const rec = await prisma.category.upsert({
      where: { slug },
      update: {
        name: c.name,
        imageUrl: c.image?.src || undefined,
        description: c.description || null,
        wpTermId: c.id,
        sortOrder: c.menu_order ?? 0,
      },
      create: {
        name: c.name,
        slug,
        imageUrl: c.image?.src || null,
        description: c.description || null,
        wpTermId: c.id,
        sortOrder: c.menu_order ?? 0,
        isActive: true,
      },
    });
    catIdByWpId.set(c.id, rec.id);
  }
  for (const c of wooCategories) {
    const categoryId = catIdByWpId.get(c.id);
    if (categoryId) {
      await prisma.category.update({
        where: { id: categoryId },
        data: { parentId: catIdByWpId.get(c.parent) || null },
      });
    }
  }
  console.log(`Imported/updated ${catIdByWpId.size} categories and their parent links.`);

  // Import global attributes and terms, including values not currently used by variations.
  console.log('2/5 Fetching WooCommerce attributes...');
  const wooAttributes = await wcGetAll<{
    id: number;
    name: string;
    slug: string;
  }>('products/attributes');
  for (const attribute of wooAttributes) {
    const isColor =
      attribute.name.includes('رنگ') ||
      attribute.name.toLowerCase().includes('color');
    await prisma.attribute.upsert({
      where: { slug: getAttributeSlug(attribute.name) },
      update: { name: attribute.name },
      create: {
        name: attribute.name,
        slug: getAttributeSlug(attribute.name),
        displayType: isColor ? AttributeDisplayType.COLOR_SWATCH : AttributeDisplayType.PILL,
      },
    });

    const terms = await wcGetAll<{ name: string }>(
      `products/attributes/${attribute.id}/terms`,
    );
    for (const term of terms) {
      await ensureAttributeValue(attribute.name, term.name);
    }
  }
  console.log(`Imported/updated ${wooAttributes.length} global attributes.`);

  // Import products and their WooCommerce attribute specifications.
  console.log('3/5 Fetching WooCommerce products...');
  const wooProducts = await wcGetAll<{
    id: number;
    name: string;
    slug: string;
    sku?: string;
    type: string;
    status: string;
    short_description?: string;
    description?: string;
    regular_price?: string;
    sale_price?: string;
    price?: string;
    stock_quantity?: number | null;
    stock_status?: string;
    categories?: { id: number }[];
    attributes?: { name: string; options?: string[]; visible?: boolean }[];
    images?: { src: string; alt?: string }[];
  }>('products');
  let importedCount = 0;

  for (const wp of wooProducts) {
    const slug = slugifySafe(wp.slug || wp.name, `prod-${wp.id}`);
    const regular = parsePrice(wp.regular_price || wp.price);
    const sale = parsePrice(wp.sale_price);
    const basePrice = sale > 0 && sale < regular ? sale : regular;
    const compareAtPrice = sale > 0 && sale < regular ? regular : null;
    const discountPercent =
      compareAtPrice && basePrice > 0
        ? Math.round(((compareAtPrice - basePrice) / compareAtPrice) * 100)
        : null;
    const categories = (wp.categories || [])
      .map((c) => catIdByWpId.get(c.id))
      .filter((id): id is string => Boolean(id))
      .map((categoryId, idx) => ({ categoryId, isPrimary: idx === 0 }));
    const images = (wp.images || []).slice(0, 8).map((img, idx) => ({
      url: img.src,
      alt: img.alt || wp.name,
      sortOrder: idx,
      isPrimary: idx === 0,
    }));
    const specs = (wp.attributes || [])
      .filter((attribute) => attribute.visible !== false && attribute.options?.length)
      .map((attribute) => ({
        label: attribute.name,
        value: attribute.options!.join('، '),
      }));

    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        title: wp.name,
        shortDescription: wp.short_description || null,
        description: wp.description || null,
        specs,
        basePrice,
        compareAtPrice,
        discountPercent,
        totalStock: wp.stock_quantity ?? (wp.stock_status === 'instock' ? 5 : 0),
        status: wp.status === 'publish' ? ProductStatus.PUBLISHED : ProductStatus.DRAFT,
        wpPostId: wp.id,
        categories: { deleteMany: {}, create: categories },
        images: { deleteMany: {}, create: images },
      },
      create: {
        title: wp.name,
        slug,
        sku: wp.sku || `WP-${wp.id}`,
        shortDescription: wp.short_description || null,
        description: wp.description || null,
        specs,
        productType: wp.type === 'variable' ? ProductType.VARIABLE : ProductType.SIMPLE,
        status: wp.status === 'publish' ? ProductStatus.PUBLISHED : ProductStatus.DRAFT,
        basePrice,
        compareAtPrice,
        discountPercent,
        totalStock: wp.stock_quantity ?? (wp.stock_status === 'instock' ? 5 : 0),
        wpPostId: wp.id,
        categories: { create: categories },
        images: { create: images },
      },
    });

    if (wp.type === 'variable') {
      const variations = await wcGetAll<{
        id: number;
        sku?: string;
        price?: string;
        regular_price?: string;
        stock_quantity?: number | null;
        stock_status?: string;
        attributes?: { name: string; option: string }[];
      }>(`products/${wp.id}/variations`);

      let sumStock = 0;
      for (const v of variations) {
        const vSku = v.sku || `WP-${wp.id}-V${v.id}`;
        const vPrice = parsePrice(v.price || v.regular_price) || basePrice;
        const vStock = v.stock_quantity ?? (v.stock_status === 'instock' ? 3 : 0);
        sumStock += vStock;

        const attrValueIds = Array.from(
          new Set(
            await Promise.all(
              (v.attributes || [])
                .filter((attribute) => attribute.name && attribute.option)
                .map((attribute) => ensureAttributeValue(attribute.name, attribute.option)),
            ),
          ),
        );

        await prisma.productVariant.upsert({
          where: { sku: vSku },
          update: {
            price: vPrice,
            stock: vStock,
            attributes: {
              deleteMany: {},
              create: attrValueIds.map((attributeValueId) => ({ attributeValueId })),
            },
          },
          create: {
            productId: product.id,
            sku: vSku,
            price: vPrice,
            stock: vStock,
            attributes: {
              create: attrValueIds.map((attributeValueId) => ({ attributeValueId })),
            },
          },
        });
      }

      await prisma.product.update({
        where: { id: product.id },
        data: { totalStock: sumStock },
      });
    }

    importedCount++;
    if (importedCount % 25 === 0) {
      console.log(`Progress: ${importedCount} products imported...`);
    }
  }

  console.log(`4/5 Importing published WordPress posts...`);
  const posts = await wpGetAll<{
    id: number;
    date_gmt: string;
    slug: string;
    status: string;
    title: { rendered: string };
    excerpt: { rendered: string };
    content: { rendered: string };
    _embedded?: {
      'wp:featuredmedia'?: { source_url?: string }[];
      'wp:term'?: { taxonomy?: string; name?: string }[][];
    };
  }>('posts?status=publish');
  let importedPosts = 0;
  for (const post of posts) {
    const slug = slugifySafe(post.slug || post.title.rendered, `post-${post.id}`);
    const categoryName = (post._embedded?.['wp:term'] || [])
      .flat()
      .filter((term) => term.taxonomy === 'category')
      .map((term) => term.name)
      .join('، ');
    const publishedAt = post.date_gmt ? new Date(post.date_gmt) : null;
    const postData = {
      title: post.title.rendered,
      slug,
      excerpt: post.excerpt.rendered || null,
      content: post.content.rendered,
      coverImageUrl: post._embedded?.['wp:featuredmedia']?.[0]?.source_url || null,
      categoryName: categoryName || null,
      isPublished: post.status === 'publish',
      publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
      wpPostId: post.id,
    };
    const existing = await prisma.blogPost.findFirst({
      where: { OR: [{ wpPostId: post.id }, { slug }] },
      select: { id: true },
    });
    if (existing) {
      await prisma.blogPost.update({ where: { id: existing.id }, data: postData });
    } else {
      await prisma.blogPost.create({ data: postData });
    }
    importedPosts++;
  }

  console.log(
    `5/5 WordPress migration complete: ${importedCount} products, ${catIdByWpId.size} categories, ${wooAttributes.length} attributes, ${importedPosts} posts.`,
  );
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

async function importFromCsv(csvPath: string) {
  console.log(`Reading WooCommerce CSV export from: ${csvPath}`);
  const raw = readFileSync(csvPath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    console.error('CSV file has no product rows.');
    process.exit(1);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const col = (row: string[], names: string[]) => {
    for (const n of names) {
      const idx = headers.indexOf(n.toLowerCase());
      if (idx >= 0 && row[idx]) return row[idx];
    }
    return '';
  };

  let count = 0;
  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const title = col(row, ['name', 'نام']);
    if (!title) continue;

    const sku = col(row, ['sku', 'شناسه محصول']) || `CSV-${i}`;
    const regular = parsePrice(col(row, ['regular price', 'قیمت عادی']));
    const sale = parsePrice(col(row, ['sale price', 'قیمت فروش ویژه']));
    const basePrice = sale > 0 && sale < regular ? sale : regular;
    const stock = parsePrice(col(row, ['stock', 'موجودی'])) || 5;
    const imagesRaw = col(row, ['images', 'تصاویر']);
    const imageUrls = imagesRaw
      .split(',')
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http'));

    const slug = slugifySafe(title, `csv-${i}`);

    await prisma.product.upsert({
      where: { slug },
      update: { title, basePrice, totalStock: stock },
      create: {
        title,
        slug,
        sku,
        shortDescription: col(row, ['short description', 'توضیح کوتاه']) || null,
        description: col(row, ['description', 'توضیحات']) || null,
        basePrice,
        compareAtPrice: sale > 0 && sale < regular ? regular : null,
        totalStock: stock,
        status: ProductStatus.PUBLISHED,
        productType: ProductType.SIMPLE,
        images: {
          create: imageUrls.slice(0, 6).map((url, idx) => ({
            url,
            alt: title,
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
        },
      },
    });
    count++;
  }

  console.log(`CSV migration complete! Imported ${count} products into PostgreSQL.`);
}

async function main() {
  const csvIdx = process.argv.indexOf('--csv');
  if (csvIdx >= 0 && process.argv[csvIdx + 1]) {
    await importFromCsv(process.argv[csvIdx + 1]);
  } else {
    await importFromWooApi();
  }
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
