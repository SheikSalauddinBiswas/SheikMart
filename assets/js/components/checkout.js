"use strict";
/* SheikMart — bag drawer + checkout / payment */
/* Bag + checkout.
   Delivery address comes from the customer's address book
   (dashboard → Profile & address book) when they have saved
   one — default preselected — or is typed new, with an option
   to save it into the address book for next time.
   Payment rules:
   - Cash on Delivery: ৳200–৳500 advance now via bKash / Nagad / Bank,
     the rest in cash on delivery.
   - Full payment now: bKash Send Money, bKash Payment, Nagad or Bank —
     full amount before delivery, nothing due at the door.
   Either way the customer submits the Transaction ID (TrxID); the order
   then shows Payment Pending until it is verified (admin side, PHP phase). */
function BagDrawer({ t, lang, user, bag, setQty, removeItem, onClose, onBrowse, onPlaceOrder, onOpenDashboard, onHome }) {
  const [step, setStep] = useState("bag"); /* bag | checkout | done */
  const savedAddresses = (user && user.addresses) || [];
  const defaultAddress = savedAddresses.find(a => a.isDefault) ||
    savedAddresses[0] || null;
  const fullAddress = a => a.address + (a.area ? ", " + a.area : "");
  const [selectedAddrId, setSelectedAddrId] = useState(
    defaultAddress ? defaultAddress.id : "");
  const [saveToBook, setSaveToBook] = useState(false);
  const [form, setForm] = useState(() => defaultAddress ? {
    name: defaultAddress.name, phone: defaultAddress.phone,
    address: fullAddress(defaultAddress)
  } : {
    name: user ? user.name : "", phone: user ? user.phone : "", address: ""
  });
  const pickSavedAddress = a => {
    setSelectedAddrId(a.id);
    setSaveToBook(false);
    setForm({ name: a.name, phone: a.phone, address: fullAddress(a) });
    setError("");
  };
  const pickNewAddress = () => {
    setSelectedAddrId("");
    setForm({ name: user ? user.name : "",
              phone: user ? user.phone : "", address: "" });
    setError("");
  };
  /* Typing over a picked address makes it a new address again. */
  const editForm = patch => {
    setSelectedAddrId("");
    setForm({ ...form, ...patch });
  };
  const [payType, setPayType] = useState("cod"); /* cod | full */
  const [channel, setChannel] = useState("bkash");
  const [advance, setAdvance] = useState("300");
  const [trxId, setTrxId] = useState("");
  const [sender, setSender] = useState("");
  const [error, setError] = useState("");
  const [lastOrder, setLastOrder] = useState(null);
  const subtotal = bag.reduce((s, i) => s + i.unit * i.qty, 0);

  const channelsFor = type => type === "cod"
    ? ["bkash", "nagad", "bank"]
    : ["bkash_send", "bkash_payment", "nagad", "bank"];
  const pickPayType = type => {
    setPayType(type);
    setChannel(type === "cod" ? "bkash" : "bkash_send");
    setError("");
  };
  const advanceNum = parseInt(advance, 10);
  const advanceValid = Number.isFinite(advanceNum) && advanceNum >= 200 && advanceNum <= 500;
  const amountNow = payType === "cod" ? (advanceValid ? advanceNum : 0) : subtotal;
  const due = Math.max(0, subtotal - amountNow);
  const payInfo = PAYMENT_CONFIG[channel];

  const [placing, setPlacing] = useState(false);
  const placeOrder = async () => {
    if (placing) return;
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) { setError(t.fillAll); return; }
    if (!validPhone(form.phone)) { setError(t.invalidPhone); return; }
    if (payType === "cod" && !advanceValid) { setError(t.advanceRange); return; }
    const trx = trxId.trim().toUpperCase();
    if (!trx) { setError(t.trxRequired); return; }
    if (!/^[A-Z0-9][A-Z0-9-]{5,23}$/.test(trx)) { setError(t.trxInvalid); return; }
    setError("");
    /* Live mode: the order is stored in the database with
       payment_status = "pending"; an admin verifies the TrxID
       against the statement and flips it to "verified". */
    setPlacing(true);
    try {
      const order = await onPlaceOrder({
        name: form.name.trim(), phone: normalizePhone(form.phone), address: form.address.trim(),
        items: bag.map(i => ({ name: i.p.name, productId: i.p.dbId || null,
                               finish: i.finish, variant: i.variant, qty: i.qty, unit: i.unit })),
        total: subtotal, payType, channel,
        saveAddress: !!(user && saveToBook && !selectedAddrId &&
          normalizePhone(form.phone) === user.phone),
        amountNow, due, trxId: trx, sender: sender.trim() ? normalizePhone(sender) : ""
      });
      setLastOrder(order);
      setStep("done");
    } catch (e) {
      setError(e.message || t.fillAll);
    }
    setPlacing(false);
  };

  return html`
  <div>
    <div className="scrim" onClick=${onClose}></div>
    <aside className="drawer" role="dialog" aria-modal="true" aria-label=${t.bagH}>
      <div className="drawer-head">
        <h3>${step === "checkout" ? t.coH : t.bagH}</h3>
        ${bag.length > 0 && step !== "done" && html`<span className="bag-count">${bag.reduce((s, i) => s + i.qty, 0)}</span>`}
        <${LogoHome} t=${t} onHome=${onHome} className="drawer-brand" />
        <button className="x-btn" onClick=${onClose} aria-label="Close">✕</button>
      </div>

      ${step === "done" && lastOrder ? html`
        <div className="drawer-body"><div className="success" style=${{ paddingTop: "36px" }}>
          <${LogoHome} t=${t} onHome=${onHome} className="seal" variant="onDark" />
          <h4>${t.successH}</h4>
          <p className="order-no">${t.orderNo} ${lastOrder.id}</p>
          <p style=${{ margin: "14px 0 4px" }}>
            <span className="status-pill pending">${t.paymentStatus}: ${t.paymentPending}</span>
          </p>
          <p>${t.successPendingP}</p>
          <div className="success-details">
            <div><span>${t.paymentMethod}</span>
              <b>${lastOrder.payType === "cod" ? t.cod : t.fullPay} · ${t.channels[lastOrder.channel]}</b></div>
            <div><span>${lastOrder.payType === "cod" ? t.advancePaid : t.fullPaid}</span>
              <b>${taka(lastOrder.amountNow)}</b></div>
            <div><span>${t.dueAmount}</span><b>${taka(lastOrder.due)}</b></div>
            <div><span>${t.trxId}</span><b>${lastOrder.trxId}</b></div>
            <div><span>${t.total}</span><b>${taka(lastOrder.total)}</b></div>
          </div>
          <div className="success-actions">
            <button className="btn-primary" onClick=${onOpenDashboard}>${t.viewDashboard}</button>
            <button className="btn-ghost" onClick=${onClose}>${t.continueBtn}</button>
          </div>
        </div></div>`

      : bag.length === 0 ? html`
        <div className="drawer-body"><div className="bag-empty">
          <span className="big">○</span>${t.emptyBag}<br/>${t.emptyBag2}
          <div style=${{ marginTop: "26px" }}>
            <button className="btn-primary" onClick=${onBrowse}>${t.browse}</button>
          </div>
        </div></div>`

      : step === "bag" ? html`
        <div className="drawer-body">
          ${bag.map(i => html`
            <div className="bag-item" key=${i.key}>
              <div className="thumb"><${ProductImage} p=${i.p} size="sm" /></div>
              <div className="info">
                <b>${i.p.name}</b>
                <div className="variant">${i.finish} · ${i.variant}</div>
                <div className="row">
                  <div className="qty">
                    <button onClick=${() => setQty(i.key, i.qty - 1)} aria-label="−">−</button>
                    <b>${i.qty}</b>
                    <button onClick=${() => setQty(i.key, Math.min(i.p.stock, i.qty + 1))} aria-label="+">+</button>
                  </div>
                  <button className="remove" onClick=${() => removeItem(i.key)}>${t.remove}</button>
                  <span className="price">${taka(i.unit * i.qty)}</span>
                </div>
              </div>
            </div>`)}
        </div>
        <div className="drawer-foot">
          <div className="totals">
            <div><span>${t.subtotal}</span><span>${taka(subtotal)}</span></div>
            <div><span>${t.delivery}</span><span>${t.free}</span></div>
            <div className="grand"><span>${t.total}</span><span>${taka(subtotal)}</span></div>
          </div>
          <button className="checkout-btn" onClick=${() => setStep("checkout")}>${t.checkout}</button>
          <p className="drawer-note">${t.drawerNote}</p>
        </div>`

      : html`
        <div className="drawer-body" style=${{ paddingTop: "18px" }}>
          <button className="back-link" onClick=${() => setStep("bag")}>${t.back}</button>

          ${user
            ? html`<div className="ordering-as"><span className="acc-dot" aria-hidden="true"></span>
                <span>${t.orderingAs} <b>${user.name}</b> · ${user.phone}</span></div>`
            : html`<div className="ordering-as"><span>${t.guestAccountNote}</span></div>`}

          ${savedAddresses.length > 0 && html`
          <div className="field">
            <label>${t.savedAddressesH}</label>
            <div className="saved-addr-list">
              ${savedAddresses.map(a => html`
              <button key=${a.id} type="button"
                aria-pressed=${selectedAddrId === a.id}
                className=${"saved-addr" + (selectedAddrId === a.id ? " on" : "")}
                onClick=${() => pickSavedAddress(a)}>
                <b>${a.label || t.addressBookH}
                  ${a.isDefault && html`<span className="status-pill verified address-default-pill">${t.defaultAddress}</span>`}
                </b>
                <span>${a.name} · ${a.phone}</span>
                <span>${fullAddress(a)}</span>
              </button>`)}
              <button type="button" aria-pressed=${!selectedAddrId}
                className=${"saved-addr new" + (!selectedAddrId ? " on" : "")}
                onClick=${pickNewAddress}>
                <b>+ ${t.newAddressWord}</b>
              </button>
            </div>
          </div>`}

          <div className="field">
            <label htmlFor="co-name">${t.name}</label>
            <input id="co-name" value=${form.name} autoComplete="name"
              onInput=${e => editForm({ name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="co-phone">${t.mobileNumber}</label>
            <input id="co-phone" value=${form.phone} autoComplete="tel" inputMode="tel"
              placeholder=${t.mobilePh}
              onInput=${e => editForm({ phone: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="co-addr">${t.address}</label>
            <textarea id="co-addr" value=${form.address} autoComplete="street-address" placeholder=${t.addressPh}
              onInput=${e => editForm({ address: e.target.value })}></textarea>
            ${user && !selectedAddrId &&
              normalizePhone(form.phone) === user.phone && html`
            <button type="button" aria-pressed=${saveToBook}
              className=${"default-toggle save-book-toggle" + (saveToBook ? " on" : "")}
              onClick=${() => setSaveToBook(!saveToBook)}>
              <span className="default-toggle-dot" aria-hidden="true"></span>
              ${t.saveToAddressBook}</button>`}
          </div>

          <div className="field">
            <label>${t.payment}</label>
            <div className="pay-type-grid">
              <button type="button" className=${"pay-card" + (payType === "cod" ? " on" : "")}
                aria-pressed=${payType === "cod"} onClick=${() => pickPayType("cod")}>
                <b>${t.cod}</b><span>${t.codDesc}</span>
                <span className="pay-amt">${t.advanceNow}: ৳200–৳500</span>
              </button>
              <button type="button" className=${"pay-card" + (payType === "full" ? " on" : "")}
                aria-pressed=${payType === "full"} onClick=${() => pickPayType("full")}>
                <b>${t.fullPay}</b><span>${t.fullPayDesc}</span>
                <span className="pay-amt">${t.payNow}: ${taka(subtotal)}</span>
              </button>
            </div>
          </div>

          ${payType === "cod" && html`
          <div className="field">
            <label htmlFor="co-advance">${t.advanceAmount}</label>
            <div className="advance-chips">
              ${[200, 300, 500].map(a => html`
                <button key=${a} type="button" className=${advanceNum === a ? "on" : ""}
                  onClick=${() => setAdvance(String(a))}>৳${a}</button>`)}
            </div>
            <input id="co-advance" value=${advance} inputMode="numeric" autoComplete="off"
              aria-describedby="advance-hint"
              onInput=${e => setAdvance(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} />
            <p id="advance-hint" className=${"field-hint" + (advance && !advanceValid ? " bad" : "")}>
              ${advance && !advanceValid ? t.advanceRange : t.advanceHint}</p>
          </div>`}

          <div className="field">
            <label>${payType === "cod" ? t.advanceVia : t.payFullVia}</label>
            <div className="channel-grid">
              ${channelsFor(payType).map(c => html`
                <button key=${c} type="button" className=${"channel-btn" + (channel === c ? " on" : "")}
                  style=${{ "--brand": PAYMENT_CONFIG[c].color }} aria-pressed=${channel === c}
                  onClick=${() => setChannel(c)}>
                  <span className="channel-dot" aria-hidden="true"></span>${t.channels[c]}
                </button>`)}
            </div>
          </div>

          <div className="pay-instructions" style=${{ "--brand": payInfo.color }}>
            <p className="send-label">${t.sendTo(taka(amountNow), t.channels[channel])}</p>
            <p className="pay-number">${payInfo.number}</p>
            <p className="pay-sub">${payInfo.sub[lang]}</p>
            ${(!payInfo.number || /X{3,}/.test(payInfo.number)) &&
              html`<p className="placeholder-note">${t.placeholderNote}</p>`}
            <ol className="pay-steps">
              ${t.paySteps.map((s, i) => html`<li key=${i}>${s}</li>`)}
            </ol>
          </div>

          <div className="field">
            <label htmlFor="co-trx">${t.trxLabel}</label>
            <input id="co-trx" value=${trxId} autoComplete="off" placeholder=${t.trxPh}
              style=${{ fontFamily: "var(--mono)", letterSpacing: ".08em", textTransform: "uppercase" }}
              onInput=${e => setTrxId(e.target.value.toUpperCase())} />
          </div>
          <div className="field">
            <label htmlFor="co-sender">${t.senderLabel}</label>
            <input id="co-sender" value=${sender} autoComplete="tel" inputMode="tel" placeholder=${t.senderPh}
              onInput=${e => setSender(e.target.value)} />
          </div>
        </div>
        <div className="drawer-foot">
          ${error && html`<p className="form-error" role="alert">${error}</p>`}
          <div className="totals">
            <div><span>${t.subtotal}</span><span>${taka(subtotal)}</span></div>
            <div><span>${t.delivery}</span><span>${t.free}</span></div>
            <div><span>${payType === "cod" ? t.advanceNow : t.payNow}</span><span>${taka(amountNow)}</span></div>
            <div><span>${t.dueAfter}</span><span>${taka(due)}</span></div>
            <div className="grand"><span>${t.total}</span><span>${taka(subtotal)}</span></div>
          </div>
          <button className="checkout-btn" onClick=${placeOrder} disabled=${placing}>
            ${placing ? "…" : html`${t.submitPayment} · ${taka(amountNow)}`}</button>
          <p className="drawer-note">${t.drawerNote}</p>
        </div>`}
    </aside>
  </div>`;
}
