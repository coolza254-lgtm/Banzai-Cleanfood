import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bike,
  Check,
  Clock,
  Flame,
  Leaf,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { calculateCustomizedDish } from '../lib/nutrition';
import { useCart } from '../context/CartContext';
import type { MenuItem, ModifierOption, ShopSettings } from '../types';

const HERO_SLIDES = [
  {
    src: '/banners/banner-sakura-matcha.jpg',
    alt: 'Banzai Clean Food Sakura & Matcha Bento Banner',
  },
  {
    src: '/banners/banner-botanical-green.jpg',
    alt: 'Banzai Clean Food Fresh Clean Daily Banner',
  },
  {
    src: '/banners/banner-sakura-pastel.jpg',
    alt: 'Banzai Clean Food Healthy Everyday Banner',
  },
];

const NUTRITION_TAGS = ['โปรตีนสูง', 'แคลต่ำ', 'คีโต', 'ไม่ใส่น้ำตาล'];

export function StorefrontPage() {
  const navigate = useNavigate();
  const {
    items: cartItems,
    addItem,
    updateQty,
    removeItem,
    totalBoxes,
    totalAmount,
    totalSavingsVsDelivery,
    totalCalories,
    totalProteinG,
    totalCarbG,
    totalFatG,
    getDefaultQtyInCart,
  } = useCart();

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [modifiers, setModifiers] = useState<ModifierOption[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [heroIdx, setHeroIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [trackCode, setTrackCode] = useState('');
  const [showTrackBox, setShowTrackBox] = useState(false);

  // Cart drawer & customization modal state
  const [cartOpen, setCartOpen] = useState(false);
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

  // Gentle auto-rotate for hero banner showcase
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['ทั้งหมด']);
    menus.forEach((m) => set.add(m.category));
    return Array.from(set);
  }, [menus]);

  const bestSellers = useMemo(
    () => menus.filter((m) => m.tags.includes('ขายดี') && m.is_available).slice(0, 2),
    [menus]
  );

  const maxSaving = useMemo(() => {
    if (menus.length === 0) return 0;
    return Math.max(
      0,
      ...menus.map((m) => (m.delivery_price > m.direct_price ? m.delivery_price - m.direct_price : 0))
    );
  }, [menus]);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((m) => {
      if (selectedCategory !== 'ทั้งหมด' && m.category !== selectedCategory) return false;
      if (selectedTag) {
        if (selectedTag === 'แคลต่ำ') {
          if (m.calories > 400 && !m.tags.includes('แคลต่ำ')) return false;
        } else if (!m.tags.includes(selectedTag)) {
          return false;
        }
      }
      if (q) {
        const hay = `${m.name} ${m.description} ${m.category} ${m.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menus, selectedCategory, selectedTag, searchQuery]);

  const modifierGroups = useMemo(() => {
    const groups: Record<string, ModifierOption[]> = {};
    for (const mod of modifiers) {
      if (!groups[mod.group_name]) groups[mod.group_name] = [];
      groups[mod.group_name].push(mod);
    }
    return Object.entries(groups);
  }, [modifiers]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const handleQuickAdd = (menu: MenuItem) => {
    if (!menu.is_available) return;
    const defaultMods = modifiers.filter((m) => m.is_default);
    const calc = calculateCustomizedDish(menu, defaultMods);
    addItem({
      menuId: menu.id,
      name: menu.name,
      qty: 1,
      unitPrice: calc.unitPrice,
      deliveryPrice: menu.delivery_price,
      imageUrl: menu.image_url,
      calories: calc.calories,
      proteinG: calc.proteinG,
      carbG: calc.carbG,
      fatG: calc.fatG,
      modifiers: calc.selectedNames,
      itemNote: '',
    });
    showToast(`เพิ่ม "${menu.name}" แล้ว`);
  };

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
      deliveryPrice: activeMenu.delivery_price + (liveResult.unitPrice - activeMenu.direct_price),
      imageUrl: activeMenu.image_url,
      calories: liveResult.calories,
      proteinG: liveResult.proteinG,
      carbG: liveResult.carbG,
      fatG: liveResult.fatG,
      modifiers: liveResult.selectedNames,
      itemNote: itemNote.trim(),
    });
    setActiveMenu(null);
    showToast(`เพิ่ม "${activeMenu.name}" ×${qty} ลงตะกร้าแล้ว`);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    navigate(`/track/${encodeURIComponent(trackCode.trim().toUpperCase())}`);
  };

  return (
    <div className="shop-page">
      {toast && (
        <div className="toast-bar" role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setCartOpen(true)}>
            ดูตะกร้า ({totalBoxes})
          </button>
        </div>
      )}

      {/* Announcement Bar */}
      <div className="shop-announcement">
        สั่งตรงผ่านเว็บไซต์ <strong>ไม่บวกค่า GP</strong>
        {maxSaving > 0 ? ` ประหยัดสูงสุด ฿${maxSaving}/กล่อง` : ''} • สะสม{' '}
        <strong>{settings?.points_per_box ?? 1} แต้ม/กล่อง</strong> จากเบอร์โทรอัตโนมัติ
      </div>

      {/* Sticky Navigation */}
      <header className="shop-nav">
        <div className="shop-nav-inner">
          <Link to="/" className="brand-lockup">
            <img
              src="/brand/logo-pink.png"
              alt="Banzai Clean Food"
              className="brand-logo-img"
            />
            <div>
              <div className="brand-title">{settings?.shop_name || 'Banzai Clean Food'}</div>
              <div className="brand-sub">{settings?.open_hours || 'อาหารคลีนทำสดใหม่ทุกวัน'}</div>
            </div>
          </Link>

          <nav className="shop-nav-links" aria-label="เมนูหลักหน้าร้าน">
            <a href="#bestsellers" className="shop-nav-link">
              เมนูขายดี
            </a>
            <a href="#menu" className="shop-nav-link">
              เมนูทั้งหมด
            </a>
            <a href="#how-to-order" className="shop-nav-link">
              วิธีสั่งซื้อ
            </a>
            <a href="#contact" className="shop-nav-link">
              ติดต่อร้าน
            </a>
          </nav>

          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowTrackBox((s) => !s)}
              title="เช็กสถานะออเดอร์"
            >
              <Search size={15} /> เช็กออเดอร์
            </button>
            <button
              id="header-cart-btn"
              type="button"
              className="shop-cart-icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label="เปิดตะกร้าสินค้า"
            >
              <ShoppingBag size={17} />
              <span className="num">฿{totalAmount.toLocaleString()}</span>
              <span className="shop-cart-badge num">{totalBoxes}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Order Tracking Lookup */}
      {showTrackBox && (
        <div className="shop-container" style={{ paddingTop: 12 }}>
          <form onSubmit={handleTrackSubmit} className="card" style={{ padding: 14 }}>
            <div className="row" style={{ gap: 8 }}>
              <input
                id="track-code-input"
                className="input"
                placeholder="กรอกรหัสออเดอร์เพื่อเช็กสถานะ เช่น BZ-101"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                ค้นหา
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowTrackBox(false)}
                aria-label="ปิดช่องค้นหา"
                style={{ padding: '8px 12px' }}
              >
                <X size={16} />
              </button>
            </div>
          </form>
        </div>
      )}

      <main className="shop-container">
        {/* Hero Banner Section */}
        <section className="shop-hero">
          <div className="shop-hero-grid">
            <div className="shop-hero-copy">
              <div className="shop-hero-eyebrow">
                <Leaf size={16} /> ครัวโฮมเมดญี่ปุ่น-ไทย • ทำสดใหม่ตามออเดอร์
              </div>
              <h1>อาหารคลีนโปรตีนสูง อร่อยทานง่าย สั่งตรงราคาดีที่สุด</h1>
              <p>
                เลือกเมนู ปรับเปลี่ยนข้าวหรือเพิ่มโปรตีนได้ตามเป้าหมายสุขภาพ พร้อมคำนวณแคลอรี่และ P/C/F
                ให้เห็นทันทีก่อนกดสั่ง ไม่ต้องสมัครสมาชิก
              </p>
              <div className="shop-hero-ctas">
                <a href="#menu" className="btn btn-primary btn-lg">
                  เลือกเมนูสั่งเลย <ArrowRight size={18} />
                </a>
                {settings?.line_oa_url && (
                  <a
                    href={settings.line_oa_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-pink btn-lg"
                  >
                    <MessageCircle size={18} /> แชท LINE OA
                  </a>
                )}
              </div>
              <div className="shop-hero-meta">
                <span className="row" style={{ gap: 5 }}>
                  <Clock size={15} color="var(--green-600)" />{' '}
                  {settings?.open_hours || 'เปิดทุกวัน'}
                </span>
                <span className="row" style={{ gap: 5 }}>
                  <Bike size={15} color="var(--pink-700)" /> รับเองที่ร้าน หรือ เรียกไรเดอร์ส่ง
                </span>
              </div>
            </div>

            <div className="shop-hero-media">
              <img
                src={HERO_SLIDES[heroIdx].src}
                alt={HERO_SLIDES[heroIdx].alt}
                key={HERO_SLIDES[heroIdx].src}
              />
              <div className="shop-carousel-controls" aria-label="เปลี่ยนภาพแบนเนอร์">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    className={`shop-carousel-dot ${heroIdx === idx ? 'active' : ''}`}
                    onClick={() => setHeroIdx(idx)}
                    aria-label={`ดูแบนเนอร์ที่ ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Clean Value Trust Strip */}
          <div className="shop-trust-grid">
            <div className="shop-trust-item">
              <span className="shop-trust-icon green">
                <Leaf size={20} />
              </span>
              <div>
                <strong>ปรุงสดใหม่ ไร้น้ำมันเยิ้ม</strong>
                <span>คัดอกไก่ลีน แซลมอนนอร์เวย์ และข้าวไรซ์เบอร์รี่</span>
              </div>
            </div>
            <div className="shop-trust-item">
              <span className="shop-trust-icon pink">
                <Flame size={20} />
              </span>
              <div>
                <strong>แคลอรี่ &amp; โปรตีนชัดเจน</strong>
                <span>คำนวณมาโครเรียลไทม์ทุกครั้งที่เปลี่ยนข้าวหรือเพิ่มเนื้อ</span>
              </div>
            </div>
            <div className="shop-trust-item">
              <span className="shop-trust-icon green">
                <Sparkles size={20} />
              </span>
              <div>
                <strong>จ่ายตรง ถูกกว่าแอปเดลิเวอรี่</strong>
                <span>สแกน PromptPay QR และสะสมแต้มจากเบอร์โทรได้เลย</span>
              </div>
            </div>
          </div>
        </section>

        {/* Best Seller Spotlight */}
        {bestSellers.length > 0 && (
          <section id="bestsellers" className="shop-section">
            <div className="shop-section-head">
              <div>
                <h2>เมนูขายดี ลูกค้าสั่งซ้ำบ่อย</h2>
                <p>คัดเมนูยอดนิยม โปรตีนแน่น พร้อมกดใส่ตะกร้าได้ในคลิกเดียว</p>
              </div>
            </div>
            <div className="shop-bestseller-grid">
              {bestSellers.map((menu) => {
                const saving =
                  menu.delivery_price > menu.direct_price
                    ? menu.delivery_price - menu.direct_price
                    : 0;
                return (
                  <article key={menu.id} className="shop-spotlight-card">
                    <div className="shop-spotlight-media">
                      <img src={menu.image_url} alt={menu.name} loading="lazy" />
                      <span
                        className="kcal-pill num"
                        style={{ position: 'absolute', top: 8, left: 8 }}
                      >
                        {menu.calories} kcal
                      </span>
                    </div>
                    <div className="shop-spotlight-body">
                      <div>
                        <span className="tag tag-pink" style={{ marginBottom: 6 }}>
                          ขายดีประจำร้าน
                        </span>
                        <h3 style={{ fontSize: '1.02rem', lineHeight: 1.32 }}>{menu.name}</h3>
                        <div
                          className="num"
                          style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 4 }}
                        >
                          โปรตีน <strong style={{ color: 'var(--green-700)' }}>{menu.protein_g}g</strong>{' '}
                          • คาร์บ {menu.carb_g}g • ไขมัน {menu.fat_g}g
                        </div>
                      </div>
                      <div className="row-between">
                        <div className="price-compare num">
                          <span className="price-direct" style={{ fontSize: '1.18rem' }}>
                            ฿{menu.direct_price}
                          </span>
                          {saving > 0 && (
                            <span className="price-app-strike">฿{menu.delivery_price}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleQuickAdd(menu)}
                        >
                          <Plus size={15} /> สั่งเลย
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Full Menu Catalog */}
        <section id="menu" className="shop-section">
          <div className="shop-section-head">
            <div>
              <h2>เมนูทั้งหมด ({filteredMenus.length} รายการ)</h2>
              <p>กด &ldquo;+ ใส่ตะกร้า&rdquo; เพื่อสั่งทันที หรือกด &ldquo;ปรับแต่ง&rdquo; เพื่อเปลี่ยนข้าว/เพิ่มโปรตีน</p>
            </div>
          </div>

          <div className="shop-toolbar">
            <div className="shop-search-row">
              <div className="shop-search-box">
                <Search size={17} />
                <input
                  id="menu-search-input"
                  type="search"
                  placeholder="ค้นหาเมนู เช่น อกไก่, แซลมอน, กะเพรา, คีโต..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              {(selectedCategory !== 'ทั้งหมด' || selectedTag || searchQuery) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSelectedCategory('ทั้งหมด');
                    setSelectedTag('');
                    setSearchQuery('');
                  }}
                >
                  ล้างตัวกรอง
                </button>
              )}
            </div>

            <div className="shop-filter-bar">
              <div className="shop-chip-group" aria-label="หมวดหมู่เมนู">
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
              <div className="shop-chip-group" aria-label="กรองตามเป้าหมายโภชนาการ">
                {NUTRITION_TAGS.map((tag) => (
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
            </div>
          </div>

          {loading && (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
              กำลังโหลดเมนูอาหารคลีนสดใหม่...
            </div>
          )}

          {error && (
            <div className="card" style={{ color: 'var(--red-600)' }}>
              {error}
            </div>
          )}

          {!loading && filteredMenus.length === 0 && (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
              ไม่พบเมนูที่ตรงกับคำค้นหาหรือตัวกรอง ลองกดล้างตัวกรองดูนะครับ
            </div>
          )}

          <div className="shop-catalog-grid">
            {filteredMenus.map((menu) => {
              const saving =
                menu.delivery_price > menu.direct_price
                  ? menu.delivery_price - menu.direct_price
                  : 0;
              const qtyInCart = getDefaultQtyInCart(menu.id);

              return (
                <article
                  key={menu.id}
                  className={`shop-card ${!menu.is_available ? 'sold-out' : ''}`}
                >
                  <div className="shop-card-media">
                    <img src={menu.image_url} alt={menu.name} loading="lazy" />
                    <div className="shop-card-badges num">
                      <span className="kcal-pill">{menu.calories} kcal</span>
                      <span className="protein-pill">โปรตีน {menu.protein_g}g</span>
                    </div>
                    {!menu.is_available && <div className="sold-out-overlay">หมดชั่วคราว</div>}
                  </div>

                  <div className="shop-card-body">
                    <div className="tag-list">
                      {menu.tags.map((t) => (
                        <span key={t} className={`tag ${t === 'ขายดี' ? 'tag-pink' : 'tag-green'}`}>
                          {t}
                        </span>
                      ))}
                    </div>

                    <h3 className="shop-card-title">{menu.name}</h3>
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

                    <div className="price-compare num">
                      <span className="price-direct">฿{menu.direct_price}</span>
                      {saving > 0 && (
                        <>
                          <span className="price-app-strike">฿{menu.delivery_price}</span>
                          <span className="save-badge">ประหยัด ฿{saving}</span>
                        </>
                      )}
                    </div>

                    <div className="shop-card-actions">
                      <button
                        id={`order-btn-${menu.id}`}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!menu.is_available}
                        onClick={() => openCustomizer(menu)}
                        title="ปรับเปลี่ยนข้าว เพิ่มโปรตีน แยกซอส"
                      >
                        <SlidersHorizontal size={15} /> ปรับแต่ง
                      </button>
                      <button
                        id={`quick-add-${menu.id}`}
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!menu.is_available}
                        onClick={() => handleQuickAdd(menu)}
                      >
                        <Plus size={16} />{' '}
                        {qtyInCart > 0 ? `ใส่เพิ่ม (ในตะกร้า ${qtyInCart})` : 'ใส่ตะกร้า'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* How to Order 3 Steps */}
        <section id="how-to-order" className="shop-section">
          <div className="shop-section-head">
            <div>
              <h2>สั่งง่ายใน 3 ขั้นตอน</h2>
              <p>ไม่ต้องสมัครสมาชิก ไม่ต้องโหลดแอปเพิ่ม สั่งผ่านมือถือหรือคอมได้ทันที</p>
            </div>
          </div>
          <div className="shop-steps-grid">
            <div className="shop-step-card">
              <span className="shop-step-num">1</span>
              <h3>เลือกเมนู &amp; ปรับแต่งมาโคร</h3>
              <p className="menu-desc">
                เลือกเปลี่ยนข้าวบุก/ควินัว เพิ่มอกไก่ย่าง ไข่ต้ม หรือแยกซอสได้ ระบบคำนวณแคลอรี่และราคารวมให้อัตโนมัติ
              </p>
            </div>
            <div className="shop-step-card">
              <span className="shop-step-num">2</span>
              <h3>โอน PromptPay QR &amp; แนบสลิป</h3>
              <p className="menu-desc">
                กรอกแค่ชื่อและเบอร์โทรศัพท์ สะสมแต้มอัตโนมัติทุกกล่อง บันทึก QR โอนง่ายๆ หรือส่งสลิปใน LINE OA ก็ได้
              </p>
            </div>
            <div className="shop-step-card">
              <span className="shop-step-num">3</span>
              <h3>รับหน้าร้าน หรือ เรียกไรเดอร์ส่ง</h3>
              <p className="menu-desc">
                เลือกมารับเองตามเวลาที่สะดวก หรือให้ร้านเรียกไรเดอร์ส่งตรงถึงบ้าน/ออฟฟิศ (ค่าส่งตามจริง/ปลายทาง)
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Storefront Footer */}
      <footer id="contact" className="shop-footer">
        <div className="shop-footer-inner">
          <div className="stack" style={{ gap: 10 }}>
            <div className="brand-lockup">
              <img
                src="/brand/logo-pink.png"
                alt="Banzai Clean Food"
                className="brand-logo-img"
                style={{ width: 52, height: 52 }}
              />
              <div>
                <div className="brand-title" style={{ fontSize: '1.15rem' }}>
                  {settings?.shop_name || 'Banzai Clean Food'}
                </div>
                <div className="brand-sub">อาหารคลีนโฮมเมด ปรุงสดใหม่ทุกกล่อง</div>
              </div>
            </div>
            <p className="menu-desc" style={{ maxWidth: 360 }}>
              {settings?.pickup_address || 'หน้าร้าน Banzai Clean Food (ติดต่อ LINE OA เพื่อขอพิกัด)'}
            </p>
            <div style={{ fontSize: '0.88rem', color: 'var(--green-700)', fontWeight: 600 }}>
              {settings?.open_hours || 'เปิดทุกวัน 08:30 - 20:00 น.'}
            </div>
          </div>

          <div>
            <h4>เมนูลัด</h4>
            <div className="shop-footer-links">
              <a href="#bestsellers">เมนูขายดี</a>
              <a href="#menu">เมนูอาหารทั้งหมด</a>
              <a href="#how-to-order">วิธีสั่งซื้อ</a>
              <button
                type="button"
                onClick={() => setShowTrackBox(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  color: 'inherit',
                }}
              >
                เช็กสถานะออเดอร์
              </button>
            </div>
          </div>

          <div className="stack" style={{ gap: 10 }}>
            <h4>ติดต่อสั่งอาหาร / สอบถาม</h4>
            {settings?.line_oa_url && (
              <a
                href={settings.line_oa_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                style={{ width: 'fit-content' }}
              >
                <MessageCircle size={17} /> LINE OA {settings.line_oa_id}
              </a>
            )}
            <Link
              to="/admin"
              className="btn btn-secondary btn-sm"
              style={{ width: 'fit-content' }}
            >
              <Settings size={14} /> สำหรับเจ้าของร้าน (PWA หลังบ้าน)
            </Link>
          </div>
        </div>
      </footer>

      {/* Sticky Bottom Cart Bar */}
      {totalBoxes > 0 && !cartOpen && (
        <button
          id="open-checkout-bar"
          type="button"
          className="sticky-cart-bar"
          onClick={() => setCartOpen(true)}
        >
          <span className="row" style={{ gap: 10 }}>
            <span className="sticky-cart-count num">{totalBoxes}</span>
            <span style={{ fontWeight: 600 }}>ดูตะกร้าสินค้า</span>
          </span>
          <span className="row num" style={{ fontWeight: 700, fontSize: '1.06rem' }}>
            <ShoppingBag size={18} /> ฿{totalAmount.toLocaleString()}
          </span>
        </button>
      )}

      {/* Slide-out Cart Drawer */}
      {cartOpen && (
        <div className="cart-backdrop" onClick={() => setCartOpen(false)}>
          <div
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="ตะกร้าสินค้า"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.12rem' }}>ตะกร้าของคุณ ({totalBoxes} กล่อง)</h3>
                {totalSavingsVsDelivery > 0 && (
                  <span style={{ fontSize: '0.82rem', color: 'var(--pink-700)', fontWeight: 600 }}>
                    ประหยัดกว่าแอปเดลิเวอรี่แล้ว ฿{totalSavingsVsDelivery.toLocaleString()}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="ปิดตะกร้า"
                onClick={() => setCartOpen(false)}
                style={{ padding: '6px 8px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cart-drawer-body">
              {cartItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '44px 12px', color: 'var(--ink-muted)' }}>
                  <ShoppingBag size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                  <p>ยังไม่มีอาหารในตะกร้า</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 14 }}
                    onClick={() => setCartOpen(false)}
                  >
                    เลือกเมนูเลย
                  </button>
                </div>
              ) : (
                <>
                  <div className="live-macro-strip num">
                    <div>
                      <strong>{totalCalories}</strong>
                      <span>รวม kcal</span>
                    </div>
                    <div>
                      <strong>{totalProteinG}g</strong>
                      <span>โปรตีนรวม</span>
                    </div>
                    <div>
                      <strong>{totalCarbG}g</strong>
                      <span>คาร์บรวม</span>
                    </div>
                    <div>
                      <strong>{totalFatG}g</strong>
                      <span>ไขมันรวม</span>
                    </div>
                  </div>

                  {cartItems.map((item, idx) => (
                    <div key={`${item.menuId}-${idx}`} className="cart-item-row">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt={item.name} className="cart-item-thumb" />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row-between" style={{ alignItems: 'flex-start', gap: 6 }}>
                          <strong style={{ fontSize: '0.94rem', lineHeight: 1.3 }}>
                            {item.name}
                          </strong>
                          <strong className="num" style={{ color: 'var(--green-700)' }}>
                            ฿{(item.unitPrice * item.qty).toLocaleString()}
                          </strong>
                        </div>
                        <div className="num" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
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
                        <div className="row-between" style={{ marginTop: 8 }}>
                          <div className="row" style={{ gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ minHeight: 30, padding: '2px 8px' }}
                              onClick={() => updateQty(idx, -1)}
                              aria-label="ลดจำนวน"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="num" style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ minHeight: 30, padding: '2px 8px' }}
                              onClick={() => updateQty(idx, 1)}
                              aria-label="เพิ่มจำนวน"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ minHeight: 30, padding: '2px 8px' }}
                            onClick={() => removeItem(idx)}
                            aria-label="ลบออกจากตะกร้า"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="cart-drawer-footer">
                <div className="row-between">
                  <span style={{ color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    ยอดชำระรวม ({totalBoxes} กล่อง)
                  </span>
                  <strong className="num" style={{ fontSize: '1.3rem', color: 'var(--green-700)' }}>
                    ฿{totalAmount.toLocaleString()}
                  </strong>
                </div>
                <button
                  id="proceed-to-checkout-btn"
                  type="button"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                >
                  ไปชำระเงิน PromptPay QR <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-time Macro & Price Customizer Modal */}
      {activeMenu && liveResult && (
        <div className="modal-backdrop" onClick={() => setActiveMenu(null)}>
          <div
            className="modal-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`ปรับแต่งเมนู ${activeMenu.name}`}
            onClick={(e) => e.stopPropagation()}
          >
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
                      {groupOpts[0]?.selection_type === 'single'
                        ? 'เลือกได้ 1 อย่าง'
                        : 'เลือกได้หลายอย่าง'}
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
