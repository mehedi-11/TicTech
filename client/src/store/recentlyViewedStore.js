import { create } from 'zustand';

const STORAGE_KEY = 'tictech_recently_viewed';
const MAX_ITEMS = 8;

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

export const useRecentlyViewedStore = create((set, get) => ({
  items: readRecent(),

  addViewed: (product) => {
    if (!product?.id) return;
    const filtered = get().items.filter((i) => i.id !== product.id);
    const next = [product, ...filtered].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    set({ items: next });
  },
}));
