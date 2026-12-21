import { create } from 'zustand';
import api from '../services/axios.js';

const STORAGE_KEY = 'tictech_wishlist';

const readGuestWishlist = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

const writeGuestWishlist = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

const isLoggedIn = () => Boolean(localStorage.getItem('tictech_token'));

export const useWishlistStore = create((set, get) => ({
  items: readGuestWishlist(),

  isWishlisted: (productId) => get().items.some((i) => i.id === productId),

  fetchWishlist: async () => {
    if (!isLoggedIn()) {
      set({ items: readGuestWishlist() });
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      set({ items: data.items || [] });
    } catch {
      // Keep current state
    }
  },

  toggleItem: async (product) => {
    if (isLoggedIn()) {
      const { data } = await api.post('/wishlist/toggle', { productId: product.id });
      set({ items: data.items || [] });
      return data.added;
    }

    const current = get().items;
    const exists = current.some((i) => i.id === product.id);
    const next = exists
      ? current.filter((i) => i.id !== product.id)
      : [product, ...current];
    writeGuestWishlist(next);
    set({ items: next });
    return !exists;
  },

  resetLocalOnLogout: () => {
    set({ items: readGuestWishlist() });
  },
}));
