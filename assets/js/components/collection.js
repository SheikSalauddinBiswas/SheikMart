"use strict";
/* SheikMart — product cards, the home page's category-wise
   collection, the Products page (#products — every product, with
   sorting + filters) and each category's own page
   (#category/<id> — every product in that category).
   Three prices (store.js): normally the card charges the
   discountPrice with the regular price struck through; while a
   sale is live (or on the sale page, sale=true) it charges the
   salePrice instead. Viewing / adding always uses the price
   the card shows. */
function ProductCard({ t, lang, p, onAdd, onView, sale }) {
  const { live } = useSaleClock(t);
  const viewP = pricedProduct(p, sale || live);
  const onSale = viewP.priceKind === "sale";
  const reduced = !!viewP.wasPrice;
  const tilt = e => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", ((x - 0.5) * 13).toFixed(2) + "deg");
    el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
    el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    el.style.setProperty("--tx", ((x - 0.5) * -14).toFixed(1) + "px");
    el.style.setProperty("--ty", ((y - 0.5) * -10).toFixed(1) + "px");
    el.style.setProperty("--glare", "1");
  };
  const untilt = e => {
    const el = e.currentTarget;
    ["--rx", "--ry", "--tx", "--ty"].forEach(k => el.style.setProperty(k, k.includes("t") ? "0px" : "0deg"));
    el.style.setProperty("--glare", "0");
  };
  return html`
  <article className="card reveal">
    <button className="card-plinth" onClick=${() => onView(viewP)} aria-label=${p.name}
      onPointerMove=${tilt} onPointerLeave=${untilt}>
      <span className="card-shadow" aria-hidden="true"></span>
      <span className="plinth-face" style=${{ background: p.bg }}>
        <${ProductImage} p=${p} />
      </span>
      <span className="card-index has-aura" style=${{ "--badge-hue": p.hue }}><${Aura} /><span className="badge-text">${p.brand.toUpperCase()}</span></span>
      <span className="card-badge"><${Badge} t=${t} p=${p} /></span>
      ${onSale && html`<span className="sale-off">−${Math.round((1 - viewP.price / p.price) * 100)}%</span>`}
    </button>
    <div className="card-body">
      <span className="mono card-cat">${catLabel(t, p.cat)}</span>
      <h3 className="card-name">${p.name}</h3>
      <p className="card-line">${p.line[lang]}</p>
      <div className="card-foot">
        ${reduced
          ? html`<div className="card-price sale-price">${taka(viewP.price)}<s>${taka(p.price)}</s>
              <small>${t.save} ${taka(p.price - viewP.price)} · EMI</small></div>`
          : html`<div className="card-price">${taka(p.price)}<small>${t.from} · EMI</small></div>`}
        <div className="card-actions">
          <button className="btn-view" onClick=${() => onView(viewP)}>${t.view}</button>
          <button className="btn-add" onClick=${() => onAdd(viewP)}>${t.add}</button>
        </div>
      </div>
    </div>
  </article>`;
}

/* Compact horizontal card for the home page's category rows:
   two per category, so the home page stays short. Words on the
   buttons on desktop, eye / cart icons on phones (like the hero
   slider), so both actions always fit. */
function MiniCard({ t, lang, p, onAdd, onView }) {
  const { live } = useSaleClock(t);
  const viewP = pricedProduct(p, live);
  const onSale = viewP.priceKind === "sale";
  const reduced = !!viewP.wasPrice;
  return html`
  <article className="mini-card reveal">
    <button className="mini-thumb" style=${{ background: p.bg }}
      onClick=${() => onView(viewP)} aria-label=${p.name}>
      <${ProductImage} p=${p} />
      ${onSale && html`<span className="sale-off mini-off">−${Math.round((1 - viewP.price / p.price) * 100)}%</span>`}
    </button>
    <div className="mini-body">
      <span className="mono card-cat">${p.brand} · ${catLabel(t, p.cat)}</span>
      <h3 className="mini-name">${p.name}</h3>
      <p className="mini-line">${p.line[lang]}</p>
      ${p.stock <= 2 && html`<p className="mini-stock">${t.only(p.stock)}</p>`}
      <div className="mini-foot">
        ${reduced
          ? html`<div className="card-price sale-price">${taka(viewP.price)}<s>${taka(p.price)}</s>
              <small>${t.save} ${taka(p.price - viewP.price)} · EMI</small></div>`
          : html`<div className="card-price">${taka(p.price)}<small>${t.from} · EMI</small></div>`}
        <div className="card-actions mini-actions">
          <button className="btn-view mini-btn" onClick=${() => onView(viewP)}
            aria-label=${t.view + " — " + p.name} title=${t.view}>
            <span className="btn-label">${t.view}</span>
            <svg className="btn-ic ic-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button className="btn-add mini-btn" onClick=${() => onAdd(viewP)}
            aria-label=${t.add + " — " + p.name} title=${t.add}>
            <span className="btn-label">${t.add}</span>
            <svg className="btn-ic bag-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21.5 7H6"/><circle cx="10" cy="20.6" r="1.5"/><circle cx="18" cy="20.6" r="1.5"/></svg>
          </button>
        </div>
      </div>
    </div>
  </article>`;
}

