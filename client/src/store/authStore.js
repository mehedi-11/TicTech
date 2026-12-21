import { create } from 'zustand';
import api from '../services/axios.js';
import { useCartStore } from './cartStore.js';
import { useWishlistStore } from './wishlistStore.js';

export const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('tictech_token') || null,
  isAuthenticated: false,
  isCheckingAuth: true,
  isAuthModalOpen: false,
  authModalTab: 'login',

  openAuthModal: (tab = 'login') =>
    set({ isAuthModalOpen: true, authModalTab: tab }),

  closeAuthModal: () => set({ isAuthModalOpen: false }),

  setAuthModalTab: (tab) => set({ authModalTab: tab }),

  clearAuth: () => {
    localStorage.removeItem('tictech_token');
    set({ user: null, token: null, isAuthenticated: false, isCheckingAuth: false });
  },

  fetchMe: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, isAuthenticated: true, isCheckingAuth: false });
      await Promise.all([
        useCartStore.getState().mergeGuestCart(),
        useWishlistStore.getState().fetchWishlist(),
      ]);
    } catch {
      localStorage.removeItem('tictech_token');
      set({ user: null, token: null, isAuthenticated: false, isCheckingAuth: false });
    }
  },

  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    if (data.token) {
      localStorage.setItem('tictech_token', data.token);
    }
    set({
      user: data.user,
      token: data.token || null,
      isAuthenticated: true,
      isAuthModalOpen: false,
    });
    await Promise.all([
      useCartStore.getState().mergeGuestCart(),
      useWishlistStore.getState().fetchWishlist(),
    ]);
    return data;
  },

  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) {
      localStorage.setItem('tictech_token', data.token);
    }
    set({
      user: data.user,
      token: data.token || null,
      isAuthenticated: true,
      isAuthModalOpen: false,
    });
    await Promise.all([
      useCartStore.getState().mergeGuestCart(),
      useWishlistStore.getState().fetchWishlist(),
    ]);
    return data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('tictech_token');
      set({ user: null, token: null, isAuthenticated: false });
      useCartStore.getState().resetLocalOnLogout();
      useWishlistStore.getState().resetLocalOnLogout();
    }
  },
}));
