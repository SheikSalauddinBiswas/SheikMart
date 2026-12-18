"use strict";
/* SheikMart — shared bits: badge aura, theme-aware logo,
   ProductImage (watermark), tilt helpers, DepthBg, Nav.
   Loaded first of the component files; declares the React/htm
   globals the other component files use. */
const { useState, useEffect, useMemo, useRef } = React;
const html = htm.bind(React.createElement);

/* ---------------- components ---------------- */

/* Badge with a living background: coloured blobs drift behind the text,
   a satellite light orbits the border, hot badges shed rising embers.
   Deliberately NOT the white shine-bar sweep. */
function Aura() {
  return html`<span className="badge-aura" aria-hidden="true"><i></i><i></i><i></i><b></b><b></b><b></b></span>`;
}
function badgeFor(t, p) {
  if (p.stock <= 2) return { kind: "low", label: t.only(p.stock) };
  if (p.tag === "hot") return { kind: "hot", label: t.hot };
  if (p.tag === "best") return { kind: "best", label: t.best };
  if (p.tag === "new") return { kind: "new", label: t.newArrival };
  return { kind: "stock", label: t.inStock };
}
function Badge({ t, p }) {
  const b = badgeFor(t, p);
  const delay = (-parseInt(p.index, 10) * 0.73).toFixed(2) + "s";
  return html`<span className=${"badge badge-" + b.kind} style=${{ "--d": delay }}>
    <${Aura} /><span className="badge-dot" aria-hidden="true"></span><span className="badge-text">${b.label}</span>
  </span>`;
}
/* SheikMart SM logo: ONE img whose src follows the live theme —
   white+gold on dark, navy+gold on light. (The old dual-image CSS
   swap could leave the white mark showing on the light footer.)
   variant="onDark" pins the white+gold mark for the navy seal
   circles, which stay navy in both themes. */
function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setTheme(el.dataset.theme || "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return theme;
}
function LogoMark({ variant }) {
  const theme = useTheme();
  /* A logo uploaded in Admin → Site Edit replaces the built-in mark. */
  const src = SITE_ASSETS.logo || ((variant === "onDark" || theme !== "light")
    ? "assets/img/logo/logo-sm-dark.webp" : "assets/img/logo/logo-sm.webp");
  return html`<img className="brand-mark" src=${src} alt="" width="168" height="129" decoding="async" />`;
}
function LogoFull() {
  const theme = useTheme();
  const src = SITE_ASSETS.logoFull || SITE_ASSETS.logo || (theme !== "light"
    ? "assets/img/logo/logo-full-dark.webp" : "assets/img/logo/logo-full.webp");
  return html`<img className="foot-logo" src=${src} width="416" height="336" loading="lazy" decoding="async"
    alt="SheikMart — Premium Gadgets, Chattogram" />`;
}
/* Every SheikMart logo on the site is a way home: clicking it closes
   any overlay, returns to the home page and scrolls to the very top
   (App.goHome). Used by the nav brand, footer logo, authenticity
   seal, account header, bag drawer and order-success seal — anywhere
   the mark appears. The product-photo watermark is the one exception:
   it sits inside the product button, so it opens the product. */
function LogoHome({ t, onHome, className, variant, children }) {
  return html`<a className=${"logo-home" + (className ? " " + className : "")}
    href="#top" onClick=${onHome} aria-label=${t.homeLabel}>
    ${children || html`<${LogoMark} variant=${variant} />`}</a>`;
}

/* THE product image. Every product photo on the site — hero orbit stage
   and its peeks, collection cards, sale page, product modal, search
   results and bag thumbnails — renders through this component, so every
   product added later automatically carries the SheikMart watermark:
   many small SM marks tiled across the WHOLE photo (never a single
   centred mark), so no crop of a copied image escapes them. The marks
   are also baked into the product photo files themselves, so even a
   downloaded image file keeps its watermark without this overlay. */
function ProductImage({ p, alt, size, loading, imgKey }) {
  return html`<span className=${"wm-wrap" + (size ? " wm-" + size : "")}>
    <img key=${imgKey} className=${"prod fit-" + p.fit} src=${p.img} decoding="async"
      alt=${alt != null ? alt : p.alt} loading=${loading || "lazy"} draggable="false" />
    <span className="wm-tile" aria-hidden="true"></span>
  </span>`;
}

/* gentle 3D tilt for panels (checker, auth steps, services) */
function tiltMove(e) {
  if (e.pointerType === "touch") return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
  el.style.setProperty("--rx", ((0.5 - y) * 7).toFixed(2) + "deg");
}
function tiltReset(e) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}
/* ambient depth behind the whole page: static soft orbs + a tilted
   ring (no scroll parallax — that was the scroll jitter) */
function DepthBg() {
  return html`<div className="depth-bg" aria-hidden="true">
    <span className="depth-orb o1"></span><span className="depth-orb o2"></span>
    <span className="depth-orb o3"></span><span className="depth-ring"></span>
  </div>`;
}

/* Shared sale clock for the bar and the sale page: whether the sale
   is live right now, plus the countdown text when SALE.endsAt is set
   (empty string otherwise). Ticks every 30s only while an end time
   exists, so the bar and page switch off by themselves at the end. */
