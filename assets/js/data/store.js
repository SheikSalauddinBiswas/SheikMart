"use strict";
/* SheikMart — phone helpers, persistence, formatting.
   When the PHP/MySQL backend answers (live hosting), the database
   is the ONLY place anything is saved — products, categories,
   sale, site texts, payment numbers, serials, admin logins,
   customer accounts, orders and the trash all live in MySQL via
   assets/js/data/api.js, and nothing is written to this browser.
   The localStorage store below exists solely for the demo
   preview, when no backend answers at all. */
/* Mobile number is the account key. Accept 01XXXXXXXXX, +8801… or 8801… */
function normalizePhone(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("880")) d = d.slice(3);
  return d;
}
function validPhone(v) { return /^01[3-9]\d{8}$/.test(normalizePhone(v)); }
/* Sign-up email: the OTP goes here, and the account stays
   pending until that OTP is entered. */
function validEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
}
function maskEmail(v) {
  const email = String(v || "").trim().toLowerCase();
  const at = email.indexOf("@");
  if (at < 1) return email;
  const local = email.slice(0, at);
  return local[0] + "*".repeat(Math.max(2, local.length - 1)) +
    email.slice(at);
}
/* Browser persistence — DEMO ONLY (no backend answering).
   In live mode none of these keys are written: accounts, orders,
   catalogue and sessions all live on the server. */
const DEMO_KEYS = { accounts:"sheikmart_demo_accounts_v1",
                    orders:"sheikmart_demo_orders_v1",
                    session:"sheikmart_demo_session_v1" };
function loadDemo(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return value == null ? fallback : value;
  } catch (e) { return fallback; }
}
function saveDemo(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { return false; }
}
function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "SM";
  return parts.slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

const taka = n => "৳" + n.toLocaleString("en-IN");

/* ---------------- three prices ----------------
   Every product carries up to three prices (Admin → Products):
     price         regular price — shown struck through whenever a
                   lower price applies
     discountPrice the everyday selling price: what visitors
                   normally see and pay (blank = regular price)
     salePrice     the extra-low price while a sale is live
                   (blank = not on sale)
   e.g. regular ৳3,000, discount ৳2,900, sale ৳2,850 — normally
   the shop shows ৳2,900 with ৳3,000 struck through, and the
   moment a sale is switched on the price drops to ৳2,850
   everywhere (home, slider, search, sale page). pricedProduct() returns the copy
   the storefront renders / adds to the bag: `price` becomes the
   amount actually charged, `wasPrice` keeps the regular price for
   the strikethrough, `priceKind` says which tier applied. */
function discountPriceOf(p) {
  return p.discountPrice && p.discountPrice > 0 && p.discountPrice < p.price
    ? p.discountPrice : null;
}
function normalPriceOf(p) { return discountPriceOf(p) || p.price; }
function salePriceOf(p) {
  return p.salePrice && p.salePrice > 0 && p.salePrice < normalPriceOf(p)
    ? p.salePrice : null;
}
function pricedProduct(p, saleContext) {
  const sale = saleContext ? salePriceOf(p) : null;
  const effective = sale || normalPriceOf(p);
  const out = { ...p, price: effective,
                priceKind: sale ? "sale"
                  : discountPriceOf(p) ? "discount" : "regular" };
  if (effective < p.price) out.wasPrice = p.price;
  else delete out.wasPrice;
  return out;
}

/* Pristine sample data + default texts, captured before any saved
   overrides are applied. api.js uses these to fill presentation
   details the database seed never stored, and to reset the site
   texts before applying the ones saved in the database. */
const PRISTINE_PRODUCTS = JSON.parse(JSON.stringify(PRODUCTS));
const STR_DEFAULTS = { en: {}, bn: {} };
["en", "bn"].forEach(lang => {
  Object.keys(STR[lang]).forEach(k => {
    if (typeof STR[lang][k] !== "function") {
      STR_DEFAULTS[lang][k] = JSON.parse(JSON.stringify(STR[lang][k]));
    }
  });
});
function smLive() {
  return typeof SM_API !== "undefined" && SM_API.mode === "live";
}
/* The real shop domain. There the database is the ONLY source of
   products, categories, sale, serials and payment numbers — the
   sample/demo catalogue in catalog.js must never render there,
   not even while the database is still loading or unreachable. */
