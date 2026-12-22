'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight, Baby, BookOpen, ChevronDown, ChevronLeft, Flower2, Gem,
  Handbag, Ruler, Search, Shirt, Sparkles, X,
} from 'lucide-react';
import type { HeaderMegaCategory as Category, LiveHeaderSettings } from '@/lib/header-config';
import styles from './MegaMenu.module.css';

type Props = {
  header: LiveHeaderSettings;
  categories: Category[];
  homeHref?: string;
  onNavigate?: () => void;
};

function CategoryArt({ category }: { category: Category }) {
  const [failed, setFailed] = useState('');
  const { name, imageUrl } = category;
  const Icon = /کیف|کفش/.test(name) ? Handbag : /کودک/.test(name) ? Baby :
    /عقد|اکسسوری/.test(name) ? Gem : /فرهنگی/.test(name) ? BookOpen :
    /شلوار|مانتو|استایل/.test(name) ? Shirt : Flower2;
  return (
    <span className={styles.art} aria-hidden>
      {imageUrl && imageUrl !== failed
        ? <img src={imageUrl} alt="" loading="lazy" onError={() => setFailed(imageUrl)} />
        : <Icon strokeWidth={1.3} />}
    </span>
  );
}

const normalize = (text: string) => text.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]/g, '').toLowerCase();

export function MegaMenu({ header, categories, homeHref = '/', onNavigate }: Props) {
  const [slug, setSlug] = useState('');
  const [query, setQuery] = useState('');
  const selected = categories.find((cat) => cat.slug === slug);
  const current = selected ?? categories[0];
  if (!current) return <p className="p-5 text-sm">دسته‌ای برای نمایش وجود ندارد.</p>;

  const layout = header.megaMenuLayout;
  const theme = {
    '--accent': header.accentColor,
    '--side': header.megaMenuSideBackgroundColor,
    '--line': header.borderColor,
    '--surface': header.megaMenuBackgroundColor,
    color: header.megaMenuTextColor,
  } as CSSProperties;

  // Preview uses the same layout but never navigates away from an unsaved draft.
  function link(href: string, label: ReactNode, className = '', key = href) {
    return onNavigate && href ? (
      <Link key={key} href={href} prefetch={false} className={className} onClick={onNavigate}>{label}</Link>
    ) : <span key={key} className={className}>{label}</span>;
  }

  function subLinks(cat: Category, fallback = false) {
    const links = cat.subLinks?.length || !fallback ? cat.subLinks ?? [] : [
      { label: 'جدیدترین مدل‌ها', href: cat.href + '?sort=newest' },
      { label: 'محبوب‌ترین‌ها', href: cat.href + '?sort=popular' },
    ];
    return links.map((item, i) => link(item.href, item.label, styles.sub, String(i)));
  }

  function details(cat: Category) {
    return (
      <div className={styles.detail}>
        <div className={styles.heading}>
          <div>
            <strong className="text-base">{cat.name}</strong>
            {cat.badgeText && <p className="mt-1 text-xs font-normal">{cat.badgeText}</p>}
          </div>
          {link(cat.href, <>{header.viewAllLabel} <ChevronLeft size={15} /></>, styles.all)}
        </div>
        <div className={styles.links}>{subLinks(cat, true)}</div>
      </div>
    );
  }

  function choices() {
    return categories.map((cat) => (
      <button type="button" key={cat.slug} aria-pressed={current.slug === cat.slug}
        onClick={() => setSlug(cat.slug)}>
        {layout !== 'atelier' && <CategoryArt category={cat} />}
        {cat.name}
        {layout === 'atelier' && <ChevronLeft size={14} />}
      </button>
    ));
  }

  function content() {
    switch (layout) {
      case 'gallery':
        return selected ? (
          <>
            <button type="button" className={styles.back} onClick={() => setSlug('')}>
              <ArrowRight size={16} /> همه دسته‌ها
            </button>
            <div className={styles.spread}>
              <CategoryArt category={selected} />
              {details(selected)}
            </div>
          </>
        ) : (
          <div className={styles.gallery}>
            {categories.map((cat) => (
              <button key={cat.slug} type="button" onClick={() => setSlug(cat.slug)}>
                <CategoryArt category={cat} />
                <span>{cat.name}<ChevronLeft size={16} /></span>
              </button>
            ))}
          </div>
        );
      case 'directory':
        return (
          <div className={styles.directory}>
            {categories.map((cat) => (
              <section key={cat.slug}>
                {link(cat.href, <>{cat.name}<ChevronLeft size={15} /></>, styles.title)}
                {subLinks(cat)}
              </section>
            ))}
          </div>
        );
      case 'atelier':
        return (
          <div className={styles.atelier}>
            <div className={styles.rail}>{choices()}</div>
            {details(current)}
            {link(current.href, <><CategoryArt category={current} />
              <span>{current.name} <ChevronLeft size={18} /></span></>, styles.cover)}
          </div>
        );
      case 'stories':
        return (
          <>
            <div className={styles.stories}>{choices()}</div>
            {details(current)}
          </>
        );
      case 'finder': {
        const needle = normalize(query);
        const results = categories.filter((cat) => normalize(cat.name).includes(needle)
          || cat.subLinks?.some((item) => normalize(item.label).includes(needle)));
        return (
          <div className={styles.finder}>
            <div className={styles.search}>
              <Search size={18} />
              <input aria-label="جستجوی دسته‌ها" placeholder="نام دسته یا زیردسته" value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
              {query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQuery('')}><X size={18} /></button>}
            </div>
            {results.length === 0 && <p role="status" className="p-6 text-center">دسته‌ای پیدا نشد.</p>}
            <div className={styles.results}>
              {results.map((cat) => (
                <details key={cat.slug + ':' + needle} open={!!needle}>
                  <summary>{cat.name}<ChevronDown size={16} /></summary>
                  {link(cat.href, header.viewAllLabel + ' ' + cat.name, styles.title)}
                  {subLinks(cat)}
                </details>
              ))}
            </div>
          </div>
        );
      }
      default:
        return (
          <>
            <div className={styles.classic}>
              <div>
                <p className="mb-3 text-xs">{header.megaMenuTitle}</p>
                <div className={styles.list}>{choices()}</div>
              </div>
              {details(current)}
            </div>
            <div className={styles.mobileList}>
              {categories.map((cat) => link(cat.href, <><CategoryArt category={cat} />{cat.name}</>, styles.row, cat.slug))}
            </div>
          </>
        );
    }
  }

  return (
    <nav dir="rtl" aria-label={header.mobileCategoriesTabLabel} className={styles.menu} style={theme}>
      {content()}
      <div className={styles.tools}>
        {link(header.sizeHelperHref.replace(/^\/#/, homeHref + '#'), <><Ruler size={15} />{header.sizeHelperLabel}</>, styles.tool, 'size')}
        {link(header.specialOfferHref, <><Sparkles size={15} />{header.specialOfferLabel}</>, styles.tool, 'offer')}
      </div>
    </nav>
  );
}