/* While the database catalogue is still loading (or auto-retrying
   after a slow/failed first request), the shop shows this loading
   state — never "nothing in this category", which is only true
   once the database has answered. The snapshot normally replaces
   it with real products at ~2s; past 5s with nothing to show, an
   honest error with a Try again button (no page refresh). */
function CatalogStatus({ t }) {
  if (SM_API.catalogError) return html`
  <div className="catalog-status" role="alert">
    <p className="empty catalog-status-text">${t.loadFailed}</p>
    <button className="btn-view catalog-retry"
      onClick=${() => smRetryCatalog()}>${t.retryLoad}</button>
  </div>`;
  return html`
  <div className="catalog-status" role="status" aria-label=${t.loadingProducts}>
    <div className="cat-grid" aria-hidden="true">
      ${[0, 1].map(i => html`
      <div className="mini-card skeleton-card" key=${i}>
        <span className="skeleton-thumb"></span>
        <span className="skeleton-lines">
          <i className="skeleton-line w40"></i>
          <i className="skeleton-line w85"></i>
          <i className="skeleton-line w65"></i>
          <i className="skeleton-line w30"></i>
        </span>
      </div>`)}
    </div>
    <p className="catalog-loading-text">
      <span className="catalog-spinner" aria-hidden="true"></span>
      ${t.loadingProducts}
    </p>
  </div>`;
}

/* Visible products grouped by category, in the admin's category
   order. Categories with nothing in them are skipped; a product
   filed under a hidden/removed category still gets its group, so
   nothing silently vanishes from the home page. */
function categoryGroups() {
  const products = visibleProducts();
  const groups = sortedCategories().filter(c => c.active)
    .map(c => ({ cat: c, items: products.filter(p => p.cat === c.id) }))
    .filter(g => g.items.length);
  const known = new Set(groups.map(g => g.cat.id));
  products.forEach(p => {
    if (known.has(p.cat)) return;
    known.add(p.cat);
    const c = CATEGORIES.find(x => x.id === p.cat) || { id: p.cat, en: p.cat, bn: p.cat };
    groups.push({ cat: c, items: products.filter(x => x.cat === p.cat) });
  });
  return groups;
}

/* Home page collection: category-wise, TWO products per category.
   A category holding more than two gets a "More" link opening
   that category's own page with all of them. Only the first four
   categories show at first — "More categories" unfolds the rest
   in place, so the home page never grows too long. */
const HOME_CATEGORIES = 4;
function Collection({ t, lang, onAdd, onView, onCategory }) {
  const [expanded, setExpanded] = useState(false);
  const groups = categoryGroups();
  const shown = expanded ? groups : groups.slice(0, HOME_CATEGORIES);
  return html`
  <section id="collection"><span className="deco-ring deco-a" aria-hidden="true"></span><div className="wrap">
    <div className="sec-head reveal">
      <div>
        <p className="mono hero-kicker">${t.colKicker}</p>
        <h2>${t.colH1} <span className="serif-i">${t.colH2}</span></h2>
      </div>
      <p className="sec-sub">${t.colSub}</p>
    </div>
    ${groups.length ? shown.map(({ cat, items }) => html`
    <div className="cat-block" key=${cat.id}>
      <div className="cat-head reveal">
        <h3 className="cat-title">
          <a href=${"#category/" + encodeURIComponent(cat.id)}
            onClick=${e => onCategory(e, cat.id)}>${catLabel(t, cat.id)}</a>
          <span className="cat-count">${t.countLabel(items.length)}</span>
        </h3>
        ${items.length > 2 && html`
        <a className="cat-more" href=${"#category/" + encodeURIComponent(cat.id)}
          onClick=${e => onCategory(e, cat.id)}>${t.more} <span aria-hidden="true">→</span></a>`}
      </div>
      <div className="cat-grid">
        ${items.slice(0, 2).map(p => html`
          <${MiniCard} key=${p.id} t=${t} lang=${lang} p=${p} onAdd=${onAdd} onView=${onView} />`)}
      </div>
    </div>`)
    : smCatalogPending() || SM_API.catalogError
      ? html`<${CatalogStatus} t=${t} />`
      : html`<p className="empty">${t.noResults}</p>`}
    ${groups.length > HOME_CATEGORIES && html`
    <p className="more-cats">
      <button className="btn-view more-cats-btn" aria-expanded=${expanded}
        onClick=${() => setExpanded(!expanded)}>
        ${expanded ? t.fewerCategories : t.moreCategories}
        <span aria-hidden="true">${expanded ? " ↑" : " ↓"}</span>
      </button>
    </p>`}
  </div></section>`;
}

