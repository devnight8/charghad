import { PrismaClient, AttributeDisplayType, ProductType, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Charghad Hejab database...');

  // 1. Seed 12 main categories from charghadhejab.com/home3
  const categoriesData = [
    { name: 'چادر', slug: 'chador', badgeText: 'بیش از ۱۲۰ مدل جدید', sortOrder: 1 },
    { name: 'شال و روسری', slug: 'scarves-and-shawls', badgeText: 'بیش از ۱۸۰ مدل جدید', sortOrder: 2 },
    { name: 'مقنعه', slug: 'maghnaeh', badgeText: 'بیش از ۴۵ مدل جدید', sortOrder: 3 },
    { name: 'مانتو عبایی', slug: 'abaya-manto', badgeText: 'بیش از ۹۰ مدل جدید', sortOrder: 4 },
    { name: 'محصولات حجاب', slug: 'hijab-products', badgeText: 'بیش از ۷۰ مدل جدید', sortOrder: 5 },
    { name: 'اکسسوری حجاب', slug: 'hijab-accessories', badgeText: 'بیش از ۶۰ مدل جدید', sortOrder: 6 },
    { name: 'عقد و عروسی', slug: 'wedding-chador', badgeText: 'بیش از ۴۰ مدل جدید', sortOrder: 7 },
    { name: 'استایل حجاب', slug: 'hijab-style', badgeText: 'ست‌های خاص و شیک', sortOrder: 8 },
    { name: 'کودک و نوجوان', slug: 'kids-hijab', badgeText: 'مدل‌های دخترانه', sortOrder: 9 },
    { name: 'کیف و کفش', slug: 'bags-and-shoes', badgeText: 'ست‌های مجلسی و روزمره', sortOrder: 10 },
    { name: 'شلوار', slug: 'pants', badgeText: 'راحت و خوش‌دوخت', sortOrder: 11 },
    { name: 'محصولات فرهنگی', slug: 'cultural-products', badgeText: 'هدیه و محصولات ویژه', sortOrder: 12 },
  ];

  for (const cat of categoriesData) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, badgeText: cat.badgeText, sortOrder: cat.sortOrder, isFeatured: true },
      create: { ...cat, isFeatured: true, isActive: true },
    });
  }

  // 2. Seed core attributes: قدبندی, رنگ, قواره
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

  for (const [idx, val] of ['150', '155', '160', '165', '170', '175'].entries()) {
    await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: lengthAttr.id, slug: val } },
      update: {},
      create: { attributeId: lengthAttr.id, label: val, slug: val, sortOrder: idx + 1 },
    });
  }

  const sampleColors = [
    { label: 'مشکی', slug: 'black', hexColor: '#111111' },
    { label: 'کرم نود', slug: 'nude-cream', hexColor: '#e6d3c3' },
    { label: 'سرخابی چارقد', slug: 'magenta', hexColor: '#e4097f' },
    { label: 'سرمه‌ای', slug: 'navy', hexColor: '#1d2d50' },
  ];
  for (const [idx, c] of sampleColors.entries()) {
    await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: colorAttr.id, slug: c.slug } },
      update: {},
      create: { attributeId: colorAttr.id, label: c.label, slug: c.slug, hexColor: c.hexColor, sortOrder: idx + 1 },
    });
  }

  for (const [idx, dim] of ['75', '85', '95', '100', '110', '120', '130', '140'].entries()) {
    await prisma.attributeValue.upsert({
      where: { attributeId_slug: { attributeId: dimensionAttr.id, slug: dim } },
      update: {},
      create: { attributeId: dimensionAttr.id, label: dim, slug: dim, sortOrder: idx + 1 },
    });
  }

  // 3. Seed Size Guide
  const sizeGuide = await prisma.sizeGuide.upsert({
    where: { id: 'default-chador-size-guide' },
    update: {},
    create: {
      id: 'default-chador-size-guide',
      title: 'راهنمای انتخاب سایز چادر و عبا',
      tableJson: [
        { height: '150 - 155 سانتی‌متر', size: '150' },
        { height: '156 - 160 سانتی‌متر', size: '155' },
        { height: '161 - 165 سانتی‌متر', size: '160' },
        { height: '166 - 170 سانتی‌متر', size: '165' },
        { height: '171 - 175 سانتی‌متر', size: '170' },
        { height: 'بالای 175 سانتی‌متر', size: '175' },
      ],
    },
  });

  // 4. Seed one sample variable product (عبا جده مدل لعیا)
  const abayaCat = await prisma.category.findUnique({ where: { slug: 'abaya-manto' } });
  const len150 = await prisma.attributeValue.findUnique({
    where: { attributeId_slug: { attributeId: lengthAttr.id, slug: '150' } },
  });
  const len155 = await prisma.attributeValue.findUnique({
    where: { attributeId_slug: { attributeId: lengthAttr.id, slug: '155' } },
  });

  if (abayaCat && len150 && len155) {
    await prisma.product.upsert({
      where: { slug: 'laya-jeddah-abaya' },
      update: {},
      create: {
        title: 'عبا جده مدل لعیا',
        slug: 'laya-jeddah-abaya',
        sku: 'CHG-ABY-001',
        shortDescription: 'عبای شیک و سبک جده مدل لعیا با دوخت مزونی و ریزش عالی پارچه.',
        description: '<p>عبا جده مدل لعیا انتخابی بی‌نظیر برای استایل مجلسی و روزمره بانوان خوش‌سلیقه است.</p>',
        specs: [
          { label: 'جنس پارچه', value: 'کرپ الیزه درجه یک' },
          { label: 'مناسب فصل', value: 'چهارفصل' },
          { label: 'نحوه شستشو', value: 'شستشو با آب سرد و مایع ملایم' },
        ],
        productType: ProductType.VARIABLE,
        status: ProductStatus.PUBLISHED,
        basePrice: 1850000,
        compareAtPrice: 2150000,
        discountPercent: 14,
        totalStock: 9,
        isFeatured: true,
        isSpecialOffer: true,
        ratingAvg: 5.0,
        ratingCount: 12,
        sizeGuideId: sizeGuide.id,
        categories: {
          create: [{ categoryId: abayaCat.id, isPrimary: true }],
        },
        variants: {
          create: [
            {
              sku: 'CHG-ABY-001-150',
              price: 1850000,
              compareAtPrice: 2150000,
              stock: 5,
              attributes: { create: [{ attributeValueId: len150.id }] },
            },
            {
              sku: 'CHG-ABY-001-155',
              price: 1850000,
              compareAtPrice: 2150000,
              stock: 4,
              attributes: { create: [{ attributeValueId: len155.id }] },
            },
          ],
        },
      },
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
