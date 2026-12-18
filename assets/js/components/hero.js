"use strict";
/* SheikMart — hero orbit stage + marquee */
/* Gyroscope rings + dust behind the hero gadget — pure CSS
   (transform-only animation, no WebGL / three.js to download). */
function OrbitRings({ hue }) {
  return html`<div className="orbit-rings" style=${{ "--hue": hue }} aria-hidden="true">
    <span className="orbit-dust"></span>
    <span className="orbit-ring r2"><i></i></span>
    <span className="orbit-ring r1"><i></i></span>
    <span className="orbit-ring r3"><i></i></span>
  </div>`;
}

function Hero({ t, lang, onAdd, onView }) {
  const [featured, setFeatured] = useState(0);
  const list = visibleProducts(); /* admin-hidden gadgets leave the orbit too */
  const fi = Math.max(0, Math.min(featured, list.length - 1));
  const p = list[fi] || null; /* empty while the database loads / no products yet */
  const prev = p ? list[(fi + list.length - 1) % list.length] : null;
  const next = p ? list[(fi + 1) % list.length] : null;
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const stageRef = useRef(null);
  const wrapRef = useRef(null);
  const drag = useRef(null);
  const chip = p ? (lang === "bn" ? p.chipBn : p.chip) : ["", ""];
  /* Slider charges what the cards charge: discount normally,
     sale price while a sale is live. */
  const { live: saleLive } = useSaleClock(t);
  const viewP = p ? pricedProduct(p, saleLive) : null;

  /* auto-rotate only while the stage is on screen and the tab is
     visible, so it never competes with scrolling further down */
  useEffect(() => {
    if (!window.IntersectionObserver || !wrapRef.current) return;
    const io = new IntersectionObserver(es => es.forEach(e => setInView(e.isIntersecting)),
      { rootMargin: "60px 0px" });
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!list.length || paused || !inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!document.hidden) setFeatured(f => (f + 1) % list.length);
    }, 5200);
    return () => clearInterval(id);
  }, [featured, paused, inView]);

  const setVar = (k, v) => { if (stageRef.current) stageRef.current.style.setProperty(k, v); };
  const onTilt = e => {
    if (e.pointerType === "touch" || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    setVar("--ry", ((x - 0.5) * 15).toFixed(2) + "deg");
    setVar("--rx", ((0.5 - y) * 11).toFixed(2) + "deg");
    setVar("--mx", (x * 100).toFixed(1) + "%");
    setVar("--my", (y * 100).toFixed(1) + "%");
  };
  const resetTilt = () => { setVar("--rx", "0deg"); setVar("--ry", "0deg"); };
  const go = d => { if (list.length) setFeatured(f => (f + d + list.length) % list.length); };

  const onDown = e => {
    if (e.target.closest("button")) return;
    drag.current = { x: e.clientX, id: e.pointerId };
    stageRef.current.classList.add("dragging");
    try { stageRef.current.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = e => {
    onTilt(e);
    if (!drag.current || e.pointerId !== drag.current.id) return;
    const dx = e.clientX - drag.current.x;
    setVar("--drag", Math.max(-26, Math.min(26, dx * 0.09)).toFixed(2) + "deg");
  };
  const onUp = e => {
    if (!drag.current || e.pointerId !== drag.current.id) return;
    const dx = e.clientX - drag.current.x;
    drag.current = null;
    stageRef.current.classList.remove("dragging");
    setVar("--drag", "0deg");
    if (Math.abs(dx) > 52) go(dx < 0 ? 1 : -1);
  };

  if (!p) return html`
  <div className="hero" id="top">
    <div className="hero-ghost" aria-hidden="true">00</div>
    <div className="wrap hero-grid">
      <div>
        <p className="mono hero-kicker">${t.kicker}</p>
        <h1>${t.h1a} <span className="serif-i">${t.h1b}</span><br/>${t.h1c} <span className="serif-i">${t.h1d}</span></h1>
        <p className="hero-copy">${t.heroCopy}</p>
        <div className="hero-ctas">
          <a href="#collection"><button className="btn-primary">${t.explore}</button></a>
          <a href="#authenticity"><button className="btn-ghost">${t.verify}</button></a>
        </div>
        <div className="hero-stats">
          ${t.stats.map(([b, s]) => html`<div key=${b}><b>${b}</b><span>${s}</span></div>`)}
        </div>
      </div>
      <div className="stage-wrap">
        <div className="stage">
          <div className="orbit-glow" aria-hidden="true"></div>
          <${OrbitRings} hue="#c9a24b" />
          <div className="stage-shadow" aria-hidden="true"></div>
          <div className="stage-main">
            <div className="stage-float">
              <div className="stage-plinth stage-empty">
                <${LogoMark} />
                <p>${smCatalogPending() ? t.loadingProducts
                  : SM_API.catalogError ? t.loadFailed : t.noResults}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  return html`
  <div className="hero" id="top">
    <div className="hero-ghost" aria-hidden="true">${String(list.length).padStart(2, "0")}</div>
    <div className="wrap hero-grid">
      <div>
        <p className="mono hero-kicker">${t.kicker}</p>
        <h1>${t.h1a} <span className="serif-i">${t.h1b}</span><br/>${t.h1c} <span className="serif-i">${t.h1d}</span></h1>
        <p className="hero-copy">${t.heroCopy}</p>
        <div className="hero-ctas">
          <a href="#collection"><button className="btn-primary">${t.explore}</button></a>
          <a href="#authenticity"><button className="btn-ghost">${t.verify}</button></a>
        </div>
        <div className="hero-stats">
          ${t.stats.map(([b, s]) => html`<div key=${b}><b>${b}</b><span>${s}</span></div>`)}
        </div>
      </div>
      <div className=${"stage-wrap" + (paused ? " paused" : "")} ref=${wrapRef}
        onMouseEnter=${() => setPaused(true)} onMouseLeave=${() => setPaused(false)}
        onFocus=${() => setPaused(true)} onBlur=${() => setPaused(false)}>
        <div className="stage" ref=${stageRef} style=${{ "--hue": p.hue }}
          onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}
          onPointerLeave=${resetTilt}>
          <div className="orbit-glow" aria-hidden="true"></div>
          <div className="peek prev" onClick=${() => go(-1)} aria-hidden="true">
            <${ProductImage} p=${prev} alt="" size="md" loading="eager" imgKey=${prev.id} />
          </div>
          <div className="peek next" onClick=${() => go(1)} aria-hidden="true">
            <${ProductImage} p=${next} alt="" size="md" loading="eager" imgKey=${next.id} />
          </div>
          <${OrbitRings} hue=${p.hue} />
          <div className="stage-shadow" aria-hidden="true"></div>
          <div className="stage-main">
            <div className="stage-float">
              <div className="stage-plinth" style=${{ background: p.bg }}>
                <${ProductImage} p=${p} loading="eager" imgKey=${p.id} />
              </div>
              <span className="stage-tag mono has-aura" style=${{ "--badge-hue": p.hue }}><${Aura} /><span className="badge-text"><span className="dot">●</span> ${t.featured} — ${p.index} / ${String(list.length).padStart(2, "0")}</span></span>
              <div className="chip spec" aria-hidden="true"><b>${chip[0]}</b><span>${chip[1]}</span></div>
              <div className=${"chip stock has-aura badge-" + badgeFor(t, p).kind} aria-hidden="true"><${Aura} /><b>${badgeFor(t, p).label}</b><span>${p.brand} · ${t.inStock}</span></div>
              <div className="stage-card">
                <div className="meta">
                  <div className="name">${p.name}</div>
                  <div className="price"><span className="from-word">${t.from} </span>${taka(viewP.price)}${viewP.wasPrice
                    ? html`<s>${taka(viewP.wasPrice)}</s>` : ""}</div>
                </div>
                <button className="btn-view" onClick=${() => onView(viewP)}
                  aria-label=${t.view + " — " + p.name} title=${t.view}>
                  <span className="btn-label">${t.view}</span>
                  <svg className="btn-ic ic-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button className="stage-add" onClick=${() => onAdd(viewP)}
                  aria-label=${t.add + " — " + p.name} title=${t.add}>
                  <span className="btn-label">${t.add}</span>
                  <svg className="btn-ic bag-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21.5 7H6"/><circle cx="10" cy="20.6" r="1.5"/><circle cx="18" cy="20.6" r="1.5"/></svg>
                </button>
              </div>
            </div>
          </div>
          <button className="orbit-arrow prev" onClick=${() => go(-1)} aria-label=${t.prevG}>←</button>
          <button className="orbit-arrow next" onClick=${() => go(1)} aria-label=${t.nextG}>→</button>
        </div>
        <div className="stage-foot">
          <div className="stage-dots" role="tablist" aria-label=${t.featured}>
            ${list.map((x, i) => html`
              <button key=${x.id} className=${i === fi ? "on" : ""} onClick=${() => setFeatured(i)}
                aria-label=${x.name}>${i === fi && html`<span className="bar" key=${"bar" + fi}></span>`}${x.index}</button>`)}
          </div>
          <span className="drag-hint"><b>←</b> ${t.dragHint} <b>→</b></span>
        </div>
      </div>
    </div>
  </div>`;
}

function Marquee({ t }) {
  const row = t.marquee.concat(t.marquee);
  return html`<div className="marquee" aria-hidden="true"><div className="marquee-track">
    ${row.map((m, i) => html`<span key=${i}>${m} <b>✦</b></span>`)}
  </div></div>`;
}
