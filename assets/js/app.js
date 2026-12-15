"use strict";
/* SheikMart — app shell + state (assets/js/app.js) */
/* ---------------- app ---------------- */
function App() {
  const [lang, setLang] = useState("en");
  const [theme, setTheme] = useState(() =>
    window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  const [cat, setCat] = useState("all");
  const [bag, setBag] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState("");
  /* ---- pages: "home", "sale" and "admin" are separate pages ----
     The sale page lives at #sale (sale bar / nav / footer open it);
     home sections keep their anchors (#collection …). Logo clicks
     anywhere go home + top; section links clicked from the sale page
     come home first, then scroll. Back/forward work via hashchange.
     The ADMIN PANEL has no button anywhere on the storefront: it
     opens only when the address ends in /admin (sheikmart.cu.ma/admin
     — the .htaccess rewrite serves this page there) or #admin. */
  const isAdminRoute = () =>
    /\/admin\/?$/.test(window.location.pathname) ||
    window.location.hash === "#admin" || window.location.hash.indexOf("#admin/") === 0;
  const [page, setPage] = useState(() =>
    isAdminRoute() ? "admin" : window.location.hash === "#sale" ? "sale" : "home");
  const pageRef = useRef(page);
  /* ---- demo account + order store ----
     Persisted in localStorage for the demo so register / login /
     checkout / dashboard survive a reload. Shapes mirror the PHP API
     exactly: accounts keyed by mobile number, orders carrying
     payment_status. In the PHP phase each api* function below becomes
     a fetch() to the endpoint named in its comment and this local
     store goes away; nothing in the UI changes. */
  const [accounts, setAccounts] = useState(() => loadDemo(DEMO_KEYS.accounts, {}));
  const [orders, setOrders] = useState(() => loadDemo(DEMO_KEYS.orders, []));
  const [userPhone, setUserPhone] = useState(() => loadDemo(DEMO_KEYS.session, ""));
  useEffect(() => { saveDemo(DEMO_KEYS.accounts, accounts); }, [accounts]);
  useEffect(() => { saveDemo(DEMO_KEYS.orders, orders); }, [orders]);
  useEffect(() => { saveDemo(DEMO_KEYS.session, userPhone); }, [userPhone]);
  const [accountOpen, setAccountOpen] = useState(false);
  const user = userPhone ? accounts[userPhone] : null;
  const myOrders = user ? orders.filter(o => o.phone === user.phone) : [];
  const t = STR[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);
  }, [theme]);

  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    if (!window.IntersectionObserver) { els.forEach(el => el.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px 10% 0px" });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [cat, page]);

  useEffect(() => {
    document.body.classList.toggle("bn", lang === "bn");
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") { setViewing(null); setBagOpen(false); setSearchOpen(false); setAccountOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = (viewing || bagOpen || searchOpen || accountOpen) ? "hidden" : "";
  }, [viewing, bagOpen, searchOpen, accountOpen]);

  /* Pause looping animations (badges, marquee, hero float/rings)
     while they are offscreen, so scrolling never competes with them. */
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      e.target.classList.toggle("anim-paused", !e.isIntersecting);
    }), { rootMargin: "80px 0px" });
    document.querySelectorAll(".badge,.marquee,.stage-wrap,.checker-seal")
      .forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [cat, page]);

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 2600); };

  /* ---- navigation ---- */
  const reducedMotion = () => window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollTop = () =>
    window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
  const setHash = hash => {
    /* Strip a trailing /admin so leaving the panel lands on the
       storefront address, not sheikmart.cu.ma/admin#sale. */
    const base = window.location.pathname.replace(/\/admin\/?$/, "/");
    try { window.history.pushState(null, "", hash ? base + hash : base + window.location.search); }
    catch (err) { window.location.hash = hash; }
  };
  const closeOverlays = () => {
    setViewing(null); setBagOpen(false); setSearchOpen(false); setAccountOpen(false);
  };
  const showPage = next => { pageRef.current = next; setPage(next); };
  /* Any logo, anywhere: home page, very top. */
  const goHome = e => {
    if (e) e.preventDefault();
    closeOverlays();
    showPage("home");
    setHash("");
    scrollTop();
  };
  /* Sale bar / nav / footer Sale link: the sale page. */
  const goSale = e => {
    if (e) e.preventDefault();
    closeOverlays();
    showPage("sale");
    setHash("#sale");
    scrollTop();
  };
  /* Home-section link (nav, footer, "browse" buttons): from the sale
     page it comes home first, then scrolls to the section. */
  const goSection = (e, id) => {
    if (e) e.preventDefault();
    closeOverlays();
    showPage("home");
    setHash("#" + id);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
    }, 60);
  };
  /* Back / forward / a pasted #sale or #admin link. Anchor clicks on
     the home page already land on the right page, so only page
     changes act. BOTH events are needed: hashchange covers #sale /
     #admin, but leaving the panel ("View store", logo) pushStates
     "/" over "/admin" with no hash change — pressing Back then
     restores the /admin address and fires ONLY popstate. Listening
     to hashchange alone left the address bar saying /admin while
     the homepage stayed on screen, so the panel looked unreachable
     until a full reload. */
  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      if (isAdminRoute()) {
        if (pageRef.current !== "admin") { closeOverlays(); showPage("admin"); window.scrollTo(0, 0); }
      } else if (hash === "#sale") {
        if (pageRef.current !== "sale") { closeOverlays(); showPage("sale"); scrollTop(); }
      } else if (pageRef.current !== "home") {
        closeOverlays();
        showPage("home");
        const id = hash.replace("#", "");
        setTimeout(() => {
          const el = id && document.getElementById(id);
          if (el) el.scrollIntoView();
          else window.scrollTo(0, 0);
        }, 60);
      }
    };
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);
  useEffect(() => {
    const shop = STR[lang].brandA + STR[lang].brandB;
    document.title = page === "admin" ? "Admin — " + shop
      : page === "sale" ? SALE.label[lang] + " — " + shop
      : shop + " — " + STR[lang].h1a + " " + STR[lang].h1b + " " + STR[lang].h1c + " " + STR[lang].h1d;
  }, [page, lang]);

  const addToBag = (p, opts) => {
    const o = opts || { finish: p.finishes[0][0], variant: p.variants[0][0], unit: p.price, qty: 1 };
    /* unit is part of the key: the same gadget added from the sale
       page (sale price) and the collection (regular price) stays two
       honest lines instead of merging at one price. */
    const key = p.id + "|" + o.finish + "|" + o.variant + "|" + o.unit;
    setBag(prev => {
      const found = prev.find(i => i.key === key);
      if (found) return prev.map(i => i.key === key
        ? { ...i, qty: Math.min(p.stock, i.qty + o.qty) } : i);
      return prev.concat([{ key, p, finish: o.finish, variant: o.variant, unit: o.unit, qty: o.qty }]);
    });
    setViewing(null);
    showToast(p.name + " — " + t.added);
  };

  const setItemQty = (key, qty) =>
    setBag(prev => qty < 1 ? prev.filter(i => i.key !== key)
                           : prev.map(i => i.key === key ? { ...i, qty } : i));
  const removeItem = key => setBag(prev => prev.filter(i => i.key !== key));

  /* POST /api/auth/register { name, phone } — no email, ever.
     PHP phase: create the account, SMS an OTP to the mobile and
     only mark it verified once the OTP comes back. */
  const apiRegister = (name, phoneRaw) => {
    const phone = normalizePhone(phoneRaw);
    if (!validPhone(phone)) return { error: t.invalidPhone };
    if (accounts[phone]) return { error: t.accountExists };
    const account = { name: name.trim(), phone, createdAt: new Date().toISOString() };
    setAccounts(prev => ({ ...prev, [phone]: account }));
    setUserPhone(phone);
    showToast(account.name + " — " + t.dashboard);
    return { ok: true, account };
  };

  /* POST /api/auth/login { phone } — mobile number only.
     PHP phase: SMS OTP to the mobile, verify, start the session. */
  const apiLogin = phoneRaw => {
    const phone = normalizePhone(phoneRaw);
    if (!validPhone(phone)) return { error: t.invalidPhone };
    if (!accounts[phone]) return { error: t.accountNotFound };
    setUserPhone(phone);
    showToast(accounts[phone].name + " — " + t.dashboard);
    return { ok: true, account: accounts[phone] };
  };

  /* POST /api/auth/logout */
  const apiLogout = () => setUserPhone("");

  /* POST /api/orders { name, phone, address, items,
                       payment: { type, channel, amount_now, trx_id, sender } }
     Server side (PHP phase): validate the advance (COD: 200–500),
     create/link the account by mobile number, store the order with
     payment_status = "pending" and order_status = "pending_verification".
     Admin verifies the TrxID against the bKash / Nagad / bank statement
     and flips payment_status to "verified" (dashboard updates on
     GET /api/orders). Guest checkout auto-creates the account here too,
     so every order is always keyed to a mobile number. */
  const apiPlaceOrder = draft => {
    const order = {
      ...draft,
      id: "SM-" + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toISOString(),
      paymentStatus: "pending",              /* -> "verified" after TrxID check */
      orderStatus: "pending_verification"    /* -> "confirmed" -> "delivered" */
    };
    if (!accounts[draft.phone]) {
      setAccounts(prev => prev[draft.phone] ? prev
        : { ...prev, [draft.phone]: { name: draft.name, phone: draft.phone, createdAt: order.createdAt } });
    }
    setUserPhone(draft.phone);
    setOrders(prev => [order, ...prev]);
    setBag([]);
    return order;
  };

  /* ---- admin actions (Admin panel; PHP: PATCH /api/admin/orders/:id) ---- */
  const adminUpdateOrder = (id, patch) =>
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o));
  const adminDeleteOrder = id => setOrders(prev => prev.filter(o => o.id !== id));
  const adminDeleteUser = phone => {
    setAccounts(prev => { const next = { ...prev }; delete next[phone]; return next; });
    if (userPhone === phone) setUserPhone("");
  };
  const adminResetDemo = () => { setOrders([]); setAccounts({}); setUserPhone(""); };

  if (page === "admin") return html`
  <div id="top">
    <${DepthBg} />
    <${AdminPanel} t=${t} lang=${lang} setLang=${setLang} theme=${theme}
      toggleTheme=${() => setTheme(theme === "dark" ? "light" : "dark")}
      orders=${orders} accounts=${accounts}
      onUpdateOrder=${adminUpdateOrder} onDeleteOrder=${adminDeleteOrder}
      onDeleteUser=${adminDeleteUser} onResetDemo=${adminResetDemo}
      onExit=${goHome} />
  </div>`;

  return html`
  <div id="top">
    <${DepthBg} />
    <div className="app-shell">
    <${Nav} t=${t} lang=${lang} setLang=${setLang} theme=${theme}
      toggleTheme=${() => setTheme(theme === "dark" ? "light" : "dark")}
      bagCount=${bag.reduce((s, i) => s + i.qty, 0)}
      onBag=${() => setBagOpen(true)} onSearch=${() => setSearchOpen(true)}
      user=${user} onAccount=${() => setAccountOpen(true)}
      page=${page} onHome=${goHome} onSale=${goSale} onSection=${goSection} />
    ${page === "sale"
      ? html`<${SalePage} t=${t} lang=${lang}
          onAdd=${p => addToBag(p)} onView=${setViewing}
          onHome=${goHome} onSection=${goSection} />`
      : html`
    <${Hero} t=${t} lang=${lang}
      onAdd=${p => addToBag(p)} onView=${setViewing} />
    <${Marquee} t=${t} />
    <${Collection} t=${t} lang=${lang} cat=${cat} setCat=${setCat}
      onAdd=${p => addToBag(p)} onView=${setViewing} />
    <${Authenticity} t=${t} onHome=${goHome} />
    <${Services} t=${t} />`}
    <${Footer} t=${t} user=${user} onAccount=${() => setAccountOpen(true)}
      onHome=${goHome} onSale=${goSale} onSection=${goSection} />

    ${viewing && html`<${ProductModal} key=${viewing.id} t=${t} lang=${lang} p=${viewing}
      onClose=${() => setViewing(null)} onAdd=${addToBag} />`}
    ${bagOpen && html`<${BagDrawer} t=${t} lang=${lang} user=${user} bag=${bag} setQty=${setItemQty} removeItem=${removeItem}
      onClose=${() => setBagOpen(false)} onPlaceOrder=${apiPlaceOrder} onHome=${goHome}
      onOpenDashboard=${() => { setBagOpen(false); setAccountOpen(true); }}
      onBrowse=${() => goSection(null, "collection")} />`}
    ${accountOpen && html`<${AccountOverlay} t=${t} lang=${lang} user=${user} orders=${myOrders}
      onClose=${() => setAccountOpen(false)} onHome=${goHome}
      onRegister=${apiRegister} onLogin=${apiLogin} onLogout=${apiLogout}
      onBrowse=${() => goSection(null, "collection")} />`}
    ${searchOpen && html`<${SearchOverlay} t=${t} onClose=${() => setSearchOpen(false)}
      onView=${p => { setSearchOpen(false); setViewing(p); }} />`}
    ${toast && html`<div className="toast" role="status"><i>✓</i> ${toast}</div>`}
    </div>
  </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