/* Sorting + filters shared by the Products page and a category
   page. Prices compared are the prices visitors actually pay
   (discount price normally, sale price while a sale is live). */
function ShopTools({ t, lang, base, cat, setCat, lockedCat, state, setState, resultCount }) {
  const { live } = useSaleClock(t);
  const brands = [...new Set(base.map(p => p.brand).filter(Boolean))].sort();
  const set = patch => setState(prev => ({ ...prev, ...patch }));
  const dirty = state.q || state.brand || state.minP || state.maxP ||
    state.stockOnly || state.saleOnly || state.sort !== "featured" ||
    (!lockedCat && cat !== "all");
  const clear = () => {
    setState({ q: "", brand: "", minP: "", maxP: "",
               stockOnly: false, saleOnly: false, sort: "featured" });
    if (!lockedCat) setCat("all");
  };
  return html`
  <div className="shop-tools">
    <div className="shop-row">
      <label className="shop-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input value=${state.q} onInput=${e => set({ q: e.target.value })}
          placeholder=${t.searchProductsPh} aria-label=${t.searchProductsPh} />
      </label>
      <label className="shop-field shop-sort">
        <span>${t.sortLabel}</span>
        <select value=${state.sort} onChange=${e => set({ sort: e.target.value })}>
          <option value="featured">${t.sortFeatured}</option>
          <option value="price-asc">${t.sortPriceAsc}</option>
          <option value="price-desc">${t.sortPriceDesc}</option>
          <option value="name-asc">${t.sortNameAsc}</option>
          <option value="name-desc">${t.sortNameDesc}</option>
          <option value="discount">${t.sortDiscount}</option>
        </select>
      </label>
    </div>
    ${!lockedCat && html`
    <div className="filters shop-cats">
      ${CATS.map(c => html`<button key=${c} className=${cat === c ? "on" : ""}
        aria-pressed=${cat === c}
        onClick=${() => setCat(c)}>${c === "all" ? t.cats.all : catLabel(t, c)}</button>`)}
    </div>`}
    <div className="shop-row shop-filters">
      <label className="shop-field">
        <span>${t.brandLabel}</span>
        <select value=${state.brand} onChange=${e => set({ brand: e.target.value })}>
          <option value="">${t.allBrands}</option>
          ${brands.map(b => html`<option key=${b} value=${b}>${b}</option>`)}
        </select>
      </label>
      <div className="shop-field">
        <span>${t.priceLabel}</span>
        <div className="price-range">
          <input type="number" min="0" inputMode="numeric" value=${state.minP}
            placeholder=${t.minPricePh} aria-label=${t.priceLabel + " — " + t.minPricePh}
            onInput=${e => set({ minP: e.target.value })} />
          <i aria-hidden="true">–</i>
          <input type="number" min="0" inputMode="numeric" value=${state.maxP}
            placeholder=${t.maxPricePh} aria-label=${t.priceLabel + " — " + t.maxPricePh}
            onInput=${e => set({ maxP: e.target.value })} />
        </div>
      </div>
      <button className=${"shop-toggle" + (state.stockOnly ? " on" : "")}
        aria-pressed=${state.stockOnly}
        onClick=${() => set({ stockOnly: !state.stockOnly })}>${t.inStockOnly}</button>
      ${live && html`
      <button className=${"shop-toggle" + (state.saleOnly ? " on" : "")}
        aria-pressed=${state.saleOnly}
        onClick=${() => set({ saleOnly: !state.saleOnly })}>${t.onSaleOnly}</button>`}
      ${dirty && html`
      <button className="shop-clear" onClick=${clear}>${t.clearFilters} ✕</button>`}
    </div>
    <p className="shop-count" role="status">${t.countLabel(resultCount)}</p>
  </div>`;
}

