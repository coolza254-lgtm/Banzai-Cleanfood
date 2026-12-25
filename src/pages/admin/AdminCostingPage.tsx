import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, Save, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { api } from '../../lib/api';
import { calculateDishCostSummary, calculateEffectiveUnitCost } from '../../lib/costing';
import type { Ingredient, IngredientCategory, MenuItem, ShopSettings } from '../../types';

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  PROTEIN: 'เนื้อสัตว์ / โปรตีน',
  CARB: 'ข้าว / คาร์บ',
  VEGGIE: 'ผักสด / ผลไม้',
  SAUCE: 'ซอส / เครื่องปรุง',
  PACKAGING: 'แพ็กเกจจิ้ง / กล่อง',
};

export function AdminCostingPage() {
  const [tab, setTab] = useState<'DISH' | 'INGREDIENTS'>('DISH');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Dish Costing State
  const [selectedMenuId, setSelectedMenuId] = useState('');
  const [gpChannel, setGpChannel] = useState<'GRAB' | 'LINEMAN' | 'SHOPEEFOOD' | 'ROBINHOOD'>(
    'GRAB'
  );
  const [draftRecipe, setDraftRecipe] = useState<
    Array<{ ingredient_id: string; qty_used: number; note: string }>
  >([]);
  const [draftDirectPrice, setDraftDirectPrice] = useState(0);
  const [draftDeliveryPrice, setDraftDeliveryPrice] = useState(0);
  const [newLineIngId, setNewLineIngId] = useState('');
  const [newLineQty, setNewLineQty] = useState('100');
  const [savingRecipe, setSavingRecipe] = useState(false);

  // Ingredient Form State
  const [editingIngId, setEditingIngId] = useState<string | null>(null);
  const [ingForm, setIngForm] = useState<Omit<Ingredient, 'id'>>({
    name: '',
    category: 'PROTEIN',
    purchase_price: 100,
    purchase_qty: 1000,
    unit: 'g',
    yield_percent: 80,
    supplier_note: '',
  });

  const selectDish = (menu: MenuItem) => {
    setSelectedMenuId(menu.id);
    setDraftDirectPrice(menu.direct_price);
    setDraftDeliveryPrice(menu.delivery_price);
    setDraftRecipe(
      (menu.recipe_items ?? []).map((r) => ({
        ingredient_id: r.ingredient_id,
        qty_used: r.qty_used,
        note: r.note,
      }))
    );
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ings, menuData, shop] = await Promise.all([
        api.getIngredients(),
        api.getMenuData(),
        api.getSettings(),
      ]);
      setIngredients(ings);
      setMenus(menuData.menus);
      setSettings(shop);
      if (menuData.menus.length > 0 && !selectedMenuId) {
        selectDish(menuData.menus[0]);
      }
      if (ings.length > 0 && !newLineIngId) {
        setNewLineIngId(ings[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const selectedMenu = useMemo(
    () => menus.find((m) => m.id === selectedMenuId) ?? null,
    [menus, selectedMenuId]
  );

  const ingredientsById = useMemo(() => {
    const map: Record<string, Ingredient> = {};
    for (const ing of ingredients) map[ing.id] = ing;
    return map;
  }, [ingredients]);

  const activeGpPercent = useMemo(() => {
    if (!settings) return 30;
    if (gpChannel === 'GRAB') return settings.gp_grab;
    if (gpChannel === 'LINEMAN') return settings.gp_lineman;
    if (gpChannel === 'SHOPEEFOOD') return settings.gp_shopeefood;
    return settings.gp_robinhood;
  }, [settings, gpChannel]);

  const costSummary = useMemo(() => {
    return calculateDishCostSummary({
      recipeItems: draftRecipe.map((r, idx) => ({
        id: `draft-${idx}`,
        menu_item_id: selectedMenuId,
        ingredient_id: r.ingredient_id,
        qty_used: r.qty_used,
        note: r.note,
      })),
      ingredientsById,
      directPrice: draftDirectPrice,
      deliveryPrice: draftDeliveryPrice,
      gpPercent: activeGpPercent,
      gpVatPercent: settings?.gp_vat_percent ?? 7,
      targetFoodCostPercent: settings?.target_food_cost_percent ?? 35,
    });
  }, [
    draftRecipe,
    selectedMenuId,
    ingredientsById,
    draftDirectPrice,
    draftDeliveryPrice,
    activeGpPercent,
    settings,
  ]);

  const handleAddRecipeLine = () => {
    const qtyNum = Number(newLineQty);
    if (!newLineIngId || qtyNum <= 0) return;
    setDraftRecipe((prev) => [...prev, { ingredient_id: newLineIngId, qty_used: qtyNum, note: '' }]);
  };

  const handleSaveDishCost = async () => {
    if (!selectedMenu) return;
    setSavingRecipe(true);
    try {
      await api.saveMenuRecipe(selectedMenu.id, draftRecipe);
      await api.updateMenu(selectedMenu.id, {
        ...selectedMenu,
        direct_price: draftDirectPrice,
        delivery_price: draftDeliveryPrice,
      });
      await loadAll();
      showToast(`บันทึกสูตรต้นทุนและราคา "${selectedMenu.name}" เรียบร้อย`);
    } finally {
      setSavingRecipe(false);
    }
  };

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingForm.name.trim()) return;
    if (editingIngId) {
      await api.updateIngredient(editingIngId, ingForm);
      showToast(`อัปเดตราคา "${ingForm.name}" แล้ว (ต้นทุนทุกเมนูอัปเดตอัตโนมัติ)`);
    } else {
      await api.createIngredient(ingForm);
      showToast(`เพิ่มวัตถุดิบ "${ingForm.name}" แล้ว`);
    }
    setEditingIngId(null);
    setIngForm({
      name: '',
      category: 'PROTEIN',
      purchase_price: 100,
      purchase_qty: 1000,
      unit: 'g',
      yield_percent: 85,
      supplier_note: '',
    });
    await loadAll();
  };

  const startEditIngredient = (ing: Ingredient) => {
    setEditingIngId(ing.id);
    setIngForm({
      name: ing.name,
      category: ing.category,
      purchase_price: ing.purchase_price,
      purchase_qty: ing.purchase_qty,
      unit: ing.unit,
      yield_percent: ing.yield_percent,
      supplier_note: ing.supplier_note,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteIngredient = async (ing: Ingredient) => {
    if (!confirm(`ลบวัตถุดิบ "${ing.name}" ใช่ไหม?`)) return;
    await api.deleteIngredient(ing.id);
    await loadAll();
    showToast(`ลบ "${ing.name}" แล้ว`);
  };

  return (
    <AdminLayout
      title="ระบบคำนวณต้นทุนอาหาร (Costing & GP)"
      subtitle="รวมต้นทุนวัตถุดิบ + % สูญเสียตอนปรุง (Yield %) + แพ็กเกจจิ้ง เทียบกำไรขายตรงกับแอปเดลิเวอรี่ทันที"
    >
      {toast && <div className="toast-bar">{toast}</div>}

      <div className="row" style={{ marginBottom: 16 }}>
        <button
          id="tab-dish-costing"
          type="button"
          className={`btn ${tab === 'DISH' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('DISH')}
        >
          1. คำนวณต้นทุนต่อกล่อง
        </button>
        <button
          id="tab-ingredients-db"
          type="button"
          className={`btn ${tab === 'INGREDIENTS' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('INGREDIENTS')}
        >
          2. ราคาวัตถุดิบ &amp; Yield % ({ingredients.length})
        </button>
      </div>

      {loading ? (
        <div className="card">กำลังโหลดข้อมูลต้นทุน...</div>
      ) : tab === 'DISH' ? (
        <div className="stack">
          {/* Dish Selector + App GP selector */}
          <section className="card grid-2">
            <div className="field">
              <label htmlFor="select-cost-menu">เลือกเมนูที่ต้องการคำนวณต้นทุน</label>
              <select
                id="select-cost-menu"
                className="select"
                value={selectedMenuId}
                onChange={(e) => {
                  const found = menus.find((m) => m.id === e.target.value);
                  if (found) selectDish(found);
                }}
              >
                {menus.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (ขายตรง ฿{m.direct_price})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="select-gp-channel">เทียบค่า GP แอปเดลิเวอรี่</label>
              <select
                id="select-gp-channel"
                className="select"
                value={gpChannel}
                onChange={(e) =>
                  setGpChannel(e.target.value as 'GRAB' | 'LINEMAN' | 'SHOPEEFOOD' | 'ROBINHOOD')
                }
              >
                <option value="GRAB">GrabFood (GP {settings?.gp_grab ?? 30}% + VAT)</option>
                <option value="LINEMAN">LINE MAN (GP {settings?.gp_lineman ?? 30}% + VAT)</option>
                <option value="SHOPEEFOOD">
                  ShopeeFood (GP {settings?.gp_shopeefood ?? 30}% + VAT)
                </option>
                <option value="ROBINHOOD">
                  Robinhood (GP {settings?.gp_robinhood ?? 25}% + VAT)
                </option>
              </select>
            </div>
          </section>

          {/* Live Cost & Profit KPI Cards */}
          <div className="grid-4">
            <div className="kpi-card">
              <div className="kpi-label">ต้นทุนรวมต่อกล่อง</div>
              <div className="kpi-value num">฿{costSummary.totalCost.toFixed(2)}</div>
              <div className="kpi-sub num">
                วัตถุดิบ ฿{costSummary.ingredientCost.toFixed(2)} + กล่อง ฿
                {costSummary.packagingCost.toFixed(2)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Food Cost % (ขายตรง)</div>
              <div
                className="kpi-value num"
                style={{
                  color:
                    costSummary.directFoodCostPercent > (settings?.target_food_cost_percent ?? 35)
                      ? 'var(--red-600)'
                      : 'var(--green-700)',
                }}
              >
                {costSummary.directFoodCostPercent.toFixed(1)}%
              </div>
              <div className="kpi-sub">
                เป้าที่ตั้งไว้ ≤ {settings?.target_food_cost_percent ?? 35}%
              </div>
            </div>

            <div className="kpi-card highlight-green">
              <div className="kpi-label">กำไรสุทธิ: ขายตรง (GP 0%)</div>
              <div className="kpi-value num" style={{ color: 'var(--green-700)' }}>
                +฿{costSummary.directProfit.toFixed(2)}
              </div>
              <div className="kpi-sub num">
                Margin {costSummary.directMarginPercent.toFixed(1)}% จากราคา ฿{draftDirectPrice}
              </div>
            </div>

            <div className="kpi-card highlight-pink">
              <div className="kpi-label">
                กำไรสุทธิ: {gpChannel} (GP {costSummary.deliveryEffectiveGpRate}%)
              </div>
              <div
                className="kpi-value num"
                style={{
                  color: costSummary.deliveryProfit < 20 ? 'var(--red-600)' : 'var(--pink-700)',
                }}
              >
                {costSummary.deliveryProfit >= 0 ? '+' : ''}฿{costSummary.deliveryProfit.toFixed(2)}
              </div>
              <div className="kpi-sub num">
                หัก GP ฿{costSummary.deliveryGpFee.toFixed(2)} เหลือรับจริง ฿
                {costSummary.deliveryNetRevenue.toFixed(2)}
              </div>
            </div>
          </div>

          {costSummary.deliveryProfit < 20 && (
            <div
              className="card row"
              style={{
                background: 'var(--red-50)',
                borderColor: '#f4d3d0',
                color: 'var(--red-600)',
              }}
            >
              <AlertTriangle size={20} />
              <span>
                <strong>คำเตือนกำไรต่ำบนแอปเดลิเวอรี่!</strong> หลังหัก GP+VAT แล้วเหลือกำไรเพียง ฿
                {costSummary.deliveryProfit.toFixed(2)} แนะนำตั้งราคาบนแอปอย่างน้อย{' '}
                <strong>฿{costSummary.recommendedDeliveryPrice}</strong>
              </span>
            </div>
          )}

          {/* Selling Price & Pricing Helper */}
          <section className="card stack">
            <div className="card-title" style={{ marginBottom: 0 }}>
              <span>ตั้งราคาขาย &amp; ตัวช่วยแนะนำราคา</span>
              <button
                type="button"
                className="btn btn-pink btn-sm"
                onClick={() => {
                  setDraftDirectPrice(costSummary.recommendedDirectPrice);
                  setDraftDeliveryPrice(costSummary.recommendedDeliveryPrice);
                }}
              >
                ใช้ราคาแนะนำ (฿{costSummary.recommendedDirectPrice} / ฿
                {costSummary.recommendedDeliveryPrice})
              </button>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="draft-direct-price">ราคาขายตรง (หน้าร้าน / LINE OA) — บาท</label>
                <input
                  id="draft-direct-price"
                  type="number"
                  className="input num"
                  value={draftDirectPrice}
                  onChange={(e) => setDraftDirectPrice(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="draft-delivery-price">ราคาขายบนแอปเดลิเวอรี่ — บาท</label>
                <input
                  id="draft-delivery-price"
                  type="number"
                  className="input num"
                  value={draftDeliveryPrice}
                  onChange={(e) => setDraftDeliveryPrice(Number(e.target.value))}
                />
              </div>
            </div>
          </section>

          {/* Recipe Ingredients Breakdown Table */}
          <section className="card stack">
            <div className="row-between">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                สูตรวัตถุดิบ &amp; แพ็กเกจจิ้งต่อ 1 กล่อง
              </h2>
              <button
                id="save-dish-cost-btn"
                type="button"
                className="btn btn-primary"
                disabled={savingRecipe}
                onClick={handleSaveDishCost}
              >
                <Save size={17} /> {savingRecipe ? 'กำลังบันทึก...' : 'บันทึกสูตร & ราคา'}
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table num">
                <thead>
                  <tr>
                    <th>วัตถุดิบ / แพ็กเกจ</th>
                    <th>Yield %</th>
                    <th>ปริมาณที่ใช้</th>
                    <th>ต้นทุน/หน่วยสุทธิ</th>
                    <th>ต้นทุนรวม</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {draftRecipe.map((row, idx) => {
                    const ing = ingredientsById[row.ingredient_id];
                    if (!ing) return null;
                    const unitCost = calculateEffectiveUnitCost(
                      ing.purchase_price,
                      ing.purchase_qty,
                      ing.yield_percent
                    );
                    const lineTotal = unitCost * row.qty_used;
                    return (
                      <tr key={`${row.ingredient_id}-${idx}`}>
                        <td>
                          <strong>{ing.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                            {CATEGORY_LABELS[ing.category]}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`tag ${ing.yield_percent < 100 ? 'tag-amber' : 'tag-green'}`}
                          >
                            {ing.yield_percent}%
                          </span>
                        </td>
                        <td>
                          <div className="row" style={{ gap: 6 }}>
                            <input
                              type="number"
                              step="0.5"
                              className="input num"
                              style={{ width: 92, minHeight: 38, padding: '6px 10px' }}
                              value={row.qty_used}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setDraftRecipe((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, qty_used: val } : item
                                  )
                                );
                              }}
                            />
                            <span>{ing.unit}</span>
                          </div>
                        </td>
                        <td>฿{unitCost.toFixed(4)}/{ing.unit}</td>
                        <td style={{ fontWeight: 700, color: 'var(--green-700)' }}>
                          ฿{lineTotal.toFixed(2)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              setDraftRecipe((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="ลบรายการ"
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

            {/* Add Ingredient to Recipe */}
            <div
              style={{
                background: 'var(--surface-warm)',
                padding: 14,
                borderRadius: 12,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                alignItems: 'flex-end',
              }}
            >
              <div className="field" style={{ flex: '2 1 220px' }}>
                <label htmlFor="add-recipe-ing">เพิ่มวัตถุดิบ/แพ็กเกจเข้าสูตร</label>
                <select
                  id="add-recipe-ing"
                  className="select"
                  value={newLineIngId}
                  onChange={(e) => setNewLineIngId(e.target.value)}
                >
                  {ingredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name} ({ing.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ flex: '1 1 110px' }}>
                <label htmlFor="add-recipe-qty">ปริมาณที่ใช้</label>
                <input
                  id="add-recipe-qty"
                  type="number"
                  step="0.5"
                  className="input num"
                  value={newLineQty}
                  onChange={(e) => setNewLineQty(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddRecipeLine}>
                <Plus size={17} /> เพิ่มลงสูตร
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* TAB 2: INGREDIENTS MASTER DATABASE */
        <div className="stack">
          <form onSubmit={handleSaveIngredient} className="card stack">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              {editingIngId ? 'แก้ไขราคาวัตถุดิบ / Yield %' : 'เพิ่มวัตถุดิบหรือแพ็กเกจจิ้งใหม่'}
            </h2>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="ing-name">ชื่อวัตถุดิบ / กล่อง</label>
                <input
                  id="ing-name"
                  className="input"
                  placeholder="เช่น อกไก่สด, กล่องเบนโตะ"
                  value={ingForm.name}
                  onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="ing-category">หมวดหมู่</label>
                <select
                  id="ing-category"
                  className="select"
                  value={ingForm.category}
                  onChange={(e) =>
                    setIngForm({ ...ingForm, category: e.target.value as IngredientCategory })
                  }
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ing-unit">หน่วยที่ใช้ในสูตร</label>
                <select
                  id="ing-unit"
                  className="select"
                  value={ingForm.unit}
                  onChange={(e) => setIngForm({ ...ingForm, unit: e.target.value })}
                >
                  <option value="g">กรัม (g)</option>
                  <option value="ml">มิลลิลิตร (ml)</option>
                  <option value="pcs">ชิ้น / ฟอง / ชุด (pcs)</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="ing-price">ราคาที่ซื้อ (บาท)</label>
                <input
                  id="ing-price"
                  type="number"
                  step="0.5"
                  className="input num"
                  value={ingForm.purchase_price}
                  onChange={(e) =>
                    setIngForm({ ...ingForm, purchase_price: Number(e.target.value) })
                  }
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="ing-qty">ปริมาณต่อแพ็กที่ซื้อ ({ingForm.unit})</label>
                <input
                  id="ing-qty"
                  type="number"
                  step="1"
                  className="input num"
                  value={ingForm.purchase_qty}
                  onChange={(e) => setIngForm({ ...ingForm, purchase_qty: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="ing-yield">
                  Yield % (เนื้อสุก/ใช้ได้จริง — เช่น อกไก่ย่าง 78%, ข้าวหุงสุก 220%)
                </label>
                <input
                  id="ing-yield"
                  type="number"
                  step="1"
                  className="input num"
                  value={ingForm.yield_percent}
                  onChange={(e) =>
                    setIngForm({ ...ingForm, yield_percent: Number(e.target.value) })
                  }
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="ing-supplier">แหล่งซื้อ / โน้ตเพิ่มเติม</label>
              <input
                id="ing-supplier"
                className="input"
                placeholder="เช่น แม็คโคร แพ็ก 1 กก., ตลาดเช้า"
                value={ingForm.supplier_note}
                onChange={(e) => setIngForm({ ...ingForm, supplier_note: e.target.value })}
              />
            </div>

            <div className="row-between">
              <div className="tag tag-green num" style={{ padding: '8px 14px', fontSize: '0.9rem' }}>
                ต้นทุนสุทธิหลังคิด Yield:{' '}
                <strong>
                  ฿
                  {calculateEffectiveUnitCost(
                    ingForm.purchase_price,
                    ingForm.purchase_qty,
                    ingForm.yield_percent
                  ).toFixed(4)}
                  /{ingForm.unit}
                </strong>
              </div>
              <div className="row">
                {editingIngId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingIngId(null)}
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
                <button type="submit" className="btn btn-primary">
                  <Check size={17} /> {editingIngId ? 'บันทึกการแก้ไข' : 'เพิ่มวัตถุดิบ'}
                </button>
              </div>
            </div>
          </form>

          <section className="card">
            <h2 className="card-title">รายการวัตถุดิบทั้งหมด ({ingredients.length})</h2>
            <div className="table-wrap">
              <table className="data-table num">
                <thead>
                  <tr>
                    <th>ชื่อวัตถุดิบ</th>
                    <th>ราคาซื้อ</th>
                    <th>Yield %</th>
                    <th>ต้นทุนสุทธิ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {ingredients.map((ing) => {
                    const eff = calculateEffectiveUnitCost(
                      ing.purchase_price,
                      ing.purchase_qty,
                      ing.yield_percent
                    );
                    return (
                      <tr key={ing.id}>
                        <td>
                          <strong>{ing.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                            {CATEGORY_LABELS[ing.category]}
                            {ing.supplier_note ? ` • ${ing.supplier_note}` : ''}
                          </div>
                        </td>
                        <td>
                          ฿{ing.purchase_price} / {ing.purchase_qty} {ing.unit}
                        </td>
                        <td>
                          <span
                            className={`tag ${ing.yield_percent < 100 ? 'tag-amber' : 'tag-green'}`}
                          >
                            {ing.yield_percent}%
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--green-700)' }}>
                          ฿{eff.toFixed(4)}/{ing.unit}
                        </td>
                        <td>
                          <div className="row" style={{ gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => startEditIngredient(ing)}
                            >
                              แก้ราคา
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteIngredient(ing)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
