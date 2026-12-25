import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { calculateCustomizedDish } from '../lib/nutrition';
import { useCart } from '../context/CartContext';
import type { MenuItem, ModifierOption, ShopSettings } from '../types';

export function StorefrontPage() {
  const navigate = useNavigate();
  const { addItem, totalBoxes, totalAmount } = useCart();

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [modifiers, setModifiers] = useState<ModifierOption[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [trackCode, setTrackCode] = useState('');
  const [showTrackBox, setShowTrackBox] = useState(false);

  // Customization modal state
  const [activeMenu, setActiveMenu] = useState<MenuItem | null>(null);
  const [selectedModIds, setSelectedModIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [itemNote, setItemNote] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    Promise.all([api.getMenuData(), api.getSettings()])
      .then(([menuRes, shopRes]) => {
        setMenus(menuRes.menus);
        setModifiers(menuRes.modifiers);
        setSettings(shopRes);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'โหลดเมนูไม่สำเร็จ'))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['ทั้งหมด']);
    menus.forEach((m) => set.add(m.category));
    return Array.from(set);
  }, [menus]);

  const nutritionTags = ['โปรตีนสูง', 'แคลต่ำ', 'คีโต', 'ไม่ใส่น้ำตาล'];

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      if (selectedCategory !== 'ทั้งหมด' && m.category !== selectedCategory) return false;
      if (selectedTag) {
        if (selectedTag === 'แคลต่ำ') {
          return m.calories <= 400 || m.tags.includes('แคลต่ำ');
        }
        if (!m.tags.includes(selectedTag)) return false;
      }
      return true;
    });
  }, [menus, selectedCategory, selectedTag]);

  const modifierGroups = useMemo(() => {
    const groups: Record<string, ModifierOption[]> = {};
    for (const mod of modifiers) {
      if (!groups[mod.group_name]) groups[mod.group_name] = [];
      groups[mod.group_name].push(mod);
    }
    return Object.entries(groups);
  }, [modifiers]);

  const openCustomizer = (menu: MenuItem) => {
    if (!menu.is_available) return;
    const defaultIds = modifiers.filter((m) => m.is_default).map((m) => m.id);
    setActiveMenu(menu);
    setSelectedModIds(defaultIds);
    setQty(1);
    setItemNote('');
  };

  const toggleModifier = (mod: ModifierOption) => {
    if (mod.selection_type === 'single') {
      const sameGroupIds = new Set(
        modifiers.filter((m) => m.group_name === mod.group_name).map((m) => m.id)
      );
      setSelectedModIds((prev) => [...prev.filter((id) => !sameGroupIds.has(id)), mod.id]);
    } else {
      setSelectedModIds((prev) =>
        prev.includes(mod.id) ? prev.filter((id) => id !== mod.id) : [...prev, mod.id]
      );
    }
  };

  const liveResult = useMemo(() => {
    if (!activeMenu) return null;
    const selectedMods = modifiers.filter((m) => selectedModIds.includes(m.id));
    return calculateCustomizedDish(activeMenu, selectedMods);
  }, [activeMenu, modifiers, selectedModIds]);

  const handleAddToCart = () => {
    if (!activeMenu || !liveResult) return;
    addItem({
      menuId: activeMenu.id,
      name: activeMenu.name,
      qty,
      unitPrice: liveResult.unitPrice,
      calories: liveResult.calories,
      proteinG: liveResult.proteinG,
      carbG: liveResult.carbG,
      fatG: liveResult.fatG,
      modifiers: liveResult.selectedNames,
      itemNote: itemNote.trim(),
    });
    setActiveMenu(null);
    setToast(`เพิ่ม "${activeMenu.name}" ลงตะกร้าแล้ว`);
    setTimeout(() => setToast(''), 2200);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    navigate(`/track/${encodeURIComponent(trackCode.trim().toUpperCase())}`);
  };

  return (
    <div className="store-shell">
      {toast && <div className="toast-bar">{toast}</div>}

      <header className="store-header">
        <div className="brand-lockup">
          <img
            src="/brand/logo-pink.png"
            alt="Banzai Clean Food Logo"
            className="brand-logo-img"
          />
          <div>
            <div className="brand-title">{settings?.shop_name || 'Banzai Clean Food'}</div>
            <div className="brand-sub">{settings?.open_hours || 'อาหารคลีนทำสดใหม่ทุกกล่อง'}</div>
          </div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowTrackBox((s) => !s)}
            title="เช็กสถานะออเดอร์"
          >
            <Search size={15} /> เช็กสถานะ
          </button>
          <Link
            to="/admin"
            className="btn btn-pink btn-sm"
            title="สำหรับเจ้าของร้านและคุณแม่"
          >
            <Settings size={15} /> หลังบ้าน
          </Link>
        </div>
      </header>

      {showTrackBox && (
        <form
          onSubmit={handleTrackSubmit}
          className="card"
          style={{ margin: '12px 16px 0', padding: 14 }}
        >
          <div className="row" style={{ gap: 8 }}>
            <input
              id="track-code-input"
              className="input"
              placeholder="กรอกรหัสออเดอร์ เช่น BZ-101"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
              ค้นหา
            </button>
          </div>
        </form>
      )}

      <section className="store-hero">
        <div>
          <h1>สั่งอาหารคลีนตรงกับร้าน ไม่บวกเพิ่ม</h1>
          <p>ปรับเปลี่ยนข้าว เพิ่มโปรตีน ดูแคลอรี่และ P/C/F อัปเดตทันที พร้อมสะสมแต้มจากเบอร์โทร</p>
          <div className="hero-actions">
            {settings?.line_oa_url && (
              <a
                href={settings.line_oa_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm"
              >
                <MessageCircle size={15} /> แชท LINE OA {settings.line_oa_id}
              </a>
            )}
            <span className="tag tag-pink">
              <Sparkles size={13} /> สะสม {settings?.points_per_box ?? 1} แต้ม/กล่อง
            </span>
          </div>
        </div>
        <img
          src="/brand/flower-pink.png"
          alt="Banzai Flower Emblem"
          className="hero-flower"
        />
      </section>

      {/* Category Filter */}
      <div className="chip-row" aria-label="หมวดหมู่เมนู">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Nutrition Goal Filter */}
      <div className="chip-row" style={{ paddingTop: 0 }} aria-label="กรองตามโภชนาการ">
        {nutritionTags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`chip pink ${selectedTag === tag ? 'active' : ''}`}
            onClick={() => setSelectedTag((prev) => (prev === tag ? '' : tag))}
          >
            {tag}
          </button>
        ))}
      </div>

      <main className="menu-list">
        {loading && (
          <div className="card" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
            กำลังโหลดเมนูอาหารคลีนสดใหม่...
          </div>
        )}

        {error && (
          <div className="card" style={{ color: 'var(--red-600)' }}>
            {error}
          </div>
        )}

        {!loading && filteredMenus.length === 0 && (
          <div className="card" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
            ไม่พบเมนูที่ตรงกับเงื่อนไขที่เลือก
          </div>
        )}

        {filteredMenus.map((menu) => (
          <article
            key={menu.id}
            className={`menu-card ${!menu.is_available ? 'sold-out' : ''}`}
          >
            <div className="menu-card-media">
              <img src={menu.image_url} alt={menu.name} loading="lazy" />
              <span className="kcal-badge num">{menu.calories} kcal</span>
              {!menu.is_available && <div className="sold-out-overlay">หมดชั่วคราว</div>}
            </div>

            <div className="menu-card-body">
              <div className="menu-card-top">
                <h2 className="menu-card-title">{menu.name}</h2>
                <span className="menu-price num">฿{menu.direct_price}</span>
              </div>

              <p className="menu-desc">{menu.description}</p>

              <div className="macro-bar num">
                <div className="macro-cell">
                  <span className="macro-label">โปรตีน</span>
                  <span className="macro-val" style={{ color: 'var(--green-700)' }}>
                    {menu.protein_g}g
                  </span>
                </div>
                <div className="macro-cell">
                  <span className="macro-label">คาร์บ</span>
                  <span className="macro-val">{menu.carb_g}g</span>
                </div>
                <div className="macro-cell">
                  <span className="macro-label">ไขมัน</span>
                  <span className="macro-val">{menu.fat_g}g</span>
                </div>
              </div>

              <div className="menu-card-footer">
                <div className="tag-list">
                  {menu.tags.map((t) => (
                    <span
                      key={t}
                      className={`tag ${t === 'ขายดี' ? 'tag-pink' : 'tag-green'}`}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <button
                  id={`order-btn-${menu.id}`}
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!menu.is_available}
                  onClick={() => openCustomizer(menu)}
                  style={{ flexShrink: 0 }}
                >
                  <Plus size={16} /> เลือก &amp; ปรับแต่ง
                </button>
              </div>
            </div>
          </article>
        ))}
      </main>

      {totalBoxes > 0 && (
        <button
          id="open-checkout-bar"
          type="button"
          className="sticky-cart-bar"
          onClick={() => navigate('/checkout')}
        >
          <span className="row" style={{ gap: 10 }}>
            <span className="sticky-cart-count num">{totalBoxes}</span>
            <span>ดูตะกร้า &amp; ชำระเงิน</span>
          </span>
          <span className="row num" style={{ fontWeight: 700, fontSize: '1.08rem' }}>
            <ShoppingBag size={18} /> ฿{totalAmount.toLocaleString()}
          </span>
        </button>
      )}

      {/* Real-time Macro & Price Customizer Modal */}
      {activeMenu && liveResult && (
        <div className="modal-backdrop" onClick={() => setActiveMenu(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.08rem' }}>{activeMenu.name}</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  เลือกปรับแต่งได้ — แคลอรี่และโปรตีนคำนวณให้อัตโนมัติ
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="ปิดหน้าต่าง"
                onClick={() => setActiveMenu(null)}
                style={{ padding: '6px 8px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div className="live-macro-strip num" aria-live="polite">
                <div>
                  <strong>{liveResult.calories}</strong>
                  <span>kcal</span>
                </div>
                <div>
                  <strong>{liveResult.proteinG}g</strong>
                  <span>โปรตีน</span>
                </div>
                <div>
                  <strong>{liveResult.carbG}g</strong>
                  <span>คาร์บ</span>
                </div>
                <div>
                  <strong>{liveResult.fatG}g</strong>
                  <span>ไขมัน</span>
                </div>
              </div>

              {modifierGroups.map(([groupName, groupOpts]) => (
                <div key={groupName} className="stack" style={{ gap: 8 }}>
                  <div className="row-between">
                    <strong style={{ fontSize: '0.95rem' }}>{groupName}</strong>
                    <span className="tag tag-neutral">
                      {groupOpts[0]?.selection_type === 'single' ? 'เลือกได้ 1 อย่าง' : 'เลือกได้หลายอย่าง'}
                    </span>
                  </div>
                  {groupOpts.map((mod) => {
                    const isSelected = selectedModIds.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        className={`mod-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleModifier(mod)}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{mod.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }} className="num">
                            {mod.kcal_delta !== 0 &&
                              `${mod.kcal_delta > 0 ? '+' : ''}${mod.kcal_delta} kcal `}
                            {mod.protein_delta !== 0 &&
                              `• โปรตีน ${mod.protein_delta > 0 ? '+' : ''}${mod.protein_delta}g `}
                            {mod.carb_delta !== 0 &&
                              `• คาร์บ ${mod.carb_delta > 0 ? '+' : ''}${mod.carb_delta}g`}
                          </div>
                        </div>
                        <div className="row" style={{ gap: 8 }}>
                          <span className="num" style={{ fontWeight: 600, color: 'var(--green-700)' }}>
                            {mod.price_delta > 0 ? `+฿${mod.price_delta}` : 'ฟรี'}
                          </span>
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: `2px solid ${isSelected ? 'var(--green-500)' : 'var(--border-strong)'}`,
                              background: isSelected ? 'var(--green-500)' : 'transparent',
                              color: '#fff',
                            }}
                          >
                            {isSelected && <Check size={13} />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}

              <div className="field">
                <label htmlFor="custom-item-note">หมายเหตุเพิ่มเติม / แพ้อาหาร</label>
                <input
                  id="custom-item-note"
                  className="input"
                  placeholder="เช่น ไม่ใส่ผักชี, แพ้ถั่ว, ขอช้อนส้อม 2 ชุด"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="ลดจำนวน"
                >
                  <Minus size={16} />
                </button>
                <span className="num" style={{ fontWeight: 700, minWidth: 24, textAlign: 'center' }}>
                  {qty}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="เพิ่มจำนวน"
                >
                  <Plus size={16} />
                </button>
              </div>
              <button
                id="confirm-add-to-cart"
                type="button"
                className="btn btn-primary btn-block num"
                onClick={handleAddToCart}
              >
                เพิ่มลงตะกร้า • ฿{(liveResult.unitPrice * qty).toLocaleString()}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
