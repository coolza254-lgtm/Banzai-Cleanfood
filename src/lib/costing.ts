import type { Ingredient, RecipeItem } from '../types';

export interface IngredientCostDetail {
  recipeItemId: string;
  ingredientId: string;
  ingredientName: string;
  category: Ingredient['category'];
  qtyUsed: number;
  unit: string;
  yieldPercent: number;
  effectiveUnitCost: number;
  lineCost: number;
  note: string;
}

export interface DishCostSummary {
  ingredientCost: number;
  packagingCost: number;
  totalCost: number;
  directPrice: number;
  directFoodCostPercent: number;
  directProfit: number;
  directMarginPercent: number;
  deliveryPrice: number;
  deliveryEffectiveGpRate: number;
  deliveryGpFee: number;
  deliveryNetRevenue: number;
  deliveryProfit: number;
  deliveryMarginPercent: number;
  recommendedDirectPrice: number;
  recommendedDeliveryPrice: number;
  lines: IngredientCostDetail[];
}

/**
 * Effective cost per usable unit after accounting for Yield % (cooking shrink/trimming or rice expansion).
 * Example: Chicken breast 88 THB / 1000g with 78% yield -> 88 / 780 = 0.1128 THB/g cooked.
 * Example: Riceberry 75 THB / 1000g raw with 220% yield -> 75 / 2200 = 0.0341 THB/g cooked.
 */
export function calculateEffectiveUnitCost(
  purchasePrice: number,
  purchaseQty: number,
  yieldPercent: number
): number {
  if (purchaseQty <= 0 || yieldPercent <= 0) return 0;
  const usableQty = purchaseQty * (yieldPercent / 100);
  if (usableQty <= 0) return 0;
  return purchasePrice / usableQty;
}

export function calculateEffectiveGpRate(gpPercent: number, vatPercent: number = 7): number {
  if (gpPercent <= 0) return 0;
  return gpPercent * (1 + vatPercent / 100);
}

/**
 * Suggests a clean rounded selling price to hit a target food cost % (e.g. 35%).
 */
export function suggestDirectPrice(totalCost: number, targetFoodCostPercent: number = 35): number {
  if (totalCost <= 0 || targetFoodCostPercent <= 0) return 0;
  const raw = totalCost / (targetFoodCostPercent / 100);
  return Math.ceil(raw / 5) * 5;
}

/**
 * Suggests a delivery app price so the net revenue after GP+VAT matches the direct selling price.
 */
export function suggestDeliveryPrice(
  directPrice: number,
  gpPercent: number = 30,
  vatPercent: number = 7
): number {
  if (directPrice <= 0) return 0;
  const effRate = calculateEffectiveGpRate(gpPercent, vatPercent) / 100;
  if (effRate >= 0.95) return directPrice;
  const raw = directPrice / (1 - effRate);
  return Math.ceil(raw / 5) * 5;
}

export function calculateDishCostSummary(params: {
  recipeItems: RecipeItem[];
  ingredientsById: Record<string, Ingredient>;
  directPrice: number;
  deliveryPrice: number;
  gpPercent?: number;
  gpVatPercent?: number;
  targetFoodCostPercent?: number;
}): DishCostSummary {
  const {
    recipeItems,
    ingredientsById,
    directPrice,
    deliveryPrice,
    gpPercent = 30,
    gpVatPercent = 7,
    targetFoodCostPercent = 35,
  } = params;

  let ingredientCost = 0;
  let packagingCost = 0;
  const lines: IngredientCostDetail[] = [];

  for (const item of recipeItems) {
    const ing = ingredientsById[item.ingredient_id];
    if (!ing) continue;
    const effectiveUnitCost = calculateEffectiveUnitCost(
      ing.purchase_price,
      ing.purchase_qty,
      ing.yield_percent
    );
    const lineCost = effectiveUnitCost * item.qty_used;

    if (ing.category === 'PACKAGING') {
      packagingCost += lineCost;
    } else {
      ingredientCost += lineCost;
    }

    lines.push({
      recipeItemId: item.id,
      ingredientId: ing.id,
      ingredientName: ing.name,
      category: ing.category,
      qtyUsed: item.qty_used,
      unit: ing.unit,
      yieldPercent: ing.yield_percent,
      effectiveUnitCost,
      lineCost,
      note: item.note,
    });
  }

  const totalCost = ingredientCost + packagingCost;
  const directFoodCostPercent = directPrice > 0 ? (totalCost / directPrice) * 100 : 0;
  const directProfit = directPrice - totalCost;
  const directMarginPercent = directPrice > 0 ? (directProfit / directPrice) * 100 : 0;

  const deliveryEffectiveGpRate = calculateEffectiveGpRate(gpPercent, gpVatPercent);
  const deliveryGpFee = deliveryPrice * (deliveryEffectiveGpRate / 100);
  const deliveryNetRevenue = deliveryPrice - deliveryGpFee;
  const deliveryProfit = deliveryNetRevenue - totalCost;
  const deliveryMarginPercent = deliveryPrice > 0 ? (deliveryProfit / deliveryPrice) * 100 : 0;

  const recommendedDirectPrice = suggestDirectPrice(totalCost, targetFoodCostPercent);
  const recommendedDeliveryPrice = suggestDeliveryPrice(
    directPrice > 0 ? directPrice : recommendedDirectPrice,
    gpPercent,
    gpVatPercent
  );

  return {
    ingredientCost: round2(ingredientCost),
    packagingCost: round2(packagingCost),
    totalCost: round2(totalCost),
    directPrice: round2(directPrice),
    directFoodCostPercent: round1(directFoodCostPercent),
    directProfit: round2(directProfit),
    directMarginPercent: round1(directMarginPercent),
    deliveryPrice: round2(deliveryPrice),
    deliveryEffectiveGpRate: round2(deliveryEffectiveGpRate),
    deliveryGpFee: round2(deliveryGpFee),
    deliveryNetRevenue: round2(deliveryNetRevenue),
    deliveryProfit: round2(deliveryProfit),
    deliveryMarginPercent: round1(deliveryMarginPercent),
    recommendedDirectPrice,
    recommendedDeliveryPrice,
    lines,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
