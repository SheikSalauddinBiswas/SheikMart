"use strict";
/* SheikMart — app shell + state (assets/js/app.js) */
/* ---------------- app ---------------- */
function App() {
  /* Default view for every visitor: light mode + বাংলা. The
     navbar buttons switch to dark mode / English for the visit;
     nothing is remembered, so the next open starts light + বাংলা
     again, exactly as the owner asked. */
  const [lang, setLang] = useState("bn");
  const [theme, setTheme] = useState("light");
  const [bag, setBag] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState("");
  /* ---- pages: "home", "products", "category", "sale" and
     "admin" are separate pages ----
     The Products page lives at #products (navbar "Products" menu /
     footer open it) and each category has its own page at
     #category/<id> (a home-page category's "More" link opens it);
     the sale page lives at #sale (sale bar / nav / footer open it);
     home sections keep their anchors (#collection …). Logo clicks
     anywhere go home + top; section links clicked from another page
     come home first, then scroll. Back/forward work via hashchange.
     The ADMIN PANEL has no button anywhere on the storefront: it
     opens only when the address ends in /admin (sheikmart.cu.ma/admin
     — the .htaccess rewrite serves this page there) or #admin. */
  const isAdminRoute = () =>
    /\/admin\/?$/.test(window.location.pathname) ||
    window.location.hash === "#admin" || window.location.hash.indexOf("#admin/") === 0;
  const categoryRouteId = () => {
    const m = window.location.hash.match(/^#category\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  };
  const [page, setPage] = useState(() =>
    isAdminRoute() ? "admin"
    : window.location.hash === "#sale" ? "sale"
    : window.location.hash === "#products" ? "products"
    : categoryRouteId() ? "category" : "home");
  const [catPageId, setCatPageId] = useState(() => categoryRouteId() || "");
  const pageRef = useRef(page);
  /* ---- account + order store ----
     Live mode (PHP/MySQL backend answers): accounts and orders live
     ONLY in the database via api.js — register on one device, log
     in on another, and the admin sees every customer and order.
     Nothing is written to this browser, not even a session key:
     the server session cookie restores the dashboard. Demo mode
     (no backend at all): the same shapes persist in localStorage
     so the preview flow can be tested end-to-end. */
  /* Start EMPTY: browser-saved demo accounts/orders/session are
     only loaded once boot has confirmed this is the demo preview
     (no backend). On the live shop they are never shown. */
  const [accounts, setAccounts] = useState({});
  const [orders, setOrders] = useState([]);
  const [userPhone, setUserPhone] = useState("");
  const [dataReady, setDataReady] = useState(false);
  const [, setBootTick] = useState(0);
  useEffect(() => { if (SM_API.mode === "demo") saveDemo(DEMO_KEYS.accounts, accounts); }, [accounts]);
  useEffect(() => { if (SM_API.mode === "demo") saveDemo(DEMO_KEYS.orders, orders); }, [orders]);
  useEffect(() => {
    if (SM_API.mode === "demo") saveDemo(DEMO_KEYS.session, userPhone);
    else if (SM_API.mode === "live") {
      try { window.localStorage.removeItem(DEMO_KEYS.session); } catch (e) {}
    }
  }, [userPhone, dataReady]);

  /* The logo loading screen gets a hard budget: at most ~1.8s
     from navigation, whatever the database is doing. The public
     catalogue request starts from the HTML head (api.js), so on a
     healthy server it lands before React even mounts and the shop
     opens at once with real products — the moment the catalogue
     is applied, sm-boot-updated opens the shop, with no waiting
     for the cap and no waiting for the background session
     restore. If the catalogue is slower than the cap, the shop
     still opens — with a loading state where the categories go,
     never a falsely empty section and never sample/demo data on
     the live domain — and products fill in the instant the
     catalogue (or its auto-retry) answers. */
  const refreshAdminData = async () => {
    if (!smIsLive() || !SM_API.adminUser) return;
    try {
      const data = await smLoadAdminData();
      setOrders(data.orders);
      setAccounts(data.accounts);
    } catch (e) { /* panel keeps the last loaded lists */ }
  };
  useEffect(() => {
    let cancelled = false;
    let demoLoaded = false;
    let customerRestored = false;
    let adminDataLoaded = false;
    const budget = Math.max(0, 1800 - (window.performance ? performance.now() : 0));
    const cap = setTimeout(() => { if (!cancelled) setDataReady(true); }, budget);
    /* Runs on every boot stage (catalogue applied, session
       restored, retry state changed) and once on mount in case
       the catalogue beat React to it. */
    const onBoot = () => {
      if (cancelled) return;
      setBootTick(x => x + 1);
      if (SM_API.catalogLoaded || smIsDemo()) {
        clearTimeout(cap);
        setDataReady(true);
      }
      if (smIsDemo() && !demoLoaded) {
        /* Confirmed preview with no backend: only now may the
           browser-saved demo store load. */
        demoLoaded = true;
        setAccounts(loadDemo(DEMO_KEYS.accounts, {}));
        setOrders(loadDemo(DEMO_KEYS.orders, []));
        setUserPhone(loadDemo(DEMO_KEYS.session, ""));
      }
      if (smIsLive() && SM_API.customerChecked && !customerRestored) {
        /* Restore the customer dashboard from the server session
           (background step 2); the mobile number alone never
           unlocks it. A manual login that already happened wins. */
        customerRestored = true;
        const restored = SM_API.customerSession;
        if (restored) {
          setAccounts(prev => prev[restored.account.phone] ? prev
            : { [restored.account.phone]: restored.account });
          setOrders(prev => prev.length ? prev : restored.orders);
          setUserPhone(prev => prev || restored.account.phone);
        }
      }
      if (smIsLive() && SM_API.adminUser && !adminDataLoaded) {
        adminDataLoaded = true;
        refreshAdminData();
      }
    };
    window.addEventListener("sm-boot-updated", onBoot);
    onBoot();
    SM_API.ready.then(() => { if (!cancelled) onBoot(); });
    return () => {
      cancelled = true;
      clearTimeout(cap);
      window.removeEventListener("sm-boot-updated", onBoot);
    };
  }, []);
  const [accountOpen, setAccountOpen] = useState(false);
  const user = userPhone ? accounts[userPhone] : null;
  const myOrders = user ? orders.filter(o => o.phone === user.phone) : [];
  const t = STR[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);
  }, [theme]);

  /* No dependency list on purpose: cards mount outside page
     changes too ("More categories" unfolding, Products-page
     filters), and every fresh .reveal must be observed. */
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    if (!window.IntersectionObserver) { els.forEach(el => el.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px 10% 0px" });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  });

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

  /* ---- icon click animations, site-wide ----
     One delegated listener: tapping any control that carries an
     icon adds .ic-anim to it, and the CSS plays that icon's own
     animation — a full ~2s play in the admin panel, a lighter
     ~0.9s touch on the storefront (navbar first). The class
     outlives the tap, so the animation finishes even though the
     section/page changes underneath it. Text-only buttons and
     links are left alone. Reduced motion: nothing plays. */
  useEffect(() => {
    const onClick = e => {
      if (window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const el = e.target.closest && e.target.closest(
        "button, a, [role='switch'], .adm-stat, .adm-avatar, .adm-drop, .sale-tick");
      if (!el || el.disabled) return;
      const hasIcon = el.querySelector("svg, .brand-mark, .foot-logo") ||
        el.classList.contains("lang-btn") || el.classList.contains("x-btn") ||
        el.classList.contains("orbit-arrow") || el.classList.contains("adm-switch") ||
        el.classList.contains("adm-avatar") || el.classList.contains("adm-stat") ||
        el.classList.contains("sale-bar") || el.classList.contains("sale-tick") ||
        el.classList.contains("swatch") ||
        (el.parentElement && el.parentElement.classList.contains("qty"));
      if (!hasIcon) return;
      const inAdmin = !!el.closest(".adm-shell, .adm-login");
      el.classList.remove("ic-anim");
      void el.offsetWidth; /* restart the animation on a repeat tap */
      el.classList.add("ic-anim");
      clearTimeout(el._icTimer);
      el._icTimer = setTimeout(() => el.classList.remove("ic-anim"),
        inAdmin ? 2050 : 950);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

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
  }, [page, dataReady]);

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
  /* Navbar "Products" menu / footer: the Products page. */
  const goProducts = e => {
    if (e) e.preventDefault();
    closeOverlays();
    showPage("products");
    setHash("#products");
    scrollTop();
  };
  /* A home-page category's "More" link: that category's page. */
  const goCategory = (e, id) => {
    if (e) e.preventDefault();
    closeOverlays();
    setCatPageId(id);
    showPage("category");
    setHash("#category/" + encodeURIComponent(id));
    scrollTop();
  };
  /* Home-section link (nav, footer, "browse" buttons): from another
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
      } else if (hash === "#products") {
        if (pageRef.current !== "products") { closeOverlays(); showPage("products"); scrollTop(); }
      } else if (categoryRouteId()) {
        const id = categoryRouteId();
        setCatPageId(id);
        if (pageRef.current !== "category") { closeOverlays(); showPage("category"); scrollTop(); }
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
      : page === "products" ? STR[lang].navProducts + " — " + shop
      : page === "category" ? catLabel(STR[lang], catPageId) + " — " + shop
      : shop + " — " + STR[lang].h1a + " " + STR[lang].h1b + " " + STR[lang].h1c + " " + STR[lang].h1d;
  }, [page, lang, catPageId]);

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

  /* Sign up { name, phone, email, password } — the account is
     created PENDING and a 6-digit OTP is emailed from the site's
     own mail address; entering it (apiVerifyOtp) activates the
     account. Live mode keeps everything in the database, so the
     account works on every device and appears in Admin → Users
     (marked pending until verified). Demo mode has no mail
     server, so the OTP is shown on screen instead. */
  const bootGate = async () => {
    if (SM_API.mode === "unknown") await smWaitBoot();
    return SM_API.mode !== "unknown";
  };
  const connError = lang === "bn"
    ? "সংযোগে সমস্যা — আবার চেষ্টা করুন।"
    : "Connection problem — try again.";
  const demoOtpCode = () =>
    String(Math.floor(100000 + Math.random() * 900000));
  const apiRegister = async (name, phoneRaw, emailRaw, password, claimTrxId) => {
    if (!(await bootGate())) return { error: connError };
    const phone = normalizePhone(phoneRaw);
    const email = String(emailRaw || "").trim().toLowerCase();
    if (!validPhone(phone)) return { error: t.invalidPhone };
    if (!validEmail(email)) return { error: t.invalidEmail };
    if (!password || password.length < 4) return { error: t.passwordShort };
    if (smIsLive()) {
      try {
        const r = await smCustomerRegister(
          name.trim(), phone, email, password, claimTrxId);
        if (r.otpPending) return { ok: true, ...r };
        setAccounts(prev => ({ ...prev, [phone]: r.account }));
        setOrders(r.orders);
        setUserPhone(phone);
        showToast(r.account.name + " — " + t.dashboard);
        return { ok: true, account: r.account };
      } catch (e) {
        return { error: e.code === "email_exists" ? t.emailExists
          : e.code === "invalid_email" ? t.invalidEmail
          : /already|exists/i.test(e.message) ? t.accountExists
          : e.message };
      }
    }
    const existing = accounts[phone];
    if (existing && existing.status !== "pending" &&
        !(existing.email && !existing.verified)) {
      return { error: t.accountExists };
    }
    if (existing && existing.pass && existing.pass !== password) {
      return { error: t.accountExists };
    }
    if (Object.values(accounts).some(a =>
          a.phone !== phone && a.email === email)) {
      return { error: t.emailExists };
    }
    const code = demoOtpCode();
    const account = { name: name.trim(), phone, email, pass: password,
                      avatar: (existing && existing.avatar) || "",
                      addresses: (existing && existing.addresses) || [],
                      verified: false, status: "pending", demoOtp: code,
                      createdAt: (existing && existing.createdAt) ||
                        new Date().toISOString() };
    setAccounts(prev => ({ ...prev, [phone]: account }));
    return { ok: true, otpPending: true, emailMasked: maskEmail(email),
             mailSent: true, demoOtp: code };
  };

  /* Enter the emailed OTP — the pending account becomes active
     and the customer lands on their dashboard. */
  const apiVerifyOtp = async (phoneRaw, password, otp) => {
    if (!(await bootGate())) return { error: connError };
    const phone = normalizePhone(phoneRaw);
    if (smIsLive()) {
      try {
        const { account, orders: mine } =
          await smCustomerVerifyOtp(phone, password, otp);
        setAccounts(prev => ({ ...prev, [phone]: account }));
        setOrders(mine);
        setUserPhone(phone);
        showToast(t.accountActivated);
        return { ok: true, account };
      } catch (e) {
        return { error: e.code === "otp_wrong" ? t.otpWrong
          : e.code === "otp_expired" ? t.otpExpired
          : e.code === "otp_locked" ? t.otpLocked
          : /wrong password/i.test(e.message) ? t.wrongPassword
          : e.message };
      }
    }
    const account = accounts[phone];
    if (!account || (account.pass && account.pass !== password)) {
      return { error: t.wrongPassword };
    }
    if (account.verified || !account.email) {
      setUserPhone(phone);
      return { ok: true, account };
    }
    if (String(otp).replace(/\D/g, "") !== account.demoOtp) {
      return { error: t.otpWrong };
    }
    const active = { ...account, verified: true, status: "active",
                     demoOtp: "" };
    setAccounts(prev => ({ ...prev, [phone]: active }));
    setUserPhone(phone);
    showToast(t.accountActivated);
    return { ok: true, account: active };
  };

  const apiResendOtp = async (phoneRaw, password) => {
    if (!(await bootGate())) return { error: connError };
    const phone = normalizePhone(phoneRaw);
    if (smIsLive()) {
      try {
        const r = await smCustomerResendOtp(phone, password);
        return { ok: true, ...r };
      } catch (e) {
        return { error: /wrong password/i.test(e.message)
          ? t.wrongPassword : e.message };
      }
    }
    const account = accounts[phone];
    if (!account || (account.pass && account.pass !== password)) {
      return { error: t.wrongPassword };
    }
    const code = demoOtpCode();
    setAccounts(prev => ({ ...prev,
      [phone]: { ...account, demoOtp: code } }));
    return { ok: true, emailMasked: maskEmail(account.email),
             mailSent: true, demoOtp: code, cooldown: 0 };
  };

  /* Login { phone, password } — checked in the database in live
     mode, so an account created on the PC logs in on the phone
     too. A pending account (OTP never entered) is sent to the
     OTP step instead of the dashboard. */
  const apiLogin = async (phoneRaw, password) => {
    /* No boot gate (same rule as admin login): the login request
       goes straight to the database even while the product
       catalogue is still loading, and settles live-vs-demo
       itself. Only a non-JSON answer away from the live domain
       (no backend here — the preview) falls through to demo. */
    const phone = normalizePhone(phoneRaw);
    if (!validPhone(phone)) return { error: t.invalidPhone };
    if (SM_API.mode !== "demo") {
      try {
        const { account, orders: mine } = await smCustomerLogin(phone, password);
        setAccounts(prev => ({ ...prev, [phone]: account }));
        setOrders(mine);
        setUserPhone(phone);
        showToast(account.name + " — " + t.dashboard);
        return { ok: true, account };
      } catch (e) {
        if (e.code === "otp_pending") {
          return { ok: true, otpPending: true,
                   emailMasked: e.emailMasked || "",
                   mailSent: e.mailSent, resent: !!e.otpResent };
        }
        if (!(e.nonJson && !smIsLiveHost())) {
          return { error: /not found|no account/i.test(e.message) ? t.accountNotFound
            : /wrong password/i.test(e.message) ? t.wrongPassword
            : (e.isNetworkError || e.status >= 500) ? connError
            : e.message };
        }
        SM_API.mode = "demo";
        smBootUpdated();
      }
    }
    if (!accounts[phone]) return { error: t.accountNotFound };
    if (accounts[phone].pass && accounts[phone].pass !== password) {
      return { error: t.wrongPassword };
    }
    if (accounts[phone].email && !accounts[phone].verified) {
      return { ok: true, otpPending: true,
               emailMasked: maskEmail(accounts[phone].email),
               mailSent: true, demoOtp: accounts[phone].demoOtp || "" };
    }
    setUserPhone(phone);
    showToast(accounts[phone].name + " — " + t.dashboard);
    return { ok: true, account: accounts[phone] };
  };

  const apiLogout = () => {
    if (smIsLive()) smCustomerLogout();
    setUserPhone("");
  };

  /* ---- dashboard option 1: profile + address book ----
     (Option 2 is My orders.) Live mode: every save goes to the
     database through api.js and the fresh account + address
     book comes back, so the same photo/addresses show on every
     device and at checkout. Demo mode mirrors it in this
     browser's account record. Mobile number (login ID) and
     verified email never change here. */
  const [dashTabInit, setDashTabInit] = useState("profile");
  const openDashboard = tab => {
    setDashTabInit(tab || "profile");
    setAccountOpen(true);
  };
  const applyProfile = account => {
    setAccounts(prev => ({ ...prev, [account.phone]: account }));
    return { ok: true, account };
  };
  const profileError = e => ({ error: e.message || connError });
  /* Show the change the moment Save is tapped — new name, new
     photo, edited address — and let the database confirm behind
     it. Waiting for the server round-trip (then needing a
     refresh to see the update) is what made saving feel broken
     on slow hosting. The server's fresh account replaces the
     optimistic one when it answers; a failed save puts the
     previous account back and reports the error, so the screen
     never claims a save that did not happen. */
  const optimisticProfile = async (patch, save) => {
    const prevAccount = accounts[userPhone];
    if (prevAccount) {
      setAccounts(prev => ({ ...prev,
        [userPhone]: { ...prevAccount, ...patch } }));
    }
    try {
      return applyProfile(await save());
    } catch (e) {
      if (prevAccount) {
        setAccounts(prev => ({ ...prev, [userPhone]: prevAccount }));
      }
      return profileError(e);
    }
  };
  const demoAccountPatch = patch => {
    const account = { ...accounts[userPhone], ...patch };
    setAccounts(prev => ({ ...prev, [userPhone]: account }));
    return { ok: true, account };
  };
  const apiUpdateProfile = async name => {
    if (!user) return { error: connError };
    if (smIsLive()) {
      return optimisticProfile({ name: name.trim() },
        () => smCustomerProfileUpdate(name));
    }
    return demoAccountPatch({ name: name.trim() });
  };
  const apiChangePassword = async (currentPassword, newPassword) => {
    if (!user) return { error: connError };
    if (smIsLive()) {
      try {
        return applyProfile(
          await smCustomerChangePassword(currentPassword, newPassword));
      } catch (e) {
        return { error: /current password/i.test(e.message)
          ? t.wrongPassword : e.message };
      }
    }
    if (!user.pass || user.pass !== currentPassword) {
      return { error: t.wrongPassword };
    }
    return demoAccountPatch({ pass: newPassword });
  };
  /* dataUrl is already compressed small by the dashboard. */
  const apiUploadAvatar = async dataUrl => {
    if (!user) return { error: connError };
    if (smIsLive()) {
      /* The compressed photo shows at once; the stored path
         replaces the data URL when the upload confirms. */
      return optimisticProfile({ avatar: dataUrl },
        () => smCustomerAvatarUpload(dataUrl));
    }
    return demoAccountPatch({ avatar: dataUrl });
  };
  const apiRemoveAvatar = async () => {
    if (!user) return { error: connError };
    if (smIsLive()) {
      return optimisticProfile({ avatar: "" },
        () => smCustomerAvatarRemove());
    }
    return demoAccountPatch({ avatar: "" });
  };
  const demoAddresses = () =>
    (accounts[userPhone] && accounts[userPhone].addresses) || [];
  /* The address book as it will look after this save — used for
     the instant on-screen update in live mode and as the stored
     result in demo mode. A new address carries a temporary id
     until the server answer brings the real one. */
  const nextAddressList = address => {
    const list = demoAddresses().slice();
    const makeDefault = address.isDefault || list.length === 0;
    let next = list.map(a => makeDefault ? { ...a, isDefault: false } : a);
    if (address.id) {
      next = next.map(a => a.id === address.id
        ? { ...a, ...address,
            isDefault: makeDefault ? true : a.isDefault } : a);
    } else {
      next = next.concat([{ ...address,
        id: "addr-" + Date.now().toString(36),
        isDefault: makeDefault }]);
    }
    return next;
  };
  const apiSaveAddress = async address => {
    if (!user) return { error: connError };
    if (!address.id && demoAddresses().length >= 10) {
      return { error: t.tooManyAddresses };
    }
    if (smIsLive()) {
      return optimisticProfile(
        { addresses: nextAddressList(address) },
        () => smCustomerAddressSave(address));
    }
    return demoAccountPatch({ addresses: nextAddressList(address) });
  };
  const apiDeleteAddress = async id => {
    if (!user) return { error: connError };
    const removed = demoAddresses().find(a => a.id === id);
    let next = demoAddresses().filter(a => a.id !== id);
    if (removed && removed.isDefault && next.length) {
      next = next.map((a, i) => ({ ...a, isDefault: i === 0 }));
    }
    if (smIsLive()) {
      return optimisticProfile({ addresses: next },
        () => smCustomerAddressDelete(id));
    }
    return demoAccountPatch({ addresses: next });
  };
  const apiSetDefaultAddress = async id => {
    if (!user) return { error: connError };
    const next = demoAddresses()
      .map(a => ({ ...a, isDefault: a.id === id }));
    if (smIsLive()) {
      return optimisticProfile({ addresses: next },
        () => smCustomerAddressDefault(id));
    }
    return demoAccountPatch({ addresses: next });
  };

  /* Place order { name, phone, address, items, payment }.
     Live mode stores it in the database (payment_status "pending"
     until the admin verifies the TrxID) and creates/links the
     customer by mobile number, so the order is in Admin → Orders
     and in the customer's dashboard on any device. */
  const mirrorSavedAddress = draft => {
    if (!draft.saveAddress) return;
    setAccounts(prev => {
      const account = prev[draft.phone];
      if (!account) return prev;
      const list = account.addresses || [];
      if (list.length >= 10 || list.some(a =>
            a.address === draft.address && a.phone === draft.phone)) {
        return prev;
      }
      return { ...prev, [draft.phone]: { ...account,
        addresses: list.concat([{
          id: "addr-" + Date.now().toString(36), label: "Home",
          name: draft.name, phone: draft.phone,
          address: draft.address, area: "",
          isDefault: list.length === 0 }]) } };
    });
  };
  const apiPlaceOrder = async draft => {
    if (!(await bootGate())) throw new Error(connError);
    if (smIsLive()) {
      const order = await smPlaceOrder(draft);
      setAccounts(prev => prev[draft.phone] ? prev
        : { ...prev, [draft.phone]: { name: draft.name, phone: draft.phone, avatar: "", addresses: [], createdAt: order.createdAt } });
      mirrorSavedAddress(draft);
      setUserPhone(draft.phone);
      setOrders(prev => [order, ...prev.filter(o => o.id !== order.id)]);
      setBag([]);
      return order;
    }
    const order = {
      ...draft,
      id: "SM-" + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toISOString(),
      paymentStatus: "pending",              /* -> "verified" after TrxID check */
      orderStatus: "pending_verification"    /* -> "confirmed" -> "delivered" */
    };
    if (!accounts[draft.phone]) {
      setAccounts(prev => prev[draft.phone] ? prev
        : { ...prev, [draft.phone]: { name: draft.name, phone: draft.phone, avatar: "", addresses: [], createdAt: order.createdAt } });
    }
    mirrorSavedAddress(draft);
    setUserPhone(draft.phone);
    setOrders(prev => [order, ...prev]);
    setBag([]);
    return order;
  };

  /* ---- admin actions (live mode writes through to the database;
     a failed database write is reported and the lists reload from
     the server, so the panel never shows a save that did not
     happen. Deletes land in the 1-day trash, not oblivion.) ---- */
  const adminDbError = e => {
    showToast("Database: " + (e.message || "save failed"));
    refreshAdminData();
  };
  const adminUpdateOrder = (id, patch) => {
    const order = orders.find(o => o.id === id);
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o));
    if (smIsLive()) {
      if (!order || !order.dbId) { adminDbError(new Error("order not in database")); return; }
      const body = { id: order.dbId };
      if (patch.paymentStatus) body.payment_status = patch.paymentStatus;
      if (patch.orderStatus) body.order_status = patch.orderStatus;
      smFetch("order_update", { body }).catch(adminDbError);
    }
  };
  const adminDeleteOrder = id => {
    const order = orders.find(o => o.id === id);
    setOrders(prev => prev.filter(o => o.id !== id));
    if (smIsLive()) {
      if (!order || !order.dbId) { adminDbError(new Error("order not in database")); return; }
      smFetch("order_delete", { body: { id: order.dbId } }).catch(adminDbError);
    } else if (order) {
      addDemoTrash("order", order.id + " — " + order.name, order);
    }
  };
  const adminDeleteUser = phone => {
    const account = accounts[phone];
    setAccounts(prev => { const next = { ...prev }; delete next[phone]; return next; });
    if (userPhone === phone) setUserPhone("");
    if (smIsLive()) {
      smFetch("customer_delete", { body: { phone } }).catch(adminDbError);
    } else if (account) {
      addDemoTrash("customer", account.name + " (" + phone + ")", account);
    }
  };
  /* Demo trash restore for orders/customers (live restores happen
     in MySQL and the panel reloads the lists). */
  const onTrashRestoreDemo = (type, payload) => {
    if (type === "order") {
      setOrders(prev => prev.some(o => o.id === payload.id)
        ? prev : [payload].concat(prev));
    } else if (type === "customer") {
      setAccounts(prev => ({ ...prev, [payload.phone]: payload }));
    }
  };
  const adminResetDemo = () => { setOrders([]); setAccounts({}); setUserPhone(""); };
  /* Admin logged in/out inside the panel: pull the database lists. */
  const onAdminAuthChange = () => { refreshAdminData(); };

  if (!dataReady) return html`
  <div id="top">
    <${DepthBg} />
    <div className="app-loading" role="status" aria-label="Loading">
      <${LogoMark} />
      <span>${STR.en.brandA}<b>${STR.en.brandB}</b></span>
    </div>
  </div>`;

  if (page === "admin") return html`
  <div id="top">
    <${DepthBg} />
    <${AdminPanel} t=${t} lang=${lang} setLang=${setLang} theme=${theme}
      toggleTheme=${() => setTheme(theme === "dark" ? "light" : "dark")}
      orders=${orders} accounts=${accounts}
      onUpdateOrder=${adminUpdateOrder} onDeleteOrder=${adminDeleteOrder}
      onDeleteUser=${adminDeleteUser} onResetDemo=${adminResetDemo}
      onAdminAuthChange=${onAdminAuthChange}
      onTrashRestoreDemo=${onTrashRestoreDemo}
      refreshAdminData=${refreshAdminData}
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
      user=${user} onAccount=${() => openDashboard("profile")}
      page=${page} onHome=${goHome} onSale=${goSale} onSection=${goSection}
      onProducts=${goProducts} />
    ${page === "sale"
      ? html`<${SalePage} t=${t} lang=${lang}
          onAdd=${p => addToBag(p)} onView=${setViewing}
          onHome=${goHome} onProducts=${goProducts} />`
      : page === "products"
      ? html`<${ProductsPage} t=${t} lang=${lang}
          onAdd=${p => addToBag(p)} onView=${setViewing} onHome=${goHome} />`
      : page === "category"
      ? html`<${CategoryPage} key=${catPageId} t=${t} lang=${lang} catId=${catPageId}
          onAdd=${p => addToBag(p)} onView=${setViewing} onProducts=${goProducts} />`
      : html`
    <${Hero} t=${t} lang=${lang}
      onAdd=${p => addToBag(p)} onView=${setViewing} />
    <${Marquee} t=${t} />
    <${Collection} t=${t} lang=${lang}
      onAdd=${p => addToBag(p)} onView=${setViewing} onCategory=${goCategory} />
    <${Authenticity} t=${t} onHome=${goHome} />
    <${Services} t=${t} />`}
    <${Footer} t=${t} user=${user} onAccount=${() => openDashboard("profile")}
      onHome=${goHome} onSale=${goSale} onSection=${goSection}
      onProducts=${goProducts} />

    ${viewing && html`<${ProductModal} key=${viewing.id} t=${t} lang=${lang} p=${viewing}
      onClose=${() => setViewing(null)} onAdd=${addToBag} />`}
    ${bagOpen && html`<${BagDrawer} t=${t} lang=${lang} user=${user} bag=${bag} setQty=${setItemQty} removeItem=${removeItem}
      onClose=${() => setBagOpen(false)} onPlaceOrder=${apiPlaceOrder} onHome=${goHome}
      onOpenDashboard=${() => { setBagOpen(false); openDashboard("orders"); }}
      onBrowse=${() => goProducts(null)} />`}
    ${accountOpen && html`<${AccountOverlay} t=${t} lang=${lang} user=${user} orders=${myOrders}
      initialTab=${dashTabInit}
      onClose=${() => setAccountOpen(false)} onHome=${goHome}
      onRegister=${apiRegister} onLogin=${apiLogin} onLogout=${apiLogout}
      onVerifyOtp=${apiVerifyOtp} onResendOtp=${apiResendOtp}
      onUpdateProfile=${apiUpdateProfile}
      onChangePassword=${apiChangePassword}
      onUploadAvatar=${apiUploadAvatar} onRemoveAvatar=${apiRemoveAvatar}
      onSaveAddress=${apiSaveAddress} onDeleteAddress=${apiDeleteAddress}
      onSetDefaultAddress=${apiSetDefaultAddress}
      onBrowse=${() => goProducts(null)} />`}
    ${searchOpen && html`<${SearchOverlay} t=${t} onClose=${() => setSearchOpen(false)}
      onView=${p => { setSearchOpen(false); setViewing(p); }} />`}
    ${toast && html`<div className="toast" role="status"><i>✓</i> ${toast}</div>`}
    </div>
  </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