function useShopList(t, base, cat, state) {
  const { live } = useSaleClock(t);
  const q = state.q.trim().toLowerCase();
  const min = state.minP === "" ? null : Number(state.minP);
  const max = state.maxP === "" ? null : Number(state.maxP);
  const list = base.filter(p => {
    if (cat !== "all" && p.cat !== cat) return false;
    if (state.brand && p.brand !== state.brand) return false;
    if (state.stockOnly && !(p.stock > 0)) return false;
    if (state.saleOnly && !(live && salePriceOf(p))) return false;
    const price = pricedProduct(p, live).price;
    if (min != null && !isNaN(min) && price < min) return false;
    if (max != null && !isNaN(max) && price > max) return false;
    if (q && !(p.name + " " + p.brand + " " + catLabel(t, p.cat))
        .toLowerCase().includes(q)) return false;
    return true;
  });
  const priceOf = p => pricedProduct(p, live).price;
  const savingOf = p => p.price > 0 ? (p.price - priceOf(p)) / p.price : 0;
  switch (state.sort) {
    case "price-asc":  list.sort((a, b) => priceOf(a) - priceOf(b)); break;
    case "price-desc": list.sort((a, b) => priceOf(b) - priceOf(a)); break;
    case "name-asc":   list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case "name-desc":  list.sort((a, b) => b.name.localeCompare(a.name)); break;
    case "discount":   list.sort((a, b) => savingOf(b) - savingOf(a)); break;
  }
  return list;
}

const SHOP_DEFAULTS = { q: "", brand: "", minP: "", maxP: "",
                        stockOnly: false, saleOnly: false, sort: "featured" };

/* The Products page (#products): every product on one page, with
   category / brand / price / stock / sale filters and sorting
   (price low → high and friends). Opened from the navbar
   "Products" menu and the footer. */
function ProductsPage({ t, lang, onAdd, onView, onHome }) {
  const [cat, setCat] = useState("all");
  const [state, setState] = useState(SHOP_DEFAULTS);
  const base = visibleProducts();
  const list = useShopList(t, base, cat, state);
  return html`
  <main className="shop-page">
    <section className="shop-hero"><span className="deco-ring deco-b" aria-hidden="true"></span><div className="wrap">
      <a className="sale-back" href="#top" onClick=${onHome}>${t.saleBack}</a>
      <p className="mono hero-kicker shop-kicker reveal">${t.productsKicker}</p>
      <h2 className="reveal">${t.productsH1} <span className="serif-i">${t.productsH2}</span></h2>
      <p className="sec-sub shop-sub reveal">${t.productsSub}</p>
      <${ShopTools} t=${t} lang=${lang} base=${base} cat=${cat} setCat=${setCat}
        state=${state} setState=${setState} resultCount=${list.length} />
    </div></section>
    <section className="shop-grid-sec"><div className="wrap">
      ${list.length
        ? html`<div className="grid grid-plain">${list.map(p => html`
            <${ProductCard} key=${p.id} t=${t} lang=${lang} p=${p}
              onAdd=${onAdd} onView=${onView} />`)}</div>`
        : smCatalogPending() || SM_API.catalogError
          ? html`<${CatalogStatus} t=${t} />`
          : html`<p className="empty">${t.noResults}</p>`}
    </div></section>
  </main>`;
}

/* One category's own page (#category/<id>): every product in the
   category — where a home-page category's "More" link lands.
   Same sorting + filters, with the category itself fixed. */
function CategoryPage({ t, lang, catId, onAdd, onView, onProducts }) {
  const [state, setState] = useState(SHOP_DEFAULTS);
  const base = visibleProducts().filter(p => p.cat === catId);
  const list = useShopList(t, base, catId, state);
  return html`
  <main className="shop-page">
    <section className="shop-hero"><span className="deco-ring deco-b" aria-hidden="true"></span><div className="wrap">
      <a className="sale-back" href="#products" onClick=${onProducts}>${t.backToProducts}</a>
      <p className="mono hero-kicker shop-kicker reveal">${t.categoryKicker}</p>
      <h2 className="reveal">${catLabel(t, catId)}</h2>
      <p className="sec-sub shop-sub reveal">${smCatalogPending()
        ? t.loadingProducts : t.countLabel(base.length)}</p>
      <${ShopTools} t=${t} lang=${lang} base=${base} cat=${catId} lockedCat=${catId}
        state=${state} setState=${setState} resultCount=${list.length} />
    </div></section>
    <section className="shop-grid-sec"><div className="wrap">
      ${list.length
        ? html`<div className="grid grid-plain">${list.map(p => html`
            <${ProductCard} key=${p.id} t=${t} lang=${lang} p=${p}
              onAdd=${onAdd} onView=${onView} />`)}</div>`
        : smCatalogPending() || SM_API.catalogError
          ? html`<${CatalogStatus} t=${t} />`
          : html`<p className="empty">${t.noResults}</p>`}
    </div></section>
  </main>`;
}
