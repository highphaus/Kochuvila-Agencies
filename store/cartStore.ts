'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem, Product, Coupon, StoreSettings } from '@/types';
import { fetchStoreSettings } from '@/lib/api';

interface CartState {
  items: CartItem[];
  savedItems: CartItem[];
  coupon: Coupon | null;
  couponDiscount: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  handlingCharge: number;
  deliveryNotice: string;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  saveForLater: (productId: string) => void;
  moveToCart: (productId: string) => void;
  removeSavedItem: (productId: string) => void;
  clearCart: () => void;
  syncProduct: (product: Product) => void;
  syncDeletedProduct: (idOrSlug: string, secondaryId?: string) => void;
  applyCoupon: (coupon: Coupon, discountAmount: number) => void;
  removeCoupon: () => void;
  fetchSettings: () => Promise<void>;
  setDeliverySettings: (settings: Partial<StoreSettings>) => void;
  getSubtotal: () => number;
  getMrpTotal: () => number;
  getSavings: () => number;
  getDeliveryCharge: () => number;
  getHandlingCharge: () => number;
  getTotal: () => number;
  getItemCount: () => number;
}


export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      savedItems: [],
      coupon: null,
      couponDiscount: 0,
      deliveryCharge: 0,
      freeDeliveryThreshold: 0,
      handlingCharge: 0,
      deliveryNotice: 'Careful doorstep delivery & unboxing across Kerala (Pangode & Kallara Showrooms)',

      fetchSettings: async () => {
        try {
          const s = await fetchStoreSettings();
          if (s) {
            set({
              deliveryCharge: typeof s.deliveryCharge === 'number' ? s.deliveryCharge : 0,
              freeDeliveryThreshold: typeof s.freeDeliveryThreshold === 'number' ? s.freeDeliveryThreshold : 0,
              handlingCharge: typeof s.handlingCharge === 'number' ? s.handlingCharge : 0,
              deliveryNotice: s.deliveryNotice || get().deliveryNotice,
            });
          }
        } catch {
          // keep existing cached settings
        }
      },

      setDeliverySettings: (settings) => {
        set((state) => ({
          deliveryCharge: settings.deliveryCharge !== undefined ? Number(settings.deliveryCharge) : state.deliveryCharge,
          freeDeliveryThreshold:
            settings.freeDeliveryThreshold !== undefined
              ? Number(settings.freeDeliveryThreshold)
              : state.freeDeliveryThreshold,
          handlingCharge: settings.handlingCharge !== undefined ? Number(settings.handlingCharge) : state.handlingCharge,
          deliveryNotice: settings.deliveryNotice !== undefined ? settings.deliveryNotice : state.deliveryNotice,
        }));
      },

      addItem: (product, quantity = 1) => {
        set((state) => {
          const existingIndex = state.items.findIndex(
            (item) => item.product._id === product._id
          );
          if (existingIndex > -1) {
            const updatedItems = [...state.items];
            const newQty = Math.min(
              product.stock,
              updatedItems[existingIndex].quantity + quantity
            );
            updatedItems[existingIndex] = {
              ...updatedItems[existingIndex],
              quantity: newQty,
            };
            return { items: updatedItems };
          } else {
            return {
              items: [
                ...state.items,
                { product, quantity: Math.min(product.stock, quantity) },
              ],
            };
          }
        });
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.product._id !== productId),
        }));
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.product._id === productId
              ? {
                  ...item,
                  quantity: Math.min(item.product.stock, quantity),
                }
              : item
          ),
        }));
      },

      saveForLater: (productId) => {
        set((state) => {
          const itemToSave = state.items.find((i) => i.product._id === productId);
          if (!itemToSave) return state;
          return {
            items: state.items.filter((i) => i.product._id !== productId),
            savedItems: [...state.savedItems.filter((i) => i.product._id !== productId), itemToSave],
          };
        });
      },

      moveToCart: (productId) => {
        set((state) => {
          const itemToMove = state.savedItems.find((i) => i.product._id === productId);
          if (!itemToMove) return state;
          return {
            savedItems: state.savedItems.filter((i) => i.product._id !== productId),
            items: [...state.items.filter((i) => i.product._id !== productId), itemToMove],
          };
        });
      },

      removeSavedItem: (productId) => {
        set((state) => ({
          savedItems: state.savedItems.filter((i) => i.product._id !== productId),
        }));
      },

      clearCart: () => {
        set({ items: [], coupon: null, couponDiscount: 0 });
      },

      syncProduct: (product: Product) => {
        if (!product) return;
        set((state) => ({
          items: state.items.map((item) =>
            item.product._id === product._id || item.product.slug === product.slug
              ? {
                  ...item,
                  product: { ...item.product, ...product },
                  quantity: Math.min(product.stock > 0 ? product.stock : 1, item.quantity),
                }
              : item
          ),
          savedItems: state.savedItems.map((item) =>
            item.product._id === product._id || item.product.slug === product.slug
              ? {
                  ...item,
                  product: { ...item.product, ...product },
                  quantity: Math.min(product.stock > 0 ? product.stock : 1, item.quantity),
                }
              : item
          ),
        }));
      },

      syncDeletedProduct: (idOrSlug: string, secondaryId?: string) => {
        if (!idOrSlug) return;
        set((state) => ({
          items: state.items.filter(
            (item) =>
              item.product._id !== idOrSlug &&
              item.product.slug !== idOrSlug &&
              (!secondaryId || (item.product._id !== secondaryId && item.product.slug !== secondaryId))
          ),
          savedItems: state.savedItems.filter(
            (item) =>
              item.product._id !== idOrSlug &&
              item.product.slug !== idOrSlug &&
              (!secondaryId || (item.product._id !== secondaryId && item.product.slug !== secondaryId))
          ),
        }));
      },


      applyCoupon: (coupon, discountAmount) => {
        set({ coupon, couponDiscount: discountAmount });
      },

      removeCoupon: () => {
        set({ coupon: null, couponDiscount: 0 });
      },

      getSubtotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.product.price * item.quantity,
          0
        );
      },

      getMrpTotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.product.mrp * item.quantity,
          0
        );
      },

      getSavings: () => {
        const mrpTotal = get().getMrpTotal();
        const subtotal = get().getSubtotal();
        const couponDisc = get().couponDiscount;
        return Math.max(0, mrpTotal - subtotal + couponDisc);
      },

      getDeliveryCharge: () => {
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        const threshold = get().freeDeliveryThreshold;
        if (threshold > 0 && subtotal >= threshold) {
          return 0;
        }
        return get().deliveryCharge;
      },

      getHandlingCharge: () => {
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        return get().handlingCharge || 0;
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        const delivery = get().getDeliveryCharge();
        const handling = get().getHandlingCharge();
        const discount = get().couponDiscount;
        return Math.max(0, subtotal - discount + delivery + handling);
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: 'kochuvila_cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        savedItems: state.savedItems,
        coupon: state.coupon,
        couponDiscount: state.couponDiscount,
        deliveryCharge: state.deliveryCharge,
        freeDeliveryThreshold: state.freeDeliveryThreshold,
        handlingCharge: state.handlingCharge,
        deliveryNotice: state.deliveryNotice,
      }),
    }
  )
);
