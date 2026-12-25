import { describe, expect, it } from 'vitest';
import { calculateSaleGpBreakdown, summarizeMultiChannelSales } from './gp';
import type { ExternalSaleRecord, OrderRecord } from '../types';

describe('GP and multi-channel sales summary', () => {
  it('calculates GP + VAT 7% correctly', () => {
    const res = calculateSaleGpBreakdown(1000, 30, 7);
    expect(res.effectiveGpRate).toBe(32.1);
    expect(res.gpFee).toBe(321);
    expect(res.netAmount).toBe(679);
  });

  it('summarizes direct orders and external app sales and computes GP savings', () => {
    const directOrders: OrderRecord[] = [
      {
        id: 'o1',
        order_code: 'BZ-101',
        customer_name: 'มิ้นท์',
        customer_phone: '0891112222',
        fulfillment_type: 'pickup',
        pickup_time: '12:00',
        delivery_address: '',
        note: '',
        channel: 'LINE_OA',
        status: 'CONFIRMED',
        subtotal: 500,
        total_amount: 500,
        total_boxes: 4,
        slip_r2_key: '',
        items: [],
        created_at: '',
        updated_at: '',
      },
      {
        id: 'o2',
        order_code: 'BZ-102',
        customer_name: 'ยกเลิก',
        customer_phone: '0891112222',
        fulfillment_type: 'pickup',
        pickup_time: '',
        delivery_address: '',
        note: '',
        channel: 'LINE_OA',
        status: 'CANCELLED',
        subtotal: 200,
        total_amount: 200,
        total_boxes: 2,
        slip_r2_key: '',
        items: [],
        created_at: '',
        updated_at: '',
      },
    ];

    const externalSales: ExternalSaleRecord[] = [
      {
        id: 'e1',
        sale_date: '2026-12-25',
        channel: 'GRAB',
        gross_amount: 1000,
        box_count: 7,
        gp_percent: 30,
        gp_vat_percent: 7,
        note: '',
      },
      {
        id: 'e2',
        sale_date: '2026-12-25',
        channel: 'WALK_IN',
        gross_amount: 400,
        box_count: 4,
        gp_percent: 0,
        gp_vat_percent: 7,
        note: '',
      },
    ];

    const summary = summarizeMultiChannelSales(directOrders, externalSales, 30, 7);
    expect(summary.directGross).toBe(500);
    expect(summary.directBoxes).toBe(4);
    expect(summary.externalGross).toBe(1400);
    expect(summary.totalGross).toBe(1900);
    expect(summary.totalGpFee).toBe(321);
    expect(summary.totalNet).toBe(1579);
    expect(summary.estimatedGpSavedByDirect).toBeCloseTo(160.5, 1);
  });
});
