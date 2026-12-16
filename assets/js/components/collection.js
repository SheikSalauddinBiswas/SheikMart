"use strict";
/* SheikMart — product cards + collection grid.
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

function Collection({ t, lang, cat, setCat, onAdd, onView }) {
  const list = visibleProducts().filter(p => cat === "all" || p.cat === cat);
  return html`
  <section id="collection"><span className="deco-ring deco-a" aria-hidden="true"></span><div className="wrap">
    <div className="sec-head reveal">
      <div>
        <p className="mono hero-kicker">${t.colKicker}</p>
        <h2>${t.colH1} <span className="serif-i">${t.colH2}</span></h2>
      </div>
      <p className="sec-sub">${t.colSub}</p>
    </div>
    <div className="filters">
      ${CATS.map(c => html`<button key=${c} className=${cat === c ? "on" : ""}
        onClick=${() => setCat(c)}>${c === "all" ? t.cats.all : catLabel(t, c)}</button>`)}
    </div>
    ${list.length
      ? html`<div className="grid">${list.map(p => html`
          <${ProductCard} key=${p.id} t=${t} lang=${lang} p=${p} onAdd=${onAdd} onView=${onView} />`)}</div>`
      : html`<p className="empty">${t.noResults}</p>`}
  </div></section>`;
}
