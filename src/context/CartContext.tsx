import React, { createContext, useContext, useEffect, useState } from 'react';
import type { OrderCartItem } from '../types';

interface CartContextValue {
  items: OrderCartItem[];
  addItem: (item: OrderCartItem) => void;
  updateQty: (index: number, delta: number) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
  totalBoxes: number;
  totalAmount: number;
  totalSavingsVsDelivery: number;
  totalCalories: number;
  totalProteinG: number;
  totalCarbG: number;
  totalFatG: number;
  getDefaultQtyInCart: (menuId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'banzai_cleanfood_cart_v1';

function isSameItem(a: OrderCartItem, b: OrderCartItem): boolean {
  return (
    a.menuId === b.menuId &&
    a.unitPrice === b.unitPrice &&
    a.itemNote === b.itemNote &&
    a.modifiers.length === b.modifiers.length &&
    a.modifiers.every((m, idx) => m === b.modifiers[idx])
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderCartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as OrderCartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota
    }
  }, [items]);

  const addItem = (item: OrderCartItem) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((it) => isSameItem(it, item));
      if (existingIdx >= 0) {
        return prev.map((it, idx) =>
          idx === existingIdx ? { ...it, qty: it.qty + item.qty } : it
        );
      }
      return [...prev, item];
    });
  };

  const updateQty = (index: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((it, idx) => (idx === index ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const clearCart = () => setItems([]);

  const getDefaultQtyInCart = (menuId: string) =>
    items
      .filter((it) => it.menuId === menuId)
      .reduce((sum, it) => sum + it.qty, 0);

  const totalBoxes = items.reduce((s, it) => s + it.qty, 0);
  const totalAmount = items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
  const totalSavingsVsDelivery = items.reduce((s, it) => {
    const appPrice = it.deliveryPrice && it.deliveryPrice > it.unitPrice ? it.deliveryPrice : 0;
    return s + (appPrice > 0 ? (appPrice - it.unitPrice) * it.qty : 0);
  }, 0);
  const totalCalories = Math.round(items.reduce((s, it) => s + it.calories * it.qty, 0));
  const totalProteinG = Math.round(items.reduce((s, it) => s + it.proteinG * it.qty, 0) * 10) / 10;
  const totalCarbG = Math.round(items.reduce((s, it) => s + it.carbG * it.qty, 0) * 10) / 10;
  const totalFatG = Math.round(items.reduce((s, it) => s + it.fatG * it.qty, 0) * 10) / 10;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalBoxes,
        totalAmount,
        totalSavingsVsDelivery,
        totalCalories,
        totalProteinG,
        totalCarbG,
        totalFatG,
        getDefaultQtyInCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
