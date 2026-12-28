export type IngredientCategory = 'PROTEIN' | 'CARB' | 'VEGGIE' | 'SAUCE' | 'PACKAGING';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  purchase_price: number;
  purchase_qty: number;
  unit: string;
  yield_percent: number;
  supplier_note: string;
  updated_at?: string;
}

export interface RecipeItem {
  id: string;
  menu_item_id: string;
  ingredient_id: string;
  qty_used: number;
  note: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  image_url: string;
  direct_price: number;
  delivery_price: number;
  calories: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
  tags: string[];
  is_available: boolean;
  sort_order: number;
  recipe_items?: RecipeItem[];
}

export interface ModifierOption {
  id: string;
  group_name: string;
  selection_type: 'single' | 'multiple';
  name: string;
  price_delta: number;
  kcal_delta: number;
  protein_delta: number;
  carb_delta: number;
  fat_delta: number;
  is_default: boolean;
  sort_order: number;
}

export type ShopFileCategory = 'RECEIPT' | 'MENU_MEDIA' | 'DOCUMENT' | 'OTHER';

export interface ShopFileRecord {
  id: string;
  title: string;
  category: ShopFileCategory;
  file_name: string;
  mime_type: string;
  file_size: number;
  r2_key: string;
  note: string;
  created_at: string;
}

export interface OrderCartItem {
  menuId: string;
  name: string;
  qty: number;
  unitPrice: number;
  deliveryPrice?: number;
  imageUrl?: string;
  calories: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  modifiers: string[];
  itemNote: string;
}

export type OrderStatus =
  | 'PENDING_SLIP'
  | 'CONFIRMED'
  | 'COOKING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: 'pickup' | 'rider';
  pickup_time: string;
  delivery_address: string;
  note: string;
  channel: string;
  status: OrderStatus;
  subtotal: number;
  total_amount: number;
  total_boxes: number;
  slip_r2_key: string;
  items: OrderCartItem[];
  created_at: string;
  updated_at: string;
}

export interface CustomerLoyalty {
  phone: string;
  customer_name: string;
  points: number;
  total_orders: number;
}

export type ExternalSaleChannel =
  | 'WALK_IN'
  | 'GRAB'
  | 'LINEMAN'
  | 'SHOPEEFOOD'
  | 'ROBINHOOD'
  | 'LINE_MANUAL';

export interface ExternalSaleRecord {
  id: string;
  sale_date: string;
  channel: ExternalSaleChannel;
  gross_amount: number;
  box_count: number;
  gp_percent: number;
  gp_vat_percent: number;
  note: string;
  created_at?: string;
}

export interface ShopSettings {
  id: number;
  shop_name: string;
  promptpay_id: string;
  account_name: string;
  line_oa_id: string;
  line_oa_url: string;
  pickup_address: string;
  open_hours: string;
  gp_grab: number;
  gp_lineman: number;
  gp_shopeefood: number;
  gp_robinhood: number;
  gp_vat_percent: number;
  target_food_cost_percent: number;
  points_per_box: number;
}
