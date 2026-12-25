import { Hono } from 'hono';

type Bindings = {
  DB: D1Database;
  FILES_BUCKET: R2Bucket;
};

type JsonBody = Record<string, unknown>;

const app = new Hono<{ Bindings: Bindings }>().basePath('/api');

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeOrderCode(): string {
  const num = Math.floor(100 + Math.random() * 900);
  const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  return `BZ-${num}${letter}`;
}

app.get('/health', (c) => c.json({ ok: true, service: 'Banzai Clean Food API' }));

// ==================== SETTINGS ====================
app.get('/settings', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM shop_settings WHERE id = 1').first();
  return c.json(row ?? {});
});

app.put('/settings', async (c) => {
  const body = await c.req.json<JsonBody>();
  await c.env.DB.prepare(
    `UPDATE shop_settings SET
      shop_name = ?, promptpay_id = ?, account_name = ?,
      line_oa_id = ?, line_oa_url = ?, pickup_address = ?, open_hours = ?,
      gp_grab = ?, gp_lineman = ?, gp_shopeefood = ?, gp_robinhood = ?,
      gp_vat_percent = ?, target_food_cost_percent = ?, points_per_box = ?,
      updated_at = datetime('now')
    WHERE id = 1`
  )
    .bind(
      body.shop_name ?? 'Banzai Clean Food',
      body.promptpay_id ?? '',
      body.account_name ?? '',
      body.line_oa_id ?? '',
      body.line_oa_url ?? '',
      body.pickup_address ?? '',
      body.open_hours ?? '',
      Number(body.gp_grab ?? 30),
      Number(body.gp_lineman ?? 30),
      Number(body.gp_shopeefood ?? 30),
      Number(body.gp_robinhood ?? 25),
      Number(body.gp_vat_percent ?? 7),
      Number(body.target_food_cost_percent ?? 35),
      Number(body.points_per_box ?? 1)
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM shop_settings WHERE id = 1').first();
  return c.json(updated);
});

// ==================== INGREDIENTS ====================
app.get('/ingredients', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM ingredients ORDER BY category ASC, name ASC'
  ).all();
  return c.json(results);
});

app.post('/ingredients', async (c) => {
  const body = await c.req.json<JsonBody>();
  const id = uid('ing');
  await c.env.DB.prepare(
    `INSERT INTO ingredients (id, name, category, purchase_price, purchase_qty, unit, yield_percent, supplier_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      String(body.name ?? '').trim(),
      body.category ?? 'PROTEIN',
      Number(body.purchase_price ?? 0),
      Number(body.purchase_qty ?? 1000),
      body.unit ?? 'g',
      Number(body.yield_percent ?? 100),
      String(body.supplier_note ?? '')
    )
    .run();
  const created = await c.env.DB.prepare('SELECT * FROM ingredients WHERE id = ?').bind(id).first();
  return c.json(created, 201);
});

app.put('/ingredients/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<JsonBody>();
  await c.env.DB.prepare(
    `UPDATE ingredients SET
      name = ?, category = ?, purchase_price = ?, purchase_qty = ?,
      unit = ?, yield_percent = ?, supplier_note = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      String(body.name ?? '').trim(),
      body.category ?? 'PROTEIN',
      Number(body.purchase_price ?? 0),
      Number(body.purchase_qty ?? 1000),
      body.unit ?? 'g',
      Number(body.yield_percent ?? 100),
      String(body.supplier_note ?? ''),
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM ingredients WHERE id = ?').bind(id).first();
  return c.json(updated);
});

app.delete('/ingredients/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM ingredients WHERE id = ?').bind(id).run();
  return c.json({ deleted: true });
});

