import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, Copy, MessageCircle, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { buildLineOaChatUrl, buildLineOrderSummary } from '../lib/lineSummary';
import type { CustomerLoyalty, OrderRecord, OrderStatus, ShopSettings } from '../types';

const STATUS_STEPS: Array<{ key: OrderStatus; label: string; desc: string }> = [
  { key: 'PENDING_SLIP', label: 'ได้รับออเดอร์แล้ว (รอตรวจสลิป)', desc: 'ร้านกำลังตรวจสอบยอดโอนและรายละเอียด' },
  { key: 'CONFIRMED', label: 'ร้านยืนยันออเดอร์แล้ว', desc: 'ส่งเข้าคิวครัวและสะสมแต้มเรียบร้อย' },
  { key: 'COOKING', label: 'กำลังปรุงอาหารสดใหม่', desc: 'คุณแม่กำลังจัดเตรียมกล่องคลีนให้คุณ' },
  { key: 'READY', label: 'อาหารเสร็จพร้อมรับ / เรียกไรเดอร์แล้ว', desc: 'มารับหน้าร้านหรือรอรับจากไรเดอร์ได้เลย' },
  { key: 'COMPLETED', label: 'ส่งมอบเรียบร้อย ขอบคุณที่อุดหนุนครับ', desc: 'ไว้พบกันใหม่มื้อหน้านะครับ 🌸' },
];

export function TrackOrderPage() {
  const { orderCode = '' } = useParams();
  const location = useLocation();
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loyalty, setLoyalty] = useState<CustomerLoyalty | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchOrder = () => {
    setLoading(true);
    setError('');
    Promise.all([api.trackOrder(orderCode), api.getSettings()])
      .then(([res, shop]) => {
        setOrder(res.order);
        setLoyalty(res.loyalty);
        setSettings(shop);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'ไม่พบออเดอร์นี้'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderCode]);

  const currentIdx = order
    ? STATUS_STEPS.findIndex((s) => s.key === order.status)
    : 0;

  const trackUrl = typeof window !== 'undefined' ? window.location.href : '';
  const summaryText = order ? buildLineOrderSummary(order, trackUrl) : '';
  const lineDeepLink =
    order && settings?.line_oa_id ? buildLineOaChatUrl(settings.line_oa_id, summaryText) : '';

  const handleCopy = async () => {
    if (!summaryText) return;
    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="store-shell" style={{ paddingBottom: 40, maxWidth: 680 }}>
      <header className="store-header">
        <Link to="/" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> หน้าเมนู
        </Link>
        <strong style={{ fontFamily: 'var(--font-display)' }}>ติดตามออเดอร์ #{orderCode}</strong>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchOrder}>
          <RefreshCw size={15} />
        </button>
      </header>

      <main className="stack" style={{ padding: '14px 16px' }}>
        {justCreated && order && (
          <section
            className="card row"
            style={{
              background: 'var(--green-50)',
              borderColor: 'var(--green-100)',
              color: 'var(--green-700)',
              gap: 12,
            }}
          >
            <CheckCircle2 size={28} style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ display: 'block', fontSize: '1.05rem' }}>
                สั่งซื้อสำเร็จแล้ว! ขอบคุณที่อุดหนุน Banzai Clean Food
              </strong>
              <span style={{ fontSize: '0.88rem' }}>
                กดปุ่ม &ldquo;ส่งสรุปออเดอร์เข้า LINE OA&rdquo; ด้านล่างเพื่อให้ร้านยืนยันออเดอร์ได้รวดเร็วยิ่งขึ้น
              </span>
            </div>
          </section>
        )}
        {loading && <div className="card">กำลังโหลดสถานะออเดอร์...</div>}
        {error && (
          <div className="card" style={{ color: 'var(--red-600)' }}>
            {error}
          </div>
        )}

        {order && (
          <>
            <section className="card stack">
              <div className="row-between">
                <div>
                  <span className="tag tag-pink">รหัสออเดอร์ #{order.order_code}</span>
                  <h1 style={{ fontSize: '1.25rem', marginTop: 6 }}>
                    {order.status === 'CANCELLED'
                      ? 'ออเดอร์นี้ถูกยกเลิก'
                      : STATUS_STEPS[Math.max(0, currentIdx)]?.label}
                  </h1>
                </div>
                <strong className="num" style={{ fontSize: '1.3rem', color: 'var(--green-700)' }}>
                  ฿{order.total_amount.toLocaleString()}
                </strong>
              </div>

              {order.status !== 'CANCELLED' && (
                <div className="stepper">
                  {STATUS_STEPS.map((step, idx) => {
                    const isDone = idx <= currentIdx;
                    return (
                      <div key={step.key} className={`step-item ${isDone ? 'done' : ''}`}>
                        <span className="step-dot">{isDone ? <Check size={14} /> : idx + 1}</span>
                        <div>
                          <div>{step.label}</div>
                          <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>{step.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid-2" style={{ marginTop: 4 }}>
                {lineDeepLink && (
                  <a
                    href={lineDeepLink}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-block"
                  >
                    <MessageCircle size={17} /> ส่งสรุปออเดอร์เข้า LINE OA
                  </a>
                )}
                <button type="button" className="btn btn-secondary btn-block" onClick={handleCopy}>
                  <Copy size={16} /> {copied ? 'คัดลอกสรุปแล้ว!' : 'คัดลอกสรุปออเดอร์'}
                </button>
              </div>
            </section>

            {loyalty && (
              <section className="kpi-card highlight-pink">
                <div className="row-between">
                  <div>
                    <div className="kpi-label">แต้มสะสมของคุณ ({loyalty.phone})</div>
                    <div className="kpi-value num" style={{ color: 'var(--pink-700)' }}>
                      <Sparkles size={20} style={{ display: 'inline', marginRight: 6 }} />
                      {loyalty.points} แต้ม
                    </div>
                  </div>
                  <span className="tag tag-pink">สั่งแล้ว {loyalty.total_orders} ครั้ง</span>
                </div>
              </section>
            )}

            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                รายละเอียดออเดอร์ ({order.total_boxes} กล่อง)
              </h2>
              <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                <div>
                  ผู้สั่ง: <strong>{order.customer_name}</strong> ({order.customer_phone})
                </div>
                <div>
                  วิธีรับ:{' '}
                  <strong>
                    {order.fulfillment_type === 'pickup' ? 'มารับเองที่ร้าน' : 'ร้านเรียกไรเดอร์ส่ง'}
                  </strong>
                  {order.pickup_time ? ` • เวลา ${order.pickup_time}` : ''}
                </div>
                {order.delivery_address && <div>ที่อยู่: {order.delivery_address}</div>}
              </div>

              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  style={{ borderTop: '1px solid var(--border)', paddingTop: 10, fontSize: '0.92rem' }}
                >
                  <div className="row-between">
                    <strong>
                      {item.name} x{item.qty}
                    </strong>
                    <strong className="num">฿{(item.unitPrice * item.qty).toLocaleString()}</strong>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }} className="num">
                    {item.calories} kcal • โปรตีน {item.proteinG}g / คาร์บ {item.carbG}g / ไขมัน {item.fatG}g
                  </div>
                  {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').length > 0 && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--green-700)' }}>
                      ปรับแต่ง: {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').join(', ')}
                    </div>
                  )}
                  {item.itemNote && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--pink-700)' }}>
                      หมายเหตุ: {item.itemNote}
                    </div>
                  )}
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
