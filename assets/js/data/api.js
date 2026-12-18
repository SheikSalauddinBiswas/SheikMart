"use strict";
/* SheikMart — database API layer (assets/js/data/api.js)

   The site has two modes:
   - LIVE: assets/backend/api.php answers and the MySQL database is
     connected (the real hosting). Everything then comes from — and
     is saved to — the database: products, categories, sale, site
     texts, logo, payment numbers, serials, admin logins, customer
     accounts and orders. An edit made on the PC shows on the phone,
     and a customer who registers on any device is in the database.
   - DEMO: no PHP backend answers (this preview, or hosting before
     the database is set up). The panel and accounts keep working in
     this browser only, exactly as before.

   How saving works in LIVE mode: every admin edit already funnels
   through persistAdminCatalog() in store.js. That queues
   smQueueSync(), which diffs the current catalogue against the
   last state the server confirmed and sends only what changed
   (category_save / product_save / deletes / site_save /
   serials_save), uploading any new photo first (compressed again
   on the server). NOTHING is written to the browser in live mode
   — no catalogue cache, no accounts, no orders, no session keys.
   A failed sync shows a toast in the panel so it never looks
   saved when it is not. Deletes go to the database trash for
   24 hours (Admin → Trash), then are permanently deleted with
   their photo files. If the backend answers but the database is
   down, the site stays in live mode and blocks saving — it never
   silently falls back to browser storage. The same fail-closed
   rule holds on the live domain (sheikmart.cu.ma) when the
   backend cannot be reached at all: the panel shows the normal
   login with a connection warning, NEVER the first-run setup
   form — a slow health check once dropped the live panel into
   demo mode, where "creating" an admin saved only in that
   browser and setup kept coming back. Demo mode exists only
   where no backend exists at all (this preview, local files):
   a slow, timed-out or erroring backend is LIVE-blocked, never
   demo, on any host. And the sample catalogue never renders
   while live: it is purged before first paint on the live
   domain and the moment any host proves to have the backend,
   so a slow database shows a loading state — never the old
   demo, and never a falsely "empty" category.

   Opening the shop is TWO steps, products first:
   1. action=catalog — the PUBLIC catalogue (categories,
      products, site settings). No PHP session is started for
      it, so it can never queue behind the session lock a
      logged-in admin/customer cookie brings with it. That
      queue, plus a boot that gave up after two timed-out
      tries and never asked again, is what left the category
      section empty for 30–60 seconds until a manual refresh.
      index.html starts this request from the HTML head, in
      parallel with the CSS/JS; the shop renders the moment
      it lands. If it fails or times out, it retries by itself
      every ~1.5s for up to ~90s — no refresh needed — while
      the page shows loading, not "nothing here".
   2. action=session — admin + customer login restore, in the
      background after the catalogue is on screen. A slow
      session delays the login state, never the products.
   Boot never holds the logo loading screen past ~2 seconds
   (app.js caps it; the loading skeleton fills in behind it). */

const SM_API = {
  mode: "unknown",          /* "live" | "demo" once ready resolves */
  csrf: "",
  adminUser: null,          /* {id,name,username,role} from the server */
  setupRequired: false,     /* admin_users table still empty */
  catalogLoaded: false,     /* server catalogue applied at least once */
  catalogRetrying: false,   /* catalogue failed, auto-retry running */
  catalogError: false,      /* auto-retry gave up — show Try again */
  siteTexts: null,          /* last site texts the server confirmed */
  snapshot: null,           /* last server-confirmed catalogue state */
  localBackup: null,        /* unsynced edits found in this browser */
  lastSyncError: "",
  customerSession: null,    /* {account, orders} restored by session */
  customerChecked: false,   /* session restore asked — no second call */
  ready: null               /* Promise, resolves when mode is known */
};

function smIsLive() { return SM_API.mode === "live"; }
function smIsDemo() { return SM_API.mode === "demo"; }
/* True while the real catalogue is still on its way (first load
   or auto-retrying after a failure). The shop shows a loading
   state then — "nothing in this category" is only ever shown
   once the database has actually answered. */
function smCatalogPending() {
  return SM_API.mode === "unknown" ||
    (SM_API.mode === "live" && !SM_API.catalogLoaded &&
     !SM_API.catalogError);
}

/* Boot finishes in the background once the loading screen's
   ~2s budget is spent; every stage that changes what the page
   should show (mode decided, catalogue applied, admin session
   restored) announces itself so App/AdminPanel re-render. */
function smBootUpdated() {
  try { window.dispatchEvent(new CustomEvent("sm-boot-updated")); }
  catch (e) {}
}
/* Actions that must know live-vs-demo before touching data
   (login, register, order) wait for boot — bounded, so a dead
   connection answers with an error instead of hanging. */
function smWaitBoot(ms) {
  if (SM_API.mode !== "unknown" || !SM_API.ready) return Promise.resolve(SM_API.mode);
  return Promise.race([
    SM_API.ready,
    /* Ready resolves on the first catalogue answer (or first
       failure — auto-retry continues behind it), so this only
       ever waits for one short request. */
    new Promise(r => setTimeout(() => r(SM_API.mode), ms || 8000))
  ]);
}

function smApiUrl(action, query) {
  return "assets/backend/api.php?action=" + encodeURIComponent(action) +
    (query ? "&" + query : "");
}

