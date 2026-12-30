'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import { AdminSubTabs, useAdminSubTab } from '@/components/admin/AdminSubTabs';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  LayoutTemplate,
  Menu,
  Monitor,
  Palette,
  Plus,
  Save,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DEFAULT_HEADER_SETTINGS,
  resolveMegaMenuLayout,
  HeaderMegaCategory,
  HeaderMenuLink,
  HeaderNavItem,
  LiveHeaderSettings,
} from '@/lib/header-config';

import { useMegaCategories } from '@/components/v2/useMegaCategories';
import { MegaMenu } from '@/components/v2/MegaMenu';
import { MegaMenuPicker } from './MegaMenuPicker';

type AdminHeaderSettingsTabProps = {
  settings: Record<string, Record<string, unknown>>;
  apiBase: string;
  token: string;
  onRefresh: () => void;
};

const HEADER_SECTIONS = ['appearance', 'promo', 'navigation', 'mega-menu'] as const;
type HeaderSection = (typeof HEADER_SECTIONS)[number];

const inputClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100';
const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-bold text-stone-700 transition hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50';

function getInitialHeaderSettings(
  settings: AdminHeaderSettingsTabProps['settings'],
): LiveHeaderSettings {
  const saved = settings.header as Partial<LiveHeaderSettings> | undefined;
  const generalPromo = settings.general?.promoText;
  const fallbackMessages =
    typeof generalPromo === 'string'
      ? [generalPromo, ...DEFAULT_HEADER_SETTINGS.promoMessages.slice(1)]
      : DEFAULT_HEADER_SETTINGS.promoMessages;

  if (!saved) {
    return { ...DEFAULT_HEADER_SETTINGS, promoMessages: fallbackMessages };
  }

  return {
    ...DEFAULT_HEADER_SETTINGS,
    ...saved,
    megaMenuLayout: resolveMegaMenuLayout(saved.megaMenuLayout),
    mobileMegaMenuLayout: resolveMegaMenuLayout(saved.mobileMegaMenuLayout, 'mobile'),
    promoMessages: Array.isArray(saved.promoMessages)
      ? saved.promoMessages.filter((message): message is string => typeof message === 'string')
      : fallbackMessages,
    navItems: Array.isArray(saved.navItems) ? saved.navItems : DEFAULT_HEADER_SETTINGS.navItems,
    megaCategories: Array.isArray(saved.megaCategories)
      ? saved.megaCategories.map((category) => ({
          ...category,
          subLinks: Array.isArray(category.subLinks) ? category.subLinks : [],
        }))
      : DEFAULT_HEADER_SETTINGS.megaCategories,
  };
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  dir?: 'rtl' | 'ltr';
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-stone-600">{label}</span>
      <input
        className={inputClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        dir={dir}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5">
      <span className="text-xs font-bold text-stone-600">{label}</span>
      <span className="flex items-center gap-2">
        <input
          aria-label={label}
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          className="w-24 rounded-lg border border-stone-200 px-2 py-1.5 text-left text-xs text-stone-700 outline-none focus:border-pink-400"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          dir="ltr"
        />
      </span>
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-3">
      <span className="text-sm font-semibold text-stone-700">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-pink-600"
      />
    </label>
  );
}

