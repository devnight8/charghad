'use client';

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, Ruler, Search, Sparkles, X } from 'lucide-react';
import type { HeaderMegaCategory as Category, LiveHeaderSettings, MenuDevice, MegaMenuLink } from '@/lib/header-config';
import { fetchMenuChildren } from '@/lib/api';
import { menuLinks } from './useMegaCategories';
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

function matchesLink(item: MegaMenuLink, term: string): boolean {
  return normalize(item.label).includes(term) || !!item.children?.some((child) => matchesLink(child, term));
}

function matchesTerm(cat: Category, term: string) {
  return !term || normalize(cat.name).includes(term)
    || cat.subLinks?.some((item) => matchesLink(item, term));
}

type BranchProps = {
  item: MegaMenuLink;
  mobile: boolean;
  term: string;
  ancestors: string[];
  onNavigate?: () => void;
};

function Branch({ item, mobile, term, ancestors, onNavigate }: BranchProps) {
  const id = useId();
  const [loaded, setLoaded] = useState<MegaMenuLink[]>([]);
  // Mount descendants on first expansion, then keep them for the closing transition.
  const [state, setState] = useState<'initial' | 'open' | 'closed'>(
    (!mobile && ancestors.length === 1) || term ? 'open' : 'initial',
  );
  const open = state === 'open';
  const hover = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!item.pendingSlug) return;
    const slug = item.pendingSlug;
    let active = true;
    const timer = setTimeout(() => {
      void fetchMenuChildren(slug).then((rows) => {
        if (active && rows) setLoaded(menuLinks(rows));
      });
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [item.pendingSlug]);
  useEffect(() => () => clearTimeout(hover.current), []);
  const path = [...ancestors, item.href];
  const childTerm = normalize(item.label).includes(term) ? '' : term;
  const children = (item.children ?? loaded).filter((child) =>
    !path.includes(child.href) && (!childTerm || matchesLink(child, childTerm)));
  const destination = (label: string) => onNavigate && item.href
    ? <Link href={item.href} prefetch={false} onClick={onNavigate} className={styles.sub}>{label}</Link>
    : <span className={styles.sub}>{label}</span>;
  if (!children.length) return destination(item.label);

  return (
    <div className={styles.branch}>
      <div className={styles.branchRow}>
        {!mobile && (
          <div onPointerEnter={(event) => {
            if (event.pointerType === 'mouse' && !open) {
              clearTimeout(hover.current);
              hover.current = setTimeout(() => setState('open'), 120);
            }
          }} onPointerLeave={() => clearTimeout(hover.current)}>
            {destination(item.label)}
          </div>
        )}
        <button type="button" aria-expanded={open} aria-controls={id}
          aria-label={mobile ? undefined : 'زیردسته‌های ' + item.label}
          onClick={() => { clearTimeout(hover.current); setState(open ? 'closed' : 'open'); }}>
          {mobile && item.label}
          <ChevronDown size={15} aria-hidden />
        </button>
      </div>
      <div id={id} className={styles.reveal} inert={!open} aria-hidden={!open}>
        <div>
          {state !== 'initial' && (
            <div className={styles.descendants}>
              {children.map((child) => <Branch key={child.href} item={child} mobile={mobile}
                term={childTerm} ancestors={path} onNavigate={onNavigate} />)}
              {mobile && destination('همهٔ ' + item.label)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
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
      !needle || normalize(cat.name).includes(needle) || matchesLink(item, needle));
    return (
      <div id={panelId} ref={panelRef} className={styles.panel} tabIndex={-1} onPointerEnter={cancelHover}>
        <div className={styles.info} key={cat.slug}>
          {drillDown && (
            <button type="button" className={styles.back} onClick={() => {
              const previous = matches.indexOf(cat);
              setSlug('');
              requestAnimationFrame(() => root.current?.querySelectorAll<HTMLButtonElement>('button[data-category]')[previous]?.focus());
            }}><ArrowRight size={16} /> همه دسته‌ها</button>
          )}
          {!accordion && (
            <div className={styles.panelHeader}>
              <strong>{cat.name}</strong>
              {link(cat.href, <>{header.viewAllLabel} {cat.name}<ArrowLeft size={15} /></>, styles.all)}
            </div>
          )}
          {links.length > 0 ? (
            <div className={styles.links}>
              {links.map((item, i) => (
                <Branch key={item.href + ':' + i + ':' + needle} item={item} mobile={mobile}
                  ancestors={[cat.href]} term={normalize(cat.name).includes(needle) ? '' : needle} onNavigate={onNavigate} />
              ))}
            </div>
          ) : (
            <div className={styles.emptySubs}>
              <p>مشاهده همه مدل‌های موجود در دسته‌بندی <b>{cat.name}</b></p>
              {link(cat.href, <>رفتن به صفحه {cat.name}<ArrowLeft size={15} /></>, styles.emptyCta)}
            </div>
          )}
          {accordion && link(cat.href, <>{header.viewAllLabel} {cat.name}<ArrowLeft size={16} /></>, styles.all)}
        </div>
        {!mobile && (
          <Link href={cat.href} className={styles.featureCard} onClick={onNavigate}>
            <div className={styles.featureThumb}>
              {cat.imageUrl ? (
                <Photo cat={cat} />
              ) : (
                <div className={styles.featureFallback} />
              )}
            </div>
            <div className={styles.featureMeta}>
              <span className={styles.featureTitle}>{cat.name}</span>
              <span className={styles.featureLink}>مشاهده همه <ArrowLeft size={13} /></span>
            </div>
          </Link>
        )}
      </div>
    );
  }

  const theme = {
    '--accent': 'var(--brand-primary)',
    '--side': header.megaMenuSideBackgroundColor,
    '--line': header.borderColor,
    '--surface': header.megaMenuBackgroundColor,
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
        {link(
          header.sizeHelperHref.replace(/^\/#/, homeHref + '#'),
          <><Ruler size={14} />{header.sizeHelperLabel}</>,
          `${styles.tool} ${styles.toolSize}`,
          'size',
        )}
        {link(
          header.specialOfferHref,
          <><Sparkles size={14} />{header.specialOfferLabel}</>,
          `${styles.tool} ${styles.toolOffer}`,
          'offer',
        )}
      </div>
    </nav>
  );
}
