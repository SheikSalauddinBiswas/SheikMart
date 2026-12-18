-- ============================================================
--  SheikMart — MySQL database (ready to import)
--  ------------------------------------------------------------
--  How to use (DirectAdmin / cPanel hosting):
--    1. Hosting panel → MySQL Databases → create a database,
--       a database user and a password; give the user ALL
--       privileges on the database.
--    2. Open phpMyAdmin → select the new database → Import →
--       choose this file (sheikmart_database.sql) → Go.
--    3. Put the database name / user / password into
--       assets/backend/config.php on the server.
--    4. Open  https://sheikmart.cu.ma/assets/backend/api.php?action=health
--       — it should answer {"ok":true,...}.
--  No admin account is seeded and no default password ships:
--  after import, the first visit to /admin (or POST
--  api.php?action=setup) creates the owner's super-admin login.
--  Charset utf8mb4 everywhere so বাংলা text stores correctly.
-- ============================================================

SET NAMES utf8mb4;
SET time_zone = '+06:00';

-- ------------------------------------------------------------
-- Admin users: several people, each with their own login.
-- role: super / admin = everything; editor = orders, products,
-- categories, sale. password_hash is PHP password_hash() output.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120) NOT NULL,
  username      VARCHAR(60)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('super','admin','editor') NOT NULL DEFAULT 'admin',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Categories: products are filed category-wise.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug       VARCHAR(80) NOT NULL,
  name_en    VARCHAR(120) NOT NULL,
  name_bn    VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_category_slug (slug),
  KEY idx_category_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Products (gadgets only — no phones).
-- Three prices in whole taka (BDT): price = regular (shown struck
-- through), discount_price = everyday selling price, sale_price =
-- extra drop on the sale page while a sale is live.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id BIGINT UNSIGNED NOT NULL,
  sku         VARCHAR(60) NULL,
  slug        VARCHAR(160) NOT NULL,
  name        VARCHAR(180) NOT NULL,
  brand       VARCHAR(80) NOT NULL DEFAULT 'SheikMart',
  price          INT UNSIGNED NOT NULL,
  discount_price INT UNSIGNED NULL,
  sale_price     INT UNSIGNED NULL,
  stock       INT NOT NULL DEFAULT 0,
  badge       ENUM('hot','best','new') NULL,
  line_en     TEXT NULL,
  line_bn     TEXT NULL,
  chip_en_1   VARCHAR(60) NULL,
  chip_en_2   VARCHAR(60) NULL,
  chip_bn_1   VARCHAR(60) NULL,
  chip_bn_2   VARCHAR(60) NULL,
  hue         VARCHAR(16) NULL,
  bg          VARCHAR(120) NULL,
  fit         ENUM('contain','cover') NOT NULL DEFAULT 'contain',
  is_hidden   TINYINT(1) NOT NULL DEFAULT 0,
  sort_order  INT NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_product_slug (slug),
  UNIQUE KEY uq_product_sku (sku),
  KEY idx_product_category (category_id),
  CONSTRAINT fk_product_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Product photos. Files live in assets/backend/uploads/products/
