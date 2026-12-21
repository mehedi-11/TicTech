import { create } from 'zustand';
import api from '../services/axios.js';

const STORAGE_KEY = 'tictech_cart';

const readGuestCart = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

const isLoggedIn = () => Boolean(localStorage.getItem('tictech_token'));

export const useCartStore = create((set, get) => ({
  items: readGuestCart(),
  isDrawerOpen: false,
  coupon: null,

  openDrawer: () => set({ isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false }),

  setCoupon: (coupon) => set({ coupon }),
  clearCoupon: () => set({ coupon: null }),

  getItemCount: () =>
    get().items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),

  getSubtotal: () =>
    get().items.reduce(
      (sum, item) =>
        sum + (Number(item.unitPrice ?? item.price) || 0) * (Number(item.quantity) || 1),
      0
    ),

  fetchCart: async () => {
    if (!isLoggedIn()) {
      set({ items: readGuestCart() });
      return;
    }
    try {
      const { data } = await api.get('/cart');
      set({ items: data.items || [] });
    } catch {
      // Keep current state on network failure
    }
  },

  mergeGuestCart: async () => {
    if (!isLoggedIn()) return;
    const guestItems = readGuestCart();
    try {
      if (guestItems.length > 0) {
        const payload = guestItems.map((i) => ({
          productId: i.productId,
          variantId: i.variant?.id || i.variantId || null,
          quantity: i.quantity,
        }));
        const { data } = await api.post('/cart/merge', { items: payload });
        localStorage.removeItem(STORAGE_KEY);
        set({ items: data.items || [] });
      } else {
        await get().fetchCart();
      }
    } catch {
      await get().fetchCart();
    }
  },

  addItem: async (product, quantity = 1, variant = null) => {
    const availableStock = Number(variant?.stock ?? product.stock ?? 0);
    if (availableStock <= 0) {
      throw new Error('This product is currently out of stock');
    }

    if (isLoggedIn()) {
      const { data } = await api.post('/cart/items', {
        productId: product.id,
        variantId: variant?.id || null,
        quantity,
      });
      set({ items: data.items || [], isDrawerOpen: true });
      return;
    }

    const items = [...get().items];
    const key = `${product.id}-${variant?.id || 'base'}`;
    const idx = items.findIndex((i) => i.key === key);
    const currentQty = idx > -1 ? items[idx].quantity : 0;
    const nextQty = currentQty + quantity;

    if (nextQty > availableStock) {
      throw new Error(`Only ${availableStock} unit(s) available in stock`);
    }

    const unitPrice = Number(variant?.price ?? product.discount_price ?? product.price);
    if (idx > -1) {
      items[idx] = {
        ...items[idx],
        quantity: nextQty,
        unitPrice,
        availableStock,
        lineTotal: unitPrice * nextQty,
      };
    } else {
      items.unshift({
        id: key,
        key,
        productId: product.id,
        variantId: variant?.id || null,
        slug: product.slug,
        name: product.name,
        unitPrice,
        availableStock,
        image: product.primary_image || '',
        variant: variant
          ? { id: variant.id, color: variant.color, storage: variant.storage, sku: variant.sku }
          : null,
        quantity: nextQty,
        lineTotal: unitPrice * nextQty,
      });
    }

    writeGuestCart(items);
    set({ items, isDrawerOpen: true });
  },

  updateQuantity: async (item, nextQuantity) => {
    if (nextQuantity < 1) return;

    if (isLoggedIn()) {
      const { data } = await api.put(`/cart/items/${item.id}`, {
        quantity: nextQuantity,
      });
      set({ items: data.items || [] });
      return;
    }

    if (item.availableStock !== undefined && nextQuantity > item.availableStock) {
      throw new Error(`Only ${item.availableStock} unit(s) available in stock`);
    }

    const items = get().items.map((i) =>
      i.id === item.id
        ? {
            ...i,
            quantity: nextQuantity,
            lineTotal: (Number(i.unitPrice) || 0) * nextQuantity,
          }
        : i
    );
    writeGuestCart(items);
    set({ items });
  },

  removeItem: async (item) => {
    if (isLoggedIn()) {
      const { data } = await api.delete(`/cart/items/${item.id}`);
      set({ items: data.items || [] });
      return;
    }

    const items = get().items.filter((i) => i.id !== item.id);
    writeGuestCart(items);
    set({ items });
  },

  clearCart: async () => {
    if (isLoggedIn()) {
      await api.delete('/cart');
      set({ items: [], coupon: null });
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    set({ items: [], coupon: null });
  },

  resetLocalOnLogout: () => {
    set({ items: readGuestCart(), coupon: null });
  },
}));
