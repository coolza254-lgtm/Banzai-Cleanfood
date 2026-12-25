import type { OrderRecord } from '../types';

export function buildLineOrderSummary(order: OrderRecord, trackUrl?: string): string {
  const lines: string[] = [
    `🌸 Banzai Clean Food — ออเดอร์ #${order.order_code}`,
    `👤 ชื่อ: ${order.customer_name} (${order.customer_phone})`,
    order.fulfillment_type === 'pickup'
      ? `🏪 รับเองที่ร้าน${order.pickup_time ? ` เวลา ${order.pickup_time}` : ''}`
      : `🛵 ร้านเรียกไรเดอร์ส่ง (ค่าส่งเก็บปลายทาง/ตามจริง)`,
  ];

  if (order.fulfillment_type === 'rider' && order.delivery_address) {
    lines.push(`📍 ที่อยู่: ${order.delivery_address}`);
  }
  if (order.fulfillment_type === 'rider' && order.pickup_time) {
    lines.push(`⏰ รอบที่ต้องการรับ: ${order.pickup_time}`);
  }

  lines.push('--- รายการอาหาร ---');
  for (const item of order.items) {
    const mods = item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู');
    const modText = mods.length > 0 ? ` [${mods.join(', ')}]` : '';
    const noteText = item.itemNote ? ` (หมายเหตุ: ${item.itemNote})` : '';
    lines.push(`• ${item.name} x${item.qty} — ฿${item.unitPrice * item.qty}${modText}${noteText}`);
    lines.push(`  (${item.calories} kcal | P ${item.proteinG}g / C ${item.carbG}g / F ${item.fatG}g)`);
  }

  lines.push('------------------');
  lines.push(`🍱 รวมทั้งหมด ${order.total_boxes} กล่อง | ยอดโอน ฿${order.total_amount.toLocaleString()}`);
  if (order.note) {
    lines.push(`📝 หมายเหตุร้าน: ${order.note}`);
  }
  if (trackUrl) {
    lines.push(`🔎 ติดตามสถานะ: ${trackUrl}`);
  }
  return lines.join('\n');
}

export function buildLineOaChatUrl(lineOaId: string, text: string): string {
  const cleanId = lineOaId.startsWith('@') ? lineOaId : `@${lineOaId}`;
  return `https://line.me/R/oaMessage/${encodeURIComponent(cleanId)}/?${encodeURIComponent(text)}`;
}
