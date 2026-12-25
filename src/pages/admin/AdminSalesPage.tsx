import { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { api } from '../../lib/api';
import { calculateSaleGpBreakdown, summarizeMultiChannelSales } from '../../lib/gp';
import type {
  ExternalSaleChannel,
  ExternalSaleRecord,
  OrderRecord,
  ShopSettings,
} from '../../types';

const CHANNEL_LABELS: Record<ExternalSaleChannel, string> = {
  WALK_IN: 'หน้าร้าน (Walk-in)',
  GRAB: 'GrabFood',
  LINEMAN: 'LINE MAN',
  SHOPEEFOOD: 'ShopeeFood',
  ROBINHOOD: 'Robinhood',
  LINE_MANUAL: 'แชท LINE OA (จดเอง)',
};

export function AdminSalesPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [externalSales, setExternalSales] = useState<ExternalSaleRecord[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Quick Record External Sale form
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [channel, setChannel] = useState<ExternalSaleChannel>('GRAB');
  const [grossAmount, setGrossAmount] = useState('');
  const [boxCount, setBoxCount] = useState('');
  const [gpPercent, setGpPercent] = useState(30);
  const [note, setNote] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordList, extList, shop] = await Promise.all([
        api.getOrders(),
        api.getExternalSales(),
        api.getSettings(),
      ]);
      setOrders(ordList);
      setExternalSales(extList);
      setSettings(shop);
      setGpPercent(shop.gp_grab ?? 30);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2300);
  };

  const handleChannelChange = (ch: ExternalSaleChannel) => {
    setChannel(ch);
    if (!settings) return;
    if (ch === 'WALK_IN' || ch === 'LINE_MANUAL') setGpPercent(0);
    else if (ch === 'GRAB') setGpPercent(settings.gp_grab);
    else if (ch === 'LINEMAN') setGpPercent(settings.gp_lineman);
    else if (ch === 'SHOPEEFOOD') setGpPercent(settings.gp_shopeefood);
    else if (ch === 'ROBINHOOD') setGpPercent(settings.gp_robinhood);
  };

  const summary = useMemo(
    () =>
      summarizeMultiChannelSales(
        orders,
        externalSales,
        settings?.gp_grab ?? 30,
        settings?.gp_vat_percent ?? 7
      ),
    [orders, externalSales, settings]
  );

  const handleAddSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grossAmount || Number(grossAmount) <= 0) return;
    await api.createExternalSale({
      sale_date: saleDate,
      channel,
      gross_amount: Number(grossAmount),
      box_count: Number(boxCount || 0),
      gp_percent: Number(gpPercent),
      gp_vat_percent: settings?.gp_vat_percent ?? 7,
      note: note.trim(),
    });
    setGrossAmount('');
    setBoxCount('');
    setNote('');
    showToast('บันทึกยอดขายเรียบร้อยแล้ว');
    loadData();
  };

  const handleDeleteSale = async (id: string) => {
    await api.deleteExternalSale(id);
    setExternalSales((prev) => prev.filter((s) => s.id !== id));
    showToast('ลบรายการยอดขายแล้ว');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const updated = await api.updateSettings(settings);
    setSettings(updated);
    showToast('บันทึกการตั้งค่าร้าน (PromptPay / LINE OA / GP) เรียบร้อย');
  };

  return (
    <AdminLayout
      title="สรุปยอดขายทุกช่องทาง & ตั้งค่าร้าน"
      subtitle="รวมยอดสั่งตรงจากเว็บ + บันทึกยอดหน้าร้าน/แอปเดลิเวอรี่ เพื่อดูยอดสุทธิหลังหักค่า GP และเงินที่ประหยัดได้"
    >
      {toast && <div className="toast-bar">{toast}</div>}

      {loading ? (
        <div className="card">กำลังโหลดข้อมูลยอดขาย...</div>
      ) : (
        <div className="stack">
          {/* Multi-Channel KPI */}
          <div className="grid-4">
            <div className="kpi-card">
              <div className="kpi-label">ยอดขายรวมทุกช่องทาง</div>
              <div className="kpi-value num">฿{summary.totalGross.toLocaleString()}</div>
              <div className="kpi-sub num">
                รวม {summary.directBoxes + summary.externalBoxes} กล่อง
              </div>
            </div>
            <div className="kpi-card highlight-green">
              <div className="kpi-label">ยอดสุทธิที่ร้านได้รับจริง</div>
              <div className="kpi-value num" style={{ color: 'var(--green-700)' }}>
                ฿{summary.totalNet.toLocaleString()}
              </div>
              <div className="kpi-sub num">
                สั่งตรง ฿{summary.directGross.toLocaleString()} (GP 0%)
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">ค่า GP + VAT ที่เสียให้แอป</div>
              <div className="kpi-value num" style={{ color: 'var(--red-600)' }}>
                -฿{summary.totalGpFee.toLocaleString()}
              </div>
              <div className="kpi-sub">จากยอดขายบนแอปเดลิเวอรี่</div>
            </div>
            <div className="kpi-card highlight-pink">
              <div className="kpi-label">ประหยัดค่า GP จากเว็บสั่งตรง</div>
              <div className="kpi-value num" style={{ color: 'var(--pink-700)' }}>
                +฿{summary.estimatedGpSavedByDirect.toLocaleString()}
              </div>
              <div className="kpi-sub">เทียบกับเรท Grab/LINE MAN</div>
            </div>
          </div>

          {/* Record External Sales */}
          <form onSubmit={handleAddSale} className="card stack">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              บันทึกยอดขายหน้าร้าน / แอปเดลิเวอรี่ประจำวัน
            </h2>
            <div className="grid-4">
              <div className="field">
                <label htmlFor="sale-date">วันที่</label>
                <input
                  id="sale-date"
                  type="date"
                  className="input"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="sale-channel">ช่องทางขาย</label>
                <select
                  id="sale-channel"
                  className="select"
                  value={channel}
                  onChange={(e) => handleChannelChange(e.target.value as ExternalSaleChannel)}
                >
                  {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sale-gross">ยอดขายก่อนหัก GP (บาท)</label>
                <input
                  id="sale-gross"
                  type="number"
                  className="input num"
                  placeholder="เช่น 1500"
                  value={grossAmount}
                  onChange={(e) => setGrossAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="sale-boxes">จำนวนกล่อง</label>
                <input
                  id="sale-boxes"
                  type="number"
                  className="input num"
                  placeholder="เช่น 10"
                  value={boxCount}
                  onChange={(e) => setBoxCount(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="sale-gp">เรท GP (%) — VAT {settings?.gp_vat_percent ?? 7}% คำนวณเพิ่มอัตโนมัติ</label>
                <input
                  id="sale-gp"
                  type="number"
                  step="0.5"
                  className="input num"
                  value={gpPercent}
                  onChange={(e) => setGpPercent(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="sale-note">โน้ต (ถ้ามี)</label>
                <input
                  id="sale-note"
                  className="input"
                  placeholder="เช่น รอบเที่ยง, โปรโมชันแคมเปญ"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={17} /> บันทึกยอดขาย
              </button>
            </div>
          </form>

          {/* Sales History Table */}
          <section className="card">
            <h2 className="card-title">ประวัติยอดขายหน้าร้าน &amp; แอปเดลิเวอรี่</h2>
            <div className="table-wrap">
              <table className="data-table num">
                <thead>
                  <tr>
                    <th>วันที่</th>
                    <th>ช่องทาง</th>
                    <th>ยอดขายรวม</th>
                    <th>หัก GP+VAT</th>
                    <th>รับสุทธิ</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {externalSales.map((s) => {
                    const b = calculateSaleGpBreakdown(s.gross_amount, s.gp_percent, s.gp_vat_percent);
                    return (
                      <tr key={s.id}>
                        <td>{s.sale_date}</td>
                        <td>
                          <strong>{CHANNEL_LABELS[s.channel]}</strong>
                          {s.note && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                              {s.note}
                            </div>
                          )}
                        </td>
                        <td>
                          ฿{b.grossAmount.toLocaleString()} ({s.box_count} กล่อง)
                        </td>
                        <td style={{ color: b.gpFee > 0 ? 'var(--red-600)' : 'var(--ink-muted)' }}>
                          {b.gpFee > 0 ? `-฿${b.gpFee.toLocaleString()} (${b.effectiveGpRate}%)` : '0%'}
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--green-700)' }}>
                          ฿{b.netAmount.toLocaleString()}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteSale(s.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Shop Settings (PromptPay, LINE OA, GP Rates) */}
          {settings && (
            <form onSubmit={handleSaveSettings} className="card stack">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                ตั้งค่าร้าน Banzai Clean Food (PromptPay / LINE OA / เรท GP)
              </h2>

              <div className="grid-2">
                <div className="field">
                  <label>ชื่อร้าน</label>
                  <input
                    className="input"
                    value={settings.shop_name}
                    onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>เวลาเปิด-ปิด</label>
                  <input
                    className="input"
                    value={settings.open_hours}
                    onChange={(e) => setSettings({ ...settings, open_hours: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>เบอร์ / เลข PromptPay (สร้าง QR อัตโนมัติ)</label>
                  <input
                    className="input num"
                    value={settings.promptpay_id}
                    onChange={(e) => setSettings({ ...settings, promptpay_id: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>ชื่อบัญชีรับโอน</label>
                  <input
                    className="input"
                    value={settings.account_name}
                    onChange={(e) => setSettings({ ...settings, account_name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>LINE OA ID (เช่น @banzaicleanfood)</label>
                  <input
                    className="input"
                    value={settings.line_oa_id}
                    onChange={(e) => setSettings({ ...settings, line_oa_id: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>ลิงก์เพิ่มเพื่อน LINE OA</label>
                  <input
                    className="input"
                    value={settings.line_oa_url}
                    onChange={(e) => setSettings({ ...settings, line_oa_url: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-4">
                <div className="field">
                  <label>GP Grab (%)</label>
                  <input
                    type="number"
                    className="input num"
                    value={settings.gp_grab}
                    onChange={(e) => setSettings({ ...settings, gp_grab: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>GP LINE MAN (%)</label>
                  <input
                    type="number"
                    className="input num"
                    value={settings.gp_lineman}
                    onChange={(e) => setSettings({ ...settings, gp_lineman: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>GP ShopeeFood (%)</label>
                  <input
                    type="number"
                    className="input num"
                    value={settings.gp_shopeefood}
                    onChange={(e) =>
                      setSettings({ ...settings, gp_shopeefood: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field">
                  <label>เป้า Food Cost (%)</label>
                  <input
                    type="number"
                    className="input num"
                    value={settings.target_food_cost_percent}
                    onChange={(e) =>
                      setSettings({ ...settings, target_food_cost_percent: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div>
                <button type="submit" className="btn btn-primary">
                  <Save size={17} /> บันทึกการตั้งค่าร้าน
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
