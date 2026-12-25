import { describe, expect, it } from 'vitest';
import { calculateCustomizedDish } from './nutrition';
import type { ModifierOption } from '../types';

describe('real-time nutrition & price customization', () => {
  it('updates kcal, protein, carb, fat, and price dynamically', () => {
    const base = {
      direct_price: 99,
      calories: 415,
      protein_g: 42,
      carb_g: 44,
      fat_g: 7,
    };
    const mods: ModifierOption[] = [
      {
        id: 'konjac',
        group_name: 'ข้าว',
        selection_type: 'single',
        name: 'ข้าวบุก',
        price_delta: 15,
        kcal_delta: -130,
        protein_delta: -2,
        carb_delta: -28,
        fat_delta: 0,
        is_default: false,
        sort_order: 1,
      },
      {
        id: 'extra-chicken',
        group_name: 'โปรตีน',
        selection_type: 'multiple',
        name: 'เพิ่มอกไก่ย่าง (+80g)',
        price_delta: 35,
        kcal_delta: 115,
        protein_delta: 24,
        carb_delta: 0,
        fat_delta: 1.5,
        is_default: false,
        sort_order: 2,
      },
    ];

    const res = calculateCustomizedDish(base, mods);
    expect(res.unitPrice).toBe(149);
    expect(res.calories).toBe(400);
    expect(res.proteinG).toBe(64);
    expect(res.carbG).toBe(16);
    expect(res.fatG).toBe(8.5);
  });
});