/* One JSON call to the PHP API. Throws Error(server message). */
async function smFetch(action, options) {
  const opts = options || {};
  const init = {
    method: opts.method || (opts.body || opts.form ? "POST" : "GET"),
    credentials: "same-origin",
    /* Never serve an API answer from the browser cache — a stale
       health answer could resurrect the setup form. */
    cache: "no-store",
    headers: { "Accept": "application/json" }
  };
  if (SM_API.csrf && init.method !== "GET") init.headers["X-CSRF"] = SM_API.csrf;
  if (opts.form) {
    init.body = opts.form; /* multipart — browser sets the boundary */
  } else if (opts.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let timer = null;
  if (opts.timeout && typeof AbortController !== "undefined") {
    const ctl = new AbortController();
    init.signal = ctl.signal;
    timer = setTimeout(() => ctl.abort(), opts.timeout);
  }
  let res;
  try {
    res = await fetch(smApiUrl(action, opts.query), init);
  } catch (e) {
    const err = new Error(
      "Could not reach the server. Check your connection and try again.");
    err.isNetworkError = true;
    err.isTimeout = !!(e && e.name === "AbortError");
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!data || data.ok !== true) {
    const err = new Error((data && data.error) ||
      ("Server error (" + res.status + ")"));
    err.status = res.status;
    /* A JSON error means the PHP backend IS there (database down,
       not configured…) — boot uses this to stay live and block
       saving instead of silently dropping to browser storage. */
    err.isApiError = !!(data && data.error);
    /* No JSON at all (404 page, PHP source in the preview, host
       error page) — boot uses this to tell "no backend here"
       apart from "backend unreachable right now". */
    err.nonJson = !data;
    throw err;
  }
  return data;
}

/* ---------------- mapping: database rows -> site shapes ---------------- */
function smMapCategory(row) {
  return {
    id: row.slug, dbId: Number(row.id),
    en: row.name_en, bn: row.name_bn || row.name_en,
    sort: Number(row.sort_order) || 1,
    active: Number(row.is_active) === 1
  };
}

function smMapProduct(row) {
  /* The seeded database rows carry the essentials; presentation
     details the seed never stored (chip, hue, specs…) fall back to
     the matching sample gadget so the live site keeps its look
     until the admin saves that product from the panel. */
  const sample = PRISTINE_PRODUCTS.find(p => p.id === row.slug) || {};
  const images = (row.images || []).map(i => i.image_path).filter(Boolean);
  const pairs = (rows, a, b, num) => (rows || []).map(r =>
    [r[a], num ? Number(r[b]) || 0 : r[b]]);
  const finishes = pairs(row.finishes, "name", "color_hex");
  const variants = pairs(row.variants, "name", "extra_price", true);
  const specs = pairs(row.specs, "spec_key", "spec_value");
  const p = {
    id: row.slug, dbId: Number(row.id),
    index: String(Number(row.sort_order) || 1).padStart(2, "0"),
    cat: row.category_slug,
    name: row.name, brand: row.brand || "SheikMart",
    img: images[0] || sample.img || "assets/img/products/drone.webp",
    gallery: images.slice(1),
    alt: sample.alt || row.name,
    fit: row.fit || sample.fit || "contain",
    hue: row.hue || sample.hue || "#c9a24b",
    bg: row.bg || sample.bg || "linear-gradient(165deg,#ffffff,#eef0f2)",
    price: Number(row.price) || 0,
    stock: Number(row.stock) || 0,
    sku: row.sku || "",
    hidden: Number(row.is_hidden) === 1,
    chip: [row.chip_en_1 || (sample.chip || [])[0] || row.brand || "New",
           row.chip_en_2 || (sample.chip || [])[1] || row.category_en || "Gadget"],
    chipBn: [row.chip_bn_1 || (sample.chipBn || [])[0] || row.chip_en_1 || "নতুন",
             row.chip_bn_2 || (sample.chipBn || [])[1] || row.chip_en_2 || "গ্যাজেট"],
    line: { en: row.line_en || (sample.line || {}).en || row.name,
            bn: row.line_bn || (sample.line || {}).bn || row.line_en || row.name },
    finishes: finishes.length ? finishes : (sample.finishes || [["Standard", "#c9c9c7"]]),
    variants: variants.length ? variants : (sample.variants || [["Standard", 0]]),
    specs: specs.length ? specs : (sample.specs || [[row.brand || "SheikMart", row.category_en || ""]])
  };
  if (row.badge) p.tag = row.badge;
  else if (sample.tag && !row.chip_en_1) p.tag = sample.tag;
  if (row.discount_price != null && Number(row.discount_price) > 0) {
    p.discountPrice = Number(row.discount_price);
  }
  if (row.sale_price != null && Number(row.sale_price) > 0) {
    p.salePrice = Number(row.sale_price);
  }
  return p;
}

function smMapOrder(row) {
  return {
    id: row.order_code, dbId: Number(row.id),
    name: row.name, phone: row.phone, address: row.address,
    items: (row.items || []).map(i => ({
      name: i.product_name, finish: i.finish || "", variant: i.variant || "",
      qty: Number(i.qty) || 1, unit: Number(i.unit_price) || 0
    })),
    total: Number(row.total) || 0,
    payType: row.payment_type, channel: row.channel,
    amountNow: Number(row.amount_now) || 0,
    due: Number(row.due) || 0,
    trxId: row.trx_id || "", sender: row.sender_number || "",
    paymentStatus: row.payment_status, orderStatus: row.order_status,
    createdAt: String(row.created_at || "").replace(" ", "T")
  };
}

function smMapCustomer(row) {
  return {
    name: row.name, phone: row.phone,
    createdAt: String(row.created_at || "").replace(" ", "T")
  };
}

/* ---------------- applying server state to the page globals ---------------- */
function smResetStrings() {
  ["en", "bn"].forEach(lang => {
    Object.keys(STR_DEFAULTS[lang]).forEach(k => {
      STR[lang][k] = JSON.parse(JSON.stringify(STR_DEFAULTS[lang][k]));
    });
  });
}

function smApplySiteSettings(settings) {
  const s = settings || {};
  if (s.sale && typeof s.sale === "object") {
    SALE.active = !!s.sale.active;
    if (s.sale.label) SALE.label = s.sale.label;
    if (Array.isArray(s.sale.offers)) SALE.offers = s.sale.offers;
    SALE.endsAt = s.sale.endsAt || null;
  }
  if (s.payments && typeof s.payments === "object") {
    Object.keys(s.payments).forEach(k => {
      if (PAYMENT_CONFIG[k]) PAYMENT_CONFIG[k].number = s.payments[k];
    });
    if (s.payments.bkash_send) PAYMENT_CONFIG.bkash.number = s.payments.bkash_send;
  }
  smResetStrings();
  SM_API.siteTexts = (s.site_texts && typeof s.site_texts === "object")
    ? s.site_texts : { en: {}, bn: {} };
  ["en", "bn"].forEach(lang => {
    const patch = SM_API.siteTexts[lang];
    if (!patch || typeof patch !== "object") return;
    Object.keys(patch).forEach(k => {
      if (typeof STR[lang][k] !== "function") STR[lang][k] = patch[k];
    });
  });
  if (s.logo && typeof s.logo === "object") {
    SITE_ASSETS.logo = s.logo.logo || "";
    SITE_ASSETS.logoFull = s.logo.logoFull || s.logo.logo || "";
  } else {
    SITE_ASSETS.logo = "";
    SITE_ASSETS.logoFull = "";
  }
}

function smApplyCatalog(categories, products) {
  /* Replace even when the database list is EMPTY — keeping the
     previous list is exactly how sample/demo gadgets used to
     survive on the live shop. */
  if (Array.isArray(categories)) {
    CATEGORIES.length = 0;
    categories.map(smMapCategory).forEach(c => CATEGORIES.push(c));
  }
  if (Array.isArray(products)) {
    PRODUCTS.length = 0;
    products.map(smMapProduct).forEach(p => PRODUCTS.push(p));
  }
  syncCats();
}

/* The exact state the sync diff compares against. */
function smCatalogState() {
  const payments = {};
  Object.keys(PAYMENT_CONFIG).forEach(k => { payments[k] = PAYMENT_CONFIG[k].number; });
  return JSON.parse(JSON.stringify({
    products: PRODUCTS, categories: CATEGORIES,
    sale: { active: SALE.active, label: SALE.label, offers: SALE.offers, endsAt: SALE.endsAt },
    payments,
    site: SM_API.siteTexts || { en: {}, bn: {} },
    serials: SAMPLE_SERIALS,
    assets: { logo: SITE_ASSETS.logo, logoFull: SITE_ASSETS.logoFull }
  }));
}

function smMarkSynced() {
  /* In-memory only — live mode writes nothing to the browser. */
  SM_API.snapshot = smCatalogState();
}

/* ---------------- unsynced edits already in this browser ----------------
   Before this layer existed, admin edits and customer accounts
   saved only in the browser that made them. If such data is found
   on a live site it is kept aside (never overwritten silently) and
   Settings → Database offers to upload it into the database. */
const SM_BACKUP_KEY = "sheikmart_local_backup_v1";
/* Every browser key an older version may have written. In live
   mode these are cleared once any unsynced data inside them has
   been set aside for the admin to upload or discard — from then
   on the browser holds nothing. */
function smClearBrowserKeys() {
  try {
    [DEMO_KEYS.accounts, DEMO_KEYS.orders, DEMO_KEYS.session,
     ADMIN_KEYS.catalog, ADMIN_KEYS.users, ADMIN_KEYS.cred,
     ADMIN_KEYS.session, TRASH_KEY,
     ADMIN_LOGIN_LOG_KEY, ADMIN_LOGIN_LOG_ID_KEY]
      .forEach(k => window.localStorage.removeItem(k));
  } catch (e) {}
}
function smDetectLocalBackup() {
  /* A backup found on an earlier visit is kept under its own key
     until the admin uploads or discards it, so reloading can
     never destroy unsynced edits (or a secondary admin login
     created before the database was connected). */
  const kept = loadDemo(SM_BACKUP_KEY, null);
  if (kept && (kept.catalog || kept.accounts || kept.orders ||
               kept.adminUsers)) {
    smClearBrowserKeys();
    return kept;
  }
  const catalog = loadDemo(ADMIN_KEYS.catalog, null);
  const accounts = loadDemo(DEMO_KEYS.accounts, {});
  const orders = loadDemo(DEMO_KEYS.orders, []);
  const adminUsers = loadDemo(ADMIN_KEYS.users, null);
  const legacyCred = loadDemo(ADMIN_KEYS.cred, null);
  const hasCatalog = !!(catalog && catalog.source !== "server" &&
    (Array.isArray(catalog.products) || catalog.site || catalog.sale));
  const hasAccounts = accounts && Object.keys(accounts).length > 0;
  const hasOrders = Array.isArray(orders) && orders.length > 0;
  const hasAdminUsers = (Array.isArray(adminUsers) && adminUsers.length > 0) ||
    !!(legacyCred && legacyCred.user);
  smClearBrowserKeys();
  if (!hasCatalog && !hasAccounts && !hasOrders && !hasAdminUsers) return null;
  const backup = {
    catalog: hasCatalog ? catalog : null,
    accounts: hasAccounts ? accounts : {},
    orders: hasOrders ? orders : [],
    adminUsers: Array.isArray(adminUsers) && adminUsers.length ? adminUsers
      : hasAdminUsers
        ? [{ name: "Main Admin", user: legacyCred.user, pass: legacyCred.pass,
             role: "super", active: true }]
        : []
  };
  saveDemo(SM_BACKUP_KEY, backup);
  return backup;
}

function smClearLocalBackupKeys() {
  smClearBrowserKeys();
  try { window.localStorage.removeItem(SM_BACKUP_KEY); } catch (e) {}
  SM_API.localBackup = null;
}

/* ---------------- boot: catalogue first, session behind it ----------------
   Step 1 is the PUBLIC catalogue (action=catalog): categories,
   products and site settings, with no PHP session started, so a
   login cookie can never make products queue behind the session
   lock. index.html already started this request from the HTML
   head (window.__smEarlyCatalog), in parallel with the CSS/JS,
   so on a healthy server the data is here before React mounts
   and the shop renders at once. Step 2 (action=session) restores
   the admin/customer login in the background.
   If the catalogue request fails or times out (slow shared
   hosting, a database blip), it retries by itself every ~1.5s
   for up to ~90 seconds while the page shows a loading state —
   the old boot gave up after two 8s timeouts and left an empty
   category section until the visitor refreshed by hand.
   Rules that must not break:
   - live domain, or a backend that answers with a JSON error, or
     a backend that times out / cannot be reached: LIVE mode.
     Nothing is saved in the browser, the setup form never
     reappears, and the sample catalogue stays purged.
   - demo ONLY when the answer is not JSON at all away from the
     live domain (404 / PHP source / SPA fallback = no backend
     exists here, i.e. this preview). */
function smApplyCatalogData(data) {
  SM_API.mode = "live";
  SM_API.setupRequired = !!data.setup_required;
  /* Real backend proven: sample/demo data leaves the page before
     any database state is applied, whatever happens next. */
  smPurgeSampleData();
  if (!SM_API.localBackup) SM_API.localBackup = smDetectLocalBackup();
  smApplySiteSettings(data.settings);
  smApplyCatalog(data.categories, data.products);
  SM_API.catalogLoaded = true;
  SM_API.catalogRetrying = false;
  SM_API.catalogError = false;
  SM_API.lastSyncError = "";
  smMarkSynced();
  smBootUpdated();
  return SM_API.mode;
}
function smApplySessionData(data) {
  SM_API.adminUser = data.user || null;
  SM_API.csrf = data.csrf || "";
  SM_API.customerChecked = true;
  SM_API.customerSession = data.customer
    ? { account: smMapCustomer(data.customer),
        orders: (data.customer_orders || []).map(smMapOrder) }
    : null;
  smBootUpdated();
  if (SM_API.adminUser) {
    /* Hidden products + serials for the panel; background only,
       never blocks the shop. */
    smLoadAdminCatalog().then(smBootUpdated).catch(() => {});
  }
}
/* Combined payload from an older api.php (action=boot, or the
   single-read actions during a partial upload). */
function smApplyBootData(data) {
  smApplyCatalogData(data);
  SM_API.customerChecked = data.customerChecked !== false;
  smApplySessionData(data);
  if (data.customerChecked === false) SM_API.customerChecked = false;
  return SM_API.mode;
}
/* Session restore, background only. One short retry: a transient
   failure must not silently log the admin/customer out of the
   page they just opened. */
let smSessionPromise = null;
function smRestoreSession() {
  if (smSessionPromise) return smSessionPromise;
  smSessionPromise = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const data = await smFetch("session", { timeout: 8000 });
        smApplySessionData(data);
        return;
      } catch (e) {
        /* An api.php from before action=session existed (partial
           upload): the catalogue came from boot, which already
           carried the session — nothing more to restore. */
        if (e.status === 404 && /unknown action/i.test(e.message)) {
          SM_API.customerChecked = true;
          smBootUpdated();
          return;
        }
        if (attempt === 0) {
          await new Promise(r => setTimeout(r, 1500));
        }
      }
    }
    /* Give up quietly: the panel shows its login form and the
       customer can log in again; products are unaffected. */
    SM_API.customerChecked = true;
    smBootUpdated();
  })();
  return smSessionPromise;
}
/* One catalogue attempt. The first attempt reuses the request
   index.html started from the head; retries are fresh requests
   (public, no session lock, so a retry can never queue behind
   the attempt that just timed out). */