-- and are compressed on upload (max 1200px, WebP/JPEG, target
-- ~180 KB) so hosting storage does not fill up. Sizes are kept
-- here so the panel can show "4.2 MB → 164 KB".
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_images (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id        BIGINT UNSIGNED NOT NULL,
  image_path        VARCHAR(255) NOT NULL,
  is_main           TINYINT(1) NOT NULL DEFAULT 0,
  sort_order        INT NOT NULL DEFAULT 1,
  original_size_kb  INT UNSIGNED NULL,
  compressed_size_kb INT UNSIGNED NULL,
  width             INT UNSIGNED NULL,
  height            INT UNSIGNED NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_image_product_path (product_id, image_path),
  KEY idx_image_product (product_id),
  CONSTRAINT fk_image_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_specs (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  spec_key   VARCHAR(80) NOT NULL,
  spec_value VARCHAR(180) NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_spec_product (product_id),
  CONSTRAINT fk_spec_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_finishes (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  name       VARCHAR(80) NOT NULL,
  color_hex  VARCHAR(16) NOT NULL DEFAULT '#c9c9c7',
  sort_order INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_finish_product (product_id),
  CONSTRAINT fk_finish_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_variants (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id  BIGINT UNSIGNED NOT NULL,
  name        VARCHAR(120) NOT NULL,
  extra_price INT NOT NULL DEFAULT 0,
  sort_order  INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_variant_product (product_id),
  CONSTRAINT fk_variant_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Customers: name + mobile number + email + hashed password.
-- Sign-up creates a PENDING account (email set, email_verified_at
-- empty) and emails a 6-digit OTP from the site's mail address;
-- entering the OTP sets email_verified_at and the account becomes
-- active. Until then login is refused as pending. The OTP itself
-- is stored only as a hash, with a 10-minute expiry.
-- (Guest-checkout customers have no password/email until they
-- register; accounts from before email existed keep working.
-- api.php also adds these columns on the fly to an older database,
-- so an already-imported site needs no re-import.)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120) NOT NULL,
  phone         VARCHAR(20) NOT NULL,
  email         VARCHAR(190) NULL,
  password_hash VARCHAR(255) NULL,
  email_verified_at DATETIME NULL,
  otp_hash      VARCHAR(255) NULL,
  otp_plain     VARCHAR(10) NULL, -- current pending OTP, admin panel only (manual relay); cleared on verify
  otp_expires_at DATETIME NULL,
  otp_attempts  INT UNSIGNED NOT NULL DEFAULT 0,
  otp_sent_at   DATETIME NULL,
  avatar_path   VARCHAR(255) NULL, -- profile photo (uploads/avatars/…), added from the customer dashboard
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customer_phone (phone),
  UNIQUE KEY uq_customer_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Address book: delivery addresses a customer saves in their
-- dashboard (option 1: profile & address book; option 2 is
-- their orders) and picks from at checkout. One is the
-- default; deleting the customer cascades their addresses.
-- api.php also creates this table on the fly, so an already-
-- imported database needs no re-import.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_addresses (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id    BIGINT UNSIGNED NOT NULL,
  label          VARCHAR(60) NOT NULL DEFAULT 'Home',
  recipient_name VARCHAR(120) NOT NULL,
  phone          VARCHAR(20) NOT NULL,
  address        TEXT NOT NULL,
  area           VARCHAR(120) NULL,
  is_default     TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_customer_addresses_customer (customer_id),
  CONSTRAINT fk_customer_address_customer
    FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Orders. Payment: COD advance ৳200–৳500 or full payment, via
-- bKash Send Money / bKash Payment / Nagad / bank. The customer
-- submits the TrxID; payment stays 'pending' until an admin
-- verifies it against the statement.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code     VARCHAR(24) NOT NULL,
  customer_id    BIGINT UNSIGNED NULL,
  name           VARCHAR(120) NOT NULL,
  phone          VARCHAR(20) NOT NULL,
  address        TEXT NOT NULL,
  payment_type   ENUM('cod','full') NOT NULL DEFAULT 'cod',
  channel        ENUM('bkash_send','bkash_payment','nagad','bank') NOT NULL,
  amount_now     INT UNSIGNED NOT NULL DEFAULT 0,
  due            INT UNSIGNED NOT NULL DEFAULT 0,
  total          INT UNSIGNED NOT NULL DEFAULT 0,
  trx_id         VARCHAR(40) NULL,
  sender_number  VARCHAR(20) NULL,
  payment_status ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  order_status   ENUM('pending_verification','confirmed','delivered','cancelled')
                 NOT NULL DEFAULT 'pending_verification',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_code (order_code),
  KEY idx_order_phone (phone),
  KEY idx_order_payment (payment_status),
  KEY idx_order_status (order_status),
  CONSTRAINT fk_order_customer FOREIGN KEY (customer_id)
    REFERENCES customers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id    BIGINT UNSIGNED NOT NULL,
  product_id  BIGINT UNSIGNED NULL,
  product_name VARCHAR(180) NOT NULL,
  finish      VARCHAR(80) NULL,
  variant     VARCHAR(120) NULL,
  unit_price  INT UNSIGNED NOT NULL,
  qty         INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_item_order (order_id),
  CONSTRAINT fk_item_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_item_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Site settings: everything Admin → Site Edit / Sale / Settings
-- controls, as JSON per key:
--   site_texts  {en:{...}, bn:{...}}  all storefront texts
--   sale        {active,label,offers,endsAt}
--   payments    {bkash_send,bkash_payment,nagad,bank}
--   logo        {logo, logoFull}     uploaded logo paths
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key   VARCHAR(60) NOT NULL,
  setting_value LONGTEXT NULL,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Serial checker register (Authenticity section).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS serials (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  serial         VARCHAR(60) NOT NULL,
  product_id     BIGINT UNSIGNED NULL,
  device_label   VARCHAR(180) NOT NULL,
  customer_phone VARCHAR(20) NULL,
  status         ENUM('active','void') NOT NULL DEFAULT 'active',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_serial (serial),
  CONSTRAINT fk_serial_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Seed data (the current sample catalogue — edit in the panel)
-- ============================================================

-- admin_users starts EMPTY on purpose: the owner creates the
-- first super-admin login on the first visit to /admin. That
-- claims setup permanently (site_settings.admin_setup_done):
-- api.php?action=setup never works again afterwards, even if
-- admin_users later becomes empty.

INSERT INTO categories (slug, name_en, name_bn, sort_order) VALUES
  ('drone',    'Drone',     'ড্রোন',     1),
  ('camera',   'Camera',    'ক্যামেরা',  2),
  ('audio',    'Audio',     'অডিও',     3),
  ('wearable', 'Wearables', 'ওয়্যারেবল', 4),
  ('creative', 'Creative',  'ক্রিয়েটিভ', 5)
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'dji-mini-4-pro', 'DJI Mini 4 Pro', 'DJI', 119999, 111999, 104999, 3, 'hot',
  'Under 249 grams, yet it sees in every direction. A flying cinema that folds into a jacket pocket.',
  '২৪৯ গ্রামেরও কম ওজন, অথচ সবদিকে চোখ। জ্যাকেটের পকেটে ভাঁজ হয়ে যাওয়া উড়ন্ত সিনেমা।', 1
FROM categories WHERE slug = 'drone'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'sony-a7c-ii', 'Sony α7C II', 'Sony', 289999, 279999, NULL, 2, 'hot',
  'A full-frame sensor in a body that disappears into your hand. AI autofocus that simply does not miss.',
  'হাতে হারিয়ে যাওয়া বডিতে ফুল-ফ্রেম সেন্সর। AI অটোফোকাস — মিস করা যেন ভুলেই গেছে।', 2
FROM categories WHERE slug = 'camera'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'airpods-max', 'AirPods Max', 'Apple', 74999, 69999, 64999, 5, 'best',
  'Anodised aluminium, memory-foam canopy, and silence engineered to order.',
  'অ্যানোডাইজড অ্যালুমিনিয়াম, মেমোরি-ফোম ক্যানোপি — নিখুঁতভাবে তৈরি নিখুঁত নীরবতা।', 3
FROM categories WHERE slug = 'audio'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'watch-ultra', 'Apple Watch Ultra 2', 'Apple', 109999, 101999, 94999, 4, 'new',
  '49mm of aerospace titanium. Built for the deep, the high, and everything between.',
  '৪৯ মিমি অ্যারোস্পেস টাইটানিয়াম। গভীরে, উচ্চতায় — সবখানেই নির্ভরযোগ্য।', 4
FROM categories WHERE slug = 'wearable'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'macbook-air-m3', 'MacBook Air 13″ M3', 'Apple', 154999, 147999, 139999, 2, 'best',
  '1.24 kg of silence. M3 power for a full working day — and the evening after it.',
  'মাত্র ১.২৪ কেজি নীরব শক্তি। M3 চিপে পুরো কর্মদিবস, তারপর সন্ধ্যাটাও।', 5
FROM categories WHERE slug = 'creative'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO products
  (category_id, slug, name, brand, price, discount_price, sale_price, stock, badge,
   line_en, line_bn, sort_order)
SELECT id, 'ipad-pro-13', 'iPad Pro 13″', 'Apple', 179999, 171999, NULL, 2, 'new',
  '5.1mm thin. An Ultra Retina XDR canvas that outshines most studio monitors.',
  'মাত্র ৫.১ মিমি পাতলা। আল্ট্রা রেটিনা XDR ক্যানভাস, স্টুডিও মনিটরকেও হার মানায়।', 6
FROM categories WHERE slug = 'creative'
ON DUPLICATE KEY UPDATE slug = VALUES(slug);

INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/drone.webp', 1, 1 FROM products WHERE slug = 'dji-mini-4-pro'
ON DUPLICATE KEY UPDATE image_path = image_path;
INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/camera.webp', 1, 1 FROM products WHERE slug = 'sony-a7c-ii'
ON DUPLICATE KEY UPDATE image_path = image_path;
INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/airpods-max.webp', 1, 1 FROM products WHERE slug = 'airpods-max'
ON DUPLICATE KEY UPDATE image_path = image_path;
INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/watch.webp', 1, 1 FROM products WHERE slug = 'watch-ultra'
ON DUPLICATE KEY UPDATE image_path = image_path;
INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/macbook.webp', 1, 1 FROM products WHERE slug = 'macbook-air-m3'
ON DUPLICATE KEY UPDATE image_path = image_path;
INSERT INTO product_images (product_id, image_path, is_main, sort_order)
SELECT id, 'assets/img/products/ipad.webp', 1, 1 FROM products WHERE slug = 'ipad-pro-13'
ON DUPLICATE KEY UPDATE image_path = image_path;

-- Presentation details for the sample gadgets (chip, hue, card
-- background, photo fit). Guarded by chip_en_1 IS NULL so
-- re-importing this file never overwrites panel edits.
UPDATE products SET chip_en_1='4K / 100fps', chip_en_2='Camera',
  chip_bn_1='4K / 100fps', chip_bn_2='ক্যামেরা', hue='#ff8a1e',
  bg='linear-gradient(165deg,#ffffff,#eef0f2)', fit='contain'
WHERE slug='dji-mini-4-pro' AND chip_en_1 IS NULL;
UPDATE products SET chip_en_1='33.0 MP', chip_en_2='Full-frame',
  chip_bn_1='33.0 MP', chip_bn_2='ফুল-ফ্রেম', hue='#ff5a2e',
  bg='linear-gradient(165deg,#ffffff,#eceff1)', fit='contain'
WHERE slug='sony-a7c-ii' AND chip_en_1 IS NULL;
UPDATE products SET chip_en_1='−28 dB', chip_en_2='Silence',
  chip_bn_1='−28 dB', chip_bn_2='নীরবতা', hue='#6db9f2',
  bg='linear-gradient(165deg,#ffffff,#e9eef2)', fit='contain'
WHERE slug='airpods-max' AND chip_en_1 IS NULL;
UPDATE products SET chip_en_1='3000 nits', chip_en_2='Display',
  chip_bn_1='3000 nits', chip_bn_2='ডিসপ্লে', hue='#7a5cff',
  bg='#0b0b18', fit='cover'
WHERE slug='watch-ultra' AND chip_en_1 IS NULL;
UPDATE products SET chip_en_1='1.24 kg', chip_en_2='M3 chip',
  chip_bn_1='1.24 kg', chip_bn_2='M3 চিপ', hue='#4d7cff',
  bg='#e9e4da', fit='cover'
WHERE slug='macbook-air-m3' AND chip_en_1 IS NULL;
UPDATE products SET chip_en_1='5.1 mm', chip_en_2='Thinnest ever',
  chip_bn_1='5.1 mm', chip_bn_2='সবচেয়ে পাতলা', hue='#b06cff',
  bg='linear-gradient(165deg,#ffffff,#eef0f4)', fit='contain'
WHERE slug='ipad-pro-13' AND chip_en_1 IS NULL;

INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order)
SELECT p.id, v.k, v.val, v.n FROM products p
JOIN (SELECT 'dji-mini-4-pro' slug, 'Camera' k, '4K/100fps HDR' val, 1 n
      UNION ALL SELECT 'dji-mini-4-pro','Weight','< 249 g',2
      UNION ALL SELECT 'dji-mini-4-pro','Flight time','34 minutes',3
      UNION ALL SELECT 'dji-mini-4-pro','Sensing','Omnidirectional',4
      UNION ALL SELECT 'sony-a7c-ii','Sensor','33MP full-frame',1
      UNION ALL SELECT 'sony-a7c-ii','Video','4K 60p 10-bit',2
      UNION ALL SELECT 'sony-a7c-ii','Stabilisation','7.0-stop IBIS',3
      UNION ALL SELECT 'sony-a7c-ii','AF','AI subject tracking',4
      UNION ALL SELECT 'airpods-max','Driver','40mm dynamic',1
      UNION ALL SELECT 'airpods-max','ANC','Adaptive, 9 mics',2
      UNION ALL SELECT 'airpods-max','Battery','Up to 20 hours',3
      UNION ALL SELECT 'airpods-max','Audio','Spatial + Lossless',4
      UNION ALL SELECT 'watch-ultra','Case','49mm Titanium',1
      UNION ALL SELECT 'watch-ultra','Display','3000-nit Retina',2
      UNION ALL SELECT 'watch-ultra','Battery','Up to 36 hours',3
      UNION ALL SELECT 'watch-ultra','Water','100m · EN13319',4
      UNION ALL SELECT 'macbook-air-m3','Chip','Apple M3 · 8-core',1
      UNION ALL SELECT 'macbook-air-m3','Display','13.6″ Liquid Retina',2
      UNION ALL SELECT 'macbook-air-m3','Battery','Up to 18 hours',3
      UNION ALL SELECT 'macbook-air-m3','Weight','1.24 kg',4
      UNION ALL SELECT 'ipad-pro-13','Display','13″ Ultra Retina XDR',1
      UNION ALL SELECT 'ipad-pro-13','Thickness','5.1 mm',2
      UNION ALL SELECT 'ipad-pro-13','Pencil','Apple Pencil Pro',3
      UNION ALL SELECT 'ipad-pro-13','Port','Thunderbolt / USB 4',4) v
  ON v.slug = p.slug
WHERE NOT EXISTS (SELECT 1 FROM product_specs x WHERE x.product_id = p.id);

INSERT INTO product_finishes (product_id, name, color_hex, sort_order)
SELECT p.id, v.k, v.val, v.n FROM products p
JOIN (SELECT 'dji-mini-4-pro' slug, 'Arctic White' k, '#e8eaec' val, 1 n
      UNION ALL SELECT 'sony-a7c-ii','Silver','#c9c9c7',1
      UNION ALL SELECT 'sony-a7c-ii','Black','#26262a',2
      UNION ALL SELECT 'airpods-max','Silver','#e3e4e6',1
      UNION ALL SELECT 'airpods-max','Space Grey','#59595c',2
      UNION ALL SELECT 'airpods-max','Sky Blue','#a9c6de',3
      UNION ALL SELECT 'watch-ultra','Natural Titanium','#c9c2b4',1
      UNION ALL SELECT 'watch-ultra','Black Titanium','#2b2b2d',2
      UNION ALL SELECT 'macbook-air-m3','Midnight','#2e3641',1
      UNION ALL SELECT 'macbook-air-m3','Starlight','#e3d9c8',2
      UNION ALL SELECT 'macbook-air-m3','Silver','#dfe1e3',3
      UNION ALL SELECT 'ipad-pro-13','Space Black','#2e2e30',1
      UNION ALL SELECT 'ipad-pro-13','Silver','#e2e3e5',2) v
  ON v.slug = p.slug
WHERE NOT EXISTS (SELECT 1 FROM product_finishes x WHERE x.product_id = p.id);

INSERT INTO product_variants (product_id, name, extra_price, sort_order)
SELECT p.id, v.k, v.val, v.n FROM products p
JOIN (SELECT 'dji-mini-4-pro' slug, 'Standard' k, 0 val, 1 n
      UNION ALL SELECT 'dji-mini-4-pro','Fly More Combo',35000,2
      UNION ALL SELECT 'dji-mini-4-pro','Fly More + DJI RC 2',52000,3
      UNION ALL SELECT 'sony-a7c-ii','Body only',0,1
      UNION ALL SELECT 'sony-a7c-ii','28–60mm Kit',38000,2
      UNION ALL SELECT 'airpods-max','USB-C',0,1
      UNION ALL SELECT 'watch-ultra','Alpine Loop',0,1
      UNION ALL SELECT 'watch-ultra','Ocean Band',0,2
      UNION ALL SELECT 'watch-ultra','Trail Loop',0,3
      UNION ALL SELECT 'macbook-air-m3','16GB / 256GB',0,1
      UNION ALL SELECT 'macbook-air-m3','16GB / 512GB',22000,2
      UNION ALL SELECT 'macbook-air-m3','24GB / 512GB',42000,3
      UNION ALL SELECT 'ipad-pro-13','256 GB',0,1
      UNION ALL SELECT 'ipad-pro-13','512 GB',34000,2
      UNION ALL SELECT 'ipad-pro-13','1 TB',78000,3) v
  ON v.slug = p.slug
WHERE NOT EXISTS (SELECT 1 FROM product_variants x WHERE x.product_id = p.id);

INSERT INTO serials (serial, device_label) VALUES
  ('SM-2026-001', 'DJI Mini 4 Pro · Fly More Combo'),
  ('SM-2026-002', 'Sony α7C II · 28–60mm Kit'),
  ('SM-2026-003', 'Apple Watch Ultra 2 · 49mm')
ON DUPLICATE KEY UPDATE serial = serial;

INSERT INTO site_settings (setting_key, setting_value) VALUES
  ('sale', '{"active":true,"label":{"en":"Sale live","bn":"সেল চলছে"},"offers":[{"en":"Special sale prices on selected premium gadgets","bn":"নির্বাচিত প্রিমিয়াম গ্যাজেটে সেলের বিশেষ দাম"},{"en":"Cash on Delivery — only ৳200–৳500 advance","bn":"ক্যাশ অন ডেলিভারি — মাত্র ৳২০০–৳৫০০ অগ্রিম"}],"endsAt":null}'),
  ('payments', '{"bkash_send":"01XXXXXXXXX","bkash_payment":"01XXXXXXXXX","nagad":"01XXXXXXXXX","bank":"XXXX XXXX XXXX XXXX"}')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

-- ------------------------------------------------------------
-- Trash: anything deleted in the admin panel (product, category,
-- order, customer, admin user, serial) waits here at most 24
-- hours as a full snapshot, then is permanently deleted (product
-- photo files too) automatically on the next site visit.
-- api.php also creates this table on its own when missing, so an
-- already-imported database needs no re-import.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS trash_items (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_type  VARCHAR(20) NOT NULL,
  item_id    BIGINT UNSIGNED NULL,
  label      VARCHAR(255) NOT NULL,
  payload    LONGTEXT NOT NULL,
  deleted_by VARCHAR(120) NULL,
  deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_trash_expires (expires_at),
  KEY idx_trash_type (item_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Admin login history: one row per admin-panel login — who,
-- when, from which IP/device, last activity, and when/how the
-- session ended (manual logout, or auto logout after 15 minutes
-- without activity). Powers Admin → Reports → Admin login
-- report (session duration per admin user). api.php also
-- creates this table on its own when missing, so an
-- already-imported database needs no re-import.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_login_logs (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_user_id    BIGINT UNSIGNED NULL,
  admin_name       VARCHAR(120) NOT NULL,
  username         VARCHAR(60)  NOT NULL,
  role             VARCHAR(20)  NOT NULL DEFAULT 'admin',
  ip_address       VARCHAR(45)  NULL,
  user_agent       VARCHAR(255) NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_activity_at DATETIME NULL,
  logout_at        DATETIME NULL,
  logout_reason    VARCHAR(20) NULL,
  PRIMARY KEY (id),
  KEY idx_admin_login_created (created_at),
  KEY idx_admin_login_user (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Mail log: every automated mail attempt (customer OTP, admin
-- test mail) from the no-reply address noreply@sheikmart.cu.ma
-- — to, from, sent / failed / blocked, method (smtp / php_mail)
-- and the server's own error detail. Powers Admin → Email &
-- OTP, so the owner can see whether a mail really went out
-- successfully. The OTP code itself is never stored; rows older
-- than 90 days are pruned by api.php. api.php also creates this
-- table on its own when missing, so an already-imported
-- database needs no re-import.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mail_logs (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  kind       VARCHAR(20)  NOT NULL DEFAULT 'otp',
  to_email   VARCHAR(190) NOT NULL,
  from_email VARCHAR(190) NOT NULL,
  subject    VARCHAR(255) NOT NULL DEFAULT '',
  status     VARCHAR(20)  NOT NULL,
  method     VARCHAR(20)  NOT NULL DEFAULT 'php_mail',
  detail     VARCHAR(500) NULL,
  ip_address VARCHAR(45)  NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_mail_logs_created (created_at),
  KEY idx_mail_logs_to (to_email, kind, id),
  KEY idx_mail_logs_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- OTP send rate-limit log: at most 5 OTP emails an hour to one
-- address and 30 an hour from one IP, so the mailer cannot be
-- used as a spam relay. api.php also creates this table on its
-- own when missing.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_otp_sends (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email      VARCHAR(190) NOT NULL,
  ip_address VARCHAR(45)  NOT NULL,
  sent_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_sends_email (email, sent_at),
  KEY idx_otp_sends_ip (ip_address, sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
