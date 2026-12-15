# SheikMart — Database ও PHP Backend Setup Guide

এই folder-এ পুরো backend তৈরি আছে:

| File | কাজ |
|---|---|
| `sheikmart_database.sql` | MySQL database — সব table + sample data |
| `config.php` | Database-এর নাম / user / password বসানোর জায়গা |
| `api.php` | PHP API — products, categories, site edit, admin users, orders, ছবি upload + compress |
| `uploads/products/` | Admin-এর upload করা compressed product ছবি এখানে জমা হবে |

## ধাপে ধাপে setup (GoogieHost / DirectAdmin)

1. **Database তৈরি করুন**
   Hosting panel → **MySQL Management** → *Create new Database*।
   Database-এর নাম, username আর শক্ত password দিন। তৈরি হলে
   পুরো নামগুলো note করে রাখুন (সাধারণত `username_dbname` আকারে হয়)।

2. **SQL import করুন**
   Panel থেকে **phpMyAdmin** খুলুন → বামে নতুন database-টা select করুন →
   উপরে **Import** tab → `sheikmart_database.sql` file-টা choose করে **Go**।
   12টা table তৈরি হবে: `admin_users`, `categories`, `products`,
   `product_images`, `product_specs`, `product_finishes`,
   `product_variants`, `customers`, `orders`, `order_items`,
   `site_settings`, `serials` — sample category ও 6টা product-সহ।

3. **config.php-তে তথ্য বসান**
   Server-এ `public_html/assets/backend/config.php` খুলে
   `CHANGE_ME_...` জায়গাগুলোতে আসল database নাম / user / password বসান।
   ⚠️ আসল password GitHub-এ push করবেন না — শুধু server-এর file-এ রাখুন।

4. **Uploads folder-এর permission**
   `assets/backend/uploads/products/` folder-এর permission **755** রাখুন,
   যাতে PHP ছবি save করতে পারে।

5. **পরীক্ষা করুন**
   Browser-এ খুলুন:
   `https://sheikmart.cu.ma/assets/backend/api.php?action=health`
   উত্তর আসার কথা: `{"ok":true,"service":"SheikMart API","database":"connected"}`
   Admin panel-এর **Settings → Database & PHP backend** থেকেও
   "ব্যাকএন্ড সংযোগ পরীক্ষা করুন" বাটনে একই পরীক্ষা করা যায়।

6. **নিজের admin login তৈরি করুন**
   কোনো default password নেই। Database import-এর পর প্রথমবার
   `/admin`-এ গেলে নিজের নাম, ইউজারনেম আর পাসওয়ার্ড দিয়ে
   সুপার অ্যাডমিন অ্যাকাউন্ট তৈরি করতে বলবে। তারপর **Admin Users**
   থেকে যাদের দরকার তাদের আলাদা নামে admin user তৈরি করে দিন।

## ছবি compress (hosting storage বাঁচাতে)

Product-এর ছবি upload দিলে দুই জায়গাতেই compress হয়:

- **Browser-এ (admin panel):** ছবি save হওয়ার আগেই resize
  (সর্বোচ্চ 1200px) + WebP করে ~180 KB-এর মধ্যে নামিয়ে আনে।
  Panel-এ দেখায়: *আসল 4.2 MB → 164 KB · 96% সাশ্রয়*।
- **Server-এ (`api.php`):** PHP GD দিয়ে একই কাজ আবার করে
  `uploads/products/`-এ save করে — বড় ছবি সরাসরি এলেও
  storage ভরবে না। সীমা বদলাতে `config.php`-তে
  `image_max_dim` ও `image_target_kb` বদলান।

## API সংক্ষেপে

```
GET  api.php?action=health
GET  api.php?action=products | categories | site
GET  api.php?action=verify_serial&serial=SM-2026-001
POST api.php?action=order_create        (customer order + TrxID)
POST api.php?action=setup               প্রথম সুপার অ্যাডমিন তৈরি (শুধু admin_users খালি থাকলে)
POST api.php?action=login               {username, password}
POST api.php?action=upload_image        (photo, compressed server-side)
POST api.php?action=product_save | product_delete
POST api.php?action=category_save | category_delete
POST api.php?action=site_save           {key: site_texts|sale|payments|logo, value}
GET  api.php?action=admin_users | orders | customers
POST api.php?action=admin_user_save | admin_user_delete
POST api.php?action=order_update        (TrxID verify / confirm / deliver)
```

Admin API-তে session login + CSRF token লাগে; password
`password_hash()` দিয়ে hash করে রাখা হয়, কখনো plain text-এ নয়।

## এখন panel কীভাবে চলছে

Backend connect না হওয়া পর্যন্ত admin panel demo mode-এ চলে —
সব edit এই browser-এ save হয়ে storefront-এ সঙ্গে সঙ্গে দেখা যায়।
Database setup শেষ হলে একই panel-এর data server থেকে আসবে,
তখন সব visitor-এর জন্য live হবে।
