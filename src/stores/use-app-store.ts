'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { CartItem, Currency, Locale } from '@/types/domain';

const safeBrowserStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // ignore storage errors
    }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore storage errors
    }
  },
};

interface AppState {
  hasHydrated: boolean;
  currentUserId: string | null;
  locale: Locale;
  currency: Currency;
  cart: CartItem[];
  appliedPromoCode: string | null;
  cartDrawerOpen: boolean;

  setHasHydrated: (hydrated: boolean) => void;
  setCurrentUserId: (userId: string | null) => void;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: Currency) => void;
  setCartDrawerOpen: (open: boolean) => void;

  addToCart: (item: CartItem, maxStock: number) => { capped: boolean };
  updateCartQuantity: (variantId: string, quantity: number, maxStock: number) => { capped: boolean };
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  setAppliedPromoCode: (code: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      currentUserId: null,
      locale: 'en',
      currency: 'USD',
      cart: [],
      appliedPromoCode: null,
      cartDrawerOpen: false,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setCurrentUserId: (userId) => set({ currentUserId: userId }),
      setLocale: (locale) => set({ locale }),
      setCurrency: (currency) => set({ currency }),
      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),

      addToCart: (item, maxStock) => {
        const safeMax = Math.max(0, maxStock);
        if (safeMax === 0) return { capped: true };
        const existing = get().cart.find((c) => c.variantId === item.variantId);
        let capped = false;
        if (existing) {
          const desired = existing.quantity + item.quantity;
          const nextQty = Math.min(desired, safeMax);
          capped = desired > safeMax;
          set({
            cart: get().cart.map((c) =>
              c.variantId === item.variantId ? { ...c, quantity: nextQty } : c
            ),
          });
        } else {
          const nextQty = Math.min(item.quantity, safeMax);
          capped = item.quantity > safeMax;
          set({ cart: [...get().cart, { ...item, quantity: nextQty }] });
        }
        return { capped };
      },

      updateCartQuantity: (variantId, quantity, maxStock) => {
        if (quantity <= 0) {
          set({ cart: get().cart.filter((c) => c.variantId !== variantId) });
          return { capped: false };
        }
        const safeMax = Math.max(1, maxStock);
        const capped = quantity > safeMax;
        const clamped = Math.min(quantity, safeMax);
        set({
          cart: get().cart.map((c) =>
            c.variantId === variantId ? { ...c, quantity: clamped } : c
          ),
        });
        return { capped };
      },

      removeFromCart: (variantId) =>
        set({
          cart: get().cart.filter((c) => c.variantId !== variantId),
        }),

      clearCart: () => set({ cart: [], appliedPromoCode: null }),
      setAppliedPromoCode: (code) => set({ appliedPromoCode: code }),
    }),
    {
      name: 'scentora-app-state-v1',
      storage: createJSONStorage(() => safeBrowserStorage),
      skipHydration: true,
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        locale: state.locale,
        currency: state.currency,
        cart: state.cart,
        appliedPromoCode: state.appliedPromoCode,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
