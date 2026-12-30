export * from './shipping';
export * from './sizing';

export const BRAND_CONFIG = {
  name: 'حجاب‌سرای چارقد',
  enName: 'Charghad Hejab',
  phonePrimary: '09162913501',
  phoneSecondary: '09162130090',
  supportHours: 'پاسخگویی از 9 الی 22',
  currency: 'تومان',
  colors: {
    primary: '#e4097f',
    primaryHover: '#cc087d',
    secondary: '#898989',
    background: '#ffffff',
    surface: '#f7f7f7',
    footerBg: '#32373c',
    heading: '#242424',
    title: '#333333',
    body: '#777777',
    border: '#d5d8dc',
    success: '#459647',
    warning: '#e0b252',
    star: '#eabe12',
  },
} as const;

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type SortOption = 'popular' | 'rating' | 'newest' | 'price_asc' | 'price_desc';
