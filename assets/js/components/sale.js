"use strict";
/* SheikMart — the sale page (#sale).
   A page of its own, separate from the home page: the sale bar above
   the navbar, the nav "Sale" link and the footer link all open this
   page, and the logo (or "Back to home") returns to the home page.
   It lists the live offers from SALE (catalog.js) and every product
   carrying a salePrice below its discount price, at that sale
   price. When no sale is running
   it shows an empty state instead of stale prices.
   PHP phase: SALE + salePrice arrive from GET /api/sale. */
function SalePage({ t, lang, onAdd, onView, onHome, onProducts }) {
  const { live, countdown } = useSaleClock(t);
  const items = live ? visibleProducts().filter(p => salePriceOf(p)) : [];
  return html`
  <main className="sale-page">
    <section className="sale-hero"><span className="deco-ring deco-b" aria-hidden="true"></span><div className="wrap">
      <a className="sale-back" href="#top" onClick=${onHome}>${t.saleBack}</a>
      <div className="sale-head reveal">
        <span className="sale-page-chip">
          <span className="sale-dot" aria-hidden="true"></span>${SALE.label[lang]}
        </span>
        ${countdown && html`<span className="sale-count-pill">${countdown}</span>`}
      </div>
      <h2 className="reveal">${t.saleH1} <span className="serif-i">${t.saleH2}</span></h2>
      <p className="sec-sub sale-sub reveal">${t.saleSub}</p>
      ${live && html`
      <div className="sale-offers reveal">
        <p className="mono hero-kicker">${t.saleOffersH}</p>
        <ul>
          ${SALE.offers.map(o => html`
            <li key=${o.en}><span className="sale-tick" aria-hidden="true">✓</span>${o[lang]}</li>`)}
        </ul>
      </div>`}
    </div></section>
    <section className="sale-grid-sec"><div className="wrap">
      ${items.length
        ? html`<div className="grid">${items.map(p => html`
            <${ProductCard} key=${p.id} t=${t} lang=${lang} p=${p} sale=${true}
              onAdd=${onAdd} onView=${onView} />`)}</div>`
        : smCatalogPending() || SM_API.catalogError
          ? html`<${CatalogStatus} t=${t} />`
          : html`<p className="empty">${t.saleEmpty}</p>`}
      <p className="sale-all">
        <a href="#products" onClick=${onProducts}>${t.saleAll}</a>
      </p>
    </div></section>
  </main>`;
}
