-- Banzai Clean Food — Cloudflare D1 (SQLite) Schema

CREATE TABLE IF NOT EXISTS shop_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  shop_name TEXT NOT NULL DEFAULT 'Banzai Clean Food',
  promptpay_id TEXT NOT NULL DEFAULT '0812345678',
  account_name TEXT NOT NULL DEFAULT 'บจก. บันไซ คลีนฟู้ด (ตัวอย่าง)',
  line_oa_id TEXT NOT NULL DEFAULT '@banzaicleanfood',
  line_oa_url TEXT NOT NULL DEFAULT 'https://line.me/R/ti/p/@banzaicleanfood',
  pickup_address TEXT NOT NULL DEFAULT 'หน้าร้าน Banzai Clean Food (แจ้งพิกัดใน LINE OA)',
  open_hours TEXT NOT NULL DEFAULT 'เปิดทุกวัน 08:30 - 20:00 น.',
  gp_grab REAL NOT NULL DEFAULT 30.0,
  gp_lineman REAL NOT NULL DEFAULT 30.0,
  gp_shopeefood REAL NOT NULL DEFAULT 30.0,
  gp_robinhood REAL NOT NULL DEFAULT 25.0,
  gp_vat_percent REAL NOT NULL DEFAULT 7.0,
  target_food_cost_percent REAL NOT NULL DEFAULT 35.0,
  points_per_box INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ingredients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'PROTEIN', -- PROTEIN | CARB | VEGGIE | SAUCE | PACKAGING
  purchase_price REAL NOT NULL,
  purchase_qty REAL NOT NULL,
  unit TEXT NOT NULL DEFAULT 'g', -- g | ml | pcs
  yield_percent REAL NOT NULL DEFAULT 100.0, -- % usable weight after trimming/cooking
  supplier_note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'ข้าวคลีน',
  image_url TEXT NOT NULL DEFAULT '/meals/teriyaki-chicken.jpg',
  direct_price REAL NOT NULL,
  delivery_price REAL NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g REAL NOT NULL DEFAULT 0,
  carb_g REAL NOT NULL DEFAULT 0,
  fat_g REAL NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL DEFAULT '[]', -- JSON string array e.g. ["โปรตีนสูง","ไม่ใส่น้ำตาล"]
  is_available INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recipe_items (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL,
  ingredient_id TEXT NOT NULL,
  qty_used REAL NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS modifier_options (
  id TEXT PRIMARY KEY,
  group_name TEXT NOT NULL, -- 'เลือกชนิดข้าว' | 'เพิ่มโปรตีน / ท็อปปิ้ง' | 'ซอส & การปรุง'
  selection_type TEXT NOT NULL DEFAULT 'single', -- single | multiple
  name TEXT NOT NULL,
  price_delta REAL NOT NULL DEFAULT 0,
  kcal_delta INTEGER NOT NULL DEFAULT 0,
  protein_delta REAL NOT NULL DEFAULT 0,
  carb_delta REAL NOT NULL DEFAULT 0,
  fat_delta REAL NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shop_files (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'RECEIPT', -- RECEIPT | MENU_MEDIA | DOCUMENT | OTHER
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  r2_key TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfillment_type TEXT NOT NULL DEFAULT 'pickup', -- pickup | rider
  pickup_time TEXT NOT NULL DEFAULT '',
  delivery_address TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT 'LINE_OA', -- LINE_OA | DIRECT_WEB
  status TEXT NOT NULL DEFAULT 'PENDING_SLIP', -- PENDING_SLIP | CONFIRMED | COOKING | READY | COMPLETED | CANCELLED
  subtotal REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  total_boxes INTEGER NOT NULL DEFAULT 0,
  slip_r2_key TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_loyalty (
  phone TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL DEFAULT '',
  points INTEGER NOT NULL DEFAULT 0,
  total_orders INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS external_sales (
  id TEXT PRIMARY KEY,
  sale_date TEXT NOT NULL, -- YYYY-MM-DD
  channel TEXT NOT NULL, -- WALK_IN | GRAB | LINEMAN | SHOPEEFOOD | ROBINHOOD | LINE_MANUAL
  gross_amount REAL NOT NULL,
  box_count INTEGER NOT NULL DEFAULT 0,
  gp_percent REAL NOT NULL DEFAULT 0,
  gp_vat_percent REAL NOT NULL DEFAULT 7.0,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recipe_menu ON recipe_items(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_files_category ON shop_files(category);
CREATE INDEX IF NOT EXISTS idx_external_sales_date ON external_sales(sale_date);
