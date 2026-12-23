import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import { fetchLiveProducts } from '@/lib/api';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

interface CollectionMeta {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  seoTitle: string;
  seoDescription: string;
  categoryHint: string;
  searchHint?: string;
  highlights: string[];
  guideTitle: string;
  guideRows: Array<{ label: string; value: string }>;
  faqs: Array<{ q: string; a: string }>;
}

const COLLECTIONS: Record<string, CollectionMeta> = {
  'majlesi-165': {
    slug: 'majlesi-165',
    title: 'چادر مجلسی قد ۱۶۵ — انتخاب دقیق و شیک',
    subtitle: 'مجموعه‌ای از چادرهای مجلسی ریزش‌دار با قد استاندارد ۱۶۵ (مناسب خانم‌های با قد ۱۶۳ تا ۱۶۹ سانتی‌متر).',
    badge: 'راهنمای تخصصی قد',
    seoTitle: 'خرید چادر مجلسی قد ۱۶۵ | راهنمای انتخاب و قیمت — حجاب‌سرای چارقد',
    seoDescription: 'انواع چادر مجلسی قد ۱۶۵ با پارچه ندا، کن‌کن و کرپ اصل؛ راهنمای تعیین قد دقیق و خرید آنلاین با ضمانت تعویض سایز از حجاب‌سرای چارقد.',
    categoryHint: 'chador',
    highlights: [
      'مناسب برای قد ۱۶۳ تا ۱۶۹ سانتی‌متر (با کفش پاشنه‌کوتاه)',
      'دوخت مزونی دقیق با افتادگی متوازن روی شانه و جلو',
      'ضمانت ۷ روزه تعویض سایز در صورت نامناسب بودن قد',
    ],
    guideTitle: 'راهنمای سریع انتخاب قد چادر برای قد ۱۶۵',
    guideRows: [
      { label: 'قد با کفش تخت', value: 'سایز ۱۶۰ تا ۱۶۵ (روی مچ پا)' },
      { label: 'قد با کفش پاشنه ۳ تا ۵ سانت', value: 'سایز ۱۶۵ تا ۱۷۰ پیشنهاد می‌شود' },
      { label: 'بهترین پارچه مجلسی', value: 'ندا بوئینگ، کن‌کن اصل کره و حریراسود' },
    ],
    faqs: [
      { q: 'برای قد ۱۶۵ چه سایز چادری مناسب است؟', a: 'معمولاً سایز ۱۶۵ یا ۱۷۰ (بسته به پاشنه کفش و مدل چادر) بهترین انتخاب است. اگر چادر را بدون پاشنه می‌پوشید، سایز ۱۶۵ دقیق روی مچ می‌ایستد.' },
      { q: 'اگر قد چادر بلند یا کوتاه بود امکان تعویض هست؟', a: 'بله، در حجاب‌سرای چارقد تا ۷ روز پس از تحویل امکان تعویض سایز وجود دارد.' },
    ],
  },
  'neda-vs-kenken': {
    slug: 'neda-vs-kenken',
    title: 'مقایسه پارچه ندا و کن‌کن — کدام برای شما بهتر است؟',
    subtitle: 'بررسی تخصصی تفاوت وزن، براقیت، ریزش، ضدچروک بودن و کاربرد روزمره یا مجلسی پارچه ندا و کن‌کن اصل.',
    badge: 'مقایسه تخصصی پارچه',
    seoTitle: 'مقایسه پارچه چادری ندا و کن‌کن | تفاوت‌ها و راهنمای خرید — چارقد',
    seoDescription: 'مقایسه کامل پارچه چادری ندا (بوئینگ/قطری) و کن‌کن کره از نظر وزن، براقیت، گرما و کاربرد مجلسی یا روزمره به همراه پیشنهاد مدل‌های پرفروش.',
    categoryHint: 'chador',
    highlights: [
      'ندا: مات‌تر، بسیار خنک، سبک و فوق‌العاده ضدچروک برای استفاده روزمره و مجلسی',
      'کن‌کن: کمی براق‌تر و مجلسی‌تر با ریزش سنگین و جلوه لوکس برای مهمانی‌ها',
      'هر دو پارچه در برابر پرزدهی و تغییر رنگ با شستشوی اصولی مقاوم هستند',
    ],
    guideTitle: 'جدول مقایسه سریع ندا در برابر کن‌کن',
    guideRows: [
      { label: 'براقیت و جلوه', value: 'ندا: مات ابریشمی | کن‌کن: براق ملایم مجلسی' },
      { label: 'وزن و خنکی', value: 'ندا: سبک و خنک‌تر | کن‌کن: متوسط و ریزش‌دار' },
      { label: 'مقاومت به چروک', value: 'هر دو عالی (ندا کمی برتر برای کیف و سفر)' },
      { label: 'بهترین کاربرد', value: 'ندا: روزمره، دانشجویی و مجلسی | کن‌کن: مجالس و عروسی' },
    ],
    faqs: [
      { q: 'برای تابستان کدام پارچه بهتر است، ندا یا کن‌کن؟', a: 'پارچه ندا به دلیل بافت سبک‌تر و تنفس بهتر، برای فصل گرم و استفاده طولانی‌مدت گزینه خنک‌تری است.' },
      { q: 'کدام پارچه بیشتر لیز می‌خورد؟', a: 'هر دو بافت لطیفی دارند، اما ندا کمی ایستایی بیشتری روی سر دارد؛ استفاده از طلق و مقنعه نخی زیر چادر ایستایی هر دو را کامل می‌کند.' },
    ],
  },
  'wedding-set': {
    slug: 'wedding-set',
    title: 'ست چادر عقد و عروسی — سفید، شیری و مجلسی',
    subtitle: 'کلکسیون ویژه مراسم عقد و عروسی با پارچه‌های ظریف، تورهای لطیف و ست کامل مقنعه و اکسسوری هماهنگ.',
    badge: 'کلکسیون مناسبتی',
    seoTitle: 'خرید ست چادر عقد و عروسی شیک و مزونی | حجاب‌سرای چارقد',
    seoDescription: 'انواع چادر عقد و عروسی سفید، شیری و نباتی با دوخت تمیز مزونی، پارچه سبک و ایستایی عالی برای عکس‌های ماندگار مراسم شما.',
    categoryHint: 'aghd-va-aroosi',
    highlights: [
      'رنگ‌بندی سفید خالص، شیری و نباتی هماهنگ با لباس عروس',
      'پارچه لطیف با ریزش نرم و عدم بدن‌نمایی در نورپردازی عکاسی',
      'امکان ست‌کردن با گیره، تور سر و کیف کوچک عروس',
    ],
    guideTitle: 'نکات کلیدی خرید چادر عقد',
    guideRows: [
      { label: 'انتخاب رنگ', value: 'سفید برای لباس سفید خالص | شیری برای لباس نباتی و کرم' },
      { label: 'سایز پیشنهادی', value: 'با توجه به پاشنه کفش عروس معمولاً ۵ سانت بلندتر انتخاب شود' },
    ],
    faqs: [
      { q: 'چند روز قبل از مراسم سفارش را ثبت کنیم؟', a: 'پیشنهاد می‌شود حداقل ۷ تا ۱۰ روز قبل از مراسم سفارش ثبت شود تا فرصت کامل ارسال و در صورت نیاز تعویض سایز وجود داشته باشد.' },
    ],
  },
  'prayer-chador': {
    slug: 'prayer-chador',
    title: 'چادر نماز و عبادت — خنک، لطیف و خوش‌دوخت',
    subtitle: 'مدل‌های آستین‌دار و ساده چادر نماز از پارچه نخی و تترون اعلا با رنگ‌بندی آرامش‌بخش و دوام بالا در شستشو.',
    badge: 'عبادت و هدیه',
    seoTitle: 'خرید چادر نماز آستین‌دار و ساده نخی | حجاب‌سرای چارقد',
    seoDescription: 'مجموعه چادر نماز خنک و ضدحساسیت، مناسب استفاده روزمره، جشن تکلیف و هدیه با دوخت محکم و ارسال سریع.',
    categoryHint: 'chador',
    searchHint: 'نماز',
    highlights: [
      'پارچه نخی و خنک با عدم آبرفت و ثبات رنگ بالا',
      'الگوی آزاد و راحت برای حرکت آسان در طول نماز',
      'مناسب هدیه به عزیزان و پک‌های مناسبتی',
    ],
    guideTitle: 'راهنمای انتخاب چادر نماز',
    guideRows: [
      { label: 'بهترین جنس', value: 'تترون نخ، کودری اعلا و ژاکارد سبک' },
      { label: 'نگهداری و شستشو', value: 'شستشو با آب سرد و شوینده ملایم' },
    ],
    faqs: [
      { q: 'چادر نماز آستین‌دار بهتر است یا ساده؟', a: 'مدل آستین‌دار پوشش کامل دست‌ها را بدون نیاز به نگه‌داشتن لبه‌ها فراهم می‌کند و برای استفاده طولانی بسیار راحت‌تر است.' },
    ],
  },
  'daily-chador': {
    slug: 'daily-chador',
    title: 'چادرهای روزمره و دانشجویی — سبک و کاربردی',
    subtitle: 'مدل‌های آزاد و سبک (بحرینی، قجری، لبنانی، جده) برای استفاده روزمره، دانشگاه و محل کار بدون نیاز به اتو.',
    badge: 'پرفروش‌ترین‌ها',
    seoTitle: 'خرید چادر دانشجویی و روزمره سبک و ضدچروک | حجاب‌سرای چارقد',
    seoDescription: 'بهترین مدل‌های چادر دانشجویی و اداری با کش دست، زیپ مخفی و پارچه سبک ضدچروک با قیمت مناسب و ضمانت دوخت.',
    categoryHint: 'chador',
    highlights: [
      'دارای کش دست یا مچ آزاد برای حمل راحت کیف و کتاب',
      'مناسب استفاده طولانی‌مدت با وزن بسیار سبک',
      'ضدچروک و بدون نیاز به اتوکشی روزانه',
    ],
    guideTitle: 'مدل‌های محبوب دانشجویی',
    guideRows: [
      { label: 'چادر دانشجویی کلاسیک', value: 'آزادی کامل دست‌ها و وزن سبک' },
      { label: 'چادر بحرینی و لبنانی', value: 'پوشش کامل، شیک و بدون افتادن از سر' },
      { label: 'چادر جده و حسنا', value: 'راحتی فوق‌العاده با آستین کشی' },
    ],
    faqs: [
      { q: 'برای دانشگاه کدام مدل راحت‌تر است؟', a: 'مدل‌های دانشجویی، لبنانی و بحرینی به دلیل آزادی دست‌ها و ثبات بالا روی سر بیشترین محبوبیت را بین دانشجویان دارند.' },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(COLLECTIONS).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = COLLECTIONS[slug];
  if (!col) return { title: 'کلکسیون یافت نشد' };
  return {
    title: col.seoTitle,
    description: col.seoDescription,
    alternates: { canonical: `${SITE_URL}/collections/${col.slug}` },
  };
}

export default async function CollectionLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const col = COLLECTIONS[slug];
  if (!col) notFound();

  const allProducts = await fetchLiveProducts({ category: col.categoryHint, limit: 24 }).catch(() => []);
  const filtered = col.searchHint
    ? allProducts.filter((p) => p.title.includes(col.searchHint!) || (p.shortDescription || '').includes(col.searchHint!))
    : allProducts;
  const products = (filtered.length > 0 ? filtered : allProducts).slice(0, 12);

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: col.title,
    description: col.seoDescription,
    url: `${SITE_URL}/collections/${col.slug}`,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'فروشگاه', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: col.title, item: `${SITE_URL}/collections/${col.slug}` },
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: col.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />

      {/* Hero Banner */}
      <section className="rounded-3xl border border-pink-100 bg-gradient-to-l from-pink-50/90 via-white to-stone-50 p-6 sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[var(--brand-primary)] shadow-2xs ring-1 ring-pink-100">
          <Sparkles className="h-3.5 w-3.5" />
          {col.badge}
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">{col.title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-stone-600">{col.subtitle}</p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-3">
          {col.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 rounded-2xl bg-white/80 p-3 text-xs font-semibold text-stone-700 ring-1 ring-stone-200/70">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Buying Guide / Comparison Card */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs">
        <h2 className="text-lg font-black text-stone-900">{col.guideTitle}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {col.guideRows.map((row) => (
            <div key={row.label} className="rounded-2xl border border-stone-100 bg-stone-50/70 p-4">
              <p className="text-xs font-bold text-stone-500">{row.label}</p>
              <p className="mt-1 text-sm font-extrabold text-stone-900">{row.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Products Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-stone-900">محصولات پیشنهادی این کلکسیون</h2>
          <Link href="/shop" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-primary)] hover:underline">
            <span>مشاهده همه محصولات</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            در حال حاضر محصولی برای نمایش در این بخش موجود نیست.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:border-pink-200 hover:shadow-md"
              >
                <div className="aspect-[3/4] overflow-hidden bg-stone-50">
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <h3 className="line-clamp-2 text-xs font-bold leading-5 text-stone-800">{p.title}</h3>
                  <p className="mt-2 text-sm font-black text-[var(--brand-primary)]">
                    {p.basePrice.toLocaleString('fa-IR')} <span className="text-[10px] font-normal text-stone-500">تومان</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* FAQ Section */}
      <section className="space-y-3 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[var(--brand-primary)]" />
          <h2 className="text-lg font-black text-stone-900">سؤالات متداول</h2>
        </div>
        <div className="divide-y divide-stone-100">
          {col.faqs.map((f) => (
            <div key={f.q} className="py-3.5">
              <h3 className="text-sm font-extrabold text-stone-900">{f.q}</h3>
              <p className="mt-1.5 text-xs leading-6 text-stone-600">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Other Collections Quick Links */}
      <section className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-6">
        <span className="text-xs font-bold text-stone-500">سایر راهنماها:</span>
        {Object.values(COLLECTIONS)
          .filter((c) => c.slug !== col.slug)
          .map((c) => (
            <Link
              key={c.slug}
              href={`/collections/${c.slug}`}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              {c.title.split('—')[0].trim()}
            </Link>
          ))}
      </section>
    </main>
  );
}
