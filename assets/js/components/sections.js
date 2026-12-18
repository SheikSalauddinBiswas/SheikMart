"use strict";
/* SheikMart — authenticity, services, footer */
function Authenticity({ t, onHome }) {
  const [serial, setSerial] = useState("");
  const [result, setResult] = useState(null);
  const verify = async (value) => {
    const key = (value != null ? value : serial).trim().toUpperCase();
    if (!key) return;
    if (!smIsDemo()) {
      /* Live (or still connecting): the serial register lives in
         the database only — sample serials never verify here. */
      try {
        const data = await smFetch("verify_serial",
          { query: "serial=" + encodeURIComponent(key), timeout: 6000 });
        setResult(data.found ? { ok: true, device: data.device } : { ok: false });
      } catch (e) { setResult({ ok: false }); }
      return;
    }
    setResult(SAMPLE_SERIALS[key] ? { ok: true, device: SAMPLE_SERIALS[key] } : { ok: false });
  };
  return html`
  <section className="auth" id="authenticity"><span className="deco-ring deco-b" aria-hidden="true"></span><div className="wrap auth-grid">
    <div>
      <p className="mono hero-kicker">${t.authKicker}</p>
      <h2>${t.authH1} <span className="serif-i">${t.authH2}</span></h2>
      <p className="sec-sub" style=${{ marginTop: "20px" }}>${t.authSub}</p>
      <div className="auth-steps">
        ${t.steps.map(([b, p], i) => html`
          <div className="auth-step reveal" key=${b} data-tilt="1" onPointerMove=${tiltMove} onPointerLeave=${tiltReset}>
            <span className="n">0${i + 1}</span>
            <div><b>${b}</b><p>${p}</p></div>
          </div>`)}
      </div>
    </div>
    <div className="checker reveal" data-tilt="1" onPointerMove=${tiltMove} onPointerLeave=${tiltReset}>
      <${LogoHome} t=${t} onHome=${onHome} className="checker-seal" variant="onDark" />
      <h3>${t.checkerH}</h3>
      <p>${t.checkerP}</p>
      <form className="checker-row" onSubmit=${e => { e.preventDefault(); verify(); }}>
        <input value=${serial} onInput=${e => setSerial(e.target.value)} placeholder=${t.serialPh}
          aria-label=${t.checkerH} autoComplete="off" />
        <button className="btn-primary" type="submit">${t.checkerBtn}</button>
      </form>
      ${smIsDemo() && html`<p className="hint">${t.trySample}
        ${Object.keys(SAMPLE_SERIALS).map(s => html`
          <button key=${s} type="button" onClick=${() => { setSerial(s); verify(s); }}>${s}</button>`)}
      </p>`}
      ${result && html`
        <div className=${"verify-result " + (result.ok ? "ok" : "bad")} role="status">
          <span className="seal">${result.ok ? "✓" : "!"}</span>
          <div>
            <b>${result.ok ? t.okH : t.badH}</b>
            <span>${result.ok ? t.okP(result.device) : t.badP}</span>
          </div>
        </div>`}
    </div>
  </div></section>`;
}

function Services({ t }) {
  return html`
  <section id="concierge"><span className="deco-ring deco-a" aria-hidden="true"></span><div className="wrap">
    <p className="mono hero-kicker">${t.svcKicker}</p>
    <h2 style=${{ marginBottom: "48px" }}>${t.svcH1} <span className="serif-i">${t.svcH2}</span></h2>
    <div className="services">
      ${t.services.map(([b, p], i) => html`
        <div className="service reveal" key=${b} data-tilt="1" onPointerMove=${tiltMove} onPointerLeave=${tiltReset}>
          <span className="n">0${i + 1}</span><b>${b}</b><p>${p}</p>
        </div>`)}
    </div>
  </div></section>`;
}

function Footer({ t, user, onAccount, onHome, onSale, onSection, onProducts }) {
  /* No placeholder contact details, ever: an old saved site text
     (database or browser) may still carry the sample phone/email
     or the preview note — drop those lines instead of showing
     fake details. Real values entered in Admin → Site Edit show
     as soon as they are saved. */
  const footPhone = /x{2,}/i.test(t.footPhone || "") ? "" : (t.footPhone || "");
  const footEmail = /\.example\b/i.test(t.footEmail || "") || /x{2,}/i.test(t.footEmail || "")
    ? "" : (t.footEmail || "");
  const madeNote = String(t.madeNote || "")
    .replace(/\s*Sample catalogue for frontend preview\.?/i, "")
    .replace(/\s*ফ্রন্টএন্ড প্রিভিউর জন্য নমুনা ক্যাটালগ।?/, "")
    .trim();
  return html`
  <footer><div className="wrap">
    <${LogoHome} t=${t} onHome=${onHome} className="foot-home">
      <${LogoFull} />
      <span className="foot-brand" aria-hidden="true" data-text="SHEIKMART">SheikMart</span>
    </${LogoHome}>
    <div className="foot-grid">
      <div style=${{ maxWidth: "280px" }}><b>${t.brandA}${t.brandB}</b>${t.footTag}</div>
      <div><b>${t.footVisit}</b><span style=${{ whiteSpace: "pre-line" }}>${t.footAddr}</span></div>
      <div><b>${t.footContact}</b>${footPhone && html`${footPhone}<br/>`}${footEmail && html`${footEmail}<br/>`}${t.footHours}</div>
      <div><b>${t.footLinks}</b>
        <a href="#products" onClick=${onProducts}>${t.navProducts}</a>
        <a href="#collection" onClick=${e => onSection(e, "collection")}>${t.nav[0]}</a>
        ${saleIsLive() && html`<a className="foot-sale" href="#sale" onClick=${onSale}>${t.navSale}</a>`}
        <a href="#authenticity" onClick=${e => onSection(e, "authenticity")}>${t.nav[1]}</a>
        <a href="#concierge" onClick=${e => onSection(e, "concierge")}>${t.nav[2]}</a>
        <a href="#" onClick=${e => { e.preventDefault(); onAccount(); }}>${user ? t.dashboard : t.account}</a>
      </div>
    </div>
    <div className="foot-base"><span>${t.rights}</span>${madeNote && html`<span>${madeNote}</span>`}</div>
  </div></footer>`;
}
