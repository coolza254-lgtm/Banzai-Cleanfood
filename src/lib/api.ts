import type {
  CustomerLoyalty,
  ExternalSaleRecord,
  Ingredient,
  MenuItem,
  ModifierOption,
  OrderCartItem,
  OrderRecord,
  OrderStatus,
  RecipeItem,
  ShopFileRecord,
  ShopSettings,
} from '../types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let msg = `เกิดข้อผิดพลาด (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const api = {
  getSettings: () => request<ShopSettings>('/api/settings'),
  updateSettings: (body: Partial<ShopSettings>) =>
    request<ShopSettings>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  getIngredients: () => request<Ingredient[]>('/api/ingredients'),
  createIngredient: (body: Omit<Ingredient, 'id'>) =>
    request<Ingredient>('/api/ingredients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  updateIngredient: (id: string, body: Partial<Ingredient>) =>
    request<Ingredient>(`/api/ingredients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  deleteIngredient: (id: string) =>
    request<{ deleted: boolean }>(`/api/ingredients/${id}`, { method: 'DELETE' }),

  getMenuData: () => request<{ menus: MenuItem[]; modifiers: ModifierOption[] }>('/api/menu'),
  createMenu: (body: Partial<MenuItem>) =>
    request<MenuItem>('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  updateMenu: (id: string, body: Partial<MenuItem>) =>
    request<MenuItem>(`/api/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  toggleMenuAvailability: (id: string, is_available: boolean) =>
    request<{ id: string; is_available: boolean }>(`/api/menu/${id}/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_available }),
    }),
  deleteMenu: (id: string) =>
    request<{ deleted: boolean }>(`/api/menu/${id}`, { method: 'DELETE' }),
  saveMenuRecipe: (
    menuId: string,
    items: Array<{ ingredient_id: string; qty_used: number; note?: string }>
  ) =>
    request<{ menu_item_id: string; items: RecipeItem[] }>(`/api/menu/${menuId}/recipe`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    }),

  getFiles: (category = 'ALL', q = '') => {
    const params = new URLSearchParams();
    if (category && category !== 'ALL') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    return request<ShopFileRecord[]>(`/api/files${qs ? `?${qs}` : ''}`);
  },
  uploadFile: (formData: FormData) =>
    request<ShopFileRecord>('/api/files', {
      method: 'POST',
      body: formData,
    }),
  deleteFile: (id: string) =>
    request<{ deleted: boolean }>(`/api/files/${id}`, { method: 'DELETE' }),

  getOrders: () => request<OrderRecord[]>('/api/orders'),
  createOrder: (
    orderData: {
      customer_name: string;
      customer_phone: string;
      fulfillment_type: 'pickup' | 'rider';
      pickup_time: string;
      delivery_address: string;
      note: string;
      channel: string;
      items: OrderCartItem[];
    },
    slipFile?: File | null
  ) => {
    const form = new FormData();
    form.append('order', JSON.stringify(orderData));
    if (slipFile) {
      form.append('slip', slipFile);
    }
    return request<OrderRecord>('/api/orders', {
      method: 'POST',
      body: form,
    });
  },
  trackOrder: (orderCode: string) =>
    request<{ order: OrderRecord; loyalty: CustomerLoyalty }>(
      `/api/orders/track/${encodeURIComponent(orderCode)}`
    ),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<OrderRecord>(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),

  getLoyalty: (phone: string) =>
    request<CustomerLoyalty>(`/api/loyalty/${encodeURIComponent(phone)}`),

  getExternalSales: () => request<ExternalSaleRecord[]>('/api/external-sales'),
  createExternalSale: (body: Omit<ExternalSaleRecord, 'id'>) =>
    request<ExternalSaleRecord>('/api/external-sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  deleteExternalSale: (id: string) =>
    request<{ deleted: boolean }>(`/api/external-sales/${id}`, { method: 'DELETE' }),
};
