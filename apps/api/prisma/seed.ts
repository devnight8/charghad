import {
  PrismaClient,
  AttributeDisplayType,
  CouponType,
  ProductType,
  ProductStatus,
  UserRole,
} from '@prisma/client';
import { getPreviewAdminPassword, PREVIEW_ADMIN_PHONE } from '../src/auth/preview-admin';

const prisma = new PrismaClient();
const previewSeedKey = 'preview-catalog-initialized';

async function main() {
  const catalogOnly = process.env.SEED_CATALOG_ONLY === 'true';
  if (catalogOnly && getPreviewAdminPassword()) {
    await prisma.user.upsert({
      where: { phone: PREVIEW_ADMIN_PHONE },
      update: {},
      create: {
        phone: PREVIEW_ADMIN_PHONE,
        firstName: 'مدیر',
        lastName: 'نسخهٔ تستی',
        role: UserRole.ADMIN,
      },
    });
    console.log('Preview admin account initialized.');
  }
  if (catalogOnly && await prisma.siteSetting.findUnique({ where: { key: previewSeedKey } })) return;

  console.log('Seeding Charghad Hejab PostgreSQL database...');

  // 1. Seed Admin user (09162913501) + Default Coupon (CHARGHAD10)
  if (!catalogOnly) await prisma.user.upsert({
    where: { phone: '09162913501' },
    update: { role: UserRole.ADMIN, firstName: 'مدیر', lastName: 'چارقد' },
    create: {
      phone: '09162913501',
      firstName: 'مدیر',
      lastName: 'چارقد',
      role: UserRole.ADMIN,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'CHARGHAD10' },
    update: { value: 10, isActive: true },
    create: {
      code: 'CHARGHAD10',
      type: CouponType.PERCENT,
      value: 10,
      minOrderAmount: 500000,
      maxDiscount: 2000000,
      isActive: true,
    },
  });

  // 2. Seed 12 main categories from charghadhejab.com/home3
  const categoriesData = [
    { name: 'چادر', slug: 'chador', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/chador-1.webp', badgeText: 'بیش از ۱۲۰ مدل جدید', sortOrder: 1 },
    { name: 'شال و روسری', slug: 'scarves-and-shawls', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/scarves-and-shawls.webp', badgeText: 'بیش از ۱۸۰ مدل جدید', sortOrder: 2 },
    { name: 'مقنعه', slug: 'maghnaeh', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/maghnaeh.webp', badgeText: 'بیش از ۴۵ مدل جدید', sortOrder: 3 },
    { name: 'مانتو عبایی', slug: 'abaya-manto', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/abaya-manteau-1.webp', badgeText: 'بیش از ۹۰ مدل جدید', sortOrder: 4 },
    { name: 'محصولات حجاب', slug: 'hijab-products', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/hijab-products.webp', badgeText: 'بیش از ۷۰ مدل جدید', sortOrder: 5 },
    { name: 'اکسسوری حجاب', slug: 'hijab-accessories', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/hijab-accessories.webp', badgeText: 'بیش از ۶۰ مدل جدید', sortOrder: 6 },
    { name: 'عقد و عروسی', slug: 'wedding-chador', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/wedding.webp', badgeText: 'بیش از ۴۰ مدل جدید', sortOrder: 7 },
    { name: 'استایل حجاب', slug: 'hijab-style', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/women-style.webp', badgeText: 'ست‌های خاص و شیک', sortOrder: 8 },
    { name: 'کودک و نوجوان', slug: 'kids-hijab', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/kids-and-teens.webp', badgeText: 'مدل‌های دخترانه', sortOrder: 9 },
    { name: 'کیف و کفش', slug: 'bags-and-shoes', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/bags-and-shoes.webp', badgeText: 'ست‌های مجلسی و روزمره', sortOrder: 10 },
    { name: 'شلوار', slug: 'pants', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/pants.webp', badgeText: 'راحت و خوش‌دوخت', sortOrder: 11 },
    { name: 'محصولات فرهنگی', slug: 'cultural-products', imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/cultural-products.webp', badgeText: 'هدیه و محصولات ویژه', sortOrder: 12 },
  ];

  const catMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const rec = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, imageUrl: cat.imageUrl, badgeText: cat.badgeText, sortOrder: cat.sortOrder, isFeatured: true },
      create: { ...cat, isFeatured: true, isActive: true },
    });
    catMap[cat.slug] = rec.id;
  }

  // 3. Seed core attributes: قدبندی, رنگ, قواره
  const lengthAttr = await prisma.attribute.upsert({
    where: { slug: 'length-type' },
    update: {},
    create: { name: 'قدبندی', slug: 'length-type', displayType: AttributeDisplayType.PILL, sortOrder: 1 },
  });
  const colorAttr = await prisma.attribute.upsert({
    where: { slug: 'color' },
    update: {},
    create: { name: 'رنگ', slug: 'color', displayType: AttributeDisplayType.COLOR_SWATCH, sortOrder: 2 },
  });
  const dimensionAttr = await prisma.attribute.upsert({
    where: { slug: 'dimension' },
    update: {},
    create: { name: 'قواره', slug: 'dimension', displayType: AttributeDisplayType.PILL, sortOrder: 3 },
  });

  const valMap: Record<string, string> = {};
  for (const [idx, val] of ['150', '155', '160', '165', '170', '175'].entries()) {
    const rec = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: lengthAttr.id, slug: val } },
      update: {},
      create: { attributeId: lengthAttr.id, label: val, slug: val, sortOrder: idx + 1 },
    });
    valMap[`len:${val}`] = rec.id;
  }

  const sampleColors = [
    { label: 'مرجانی روشن', slug: 'coral', hexColor: '#e87a70' },
    { label: 'طلایی عسلی', slug: 'honey-gold', hexColor: '#d4a359' },
    { label: 'سرمه‌ای', slug: 'navy', hexColor: '#1d2d50' },
    { label: 'مشکی', slug: 'black', hexColor: '#111111' },
  ];
  for (const [idx, c] of sampleColors.entries()) {
    const rec = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: colorAttr.id, slug: c.slug } },
      update: { label: c.label, hexColor: c.hexColor },
      create: { attributeId: colorAttr.id, label: c.label, slug: c.slug, hexColor: c.hexColor, sortOrder: idx + 1 },
    });
    valMap[`col:${c.slug}`] = rec.id;
  }

  for (const [idx, dim] of [
    { slug: '120', label: '۱۲۰' },
    { slug: '140', label: '۱۴۰' },
  ].entries()) {
    const rec = await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: dimensionAttr.id, slug: dim.slug } },
      update: { label: dim.label },
      create: { attributeId: dimensionAttr.id, label: dim.label, slug: dim.slug, sortOrder: idx + 1 },
    });
    valMap[`dim:${dim.slug}`] = rec.id;
  }

  // 4. Seed Size Guide
  const sizeGuide = await prisma.sizeGuide.upsert({
    where: { id: 'default-chador-size-guide' },
    update: {},
    create: {
      id: 'default-chador-size-guide',
      title: 'راهنمای انتخاب سایز چادر و عبا',
      tableJson: [
        { height: '۱۵۰ تا ۱۵۵ سانتی‌متر', size: '150' },
        { height: '۱۵۶ تا ۱۶۰ سانتی‌متر', size: '155' },
        { height: '۱۶۱ تا ۱۶۵ سانتی‌متر', size: '160' },
        { height: '۱۶۶ تا ۱۷۰ سانتی‌متر', size: '165' },
        { height: '۱۷۱ تا ۱۷۵ سانتی‌متر', size: '170' },
        { height: 'بالای ۱۷۵ سانتی‌متر', size: '175' },
      ],
    },
  });

  // 5. Seed rich catalog products
  const productsSeed = [
    {
      title: 'عبا جده مدل لعیا',
      slug: 'laya-jeddah-abaya',
      sku: 'CHG-ABY-001',
      categorySlug: 'abaya-manto',
      basePrice: 14150000,
      compareAtPrice: 15800000,
      discountPercent: 10,
      isSpecialOffer: true,
      ratingAvg: 5.0,
      ratingCount: 14,
      shortDescription: 'عبای شیک و سبک جده مدل لعیا با دوخت مزونی، پارچه کرپ الیزه درجه یک و ریزش بی‌نظیر.',
      images: ['/images/products/laya-2.webp', '/images/products/laya-1.webp'],
      variants: [
        { sku: 'CHG-ABY-001-150', price: 14150000, stock: 5, attrs: ['len:150'] },
        { sku: 'CHG-ABY-001-155', price: 14150000, stock: 4, attrs: ['len:155'] },
        { sku: 'CHG-ABY-001-160', price: 14150000, stock: 0, attrs: ['len:160'] },
        { sku: 'CHG-ABY-001-170', price: 14500000, stock: 2, attrs: ['len:170'] },
      ],
    },
    {
      title: 'چادر جده مدل نازنین',
      slug: 'nazanin-jeddah-chador',
      sku: 'CHG-CHD-009',
      categorySlug: 'chador',
      basePrice: 10800000,
      isSpecialOffer: false,
      ratingAvg: 4.9,
      ratingCount: 10,
      shortDescription: 'چادر جده نازنین با حاشیه دالبر ظریف سرتاسری و گلدوزی شیک روی سرآستین.',
      images: ['/images/products/nazanin-3.webp', '/images/products/nazanin-2.webp', '/images/products/nazanin-1.webp'],
      variants: [
        { sku: 'CHG-CHD-009-150', price: 10800000, stock: 3, attrs: ['len:150'] },
        { sku: 'CHG-CHD-009-155', price: 10800000, stock: 4, attrs: ['len:155'] },
        { sku: 'CHG-CHD-009-160', price: 10800000, stock: 4, attrs: ['len:160'] },
      ],
    },
    {
      title: 'چادر جده نگین‌دار مجلسی',
      slug: 'negini-jeddah-chador',
      sku: 'CHG-CHD-010',
      categorySlug: 'chador',
      basePrice: 11400000,
      isSpecialOffer: false,
      ratingAvg: 5.0,
      ratingCount: 13,
      shortDescription: 'چادر جده مجلسی با مچ کشی نگین‌دوزی‌شده بسیار شیک و ایستایی عالی.',
      images: ['/images/products/hosna-negin-1.webp', '/images/products/negini-2.webp'],
      variants: [
        { sku: 'CHG-CHD-010-155', price: 11400000, stock: 4, attrs: ['len:155'] },
        { sku: 'CHG-CHD-010-160', price: 11400000, stock: 3, attrs: ['len:160'] },
        { sku: 'CHG-CHD-010-165', price: 11400000, stock: 2, attrs: ['len:165'] },
      ],
    },
    {
      title: 'چادر حسنی نگین‌دار',
      slug: 'hosna-negini-chador',
      sku: 'CHG-CHD-011',
      categorySlug: 'chador',
      basePrice: 9950000,
      isSpecialOffer: false,
      ratingAvg: 4.8,
      ratingCount: 6,
      shortDescription: 'مدل پرطرفدار حسنی با نوار نگین‌دوزی ظریف در لبه و سرآستین، سبک و خوش‌ریزش.',
      images: ['/images/products/hosna-negin-3.webp', '/images/products/hosna-negin-2.webp'],
      variants: [
        { sku: 'CHG-CHD-011-155', price: 9950000, stock: 2, attrs: ['len:155'] },
        { sku: 'CHG-CHD-011-160', price: 9950000, stock: 3, attrs: ['len:160'] },
        { sku: 'CHG-CHD-011-170', price: 9950000, stock: 2, attrs: ['len:170'] },
      ],
    },
    {
      title: 'چادر حسنی کرپ مات کره‌ای',
      slug: 'bahraini-matte-crepe-chador',
      sku: 'CHG-CHD-002',
      categorySlug: 'chador',
      basePrice: 9250000,
      compareAtPrice: 10200000,
      discountPercent: 9,
      isSpecialOffer: true,
      ratingAvg: 5.0,
      ratingCount: 21,
      shortDescription: 'چادر حسنی اصل با پارچه کرپ مات کره‌ای درجه یک، سبک و مشکی پرکلاغی.',
      images: ['/images/products/hosna-3.webp', '/images/products/hosna-2.webp'],
      variants: [
        { sku: 'CHG-CHD-002-155', price: 9250000, stock: 3, attrs: ['len:155'] },
        { sku: 'CHG-CHD-002-160', price: 9250000, stock: 5, attrs: ['len:160'] },
      ],
    },
    {
      title: 'روسری ابریشم ژاکارد',
      slug: 'jacquard-silk-scarf',
      sku: 'CHG-SCF-003',
      categorySlug: 'scarves-and-shawls',
      basePrice: 2800000,
      compareAtPrice: 3200000,
      discountPercent: 12,
      isSpecialOffer: true,
      ratingAvg: 4.9,
      ratingCount: 9,
      shortDescription: 'روسری ابریشم ژاکارد با ایستایی عالی، دور دست‌دوز و رنگ‌بندی خاص مجلسی.',
      images: ['https://charghadhejab.com/wp-content/uploads/2026/10/03-navy-scarf-nobg.webp'],
      variants: [
        { sku: 'CHG-SCF-003-CORAL-120', price: 2800000, stock: 3, attrs: ['col:coral', 'dim:120'] },
        { sku: 'CHG-SCF-003-GOLD-140', price: 2950000, stock: 3, attrs: ['col:honey-gold', 'dim:140'] },
        { sku: 'CHG-SCF-003-NAVY-140', price: 2950000, stock: 3, attrs: ['col:navy', 'dim:140'] },
      ],
    },
    {
      title: 'عبای مجلسی مچ جواهری احلام',
      slug: 'ahlam-jeweled-abaya',
      sku: 'CHG-ABY-004',
      categorySlug: 'abaya-manto',
      basePrice: 12900000,
      compareAtPrice: 14500000,
      discountPercent: 11,
      isSpecialOffer: true,
      ratingAvg: 5.0,
      ratingCount: 16,
      shortDescription: 'عبای مجلسی بسیار شیک با کار دست جواهردوزی روی سرآستین، دوخت اختصاصی چارقد.',
      images: ['/images/products/ahlam-3.webp', '/images/products/ahlam-2.webp'],
      variants: [
        { sku: 'CHG-ABY-004-155', price: 12900000, stock: 3, attrs: ['len:155'] },
        { sku: 'CHG-ABY-004-160', price: 12900000, stock: 3, attrs: ['len:160'] },
      ],
    },
    {
      title: 'عبا جده مدل رویا',
      slug: 'rose-barani-abaya',
      sku: 'CHG-ABY-005',
      categorySlug: 'abaya-manto',
      basePrice: 11800000,
      isSpecialOffer: false,
      ratingAvg: 4.9,
      ratingCount: 8,
      shortDescription: 'مدل خاص و پرطرفدار رویا با برش آزاد و ایستایی فوق‌العاده.',
      images: ['/images/products/roya-1.webp', '/images/products/roya-2.webp'],
      variants: [
        { sku: 'CHG-ABY-005-160', price: 11800000, stock: 4, attrs: ['len:160'] },
      ],
    },
    {
      title: 'چادر جده حوریا',
      slug: 'houria-jeddah-chador',
      sku: 'CHG-CHD-006',
      categorySlug: 'chador',
      basePrice: 8900000,
      compareAtPrice: 9800000,
      discountPercent: 9,
      isSpecialOffer: false,
      ratingAvg: 4.8,
      ratingCount: 12,
      shortDescription: 'چادر جده حوریا با مچ گشاد و راحت، مناسب استفاده روزمره و مجلسی.',
      images: ['/images/products/houria-2.webp', '/images/products/houria-1.webp'],
      variants: [
        { sku: 'CHG-CHD-006-155', price: 8900000, stock: 4, attrs: ['len:155'] },
        { sku: 'CHG-CHD-006-165', price: 8900000, stock: 3, attrs: ['len:165'] },
      ],
    },
    {
      title: 'چادر جده سحر مجلسی',
      slug: 'wedding-chador-pearl',
      sku: 'CHG-WED-008',
      categorySlug: 'wedding-chador',
      basePrice: 9800000,
      compareAtPrice: 11000000,
      discountPercent: 11,
      isSpecialOffer: false,
      ratingAvg: 5.0,
      ratingCount: 7,
      shortDescription: 'چادر جده سحر با آستین پیلی‌دار مجلسی و نگین‌دوزی ظریف روی مچ.',
      images: ['/images/products/sahar-2.webp', '/images/products/sahar-3.webp'],
      variants: [
        { sku: 'CHG-WED-008-160', price: 9800000, stock: 3, attrs: ['len:160'] },
        { sku: 'CHG-WED-008-165', price: 9800000, stock: 2, attrs: ['len:165'] },
      ],
    },
  ];

  for (const p of productsSeed) {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          title: p.title,
          basePrice: p.basePrice,
          compareAtPrice: p.compareAtPrice ?? null,
          discountPercent: p.discountPercent ?? null,
          totalStock,
          isSpecialOffer: p.isSpecialOffer,
          shortDescription: p.shortDescription,
        },
      });
      continue;
    }

    await prisma.product.create({
      data: {
        title: p.title,
        slug: p.slug,
        sku: p.sku,
        shortDescription: p.shortDescription,
        productType: ProductType.VARIABLE,
        status: ProductStatus.PUBLISHED,
        basePrice: p.basePrice,
        compareAtPrice: p.compareAtPrice ?? null,
        discountPercent: p.discountPercent ?? null,
        totalStock,
        isFeatured: true,
        isSpecialOffer: p.isSpecialOffer,
        ratingAvg: p.ratingAvg,
        ratingCount: p.ratingCount,
        sizeGuideId: sizeGuide.id,
        categories: catMap[p.categorySlug]
          ? { create: [{ categoryId: catMap[p.categorySlug], isPrimary: true }] }
          : undefined,
        images: {
          create: p.images.map((url, idx) => ({
            url,
            alt: p.title,
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
        },
        variants: {
          create: p.variants.map((v) => ({
            sku: v.sku,
            price: v.price,
            stock: v.stock,
            attributes: {
              create: v.attrs
                .map((key) => valMap[key])
                .filter(Boolean)
                .map((attributeValueId) => ({ attributeValueId })),
            },
          })),
        },
      },
    });
  }

  if (catalogOnly) {
    await prisma.siteSetting.upsert({
      where: { key: previewSeedKey },
      create: { key: previewSeedKey, value: true },
      update: {},
    });
  }
  console.log(`Seed completed! Total products seeded: ${productsSeed.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
