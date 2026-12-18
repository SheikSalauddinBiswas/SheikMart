# SheikMart — Database ও PHP Backend Setup Guide

এই folder-এ পুরো backend তৈরি আছে:

| File | কাজ |
|---|---|
| `sheikmart_database.sql` | MySQL database — সব table + sample data |
| `config.php` | Database-এর নাম / user / password বসানোর জায়গা |
| `api.php` | PHP API — products, categories, site edit, admin users, orders, ছবি upload + compress |
| `uploads/products/` | Admin-এর upload করা compressed product ছবি এখানে জমা হবে |
| `uploads/avatars/` | Customer-এর dashboard থেকে দেওয়া profile ছবি (compressed) এখানে জমা হবে |

## ধাপে ধাপে setup (GoogieHost / DirectAdmin)

1. **Database তৈরি করুন**
   Hosting panel → **MySQL Management** → *Create new Database*।
   Database-এর নাম, username আর শক্ত password দিন। তৈরি হলে
   পুরো নামগুলো note করে রাখুন (সাধারণত `username_dbname` আকারে হয়)।

2. **SQL import করুন**
   Panel থেকে **phpMyAdmin** খুলুন → বামে নতুন database-টা select করুন →
   উপরে **Import** tab → `sheikmart_database.sql` file-টা choose করে **Go**।
   17টা table তৈরি হবে: `admin_users`, `categories`, `products`,
   `product_images`, `product_specs`, `product_finishes`,
   `product_variants`, `customers`, `orders`, `order_items`,
   `customer_addresses`, `site_settings`, `serials`, `trash_items`,
   `admin_login_logs`, `mail_logs`, `customer_otp_sends`
   — sample category ও 6টা product-সহ। (`trash_items`,
   `admin_login_logs`, `mail_logs`, `customer_otp_sends` আর
   `customer_addresses` api.php নিজেও তৈরি করে নেয়, তাই আগের
   import করা database-এ আবার import লাগবে না।)

3. **config.php-তে তথ্য বসান**
   Server-এ `public_html/assets/backend/config.php` খুলে
   `CHANGE_ME_...` জায়গাগুলোতে আসল database নাম / user / password বসান।
   ⚠️ আসল password GitHub-এ push করবেন না — শুধু server-এর file-এ রাখুন।