function smIsLiveHost() {
  const host = String(window.location.hostname || "").toLowerCase();
  return host === "sheikmart.cu.ma" || host.endsWith(".sheikmart.cu.ma");
}
/* Remove every trace of the sample/demo catalogue from the page
   globals: no sample products or categories, no sample sale, no
   sample serials, no placeholder payment numbers, no site texts
   or logo an old browser copy saved. Runs before first paint on
   the live domain, and again the moment any other host turns out
   to have the real backend. The database state then fills these
   in; until it arrives the shop honestly shows an empty
   collection instead of the old demo. */
function smPurgeSampleData() {
  PRODUCTS.length = 0;
  CATEGORIES.length = 0;
  SALE.active = false;
  SALE.offers = [];
  SALE.endsAt = null;
  Object.keys(SAMPLE_SERIALS).forEach(k => delete SAMPLE_SERIALS[k]);
  Object.keys(PAYMENT_CONFIG).forEach(k => { PAYMENT_CONFIG[k].number = ""; });
  SITE_ASSETS.logo = "";
  SITE_ASSETS.logoFull = "";
  ["en", "bn"].forEach(lang => {
    Object.keys(STR_DEFAULTS[lang]).forEach(k => {
      STR[lang][k] = JSON.parse(JSON.stringify(STR_DEFAULTS[lang][k]));
    });
  });
  syncCats();
}

/* ---------------- admin panel ----------------
   The admin panel lives at /admin (or #admin) — deliberately no
   button anywhere on the storefront links to it.
   - Admin Users: several people can hold an admin login (name,
     username, password, role: super / admin / editor). There is
     no shipped default password: the first visit to /admin asks
     the owner to create their own super-admin login, and more
     users are added in Admin → Admin Users.
   - Site Edit: every storefront text (EN + বাংলা), the logo,
     categories, products, sale and payment numbers are editable
     from the panel. In live mode every save goes to the MySQL
     database through api.js (so all devices see it); in demo mode
     it is kept as overrides in this browser. */
const ADMIN_KEYS = { cred: "sheikmart_admin_cred_v1",
                     users: "sheikmart_admin_users_v1",
                     session: "sheikmart_admin_session_v1",
                     catalog: "sheikmart_admin_catalog_v1" };

/* ---- admin users (multiple logins, roles) ---- */
function adminUsers() {
  const saved = loadDemo(ADMIN_KEYS.users, null);
  if (Array.isArray(saved) && saved.length) return saved;
  /* migrate a credential the owner set in the older panel version */
  const legacy = loadDemo(ADMIN_KEYS.cred, null);
  if (legacy && legacy.user && legacy.pass) {
    return [{ id: "adm-1", name: "Main Admin", user: legacy.user,
              pass: legacy.pass, role: "super", active: true,
              createdAt: null, lastLoginAt: null }];
  }
  return []; /* no admin yet — first visit shows the setup form */
}
function hasAdminUsers() {
  if (smLive()) return !SM_API.setupRequired;
  /* Boot still deciding live vs demo: show the normal login form,
     never the first-run setup form and never a demo hint. */
  if (typeof SM_API === "undefined" || SM_API.mode !== "demo") return true;
  return adminUsers().length > 0;
}
/* First-run setup: the owner creates their own super-admin login.
   No default username or password ships with the site. */