async function smFetchCatalog(first) {
  if (first && typeof window !== "undefined" &&
      window.__smEarlyCatalog) {
    const early = window.__smEarlyCatalog;
    window.__smEarlyCatalog = null;
    return early;
  }
  return smFetch("catalog", { timeout: 5000 });
}
function smCatalogFailed(e) {
  if (e.nonJson && !smIsLiveHost() && !e.isApiError) {
    SM_API.mode = "demo"; /* no backend at all — preview only */
    SM_API.catalogRetrying = false;
    smBootUpdated();
    return SM_API.mode;
  }
  /* Backend/database down or unreachable right now. Stay LIVE so
     nothing is ever saved in the browser, the setup form never
     reappears (setupRequired stays false) and no sample/demo
     data renders — and keep asking, briefly and often, until it
     answers, instead of leaving an empty shop until a refresh. */
  SM_API.mode = "live";
  SM_API.setupRequired = false;
  smPurgeSampleData();
  SM_API.lastSyncError = e.isApiError ? e.message
    : "Could not reach the database. Check your connection and try again.";
  if (!SM_API.localBackup) SM_API.localBackup = smDetectLocalBackup();
  SM_API.catalogError = false;
  SM_API.catalogRetrying = true;
  smBootUpdated();
  smCatalogRetryLoop(false);
  return SM_API.mode;
}
let smCatalogRetryRunning = false;
async function smCatalogRetryLoop(immediate) {
  if (smCatalogRetryRunning || SM_API.catalogLoaded) return;
  smCatalogRetryRunning = true;
  const deadline = Date.now() + 90000;
  let firstTry = !!immediate;
  while (!SM_API.catalogLoaded && Date.now() < deadline) {
    if (!firstTry) {
      await new Promise(r => setTimeout(r, 1500));
    }
    firstTry = false;
    try {
      const data = await smFetchCatalog(false);
      smApplyCatalogData(data);
      smRestoreSession();
      break;
    } catch (e) {
      /* api.php on the server predates action=catalog (a
         changed-files upload caught mid-way): the combined boot
         still opens the shop. */
      if (e.status === 404 && /unknown action/i.test(e.message)) {
        try {
          const data = await smFetch("boot", { timeout: 8000 });
          smApplyBootData(data);
          break;
        } catch (e2) { /* keep retrying — upload may finish */ }
      }
      if (e.isApiError) SM_API.lastSyncError = e.message;
    }
  }
  smCatalogRetryRunning = false;
  if (!SM_API.catalogLoaded) {
    /* ~90 seconds of trying is enough: show the honest error
       with a Try again button (which restarts this loop) rather
       than hammering a down database forever. */
    SM_API.catalogRetrying = false;
    SM_API.catalogError = true;
    smBootUpdated();
  }
}
/* Try again button (shop loading state / admin login warning):
   restart the catalogue fetch at once, no page refresh. */
