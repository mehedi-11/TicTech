import { create } from 'zustand';

const STORAGE_KEY = 'tictech_compare';
const MAX_COMPARE = 4;

const readCompare = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

const writeCompare = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export const useCompareStore = create((set, get) => ({
  items: readCompare(),

  isCompared: (productId) => get().items.some((i) => i.id === productId),

  toggleCompare: (product) => {
    const current = get().items;
    const exists = current.some((i) => i.id === product.id);
    if (exists) {
      const next = current.filter((i) => i.id !== product.id);
      writeCompare(next);
      set({ items: next });
      return { added: false };
    }

    if (current.length >= MAX_COMPARE) {
      return { limitReached: true };
    }

    const slim = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      primary_image: product.primary_image || '',
    };
    const next = [...current, slim];
    writeCompare(next);
    set({ items: next });
    return { added: true };
  },

  removeCompare: (productId) => {
    const next = get().items.filter((i) => i.id !== productId);
    writeCompare(next);
    set({ items: next });
  },

  clearCompare: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ items: [] });
  },
}));