// ==================== MENU & RECIPES ====================
app.get('/menu', async (c) => {
  const [menusRes, recipesRes, modifiersRes] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM menu_items ORDER BY sort_order ASC, name ASC').all(),
    c.env.DB.prepare('SELECT * FROM recipe_items').all(),
    c.env.DB.prepare('SELECT * FROM modifier_options ORDER BY group_name ASC, sort_order ASC').all(),
  ]);

  const recipesByMenu: Record<string, unknown[]> = {};
  for (const r of recipesRes.results as Array<Record<string, unknown>>) {
    const key = String(r.menu_item_id);
    if (!recipesByMenu[key]) recipesByMenu[key] = [];
    recipesByMenu[key].push(r);
  }

  const menus = (menusRes.results as Array<Record<string, unknown>>).map((m) => ({
    ...m,
    tags: safeParseJsonArray(String(m.tags_json ?? '[]')),
    is_available: Number(m.is_available) === 1,
    recipe_items: recipesByMenu[String(m.id)] ?? [],
  }));

  const modifiers = (modifiersRes.results as Array<Record<string, unknown>>).map((mod) => ({
    ...mod,
    is_default: Number(mod.is_default) === 1,
  }));

  return c.json({ menus, modifiers });
});

app.post('/menu', async (c) => {
  const body = await c.req.json<JsonBody>();
  const id = uid('menu');
  const tagsJson = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
  await c.env.DB.prepare(
    `INSERT INTO menu_items (
      id, name, description, category, image_url,
      direct_price, delivery_price, calories, protein_g, carb_g, fat_g,
      tags_json, is_available, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      String(body.name ?? '').trim(),
      String(body.description ?? ''),
      String(body.category ?? 'ข้าวคลีน'),
      String(body.image_url ?? '/meals/teriyaki-chicken.jpg'),
      Number(body.direct_price ?? 99),
      Number(body.delivery_price ?? 139),
      Number(body.calories ?? 400),
      Number(body.protein_g ?? 35),
      Number(body.carb_g ?? 40),
      Number(body.fat_g ?? 8),
      tagsJson,
      body.is_available === false ? 0 : 1,
      Number(body.sort_order ?? 99)
    )
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM menu_items WHERE id = ?').bind(id).first();
  return c.json(created, 201);
});

app.put('/menu/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<JsonBody>();
  const tagsJson = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
  await c.env.DB.prepare(
    `UPDATE menu_items SET
      name = ?, description = ?, category = ?, image_url = ?,
      direct_price = ?, delivery_price = ?, calories = ?,
      protein_g = ?, carb_g = ?, fat_g = ?, tags_json = ?,
      is_available = ?, updated_at = datetime('now')
    WHERE id = ?`
  )
    .bind(
      String(body.name ?? '').trim(),
      String(body.description ?? ''),
      String(body.category ?? 'ข้าวคลีน'),
      String(body.image_url ?? '/meals/teriyaki-chicken.jpg'),
      Number(body.direct_price ?? 0),
      Number(body.delivery_price ?? 0),
      Number(body.calories ?? 0),
      Number(body.protein_g ?? 0),
      Number(body.carb_g ?? 0),
      Number(body.fat_g ?? 0),
      tagsJson,
      body.is_available ? 1 : 0,
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM menu_items WHERE id = ?').bind(id).first();
  return c.json(updated);
});

app.patch('/menu/:id/toggle', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<JsonBody>();
  const val = body.is_available ? 1 : 0;
  await c.env.DB.prepare(
    `UPDATE menu_items SET is_available = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(val, id)
    .run();
  return c.json({ id, is_available: val === 1 });
});

app.delete('/menu/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM menu_items WHERE id = ?').bind(id).run();
  return c.json({ deleted: true });
});