function HeaderLivePreview({ settings, phone, categories }: { settings: LiveHeaderSettings; phone: string; categories: HeaderMegaCategory[] }) {
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop');
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const previewMessage = (settings.promoMessages[0] || '').replaceAll('{phone}', phone);
  const utilityClass = 'flex h-8 w-8 items-center justify-center rounded-full';

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-pink-600" />
          <div>
            <h3 className="text-sm font-black text-stone-800">پیش‌نمایش زنده سربرگ</h3>
            <p className="mt-0.5 text-xs text-stone-500">با تغییر تنظیمات، این نمونه هم‌زمان به‌روزرسانی می‌شود.</p>
          </div>
        </div>
        <div className="flex rounded-xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('desktop');
              setMenuOpen(false);
              setHoveredNavId(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              mode === 'desktop' ? 'bg-white text-pink-700 shadow-sm' : 'text-stone-500'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            دسکتاپ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('mobile');
              setMenuOpen(false);
              setHoveredNavId(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              mode === 'mobile' ? 'bg-white text-pink-700 shadow-sm' : 'text-stone-500'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            موبایل
          </button>
        </div>
      </div>

      <div className="bg-stone-50 p-4 sm:p-5">
        <div
          className={`mx-auto overflow-hidden rounded-xl border shadow-sm ${
            mode === 'mobile' ? 'max-w-[390px]' : 'max-w-5xl'
          }`}
          style={{ borderColor: settings.borderColor, backgroundColor: settings.backgroundColor }}
          dir="rtl"
          onMouseLeave={() => {
            setMenuOpen(false);
            setHoveredNavId(null);
          }}
        >
          {settings.showPromoBar && (
            <div
              className="px-3 py-2 text-center text-[11px] font-semibold"
              style={{
                background: `linear-gradient(to left, ${settings.promoGradientStart}, ${settings.promoGradientMiddle}, ${settings.promoGradientEnd})`,
                color: settings.promoTextColor,
              }}
            >
              {previewMessage || 'متن نوار اطلاع‌رسانی'}
            </div>
          )}

          <div
            className={`flex min-h-[68px] items-center justify-between gap-3 px-4 ${
              mode === 'mobile' ? 'py-3' : 'py-2'
            }`}
            style={{ color: settings.textColor }}
          >
            {mode === 'mobile' && settings.showMobileMenu && (
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ color: settings.textColor, backgroundColor: settings.navBackgroundColor }}
                aria-label={settings.mobileMenuLabel}
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <img src={settings.logoUrl} alt="پیش‌نمایش لوگو" className="h-9 max-w-36 object-contain" />
            </div>

            {mode === 'desktop' ? (
              <nav
                className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden rounded-full p-1"
                style={{ backgroundColor: settings.navBackgroundColor }}
              >
                {settings.navItems
                  .filter((item) => item.isActive)
                  .map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onMouseEnter={() => {
                        setHoveredNavId(item.id);
                        if (item.hasMegaMenu) setMenuOpen(true);
                      }}
                      onFocus={() => {
                        setHoveredNavId(item.id);
                        if (item.hasMegaMenu) setMenuOpen(true);
                      }}
                      onBlur={() => setHoveredNavId(null)}
                      onClick={() => setMenuOpen(item.hasMegaMenu)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition-colors"
                      style={{
                        backgroundColor:
                          hoveredNavId === item.id || (item.hasMegaMenu && menuOpen)
                            ? settings.accentColor
                            : 'transparent',
                        color:
                          hoveredNavId === item.id || (item.hasMegaMenu && menuOpen)
                            ? '#ffffff'
                            : settings.textColor,
                      }}
                    >
                      {item.label || 'گزینه منو'}
                      {item.hasMegaMenu && <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  ))}
              </nav>
            ) : (
              <div className="flex items-center gap-1">
                {settings.showSearch && (
                  <span className={utilityClass} style={{ color: settings.textColor }}>
                    <Search className="h-4 w-4" />
                  </span>
                )}
                {settings.showCart && (
                  <span className={utilityClass} style={{ color: settings.textColor }}>
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                )}
              </div>
            )}

            {mode === 'desktop' && (
              <div className="hidden items-center gap-1 sm:flex">
                {settings.showSearch && (
                  <span className={utilityClass} style={{ color: settings.textColor }}>
                    <Search className="h-4 w-4" />
                  </span>
                )}
                {settings.showAccount && (
                  <span
                    className="inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[10px] font-bold"
                    style={{ color: settings.textColor, borderColor: settings.borderColor }}
                  >
                    <User className="h-3.5 w-3.5" />
                    {settings.guestAccountLabel}
                  </span>
                )}
                {settings.showCart && (
                  <span className={utilityClass} style={{ color: settings.textColor }}>
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                )}
              </div>
            )}
          </div>

          {menuOpen && (
            <div className="max-h-[35dvh] overflow-y-auto border-t" style={{ borderColor: settings.borderColor }}>
              {mode === 'mobile' && settings.navItems.filter((item) => item.isActive && !item.hasMegaMenu).map((item) => (
                <div key={item.id} className="px-3 py-2 text-xs font-bold" style={{ color: settings.textColor }}>
                  {item.label}
                </div>
              ))}
              <MegaMenu device={mode} header={settings} categories={categories} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function AdminHeaderSettingsTab({
  settings,
  settingsStatus = 'ready',
  apiBase,
  token,
  onRefresh,
}: AdminHeaderSettingsTabProps & { settingsStatus?: 'loading' | 'ready' | 'error' }) {
  const [draft, setDraft] = useState<LiveHeaderSettings>(() => getInitialHeaderSettings(settings));
  const categories = useMegaCategories(draft);
  const { activeTab: section, setActiveTab: setSection } = useAdminSubTab<HeaderSection>(
    'headerTab',
    HEADER_SECTIONS,
    'appearance',
  );
  const [selectedCategorySlug, setSelectedCategorySlug] = useState(
    () => getInitialHeaderSettings(settings).megaCategories[0]?.slug || '',
  );
  const [saving, setSaving] = useState(false);
  const lastHeaderSigRef = useRef<string>('');

  useEffect(() => {
    if (settingsStatus !== 'ready') return;
    const sig = JSON.stringify(settings.header ?? null);
    if (sig === lastHeaderSigRef.current) return;
    lastHeaderSigRef.current = sig;
    const next = getInitialHeaderSettings(settings);
    setDraft(next);
    setSelectedCategorySlug((current) =>
      next.megaCategories.some((category) => category.slug === current)
        ? current
        : next.megaCategories[0]?.slug || '',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.header, settingsStatus]);

  const update = <K extends keyof LiveHeaderSettings>(key: K, value: LiveHeaderSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const updateNavItem = (index: number, patch: Partial<HeaderNavItem>) => {
    setDraft((current) => ({
      ...current,
      navItems: current.navItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const moveNavItem = (index: number, direction: -1 | 1) => {
    setDraft((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.navItems.length) return current;
      const navItems = [...current.navItems];
      [navItems[index], navItems[target]] = [navItems[target], navItems[index]];
      return { ...current, navItems };
    });
  };

  const selectedCategoryIndex = draft.megaCategories.findIndex(
    (category) => category.slug === selectedCategorySlug,
  );
  const selectedCategory =
    selectedCategoryIndex >= 0 ? draft.megaCategories[selectedCategoryIndex] : undefined;

  const updateCategory = (index: number, patch: Partial<HeaderMegaCategory>) => {
    setDraft((current) => ({
      ...current,
      megaCategories: current.megaCategories.map((category, categoryIndex) =>
        categoryIndex === index ? { ...category, ...patch } : category,
      ),
    }));
  };

  const updateCategoryLink = (
    categoryIndex: number,
    linkIndex: number,
    patch: Partial<HeaderMenuLink>,
  ) => {
    const category = draft.megaCategories[categoryIndex];
    if (!category) return;
    updateCategory(categoryIndex, {
      subLinks: category.subLinks.map((link, index) =>
        index === linkIndex ? { ...link, ...patch } : link,
      ),
    });
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات سربرگ هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    if (draft.navItems.some((item) => !item.label.trim() || !item.href.trim())) {
      toast.error('متن و نشانی همه گزینه‌های منو را تکمیل کنید یا ردیف ناقص را حذف کنید.');
      setSection('navigation');
      return;
    }
    if (
      draft.megaCategories.some(
        (category) =>
          !category.name.trim() ||
          !category.slug.trim() ||
          !category.href.trim() ||
          category.subLinks.some((link) => !link.label.trim() || !link.href.trim()),
      )
    ) {
      toast.error('نام، نشانی و پیوندهای دسته‌بندی مگامنو را تکمیل کنید یا ردیف ناقص را حذف کنید.');
      setSection('mega-menu');
      return;
    }
    if (new Set(draft.megaCategories.map((category) => category.slug.trim())).size !== draft.megaCategories.length) {
      toast.error('شناسه هر دسته مگامنو باید یکتا باشد.');
      setSection('mega-menu');
      return;
    }
    if (draft.promoMessages.length === 0 || draft.promoMessages.some((message) => !message.trim())) {
      toast.error('متن پیام‌های نوار اطلاع‌رسانی را تکمیل کنید یا پیام خالی را حذف کنید.');
      setSection('promo');
      return;
    }
    const colors = [
      draft.promoGradientStart,
      draft.promoGradientMiddle,
      draft.promoGradientEnd,
      draft.promoTextColor,
      draft.backgroundColor,
      draft.textColor,
      draft.borderColor,
      draft.accentColor,
      draft.navBackgroundColor,
      draft.megaMenuBackgroundColor,
      draft.megaMenuSideBackgroundColor,
      draft.megaMenuTextColor,
    ];
    if (colors.some((color) => !/^#[0-9a-f]{6}$/i.test(color))) {
      toast.error('کد رنگ‌ها باید به‌شکل هگزادسیمال، مانند #e4097f، وارد شود.');
      setSection('appearance');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: 'header', value: draft }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
          error.message || `ذخیره تنظیمات سربرگ انجام نشد (کد ${response.status}).`,
        );
      }
      toast.success('تنظیمات سربرگ و منوها ذخیره شد.');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form id="admin-header-settings-form" onSubmit={handleSave} className="space-y-5" dir="rtl">
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <h2 className="text-lg font-black text-stone-900">مدیریت سربرگ و منوها</h2>
            <p className="mt-1 text-sm text-stone-500">
              محتوای هدر، رنگ‌ها، منوی موبایل و مگامنو را از یک بخش کنترل کنید.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-pink-700 disabled:opacity-60"
          >
            {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Save className="h-4 w-4" />}
            {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
          </button>
        </div>
      </div>

      <AdminSubTabs<HeaderSection>
        ariaLabel="بخش‌های سربرگ و منو"
        activeTab={section}
        onChange={setSection}
        tabs={[
          { id: 'appearance', label: 'ظاهر و رنگ‌ها', icon: Palette },
          {
            id: 'promo',
            label: 'نوار اطلاع‌رسانی بالا',
            icon: Eye,
            badge: draft.showPromoBar ? draft.promoMessages.length : 'خاموش',
            badgeTone: draft.showPromoBar ? 'emerald' : 'neutral',
          },
          {
            id: 'navigation',
            label: 'منوی اصلی',
            icon: Menu,
            badge: draft.navItems.length > 0 ? draft.navItems.length : undefined,
          },
          {
            id: 'mega-menu',
            label: 'مگامنو و دسته‌ها',
            icon: LayoutTemplate,
            badge: draft.megaCategories.length > 0 ? draft.megaCategories.length : undefined,
          },
        ]}
      />

      {section === 'mega-menu' ? (
        <MegaMenuPicker
          header={draft}
          categories={categories}
          saved={{
            desktop: resolveMegaMenuLayout(settings.header?.megaMenuLayout),
            mobile: resolveMegaMenuLayout(settings.header?.mobileMegaMenuLayout, 'mobile'),
          }}
          onChange={(device, layout) => update(device === 'mobile' ? 'mobileMegaMenuLayout' : 'megaMenuLayout', layout)}
        />
      ) : (
        <HeaderLivePreview settings={draft} categories={categories} phone={String(settings.general?.phonePrimary || '')} />
      )}

      {(section === 'appearance' || section === 'promo') && (
        <div className="space-y-5">
          <section className={section === 'appearance' ? 'rounded-2xl border border-stone-200 bg-white p-5' : 'hidden'}>
            <h3 className="mb-4 text-sm font-black text-stone-800">هویت و رنگ‌های هدر</h3>
            <div className="max-w-xl">
              <Field label="نشانی لوگو" value={draft.logoUrl} onChange={(value) => update('logoUrl', value)} dir="ltr" />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ColorField label="پس‌زمینه هدر" value={draft.backgroundColor} onChange={(value) => update('backgroundColor', value)} />
              <ColorField label="متن هدر" value={draft.textColor} onChange={(value) => update('textColor', value)} />
              <ColorField label="رنگ تأکیدی و انتخاب" value={draft.accentColor} onChange={(value) => update('accentColor', value)} />
              <ColorField label="خط جداکننده" value={draft.borderColor} onChange={(value) => update('borderColor', value)} />
              <ColorField label="پس‌زمینه منوی اصلی" value={draft.navBackgroundColor} onChange={(value) => update('navBackgroundColor', value)} />
              <ColorField label="پس‌زمینه پنل مگامنو" value={draft.megaMenuBackgroundColor} onChange={(value) => update('megaMenuBackgroundColor', value)} />
              <ColorField label="پس‌زمینه ستون دسته‌ها" value={draft.megaMenuSideBackgroundColor} onChange={(value) => update('megaMenuSideBackgroundColor', value)} />
              <ColorField label="متن مگامنو" value={draft.megaMenuTextColor} onChange={(value) => update('megaMenuTextColor', value)} />
            </div>
          </section>

          <section className={section === 'promo' ? 'rounded-2xl border border-stone-200 bg-white p-5' : 'hidden'}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-stone-800">نوار اطلاع‌رسانی بالا</h3>
                <p className="mt-1 text-xs text-stone-500">پیام‌ها به‌صورت چرخشی در بالای سایت نمایش داده می‌شوند.</p>
              </div>
              <Toggle label="نمایش نوار" checked={draft.showPromoBar} onChange={(checked) => update('showPromoBar', checked)} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="ساعات پاسخگویی" value={draft.supportHours} onChange={(value) => update('supportHours', value)} />
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-stone-600">فاصله جابه‌جایی پیام (میلی‌ثانیه)</span>
                <input
                  className={inputClass}
                  type="number"
                  min={1500}
                  max={30000}
                  step={500}
                  value={draft.promoIntervalMs}
                  onChange={(event) => update('promoIntervalMs', Number(event.target.value) || 4200)}
                  dir="ltr"
                />
              </label>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <ColorField label="گرادیان - ابتدا" value={draft.promoGradientStart} onChange={(value) => update('promoGradientStart', value)} />
              <ColorField label="گرادیان - میانه" value={draft.promoGradientMiddle} onChange={(value) => update('promoGradientMiddle', value)} />
              <ColorField label="گرادیان - انتها" value={draft.promoGradientEnd} onChange={(value) => update('promoGradientEnd', value)} />
              <ColorField label="رنگ متن نوار" value={draft.promoTextColor} onChange={(value) => update('promoTextColor', value)} />
            </div>
            <div className="mt-4 space-y-2">
              {draft.promoMessages.map((message, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    className={inputClass}
                    value={message}
                    onChange={(event) =>
                      update(
                        'promoMessages',
                        draft.promoMessages.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item,
                        ),
                      )
                    }
                    placeholder="متن پیام"
                  />
                  <button
                    type="button"
                    aria-label="حذف پیام"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                    onClick={() => update('promoMessages', draft.promoMessages.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={buttonClass}
                onClick={() => update('promoMessages', [...draft.promoMessages, ''])}
              >
                <Plus className="h-4 w-4" />
                افزودن پیام
              </button>
              <p className="text-xs text-stone-400">برای درج شماره پشتیبانی از عبارت {'{phone}'} استفاده کنید.</p>
            </div>
          </section>

          <section className={section === 'appearance' ? 'rounded-2xl border border-stone-200 bg-white p-5' : 'hidden'}>
            <h3 className="mb-4 text-sm font-black text-stone-800">اجزای قابل نمایش و متن‌های کاربری</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Toggle label="جستجو" checked={draft.showSearch} onChange={(checked) => update('showSearch', checked)} />
              <Toggle label="علاقه‌مندی‌ها" checked={draft.showWishlist} onChange={(checked) => update('showWishlist', checked)} />
              <Toggle label="حساب کاربری" checked={draft.showAccount} onChange={(checked) => update('showAccount', checked)} />
              <Toggle label="سبد خرید" checked={draft.showCart} onChange={(checked) => update('showCart', checked)} />
              <Toggle label="منوی موبایل" checked={draft.showMobileMenu} onChange={(checked) => update('showMobileMenu', checked)} />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="متن جستجو" value={draft.searchLabel} onChange={(value) => update('searchLabel', value)} />
              <Field label="راهنمای جستجو" value={draft.searchPlaceholder} onChange={(value) => update('searchPlaceholder', value)} />
              <Field label="متن ورود / ثبت‌نام" value={draft.guestAccountLabel} onChange={(value) => update('guestAccountLabel', value)} />
              <Field label="متن پنل کاربری" value={draft.accountLabel} onChange={(value) => update('accountLabel', value)} />
              <Field label="متن علاقه‌مندی‌ها" value={draft.wishlistLabel} onChange={(value) => update('wishlistLabel', value)} />
              <Field label="متن سبد خرید" value={draft.cartLabel} onChange={(value) => update('cartLabel', value)} />
              <Field label="عنوان منوی موبایل" value={draft.mobileMenuLabel} onChange={(value) => update('mobileMenuLabel', value)} />
              <Field label="تب منوی موبایل" value={draft.mobileMenuTabLabel} onChange={(value) => update('mobileMenuTabLabel', value)} />
              <Field label="تب دسته‌بندی موبایل" value={draft.mobileCategoriesTabLabel} onChange={(value) => update('mobileCategoriesTabLabel', value)} />
            </div>
          </section>
        </div>
      )}

      {section === 'navigation' && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-stone-800">گزینه‌های منوی اصلی</h3>
              <p className="mt-1 text-xs text-stone-500">ترتیب، متن، پیوند و وضعیت نمایش هر گزینه را تنظیم کنید.</p>
            </div>
            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                update('navItems', [
                  ...draft.navItems,
                  {
                    id: `menu-${Date.now()}`,
                    label: '',
                    href: '',
                    isActive: true,
                    hasMegaMenu: false,
                  },
                ])
              }
            >
              <Plus className="h-4 w-4" />
              افزودن گزینه
            </button>
          </div>
          <div className="space-y-3">
            {draft.navItems.map((item, index) => (
              <div key={item.id} className="rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-stone-500">گزینه {index + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label="انتقال به بالا" disabled={index === 0} className="rounded-lg p-2 text-stone-500 hover:bg-white disabled:opacity-30" onClick={() => moveNavItem(index, -1)}><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" aria-label="انتقال به پایین" disabled={index === draft.navItems.length - 1} className="rounded-lg p-2 text-stone-500 hover:bg-white disabled:opacity-30" onClick={() => moveNavItem(index, 1)}><ArrowDown className="h-4 w-4" /></button>
                    <button type="button" aria-label="حذف گزینه" className="rounded-lg p-2 text-rose-500 hover:bg-rose-50" onClick={() => update('navItems', draft.navItems.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="عنوان" value={item.label} onChange={(value) => updateNavItem(index, { label: value })} />
                  <Field label="نشانی پیوند" value={item.href} onChange={(value) => updateNavItem(index, { href: value })} dir="ltr" />
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Toggle label="نمایش در سایت" checked={item.isActive} onChange={(checked) => updateNavItem(index, { isActive: checked })} />
                  <Toggle
                    label="باز کردن مگامنو"
                    checked={item.hasMegaMenu}
                    onChange={(checked) =>
                      setDraft((current) => ({
                        ...current,
                        navItems: current.navItems.map((navItem, navIndex) => ({
                          ...navItem,
                          hasMegaMenu: navIndex === index ? checked : false,
                        })),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
            {draft.navItems.length === 0 && (
              <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
                منویی تعریف نشده است؛ برای شروع یک گزینه اضافه کنید.
              </p>
            )}
          </div>
        </section>
      )}

      {section === 'mega-menu' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-black text-stone-800">عنوان‌ها و پیوندهای مگامنو</h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="عنوان فهرست دسته‌ها" value={draft.megaMenuTitle} onChange={(value) => update('megaMenuTitle', value)} />
              <Field label="متن مشاهده همه" value={draft.viewAllLabel} onChange={(value) => update('viewAllLabel', value)} />
              <Field label="نشان کارت ویژه" value={draft.featuredBadgeLabel} onChange={(value) => update('featuredBadgeLabel', value)} />
              <Field label="دستیار انتخاب قد چادر" value={draft.sizeHelperLabel} onChange={(value) => update('sizeHelperLabel', value)} />
              <Field label="پیوند دستیار قد" value={draft.sizeHelperHref} onChange={(value) => update('sizeHelperHref', value)} dir="ltr" />
              <Field label="متن پیشنهاد ویژه" value={draft.specialOfferLabel} onChange={(value) => update('specialOfferLabel', value)} />
              <Field label="پیوند پیشنهاد ویژه" value={draft.specialOfferHref} onChange={(value) => update('specialOfferHref', value)} dir="ltr" />
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
            <section className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-stone-800">دسته‌های مگامنو</h3>
                  <p className="mt-1 text-xs text-stone-500">ترتیب فهرست سمت راست</p>
                </div>
                <button
                  type="button"
                  aria-label="افزودن دسته"
                  className="rounded-lg bg-pink-50 p-2 text-pink-700 hover:bg-pink-100"
                  onClick={() => {
                    const category: HeaderMegaCategory = {
                      slug: `category-${Date.now()}`,
                      name: 'دسته جدید',
                      href: '/shop',
                      imageUrl: '',
                      badgeText: '',
                      subLinks: [],
                      featuredTitle: 'محصول ویژه',
                      featuredSub: '',
                      featuredPrice: '',
                      featuredHref: '/shop',
                      featuredImage: '',
                    };
                    update('megaCategories', [...draft.megaCategories, category]);
                    setSelectedCategorySlug(category.slug);
                  }}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-1.5">
                {draft.megaCategories.map((category, index) => (
                  <div
                    key={category.slug}
                    className={`flex items-center gap-1 rounded-xl p-1 ${
                      category.slug === selectedCategorySlug ? 'bg-pink-50' : 'hover:bg-stone-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategorySlug(category.slug)}
                      className={`min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-right text-sm font-bold ${
                        category.slug === selectedCategorySlug ? 'text-pink-700' : 'text-stone-700'
                      }`}
                    >
                      {category.name || 'بدون عنوان'}
                    </button>
                    <button
                      type="button"
                      aria-label="انتقال دسته به بالا"
                      disabled={index === 0}
                      className="rounded-md p-1.5 text-stone-400 hover:bg-white disabled:opacity-25"
                      onClick={() =>
                        setDraft((current) => {
                          const target = index - 1;
                          if (target < 0) return current;
                          const megaCategories = [...current.megaCategories];
                          [megaCategories[index], megaCategories[target]] = [
                            megaCategories[target],
                            megaCategories[index],
                          ];
                          return { ...current, megaCategories };
                        })
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="انتقال دسته به پایین"
                      disabled={index === draft.megaCategories.length - 1}
                      className="rounded-md p-1.5 text-stone-400 hover:bg-white disabled:opacity-25"
                      onClick={() =>
                        setDraft((current) => {
                          const target = index + 1;
                          if (target >= current.megaCategories.length) return current;
                          const megaCategories = [...current.megaCategories];
                          [megaCategories[index], megaCategories[target]] = [
                            megaCategories[target],
                            megaCategories[index],
                          ];
                          return { ...current, megaCategories };
                        })
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف دسته"
                      className="rounded-md p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                      onClick={() => {
                        const next = draft.megaCategories.filter((_, itemIndex) => itemIndex !== index);
                        update('megaCategories', next);
                        if (category.slug === selectedCategorySlug) {
                          setSelectedCategorySlug(next[0]?.slug || '');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {draft.megaCategories.length === 0 && (
                  <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500">
                    دسته‌ای اضافه نشده است.
                  </p>
                )}
              </div>
            </section>

            {selectedCategory ? (
              <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5">
                <div>
                  <h3 className="text-sm font-black text-stone-800">ویرایش دسته: {selectedCategory.name}</h3>
                  <p className="mt-1 text-xs text-stone-500">اطلاعات و محتوای ویژه این دسته در مگامنو.</p>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="عنوان دسته"
                    value={selectedCategory.name}
                    onChange={(value) => updateCategory(selectedCategoryIndex, { name: value })}
                  />
                  <Field
                    label="شناسه دسته (slug)"
                    value={selectedCategory.slug}
                    onChange={(value) => {
                      const oldSlug = selectedCategory.slug;
                      updateCategory(selectedCategoryIndex, { slug: value });
                      if (selectedCategorySlug === oldSlug) setSelectedCategorySlug(value);
                    }}
                    dir="ltr"
                  />
                  <Field label="پیوند دسته" value={selectedCategory.href} onChange={(value) => updateCategory(selectedCategoryIndex, { href: value })} dir="ltr" />
                  <Field label="نشانی تصویر دسته" value={selectedCategory.imageUrl} onChange={(value) => updateCategory(selectedCategoryIndex, { imageUrl: value })} dir="ltr" />
                  <Field label="متن زیرعنوان دسته" value={selectedCategory.badgeText} onChange={(value) => updateCategory(selectedCategoryIndex, { badgeText: value })} />
                </div>

                <div className="border-t border-stone-100 pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-black text-stone-800">پیوندهای زیردسته</h4>
                      <p className="mt-1 text-xs text-stone-500">این پیوندها در پنل اصلی مگامنو دیده می‌شوند.</p>
                    </div>
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() =>
                        updateCategory(selectedCategoryIndex, {
                          subLinks: [...selectedCategory.subLinks, { label: '', href: '' }],
                        })
                      }
                    >
                      <Plus className="h-4 w-4" />
                      افزودن پیوند
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedCategory.subLinks.map((link, linkIndex) => (
                      <div key={linkIndex} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                        <input
                          className={inputClass}
                          value={link.label}
                          onChange={(event) => updateCategoryLink(selectedCategoryIndex, linkIndex, { label: event.target.value })}
                          placeholder="متن پیوند"
                        />
                        <input
                          className={inputClass}
                          value={link.href}
                          onChange={(event) => updateCategoryLink(selectedCategoryIndex, linkIndex, { href: event.target.value })}
                          placeholder="نشانی پیوند"
                          dir="ltr"
                        />
                        <button
                          type="button"
                          aria-label="حذف پیوند"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50"
                          onClick={() =>
                            updateCategory(selectedCategoryIndex, {
                              subLinks: selectedCategory.subLinks.filter((_, index) => index !== linkIndex),
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {selectedCategory.subLinks.length === 0 && (
                      <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500">
                        پیوندی برای این دسته تعریف نشده است.
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-stone-100 pt-4">
                  <h4 className="mb-3 text-sm font-black text-stone-800">کارت محصول / پیشنهاد ویژه</h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="عنوان کارت" value={selectedCategory.featuredTitle} onChange={(value) => updateCategory(selectedCategoryIndex, { featuredTitle: value })} />
                    <Field label="توضیح کوتاه" value={selectedCategory.featuredSub} onChange={(value) => updateCategory(selectedCategoryIndex, { featuredSub: value })} />
                    <Field label="قیمت نمایشی" value={selectedCategory.featuredPrice} onChange={(value) => updateCategory(selectedCategoryIndex, { featuredPrice: value })} />
                    <Field label="پیوند کارت" value={selectedCategory.featuredHref} onChange={(value) => updateCategory(selectedCategoryIndex, { featuredHref: value })} dir="ltr" />
                    <Field label="نشانی تصویر کارت" value={selectedCategory.featuredImage} onChange={(value) => updateCategory(selectedCategoryIndex, { featuredImage: value })} dir="ltr" />
                  </div>
                </div>
              </section>
            ) : (
              <section className="flex min-h-56 items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
                برای ویرایش، یک دسته انتخاب کنید یا دسته جدید بسازید.
              </section>
            )}
          </div>
        </div>
      )}

      <AdminStickySaveBar
        saving={saving}
        formId="admin-header-settings-form"
        label="ذخیره تنظیمات سربرگ و منو"
        onSave={() => {
          const el = document.getElementById('admin-header-settings-form') as HTMLFormElement | null;
          el?.requestSubmit();
        }}
      />
    </form>
  );
}