async function createFirstAdmin(name, username, password) {
  if (typeof SM_API !== "undefined" && SM_API.mode === "unknown") {
    await smWaitBoot();
    if (SM_API.mode === "unknown") {
      return { error: "সংযোগে সমস্যা — আবার চেষ্টা করুন। / Connection problem — try again." };
    }
  }
  if (smLive()) {
    try { await smAdminSetup(name, String(username || "").trim(), password); return { ok: true }; }
    catch (e) {
      /* 409 = setup was already claimed (the form was stale).
         Flip to the login form instead of asking to create again. */
      if (e.status === 409) SM_API.setupRequired = false;
      return { error: e.message, setupDone: e.status === 409 };
    }
  }
  if (hasAdminUsers()) return { error: null };
  const user = { id: "adm-" + Date.now().toString(36),
                 name: String(name || "").trim() || "Main Admin",
                 user: String(username || "").trim(), pass: password,
                 role: "super", active: true,
                 createdAt: new Date().toISOString(),
                 lastLoginAt: new Date().toISOString() };
  if (!user.user || !password || password.length < 4) return { error: null };
  saveAdminUsers([user]);
  saveDemo(ADMIN_KEYS.session, user.user);
  recordDemoAdminLogin(user);
  return { ok: true };
}
function saveAdminUsers(list) { saveDemo(ADMIN_KEYS.users, list); }

/* ---- admin login history (Admin → Reports → Admin login report) ----
   Live mode: every login is a row of admin_login_logs in MySQL
   (api.php), with last-activity and logout time, so the owner can
   see who logged in when and how long each session lasted.
   Demo mode mirrors the same shape in this browser. */
const ADMIN_LOGIN_LOG_KEY = "sheikmart_demo_admin_login_logs_v1";
const ADMIN_LOGIN_LOG_ID_KEY = "sheikmart_demo_admin_login_log_id_v1";
function demoAdminLoginLogs() {
  const list = loadDemo(ADMIN_LOGIN_LOG_KEY, []);
  return Array.isArray(list) ? list : [];
}
function recordDemoAdminLogin(user) {
  if (smLive() || !user) return;
  const now = new Date().toISOString();
  const entry = {
    id: "log-" + Date.now().toString(36),
    name: user.name, username: user.user, role: user.role,
    ip: "", device: (navigator.userAgent || "").slice(0, 255),
    createdAt: now, lastActivityAt: now,
    logoutAt: null, logoutReason: null
  };
  saveDemo(ADMIN_LOGIN_LOG_KEY, [entry].concat(demoAdminLoginLogs()).slice(0, 500));
  saveDemo(ADMIN_LOGIN_LOG_ID_KEY, entry.id);
}
function touchDemoAdminLogin() {
  if (smLive()) return;
  const id = loadDemo(ADMIN_LOGIN_LOG_ID_KEY, "");
  if (!id) return;
  const list = demoAdminLoginLogs();
  const entry = list.find(l => l.id === id && !l.logoutAt);
  if (!entry) return;
  entry.lastActivityAt = new Date().toISOString();
  saveDemo(ADMIN_LOGIN_LOG_KEY, list);
}
/* reason: "manual" (Log out button) or "idle" (15 minutes with no
   activity — the session then ends at the last activity, so the
   idle quarter-hour is not counted as time in the panel). */
function closeDemoAdminLogin(reason) {
  if (smLive()) return;
  const id = loadDemo(ADMIN_LOGIN_LOG_ID_KEY, "");
  if (id) {
    const list = demoAdminLoginLogs();
    const entry = list.find(l => l.id === id && !l.logoutAt);
    if (entry) {
      entry.logoutReason = reason || "manual";
      entry.logoutAt = reason === "idle"
        ? (entry.lastActivityAt || entry.createdAt)
        : new Date().toISOString();
      saveDemo(ADMIN_LOGIN_LOG_KEY, list);
    }
  }
  saveDemo(ADMIN_LOGIN_LOG_ID_KEY, "");
}
function currentAdmin() {
  if (smLive()) return smCurrentAdmin();
  /* Never trust an old browser-saved admin session before boot
     has confirmed this is really the demo preview. */
  if (typeof SM_API === "undefined" || SM_API.mode !== "demo") return null;
  const sessionUser = loadDemo(ADMIN_KEYS.session, "");
  if (!sessionUser) return null;
  return adminUsers().find(u => u.user === sessionUser && u.active) || null;
}
function adminLoggedIn() { return !!currentAdmin(); }
function setAdminSession(on, username, reason) {
  if (smLive()) {
    if (!on) return smAdminLogout(reason);
    return Promise.resolve();
  }
  if (!on) closeDemoAdminLogin(reason);
  saveDemo(ADMIN_KEYS.session, on ? (username || (currentAdmin() || {}).user || "") : "");
}
/* {ok:true} on success (session started), {error} otherwise.
   Live mode checks the hashed password in the database. */
