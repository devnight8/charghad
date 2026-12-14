import {
  AccountingSyncStatus,
  BannerPlacement,
  CouponType,
  OrderStatus,
  PaymentStatus,
  PrismaClient,
  ReturnRequestStatus,
  ReturnRequestType,
  ReviewStatus,
  TicketStatus,
  UserRole,
  WalletTxType,
} from '@prisma/client';

import 'dotenv/config';
import { databaseAdapter } from '../src/prisma/adapter';

const prisma = new PrismaClient({ adapter: databaseAdapter() });

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(14, 30, 0, 0);
  return d;
}

async function main() {
  console.log('🌱 Seeding realistic Persian demo data for all Charghad sections...');

  // 1. Ensure Admin + 5 realistic customers + 1 staff
  const adminUser = await prisma.user.upsert({
    where: { phone: '09162913501' },
    update: {
      firstName: 'مدیر',
      lastName: 'چارقد',
      email: 'admin@charghadhejab.com',
      role: UserRole.ADMIN,
      walletBalance: 850000,
      loyaltyPoints: 340,
      heightCm: 164,
      recommendedSize: '160',
      fitPreference: 'STANDARD',
      preferredStyle: 'BOTH',
    },
    create: {
      phone: '09162913501',
      firstName: 'مدیر',
      lastName: 'چارقد',
      email: 'admin@charghadhejab.com',
      role: UserRole.ADMIN,
      walletBalance: 850000,
      loyaltyPoints: 340,
      heightCm: 164,
      recommendedSize: '160',
      fitPreference: 'STANDARD',
      preferredStyle: 'BOTH',
    },
  });

  const customerDefs = [
    {
      phone: '09121112233',
      firstName: 'زهرا',
      lastName: 'محمدی',
      email: 'zahra.m@example.com',
      role: UserRole.CUSTOMER,
      walletBalance: 450000,
      loyaltyPoints: 220,
      heightCm: 166,
      recommendedSize: '165',
      city: 'اهواز',
      province: 'خوزستان',
    },
    {
      phone: '09123334455',
      firstName: 'فاطمه',
      lastName: 'رضایی',
      email: 'fatemeh.r@example.com',
      role: UserRole.CUSTOMER,
      walletBalance: 150000,
      loyaltyPoints: 180,
      heightCm: 157,
      recommendedSize: '155',
      city: 'تهران',
      province: 'تهران',
    },
    {
      phone: '09135556677',
      firstName: 'مریم',
      lastName: 'حسینی',
      email: 'maryam.h@example.com',
      role: UserRole.CUSTOMER,
      walletBalance: 0,
      loyaltyPoints: 120,
      heightCm: 162,
      recommendedSize: '160',
      city: 'اصفهان',
      province: 'اصفهان',
    },
    {
      phone: '09177778899',
      firstName: 'سارا',
      lastName: 'کریمی',
      email: 'sara.k@example.com',
      role: UserRole.CUSTOMER,
      walletBalance: 300000,
      loyaltyPoints: 95,
      heightCm: 171,
      recommendedSize: '170',
      city: 'شیراز',
      province: 'فارس',
    },
    {
      phone: '09159990011',
      firstName: 'نرگس',
      lastName: 'احمدی',
      email: 'narges.a@example.com',
      role: UserRole.CUSTOMER,
      walletBalance: 200000,
      loyaltyPoints: 150,
      heightCm: 160,
      recommendedSize: '160',
      city: 'مشهد',
      province: 'خراسان رضوی',
    },
    {
      phone: '09160001122',
      firstName: 'الهام',
      lastName: 'شریفی (انبار)',
      email: 'staff@charghadhejab.com',
      role: UserRole.STAFF,
      walletBalance: 0,
      loyaltyPoints: 0,
      heightCm: 163,
      recommendedSize: '160',
      city: 'اهواز',
      province: 'خوزستان',
    },
  ];

  const users = [adminUser];
  for (const c of customerDefs) {
    const u = await prisma.user.upsert({
      where: { phone: c.phone },
      update: {
        firstName: c.firstName,
        lastName: c.lastName,
        role: c.role,
        walletBalance: c.walletBalance,
        loyaltyPoints: c.loyaltyPoints,
        heightCm: c.heightCm,
        recommendedSize: c.recommendedSize,
      },
      create: {
        phone: c.phone,
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email,
        role: c.role,
        walletBalance: c.walletBalance,
        loyaltyPoints: c.loyaltyPoints,
        heightCm: c.heightCm,
        recommendedSize: c.recommendedSize,
        fitPreference: 'STANDARD',
        preferredStyle: 'BOTH',
      },
    });
    users.push(u);
  }

  // Fetch existing products
  const products = await prisma.product.findMany({
    take: 10,
    include: { variants: true },
  });
  if (products.length === 0) {
    console.log('⚠️ No products found. Run db:seed first.');
    return;
  }

  // 2. Seed 8 Orders across last 7 days (lights up 7-day chart + top sizes + admin/customer orders!)
  const orderSpecs = [
    {
      orderNumber: 'CHG-140501',
      user: adminUser,
      days: 6,
      status: OrderStatus.DELIVERED,
      sync: AccountingSyncStatus.SYNCED,
      trackingCode: '67845129034182736451',
      city: 'اهواز',
      province: 'خوزستان',
      sizeLabel: 'قدبندی: ۱۶۰',
      prodIdx: 0,
      qty: 1,
    },
    {
      orderNumber: 'CHG-140502',
      user: users[1],
      days: 5,
      status: OrderStatus.DELIVERED,
      sync: AccountingSyncStatus.SYNCED,
      trackingCode: '67845129034182739912',
      city: 'اهواز',
      province: 'خوزستان',
      sizeLabel: 'قدبندی: ۱۶۵',
      prodIdx: 1 % products.length,
      qty: 1,
    },
    {
      orderNumber: 'CHG-140503',
      user: users[2],
      days: 4,
      status: OrderStatus.SHIPPED,
      sync: AccountingSyncStatus.SYNCED,
      trackingCode: '67845129034182741105',
      city: 'تهران',
      province: 'تهران',
      sizeLabel: 'قدبندی: ۱۵۵',
      prodIdx: 2 % products.length,
      qty: 2,
    },
    {
      orderNumber: 'CHG-140504',
      user: users[3],
      days: 3,
      status: OrderStatus.PROCESSING,
      sync: AccountingSyncStatus.PENDING,
      trackingCode: null,
      city: 'اصفهان',
      province: 'اصفهان',
      sizeLabel: 'قدبندی: ۱۶۰',
      prodIdx: 3 % products.length,
      qty: 1,
    },
    {
      orderNumber: 'CHG-140505',
      user: users[4],
      days: 2,
      status: OrderStatus.PAID,
      sync: AccountingSyncStatus.FAILED,
      trackingCode: null,
      city: 'شیراز',
      province: 'فارس',
      sizeLabel: 'قدبندی: ۱۷۰',
      prodIdx: 0,
      qty: 1,
    },
    {
      orderNumber: 'CHG-140506',
      user: adminUser,
      days: 1,
      status: OrderStatus.SHIPPED,
      sync: AccountingSyncStatus.SYNCED,
      trackingCode: '67845129034182755890',
      city: 'تهران',
      province: 'تهران',
      sizeLabel: 'قدبندی: ۱۶۰',
      prodIdx: 4 % products.length,
      qty: 1,
    },
    {
      orderNumber: 'CHG-140507',
      user: users[5],
      days: 0,
      status: OrderStatus.PAID,
      sync: AccountingSyncStatus.PENDING,
      trackingCode: null,
      city: 'مشهد',
      province: 'خراسان رضوی',
      sizeLabel: 'قدبندی: ۱۶۵',
      prodIdx: 1 % products.length,
      qty: 2,
    },
    {
      orderNumber: 'CHG-140508',
      user: users[1],
      days: 0,
      status: OrderStatus.PENDING_PAYMENT,
      sync: AccountingSyncStatus.NOT_REQUIRED,
      trackingCode: null,
      city: 'اهواز',
      province: 'خوزستان',
      sizeLabel: 'قدبندی: ۱۶۰',
      prodIdx: 5 % products.length,
      qty: 1,
    },
  ];

  const createdOrders: Array<{ id: string }> = [];
  for (const spec of orderSpecs) {
    const prod = products[spec.prodIdx];
    const subtotal = prod.basePrice * spec.qty;
    const order = await prisma.order.upsert({
      where: { orderNumber: spec.orderNumber },
      update: {},
      create: {
        orderNumber: spec.orderNumber,
        userId: spec.user.id,
        status: spec.status,
        subtotal,
        discountAmount: 0,
        shippingCost: 0,
        totalAmount: subtotal,
        shippingMethod: spec.days % 2 === 0 ? 'post_pishtaz' : 'tipax',
        trackingCode: spec.trackingCode,
        accountingSyncStatus: spec.sync,
        createdAt: daysAgo(spec.days),
        addressSnapshot: {
          recipientName: `${spec.user.firstName || ''} ${spec.user.lastName || ''}`.trim(),
          recipientPhone: spec.user.phone,
          province: spec.province,
          city: spec.city,
          postalCode: '6133548291',
          fullAddress: `${spec.city}، بلوار اصلی، خیابان نهم شرقی، پلاک ۲۴، واحد ۳`,
        },
        items: {
          create: {
            productId: prod.id,
            variantId: prod.variants[0]?.id || null,
            titleSnapshot: prod.title,
            variantLabelSnapshot: spec.sizeLabel,
            skuSnapshot: prod.variants[0]?.sku || prod.slug,
            unitPrice: prod.basePrice,
            quantity: spec.qty,
            totalPrice: subtotal,
          },
        },
        payments: {
          create: {
            gateway: 'zarinpal',
            authority: `DEMO-${spec.orderNumber}`,
            refId: spec.status === OrderStatus.PENDING_PAYMENT ? null : `984512${spec.days}`,
            amount: subtotal,
            status:
              spec.status === OrderStatus.PENDING_PAYMENT
                ? PaymentStatus.PENDING
                : PaymentStatus.VERIFIED,
            paidAt: spec.status === OrderStatus.PENDING_PAYMENT ? null : daysAgo(spec.days),
          },
        },
      },
    });
    createdOrders.push(order);
  }

  // 3. Seed Coupons
  const couponDefs = [
    { code: 'CHARGHAD10', type: CouponType.PERCENT, value: 10, minOrderAmount: 1000000, usageLimit: 500, usedCount: 18 },
    { code: 'EID1405', type: CouponType.PERCENT, value: 15, minOrderAmount: 5000000, maxDiscount: 2000000, usageLimit: 200, usedCount: 7 },
    { code: 'VIP500', type: CouponType.FIXED, value: 500000, minOrderAmount: 3000000, usageLimit: 100, usedCount: 4 },
  ];
  for (const c of couponDefs) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: { ...c, isActive: true },
    });
  }

  // 4. Seed Reviews (Approved + Pending for moderation)
  const existingReviews = await prisma.review.count();
  if (existingReviews < 4) {
    await prisma.review.createMany({
      data: [
        {
          productId: products[0].id,
          userId: users[1].id,
          rating: 5,
          title: 'کیفیت دوخت و مشکی بودن پارچه بی‌نظیر',
          body: 'دقیقاً مطابق عکس بود؛ پارچه‌اش اصلاً چروک نمیشه و مچ جواهردوزیش خیلی ظریف و شیک کار شده.',
          isVerifiedBuyer: true,
          status: ReviewStatus.APPROVED,
          storeReply: 'ممنون از نظر پرمهر شما خانم محمدی عزیز؛ خوشحالیم که از کیفیت دوخت چارقد رضایت دارید.',
          storeRepliedAt: daysAgo(2),
          helpfulYes: 14,
        },
        {
          productId: products[1 % products.length].id,
          userId: users[2].id,
          rating: 5,
          title: 'قد ۱۵۵ دقیقاً اندازه بود',
          body: 'با دستیار هوشمند سایز قد ۱۵۵ انتخاب کردم و عالی نشست. بسته‌بندی هم خیلی مرتب بود.',
          isVerifiedBuyer: true,
          status: ReviewStatus.APPROVED,
          helpfulYes: 9,
        },
        {
          productId: products[2 % products.length].id,
          userId: users[3].id,
          rating: 4,
          title: 'ارسال سریع و پارچه سبک',
          body: 'پارچه خیلی خنک و سبکه، فقط ای کاش رنگ سرمه‌ای هم دوباره شارژ بشه.',
          isVerifiedBuyer: true,
          status: ReviewStatus.PENDING,
          helpfulYes: 3,
        },
        {
          productId: products[0].id,
          userId: adminUser.id,
          rating: 5,
          title: 'تجربه خرید عالی از چارقد',
          body: 'ایستایی بسیار شیک برای مجالس رسمی؛ حتماً دوباره خرید می‌کنم.',
          isVerifiedBuyer: true,
          status: ReviewStatus.PENDING,
          helpfulYes: 5,
        },
      ],
    });
  }

  // 5. Seed Return / Size Exchange Requests (RMA)
  const existingReturns = await prisma.returnRequest.count();
  if (existingReturns === 0 && createdOrders.length >= 2) {
    await prisma.returnRequest.createMany({
      data: [
        {
          orderId: createdOrders[0].id,
          userId: adminUser.id,
          type: ReturnRequestType.EXCHANGE_SIZE,
          requestedSize: '165',
          reason: 'قد ۱۶۰ با کفش پاشنه‌دار کمی کوتاه بود؛ قصد تعویض با قد ۱۶۵ را دارم.',
          status: ReturnRequestStatus.PENDING,
        },
        {
          orderId: createdOrders[1].id,
          userId: users[1].id,
          type: ReturnRequestType.EXCHANGE_SIZE,
          requestedSize: '170',
          reason: 'می‌خواهم کمی آزادتر و بلندتر باشد.',
          status: ReturnRequestStatus.APPROVED,
          adminNote: 'درخواست شما تایید شد؛ لطفاً بسته را با پست پیشتاز ارسال فرمایید.',
        },
      ],
    });
  }

  // 6. Seed Support Tickets
  const existingTickets = await prisma.supportTicket.count();
  if (existingTickets === 0) {
    await prisma.supportTicket.create({
      data: {
        userId: adminUser.id,
        orderId: createdOrders[0]?.id || null,
        subject: 'سوال درباره زمان شارژ سایز ۱۶۵ عبا لعیا',
        category: 'مشاوره سایز و پارچه',
        status: TicketStatus.ANSWERED,
        messages: {
          create: [
            {
              senderRole: 'CUSTOMER',
              senderName: 'مدیر چارقد',
              body: 'سلام وقت بخیر، می‌خواستم بپرسم سایز ۱۶۵ مدل لعیا چه زمانی مجدداً موجود می‌شود؟',
            },
            {
              senderRole: 'ADMIN',
              senderName: 'پشتیبانی حجاب‌سرای چارقد',
              body: 'سلام و احترام؛ سری جدید دوخت عبا لعیا پنج‌شنبه همین هفته شارژ می‌شود و پیامک خبرم‌کن برایتان ارسال خواهد شد.',
            },
          ],
        },
      },
    });
    await prisma.supportTicket.create({
      data: {
        userId: users[2].id,
        orderId: createdOrders[2]?.id || null,
        subject: 'درخواست تغییر ساعت تحویل تیپاکس',
        category: 'پیگیری سفارش',
        status: TicketStatus.OPEN,
        messages: {
          create: [
            {
              senderRole: 'CUSTOMER',
              senderName: 'فاطمه رضایی',
              body: 'سلام، ممکن است بسته من در شیفت عصر تحویل داده شود؟',
            },
          ],
        },
      },
    });
  }

  // 7. Seed Wallet Transactions & Stock Alerts for Admin/Demo account
  const existingTx = await prisma.walletTransaction.count();
  if (existingTx === 0) {
    await prisma.walletTransaction.createMany({
      data: [
        {
          userId: adminUser.id,
          amount: 500000,
          type: WalletTxType.CREDIT,
          description: 'هدیه خوش‌آمدگویی عضویت VIP چارقد',
          createdAt: daysAgo(5),
        },
        {
          userId: adminUser.id,
          amount: 350000,
          type: WalletTxType.LOYALTY_REDEEM,
          description: 'تبدیل امتیاز باشگاه مشتریان به اعتبار کیف پول',
          createdAt: daysAgo(2),
        },
      ],
    });
  }

  await prisma.stockAlert.upsert({
    where: {
      userId_productId_variantLabel: {
        userId: adminUser.id,
        productId: products[0].id,
        variantLabel: 'قد ۱۶۵',
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      productId: products[0].id,
      variantLabel: 'قد ۱۶۵',
      phone: adminUser.phone,
    },
  });

  // 8. Seed Blog Posts in PostgreSQL
  const blogSeed = [
    {
      title: 'راهنمای جامع انتخاب قد چادر مشکی و عبا بر اساس قد و نوع کفش',
      slug: 'chador-size-guide',
      categoryName: 'راهنمای خرید',
      coverImageUrl: '/images/mag/chador-size-guide.webp',
      excerpt: 'جدول استاندارد قدبندی ۱۵۰ تا ۱۷۰ به همراه نکات طلایی انتخاب قد مناسب با کفش پاشنه‌دار.',
      content: '<h2>چرا انتخاب قد دقیق در ایستایی چادر حیاتی است؟</h2><p>تناسب قد چادر و عبا مهم‌ترین عامل در زیبایی استایل حجاب است...</p>',
      seoTitle: 'راهنمای انتخاب قد چادر مشکی و عبا | جدول سایزبندی چارقد',
      seoDescription: 'جدول کامل انتخاب سایز و قد چادر مشکی (۱۵۰ تا ۱۷۰) بر اساس قد و کفش در مجله حجاب‌سرای چارقد.',
      isPublished: true,
    },
    {
      title: 'تفاوت پارچه کرپ ژرژت، کن‌کن ژاپنی و ندا؛ کدام برای عبا بهتر است؟',
      slug: 'crepe-vs-kenken-fabric',
      categoryName: 'شناخت پارچه',
      coverImageUrl: '/images/mag/crepe-fabric-guide.webp',
      excerpt: 'مقایسه وزن، چروک‌پذیری، مشکی بودن و فصل مناسب محبوب‌ترین پارچه‌های عبا و چادر.',
      content: '<h2>مقایسه کرپ ژرژت و ندا اصل</h2><p>برای استفاده روزمره کرپ مات و برای مجالس پارچه ندا بهترین انتخاب است...</p>',
      seoTitle: 'مقایسه پارچه کرپ ژرژت، کن‌کن و ندا برای عبا و چادر مشکی',
      seoDescription: 'تفاوت کامل پارچه‌های چادر مشکی از نظر وزن، خنکی و ضدچروک بودن.',
      isPublished: true,
    },
    {
      title: '۷ قانون طلایی شستشو و اتوکشی چادر مشکی برای حفظ رنگ پرکلاغی',
      slug: 'black-chador-washing-care',
      categoryName: 'نگهداری و مراقبت',
      coverImageUrl: '/images/mag/black-chador-care.jpg',
      excerpt: 'روش استاندارد شستشو با آب سرد و مایع مشکین‌شوی برای جلوگیری از بور شدن چادر.',
      content: '<h2>اصول شستشوی چادر مشکی بدون بور شدن</h2><p>همیشه از آب سرد زیر ۳۰ درجه و شوینده ملایم استفاده کنید...</p>',
      seoTitle: 'نحوه شستشوی چادر مشکی بدون بور شدن و پرز گرفتن',
      seoDescription: '۷ نکته طلایی برای شستشو و بخارکشی چادر و عبای مشکی جهت حفظ رنگ پرکلاغی.',
      isPublished: true,
    },
  ];
  for (const post of blogSeed) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: { ...post, publishedAt: new Date() },
    });
  }

  // 9. Seed CMS Banners, Videos, 301 Redirects, Site Settings & Audit Logs
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          placement: BannerPlacement.HERO_SLIDER,
          title: 'کالکشن ویژه عباهای جده ۱۴۰۵',
          subtitle: 'دوخت مزونی دقیق با پارچه کرپ ژرژت و ندا اصل',
          ctaText: 'مشاهده کالکشن',
          ctaUrl: '/abaya-manto',
          imageUrl: '/images/mag/jeddah-abaya-styling.webp',
          sortOrder: 1,
        },
        {
          placement: BannerPlacement.HERO_SLIDER,
          title: 'چادرهای مجلسی عقد و محضر',
          subtitle: 'سفید نباتی با دانتل فرانسوی و مرواریددوزی دست‌دوز',
          ctaText: 'دیدن مدل‌های عقد',
          ctaUrl: '/wedding-chador',
          imageUrl: '/images/mag/wedding-hijab-trends.jpg',
          sortOrder: 2,
        },
      ],
    });
  }

  const existingVideos = await prisma.videoTestimonial.count();
  if (existingVideos === 0) {
    await prisma.videoTestimonial.createMany({
      data: [
        {
          title: 'رضایت خانم زهرا محمدی — عبا جده لعیا',
          duration: '00:22',
          videoUrl: '/videos/testimonial-1.mp4',
          posterUrl: '/images/products/laya-2.webp',
          sortOrder: 1,
        },
        {
          title: 'رضایت خانم فاطمه رضایی — چادر بحرینی کرپ مات',
          duration: '00:22',
          videoUrl: '/videos/testimonial-1.mp4',
          posterUrl: '/images/products/hosna-3.webp',
          sortOrder: 2,
        },
      ],
    });
  }

  await prisma.seoRedirect.upsert({
    where: { fromPath: '/home3' },
    update: {},
    create: { fromPath: '/home3', toPath: '/', statusCode: 301 },
  });
  await prisma.seoRedirect.upsert({
    where: { fromPath: '/product-category/chador' },
    update: {},
    create: { fromPath: '/product-category/chador', toPath: '/chador', statusCode: 301 },
  });

  await prisma.siteSetting.upsert({
    where: { key: 'seo' },
    update: {},
    create: {
      key: 'seo',
      value: {
        siteTitle: 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر مشکی، عبا جده و روسری',
        titleTemplate: '%s | حجاب‌سرای چارقد',
        metaDescription:
          'خرید اینترنتی انواع چادر مشکی مجلسی، عبا جده، مانتو عبایی و شال و روسری با ضمانت اصالت پارچه، دوخت مزونی و ۷ روز ضمانت تعویض سایز.',
        gscCode: '',
        gaId: '',
        ogImage: '/images/mag/chador-size-guide.webp',
        robotsTxt:
          'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-account\nSitemap: https://charghadhejab.com/sitemap.xml',
      },
    },
  });

  await prisma.siteSetting.upsert({
    where: { key: 'general' },
    update: {},
    create: {
      key: 'general',
      value: {
        brandName: 'حجاب‌سرای چارقد',
        promoText: 'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران',
        phonePrimary: '09162913501',
        phoneSecondary: '06132221234',
        instagram: 'https://instagram.com/charghadhejab',
        telegram: 'https://t.me/charghadhejab',
        eitaa: 'https://eitaa.com/charghadhejab',
        rubika: 'https://rubika.ir/charghadhejab',
        freeShippingMin: 2000000,
        pishtazCost: 65000,
      },
    },
  });

  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          actorId: adminUser.id,
          actorName: 'مدیر چارقد',
          action: 'SITE_SETTING_UPDATED',
          entityType: 'SETTINGS',
          details: 'تنظیمات سئو و متاتگ‌های صفحه اصلی ذخیره شد',
          createdAt: daysAgo(1),
        },
        {
          actorId: adminUser.id,
          actorName: 'مدیر چارقد',
          action: 'COUPON_CREATED',
          entityType: 'COUPON',
          details: 'ایجاد کد تخفیف فصلی EID1405 (۱۵ درصد)',
          createdAt: daysAgo(2),
        },
        {
          actorId: adminUser.id,
          actorName: 'مدیر چارقد',
          action: 'ORDER_STATUS_CHANGED',
          entityType: 'ORDER',
          details: 'ثبت کد رهگیری پستی برای سفارش CHG-140506',
          createdAt: daysAgo(0),
        },
      ],
    });
  }

  console.log('✅ All Charghad demo records seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
