import { useEffect, useMemo, useState } from 'react';
import { fetchLiveCategoryTree, type LiveCategoryNode } from '@/lib/api';
import type { HeaderMegaCategory, LiveHeaderSettings, MegaMenuLink } from '@/lib/header-config';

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

    return liveCategories
      .filter((cat) => cat.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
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
  }, [liveCategories, header.megaCategories]);
}
