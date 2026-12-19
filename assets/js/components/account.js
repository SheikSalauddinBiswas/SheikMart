"use strict";
/* SheikMart — account + user dashboard overlay */
/* Account + user dashboard.
   Sign up: name + mobile number + email + password. The account
   is created PENDING and a 6-digit OTP is emailed from the
   site's own mail address; entering the OTP activates it.
   Log in: mobile number + password — a pending account is sent
   to the OTP step instead of the dashboard. Orders are keyed to
   the number and guarded by the password, so nobody else can
   see them. Live mode: the account and orders live in the
   database (api.js), so they work on every device.
   The dashboard has TWO options:
     1. Profile & address book — own photo, name/details,
        saved delivery addresses (picked at checkout instead
        of retyping), password change.
     2. My orders — every order with payment/order status. */
function AccountOverlay({ t, lang, user, orders, initialTab, onClose, onRegister, onLogin, onVerifyOtp, onResendOtp, onLogout, onBrowse, onHome, onUpdateProfile, onChangePassword, onUploadAvatar, onRemoveAvatar, onSaveAddress, onDeleteAddress, onSetDefaultAddress }) {
  const [mode, setMode] = useState(user ? "dashboard" : "create"); /* create | login | otp | dashboard */
  const [form, setForm] = useState({ name: "", phone: "", email: "", pass: "", claimTrx: "", otp: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setMode("dashboard");
    else if (mode === "dashboard") setMode("login");
  }, [user]);

  /* Resend countdown — one OTP email a minute at most. */
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const enterOtp = (r, fromLogin) => {
    setPendingEmail(r.emailMasked || maskEmail(form.email));
    setDemoOtp(r.demoOtp || "");
    setForm({ ...form, otp: "" });
    setError("");
    setNotice(r.mailSent === false ? t.otpMailFailed
      : r.resent ? t.otpSent
      : fromLogin ? t.pendingLoginNote : "");
    setResendIn(r.cooldown && r.cooldown > 0 ? r.cooldown : 60);
    setMode("otp");
  };
  const submitCreate = async e => {
    e.preventDefault();
    if (!form.name.trim()) { setError(t.nameRequired); return; }
    if (!validEmail(form.email)) { setError(t.invalidEmail); return; }
    setBusy(true);
    const r = await onRegister(form.name, form.phone, form.email, form.pass, form.claimTrx.trim());
    setBusy(false);
    if (r && r.error) { setError(r.error); return; }
    if (r && r.otpPending) enterOtp(r, false);
  };
  const submitLogin = async e => {
    e.preventDefault();
    setBusy(true);
    const r = await onLogin(form.phone, form.pass);
    setBusy(false);
    if (r && r.error) { setError(r.error); return; }
    if (r && r.otpPending) enterOtp(r, true);
  };
  const submitOtp = async e => {
    e.preventDefault();
    if (form.otp.replace(/\D/g, "").length !== 6) {
      setError(t.otpWrong); return;
    }
    setBusy(true);
    const r = await onVerifyOtp(form.phone, form.pass, form.otp);
    setBusy(false);
    if (r && r.error) setError(r.error);
    /* Success sets the user, and the effect above opens the
       dashboard — the account is active from this moment. */
  };
  const resendOtp = async () => {
    if (resendIn > 0 || busy) return;
    setBusy(true);
    const r = await onResendOtp(form.phone, form.pass);
    setBusy(false);
    if (r && r.error) { setError(r.error); return; }
    setError("");
    if (r.demoOtp) setDemoOtp(r.demoOtp);
    if (r.emailMasked) setPendingEmail(r.emailMasked);
    if (r.cooldown && r.cooldown > 0) {
      setNotice(t.otpCooldown);
      setResendIn(r.cooldown);
    } else {
      setNotice(r.mailSent === false ? t.otpMailFailed : t.otpSent);
      setResendIn(60);
    }
  };
  const authNote = smIsDemo() ? t.demoAuthNote : t.authNote;

  /* ---- dashboard: two options (profile / orders) ---- */
  const [dashTab, setDashTab] = useState(
    initialTab === "orders" ? "orders" : "profile");
  const [profileName, setProfileName] = useState("");
  const [dashBusy, setDashBusy] = useState("");
  const [dashError, setDashError] = useState("");
  const [dashNotice, setDashNotice] = useState("");
  const [addrForm, setAddrForm] = useState(null); /* null = closed */
  const [deleteAddrId, setDeleteAddrId] = useState("");
  const [passForm, setPassForm] = useState(
    { current: "", next: "", confirm: "" });
  const photoInputRef = useRef(null);
  const userPhoneKey = user ? user.phone : "";
  useEffect(() => {
    if (user) setProfileName(user.name || "");
  }, [userPhoneKey]);
  const addresses = (user && user.addresses) || [];
  const dashDone = (r, notice) => {
    setDashBusy("");
    if (r && r.error) { setDashError(r.error); setDashNotice(""); return false; }
    setDashError("");
    setDashNotice(notice || "");
    return true;
  };
  const saveProfile = async e => {
    e.preventDefault();
    if (!profileName.trim()) { setDashError(t.nameRequired); return; }
    setDashError(""); setDashNotice("");
    setDashBusy("profile");
    dashDone(await onUpdateProfile(profileName.trim()), t.detailsSaved);
  };
  const pickPhoto = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      setDashError(t.photoInvalid); setDashNotice(""); return;
    }
    setDashError(""); setDashNotice("");
    setDashBusy("photo");
    try {
      /* Compress in the browser first (512px, ~90 KB); the
         server compresses once more before storing. */
      const compressed = await compressImageFile(file,
        { maxDim: 512, targetKB: 90 });
      dashDone(await onUploadAvatar(compressed.dataUrl), t.photoSaved);
    } catch (err) {
      setDashBusy("");
      setDashError(t.photoInvalid);
    }
  };
  const removePhoto = async () => {
    setDashError(""); setDashNotice("");
    setDashBusy("photo");
    dashDone(await onRemoveAvatar(), t.photoRemoved);
  };
  const openAddrForm = addr => {
    setDashError(""); setDashNotice(""); setDeleteAddrId("");
    setAddrForm(addr ? { ...addr } : {
      id: "", label: "", name: user ? user.name : "",
      phone: user ? user.phone : "", address: "", area: "",
      isDefault: addresses.length === 0 });
  };
  const saveAddress = async e => {
    e.preventDefault();
    if (!addrForm.name.trim() || !validPhone(addrForm.phone) ||
        !addrForm.address.trim()) {
      setDashError(t.addressRequired); return;
    }
    setDashError(""); setDashNotice("");
    setDashBusy("address");
    const r = await onSaveAddress({ ...addrForm,
      label: addrForm.label.trim(), name: addrForm.name.trim(),
      phone: normalizePhone(addrForm.phone),
      address: addrForm.address.trim(), area: addrForm.area.trim() });
    if (dashDone(r, t.addressSaved)) setAddrForm(null);
  };
  const deleteAddress = async id => {
    setDashError(""); setDashNotice("");
    setDashBusy("address");
    if (dashDone(await onDeleteAddress(id), t.addressDeleted)) {
      setDeleteAddrId("");
    }
  };
  const makeDefault = async id => {
    setDashError(""); setDashNotice("");
    setDashBusy("address");
    dashDone(await onSetDefaultAddress(id), t.defaultSet);
  };
  const changePassword = async e => {
    e.preventDefault();
    if (passForm.next.length < 4) { setDashError(t.passwordShort); return; }
    if (passForm.next !== passForm.confirm) {
      setDashError(t.passwordMismatch); return;
    }
    setDashError(""); setDashNotice("");
    setDashBusy("password");
    const r = await onChangePassword(passForm.current, passForm.next);
    if (dashDone(r, t.passwordChanged)) {
      setPassForm({ current: "", next: "", confirm: "" });
    }
  };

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
            <h3>${mode === "otp" ? t.otpTitle : t.yourAccount}</h3>
            <p>${mode === "otp" ? t.otpIntro(pendingEmail) : t.accountIntro}</p>
            ${mode === "otp" && html`
            <p style=${{ marginTop: "14px" }}>
              <span className="status-pill pending">${t.otpPendingPill}</span>
            </p>`}
          </div>
          ${mode !== "otp" && html`
          <div className="auth-tabs" role="tablist" aria-label=${t.account}>
            <button type="button" className=${mode === "create" ? "on" : ""}
              onClick=${() => { setMode("create"); setError(""); }}>${t.createAccount}</button>
            <button type="button" className=${mode === "login" ? "on" : ""}
              onClick=${() => { setMode("login"); setError(""); }}>${t.login}</button>
          </div>`}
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
              <label htmlFor="acc-email">${t.email}</label>
              <input id="acc-email" type="email" value=${form.email} autoComplete="email"
                inputMode="email" placeholder=${t.emailPh}
                onInput=${e => setForm({ ...form, email: e.target.value })} />
              <p className="field-hint">${t.signupOtpNote}</p>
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
          : mode === "otp" ? html`
          <form onSubmit=${submitOtp}>
            ${notice && html`<p className="otp-notice" role="status">${notice}</p>`}
            ${demoOtp && html`<p className="otp-notice demo" role="status">${t.demoOtpNote(demoOtp)}</p>`}
            <div className="field">
              <label htmlFor="acc-otp">${t.otpLabel}</label>
              <input id="acc-otp" className="otp-input" value=${form.otp}
                autoComplete="one-time-code" inputMode="numeric"
                placeholder=${t.otpPh} maxLength="6"
                onInput=${e => setForm({ ...form,
                  otp: e.target.value.replace(/\D/g, "").slice(0, 6) })} />
              <p className="field-hint">${t.otpSpamNote}</p>
            </div>
            ${error && html`<p className="form-error" role="alert">${error}</p>`}
            <button className="auth-submit" type="submit" disabled=${busy}>${busy ? "…" : t.verifyOtp}</button>
            <button className="otp-resend" type="button" disabled=${busy || resendIn > 0}
              onClick=${resendOtp}>${resendIn > 0 ? t.resendIn(resendIn) : t.resendOtp}</button>
            <p className="field-hint" style=${{ textAlign: "center", marginTop: "16px" }}>${t.wrongEmail}</p>
            <p style=${{ textAlign: "center", marginTop: "10px" }}>
              <button className="otp-back" type="button"
                onClick=${() => { setMode("login"); setError(""); setNotice(""); }}>${t.backToLogin}</button>
            </p>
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
            <button className="auth-submit" type="submit" disabled=${busy}>${busy ? t.loggingIn : t.login}</button>
            <p className="field-hint" style=${{ textAlign: "center", marginTop: "14px" }}>${authNote}</p>
          </form>`}
        </div>`

        : html`
        <div>
          <div className="profile-head">
            <span className="avatar" aria-hidden="true">
              ${user.avatar
                ? html`<img src=${user.avatar} alt="" />`
                : initialsOf(user.name)}
            </span>
            <div>
              <h3>${user.name}</h3>
              <div className="profile-phone">${user.phone}${user.email ? " · " + user.email : ""}</div>
              <div className="profile-note">${t.profileNote}</div>
              ${user.email && html`
              <div style=${{ marginTop: "9px" }}>
                <span className="status-pill verified">${t.accountActivePill}</span>
              </div>`}
            </div>
            <button className="logout-btn" onClick=${onLogout}>${t.logout}</button>
          </div>

          <div className="dash-tabs" role="tablist" aria-label=${t.dashboard}>
            <button type="button" role="tab"
              aria-selected=${dashTab === "profile"}
              className=${dashTab === "profile" ? "on" : ""}
              onClick=${() => setDashTab("profile")}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>
              ${t.dashProfileTab}</button>
            <button type="button" role="tab"
              aria-selected=${dashTab === "orders"}
              className=${dashTab === "orders" ? "on" : ""}
              onClick=${() => setDashTab("orders")}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7h15l-1.5 9h-12z"/><path d="M6 7L5 3H2"/><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/></svg>
              ${t.dashOrdersTab}
              ${orders.length > 0 && html`<span className="dash-tab-count">${orders.length}</span>`}
            </button>
          </div>

          ${dashTab === "profile" ? html`
          <div className="dash-profile">
            ${dashNotice && html`<p className="otp-notice dash-ok" role="status">${dashNotice}</p>`}
            ${dashError && html`<p className="form-error" role="alert">${dashError}</p>`}

            <section className="dash-section">
              <h4>${t.profileDetailsH}</h4>
              <p className="dash-section-sub">${t.profileDetailsSub}</p>
              <div className="photo-row">
                <span className="avatar avatar-lg" aria-hidden="true">
                  ${user.avatar
                    ? html`<img src=${user.avatar} alt="" />`
                    : initialsOf(user.name)}
                </span>
                <div className="photo-actions">
                  <b>${t.yourPhoto}</b>
                  <div className="photo-btns">
                    <button type="button" className="btn-primary photo-btn"
                      disabled=${dashBusy === "photo"}
                      onClick=${() => photoInputRef.current && photoInputRef.current.click()}>
                      ${dashBusy === "photo" ? t.savingWord
                        : user.avatar ? t.changePhoto : t.addPhoto}</button>
                    ${user.avatar && html`
                    <button type="button" className="btn-ghost photo-btn"
                      disabled=${dashBusy === "photo"}
                      onClick=${removePhoto}>${t.removePhoto}</button>`}
                  </div>
                  <p className="field-hint">${t.photoHint}</p>
                  <input ref=${photoInputRef} type="file" accept="image/*"
                    className="photo-input" aria-label=${t.yourPhoto}
                    onChange=${pickPhoto} />
                </div>
              </div>
              <form onSubmit=${saveProfile} className="profile-form">
                <div className="field">
                  <label htmlFor="profile-name">${t.name}</label>
                  <input id="profile-name" value=${profileName} autoComplete="name"
                    onInput=${e => setProfileName(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="profile-phone">${t.mobileNumber}</label>
                  <input id="profile-phone" value=${user.phone} disabled />
                  <p className="field-hint">${t.loginPhoneNote}</p>
                </div>
                <div className="field">
                  <label htmlFor="profile-email">${t.email}</label>
                  <input id="profile-email" value=${user.email || ""} disabled
                    placeholder="—" />
                  <p className="field-hint">${user.email ? t.emailNote : t.noEmailNote}</p>
                </div>
                <button className="btn-primary profile-save" type="submit"
                  disabled=${dashBusy === "profile"}>
                  ${dashBusy === "profile" ? t.savingWord : t.saveDetails}</button>
              </form>
            </section>

            <section className="dash-section">
              <div className="dash-section-head">
                <div>
                  <h4>${t.addressBookH}</h4>
                  <p className="dash-section-sub">${t.addressBookSub}</p>
                </div>
                ${!addrForm && html`
                <button type="button" className="btn-primary photo-btn"
                  onClick=${() => openAddrForm(null)}>+ ${t.addAddress}</button>`}
              </div>

              ${addresses.length === 0 && !addrForm && html`
              <div className="dash-empty dash-empty-sm">
                <b style=${{ color: "var(--ink)" }}>${t.noAddresses}</b><br/>${t.noAddressesP}
              </div>`}

              ${addresses.map(a => html`
              <article className="address-card" key=${a.id}>
                <div className="address-main">
                  <b>${a.label || t.addressBookH}
                    ${a.isDefault && html`<span className="status-pill verified address-default-pill">${t.defaultAddress}</span>`}
                  </b>
                  <span>${a.name} · ${a.phone}</span>
                  <span>${a.address}${a.area ? ", " + a.area : ""}</span>
                </div>
                <div className="address-actions">
                  ${!a.isDefault && html`
                  <button type="button" className="addr-btn"
                    disabled=${dashBusy === "address"}
                    onClick=${() => makeDefault(a.id)}>${t.setDefault}</button>`}
                  <button type="button" className="addr-btn"
                    onClick=${() => openAddrForm(a)}>${t.editWord}</button>
                  <button type="button"
                    className=${"addr-btn danger" + (deleteAddrId === a.id ? " armed" : "")}
                    disabled=${dashBusy === "address"}
                    onClick=${() => deleteAddrId === a.id
                      ? deleteAddress(a.id) : setDeleteAddrId(a.id)}>
                    ${deleteAddrId === a.id ? t.sureDeleteWord : t.deleteWord}</button>
                </div>
              </article>`)}

              ${addrForm && html`
              <form onSubmit=${saveAddress} className="address-form">
                <h5>${addrForm.id ? t.editAddress : t.addAddress}</h5>
                <div className="addr-grid">
                  <div className="field">
                    <label htmlFor="addr-label">${t.addressLabel}</label>
                    <input id="addr-label" value=${addrForm.label}
                      placeholder=${t.addressLabelPh} autoComplete="off"
                      onInput=${e => setAddrForm({ ...addrForm, label: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="addr-name">${t.recipientName}</label>
                    <input id="addr-name" value=${addrForm.name} autoComplete="name"
                      onInput=${e => setAddrForm({ ...addrForm, name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="addr-phone">${t.mobileNumber}</label>
                    <input id="addr-phone" value=${addrForm.phone}
                      autoComplete="tel" inputMode="tel" placeholder=${t.mobilePh}
                      onInput=${e => setAddrForm({ ...addrForm, phone: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="addr-area">${t.areaLabel}</label>
                    <input id="addr-area" value=${addrForm.area}
                      placeholder=${t.areaPh} autoComplete="address-level2"
                      onInput=${e => setAddrForm({ ...addrForm, area: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="addr-address">${t.address}</label>
                  <textarea id="addr-address" value=${addrForm.address}
                    autoComplete="street-address" placeholder=${t.addressPh}
                    onInput=${e => setAddrForm({ ...addrForm, address: e.target.value })}></textarea>
                </div>
                <button type="button" aria-pressed=${!!addrForm.isDefault}
                  className=${"default-toggle" + (addrForm.isDefault ? " on" : "")}
                  onClick=${() => setAddrForm({ ...addrForm, isDefault: !addrForm.isDefault })}>
                  <span className="default-toggle-dot" aria-hidden="true"></span>
                  ${t.setDefault}</button>
                <div className="address-form-btns">
                  <button className="btn-primary photo-btn" type="submit"
                    disabled=${dashBusy === "address"}>
                    ${dashBusy === "address" ? t.savingWord : t.saveAddress}</button>
                  <button className="btn-ghost photo-btn" type="button"
                    onClick=${() => setAddrForm(null)}>${t.cancelWord}</button>
                </div>
              </form>`}
            </section>

            ${(user.status === "active" || (user.pass && user.verified)) && html`
            <section className="dash-section">
              <h4>${t.changePasswordH}</h4>
              <form onSubmit=${changePassword} className="profile-form">
                <div className="field">
                  <label htmlFor="pass-current">${t.currentPassword}</label>
                  <input id="pass-current" type="password" value=${passForm.current}
                    autoComplete="current-password"
                    onInput=${e => setPassForm({ ...passForm, current: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="pass-next">${t.newPassword}</label>
                  <input id="pass-next" type="password" value=${passForm.next}
                    autoComplete="new-password" placeholder=${t.passwordPh}
                    onInput=${e => setPassForm({ ...passForm, next: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="pass-confirm">${t.confirmPassword}</label>
                  <input id="pass-confirm" type="password" value=${passForm.confirm}
                    autoComplete="new-password"
                    onInput=${e => setPassForm({ ...passForm, confirm: e.target.value })} />
                </div>
                <button className="btn-primary profile-save" type="submit"
                  disabled=${dashBusy === "password"}>
                  ${dashBusy === "password" ? t.savingWord : t.changePasswordBtn}</button>
              </form>
            </section>`}
          </div>`

          : html`
          <div className="dash-orders">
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
        </div>`}
      </div>
    </div>
  </div>`;
}
