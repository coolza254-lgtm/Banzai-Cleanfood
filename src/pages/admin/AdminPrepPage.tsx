import { useEffect, useMemo, useState } from 'react';
import { Check, ChefHat, Plus, Power } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { api } from '../../lib/api';
import type { MenuItem, OrderRecord } from '../../types';

interface PrepGroup {
  menuName: string;
  totalQty: number;
  details: Array<{
    orderCode: string;
    customerName: string;
    qty: number;
    mods: string[];
    note: string;
  }>;
}

export function AdminPrepPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newMenu, setNewMenu] = useState({
    name: '',
    description: '',
    category: 'ข้าวคลีน',
    image_url: '/meals/teriyaki-chicken.jpg',
    direct_price: 99,
    delivery_price: 139,
    calories: 400,
    protein_g: 36,
    carb_g: 42,
    fat_g: 8,
    tagsText: 'โปรตีนสูง, ไม่ใส่น้ำตาล',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordList, menuRes] = await Promise.all([api.getOrders(), api.getMenuData()]);
      setOrders(ordList);
      setMenus(menuRes.menus);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  // Aggregate active kitchen queue (CONFIRMED + COOKING + optionally PENDING_SLIP clearly marked)
  const prepGroups = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status === 'CONFIRMED' || o.status === 'COOKING');
    const map: Record<string, PrepGroup> = {};

    for (const ord of activeOrders) {
      for (const item of ord.items) {
        if (!map[item.name]) {
          map[item.name] = { menuName: item.name, totalQty: 0, details: [] };
        }
        map[item.name].totalQty += item.qty;
        map[item.name].details.push({
          orderCode: ord.order_code,
          customerName: ord.customer_name,
          qty: item.qty,
          mods: item.modifiers.filter((m) => m !== 'ข้าวปกติตามเมนู'),
          note: item.itemNote,
        });
      }
    }
    return Object.values(map).sort((a, b) => b.totalQty - a.totalQty);
  }, [orders]);

  const totalPrepBoxes = prepGroups.reduce((s, g) => s + g.totalQty, 0);

  const handleToggleStock = async (menu: MenuItem) => {
    const nextState = !menu.is_available;
    await api.toggleMenuAvailability(menu.id, nextState);
    setMenus((prev) =>
      prev.map((m) => (m.id === menu.id ? { ...m, is_available: nextState } : m))
    );
    showToast(
      nextState
        ? `เปิดขาย "${menu.name}" บนหน้าเว็บแล้ว`
        : `ปิดเมนู "${menu.name}" (ขึ้นว่าหมดชั่วคราวแล้ว)`
    );
  };

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenu.name.trim()) return;
    await api.createMenu({
      name: newMenu.name.trim(),
      description: newMenu.description.trim(),
      category: newMenu.category,
      image_url: newMenu.image_url,
      direct_price: Number(newMenu.direct_price),
      delivery_price: Number(newMenu.delivery_price),
      calories: Number(newMenu.calories),
      protein_g: Number(newMenu.protein_g),
      carb_g: Number(newMenu.carb_g),
      fat_g: Number(newMenu.fat_g),
      tags: newMenu.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      is_available: true,
    });
    setShowAddForm(false);
    setNewMenu({
      ...newMenu,
      name: '',
      description: '',
    });
    showToast('เพิ่มเมนูใหม่ลงหน้าร้านเรียบร้อย');
    loadData();
  };

  return (
    <AdminLayout
      title="ใบสรุปทำอาหารในครัว (Prep List) & ปิดเมนูหมด"
      subtitle="ออกแบบตัวหนังสือใหญ่ให้คุณแม่ดูจำนวนกล่องที่ต้องทำวันนี้ได้ทันที และกดปิดเมนูที่ของหมดได้ใน 1 คลิก"
    >
      {toast && <div className="toast-bar">{toast}</div>}

      <div className="stack">
        {/* Mom's Kitchen Prep Summary */}
        <section className="card stack">
          <div className="row-between">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              <span className="row">
                <ChefHat size={22} color="var(--green-600)" /> ใบสรุปจำนวนกล่องที่ต้องทำ (ยืนยันแล้ว)
              </span>
            </h2>
            <span className="tag tag-green num" style={{ fontSize: '0.95rem', padding: '6px 14px' }}>
              รวมทั้งหมด {totalPrepBoxes} กล่อง
            </span>
          </div>

          {loading ? (
            <div>กำลังโหลดคิวครัว...</div>
          ) : prepGroups.length === 0 ? (
            <div style={{ color: 'var(--ink-muted)', padding: '16px 0' }}>
              ยังไม่มีออเดอร์ยืนยันที่รอทำในตอนนี้ (กดยืนยันสลิปที่หน้า "ออเดอร์" แล้วรายการจะมารวมที่นี่อัตโนมัติ)
            </div>
          ) : (
            <div className="stack" style={{ gap: 12 }}>
              {prepGroups.map((group) => (
                <div
                  key={group.menuName}
                  style={{
                    background: 'var(--green-50)',
                    border: '1px solid var(--green-100)',
                    borderRadius: 14,
                    padding: 16,
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: '1.15rem', color: 'var(--green-700)' }}>
                      {group.menuName}
                    </strong>
                    <span
                      className="num"
                      style={{
                        background: 'var(--green-600)',
                        color: '#fff',
                        padding: '4px 14px',
                        borderRadius: 999,
                        fontWeight: 700,
                        fontSize: '1.05rem',
                      }}
                    >
                      ทำรวม {group.totalQty} กล่อง
                    </span>
                  </div>

                  <div className="stack" style={{ gap: 6 }}>
                    {group.details.map((d, i) => (
                      <div
                        key={i}
                        style={{
                          background: '#fff',
                          borderRadius: 10,
                          padding: '8px 12px',
                          fontSize: '0.96rem',
                        }}
                      >
                        <strong>
                          #{d.orderCode} ({d.customerName}) × {d.qty} กล่อง
                        </strong>
                        {d.mods.length > 0 ? (
                          <div style={{ color: 'var(--green-700)', fontWeight: 600 }}>
                            • {d.mods.join(' / ')}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--ink-muted)' }}> — สูตรปกติ</span>
                        )}
                        {d.note && (
                          <div style={{ color: 'var(--pink-700)', fontWeight: 700 }}>
                            ⚠️ โน้ตพิเศษ: {d.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 1-Tap Menu Stock Toggle */}
        <section className="card stack">
          <div className="row-between">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              เปิด / ปิดเมนูที่ของหมด (1 คลิกอัปเดตหน้าลูกค้าทันที)
            </h2>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddForm((s) => !s)}
            >
              <Plus size={16} /> เพิ่มเมนูใหม่
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateMenu}
              className="stack"
              style={{ background: 'var(--surface-warm)', padding: 16, borderRadius: 14 }}
            >
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="new-menu-name">ชื่อเมนู</label>
                  <input
                    id="new-menu-name"
                    className="input"
                    value={newMenu.name}
                    onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-menu-cat">หมวดหมู่</label>
                  <input
                    id="new-menu-cat"
                    className="input"
                    value={newMenu.category}
                    onChange={(e) => setNewMenu({ ...newMenu, category: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="new-menu-desc">คำอธิบายสั้นๆ</label>
                <input
                  id="new-menu-desc"
                  className="input"
                  value={newMenu.description}
                  onChange={(e) => setNewMenu({ ...newMenu, description: e.target.value })}
                />
              </div>
              <div className="grid-4">
                <div className="field">
                  <label>ราคาขายตรง (฿)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.direct_price}
                    onChange={(e) => setNewMenu({ ...newMenu, direct_price: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>ราคาบนแอป (฿)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.delivery_price}
                    onChange={(e) =>
                      setNewMenu({ ...newMenu, delivery_price: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field">
                  <label>แคลอรี่ (kcal)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.calories}
                    onChange={(e) => setNewMenu({ ...newMenu, calories: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>โปรตีน (g)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.protein_g}
                    onChange={(e) => setNewMenu({ ...newMenu, protein_g: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid-3">
                <div className="field">
                  <label>คาร์บ (g)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.carb_g}
                    onChange={(e) => setNewMenu({ ...newMenu, carb_g: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>ไขมัน (g)</label>
                  <input
                    type="number"
                    className="input num"
                    value={newMenu.fat_g}
                    onChange={(e) => setNewMenu({ ...newMenu, fat_g: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>ป้ายจุดเด่น (คั่นด้วยจุลภาค)</label>
                  <input
                    className="input"
                    value={newMenu.tagsText}
                    onChange={(e) => setNewMenu({ ...newMenu, tagsText: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <button type="submit" className="btn btn-primary">
                  <Check size={17} /> บันทึกเมนูใหม่
                </button>
              </div>
            </form>
          )}

          <div className="grid-2">
            {menus.map((menu) => (
              <div
                key={menu.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 12,
                  borderRadius: 14,
                  border: '1px solid var(--border)',
                  background: menu.is_available ? '#fff' : 'var(--surface-warm)',
                }}
              >
                <div className="row" style={{ gap: 10 }}>
                  <img
                    src={menu.image_url}
                    alt={menu.name}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 10,
                      objectFit: 'cover',
                      opacity: menu.is_available ? 1 : 0.45,
                    }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.98rem', display: 'block' }}>{menu.name}</strong>
                    <span className="num" style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                      ฿{menu.direct_price} • {menu.calories} kcal • P {menu.protein_g}g
                    </span>
                  </div>
                </div>

                <button
                  id={`toggle-stock-${menu.id}`}
                  type="button"
                  className={`btn btn-sm ${menu.is_available ? 'btn-primary' : 'btn-danger'}`}
                  onClick={() => handleToggleStock(menu)}
                  style={{ flexShrink: 0, minWidth: 112 }}
                >
                  <Power size={15} /> {menu.is_available ? 'พร้อมขาย' : 'หมดชั่วคราว'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
