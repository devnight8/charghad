'use client';

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, Search, X } from 'lucide-react';
import type { HeaderMegaCategory as Category, LiveHeaderSettings, MenuDevice } from '@/lib/header-config';
import styles from './MegaMenu.module.css';

type Props = {
  header: LiveHeaderSettings;
  categories: Category[];
  device: MenuDevice;
  homeHref?: string;
  onNavigate?: () => void;
};

function Photo({ cat }: { cat: Category }) {
  const [failed, setFailed] = useState('');
  if (!cat.imageUrl || cat.imageUrl === failed) return null;
  return (
    <img className={styles.photo} src={cat.imageUrl} alt="" loading="lazy"
      onError={() => setFailed(cat.imageUrl)} />
  );
}

const normalize = (text: string) => text.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]/g, '').toLowerCase();

function matchesTerm(cat: Category, term: string) {
  return !term || normalize(cat.name).includes(term)
    || cat.subLinks?.some((item) => normalize(item.label).includes(term));
}

export function MegaMenu(props: Props) {
  const layout = props.device === 'mobile' ? props.header.mobileMegaMenuLayout : props.header.megaMenuLayout;
  return <MenuBody key={props.device + layout} {...props} layout={layout} />;
}

function MenuBody({ header, categories, homeHref = '/', onNavigate, device, layout }:
  Props & { layout: LiveHeaderSettings['megaMenuLayout'] }) {
  const mobile = device === 'mobile';
  const [slug, setSlug] = useState('');
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const needle = normalize(query);
  const matches = categories.filter((cat) => matchesTerm(cat, needle));
  const active = matches.find((cat) => cat.slug === slug) ?? matches[0];
  const accordion = mobile && (layout === 'atlas' || layout === 'bow');
  const drillDown = mobile && layout === 'journal';

  function cancelHover() {
    clearTimeout(timer.current);
  }
  useEffect(() => cancelHover, []);

  function choose(cat: Category) {
    cancelHover();
    setSlug(cat.slug);
  }

  function link(href: string, label: ReactNode, className: string, key = href) {
    return onNavigate && href
      ? <Link key={key} href={href} prefetch={false} className={className} onClick={onNavigate}>{label}</Link>
      : <span key={key} className={className}>{label}</span>;
  }

  function option(cat: Category, i: number) {
    const selected = accordion || drillDown ? slug === cat.slug : active === cat;
    return (
      <button key={cat.slug} type="button" className={styles.option}
        aria-pressed={accordion ? undefined : selected}
        aria-expanded={accordion ? selected : undefined}
        aria-controls={selected ? panelId : undefined}
        onPointerEnter={(event) => {
          if (mobile || event.pointerType === 'touch') return;
          cancelHover();
          // Crossing other categories en route to a link should not replace its panel.
          timer.current = setTimeout(() => choose(cat), 135);
        }}
        onPointerLeave={cancelHover}
        onPointerCancel={cancelHover}
        onFocus={(event) => {
          if (!mobile && event.currentTarget.matches(':focus-visible')) choose(cat);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          const buttons = root.current?.querySelectorAll<HTMLButtonElement>('button[data-category]');
          if (buttons?.length) buttons[(i + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
        }}
        data-category={cat.slug}
        onClick={(event) => {
          if (accordion && selected) { setSlug(''); return; }
          choose(cat);
          if (event.detail === 0 || drillDown) requestAnimationFrame(() => panelRef.current?.focus());
          else if (mobile && layout !== 'pleats') {
            requestAnimationFrame(() => panelRef.current?.scrollIntoView?.({ block: 'nearest' }));
          }
        }}>
        <span>{cat.name}</span>
        {accordion ? <ChevronDown size={16} /> : drillDown && <ChevronLeft size={16} />}
      </button>
    );
  }

  function panel(cat: Category) {
    const links = (cat.subLinks ?? []).filter((item) =>
      !needle || normalize(cat.name).includes(needle) || normalize(item.label).includes(needle));
    return (
      <div id={panelId} ref={panelRef} className={styles.panel} tabIndex={-1} onPointerEnter={cancelHover}>
        {layout === 'journal' && <Photo cat={cat} />}
        <div className={styles.info} key={cat.slug}>
          {drillDown && (
            <button type="button" className={styles.back} onClick={() => {
              const previous = matches.indexOf(cat);
              setSlug('');
              requestAnimationFrame(() => root.current?.querySelectorAll<HTMLButtonElement>('button[data-category]')[previous]?.focus());
            }}><ArrowRight size={16} /> همه دسته‌ها</button>
          )}
          {!accordion && <strong>{cat.name}</strong>}
          <div className={styles.links}>
            {links.map((item, i) => link(item.href, item.label, styles.sub, String(i)))}
          </div>
          {link(cat.href, <>{header.viewAllLabel} {cat.name}<ArrowLeft size={16} /></>, styles.all)}
        </div>
      </div>
    );
  }

  const theme = {
    '--accent': header.accentColor, '--side': header.megaMenuSideBackgroundColor,
    '--line': header.borderColor, '--surface': header.megaMenuBackgroundColor,
    '--ink': header.megaMenuTextColor,
  } as CSSProperties;
  const split = Math.ceil(matches.length / 2);
  const showBothSides = layout === 'termeh' && !mobile;
  const showList = !drillDown || !matches.some((cat) => cat.slug === slug);
  return (
    <nav ref={root} dir="rtl" aria-label={header.mobileCategoriesTabLabel}
      className={styles.menu + ' ' + styles[layout]} data-device={device} style={theme}>
      {layout === 'bow' && (
        <div className={styles.search}>
          <Search size={18} />
          <input aria-label="جستجوی دسته‌ها" placeholder="جستجو در دسته‌ها و زیردسته‌ها" value={query}
            onChange={(event) => {
              cancelHover();
              const value = event.target.value;
              setQuery(value);
              const term = normalize(value);
              const first = term && categories.find((cat) => matchesTerm(cat, term));
              setSlug(first ? first.slug : '');
            }}
            onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
          {query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => { setQuery(''); setSlug(''); root.current?.querySelector('input')?.focus(); }}><X size={18} /></button>}
        </div>
      )}
      {!active ? <p role="status" className="p-6 text-center">دسته‌ای پیدا نشد.</p> : (
        <div className={styles.stage}>
          {showList && (
            <div className={styles.options}>
              {matches.slice(0, showBothSides ? split : matches.length).map((cat, i) => (
                <Fragment key={cat.slug}>
                  {option(cat, i)}
                  {accordion && slug === cat.slug && panel(cat)}
                </Fragment>
              ))}
            </div>
          )}
          {!accordion && (!drillDown || !showList) && panel(active)}
          {showBothSides && (
            <div className={styles.options}>
              {matches.slice(split).map((cat, i) => option(cat, split + i))}
            </div>
          )}
        </div>
      )}
      <div className={styles.tools}>
        {link(header.sizeHelperHref.replace(/^\/#/, homeHref + '#'), header.sizeHelperLabel, styles.tool, 'size')}
        {link(header.specialOfferHref, header.specialOfferLabel, styles.tool, 'offer')}
      </div>
    </nav>
  );
}
