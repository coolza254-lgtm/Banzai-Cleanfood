import { describe, expect, it } from 'vitest';
import {
  calculateDishCostSummary,
  calculateEffectiveGpRate,
  calculateEffectiveUnitCost,
  suggestDeliveryPrice,
  suggestDirectPrice,
} from './costing';
import type { Ingredient, RecipeItem } from '../types';

describe('costing engine', () => {
  it('calculates effective unit cost accounting for shrink yield (<100%) and expansion yield (>100%)', () => {
    // Chicken breast 88 THB / 1000g with 78% cooked yield -> 88 / 780 = 0.11282 THB/g
    expect(calculateEffectiveUnitCost(88, 1000, 78)).toBeCloseTo(0.11282, 4);
    // Riceberry 75 THB / 1000g dry -> 220% cooked yield -> 75 / 2200 = 0.03409 THB/g
    expect(calculateEffectiveUnitCost(75, 1000, 220)).toBeCloseTo(0.03409, 4);
  });

  it('calculates effective GP rate including VAT 7%', () => {
    expect(calculateEffectiveGpRate(30, 7)).toBeCloseTo(32.1, 2);
    expect(calculateEffectiveGpRate(0, 7)).toBe(0);
  });

  it('calculates full dish cost summary separating ingredients and packaging, plus direct vs delivery profit', () => {
    const ingredientsById: Record<string, Ingredient> = {
      chicken: {
        id: 'chicken',
        name: 'อกไก่สด',
        category: 'PROTEIN',
        purchase_price: 88,
        purchase_qty: 1000,
        unit: 'g',
        yield_percent: 78,
        supplier_note: '',
      },
      rice: {
        id: 'rice',
        name: 'ข้าวไรซ์เบอร์รี่',
        category: 'CARB',
        purchase_price: 75,
        purchase_qty: 1000,
        unit: 'g',
        yield_percent: 220,
        supplier_note: '',
      },
      box: {
        id: 'box',
        name: 'กล่องเบนโตะ',
        category: 'PACKAGING',
        purchase_price: 250,
        purchase_qty: 50,
        unit: 'pcs',
        yield_percent: 100,
        supplier_note: '',
      },
    };

    const recipeItems: RecipeItem[] = [
      { id: 'r1', menu_item_id: 'm1', ingredient_id: 'chicken', qty_used: 150, note: '' },
      { id: 'r2', menu_item_id: 'm1', ingredient_id: 'rice', qty_used: 130, note: '' },
      { id: 'r3', menu_item_id: 'm1', ingredient_id: 'box', qty_used: 1, note: '' },
    ];

    const summary = calculateDishCostSummary({
      recipeItems,
      ingredientsById,
      directPrice: 99,
      deliveryPrice: 139,
      gpPercent: 30,
      gpVatPercent: 7,
      targetFoodCostPercent: 35,
    });

    // Chicken: 150 * (88/780) = 16.923, Rice: 130 * (75/2200) = 4.432 -> ingredientCost = 21.35
    expect(summary.ingredientCost).toBeCloseTo(21.35, 1);
    expect(summary.packagingCost).toBe(5);
    expect(summary.totalCost).toBeCloseTo(26.35, 1);
    expect(summary.directProfit).toBeCloseTo(72.65, 1);
    expect(summary.deliveryEffectiveGpRate).toBe(32.1);
    expect(summary.deliveryGpFee).toBeCloseTo(44.62, 1);
    expect(summary.deliveryProfit).toBeCloseTo(68.03, 1);
  });

  it('suggests rounded direct and delivery prices', () => {
    expect(suggestDirectPrice(35, 35)).toBe(100);
    expect(suggestDeliveryPrice(99, 30, 7)).toBe(150);
  });
});