app.put('/menu/:id/recipe', async (c) => {
  const menuId = c.req.param('id');
  const body = await c.req.json<JsonBody>();
  const items: Array<{ ingredient_id: string; qty_used: number; note?: string }> = Array.isArray(
    body.items
  )
    ? body.items
    : [];

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare('DELETE FROM recipe_items WHERE menu_item_id = ?').bind(menuId),
  ];

  for (const item of items) {
    if (!item.ingredient_id || Number(item.qty_used) <= 0) continue;
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note)
         VALUES (?, ?, ?, ?, ?)`
      ).bind(uid('rec'), menuId, item.ingredient_id, Number(item.qty_used), String(item.note ?? ''))
    );
  }

  await c.env.DB.batch(stmts);
  const { results } = await c.env.DB.prepare('SELECT * FROM recipe_items WHERE menu_item_id = ?')
    .bind(menuId)
    .all();
  return c.json({ menu_item_id: menuId, items: results });
});

// ==================== SHOP FILE VAULT (CLOUDFLARE R2 + D1) ====================
app.get('/files', async (c) => {
  const category = c.req.query('category');
  const q = (c.req.query('q') ?? '').trim().toLowerCase();
  const { results } = category && category !== 'ALL'
    ? await c.env.DB.prepare('SELECT * FROM shop_files WHERE category = ? ORDER BY created_at DESC')
        .bind(category)
        .all()
    : await c.env.DB.prepare('SELECT * FROM shop_files ORDER BY created_at DESC').all();

  const filtered = q
    ? (results as Array<Record<string, unknown>>).filter(
        (f) =>
          String(f.title ?? '').toLowerCase().includes(q) ||
          String(f.file_name ?? '').toLowerCase().includes(q) ||
          String(f.note ?? '').toLowerCase().includes(q)
      )
    : results;

  return c.json(filtered);
});

app.post('/files', async (c) => {
  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'กรุณาเลือกไฟล์ที่ต้องการอัปโหลด' }, 400);
  }
  if (file.size > 15 * 1024 * 1024) {
    return c.json({ error: 'ไฟล์มีขนาดใหญ่เกิน 15 MB' }, 400);
  }

  const title = String(formData.get('title') ?? '').trim() || file.name;
  const category = String(formData.get('category') ?? 'RECEIPT');
  const note = String(formData.get('note') ?? '').trim();
  const id = uid('file');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-\u0E00-\u0E7F]/g, '_');
  const r2Key = `vault/${category.toLowerCase()}/${id}-${safeName}`;

  const buffer = await file.arrayBuffer();
  await c.env.FILES_BUCKET.put(r2Key, buffer, {
    httpMetadata: {
      contentType: file.type || 'application/octet-stream',
    },
  });

  await c.env.DB.prepare(
    `INSERT INTO shop_files (id, title, category, file_name, mime_type, file_size, r2_key, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      title,
      category,
      file.name,
      file.type || 'application/octet-stream',
      file.size,
      r2Key,
      note
    )
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM shop_files WHERE id = ?').bind(id).first();
  return c.json(created, 201);
});

app.get('/files/:id/download', async (c) => {
  const id = c.req.param('id');
  const mode = c.req.query('mode') ?? 'inline';
  const record = (await c.env.DB.prepare('SELECT * FROM shop_files WHERE id = ?')
    .bind(id)
    .first()) as Record<string, unknown> | null;

  if (!record) return c.json({ error: 'ไม่พบไฟล์นี้' }, 404);

  const obj = await c.env.FILES_BUCKET.get(String(record.r2_key));
  if (!obj) return c.json({ error: 'ไม่พบข้อมูลไฟล์ในคลังจัดเก็บ R2' }, 404);

  const headers = new Headers();
  headers.set('Content-Type', String(record.mime_type || 'application/octet-stream'));
  const disposition = mode === 'attachment' ? 'attachment' : 'inline';
  headers.set(
    'Content-Disposition',
    `${disposition}; filename*=UTF-8''${encodeURIComponent(String(record.file_name))}`
  );
  headers.set('Cache-Control', 'private, max-age=3600');
  return new Response(obj.body, { headers });
});

app.delete('/files/:id', async (c) => {
  const id = c.req.param('id');
  const record = (await c.env.DB.prepare('SELECT * FROM shop_files WHERE id = ?')
    .bind(id)
    .first()) as Record<string, unknown> | null;
  if (record?.r2_key) {
    await c.env.FILES_BUCKET.delete(String(record.r2_key)).catch(() => undefined);
  }
  await c.env.DB.prepare('DELETE FROM shop_files WHERE id = ?').bind(id).run();
  return c.json({ deleted: true });
});

