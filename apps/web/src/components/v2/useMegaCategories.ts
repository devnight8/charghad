import { useEffect, useMemo, useState } from 'react';
import { fetchLiveCategoryTree, type LiveCategoryNode } from '@/lib/api';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { HeaderMegaCategory, LiveHeaderSettings, MegaMenuLink } from '@/lib/header-config';

const SLUG_ALIASES: Record<string, string> = {
  'abaya-manto': 'abaya-manteau',
  'hijab-style': 'women-style',
  'wedding-chador': 'wedding',
};

function normalizeCategorySlug(raw: string): string {
  const clean = raw.trim().replace(/^\/+|\/+$/g, '').split('/')[0] || '';
  return SLUG_ALIASES[clean] || clean;
}

export function menuLinks(nodes: LiveCategoryNode[]): MegaMenuLink[] {
  return nodes
    .filter((node) => node.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
    .map((node) => ({
      label: node.name,
      href: '/' + node.slug,
      ...(node.children ? { children: menuLinks(node.children) } : { pendingSlug: node.slug }),
    }));
}

export function useMegaCategories(header: LiveHeaderSettings) {
  const { homeCategories } = useSiteConfig();
  const [liveCategories, setLiveCategories] = useState<LiveCategoryNode[] | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveCategoryTree().then((tree) => {
      if (active && tree && tree.length > 0) {
        setLiveCategories(tree);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return useMemo<HeaderMegaCategory[]>(() => {
    if (!liveCategories || liveCategories.length === 0) {
      return header.megaCategories;
    }

    const bySlug = new Map(header.megaCategories.map((c) => [c.slug, c]));
    const byName = new Map(header.megaCategories.map((c) => [c.name.trim(), c]));

    const featuredOrderBySlug = new Map<string, number>();
    const featuredOrderByTitle = new Map<string, number>();
    (homeCategories.items || []).forEach((item, index) => {
      const slug = normalizeCategorySlug(item.href || '');
      if (slug && !featuredOrderBySlug.has(slug)) {
        featuredOrderBySlug.set(slug, index);
      }
      const title = (item.title || '').trim();
      if (title && !featuredOrderByTitle.has(title)) {
        featuredOrderByTitle.set(title, index);
      }
    });

    const getFeaturedRank = (cat: LiveCategoryNode): number => {
      const normalized = normalizeCategorySlug(cat.slug);
      if (featuredOrderBySlug.has(normalized)) return featuredOrderBySlug.get(normalized)!;
      if (featuredOrderBySlug.has(cat.slug)) return featuredOrderBySlug.get(cat.slug)!;
      const trimmedName = cat.name.trim();
      if (featuredOrderByTitle.has(trimmedName)) return featuredOrderByTitle.get(trimmedName)!;
      return 10000;
    };

    return liveCategories
      .filter((cat) => cat.isActive !== false)
      .sort((a, b) => {
        const rankA = getFeaturedRank(a);
        const rankB = getFeaturedRank(b);
        if (rankA !== rankB) return rankA - rankB;
        return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
      })
      .map((cat) => {
        const matched = byName.get(cat.name.trim()) || bySlug.get(cat.slug)
          || (cat.slug === 'women-style' ? bySlug.get('hijab-style') : undefined);
        const liveChildren = menuLinks(cat.children ?? []);
        const imageUrl = cat.imageUrl || matched?.imageUrl || '';
        const catHref = `/${cat.slug}`;

        return {
          slug: cat.slug,
          name: cat.name,
          href: catHref,
          imageUrl,
          badgeText: cat.badgeText || matched?.badgeText || (liveChildren.length > 0 ? `${liveChildren.length.toLocaleString('fa-IR')} زیردسته` : ''),
          subLinks: liveChildren,
          featuredImage: matched?.featuredImage || imageUrl,
          featuredTitle: matched?.featuredTitle || cat.name,
          featuredSub: matched?.featuredSub || (cat._count?.products ? `${cat._count.products.toLocaleString('fa-IR')} محصول فعال` : 'مشاهده محصولات این دسته‌بندی'),
          featuredPrice: matched?.featuredPrice || '',
          featuredHref: matched?.featuredHref || catHref,
        };
      });
  }, [liveCategories, header.megaCategories, homeCategories.items]);
}
