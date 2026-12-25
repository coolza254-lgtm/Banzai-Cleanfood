import type { MenuItem, ModifierOption } from '../types';

export interface CustomizedDishResult {
  unitPrice: number;
  calories: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  selectedNames: string[];
}

/**
 * Calculates real-time price and macronutrients when a customer customizes
 * rice base, extra protein/toppings, or sauce options.
 */
export function calculateCustomizedDish(
  menu: Pick<MenuItem, 'direct_price' | 'calories' | 'protein_g' | 'carb_g' | 'fat_g'>,
  selectedModifiers: ModifierOption[]
): CustomizedDishResult {
  let unitPrice = menu.direct_price;
  let calories = menu.calories;
  let proteinG = menu.protein_g;
  let carbG = menu.carb_g;
  let fatG = menu.fat_g;

  for (const mod of selectedModifiers) {
    unitPrice += mod.price_delta;
    calories += mod.kcal_delta;
    proteinG += mod.protein_delta;
    carbG += mod.carb_delta;
    fatG += mod.fat_delta;
  }

  return {
    unitPrice: Math.max(0, Math.round(unitPrice * 100) / 100),
    calories: Math.max(0, Math.round(calories)),
    proteinG: Math.max(0, Math.round(proteinG * 10) / 10),
    carbG: Math.max(0, Math.round(carbG * 10) / 10),
    fatG: Math.max(0, Math.round(fatG * 10) / 10),
    selectedNames: selectedModifiers.map((m) => m.name),
  };
}