function useSaleClock(t) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!SALE.endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  let countdown = "";
  if (SALE.endsAt && saleIsLive(now)) {
    const ms = new Date(SALE.endsAt).getTime() - now;
    const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24,
          m = Math.floor(ms / 60000) % 60, u = t.saleUnits;
    countdown = t.saleEnds + " " + (d > 0 ? d + u[0] + " " : "") +
      h + u[1] + " " + m + u[2];
  }
  return { live: saleIsLive(now), countdown };
}

/* Sale / offer bar: sits ABOVE the navbar (the navbar is sticky, so a
   strip below it would either eat sticky space or scroll away oddly;
   above it is the first thing seen and disturbs nothing). It only
   renders while SALE (catalog.js) is live — otherwise Nav shows the
   normal top bar in the same slot. Offers rotate gently. Tapping the
   bar opens the SALE PAGE (#sale, components/sale.js) — a separate
   page of its own, not a section of the home page. */
function SaleBar({ t, lang, onSale }) {
  const offers = SALE.offers;
  const [idx, setIdx] = useState(0);
  const { live, countdown } = useSaleClock(t);
  const reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (offers.length < 2 || reduced) return;
    const id = setInterval(() => {
      if (!document.hidden) setIdx(i => (i + 1) % offers.length);
    }, 4500);
    return () => clearInterval(id);
  }, [offers.length, reduced]);
  if (!live) return html`<div className="topbar"><div className="wrap">
      <span className="mono"><span className="dot">●</span>${t.top}</span>
      <span className="mono right">${t.topR}</span>
    </div></div>`;
  return html`
    <a className="sale-bar" href=${SALE.href} onClick=${onSale} aria-label=${SALE.label[lang] + " — " + t.saleCta}>
      <span className="wrap sale-wrap">
        <span className="sale-chip"><span className="sale-dot" aria-hidden="true"></span>${SALE.label[lang]}</span>
        <span key=${idx} className="sale-offer">${offers[idx][lang]}</span>
        <span className="sale-side">${countdown
          ? html`<span className="sale-count">${countdown}</span>`
          : html`<span className="sale-cta">${t.saleCta} <span aria-hidden="true">→</span></span>`}</span>
      </span>
    </a>`;
}

function Nav({ t, lang, setLang, theme, toggleTheme, bagCount, onBag, onSearch, user, onAccount,
               page, onHome, onSale, onSection, onProducts }) {
  const saleLive = saleIsLive();
  return html`
  <div>
    ${saleLive
      ? html`<${SaleBar} t=${t} lang=${lang} onSale=${onSale} />`
      : html`<div className="topbar"><div className="wrap">
          <span className="mono"><span className="dot">●</span>${t.top}</span>
          <span className="mono right">${t.topR}</span>
        </div></div>`}
    <header className="nav"><div className="wrap">
      <a className="brand" href="#top" onClick=${onHome} aria-label=${t.homeLabel}><${LogoMark} /><span className="brand-word">${t.brandA}<b>${t.brandB}</b></span></a>
      <nav className="nav-links">
        <a className=${page === "products" || page === "category" ? "on" : ""}
          href="#products" onClick=${onProducts}
          aria-current=${page === "products" ? "page" : null}>${t.navProducts}</a>
        <a href="#collection" onClick=${e => onSection(e, "collection")}>${t.nav[0]}</a>
        ${saleLive && html`<a className=${"nav-sale" + (page === "sale" ? " on" : "")}
          href="#sale" onClick=${onSale} aria-current=${page === "sale" ? "page" : null}>${t.navSale}</a>`}
        <a href="#authenticity" onClick=${e => onSection(e, "authenticity")}>${t.nav[1]}</a>
        <a href="#concierge" onClick=${e => onSection(e, "concierge")}>${t.nav[2]}</a>
      </nav>
      <div className="nav-actions">
        <button className="icon-btn theme-btn" onClick=${toggleTheme}
          aria-label=${theme === "dark" ? t.toLight : t.toDark} title=${theme === "dark" ? t.toLight : t.toDark}>
          <svg className="ic-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
          <svg className="ic-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        </button>
        <button className="icon-btn lang-btn" onClick=${() => setLang(lang === "en" ? "bn" : "en")}
          aria-label="Switch language">${lang === "en" ? "বাংলা" : "EN"}</button>
        <button className="icon-btn" onClick=${onSearch} aria-label=${t.search}>
          <svg className="ic-search" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </button>
        <button className="account-btn" onClick=${onAccount}
          aria-label=${user ? t.dashboard : t.account} title=${user ? t.dashboard : t.login}>
          ${user && user.avatar
            ? html`<img className="acc-avatar" src=${user.avatar} alt="" />`
            : html`<svg className="acc-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>`}
          ${user && html`<span className="acc-dot" aria-hidden="true"></span>`}
          <span className="acc-name">${user ? user.name.split(" ")[0] : t.login}</span>
        </button>
        <button className="bag-btn" onClick=${onBag} aria-label=${t.bag + " (" + bagCount + ")"} title=${t.bag}>
          <svg className="bag-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21.5 7H6"/><circle cx="10" cy="20.6" r="1.5"/><circle cx="18" cy="20.6" r="1.5"/></svg>
          <span className="bag-word">${t.bag}</span>
          <span key=${bagCount} className="bag-count">${bagCount}</span></button>
      </div>
    </div></header>
  </div>`;
}