async function adminLogin(username, password) {
  /* No boot gate: while the catalogue is still loading, the
     login request itself settles live-vs-demo (see smLoginFetch
     in api.js). Waiting for the catalogue first is what showed
     "connection problem" at login whenever the backend was slow
     pulling products, even with the database answering fine. */
  if (typeof SM_API === "undefined" || SM_API.mode !== "demo") {
    try {
      await smAdminLogin(String(username || "").trim(), password);
      return { ok: true };
    } catch (e) {
      if (!(e.nonJson && !smIsLiveHost())) {
        /* Slow/down backend, in words the owner reads — not the
           raw English fetch error. */
        if (e.isNetworkError || e.status >= 500) {
          return { error: "ডেটাবেসে পৌঁছানো যাচ্ছে না — একটু পরে আবার চেষ্টা করুন। / Could not reach the database — please try again in a moment." };
        }
        return { error: e.message };
      }
      /* No PHP backend on this host at all (preview): demo login. */
      SM_API.mode = "demo";
      smBootUpdated();
    }
  }
  const list = adminUsers();
  const found = list.find(u => u.user === String(username || "").trim()
    && u.pass === password && u.active);
  if (!found) return { error: null };
  found.lastLoginAt = new Date().toISOString();
  saveAdminUsers(list);
  saveDemo(ADMIN_KEYS.session, found.user);
  recordDemoAdminLogin(found);
  return { ok: true };
}
/* Back-compat helpers (Settings → change my login). */
function adminCred() {
  if (smLive()) {
    const me = currentAdmin();
    return me ? { user: me.user, pass: "" } : { user: "", pass: "" };
  }
  const me = currentAdmin() || adminUsers()[0];
  return me ? { user: me.user, pass: me.pass } : { user: "", pass: "" };
}
function saveAdminCred(cred) {
  const list = adminUsers();
  const me = currentAdmin();
  const target = list.find(u => me && u.id === me.id) || list[0];
  if (!target) return;
  target.user = cred.user;
  target.pass = cred.pass;
  saveAdminUsers(list);
  saveDemo(ADMIN_KEYS.session, target.user);
}
/* Which panel sections each role may open. Editors run the shop
   day-to-day (orders, products, categories, sale, and the sales /
   product reports); Site Edit, Users, Admin Users, Settings and
   the user / admin-login reports stay with admins. */
function adminCan(section) {
  const me = currentAdmin();
  if (!me) return false;
  if (me.role === "super" || me.role === "admin") return true;
  return ["dashboard", "orders", "reports", "products", "productEdit",
          "categories", "categoryEdit", "sale", "trash"].includes(section);
}

/* ---- categories ---- */
function sortedCategories() {
  return CATEGORIES.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
}
/* Rebuild the storefront filter list + category labels (EN/বাংলা)
   from the admin-managed categories. */
