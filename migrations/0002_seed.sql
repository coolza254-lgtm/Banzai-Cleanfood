-- Banzai Clean Food — Initial Seed Data

INSERT OR IGNORE INTO shop_settings (
  id, shop_name, promptpay_id, account_name, line_oa_id, line_oa_url,
  pickup_address, open_hours, gp_grab, gp_lineman, gp_shopeefood, gp_robinhood,
  gp_vat_percent, target_food_cost_percent, points_per_box
) VALUES (
  1, 'Banzai Clean Food', '0891234567', 'ร้าน Banzai Clean Food', '@banzaicleanfood',
  'https://line.me/R/ti/p/@banzaicleanfood',
  'หน้าร้าน Banzai Clean Food (กดปุ่มติดต่อ LINE OA เพื่อขอพิกัด)',
  'เปิดจันทร์–เสาร์ 08:30 - 19:30 น.',
  30.0, 30.0, 30.0, 25.0, 7.0, 35.0, 1
);

-- Ingredients (with realistic Thai market/Makro pricing and Yield %)
INSERT OR IGNORE INTO ingredients (id, name, category, purchase_price, purchase_qty, unit, yield_percent, supplier_note) VALUES
('ing-chicken', 'อกไก่ลอกหนัง (สด)', 'PROTEIN', 88, 1000, 'g', 78, 'แม็คโคร แพ็ก 1 กก. (ย่างสุกหด ~22%)'),
('ing-chicken-mince', 'อกไก่สับไม่ติดมัน', 'PROTEIN', 95, 1000, 'g', 82, 'แม็คโคร / ตลาดสด'),
('ing-salmon', 'ปลาแซลมอนนอร์เวย์แล่ชิ้น', 'PROTEIN', 560, 1000, 'g', 88, 'แม็คโคร แซลมอนสด'),
('ing-shrimp', 'กุ้งขาวแกะเปลือกไว้หาง', 'PROTEIN', 320, 1000, 'g', 85, 'ตลาดสด / แม็คโคร'),
('ing-pork', 'หมูสันในลีน', 'PROTEIN', 165, 1000, 'g', 78, 'แม็คโคร หมูอนามัย'),
('ing-seabass', 'ปลากะพงขาวแล่ไร้ก้าง', 'PROTEIN', 340, 1000, 'g', 86, 'ตลาดสด'),
('ing-egg', 'ไข่ไก่เบอร์ 1 (แผง 30 ฟอง)', 'PROTEIN', 135, 30, 'pcs', 100, 'แผง 30 ฟอง = 4.50 บ./ฟอง'),
('ing-riceberry', 'ข้าวไรซ์เบอร์รี่ (หุงสุก)', 'CARB', 75, 1000, 'g', 220, 'ข้าวสาร 1 กก. หุงสุกได้ ~2.2 กก.'),
('ing-quinoa', 'ควินัวผสมไรซ์เบอร์รี่ (หุงสุก)', 'CARB', 145, 1000, 'g', 210, 'หุงสุกได้ ~2.1 กก.'),
('ing-cauliflower', 'ข้าวดอกกะหล่ำ (คีโต)', 'CARB', 65, 1000, 'g', 75, 'ตัดแต่งก้านและใบ ~25%'),
('ing-broccoli', 'บรอกโคลีสด', 'VEGGIE', 95, 1000, 'g', 75, 'ตัดก้านแข็งออก ~25%'),
('ing-avocado', 'อะโวคาโดแฮสส์', 'VEGGIE', 220, 1000, 'g', 72, 'หักเมล็ดและเปลือก ~28%'),
('ing-salad-mix', 'ผักสลัดเรดโอ๊ค/กรีนโอ๊ค/คอส', 'VEGGIE', 120, 1000, 'g', 88, 'ฟาร์มไฮโดรฯ'),
('ing-veggie-side', 'ผักเคียงรวม (มะเขือเทศ/กวางตุ้ง/ฟักทอง/หน่อไม้ฝรั่ง)', 'VEGGIE', 85, 1000, 'g', 85, 'ตลาดสด'),
('ing-sauce-teriyaki', 'ซอสเทอริยากิสูตรคลีน (ลดโซเดียม/ไม่ใส่น้ำตาล)', 'SAUCE', 160, 1000, 'ml', 100, 'สูตรทำเอง / คีโต'),
('ing-sauce-clean', 'เครื่องปรุงคลีน (ซีอิ๊วลดโซเดียม/พริกกระเทียม/มะนาว)', 'SAUCE', 120, 1000, 'ml', 100, 'เครื่องปรุงประจำครัว'),
('ing-sesame-dressing', 'น้ำสลัดงาคั่วสูตรไขมันต่ำ', 'SAUCE', 180, 1000, 'ml', 100, 'สูตรร้าน'),
('ing-pkg-box', 'กล่องเบนโตะชานอ้อย 3 ช่อง + ฝา', 'PACKAGING', 240, 50, 'pcs', 100, '4.80 บาท/ชุด'),
('ing-pkg-bag', 'ถุงหูหิ้ว + ช้อนส้อม + สติ๊กเกอร์โลโก้ + ถ้วยน้ำจิ้ม', 'PACKAGING', 150, 100, 'pcs', 100, '1.50 บาท/ออเดอร์');