function smRetryCatalog() {
  if (SM_API.catalogLoaded) return Promise.resolve(SM_API.mode);
  SM_API.catalogError = false;
  SM_API.catalogRetrying = true;
  SM_API.lastSyncError = "";
  smBootUpdated();
  return smCatalogRetryLoop(true);
}
async function smBoot() {
  try {
    const data = await smFetchCatalog(true);
    smApplyCatalogData(data);
    /* Products are on screen; login restore follows behind. */
    smRestoreSession();
    return SM_API.mode;
  } catch (e) {
    /* Older api.php still on the server (changed-files upload
       caught mid-way) does not know action=catalog yet: one
       combined boot opens the shop exactly as before. */
    if (e.status === 404 && /unknown action/i.test(e.message)) {
      try {
        const data = await smFetch("boot", { timeout: 8000 });
        return smApplyBootData(data);
      } catch (e2) {
        return smCatalogFailed(e2);
      }
    }
    return smCatalogFailed(e);
  }
}

/* After admin login (or with a live session): the panel needs ALL
   products including hidden ones, plus the serial register. */
async function smLoadAdminCatalog() {
  const [prods, serials] = await Promise.all([
    smFetch("admin_products", { timeout: 8000 }),
    smFetch("serials", { timeout: 8000 }).catch(() => null)
  ]);
  if (Array.isArray(prods.products)) {
    PRODUCTS.length = 0;
    prods.products.map(smMapProduct).forEach(p => PRODUCTS.push(p));
  }
  if (serials && serials.serials && typeof serials.serials === "object") {
    Object.keys(SAMPLE_SERIALS).forEach(k => delete SAMPLE_SERIALS[k]);
    Object.assign(SAMPLE_SERIALS, serials.serials);
  }
  /* Only a real catalogue answer counts as loaded: if the public
     catalogue is still retrying, its categories/settings are
     still missing, so the retry loop must keep running and sync
     must stay blocked until it lands. */
  if (SM_API.catalogLoaded) smMarkSynced();
}

