import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import generatePayload from 'promptpay-qr';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Bike,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Minus,
  Plus,
  Sparkles,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../lib/api';
import { useCart } from '../context/CartContext';
import type { CustomerLoyalty, ShopSettings } from '../types';

export function CheckoutPage() {
  const navigate = useNavigate();
  const {
    items,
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
  } = useCart();

  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loyalty, setLoyalty] = useState<CustomerLoyalty | null>(null);

  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'rider'>('pickup');
  const [pickupTime, setPickupTime] = useState('12:00 น.');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');

  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState('');
  const [copiedPromptpay, setCopiedPromptpay] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => undefined);
  }, []);

  // Generate dynamic PromptPay QR whenever amount or PromptPay ID changes
  useEffect(() => {
    if (!settings?.promptpay_id || totalAmount <= 0) {
      setQrDataUrl('');
      return;
    }
    try {
      const payload = generatePayload(settings.promptpay_id, { amount: totalAmount });
      QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        color: { dark: '#222B27', light: '#FFFFFF' },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    } catch {
      setQrDataUrl('');
    }
  }, [settings?.promptpay_id, totalAmount]);

  // Lookup existing loyalty points when phone has 9-10 digits
  useEffect(() => {
    const clean = customerPhone.replace(/\D/g, '');
    if (clean.length < 9) {
      setLoyalty(null);
      return;
    }
    const timer = window.setTimeout(() => {
      api
        .getLoyalty(clean)
        .then((data) => {
          setLoyalty(data);
          if (data.customer_name && !customerName) {
            setCustomerName(data.customer_name);
          }
        })
        .catch(() => undefined);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [customerPhone, customerName]);

  const handleSlipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSlipFile(file);
    if (file) {
      setSlipPreview(URL.createObjectURL(file));
    } else {
      setSlipPreview('');
    }
  };

  const handleCopyPromptPay = async () => {
    if (!settings?.promptpay_id) return;
    await navigator.clipboard.writeText(settings.promptpay_id);
    setCopiedPromptpay(true);
    window.setTimeout(() => setCopiedPromptpay(false), 2000);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `banzai-promptpay-${totalAmount}.png`;
    link.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (items.length === 0) {
      setError('ยังไม่มีรายการอาหารในตะกร้า');
      return;
    }
    if (!customerName.trim() || customerPhone.replace(/\D/g, '').length < 9) {
      setError('กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ครบถ้วน');
      return;
    }
    if (fulfillmentType === 'rider' && !deliveryAddress.trim()) {
      setError('กรุณากรอกที่อยู่หรือลิงก์ปักหมุดเพื่อให้ร้านเรียกไรเดอร์ส่ง');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createOrder(
        {
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          fulfillment_type: fulfillmentType,
          pickup_time: pickupTime,
          delivery_address: deliveryAddress.trim(),
          note: orderNote.trim(),
          channel: 'LINE_OA',
          items,
        },
        slipFile
      );
      clearCart();
      navigate(`/track/${created.order_code}`, { state: { justCreated: true } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'สั่งซื้อไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-shell">
      <header className="shop-nav">
        <div className="shop-nav-inner">
          <Link to="/" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} /> เลือกเมนูเพิ่ม
          </Link>
          <div className="row" style={{ gap: 8 }}>
            <img
              src="/brand/logo-pink.png"
              alt="Banzai Clean Food"
              className="brand-logo-img"
              style={{ width: 34, height: 34 }}
            />
            <strong style={{ fontFamily: 'var(--font-display)' }}>ยืนยันคำสั่งซื้อ &amp; ชำระเงิน</strong>
          </div>
          <div style={{ width: 84 }} />
        </div>
      </header>

      {items.length === 0 ? (
        <main className="checkout-grid" style={{ gridTemplateColumns: '1fr', maxWidth: 540 }}>
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <h1 style={{ fontSize: '1.25rem', marginBottom: 8 }}>ตะกร้าของคุณยังว่างอยู่</h1>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>
              เลือกเมนูอาหารคลีนสดใหม่ใส่ตะกร้าแล้วกลับมาชำระเงินได้เลยครับ
            </p>
            <Link to="/" className="btn btn-primary btn-lg">
              เลือกเมนูอาหารคลีน
            </Link>
          </div>
        </main>
      ) : (
        <form onSubmit={handleSubmit} className="checkout-grid">
          {/* Left Column: Customer & Fulfillment */}
          <div className="stack">
            <section className="card stack">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                1. วิธีรับอาหาร
              </h2>
              <div className="grid-2">
                <button
                  type="button"
                  className={`mod-option ${fulfillmentType === 'pickup' ? 'selected' : ''}`}
                  onClick={() => setFulfillmentType('pickup')}
                >
                  <div className="row">
                    <Store size={20} color="var(--green-600)" />
                    <div>
                      <strong>มารับเองที่ร้าน</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        ไม่มีค่าจัดส่ง
                      </div>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  className={`mod-option ${fulfillmentType === 'rider' ? 'selected' : ''}`}
                  onClick={() => setFulfillmentType('rider')}
                >
                  <div className="row">
                    <Bike size={20} color="var(--pink-700)" />
                    <div>
                      <strong>ร้านเรียกไรเดอร์ส่งให้</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        ค่าส่งตามจริง / เก็บปลายทาง
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              <div className="field">
                <label htmlFor="pickup-time">
                  {fulfillmentType === 'pickup' ? 'เวลามารับอาหาร' : 'ช่วงเวลาที่ต้องการให้จัดส่ง'}
                </label>
                <input
                  id="pickup-time"
                  className="input"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  placeholder="เช่น 12:00 น. หรือ ทำเสร็จส่งทันที"
                />
              </div>

              {fulfillmentType === 'pickup' ? (
                <div className="tag tag-green" style={{ padding: '9px 13px', borderRadius: 10 }}>
                  📍 {settings?.pickup_address || 'หน้าร้าน Banzai Clean Food'}
                </div>
              ) : (
                <div className="field">
                  <label htmlFor="delivery-address">ที่อยู่จัดส่ง / ลิงก์ปักหมุด</label>
                  <textarea
                    id="delivery-address"
                    className="textarea"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="กรอกบ้านเลขที่ คอนโด จุดสังเกต หรือวางลิงก์ Google Maps (ค่าส่ง Lalamove / GrabExpress คิดตามจริง)"
                  />
                </div>
              )}
            </section>

            <section className="card stack">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                2. ข้อมูลผู้สั่ง (ไม่ต้องสมัครสมาชิก)
              </h2>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="customer-phone">เบอร์โทรศัพท์ (สะสมแต้มอัตโนมัติ)</label>
                  <input
                    id="customer-phone"
                    className="input"
                    type="tel"
                    placeholder="08X-XXX-XXXX"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="customer-name">ชื่อเล่น / ชื่อผู้รับ</label>
                  <input
                    id="customer-name"
                    className="input"
                    placeholder="เช่น คุณมิ้นท์"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {loyalty && loyalty.points > 0 && (
                <div className="tag tag-pink" style={{ padding: '9px 13px', borderRadius: 10 }}>
                  <Sparkles size={15} /> สวัสดีคุณ {loyalty.customer_name || customerName}! แต้มสะสมปัจจุบัน{' '}
                  <strong className="num">{loyalty.points} แต้ม</strong> (ออเดอร์นี้รับเพิ่ม +
                  {totalBoxes * (settings?.points_per_box ?? 1)} แต้มเมื่อยืนยัน)
                </div>
              )}

              <div className="field">
                <label htmlFor="order-note">หมายเหตุถึงร้าน (ถ้ามี)</label>
                <input
                  id="order-note"
                  className="input"
                  placeholder="เช่น ฝากไว้ที่ล็อบบี้, โทรแจ้งก่อนถึง"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
              </div>
            </section>

            {/* PromptPay QR Payment Card */}
            <section className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
              <h2 className="card-title" style={{ marginBottom: 0, width: '100%' }}>
                3. สแกนจ่าย PromptPay QR
              </h2>

              <div style={{ fontSize: '0.94rem', color: 'var(--ink-secondary)' }}>
                ยอดโอนสุทธิ{' '}
                <strong className="num" style={{ fontSize: '1.45rem', color: 'var(--green-700)' }}>
                  ฿{totalAmount.toLocaleString()}
                </strong>
              </div>

              {qrDataUrl ? (
                <div className="qr-frame">
                  <img src={qrDataUrl} alt="PromptPay QR Code" style={{ width: 220, height: 220 }} />
                </div>
              ) : (
                <div style={{ padding: 24, color: 'var(--ink-muted)' }}>กำลังสร้าง PromptPay QR...</div>
              )}

              <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                <strong>{settings?.account_name || 'ร้าน Banzai Clean Food'}</strong>
                <div className="num">พร้อมเพย์: {settings?.promptpay_id || '-'}</div>
              </div>

              <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                {qrDataUrl && (
                  <button type="button" className="btn btn-pink btn-sm" onClick={handleDownloadQr}>
                    <Download size={15} /> บันทึก QR ลงเครื่อง
                  </button>
                )}
                {settings?.promptpay_id && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyPromptPay}>
                    {copiedPromptpay ? <Check size={15} /> : <Copy size={15} />}{' '}
                    {copiedPromptpay ? 'คัดลอกเลขแล้ว!' : 'คัดลอกเลขพร้อมเพย์'}
                  </button>
                )}
              </div>

              <div style={{ width: '100%', textAlign: 'left', marginTop: 6 }} className="field">
                <label htmlFor="slip-upload">แนบรูปสลิปโอนเงิน (ไม่บังคับ — ส่งใน LINE OA ทีหลังได้)</label>
                <label
                  htmlFor="slip-upload"
                  className="btn btn-secondary btn-block"
                  style={{ borderStyle: 'dashed' }}
                >
                  <Upload size={17} />{' '}
                  {slipFile ? `เลือกแล้ว: ${slipFile.name}` : 'แตะเพื่อเลือกรูปสลิปโอนเงิน'}
                </label>
                <input
                  id="slip-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleSlipChange}
                  style={{ display: 'none' }}
                />
                {slipPreview && (
                  <img
                    src={slipPreview}
                    alt="ตัวอย่างสลิป"
                    style={{
                      maxHeight: 220,
                      margin: '8px auto 0',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                    }}
                  />
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <aside className="checkout-summary-col stack">
            <section className="card stack" style={{ gap: 12 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>
                <span>สรุปรายการ ({totalBoxes} กล่อง)</span>
                <span className="num" style={{ color: 'var(--green-700)' }}>
                  ฿{totalAmount.toLocaleString()}
                </span>
              </div>

              {totalSavingsVsDelivery > 0 && (
                <div className="tag tag-pink" style={{ padding: '7px 12px', borderRadius: 10 }}>
                  🎉 สั่งตรงวันนี้ ประหยัดกว่าแอปเดลิเวอรี่ ฿
                  {totalSavingsVsDelivery.toLocaleString()}!
                </div>
              )}

              <div className="live-macro-strip num">
                <div>
                  <strong>{totalCalories}</strong>
                  <span>รวม kcal</span>
                </div>
                <div>
                  <strong>{totalProteinG}g</strong>
                  <span>โปรตีน</span>
                </div>
                <div>
                  <strong>{totalCarbG}g</strong>
                  <span>คาร์บ</span>
                </div>
                <div>
                  <strong>{totalFatG}g</strong>
                  <span>ไขมัน</span>
                </div>
              </div>

              {items.map((item, idx) => (
                <div
                  key={`${item.menuId}-${idx}`}
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: 12,
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.name} className="cart-item-thumb" />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-between" style={{ alignItems: 'flex-start', gap: 6 }}>
                      <strong style={{ fontSize: '0.94rem', lineHeight: 1.3 }}>{item.name}</strong>
                      <strong className="num">฿{(item.unitPrice * item.qty).toLocaleString()}</strong>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }} className="num">
                      {item.calories * item.qty} kcal • P {(item.proteinG * item.qty).toFixed(1)}g
                    </div>
                    {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').length > 0 && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--green-700)', marginTop: 2 }}>
                        {item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู').join(', ')}
                      </div>
                    )}
                    {item.itemNote && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--pink-700)' }}>
                        โน้ต: {item.itemNote}
                      </div>
                    )}
                    <div className="row-between" style={{ marginTop: 6 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 30, padding: '2px 8px' }}
                          onClick={() => updateQty(idx, -1)}
                        >
                          <Minus size={13} />
                        </button>
                        <span className="num" style={{ minWidth: 20, textAlign: 'center', fontWeight: 700 }}>
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 30, padding: '2px 8px' }}
                          onClick={() => updateQty(idx, 1)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ minHeight: 30, padding: '2px 8px' }}
                        onClick={() => removeItem(idx)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div className="row-between" style={{ marginBottom: 4, fontSize: '0.92rem' }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>ค่าอาหาร ({totalBoxes} กล่อง)</span>
                  <span className="num">฿{totalAmount.toLocaleString()}</span>
                </div>
                <div className="row-between" style={{ marginBottom: 10, fontSize: '0.92rem' }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>ค่าจัดส่ง</span>
                  <span style={{ color: 'var(--green-700)', fontWeight: 600 }}>
                    {fulfillmentType === 'pickup' ? 'ฟรี (รับเองที่ร้าน)' : 'เก็บปลายทางตามจริง'}
                  </span>
                </div>
                <div className="row-between">
                  <strong style={{ fontSize: '1.05rem' }}>ยอดโอนสุทธิ</strong>
                  <strong className="num" style={{ fontSize: '1.4rem', color: 'var(--green-700)' }}>
                    ฿{totalAmount.toLocaleString()}
                  </strong>
                </div>
              </div>

              {error && (
                <div
                  style={{
                    background: 'var(--red-50)',
                    color: 'var(--red-600)',
                    border: '1px solid #f4d3d0',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: '0.9rem',
                  }}
                >
                  {error}
                </div>
              )}

              <button
                id="submit-order-btn"
                type="submit"
                className="btn btn-primary btn-lg btn-block"
                disabled={submitting}
              >
                <CheckCircle2 size={20} />{' '}
                {submitting ? 'กำลังส่งออเดอร์...' : `ยืนยันสั่งซื้อ • ฿${totalAmount.toLocaleString()}`}
              </button>
            </section>
          </aside>
        </form>
      )}
    </div>
  );
}