-- Clean Food Menu Items
INSERT OR IGNORE INTO menu_items (id, name, description, category, image_url, direct_price, delivery_price, calories, protein_g, carb_g, fat_g, tags_json, is_available, sort_order) VALUES
('menu-teriyaki', 'ข้าวไรซ์เบอร์รี่อกไก่ย่างเทอริยากิ', 'อกไก่นุ่มหมักซอสเทอริยากิสูตรลดโซเดียม ไม่ใส่น้ำตาล เสิร์ฟพร้อมข้าวไรซ์เบอร์รี่ บรอกโคลี และไข่ต้มยางมะตูม', 'ข้าวคลีน', '/meals/teriyaki-chicken.jpg', 99, 139, 415, 42, 44, 7, '["ขายดี","โปรตีนสูง","ไม่ใส่น้ำตาล"]', 1, 1),
('menu-kaprao', 'ข้าวกะเพราอกไก่สับคลีน + ไข่ดาวน้ำ', 'ผัดไม่ใช้น้ำมัน ใช้ซีอิ๊วลดโซเดียมและใบกะเพราหอมๆ คู่ไข่ดาวน้ำและข้าวไรซ์เบอร์รี่นุ่มๆ', 'ข้าวคลีน', '/meals/kaprao-chicken.jpg', 89, 125, 390, 38, 43, 6, '["ขายดี","แคลต่ำ","ไม่ใส่น้ำมัน"]', 1, 2),
('menu-salmon', 'เบนโตะแซลมอนย่างเกลือ ควินัวไรซ์เบอร์รี่', 'แซลมอนนอร์เวย์ย่างหนังกรอบ โอเมก้า 3 สูง คู่ข้าวควินัวไรซ์เบอร์รี่ ถั่วแระญี่ปุ่น และมันหวานอบ', 'เบนโตะพรีเมียม', '/meals/salmon-bento.jpg', 169, 229, 485, 36, 42, 18, '["โปรตีนสูง","ไขมันดี"]', 1, 3),
('menu-pork-garlic', 'ข้าวหมูสันในย่างกระเทียมพริกไทยดำ', 'หมูสันในลีนหมักพริกไทยดำคั่วหอม โรยกระเทียมเจียวไร้น้ำมัน เสิร์ฟพร้อมกวางตุ้งและฟักทองต้ม', 'ข้าวคลีน', '/meals/pork-garlic-pepper.jpg', 105, 145, 420, 39, 45, 8, '["โปรตีนสูง","ไม่ใส่น้ำตาล"]', 1, 4),
('menu-shrimp-salad', 'สลัดกุ้งย่างอะโวคาโด น้ำสลัดงาคลีน', 'กุ้งขาวเนื้อเด้งย่างสมุนไพร อะโวคาโดสด ผักสลัดออร์แกนิก และน้ำสลัดงาคั่วไขมันต่ำแยกถ้วย', 'สลัด & โบวล์', '/meals/shrimp-avocado-salad.jpg', 135, 185, 340, 29, 18, 16, '["แคลต่ำ","ไขมันดี"]', 1, 5),
('menu-seabass-keto', 'ปลากะพงนึ่งมะนาว + ข้าวดอกกะหล่ำ (คีโต)', 'ปลากะพงขาวสดนึ่งมะนาวพริกกระเทียมรสจัดจ้าน คู่ข้าวดอกกะหล่ำ หน่อไม้ฝรั่ง และไข่ต้ม', 'คีโต / โลว์คาร์บ', '/meals/seabass-steamed-lime.jpg', 149, 199, 310, 37, 11, 12, '["คีโต","แคลต่ำ","ไม่ใส่น้ำตาล"]', 1, 6);