/* Orders + customers for the panel (App state shapes). */
async function smLoadAdminData() {
  /* Editors may see orders but not the customer list. */
  const [orders, customers] = await Promise.all([
    smFetch("orders", { timeout: 8000 }),
    smFetch("customers", { timeout: 8000 }).catch(() => ({ customers: [] }))
  ]);
  const accounts = {};
  (customers.customers || []).forEach(row => {
    const c = smMapCustomer(row);
    accounts[c.phone] = c;
  });
  return { orders: (orders.orders || []).map(smMapOrder), accounts };
}

/* Login calls get a generous timeout and ONE retry on a
   network failure / timeout / transient 503 — the moments
   shared hosting is merely slow must not read as "database
   connection error" at the login form. A wrong password is a
   JSON answer, never retried. (If the first attempt actually
   logged in but its answer was lost, the retry simply logs in
   again — harmless.) */
async function smLoginFetch(action, body) {
  try {
    return await smFetch(action, { body, timeout: 20000 });
  } catch (e) {
    if (!e.isNetworkError && e.status !== 503) throw e;
    await new Promise(r => setTimeout(r, 800));
    return smFetch(action, { body, timeout: 20000 });
  }
}

/* ---------------- admin auth (server session) ---------------- */
async function smAdminSetup(name, username, password) {
  const data = await smFetch("setup",
    { body: { name, username, password }, timeout: 20000 });
  SM_API.adminUser = data.user;
  SM_API.csrf = data.csrf || "";
  SM_API.setupRequired = false;
  await smLoadAdminCatalog().catch(() => {});
  return data.user;
}