// ==================== ORDERS & SLIP UPLOAD ====================
app.get('/orders', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM orders ORDER BY created_at DESC LIMIT 100'
  ).all();
  const formatted = (results as Array<Record<string, unknown>>).map(formatOrderRow);
  return c.json(formatted);
});

app.post('/orders', async (c) => {
  const contentType = c.req.header('content-type') ?? '';
  let payload: Record<string, unknown> = {};
  let slipFile: File | null = null;

  if (contentType.includes('multipart/form-data')) {
    const form = await c.req.formData();
    const rawJson = String(form.get('order') ?? '{}');
    payload = JSON.parse(rawJson);
    const slip = form.get('slip');
    if (slip instanceof File && slip.size > 0) {
      slipFile = slip;
    }
  } else {
    payload = await c.req.json<JsonBody>();
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    return c.json({ error: 'กรุณาเลือกอาหารอย่างน้อย 1 รายการ' }, 400);
  }

  const customerName = String(payload.customer_name ?? '').trim();
  const customerPhone = String(payload.customer_phone ?? '').replace(/\D/g, '');
  if (!customerName || customerPhone.length < 9) {
    return c.json({ error: 'กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ถูกต้อง' }, 400);
  }

  const id = uid('ord');
  const orderCode = makeOrderCode();
  let slipR2Key = '';

  if (slipFile) {
    slipR2Key = `slips/${orderCode}-${id}.${slipFile.name.split('.').pop() || 'jpg'}`;
    await c.env.FILES_BUCKET.put(slipR2Key, await slipFile.arrayBuffer(), {
      httpMetadata: { contentType: slipFile.type || 'image/jpeg' },
    });
  }

  const totalBoxes = items.reduce((s: number, it: { qty?: number }) => s + Number(it.qty ?? 1), 0);
  const subtotal = items.reduce(
    (s: number, it: { qty?: number; unitPrice?: number }) =>
      s + Number(it.unitPrice ?? 0) * Number(it.qty ?? 1),
    0
  );

  await c.env.DB.prepare(
    `INSERT INTO orders (
      id, order_code, customer_name, customer_phone, fulfillment_type,
      pickup_time, delivery_address, note, channel, status,
      subtotal, total_amount, total_boxes, slip_r2_key, items_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      orderCode,
      customerName,
      customerPhone,
      payload.fulfillment_type === 'rider' ? 'rider' : 'pickup',
      String(payload.pickup_time ?? ''),
      String(payload.delivery_address ?? ''),
      String(payload.note ?? ''),
      String(payload.channel ?? 'LINE_OA'),
      'PENDING_SLIP',
      subtotal,
      subtotal,
      totalBoxes,
      slipR2Key,
      JSON.stringify(items)
    )
    .run();

  // Upsert customer loyalty entry (points awarded when order is confirmed)
  await c.env.DB.prepare(
    `INSERT INTO customer_loyalty (phone, customer_name, points, total_orders)
     VALUES (?, ?, 0, 0)
     ON CONFLICT(phone) DO UPDATE SET customer_name = excluded.customer_name, updated_at = datetime('now')`
  )
    .bind(customerPhone, customerName)
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  return c.json(formatOrderRow(created as Record<string, unknown>), 201);
});

app.get('/orders/track/:code', async (c) => {
  const code = c.req.param('code').trim().toUpperCase();
  const order = (await c.env.DB.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?')
    .bind(code)
    .first()) as Record<string, unknown> | null;
  if (!order) return c.json({ error: 'ไม่พบหมายเลขออเดอร์นี้' }, 404);

  const loyalty = await c.env.DB.prepare('SELECT * FROM customer_loyalty WHERE phone = ?')
    .bind(String(order.customer_phone))
    .first();

  return c.json({
    order: formatOrderRow(order),
    loyalty: loyalty ?? {
      phone: order.customer_phone,
      customer_name: order.customer_name,
      points: 0,
      total_orders: 0,
    },
  });
});

app.get('/orders/:id/slip', async (c) => {
  const id = c.req.param('id');
  const order = (await c.env.DB.prepare('SELECT slip_r2_key FROM orders WHERE id = ?')
    .bind(id)
    .first()) as { slip_r2_key?: string } | null;

  if (!order?.slip_r2_key) return c.json({ error: 'ไม่มีรูปสลิปแนบ' }, 404);
  const obj = await c.env.FILES_BUCKET.get(order.slip_r2_key);
  if (!obj) return c.json({ error: 'ไม่พบไฟล์สลิป' }, 404);

  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'image/jpeg');
  return new Response(obj.body, { headers });
});

app.patch('/orders/:id/status', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<JsonBody>();
  const newStatus = String(body.status ?? 'CONFIRMED');

  const existing = (await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(id)
    .first()) as Record<string, unknown> | null;
  if (!existing) return c.json({ error: 'ไม่พบออเดอร์' }, 404);

  await c.env.DB.prepare(
    `UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(newStatus, id)
    .run();

  // Award loyalty points once when transitioning from PENDING_SLIP -> CONFIRMED
  if (existing.status === 'PENDING_SLIP' && newStatus === 'CONFIRMED') {
    const settings = (await c.env.DB.prepare(
      'SELECT points_per_box FROM shop_settings WHERE id = 1'
    ).first()) as { points_per_box?: number } | null;
    const pts = Number(existing.total_boxes ?? 1) * Number(settings?.points_per_box ?? 1);
    await c.env.DB.prepare(
      `INSERT INTO customer_loyalty (phone, customer_name, points, total_orders)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(phone) DO UPDATE SET
         points = points + excluded.points,
         total_orders = total_orders + 1,
         updated_at = datetime('now')`
    )
      .bind(String(existing.customer_phone), String(existing.customer_name), pts)
      .run();
  }

  const updated = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  return c.json(formatOrderRow(updated as Record<string, unknown>));
});

// ==================== LOYALTY LOOKUP ====================
app.get('/loyalty/:phone', async (c) => {
  const phone = c.req.param('phone').replace(/\D/g, '');
  const row = await c.env.DB.prepare('SELECT * FROM customer_loyalty WHERE phone = ?')
    .bind(phone)
    .first();
  return c.json(row ?? { phone, customer_name: '', points: 0, total_orders: 0 });
});

// ==================== EXTERNAL SALES (WALK-IN & DELIVERY APPS) ====================
app.get('/external-sales', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM external_sales ORDER BY sale_date DESC, created_at DESC LIMIT 100'
  ).all();
  return c.json(results);
});