-- Recipe Items (Ingredients + Packaging per 1 box)
-- 1. Teriyaki Chicken
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-1-1', 'menu-teriyaki', 'ing-chicken', 150, 'อกไก่สุก 150g'),
('rec-1-2', 'menu-teriyaki', 'ing-riceberry', 130, 'ข้าวสุก 130g'),
('rec-1-3', 'menu-teriyaki', 'ing-broccoli', 60, 'บรอกโคลีลวก'),
('rec-1-4', 'menu-teriyaki', 'ing-veggie-side', 30, 'มะเขือเทศราชินี'),
('rec-1-5', 'menu-teriyaki', 'ing-egg', 0.5, 'ไข่ต้มครึ่งฟอง'),
('rec-1-6', 'menu-teriyaki', 'ing-sauce-teriyaki', 25, 'ซอสเทอริยากิคลีน'),
('rec-1-7', 'menu-teriyaki', 'ing-pkg-box', 1, 'กล่อง 3 ช่อง'),
('rec-1-8', 'menu-teriyaki', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- 2. Kaprao Chicken
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-2-1', 'menu-kaprao', 'ing-chicken-mince', 140, 'อกไก่สับสุก 140g'),
('rec-2-2', 'menu-kaprao', 'ing-riceberry', 130, 'ข้าวสุก 130g'),
('rec-2-3', 'menu-kaprao', 'ing-egg', 1, 'ไข่ดาวน้ำ 1 ฟอง'),
('rec-2-4', 'menu-kaprao', 'ing-veggie-side', 40, 'แตงกวา+ใบกะเพรา'),
('rec-2-5', 'menu-kaprao', 'ing-sauce-clean', 20, 'ซอสผัดกะเพราคลีน'),
('rec-2-6', 'menu-kaprao', 'ing-pkg-box', 1, 'กล่องชานอ้อย'),
('rec-2-7', 'menu-kaprao', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- 3. Salmon Bento
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-3-1', 'menu-salmon', 'ing-salmon', 120, 'แซลมอนสุก 120g'),
('rec-3-2', 'menu-salmon', 'ing-quinoa', 130, 'ควินัวไรซ์เบอร์รี่'),
('rec-3-3', 'menu-salmon', 'ing-veggie-side', 100, 'ถั่วแระ+มันหวาน+ผักโขม'),
('rec-3-4', 'menu-salmon', 'ing-sauce-clean', 15, 'เลมอน+ซอสพอนสึคลีน'),
('rec-3-5', 'menu-salmon', 'ing-pkg-box', 1, 'กล่องเบนโตะ'),
('rec-3-6', 'menu-salmon', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- 4. Pork Garlic Pepper
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-4-1', 'menu-pork-garlic', 'ing-pork', 140, 'หมูสันในสุก 140g'),
('rec-4-2', 'menu-pork-garlic', 'ing-riceberry', 130, 'ข้าวไรซ์เบอร์รี่'),
('rec-4-3', 'menu-pork-garlic', 'ing-veggie-side', 90, 'กวางตุ้ง+ฟักทองต้ม'),
('rec-4-4', 'menu-pork-garlic', 'ing-sauce-clean', 20, 'หมักกระเทียมพริกไทย'),
('rec-4-5', 'menu-pork-garlic', 'ing-pkg-box', 1, 'กล่องชานอ้อย'),
('rec-4-6', 'menu-pork-garlic', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- 5. Shrimp Avocado Salad
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-5-1', 'menu-shrimp-salad', 'ing-shrimp', 110, 'กุ้งย่างสุก'),
('rec-5-2', 'menu-shrimp-salad', 'ing-avocado', 60, 'อะโวคาโดสด'),
('rec-5-3', 'menu-shrimp-salad', 'ing-salad-mix', 100, 'ผักสลัดรวม'),
('rec-5-4', 'menu-shrimp-salad', 'ing-veggie-side', 40, 'ข้าวโพด+มะเขือเทศ+กะหล่ำม่วง'),
('rec-5-5', 'menu-shrimp-salad', 'ing-sesame-dressing', 35, 'น้ำสลัดงาแยกถ้วย'),
('rec-5-6', 'menu-shrimp-salad', 'ing-pkg-box', 1, 'ชามสลัด'),
('rec-5-7', 'menu-shrimp-salad', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- 6. Seabass Keto
INSERT OR IGNORE INTO recipe_items (id, menu_item_id, ingredient_id, qty_used, note) VALUES
('rec-6-1', 'menu-seabass-keto', 'ing-seabass', 140, 'ปลากะพงนึ่งสุก'),
('rec-6-2', 'menu-seabass-keto', 'ing-cauliflower', 130, 'ข้าวดอกกะหล่ำ'),
('rec-6-3', 'menu-seabass-keto', 'ing-veggie-side', 60, 'หน่อไม้ฝรั่งลวก'),
('rec-6-4', 'menu-seabass-keto', 'ing-egg', 1, 'ไข่ต้ม 1 ฟอง'),
('rec-6-5', 'menu-seabass-keto', 'ing-sauce-clean', 25, 'น้ำยำมะนาวคีโต'),
('rec-6-6', 'menu-seabass-keto', 'ing-pkg-box', 1, 'กล่องเบนโตะ'),
('rec-6-7', 'menu-seabass-keto', 'ing-pkg-bag', 1, 'ชุดช้อนส้อม/สติ๊กเกอร์');

-- Modifier Options (Real-time Macro + Price updates)
INSERT OR IGNORE INTO modifier_options (id, group_name, selection_type, name, price_delta, kcal_delta, protein_delta, carb_delta, fat_delta, is_default, sort_order) VALUES
('mod-rice-normal', 'เลือกชนิดข้าว / เบส', 'single', 'ข้าวปกติตามเมนู', 0, 0, 0, 0, 0, 1, 1),
('mod-rice-half', 'เลือกชนิดข้าว / เบส', 'single', 'ลดข้าวครึ่งหนึ่ง (โลว์คาร์บ)', 0, -85, -1.5, -18, 0, 0, 2),
('mod-rice-konjac', 'เลือกชนิดข้าว / เบส', 'single', 'เปลี่ยนเป็นข้าวบุก / ข้าวดอกกะหล่ำ', 15, -130, -2, -28, 0, 0, 3),
('mod-rice-quinoa', 'เลือกชนิดข้าว / เบส', 'single', 'อัปเกรดเป็นข้าวควินัว 100%', 20, 10, 3, -2, 1, 0, 4),
('mod-extra-chicken', 'เพิ่มโปรตีน / ท็อปปิ้ง', 'multiple', 'เพิ่มอกไก่ย่าง (+80g)', 35, 115, 24, 0, 1.5, 0, 1),
('mod-extra-egg', 'เพิ่มโปรตีน / ท็อปปิ้ง', 'multiple', 'เพิ่มไข่ต้มยางมะตูม (+1 ฟอง)', 15, 75, 6.5, 0.5, 5, 0, 2),
('mod-extra-avocado', 'เพิ่มโปรตีน / ท็อปปิ้ง', 'multiple', 'เพิ่มอะโวคาโด (+50g)', 35, 80, 1, 4, 7.5, 0, 3),
('mod-extra-veggie', 'เพิ่มโปรตีน / ท็อปปิ้ง', 'multiple', 'เพิ่มผักลวกรวม', 15, 25, 1.5, 4, 0, 0, 4),
('mod-sauce-sep', 'ซอส & การปรุง', 'multiple', 'แยกซอสใส่ถ้วย', 0, 0, 0, 0, 0, 0, 1),
('mod-sauce-none', 'ซอส & การปรุง', 'multiple', 'ไม่ราดซอส / ไม่ปรุงเพิ่ม', 0, -25, 0, -5, -0.5, 0, 2),
('mod-no-spicy', 'ซอส & การปรุง', 'multiple', 'ไม่เผ็ด / ไม่ใส่พริก', 0, 0, 0, 0, 0, 0, 3);

-- Sample Orders for Today (so Admin & Prep List are immediately demonstrable)
INSERT OR IGNORE INTO orders (id, order_code, customer_name, customer_phone, fulfillment_type, pickup_time, delivery_address, note, channel, status, subtotal, total_amount, total_boxes, slip_r2_key, items_json) VALUES
('ord-sample-1', 'BZ-101', 'คุณมิ้นท์', '0895551234', 'pickup', '12:00 น.', '', 'ไม่ใส่ผักชีนะคะ', 'LINE_OA', 'CONFIRMED', 223, 223, 2, '', '[{"menuId":"menu-teriyaki","name":"ข้าวไรซ์เบอร์รี่อกไก่ย่างเทอริยากิ","qty":1,"unitPrice":134,"calories":530,"proteinG":66,"carbG":44,"fatG":8.5,"modifiers":["ข้าวปกติตามเมนู","เพิ่มอกไก่ย่าง (+80g)","แยกซอสใส่ถ้วย"],"itemNote":""},{"menuId":"menu-kaprao","name":"ข้าวกะเพราอกไก่สับคลีน + ไข่ดาวน้ำ","qty":1,"unitPrice":89,"calories":305,"proteinG":36.5,"carbG":25,"fatG":6,"modifiers":["ลดข้าวครึ่งหนึ่ง (โลว์คาร์บ)"],"itemNote":"เผ็ดน้อย"}]'),
('ord-sample-2', 'BZ-102', 'คุณต้น', '0814449876', 'rider', '12:30 น.', 'คอนโด ลุมพินี พระราม 9 ตึก B (ฝากล็อบบี้)', 'ค่าส่งเก็บปลายทางได้เลยครับ', 'LINE_OA', 'PENDING_SLIP', 318, 318, 2, '', '[{"menuId":"menu-salmon","name":"เบนโตะแซลมอนย่างเกลือ ควินัวไรซ์เบอร์รี่","qty":1,"unitPrice":169,"calories":485,"proteinG":36,"carbG":42,"fatG":18,"modifiers":["ข้าวปกติตามเมนู"],"itemNote":""},{"menuId":"menu-seabass-keto","name":"ปลากะพงนึ่งมะนาว + ข้าวดอกกะหล่ำ (คีโต)","qty":1,"unitPrice":149,"calories":310,"proteinG":37,"carbG":11,"fatG":12,"modifiers":["ข้าวปกติตามเมนู","แยกซอสใส่ถ้วย"],"itemNote":""}]');

INSERT OR IGNORE INTO customer_loyalty (phone, customer_name, points, total_orders) VALUES
('0895551234', 'คุณมิ้นท์', 8, 4),
('0814449876', 'คุณต้น', 4, 2);

-- Sample External Sales (Today)
INSERT OR IGNORE INTO external_sales (id, sale_date, channel, gross_amount, box_count, gp_percent, gp_vat_percent, note) VALUES
('ext-1', date('now', '+7 hours'), 'GRAB', 1680, 11, 30.0, 7.0, 'รอบเช้า-เที่ยง GrabFood'),
('ext-2', date('now', '+7 hours'), 'LINEMAN', 1250, 9, 30.0, 7.0, 'รอบเที่ยง LINE MAN'),
('ext-3', date('now', '+7 hours'), 'WALK_IN', 540, 5, 0.0, 7.0, 'ลูกค้าประจำหน้าร้าน');
