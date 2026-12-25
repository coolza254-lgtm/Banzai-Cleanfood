import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { api } from '../../lib/api';
import { buildLineOrderSummary } from '../../lib/lineSummary';
import type { OrderRecord, OrderStatus } from '../../types';

const STATUS_META: Record<OrderStatus, { label: string; tagClass: string }> = {
  PENDING_SLIP: { label: 'รอตรวจสลิป', tagClass: 'tag-amber' },
  CONFIRMED: { label: 'รับออเดอร์แล้ว', tagClass: 'tag-pink' },
  COOKING: { label: 'กำลังทำอาหาร', tagClass: 'tag-green' },
  READY: { label: 'พร้อมรับ / เรียกไรเดอร์', tagClass: 'tag-green' },
  COMPLETED: { label: 'เสร็จสิ้น', tagClass: 'tag-neutral' },
  CANCELLED: { label: 'ยกเลิก', tagClass: 'tag-red' },
};

const NEXT_ACTION: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  PENDING_SLIP: { next: 'CONFIRMED', label: 'ยืนยันสลิป & รับออเดอร์' },
  CONFIRMED: { next: 'COOKING', label: 'เริ่มลงมือทำอาหาร' },
  COOKING: { next: 'READY', label: 'ทำเสร็จแล้ว (พร้อมส่ง/รับ)' },
  READY: { next: 'COMPLETED', label: 'ปิดงาน (ส่งมอบเรียบร้อย)' },
};

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ACTIVE' | 'ALL' | OrderStatus>('ACTIVE');
  const [slipModalOrder, setSlipModalOrder] = useState<OrderRecord | null>(null);
  const [toast, setToast] = useState('');

  const loadOrders = () => {
    setLoading(true);
    api
      .getOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const handleStatus = async (order: OrderRecord, status: OrderStatus) => {
    const updated = await api.updateOrderStatus(order.id, status);
    setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    showToast(`อัปเดต #${order.order_code} เป็น "${STATUS_META[status].label}" แล้ว`);
  };

  const handleCopyLine = async (order: OrderRecord) => {
    const trackUrl = `${window.location.origin}/track/${order.order_code}`;
    await navigator.clipboard.writeText(buildLineOrderSummary(order, trackUrl));
    showToast(`คัดลอกสรุปออเดอร์ #${order.order_code} พร้อมลิงก์ติดตามส่ง LINE แล้ว`);
  };

  const visibleOrders = orders.filter((o) => {
    if (filter === 'ALL') return true;
    if (filter === 'ACTIVE') return o.status !== 'COMPLETED' && o.status !== 'CANCELLED';
    return o.status === filter;
  });

  const pendingCount = orders.filter((o) => o.status === 'PENDING_SLIP').length;
  const activeBoxes = orders
    .filter((o) => o.status === 'CONFIRMED' || o.status === 'COOKING')
    .reduce((s, o) => s + o.total_boxes, 0);

  return (
    <AdminLayout
      title="รับออเดอร์ & ตรวจสลิป"
      subtitle="ตัวหนังสือใหญ่ กดยืนยันง่าย พร้อมคัดลอกข้อความตอบลูกค้าใน LINE OA ได้ใน 1 คลิก"
    >
      {toast && <div className="toast-bar">{toast}</div>}

      <div className="grid-3" style={{ marginBottom: 16 }}>
        <div className="kpi-card highlight-pink">
          <div className="kpi-label">ออเดอร์รอตรวจสลิป</div>
          <div className="kpi-value num" style={{ color: 'var(--pink-700)' }}>
            {pendingCount} รายการ
          </div>
        </div>
        <div className="kpi-card highlight-green">
          <div className="kpi-label">คิวรอทำในครัวตอนนี้</div>
          <div className="kpi-value num" style={{ color: 'var(--green-700)' }}>
            {activeBoxes} กล่อง
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">ออเดอร์ทั้งหมดในระบบ</div>
          <div className="kpi-value num">{orders.length} รายการ</div>
        </div>
      </div>

      <div className="row-between" style={{ marginBottom: 14 }}>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {(
            [
              ['ACTIVE', 'กำลังดำเนินการ'],
              ['PENDING_SLIP', 'รอตรวจสลิป'],
              ['CONFIRMED', 'รับแล้ว/รอทำ'],
              ['ALL', 'ทั้งหมด'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadOrders}>
          <RefreshCw size={15} /> รีเฟรช
        </button>
      </div>

      {loading ? (
        <div className="card">กำลังโหลดรายการออเดอร์...</div>
      ) : visibleOrders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
          ไม่มีออเดอร์ในหมวดนี้
        </div>
      ) : (
        <div className="stack">
          {visibleOrders.map((order) => {
            const meta = STATUS_META[order.status];
            const action = NEXT_ACTION[order.status];
            return (
              <article key={order.id} className="card stack" style={{ gap: 12 }}>
                <div className="row-between">
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.2rem' }}>#{order.order_code}</strong>
                    <span className={`tag ${meta.tagClass}`}>{meta.label}</span>
                    <span className="tag tag-neutral">
                      {order.fulfillment_type === 'pickup' ? '🏪 รับเองที่ร้าน' : '🛵 เรียกไรเดอร์'}
                    </span>
                  </div>
                  <strong className="num" style={{ fontSize: '1.3rem', color: 'var(--green-700)' }}>
                    ฿{order.total_amount.toLocaleString()} ({order.total_boxes} กล่อง)
                  </strong>
                </div>

                <div style={{ fontSize: '1rem', color: 'var(--ink)' }}>
                  <strong>{order.customer_name}</strong> • โทร{' '}
                  <a href={`tel:${order.customer_phone}`} style={{ textDecoration: 'underline' }}>
                    {order.customer_phone}
                  </a>
                  {order.pickup_time && <span> • เวลา {order.pickup_time}</span>}
                </div>

                {order.delivery_address && (
                  <div
                    style={{
                      background: 'var(--surface-warm)',
                      padding: '8px 12px',
                      borderRadius: 10,
                      fontSize: '0.94rem',
                    }}
                  >
                    📍 {order.delivery_address}
                  </div>
                )}

                <div className="stack" style={{ gap: 8 }}>
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderLeft: '3px solid var(--green-500)',
                        paddingLeft: 10,
                        fontSize: '0.98rem',
                      }}
                    >
                      <strong>
                        {item.name} × {item.qty}
                      </strong>
                      {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').length > 0 && (
                        <div style={{ color: 'var(--green-700)', fontWeight: 600 }}>
                          ปรับแต่ง: {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').join(' / ')}
                        </div>
                      )}
                      {item.itemNote && (
                        <div style={{ color: 'var(--pink-700)', fontWeight: 600 }}>
                          ⚠️ โน้ตพิเศษ: {item.itemNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {order.note && (
                  <div className="tag tag-pink" style={{ padding: '8px 12px', borderRadius: 10 }}>
                    📝 หมายเหตุลูกค้า: {order.note}
                  </div>
                )}

                <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                  {action && (
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={() => handleStatus(order, action.next)}
                    >
                      <CheckCircle2 size={20} /> {action.label}
                    </button>
                  )}

                  {order.slip_r2_key && (
                    <button
                      type="button"
                      className="btn btn-pink"
                      onClick={() => setSlipModalOrder(order)}
                    >
                      <ImageIcon size={17} /> ดูรูปสลิปโอนเงิน
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleCopyLine(order)}
                  >
                    <Copy size={16} /> <MessageCircle size={16} /> คัดลอกสรุปส่ง LINE
                  </button>

                  {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleStatus(order, 'CANCELLED')}
                    >
                      <XCircle size={15} /> ยกเลิก
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {slipModalOrder && (
        <div className="modal-backdrop" onClick={() => setSlipModalOrder(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>สลิปโอนเงิน #{slipModalOrder.order_code}</strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSlipModalOrder(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ alignItems: 'center' }}>
              <img
                src={`/api/orders/${slipModalOrder.id}/slip`}
                alt="สลิปโอนเงินลูกค้า"
                style={{ maxHeight: '65dvh', borderRadius: 12 }}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
