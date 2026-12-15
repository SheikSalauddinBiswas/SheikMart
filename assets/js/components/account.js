"use strict";
/* SheikMart — account + user dashboard overlay */
/* Account + user dashboard.
   Create account: name + mobile number + password (no email).
   Log in: mobile number + password. Orders are keyed to the number
   and guarded by the password, so nobody else can see them.
   Live mode: the account and orders live in the database (api.js),
   so they work on every device. */
function AccountOverlay({ t, lang, user, orders, onClose, onRegister, onLogin, onLogout, onBrowse, onHome }) {
  const [mode, setMode] = useState(user ? "dashboard" : "create"); /* create | login | dashboard */
  const [form, setForm] = useState({ name: "", phone: "", pass: "", claimTrx: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) setMode("dashboard");
    else if (mode === "dashboard") setMode("login");
  }, [user]);

  const [busy, setBusy] = useState(false);
  const submitCreate = async e => {
    e.preventDefault();
    if (!form.name.trim()) { setError(t.nameRequired); return; }
    setBusy(true);
    const r = await onRegister(form.name, form.phone, form.pass, form.claimTrx.trim());
    setBusy(false);
    if (r && r.error) setError(r.error); else setError("");
  };
  const submitLogin = async e => {
    e.preventDefault();
    setBusy(true);
    const r = await onLogin(form.phone, form.pass);
    setBusy(false);
    if (r && r.error) setError(r.error); else setError("");
  };
  const authNote = smIsLive() ? t.authNote : t.demoAuthNote;

  const pendingCount = orders.filter(o => o.paymentStatus === "pending").length;
  const dueTotal = orders.reduce((s, o) => s + (o.due || 0), 0);
  const fmtDate = iso => {
    try {
      return new Date(iso).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB",
        { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
    } catch (err) { return iso; }
  };
  const payStatusLabel = s => s === "verified" ? t.verified : s === "rejected" ? t.paymentRejected : t.paymentPending;
  const orderStatusLabel = s =>
    s === "confirmed" ? t.confirmed : s === "delivered" ? t.delivered
    : s === "cancelled" ? t.cancelled : t.pendingVerification;

  return html`
  <div>
    <div className="scrim" onClick=${onClose}></div>
    <div className="account-modal" role="dialog" aria-modal="true" aria-label=${user ? t.dashboard : t.account}>
      <div className="account-box">
        <button className="x-btn" onClick=${onClose} aria-label="Close">✕</button>

        ${!user || mode !== "dashboard" ? html`
        <div className="auth-wrap">
          <div className="auth-head">
            <${LogoHome} t=${t} onHome=${onHome} />
            <h3>${t.yourAccount}</h3>
            <p>${t.accountIntro}</p>
          </div>
          <div className="auth-tabs" role="tablist" aria-label=${t.account}>
            <button type="button" className=${mode === "create" ? "on" : ""}
              onClick=${() => { setMode("create"); setError(""); }}>${t.createAccount}</button>
            <button type="button" className=${mode === "login" ? "on" : ""}
              onClick=${() => { setMode("login"); setError(""); }}>${t.login}</button>
          </div>
          ${mode === "create" ? html`
          <form onSubmit=${submitCreate}>
            <div className="field">
              <label htmlFor="acc-name">${t.name}</label>
              <input id="acc-name" value=${form.name} autoComplete="name"
                onInput=${e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="acc-phone">${t.mobileNumber}</label>
              <input id="acc-phone" value=${form.phone} autoComplete="tel" inputMode="tel"
                placeholder=${t.mobilePh}
                onInput=${e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="acc-pass">${t.password}</label>
              <input id="acc-pass" type="password" value=${form.pass}
                autoComplete="new-password" placeholder=${t.passwordPh}
                onInput=${e => setForm({ ...form, pass: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="acc-claim">${t.claimTrx}</label>
              <input id="acc-claim" value=${form.claimTrx} autoComplete="off"
                placeholder="TrxID"
                onInput=${e => setForm({ ...form, claimTrx: e.target.value })} />
            </div>
            ${error && html`<p className="form-error" role="alert">${error}</p>`}
            <button className="auth-submit" type="submit" disabled=${busy}>${busy ? "…" : t.createAccount}</button>
            <p className="field-hint" style=${{ textAlign: "center", marginTop: "14px" }}>${authNote}</p>
          </form>`
          : html`
          <form onSubmit=${submitLogin}>
            <div className="field">
              <label htmlFor="acc-login-phone">${t.mobileNumber}</label>
              <input id="acc-login-phone" value=${form.phone} autoComplete="tel" inputMode="tel"
                placeholder=${t.mobilePh}
                onInput=${e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="acc-login-pass">${t.password}</label>
              <input id="acc-login-pass" type="password" value=${form.pass}
                autoComplete="current-password" placeholder=${t.password}
                onInput=${e => setForm({ ...form, pass: e.target.value })} />
            </div>
            ${error && html`<p className="form-error" role="alert">${error}</p>`}
            <button className="auth-submit" type="submit" disabled=${busy}>${busy ? "…" : t.login}</button>
            <p className="field-hint" style=${{ textAlign: "center", marginTop: "14px" }}>${authNote}</p>
          </form>`}
        </div>`

        : html`
        <div>
          <div className="profile-head">
            <span className="avatar" aria-hidden="true">${initialsOf(user.name)}</span>
            <div>
              <h3>${user.name}</h3>
              <div className="profile-phone">${user.phone}</div>
              <div className="profile-note">${t.profileNote}</div>
            </div>
            <button className="logout-btn" onClick=${onLogout}>${t.logout}</button>
          </div>

          <div className="dash-stats">
            <div className="dash-stat"><b>${orders.length}</b><span>${t.totalOrders}</span></div>
            <div className="dash-stat"><b>${pendingCount}</b><span>${t.pendingPayments}</span></div>
            <div className="dash-stat"><b>${taka(dueTotal)}</b><span>${t.dueOnDelivery}</span></div>
          </div>

          <div className="dash-orders-head">
            <h4>${t.myOrders}</h4>
            <span>${orders.length} ${t.ordersWord}</span>
          </div>

          ${orders.length === 0 ? html`
            <div className="dash-empty">
              <b style=${{ color: "var(--ink)" }}>${t.noOrders}</b><br/>${t.noOrdersP}
              <div style=${{ marginTop: "22px" }}>
                <button className="btn-primary" onClick=${onBrowse}>${t.browse}</button>
              </div>
            </div>`
          : orders.map(o => html`
            <article className="order-card" key=${o.id}>
              <div className="order-head">
                <span className="order-id">${t.orderNo} ${o.id}</span>
                <span className="order-date">${t.placedOn} · ${fmtDate(o.createdAt)}</span>
                <span className="order-pills">
                  <span className=${"status-pill " + (o.paymentStatus === "verified" ? "verified" : o.paymentStatus === "rejected" ? "rejected" : "pending")}>
                    ${t.paymentStatus}: ${payStatusLabel(o.paymentStatus)}</span>
                  <span className=${"status-pill " + (o.orderStatus === "pending_verification" ? "neutral" : o.orderStatus)}>
                    ${t.orderStatus}: ${orderStatusLabel(o.orderStatus)}</span>
                </span>
              </div>
              <div className="order-items">
                ${o.items.map((i, ix) => html`
                  <div key=${ix}>
                    <span>${i.qty} × ${i.name} — ${i.finish} · ${i.variant}</span>
                    <b>${taka(i.unit * i.qty)}</b>
                  </div>`)}
                <div><span>${t.total}</span><b>${taka(o.total)}</b></div>
              </div>
              <div className="order-details">
                <div><span>${t.paymentMethod}</span>
                  <b>${o.payType === "cod" ? t.cod : t.fullPay} · ${t.channels[o.channel]}</b></div>
                <div><span>${o.payType === "cod" ? t.advancePaid : t.fullPaid}</span>
                  <b>${taka(o.amountNow)}</b></div>
                <div><span>${t.dueAmount}</span><b>${taka(o.due)}</b></div>
                <div><span>${t.trxId}</span><b>${o.trxId}</b></div>
                ${o.sender && html`<div><span>${t.senderNumber}</span><b>${o.sender}</b></div>`}
                <div><span>${t.deliveryAddress}</span><b>${o.address}</b></div>
              </div>
            </article>`)}

          <p className="dash-note">${t.verifyNote}</p>
        </div>`}
      </div>
    </div>
  </div>`;
}
