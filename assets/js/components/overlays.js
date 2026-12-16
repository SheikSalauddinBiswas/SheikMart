"use strict";
/* SheikMart — product modal + search overlay */
function ProductModal({ t, lang, p, onClose, onAdd }) {
  const [finish, setFinish] = useState(0);
  const [variant, setVariant] = useState(0);
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const photos = [p.img].concat(p.gallery || []);
  const shown = { ...p, img: photos[Math.min(photo, photos.length - 1)] };
  const price = p.price + p.variants[variant][1];
  return html`
  <div>
    <div className="scrim" onClick=${onClose}></div>
    <div className="modal" role="dialog" aria-modal="true" aria-label=${p.name}>
      <div className="modal-box">
        <div className="modal-img" style=${{ background: p.bg }}>
          <${ProductImage} p=${shown} loading="eager" imgKey=${shown.img} />
          <span className="card-index has-aura" style=${{ "--badge-hue": p.hue }}><${Aura} /><span className="badge-text">${p.brand.toUpperCase()}</span></span>
          ${photos.length > 1 && html`
          <span className="modal-thumbs">
            ${photos.map((src, i) => html`
              <button key=${i} type="button" className=${i === photo ? "on" : ""}
                aria-label=${p.name + " " + (i + 1)} onClick=${() => setPhoto(i)}>
                <${ProductImage} p=${{ img: src, fit: p.fit, alt: "" }} alt="" size="sm" />
              </button>`)}
          </span>`}
        </div>
        <div className="modal-body" style=${{ position: "relative" }}>
          <button className="x-btn" onClick=${onClose} aria-label="Close">✕</button>
          <div className="modal-meta"><span className="mono card-cat">${catLabel(t, p.cat)}</span><${Badge} t=${t} p=${p} />
            ${p.priceKind === "sale" && html`<span className="mono sale-pill">${SALE.label[lang]}</span>`}</div>
          <h3>${p.name}</h3>
          <p className="line">${p.line[lang]}</p>

          <p className="mono opt-label">${t.finish} — ${p.finishes[finish][0]}</p>
          <div className="swatches">
            ${p.finishes.map(([name, hex], i) => html`
              <button key=${name} className=${"swatch" + (i === finish ? " on" : "")}
                onClick=${() => setFinish(i)} aria-label=${name}><i style=${{ background: hex }}></i></button>`)}
          </div>

          <p className="mono opt-label">${t.variant}</p>
          <div className="pills">
            ${p.variants.map(([name, delta], i) => html`
              <button key=${name} className=${i === variant ? "on" : ""} onClick=${() => setVariant(i)}>
                ${name}${delta ? " · +" + taka(delta) : ""}</button>`)}
          </div>

          <div className="specs">
            ${p.specs.map(([k, v]) => html`<div key=${k}><span>${k}</span><b>${v}</b></div>`)}
          </div>

          <div className="modal-foot">
            <div className="qty" aria-label=${t.qty}>
              <button onClick=${() => setQty(Math.max(1, qty - 1))} aria-label="−">−</button>
              <b>${qty}</b>
              <button onClick=${() => setQty(Math.min(p.stock, qty + 1))} aria-label="+">+</button>
            </div>
            <span className="modal-price">${taka(price * qty)}${p.wasPrice
              ? html`<s className="modal-was">${taka((p.wasPrice + p.variants[variant][1]) * qty)}</s>` : ""}</span>
          </div>
          <button className="modal-add" style=${{ width: "100%", marginTop: "16px" }}
            onClick=${() => onAdd(p, { finish: p.finishes[finish][0], variant: p.variants[variant][0], unit: price, qty })}>
            ${t.add}</button>
          <p className="modal-note">${t.modalNote}</p>
        </div>
      </div>
    </div>
  </div>`;
}

function SearchOverlay({ t, onClose, onView }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);
  const hits = visibleProducts().filter(p =>
    (p.name + " " + p.brand + " " + catLabel(t, p.cat)).toLowerCase().includes(q.trim().toLowerCase()));
  return html`
  <div>
    <div className="scrim" onClick=${onClose}></div>
    <div className="search-box" role="dialog" aria-modal="true" aria-label=${t.search}>
      <div className="search-panel">
        <input ref=${inputRef} value=${q} onInput=${e => setQ(e.target.value)} placeholder=${t.searchPh} />
        <div style=${{ marginTop: "10px" }}>
          ${hits.length ? hits.map(p => { const viewP = pricedProduct(p, saleIsLive()); return html`
            <button className="search-hit" key=${p.id} onClick=${() => onView(viewP)}>
              <span className="thumb"><${ProductImage} p=${p} alt="" size="sm" /></span>
              <span><b>${p.name}</b><span>${p.brand} · ${catLabel(t, p.cat)}</span></span>
              <span className="price">${taka(viewP.price)}${viewP.wasPrice
                ? html`<s>${taka(viewP.wasPrice)}</s>` : ""}</span>
            </button>`; })
          : html`<p className="empty">${t.searchNone}</p>`}
        </div>
      </div>
    </div>
  </div>`;
}