async function smAdminLogin(username, password) {
  const data = await smLoginFetch("login", { username, password });
  SM_API.adminUser = data.user;
  SM_API.csrf = data.csrf || "";
  await smLoadAdminCatalog().catch(() => {});
  return data.user;
}

async function smAdminLogout(reason) {
  try { await smFetch("logout", { body: { reason: reason || "manual" } }); } catch (e) {}
  SM_API.adminUser = null;
  SM_API.csrf = "";
}

function smCurrentAdmin() {
  const u = SM_API.adminUser;
  if (!u) return null;
  return { id: u.id, name: u.name, user: u.username, role: u.role, active: true };
}

async function smListAdminUsers() {
  const data = await smFetch("admin_users");
  return (data.admin_users || []).map(row => ({
    id: Number(row.id), name: row.name, user: row.username, role: row.role,
    active: Number(row.is_active) === 1,
    createdAt: String(row.created_at || "").replace(" ", "T"),
    lastLoginAt: row.last_login_at
      ? String(row.last_login_at).replace(" ", "T") : null
  }));
}

/* Admin login history for Admin → Reports (super/admin only on
   the server): who logged in, when, from which IP/device, when
   they were last active and when/how the session ended — so each
   session's duration can be shown and exported. */
async function smAdminLoginLogs() {
  const data = await smFetch("admin_login_logs");
  const stamp = v => v ? String(v).replace(" ", "T") : null;
  return (data.login_logs || []).map(row => ({
    name: row.admin_name, username: row.username, role: row.role,
    ip: row.ip_address || "", device: row.user_agent || "",
    createdAt: stamp(row.created_at),
    lastActivityAt: stamp(row.last_activity_at),
    logoutAt: stamp(row.logout_at),
    logoutReason: row.logout_reason || null
  }));
}

/* ---------------- customer accounts + orders (server) ----------------
   Name + mobile number + password. The password is hashed in the
   database and a server session guards the dashboard, so knowing
   a mobile number alone never reveals someone's orders. */
async function smCustomerRegister(name, phone, password, claimTrxId) {
  const data = await smFetch("customer_register",
    { body: { name, phone, password, claim_trx_id: claimTrxId || "" },
      timeout: 20000 });
  return { account: smMapCustomer(data.customer),
           orders: (data.orders || []).map(smMapOrder) };
}

async function smCustomerLogin(phone, password) {
  const data = await smLoginFetch("customer_login", { phone, password });
  return { account: smMapCustomer(data.customer),
           orders: (data.orders || []).map(smMapOrder) };
}

/* Restore the dashboard from the server session (after a reload). */
async function smCustomerMe() {
  const data = await smFetch("customer_me", { timeout: 6000 });
  return { account: smMapCustomer(data.customer),
           orders: (data.orders || []).map(smMapOrder) };
}

async function smCustomerLogout() {
  try { await smFetch("customer_logout", { body: {} }); } catch (e) {}
}

async function smPlaceOrder(draft) {
  const data = await smFetch("order_create", { body: {
    name: draft.name, phone: draft.phone, address: draft.address,
    items: draft.items.map(i => ({
      product_id: i.productId || null, name: i.name,
      finish: i.finish, variant: i.variant, unit: i.unit, qty: i.qty
    })),
    payment: {
      type: draft.payType,
      channel: draft.channel === "bkash" ? "bkash_send" : draft.channel,
      amount_now: draft.amountNow, trx_id: draft.trxId, sender: draft.sender
    }
  }, timeout: 20000 });
  return {
    ...draft,
    channel: draft.channel === "bkash" ? "bkash_send" : draft.channel,
    id: data.order_code, dbId: data.id ? Number(data.id) : null,
    createdAt: new Date().toISOString(),
    paymentStatus: data.payment_status || "pending",
    orderStatus: "pending_verification",
    due: data.due != null ? Number(data.due) : draft.due,
    total: data.total != null ? Number(data.total) : draft.total
  };
}

/* ---------------- photo upload (server compresses again) ---------------- */
async function smUploadDataUrl(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(0, comma);
  const mime = (meta.match(/data:([^;]+)/) || [])[1] || "image/webp";
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
  const form = new FormData();
  form.append("photo", new Blob([bytes], { type: mime }), "photo." + ext);
  const data = await smFetch("upload_image", { form });
  return data.image.path;
}