function syncCats() {
  const active = sortedCategories().filter(c => c.active);
  CATS.length = 0;
  CATS.push("all");
  active.forEach(c => CATS.push(c.id));
  CATEGORIES.forEach(c => {
    STR.en.cats[c.id] = c.en;
    STR.bn.cats[c.id] = c.bn || c.en;
  });
}
function catLabel(t, id) {
  if (t && t.cats && t.cats[id]) return t.cats[id];
  const c = CATEGORIES.find(x => x.id === id);
  return c ? c.en : id;
}
function slugify(text) {
  const slug = String(text || "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "cat-" + Date.now().toString(36);
}

/* ---- site-edit assets (uploaded logo) ---- */
const SITE_ASSETS = { logo: "", logoFull: "" };

/* Apply the admin's saved catalogue / categories / site texts /
   sale / payment overrides over the sample data (runs once,
   before first render). */
(function applyAdminOverrides() {
  /* Live domain: an old browser copy (demo edits, cached
     catalogue) is NEVER applied over the shop. Sample data is
     purged before first paint; only the database fills it in.
     api.js sets any unsynced edits aside for Admin → Settings →
     Database instead of showing them as the shop. */
  if (smIsLiveHost()) { smPurgeSampleData(); return; }
  const saved = loadDemo(ADMIN_KEYS.catalog, null);
  if (saved) {
    if (Array.isArray(saved.products) && saved.products.length) {
      PRODUCTS.length = 0;
      saved.products.forEach(p => PRODUCTS.push(p));
    }
    if (Array.isArray(saved.categories) && saved.categories.length) {
      CATEGORIES.length = 0;
      saved.categories.forEach(c => CATEGORIES.push(c));
    }
    if (saved.sale && typeof saved.sale === "object") Object.assign(SALE, saved.sale);
    if (saved.payments && typeof saved.payments === "object") {
      Object.keys(saved.payments).forEach(k => {
        if (PAYMENT_CONFIG[k]) PAYMENT_CONFIG[k].number = saved.payments[k];
      });
    }
    if (saved.site && typeof saved.site === "object") {
      ["en", "bn"].forEach(lang => {
        const patch = saved.site[lang];
        if (!patch || typeof patch !== "object") return;
        Object.keys(patch).forEach(k => {
          /* never overwrite the function-valued strings */
          if (typeof STR[lang][k] !== "function") STR[lang][k] = patch[k];
        });
      });
    }
    if (saved.serials && typeof saved.serials === "object") {
      Object.keys(SAMPLE_SERIALS).forEach(k => delete SAMPLE_SERIALS[k]);
      Object.assign(SAMPLE_SERIALS, saved.serials);
    }
    if (saved.assets && typeof saved.assets === "object") {
      SITE_ASSETS.logo = saved.assets.logo || "";
      SITE_ASSETS.logoFull = saved.assets.logoFull || "";
    }
  }
  syncCats();
})();
/* The site texts exactly as Site Edit last saved them (so the form
   opens with the admin's words, not the sample defaults). */
function savedSiteTexts() {
  if (smLive() && SM_API.siteTexts) return SM_API.siteTexts;
  const saved = loadDemo(ADMIN_KEYS.catalog, null);
  return saved && saved.site ? saved.site : { en: {}, bn: {} };
}
/* Write the demo catalogue in this browser (demo mode only —
   live edits go straight to the database and are never cached
   here). `source` is kept so api.js can still recognise edits
   an older version left in a browser and offer to upload them. */
function writeAdminCache(source, siteTexts) {
  const payments = {};
  Object.keys(PAYMENT_CONFIG).forEach(k => { payments[k] = PAYMENT_CONFIG[k].number; });
  const previous = loadDemo(ADMIN_KEYS.catalog, {}) || {};
  return saveDemo(ADMIN_KEYS.catalog, {
    source: source || "demo",
    products: PRODUCTS,
    categories: CATEGORIES,
    sale: { active: SALE.active, label: SALE.label, offers: SALE.offers, endsAt: SALE.endsAt },
    payments,
    site: siteTexts || previous.site || { en: {}, bn: {} },
    serials: SAMPLE_SERIALS,
    assets: { logo: SITE_ASSETS.logo, logoFull: SITE_ASSETS.logoFull }
  });
}
/* Save everything the admin controls. Live mode: queue the diff
   sync to the MySQL database (api.js) and write NOTHING to this
   browser — the edit shows on every device, and if the database
   save fails the panel says so instead of hiding a local copy.
   Demo mode: keep it in this browser. Returns false only when
   demo storage is full, so the panel can warn. */
function persistAdminCatalog(siteTexts) {
  if (typeof SM_API !== "undefined" && SM_API.mode === "unknown") return false;
  if (smLive()) {
    smQueueSync(siteTexts);
    return true;
  }
  return writeAdminCache("demo", siteTexts);
}

/* ---------------- trash (demo mirror of the database trash) ----
   Live mode: deletes go to the trash_items table in MySQL and
   are permanently deleted after 24 hours (api.php). Demo mode
   keeps the same 1-day rule in this browser so the panel behaves
   identically in the preview. */
const TRASH_KEY = "sheikmart_demo_trash_v1";
const TRASH_TTL_MS = 24 * 60 * 60 * 1000;
function demoTrashList() {
  const now = Date.now();
  const list = loadDemo(TRASH_KEY, []);
  const kept = (Array.isArray(list) ? list : [])
    .filter(item => item && item.expiresAt > now);
  if (kept.length !== (Array.isArray(list) ? list.length : 0)) {
    saveDemo(TRASH_KEY, kept); /* expired = permanently deleted */
  }
  return kept;
}
function addDemoTrash(type, label, payload) {
  if (typeof SM_API !== "undefined" && SM_API.mode !== "demo") return;
  const now = Date.now();
  const list = demoTrashList();
  list.unshift({
    id: "trash-" + now.toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36),
    type, label,
    payload: JSON.parse(JSON.stringify(payload)),
    deletedAt: now, expiresAt: now + TRASH_TTL_MS
  });
  saveDemo(TRASH_KEY, list);
}
function removeDemoTrash(id) {
  saveDemo(TRASH_KEY, demoTrashList().filter(item => item.id !== id));
}
function clearDemoTrash() { saveDemo(TRASH_KEY, []); }
function clearAdminCatalog() {
  try { window.localStorage.removeItem(ADMIN_KEYS.catalog); } catch (e) {}
}
/* Products the storefront shows (admin can hide one without
   deleting it). Empty is honest — a hidden or sample gadget is
   never substituted in just to fill the hero stage. */