app.post('/external-sales', async (c) => {
  const body = await c.req.json<JsonBody>();
  const id = uid('ext');
  await c.env.DB.prepare(
    `INSERT INTO external_sales (id, sale_date, channel, gross_amount, box_count, gp_percent, gp_vat_percent, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      String(body.sale_date ?? new Date().toISOString().slice(0, 10)),
      String(body.channel ?? 'GRAB'),
      Number(body.gross_amount ?? 0),
      Number(body.box_count ?? 0),
      Number(body.gp_percent ?? 0),
      Number(body.gp_vat_percent ?? 7),
      String(body.note ?? '')
    )
    .run();
  const created = await c.env.DB.prepare('SELECT * FROM external_sales WHERE id = ?')
    .bind(id)
    .first();
  return c.json(created, 201);
});

app.delete('/external-sales/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM external_sales WHERE id = ?').bind(id).run();
  return c.json({ deleted: true });
});

function safeParseJsonArray(raw: string): unknown[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatOrderRow(row: Record<string, unknown>) {
  return {
    ...row,
    items: safeParseJsonArray(String(row.items_json ?? '[]')),
  };
}

export const onRequest: PagesFunction<Bindings> = (context) => {
  return app.fetch(context.request, context.env, {
    waitUntil: context.waitUntil.bind(context),
    passThroughOnException: context.passThroughOnException.bind(context),
    props: {},
  });
};