/* ---------------- catalogue sync (the diff engine) ---------------- */
let smSyncChain = Promise.resolve();

function smQueueSync(siteTexts) {
  if (!smIsLive()) return;
  if (siteTexts) SM_API.siteTexts = siteTexts;
  smSyncChain = smSyncChain
    .then(() => smSyncOnce())
    .catch(err => {
      SM_API.lastSyncError = err.message || String(err);
      try {
        window.dispatchEvent(new CustomEvent("sm-sync-error",
          { detail: SM_API.lastSyncError }));
      } catch (e) {}
    });
}

function smProductPayload(p, position) {
  const cat = CATEGORIES.find(c => c.id === p.cat);
  return {
    id: p.dbId || undefined,
    category_id: cat ? cat.dbId : undefined,
    sku: p.sku || null,
    slug: p.id,
    name: p.name, brand: p.brand,
    price: p.price, discount_price: p.discountPrice || null,
    sale_price: p.salePrice || null,
    stock: p.stock, badge: p.tag || null,
    line_en: p.line ? p.line.en : "", line_bn: p.line ? p.line.bn : "",
    chip_en_1: (p.chip || [])[0] || null, chip_en_2: (p.chip || [])[1] || null,
    chip_bn_1: (p.chipBn || [])[0] || null, chip_bn_2: (p.chipBn || [])[1] || null,
    hue: p.hue || null, bg: p.bg || null, fit: p.fit || "contain",
    is_hidden: p.hidden ? 1 : 0,
    sort_order: parseInt(p.index, 10) || position + 1,
    images: [p.img].concat(p.gallery || []).filter(Boolean),
    specs: p.specs || [], finishes: p.finishes || [], variants: p.variants || []
  };
}

async function smSyncOnce() {
  if (!SM_API.adminUser) {
    throw new Error("Admin session expired — log in again to save to the database.");
  }
  if (!SM_API.catalogLoaded || !SM_API.snapshot) {
    throw new Error("Database catalogue could not be loaded — reload the panel and try again.");
  }
  const before = SM_API.snapshot;

  /* 1. Categories first — products need their database ids. */
  const beforeCats = {};
  before.categories.forEach(c => { beforeCats[c.id] = c; });
  for (const c of CATEGORIES) {
    const old = beforeCats[c.id];
    const changed = !c.dbId || !old || old.en !== c.en || old.bn !== c.bn ||
      old.sort !== c.sort || old.active !== c.active;
    if (!changed) continue;
    const data = await smFetch("category_save", { body: {
      id: c.dbId || undefined, slug: c.id,
      name_en: c.en, name_bn: c.bn,
      sort_order: c.sort, is_active: c.active ? 1 : 0
    } });
    c.dbId = Number(data.id);
    if (data.slug && data.slug !== c.id) {
      PRODUCTS.forEach(p => { if (p.cat === c.id) p.cat = data.slug; });
      c.id = data.slug;
      syncCats();
    }
  }

  /* 2. Products — upload any photo still held as a data URL. */
  const beforeProds = {};
  before.products.forEach(p => { beforeProds[p.id] = p; });
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    if (p.img && p.img.indexOf("data:") === 0) p.img = await smUploadDataUrl(p.img);
    if (Array.isArray(p.gallery)) {
      for (let g = 0; g < p.gallery.length; g++) {
        if (p.gallery[g] && p.gallery[g].indexOf("data:") === 0) {
          p.gallery[g] = await smUploadDataUrl(p.gallery[g]);
        }
      }
    }
    const payload = smProductPayload(p, i);
    const old = beforeProds[p.id];
    const oldPayload = old ? smProductPayload(old, i) : null;
    if (p.dbId && oldPayload &&
        JSON.stringify(oldPayload) === JSON.stringify(payload)) continue;
    const data = await smFetch("product_save", { body: payload });
    p.dbId = Number(data.id);
    if (data.slug && data.slug !== p.id) p.id = data.slug;
  }

  /* 3. Deletes — products before categories (foreign keys). */
  const liveProdIds = new Set(PRODUCTS.map(p => p.dbId).filter(Boolean));
  for (const old of before.products) {
    if (old.dbId && !liveProdIds.has(old.dbId)) {
      await smFetch("product_delete", { body: { id: old.dbId } });
    }
  }
  const liveCatIds = new Set(CATEGORIES.map(c => c.dbId).filter(Boolean));
  for (const old of before.categories) {
    if (old.dbId && !liveCatIds.has(old.dbId)) {
      await smFetch("category_delete", { body: { id: old.dbId } });
    }
  }

  /* 4. Sale, payment numbers, site texts, logo, serials. */
  const now = smCatalogState();
  if (JSON.stringify(now.sale) !== JSON.stringify(before.sale)) {
    await smFetch("site_save", { body: { key: "sale", value: now.sale } });
  }
  const payNow = { bkash_send: now.payments.bkash_send,
                   bkash_payment: now.payments.bkash_payment,
                   nagad: now.payments.nagad, bank: now.payments.bank };
  const payBefore = { bkash_send: before.payments.bkash_send,
                      bkash_payment: before.payments.bkash_payment,
                      nagad: before.payments.nagad, bank: before.payments.bank };
  if (JSON.stringify(payNow) !== JSON.stringify(payBefore)) {
    await smFetch("site_save", { body: { key: "payments", value: payNow } });
  }
  if (JSON.stringify(now.site) !== JSON.stringify(before.site)) {
    await smFetch("site_save", { body: { key: "site_texts", value: now.site } });
  }
  if (SITE_ASSETS.logo && SITE_ASSETS.logo.indexOf("data:") === 0) {
    SITE_ASSETS.logo = await smUploadDataUrl(SITE_ASSETS.logo);
    SITE_ASSETS.logoFull = SITE_ASSETS.logo;
  }
  const logoNow = { logo: SITE_ASSETS.logo, logoFull: SITE_ASSETS.logoFull };
  if (JSON.stringify(logoNow) !== JSON.stringify(before.assets)) {
    await smFetch("site_save", { body: { key: "logo", value: logoNow } });
  }
  if (JSON.stringify(now.serials) !== JSON.stringify(before.serials)) {
    await smFetch("serials_save", { body: { serials: now.serials } });
  }

  SM_API.lastSyncError = "";
  smMarkSynced();
}

