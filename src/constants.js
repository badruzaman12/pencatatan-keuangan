export const STORAGE_KEY = 'ruanguang-data-v1';
export const EXCHANGE_RATE_CACHE_KEY = 'ruanguang-usd-idr-cache-v1';

export const CATEGORY_META = {
  expense: [
    { name: 'Makanan', icon: '☕', color: '#f5ae69' },
    { name: 'Transportasi', icon: '⌁', color: '#8f9cf3' },
    { name: 'Belanja', icon: '◇', color: '#ec8ea0' },
    { name: 'Tagihan', icon: '▣', color: '#62c7b1' },
    { name: 'Hiburan', icon: '♫', color: '#c18ee5' },
    { name: 'Kesehatan', icon: '✚', color: '#67b4df' },
    { name: 'Lainnya', icon: '•••', color: '#a5adbb' }
  ],
  income: [
    { name: 'Gaji', icon: '▤', color: '#62c7b1' },
    { name: 'Bonus', icon: '✦', color: '#f5ae69' },
    { name: 'Investasi', icon: '↗', color: '#8f9cf3' },
    { name: 'Lainnya', icon: '•••', color: '#a5adbb' }
  ]
};

export const CATEGORY_COLORS = [
  '#c5ed70',
  '#f28e86',
  '#8f9cf3',
  '#f3bb6a',
  '#69c5af',
  '#c18ee5',
  '#71b9df'
];

export const CATEGORY_ICONS = Object.fromEntries(
  [...CATEGORY_META.expense, ...CATEGORY_META.income].map(category => [
    category.name,
    category.icon
  ])
);