function visibleProducts() {
  return PRODUCTS.filter(p => !p.hidden);
}

/* ---------------- image compression ----------------
   Every photo the admin uploads is compressed in the browser
   BEFORE it is saved: resized to at most `maxDim` px on the long
   side and re-encoded as WebP (JPEG fallback), stepping the
   quality — then the size — down until it fits `targetKB`.
   A 4–8 MB phone photo becomes roughly 100–180 KB, so the
   hosting storage does not fill up. The PHP backend does the
   same on the server (GD) for uploads that reach it directly:
   see compressUploadedImage() in assets/backend/api.php. */
function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}
function compressImageFile(file, options) {
  const opts = Object.assign({ maxDim: 1200, targetKB: 180, keepAlpha: false }, options || {});
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) {
      reject(new Error("not-image"));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const origW = img.naturalWidth, origH = img.naturalHeight;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const encode = (w, h, quality, type) => new Promise(res => {
        canvas.width = w; canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        if (type === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
        ctx.drawImage(img, 0, 0, w, h);
        if (canvas.toBlob) canvas.toBlob(res, type, quality);
        else res(null);
      });
      (async () => {
        let scale = Math.min(1, opts.maxDim / Math.max(origW, origH));
        let blob = null, w = 0, h = 0, type = "image/webp";
        for (let round = 0; round < 5; round++) {
          w = Math.max(1, Math.round(origW * scale));
          h = Math.max(1, Math.round(origH * scale));
          for (const q of [0.85, 0.78, 0.7, 0.62, 0.54, 0.46]) {
            blob = await encode(w, h, q, type);
            if (blob && blob.type !== "image/webp" && !opts.keepAlpha) {
              /* browser cannot write WebP — fall back to JPEG */
              type = "image/jpeg";
              blob = await encode(w, h, q, type);
            }
            if (blob && blob.size <= opts.targetKB * 1024) break;
          }
          if (blob && blob.size <= opts.targetKB * 1024) break;
          scale *= 0.82; /* still too heavy — shrink and retry */
        }
        if (!blob) { reject(new Error("compress-failed")); return; }
        const reader = new FileReader();
        reader.onload = () => resolve({
          dataUrl: reader.result,
          originalSize: file.size,
          compressedSize: blob.size,
          savedPct: file.size ? Math.max(0, Math.round((1 - blob.size / file.size) * 100)) : 0,
          origWidth: origW, origHeight: origH,
          width: w, height: h,
          type: blob.type || type
        });
        reader.onerror = () => reject(new Error("read-failed"));
        reader.readAsDataURL(blob);
      })().catch(reject);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("load-failed")); };
    img.src = url;
  });
}