/* Upload this browser's unsynced edits/accounts/orders into the
   database (Settings → Database). The browser version wins for the
   catalogue; accounts and orders are added alongside the existing
   ones. Returns a small summary for the toast. */
async function smImportLocalBackup() {
  const backup = SM_API.localBackup;
  if (!backup) return { accounts: 0, orders: 0, catalog: false };
  let catalog = false;
  if (backup.catalog) {
    const saved = backup.catalog;
    /* Match local rows to database rows by slug so saving updates
       them instead of inserting duplicates. */
    const catDbIds = {}, prodDbIds = {};
    CATEGORIES.forEach(c => { catDbIds[c.id] = c.dbId; });
    PRODUCTS.forEach(p => { prodDbIds[p.id] = p.dbId; });
    if (Array.isArray(saved.categories) && saved.categories.length) {
      CATEGORIES.length = 0;
      saved.categories.forEach(c => {
        if (!c.dbId && catDbIds[c.id]) c.dbId = catDbIds[c.id];
        CATEGORIES.push(c);
      });
    }
    if (Array.isArray(saved.products) && saved.products.length) {
      PRODUCTS.length = 0;
      saved.products.forEach(p => {
        if (!p.dbId && prodDbIds[p.id]) p.dbId = prodDbIds[p.id];
        PRODUCTS.push(p);
      });
    }
    if (saved.sale) Object.assign(SALE, saved.sale);
    if (saved.payments) {
      Object.keys(saved.payments).forEach(k => {
        if (PAYMENT_CONFIG[k]) PAYMENT_CONFIG[k].number = saved.payments[k];
      });
    }
    if (saved.site) {
      SM_API.siteTexts = saved.site;
      smResetStrings();
      ["en", "bn"].forEach(lang => {
        const patch = saved.site[lang] || {};
        Object.keys(patch).forEach(k => {
          if (typeof STR[lang][k] !== "function") STR[lang][k] = patch[k];
        });
      });
    }
    if (saved.serials) {
      Object.keys(SAMPLE_SERIALS).forEach(k => delete SAMPLE_SERIALS[k]);
      Object.assign(SAMPLE_SERIALS, saved.serials);
    }
    if (saved.assets) {
      SITE_ASSETS.logo = saved.assets.logo || "";
      SITE_ASSETS.logoFull = saved.assets.logoFull || "";
    }
    syncCats();
    await smSyncOnce();
    catalog = true;
  }
  let accounts = 0, orders = 0;
  for (const phone of Object.keys(backup.accounts || {})) {
    const acc = backup.accounts[phone];
    try {
      await smFetch("customer_import", { body: { name: acc.name, phone: acc.phone } });
      accounts++;
    }
    catch (e) { /* already in the database */ }
  }
  for (const o of backup.orders || []) {
    try {
      await smPlaceOrder({
        name: o.name, phone: o.phone, address: o.address,
        items: (o.items || []).map(i => ({ ...i, productId: null })),
        total: o.total, payType: o.payType, channel: o.channel,
        amountNow: o.amountNow, due: o.due, trxId: o.trxId, sender: o.sender
      });
      orders++;
    } catch (e) { /* skip an order the server rejects */ }
  }
  /* Admin logins created in this browser before the database was
     connected (e.g. a secondary admin) are recreated in MySQL
     with the same username/password/role; ones already in the
     database are skipped. */
  let adminUsers = 0;
  for (const u of backup.adminUsers || []) {
    if (!u || !u.user || !u.pass) continue;
    try {
      await smFetch("admin_user_save", { body: {
        name: u.name || u.user, username: u.user, password: u.pass,
        role: ["super", "admin", "editor"].includes(u.role) ? u.role : "admin",
        is_active: u.active === false ? 0 : 1
      } });
      adminUsers++;
    } catch (e) { /* already in the database */ }
  }
  smClearLocalBackupKeys();
  return { accounts, orders, catalog, adminUsers };
}

/* ---------------- trash (database, 24 hours) ---------------- */
async function smTrashList() {
  const data = await smFetch("trash_list");
  return data.trash || [];
}
async function smTrashRestore(id) {
  return smFetch("trash_restore", { body: { id } });
}
async function smTrashPurge(id) {
  return smFetch("trash_purge", { body: { id } });
}
async function smTrashEmpty() {
  return smFetch("trash_empty", { body: {} });
}

SM_API.ready = smBoot();
