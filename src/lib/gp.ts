import type { ExternalSaleRecord, OrderRecord } from '../types';
import { calculateEffectiveGpRate } from './costing';

export interface SaleGpBreakdown {
  grossAmount: number;
  effectiveGpRate: number;
  gpFee: number;
  netAmount: number;
}

export function calculateSaleGpBreakdown(
  grossAmount: number,
  gpPercent: number,
  gpVatPercent: number = 7
): SaleGpBreakdown {
  const effectiveGpRate = calculateEffectiveGpRate(gpPercent, gpVatPercent);
  const gpFee = Math.round(grossAmount * (effectiveGpRate / 100) * 100) / 100;
  const netAmount = Math.round((grossAmount - gpFee) * 100) / 100;
  return {
    grossAmount: Math.round(grossAmount * 100) / 100,
    effectiveGpRate: Math.round(effectiveGpRate * 100) / 100,
    gpFee,
    netAmount,
  };
}

export interface MultiChannelSummary {
  directGross: number;
  directBoxes: number;
  externalGross: number;
  externalBoxes: number;
  totalGross: number;
  totalGpFee: number;
  totalNet: number;
  estimatedGpSavedByDirect: number;
}

export function summarizeMultiChannelSales(
  directOrders: OrderRecord[],
  externalSales: ExternalSaleRecord[],
  benchmarkGpPercent: number = 30,
  gpVatPercent: number = 7
): MultiChannelSummary {
  const validOrders = directOrders.filter((o) => o.status !== 'CANCELLED');
  const directGross = validOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const directBoxes = validOrders.reduce((sum, o) => sum + o.total_boxes, 0);

  let externalGross = 0;
  let externalBoxes = 0;
  let totalGpFee = 0;

  for (const sale of externalSales) {
    const breakdown = calculateSaleGpBreakdown(
      sale.gross_amount,
      sale.gp_percent,
      sale.gp_vat_percent ?? gpVatPercent
    );
    externalGross += breakdown.grossAmount;
    externalBoxes += sale.box_count;
    totalGpFee += breakdown.gpFee;
  }

  const totalGross = Math.round((directGross + externalGross) * 100) / 100;
  const roundedGp = Math.round(totalGpFee * 100) / 100;
  const totalNet = Math.round((totalGross - roundedGp) * 100) / 100;
  const benchmarkRate = calculateEffectiveGpRate(benchmarkGpPercent, gpVatPercent) / 100;
  const estimatedGpSavedByDirect = Math.round(directGross * benchmarkRate * 100) / 100;

  return {
    directGross: Math.round(directGross * 100) / 100,
    directBoxes,
    externalGross: Math.round(externalGross * 100) / 100,
    externalBoxes,
    totalGross,
    totalGpFee: roundedGp,
    totalNet,
    estimatedGpSavedByDirect,
  };
}
