"use strict";
/* SheikMart — phone helpers, demo persistence, formatting */
/* Mobile number is the account key. Accept 01XXXXXXXXX, +8801… or 8801… */
function normalizePhone(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("880")) d = d.slice(3);
  return d;
}
function validPhone(v) { return /^01[3-9]\d{8}$/.test(normalizePhone(v)); }
/* Demo-only persistence so the account / order / dashboard flow can be
   tested end-to-end (including after a reload) before the PHP backend
   exists. In the PHP phase this whole store is replaced by the API
   endpoints listed at the top of this script — accounts and orders
   then live server-side, keyed by mobile number. */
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
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}
function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "SM";
  return parts.slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

const taka = n => "৳" + n.toLocaleString("en-IN");

/* ---------------- admin panel (demo) ----------------
   The admin panel lives at /admin (or #admin) — deliberately no
   button anywhere on the storefront links to it. Demo login:
   username "admin", password "admin" (changeable in Admin →
   Settings; the changed credential is kept in this browser).
   Everything the admin edits — products, the sale, payment
   numbers — is saved as an override in this browser and applied
   over catalog.js on load, so the storefront the admin sees
   really does change. PHP phase: POST /api/admin/login (hashed
   password, server session) and the same edits become API calls;
   this local override layer then goes away. */
const ADMIN_KEYS = { cred: "sheikmart_admin_cred_v1",
                     session: "sheikmart_admin_session_v1",
                     catalog: "sheikmart_admin_catalog_v1" };
function adminCred() {
  const saved = loadDemo(ADMIN_KEYS.cred, null);
  return saved && saved.user && saved.pass ? saved : { user: "admin", pass: "admin" };
}
function saveAdminCred(cred) { saveDemo(ADMIN_KEYS.cred, cred); }
function adminLoggedIn() { return loadDemo(ADMIN_KEYS.session, "") === adminCred().user; }
function setAdminSession(on) { saveDemo(ADMIN_KEYS.session, on ? adminCred().user : ""); }

/* Apply the admin's saved catalogue / sale / payment overrides over
   the sample data in catalog.js (runs once, before first render). */
(function applyAdminOverrides() {
  const saved = loadDemo(ADMIN_KEYS.catalog, null);
  if (!saved) return;
  if (Array.isArray(saved.products) && saved.products.length) {
    PRODUCTS.length = 0;
    saved.products.forEach(p => PRODUCTS.push(p));
  }
  if (saved.sale && typeof saved.sale === "object") Object.assign(SALE, saved.sale);
  if (saved.payments && typeof saved.payments === "object") {
    Object.keys(saved.payments).forEach(k => {
      if (PAYMENT_CONFIG[k]) PAYMENT_CONFIG[k].number = saved.payments[k];
    });
  }
})();
/* Save the admin's current catalogue / sale / payment numbers so
   they survive a reload and show on the storefront. */
function persistAdminCatalog() {
  const payments = {};
  Object.keys(PAYMENT_CONFIG).forEach(k => { payments[k] = PAYMENT_CONFIG[k].number; });
  saveDemo(ADMIN_KEYS.catalog, {
    products: PRODUCTS,
    sale: { active: SALE.active, label: SALE.label, offers: SALE.offers, endsAt: SALE.endsAt },
    payments
  });
}
function clearAdminCatalog() {
  try { window.localStorage.removeItem(ADMIN_KEYS.catalog); } catch (e) {}
}
/* Products the storefront shows (admin can hide one without
   deleting it). Never empty, so the hero stage always has a gadget. */
function visibleProducts() {
  const list = PRODUCTS.filter(p => !p.hidden);
  return list.length ? list : PRODUCTS.slice(0, 1);
}
