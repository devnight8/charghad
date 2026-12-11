export const EDIT_QUERY = {
  product: 'editProduct',
  category: 'editCategory',
  article: 'editArticle',
} as const;

export type EditKind = keyof typeof EDIT_QUERY;

export const EDIT_TAB = {
  product: 'products',
  category: 'categories-seo',
  article: 'magazine-cms',
} as const;

export const STOREFRONT_ADMIN_TABS = [
  'products', 'categories-seo', 'magazine-cms', 'header-settings',
  'footer-settings', 'banners', 'videos', 'site-settings', 'seo-studio',
] as const;