4. **Uploads folder-এর permission**
   `assets/backend/uploads/products/` আর `assets/backend/uploads/avatars/`
   folder-এর permission **755** রাখুন, যাতে PHP ছবি save করতে পারে।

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
   একবার তৈরি হয়ে গেলে setup **চিরতরে lock** হয়ে যায় — পরে
   আর কখনো নতুন করে admin account তৈরি করতে বলবে না, শুধু
   login চাইবে। সব admin login হারিয়ে গেলে (lockout) hosting
   panel-এর phpMyAdmin থেকে `site_settings` table-এর
   `admin_setup_done` row মুছে দিলেই আবার setup খুলবে — এটা
   শুধু hosting access থাকলেই সম্ভব, বাইরের কেউ পারবে না।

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
POST api.php?action=setup               প্রথম সুপার অ্যাডমিন তৈরি (শুধু setup claim হওয়ার আগে; পরে চিরতরে lock)
POST api.php?action=login               {username, password}
POST api.php?action=upload_image        (photo, compressed server-side)
POST api.php?action=product_save | product_delete
POST api.php?action=category_save | category_delete
POST api.php?action=site_save           {key: site_texts|sale|payments|logo, value}
GET  api.php?action=admin_users | orders | customers
POST api.php?action=admin_user_save | admin_user_delete
POST api.php?action=order_update        (TrxID verify / confirm / deliver)
POST api.php?action=order_delete | customer_delete
POST api.php?action=customer_register   {name, phone, email, password} — pending account + email-এ OTP
POST api.php?action=customer_verify_otp {phone, password, otp} — OTP দিলে account active + login
POST api.php?action=customer_resend_otp {phone, password}
POST api.php?action=customer_login      {phone, password} — pending হলে code=otp_pending
POST api.php?action=customer_profile_update {name} — dashboard: নিজের তথ্য বদলানো (login করা customer)
POST api.php?action=customer_change_password {current_password, new_password}
POST api.php?action=customer_avatar_upload (নিজের ছবি, compressed → uploads/avatars)
POST api.php?action=customer_avatar_remove
POST api.php?action=customer_address_save {id?, label, name, phone, address, area, is_default} — অ্যাড্রেস বুক
POST api.php?action=customer_address_delete | customer_address_default {id}
GET  api.php?action=serials             (admin)
POST api.php?action=serials_save | change_password
GET  api.php?action=trash_list          (১ দিনের trash)
POST api.php?action=trash_restore | trash_purge | trash_empty
GET  api.php?action=admin_login_logs    (কে কখন login করেছে, কতক্ষণ ছিল — super/admin)
GET  api.php?action=mail_logs           (OTP/test mail log: sent/failed/blocked — super/admin)
POST api.php?action=mail_test           {email} no-reply থেকে test mail, সঙ্গে সঙ্গে ফলাফল
POST api.php?action=admin_heartbeat     (panel activity ping; ১৫ মিনিট inactive হলে auto logout)
```

Admin Panel → **Reports** থেকে Excel (.xls) download করা যায়:
Sales report (date-wise), Product report (inventory), User report
আর Admin login report (login time, session duration, IP/device)।
কোনো admin user একটানা ১৫ মিনিট inactive থাকলে তাকে automatic
log out করে দেওয়া হয়।

Admin API-তে session login + CSRF token লাগে; password
`password_hash()` দিয়ে hash করে রাখা হয়, কখনো plain text-এ নয়।

## Customer account + email OTP

Customer sign-up: **নাম + মোবাইল নম্বর + email + password**।
Sign-up করলেই account **pending** অবস্থায় তৈরি হয় আর site-এর
নিজের mail থেকে customer-এর email-এ **৬ সংখ্যার OTP** যায়
(১০ মিনিট valid)। OTP না দেওয়া পর্যন্ত account pending-ই থাকে —
login করতে গেলেও OTP চাইবে। OTP ঠিকমতো দিলেই account **active**
হয়ে login হয়ে যায়। Admin → Users-এ pending/active দেখা যায়।

OTP mail সবসময় **no-reply** ঠিকানা `noreply@sheikmart.cu.ma`
থেকে যাবে — Reply-To-ও একই no-reply ঠিকানা, আর mail-এর
ভেতরে লেখা থাকবে "reply করবেন না", তাই customer OTP mail-এর
reply করতে পারবে না।

**Mail সত্যিই send হয়েছে কিনা কীভাবে বুঝবেন:** Admin panel-এ
**Email & OTP** নামে আলাদা section আছে। প্রতিটি OTP/test mail-এর
চেষ্টা সেখানে **সফলভাবে পাঠানো হয়েছে / ব্যর্থ / blocked** হিসেবে
record থাকে, provider-এর নিজের কারণসহ (কাকে, কখন, কোন ঠিকানা
থেকে, Brevo নাকি SMTP নাকি PHP mail)। Pending customer-এর
ক্ষেত্রে Admin → Users-এও তার নামের নিচে শেষ OTP mail-এর অবস্থা
দেখা যাবে। ওই section থেকে নিজের email-এ **test mail** পাঠিয়েও
সঙ্গে সঙ্গে দেখা যায় accept হয়েছে কিনা।

**আপাতত Brevo দিয়ে OTP mail (hosting mail বন্ধ থাকায়):**
Hosting-এর outgoing mail বন্ধ (সব SMTP port-এ Connection refused,
PHP `mail()`-ও false) বলে আপাতত OTP/test mail third-party
**Brevo** (brevo.com) দিয়ে যাবে — HTTPS API দিয়ে, তাই hosting-এর
বন্ধ mail port এতে বাধা দেবে না। কোন provider mail পাঠাবে সেটা
server-এর `config.php`-তে একটাই switch: `'mail_provider' =>
'brevo'` (আপাতত) অথবা `'hosting'` (নিজের mail)। একবারের setup:

1. app.brevo.com → **Settings → Senders, Domains & Dedicated
   IPs → Senders → Add a sender** — নাম `SheikMart`, email
   `noreply@sheikmart.cu.ma` দিন। Brevo ওই mailbox-এ একটা
   confirmation link পাঠাবে — hosting panel থেকে webmail-এ
   (E-mail Accounts → webmail) ঢুকে link-টায় click করুন।
   এতে **DNS বদলানোর দরকার নেই**। Sender verified না হওয়া
   পর্যন্ত `noreply@sheikmart.cu.ma` থেকে mail পাঠাতে Brevo
   refuse করবে (log-এ কারণটা দেখা যাবে)।
2. app.brevo.com → **Settings → SMTP & API → API Keys →
   Generate a new API key** — key তৈরি করুন (`xkeysib-` দিয়ে
   শুরু; key শুধু একবারই দেখায়, সঙ্গে সঙ্গে copy করুন)।
   Server-এর `config.php`-তে বসান: `'mail_provider' =>
   'brevo'`, `'brevo_api_key' => 'xkeysib-...'` আর
   `'brevo_from' => ''` (খালি মানেই
   `noreply@sheikmart.cu.ma` থেকে যাবে)। ⚠️ API key শুধু
   server-এর file-এই থাকবে, GitHub-এ নয়। Key বসানোর আগে
   code upload হলেও কিছু বদলাবে না — key খালি থাকলে mail
   আগের hosting পথেই যাবে, আর Admin → Email & OTP-তে "key
   বসানো হয়নি" লেখা দেখা যাবে।
3. Admin → **Email & OTP** থেকে নিজের Gmail-এ test mail পাঠান —
   "সফলভাবে পাঠানো হয়েছে" আর log-এ **Brevo** দেখালে OTP mail-ও
   একই পথে customer-দের কাছে যাবে। (Sender verify হওয়ার আগে
   তাড়াতাড়ি পরীক্ষার জন্য `brevo_from`-এ অন্য verified sender,
   যেমন নিজের Gmail, বসানো যায় — কিন্তু no-reply sender
   verified হলেই `brevo_from` আবার খালি করে দিন, যাতে
   customer-রা no-reply ঠিকানাই দেখে। Brevo free plan-এ দিনে
   ৩০০টা মেইল পাঠানো যায় — OTP-র জন্য যথেষ্ট; limit শেষ হলে
   log-এ কারণসহ failed দেখাবে।)
4. (ইচ্ছা হলে, পরে) Inbox-এ পৌঁছানো আরও নিশ্চিত করতে
   Brevo-তে domain authenticate করা যায়: **Settings →
   Senders, Domains & Dedicated IPs → Domains**-এ
   `sheikmart.cu.ma` যোগ করে Brevo যে DKIM/DMARC DNS
   record-গুলো দেখাবে সেগুলো hosting DNS-এ বসান। ⚠️ আগের
   hosting mail record (MX/SPF/DKIM) **মুছবেন না** — দুটো
   setup একসাথে থাকবে, তাই পরে hosting mail-এ ফেরা পরিষ্কার
   থাকবে।

**Hosting mail-এ ফিরে যাওয়া:** GoogieHost outgoing mail চালু করে
দিলে server-এর `config.php`-তে শুধু `'mail_provider' =>
'hosting'` করে দিন — OTP mail আবার নিজের SMTP/PHP mail পথে যাবে,
Brevo key file-এ থেকে গেলেও সেটা আর ব্যবহার হবে না। তারপর
Admin → Email & OTP থেকে test mail পাঠিয়ে যাচাই করুন।

**Hosting mail setup / mail না এলে check (একবারের কাজ):**

1. Hosting panel-এ (DirectAdmin → **E-mail Accounts**)
   `noreply@sheikmart.cu.ma` mailbox-টা তৈরি করুন, শক্ত
   password দিয়ে। যে ঠিকানা নেই সেখান থেকে PHP mail প্রায়ই
   পাঠাতে refuse করে, আর Gmail unauthenticated mail ফেলে দেয়।
2. Server-এর `config.php`-তে ওই mailbox-এর SMTP login বসান:
   `smtp_host` = `mail.sheikmart.cu.ma`, `smtp_port` = 587,
   `smtp_secure` = `tls`, `smtp_user` =
   `noreply@sheikmart.cu.ma`, `smtp_pass` = mailbox-এর
   password। (Password শুধু server-এর file-এই থাকবে, GitHub-এ
   নয়।) SMTP বসানো না থাকলে PHP `mail()` দিয়ে যাবে — অনেক
   hosting সেটা block করে। Configured route refuse করলে
   (যেমন ভেতর থেকে `mail.sheikmart.cu.ma:587`-তে Connection
   refused) site নিজে নিজে localhost:587, localhost:465 (SSL),
   mail host:465 (SSL), localhost:25 — এই route-গুলো একে একে
   চেষ্টা করে, শেষে PHP mail(); কোন route-এ mail গেছে সেটা
   Admin → Email & OTP log-এ লেখা থাকে।
3. DirectAdmin-এ domain-এর **SPF** আর **DKIM** চালু করুন —
   না হলে Gmail mail spam-এ ফেলতে পারে।
4. Admin → **Email & OTP** থেকে নিজের Gmail-এ test mail
   পাঠিয়ে দেখুন "সফলভাবে পাঠানো হয়েছে" আসে কিনা, আর mail-টা
   inbox/spam-এ পৌঁছায় কিনা।

আগের (email ছাড়া) account আর guest order আগের মতোই চলবে।

## এখন panel কীভাবে চলছে

Frontend database-এর সাথে connected: site খুললেই
`assets/js/data/api.js` backend আছে কিনা দেখে। Database connect
থাকলে (live mode) products, categories, sale, site texts, logo,
payment number, serial, admin login, customer account আর order —
সবই MySQL থেকে আসে এবং MySQL-এই save হয়। তাই PC থেকে edit
করলে মোবাইলেও দেখা যায়, আর customer যেকোনো device থেকে
register/login করতে পারে। Backend না থাকলে (preview) panel
demo mode-এ চলে — edit শুধু এই browser-এ থাকে।

আগে browser-এ করা edit/account/order থাকলে সেগুলো মুছে যায় না:
Admin → Settings → Database-এ "এই ব্রাউজারে পাওয়া এডিট" থেকে
এক click-এ database-এ upload করা যায়।


## সবকিছু database-এ — browser-এ কিছুই save হয় না

Live site-এ (backend উত্তর দিলে) products, categories, sale, site
edit, payment numbers, serials, admin login, customer account, order
— সবই MySQL database-এ save হয়। Browser-এ (localStorage) কিছুই
রাখা হয় না, session key-ও না। Database down থাকলে site browser-এ
save না করে error দেখাবে — চুপচাপ local save হবে না।

## Trash (১ দিন)

Admin panel-এ কিছু delete করলে (product, category, order, user,
admin user, serial) সেটা **Admin → Trash**-এ যাবে, সর্বোচ্চ **১ দিন**
থাকবে — product-এর ছবিসহ। ১ দিনের মধ্যে **Restore** করে ফিরিয়ে
আনা যাবে। ১ দিন পার হলে পরের site visit-এই database থেকে ছবিসহ
permanently delete হয়ে যাবে। চাইলে Trash থেকে আগেই
"Delete forever" বা "Empty trash" করা যায়।

## Order-এর দাম ও stock

Order-এর দাম browser থেকে নেওয়া হয় না — server database-এর আসল
দাম (regular/sale + variant extra) দিয়ে হিসাব করে, আর stock থেকে
কমিয়ে দেয়। Stock-এর বেশি order করা যাবে না; order cancel করলে
stock ফিরে আসে।
