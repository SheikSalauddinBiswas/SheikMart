"use strict";
/* SheikMart — admin panel. Opens ONLY from the address bar:
   sheikmart.cu.ma/admin (or #admin). There is deliberately no
   button or link to it anywhere on the storefront.
   Demo login: admin / admin (change it in Settings — the new
   credential is kept in this browser). Dashboard, orders (with
   TrxID verification), products, sale, users and settings all
   work on the same demo store the storefront uses, so edits made
   here really show on the site. PHP phase: POST /api/admin/login
   + /api/admin/* endpoints replace the local store; UI unchanged. */

const ADM_STR = {
  en: {
    panel: "Admin panel", loginH: "Welcome back", loginP: "Log in to manage SheikMart — sales, products, users, everything.",
    username: "Username", password: "Password", loginBtn: "Log in to admin",
    wrongCred: "Wrong username or password. Please try again.",
    demoHint: "Demo login — user", demoHint2: "password", demoHint3: "Change it later in Settings.",
    backStore: "← Back to the store", viewStore: "View store", logout: "Log out",
    showPass: "Show password", hidePass: "Hide password",
    nav: { dashboard: "Dashboard", orders: "Orders & Sales", products: "Products",
           sale: "Sale & Offers", users: "Users", settings: "Settings" },
    sub: { dashboard: "The whole shop at a glance — sales, payments waiting, stock.",
           orders: "Every order, its TrxID and payment — verify, confirm, deliver.",
           products: "Prices, stock and visibility — changes show on the storefront.",
           sale: "The sale bar above the navbar and the sale page, controlled from here.",
           users: "Everyone who created an account or ordered, by mobile number.",
           settings: "Payment numbers, admin login and demo data." },
    totalSales: "Total sales", todaySales: "Sales today", ordersWord: "Orders",
    pendingVerify: "Payments to verify", dueTotal: "Due on delivery",
    collected: "Collected (verified)", usersWord: "Users", productsWord: "Products live",
    lowStock: "Low stock", last7: "Sales — last 7 days", last7Sub: "Order value per day, cancelled orders excluded.",
    noSalesYet: "No sales yet", noSalesP: "When customers order, the sales chart and numbers will fill in here.",
    verifyQueue: "Waiting for TrxID verification", verifyQueueSub: "Check the TrxID against your bKash / Nagad / bank statement, then verify.",
    queueEmpty: "Nothing waiting — every payment is verified.",
    recentOrders: "Recent orders", topGadgets: "Top gadgets", soldWord: "sold",
    stockAlerts: "Stock alerts", stockOk: "Stock looks healthy on every gadget.",
    leftWord: "left", seeAll: "See all", verify: "Verify payment", reject: "Reject",
    saleStatus: "Sale status", saleOn: "Sale is live on the site", saleOff: "No sale running",
    manageSale: "Manage sale",
    searchOrders: "Search order ID, name, phone or TrxID…",
    filters: { all: "All", pending: "Payment pending", verified: "Verified",
               confirmed: "Confirmed", delivered: "Delivered", cancelled: "Cancelled" },
    noOrders: "No orders here", noOrdersP: "Orders customers place will appear in this list.",
    customer: "Customer", callWord: "Call",
    confirmOrder: "Confirm order", markDelivered: "Mark delivered",
    cancelOrder: "Cancel order", deleteOrder: "Delete", sureDelete: "Tap again to delete",
    orderUpdated: "Order updated", paymentVerified: "Payment verified",
    paymentRejectedMsg: "Payment rejected",
    addProduct: "＋ Add product", edit: "Edit", hide: "Hide", show: "Show",
    hiddenTag: "Hidden", saleTag: "On sale", lowTag: "Low stock",
    productsSub: "Edit price, sale price, stock or hide a gadget — the storefront updates right away (demo: in this browser).",
    fName: "Product name", fBrand: "Brand", fCat: "Category", fPrice: "Price (৳)",
    fSalePrice: "Sale price (৳, blank = no sale)", fStock: "Stock", fTag: "Badge",
    tagNone: "No badge", fImg: "Image path / URL", fImgHint: "e.g. assets/img/products/drone.webp — new photos get the watermark overlay automatically.",
    fLineEn: "Short line (English)", fLineBn: "Short line (বাংলা)",
    save: "Save changes", cancel: "Cancel", saved: "Saved — the storefront is updated",
    productAdded: "Product added to the storefront", productDeleted: "Product deleted",
    productHidden: "Hidden from the storefront", productShown: "Visible on the storefront again",
    lastVisible: "At least one gadget must stay visible on the storefront.",
    needNamePrice: "Please give the product a name and a price above 0.",
    salePriceBad: "Sale price must be lower than the regular price (or blank).",
    newProduct: "New product",
    saleToggle: "Sale live on the site", saleToggleSub: "Shows the sale bar above the navbar and fills the sale page with every product that has a sale price.",
    saleLabelEn: "Sale label (English)", saleLabelBn: "Sale label (বাংলা)",
    offersH: "Offers in the sale bar", offersSub: "They rotate one by one in the bar above the navbar, and list on the sale page.",
    offerEn: "Offer (English)", offerBn: "Offer (বাংলা)", addOffer: "＋ Add offer", removeOffer: "Remove",
    endsAt: "Sale ends at (optional)", endsAtHint: "With an end time, the bar shows a countdown and the sale switches off by itself. Leave blank for no countdown.",
    clearEnds: "Clear end time", saleSaved: "Sale settings saved",
    searchUsers: "Search name or mobile number…",
    noUsers: "No users yet", noUsersP: "Accounts customers create (name + mobile) will appear here.",
    joined: "Joined", spent: "Total ordered", dueWord: "Due", deleteUser: "Delete user",
    userDeleted: "User deleted", theirOrders: "Their orders",
    payNumbers: "Payment numbers", payNumbersSub: "Where customers send the advance / full payment. These show at checkout.",
    bkashSend: "bKash — Send Money", bkashPayment: "bKash — Payment (merchant)",
    nagad: "Nagad — Send Money", bank: "Bank account number",
    savePayments: "Save payment numbers", paymentsSaved: "Payment numbers saved",
    changeLogin: "Admin login", changeLoginSub: "Change the username / password for this panel. Demo: kept in this browser; the PHP backend will store it hashed on the server.",
    currentPass: "Current password", newPass: "New password", confirmPass: "Confirm new password",
    saveLogin: "Save login", loginSaved: "Admin login updated — use it next time you log in",
    wrongCurrent: "Current password is wrong.", passMismatch: "New passwords do not match.",
    passShort: "New password must be at least 4 characters.", userEmpty: "Username cannot be empty.",
    danger: "Demo data", dangerSub: "Reset the catalogue, sale and payment numbers back to the sample defaults, or clear demo orders and users.",
    resetCatalog: "Reset catalogue & sale to defaults", resetDemo: "Clear demo orders & users",
    sureReset: "Tap again to confirm", resetting: "Resetting…",
    demoNote: "Demo panel: everything is saved in this browser only, so the storefront on this device reflects your edits. With the PHP backend, the same panel will control the live site for every visitor."
  },
  bn: {
    panel: "অ্যাডমিন প্যানেল", loginH: "আবার স্বাগতম", loginP: "SheikMart পরিচালনা করতে লগইন করুন — সেলস, প্রোডাক্ট, ইউজার, সবকিছু।",
    username: "ইউজারনেম", password: "পাসওয়ার্ড", loginBtn: "অ্যাডমিনে লগইন করুন",
    wrongCred: "ইউজারনেম বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    demoHint: "ডেমো লগইন — ইউজার", demoHint2: "পাসওয়ার্ড", demoHint3: "পরে Settings থেকে বদলে নিন।",
    backStore: "← স্টোরে ফিরুন", viewStore: "স্টোর দেখুন", logout: "লগ আউট",
    showPass: "পাসওয়ার্ড দেখুন", hidePass: "পাসওয়ার্ড লুকান",
    nav: { dashboard: "ড্যাশবোর্ড", orders: "অর্ডার ও সেলস", products: "প্রোডাক্ট",
           sale: "সেল ও অফার", users: "ইউজার", settings: "সেটিংস" },
    sub: { dashboard: "পুরো দোকান এক নজরে — সেলস, যাচাই বাকি পেমেন্ট, স্টক।",
           orders: "প্রতিটি অর্ডার, তার TrxID ও পেমেন্ট — যাচাই, নিশ্চিত, ডেলিভারি।",
           products: "দাম, স্টক আর দৃশ্যমানতা — বদলালেই স্টোরফ্রন্টে দেখা যাবে।",
           sale: "Navbar-এর উপরের সেল বার আর সেল পেজ — এখান থেকে নিয়ন্ত্রণ করুন।",
           users: "মোবাইল নম্বর অনুযায়ী অ্যাকাউন্ট খোলা বা অর্ডার করা সবাই।",
           settings: "পেমেন্ট নম্বর, অ্যাডমিন লগইন আর ডেমো ডেটা।" },
    totalSales: "মোট সেলস", todaySales: "আজকের সেলস", ordersWord: "অর্ডার",
    pendingVerify: "যাচাই বাকি পেমেন্ট", dueTotal: "ডেলিভারির সময় বকেয়া",
    collected: "সংগৃহীত (যাচাইকৃত)", usersWord: "ইউজার", productsWord: "লাইভ প্রোডাক্ট",
    lowStock: "স্টক কম", last7: "সেলস — শেষ ৭ দিন", last7Sub: "প্রতিদিনের অর্ডারের মূল্য, বাতিল অর্ডার বাদে।",
    noSalesYet: "এখনো কোনো সেলস নেই", noSalesP: "কাস্টমার অর্ডার করলেই সেলস চার্ট আর সংখ্যাগুলো এখানে ভরে উঠবে।",
    verifyQueue: "TrxID যাচাইয়ের অপেক্ষায়", verifyQueueSub: "বিকাশ / নগদ / ব্যাংক স্টেটমেন্টে TrxID মিলিয়ে তারপর যাচাই করুন।",
    queueEmpty: "কিছুই বাকি নেই — সব পেমেন্ট যাচাইকৃত।",
    recentOrders: "সাম্প্রতিক অর্ডার", topGadgets: "সেরা গ্যাজেট", soldWord: "বিক্রি হয়েছে",
    stockAlerts: "স্টক সতর্কতা", stockOk: "সব গ্যাজেটের স্টক ঠিক আছে।",
    leftWord: "বাকি", seeAll: "সব দেখুন", verify: "পেমেন্ট যাচাই করুন", reject: "বাতিল করুন",
    saleStatus: "সেলের অবস্থা", saleOn: "সাইটে সেল চলছে", saleOff: "কোনো সেল চলছে না",
    manageSale: "সেল পরিচালনা করুন",
    searchOrders: "অর্ডার আইডি, নাম, ফোন বা TrxID খুঁজুন…",
    filters: { all: "সব", pending: "পেমেন্ট পেন্ডিং", verified: "যাচাইকৃত",
               confirmed: "নিশ্চিত", delivered: "ডেলিভারি সম্পন্ন", cancelled: "বাতিল" },
    noOrders: "এখানে কোনো অর্ডার নেই", noOrdersP: "কাস্টমারদের অর্ডার এই তালিকায় দেখা যাবে।",
    customer: "কাস্টমার", callWord: "কল করুন",
    confirmOrder: "অর্ডার নিশ্চিত করুন", markDelivered: "ডেলিভারি সম্পন্ন করুন",
    cancelOrder: "অর্ডার বাতিল করুন", deleteOrder: "মুছুন", sureDelete: "মুছতে আবার চাপুন",
    orderUpdated: "অর্ডার আপডেট হয়েছে", paymentVerified: "পেমেন্ট যাচাইকৃত",
    paymentRejectedMsg: "পেমেন্ট বাতিল করা হয়েছে",
    addProduct: "＋ প্রোডাক্ট যোগ করুন", edit: "এডিট", hide: "লুকান", show: "দেখান",
    hiddenTag: "লুকানো", saleTag: "সেলে আছে", lowTag: "স্টক কম",
    productsSub: "দাম, সেলের দাম, স্টক বদলান বা গ্যাজেট লুকান — স্টোরফ্রন্ট সঙ্গে সঙ্গে আপডেট হবে (ডেমো: এই ব্রাউজারে)।",
    fName: "প্রোডাক্টের নাম", fBrand: "ব্র্যান্ড", fCat: "ক্যাটাগরি", fPrice: "দাম (৳)",
    fSalePrice: "সেলের দাম (৳, খালি = সেল নেই)", fStock: "স্টক", fTag: "ব্যাজ",
    tagNone: "ব্যাজ নেই", fImg: "ছবির পাথ / URL", fImgHint: "যেমন assets/img/products/drone.webp — নতুন ছবিতেও watermark overlay নিজে থেকেই আসবে।",
    fLineEn: "ছোট বিবরণ (English)", fLineBn: "ছোট বিবরণ (বাংলা)",
    save: "পরিবর্তন সংরক্ষণ করুন", cancel: "বাতিল", saved: "সংরক্ষিত — স্টোরফ্রন্ট আপডেট হয়েছে",
    productAdded: "প্রোডাক্ট স্টোরফ্রন্টে যোগ হয়েছে", productDeleted: "প্রোডাক্ট মুছে ফেলা হয়েছে",
    productHidden: "স্টোরফ্রন্ট থেকে লুকানো হয়েছে", productShown: "স্টোরফ্রন্টে আবার দেখা যাচ্ছে",
    lastVisible: "স্টোরফ্রন্টে অন্তত একটি গ্যাজেট দেখাতেই হবে।",
    needNamePrice: "প্রোডাক্টের নাম আর ০-এর বেশি দাম দিন।",
    salePriceBad: "সেলের দাম আসল দামের চেয়ে কম হতে হবে (অথবা খালি রাখুন)।",
    newProduct: "নতুন প্রোডাক্ট",
    saleToggle: "সাইটে সেল চালু", saleToggleSub: "Navbar-এর উপরে সেল বার দেখাবে এবং সেলের দাম থাকা সব প্রোডাক্ট দিয়ে সেল পেজ ভরবে।",
    saleLabelEn: "সেলের লেবেল (English)", saleLabelBn: "সেলের লেবেল (বাংলা)",
    offersH: "সেল বারের অফার", offersSub: "Navbar-এর উপরের বারে একে একে ঘুরে দেখায়, আর সেল পেজে তালিকা আকারে থাকে।",
    offerEn: "অফার (English)", offerBn: "অফার (বাংলা)", addOffer: "＋ অফার যোগ করুন", removeOffer: "বাদ দিন",
    endsAt: "সেল শেষের সময় (ঐচ্ছিক)", endsAtHint: "শেষের সময় দিলে বারে countdown দেখাবে আর সময় শেষে সেল নিজে থেকেই বন্ধ হয়ে যাবে। Countdown না চাইলে খালি রাখুন।",
    clearEnds: "শেষের সময় মুছুন", saleSaved: "সেলের সেটিংস সংরক্ষিত হয়েছে",
    searchUsers: "নাম বা মোবাইল নম্বর খুঁজুন…",
    noUsers: "এখনো কোনো ইউজার নেই", noUsersP: "কাস্টমারদের অ্যাকাউন্ট (নাম + মোবাইল) এখানে দেখা যাবে।",
    joined: "যোগ দিয়েছেন", spent: "মোট অর্ডার", dueWord: "বকেয়া", deleteUser: "ইউজার মুছুন",
    userDeleted: "ইউজার মুছে ফেলা হয়েছে", theirOrders: "তার অর্ডার",
    payNumbers: "পেমেন্ট নম্বর", payNumbersSub: "কাস্টমার যেখানে অগ্রিম / সম্পূর্ণ টাকা পাঠাবেন। চেকআউটে এগুলোই দেখায়।",
    bkashSend: "বিকাশ — সেন্ড মানি", bkashPayment: "বিকাশ — পেমেন্ট (মার্চেন্ট)",
    nagad: "নগদ — সেন্ড মানি", bank: "ব্যাংক অ্যাকাউন্ট নম্বর",
    savePayments: "পেমেন্ট নম্বর সংরক্ষণ করুন", paymentsSaved: "পেমেন্ট নম্বর সংরক্ষিত হয়েছে",
    changeLogin: "অ্যাডমিন লগইন", changeLoginSub: "এই প্যানেলের ইউজারনেম / পাসওয়ার্ড বদলান। ডেমো: এই ব্রাউজারে থাকে; PHP ব্যাকএন্ড এলে সার্ভারে হ্যাশ করে সংরক্ষিত হবে।",
    currentPass: "বর্তমান পাসওয়ার্ড", newPass: "নতুন পাসওয়ার্ড", confirmPass: "নতুন পাসওয়ার্ড আবার দিন",
    saveLogin: "লগইন সংরক্ষণ করুন", loginSaved: "অ্যাডমিন লগইন আপডেট হয়েছে — পরের বার এটি দিয়েই লগইন করুন",
    wrongCurrent: "বর্তমান পাসওয়ার্ড ভুল।", passMismatch: "নতুন পাসওয়ার্ড দুটি মিলছে না।",
    passShort: "নতুন পাসওয়ার্ড অন্তত ৪ অক্ষরের হতে হবে।", userEmpty: "ইউজারনেম খালি রাখা যাবে না।",
    danger: "ডেমো ডেটা", dangerSub: "ক্যাটালগ, সেল আর পেমেন্ট নম্বর নমুনা ডিফল্টে ফিরিয়ে নিন, অথবা ডেমো অর্ডার ও ইউজার মুছে ফেলুন।",
    resetCatalog: "ক্যাটালগ ও সেল ডিফল্টে ফেরান", resetDemo: "ডেমো অর্ডার ও ইউজার মুছুন",
    sureReset: "নিশ্চিত করতে আবার চাপুন", resetting: "রিসেট হচ্ছে…",
    demoNote: "ডেমো প্যানেল: সবকিছু শুধু এই ব্রাউজারেই সংরক্ষিত থাকে, তাই এই ডিভাইসের স্টোরফ্রন্টে আপনার এডিট দেখা যাবে। PHP ব্যাকএন্ড এলে একই প্যানেল সব ভিজিটরের জন্য লাইভ সাইট নিয়ন্ত্রণ করবে।"
  }
};

const ADM_ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  orders: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  products: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  sale: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.73 5.08a10.43 10.43 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.8 10.8 0 0 1-1.91 2.7"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2.07 11.65a1 1 0 0 0 0 .7 10.75 10.75 0 0 0 19.88 0"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="m2 2 20 20"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>'
};
function AdmIcon({ name, size }) {
  return html`<svg width=${size || 19} height=${size || 19} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ADM_ICONS[name] || "" }}></svg>`;
}
function admDate(iso, lang) {
  try {
    return new Date(iso).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB",
      { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  } catch (e) { return iso; }
}
function admDayKey(d) { return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }

/* Two-tap delete: first tap arms it, second tap does it. No confirm(). */
function AdmDangerBtn({ label, armedLabel, onConfirm, small }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 3200);
    return () => clearTimeout(id);
  }, [armed]);
  return html`<button type="button"
    className=${"adm-btn danger" + (small ? " small" : "") + (armed ? " armed" : "")}
    onClick=${() => { if (armed) { setArmed(false); onConfirm(); } else setArmed(true); }}>
    ${armed ? armedLabel : label}</button>`;
}

function AdminLogin({ a, lang, setLang, theme, toggleTheme, onLogin, onExit }) {
  const [form, setForm] = useState({ user: "", pass: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const cred = adminCred();
  const submit = e => {
    e.preventDefault();
    if (form.user.trim() === cred.user && form.pass === cred.pass) {
      setAdminSession(true);
      onLogin();
    } else {
      setError(a.wrongCred);
      setShake(s => s + 1);
    }
  };
  return html`
  <div className="adm-login">
    <div key=${shake} className=${"adm-login-card" + (shake ? " adm-shake" : "")}>
      <div className="adm-login-head">
        <${LogoMark} />
        <h1>Sheik<b>Mart</b> ${a.panel}</h1>
        <p>${a.loginP}</p>
      </div>
      <form onSubmit=${submit}>
        <div className="field">
          <label htmlFor="adm-user">${a.username}</label>
          <input id="adm-user" value=${form.user} autoComplete="username" autoFocus
            onInput=${e => setForm({ ...form, user: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="adm-pass">${a.password}</label>
          <div className="adm-pass-wrap">
            <input id="adm-pass" type=${show ? "text" : "password"} value=${form.pass}
              autoComplete="current-password"
              onInput=${e => setForm({ ...form, pass: e.target.value })} />
            <button type="button" className="adm-eye" onClick=${() => setShow(!show)}
              aria-label=${show ? a.hidePass : a.showPass}>
              <${AdmIcon} name=${show ? "eyeOff" : "eye"} size=${19} /></button>
          </div>
        </div>
        ${error && html`<p className="form-error" role="alert">${error}</p>`}
        <button className="btn-primary adm-login-btn" type="submit">${a.loginBtn}</button>
      </form>
      ${cred.user === "admin" && cred.pass === "admin" && html`
      <p className="adm-demo-hint">${a.demoHint} <code>admin</code> · ${a.demoHint2} <code>admin</code><br/>${a.demoHint3}</p>`}
      <div style=${{ display: "flex", justifyContent: "center", gap: "10px", marginTop: "18px" }}>
        <button className="icon-btn theme-btn" onClick=${toggleTheme}
          aria-label=${theme === "dark" ? "Light" : "Dark"}>
          <svg className="ic-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
          <svg className="ic-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        </button>
        <button className="icon-btn lang-btn" onClick=${() => setLang(lang === "en" ? "bn" : "en")}
          aria-label="Switch language">${lang === "en" ? "বাংলা" : "EN"}</button>
      </div>
      <a className="adm-back-store" href="#top" onClick=${onExit}>${a.backStore}</a>
    </div>
  </div>`;
}

/* ---------------- dashboard ---------------- */
function AdmDashboard({ A }) {
  const { a, t, lang, orders, accounts, go, onUpdateOrder, toast } = A;
  const live = orders.filter(o => o.orderStatus !== "cancelled");
  const todayKey = admDayKey(new Date());
  const totalSales = live.reduce((s, o) => s + o.total, 0);
  const todaySales = live.filter(o => admDayKey(new Date(o.createdAt)) === todayKey)
    .reduce((s, o) => s + o.total, 0);
  const pending = orders.filter(o => o.paymentStatus === "pending" && o.orderStatus !== "cancelled");
  const pendingAmt = pending.reduce((s, o) => s + o.amountNow, 0);
  const collected = live.filter(o => o.paymentStatus === "verified")
    .reduce((s, o) => s + o.amountNow, 0);
  const due = live.filter(o => o.orderStatus !== "delivered").reduce((s, o) => s + (o.due || 0), 0);
  const lowStock = PRODUCTS.filter(p => !p.hidden && p.stock <= 2);
  const stats = [
    { icon: "money", value: taka(totalSales), label: a.totalSales },
    { icon: "chart", value: taka(todaySales), label: a.todaySales },
    { icon: "orders", value: String(live.length), label: a.ordersWord },
    { icon: "clock", value: pending.length + " · " + taka(pendingAmt), label: a.pendingVerify, warn: pending.length > 0 },
    { icon: "check", value: taka(collected), label: a.collected },
    { icon: "money", value: taka(due), label: a.dueTotal },
    { icon: "users", value: String(Object.keys(accounts).length), label: a.usersWord },
    { icon: "products", value: visibleProducts().length + " / " + PRODUCTS.length, label: a.productsWord }
  ];
  /* last 7 days */
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = admDayKey(d);
    const sum = live.filter(o => admDayKey(new Date(o.createdAt)) === key)
      .reduce((s, o) => s + o.total, 0);
    days.push({ key, sum, label: d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "short" }) });
  }
  const maxDay = Math.max.apply(null, days.map(d => d.sum).concat([1]));
  /* top gadgets by units sold */
  const sold = {};
  live.forEach(o => o.items.forEach(i => { sold[i.name] = (sold[i.name] || 0) + i.qty; }));
  const top = Object.keys(sold).map(n => ({ name: n, qty: sold[n] }))
    .sort((x, y) => y.qty - x.qty).slice(0, 5);
  const saleLive = saleIsLive();

  return html`
  <div>
    <div className="adm-stats">
      ${stats.map((s, i) => html`
        <div className=${"adm-stat" + (s.warn ? " warn" : "")} key=${i}>
          <span className="ic"><${AdmIcon} name=${s.icon} size=${19} /></span>
          <b>${s.value}</b><span>${s.label}</span>
        </div>`)}
    </div>

    <div className="adm-grid2">
      <section className="adm-card">
        <h3>${a.last7}</h3>
        <p className="adm-card-sub">${a.last7Sub}</p>
        ${live.length === 0
          ? html`<div className="adm-empty"><b>${a.noSalesYet}</b>${a.noSalesP}</div>`
          : html`<div className="adm-chart">
              ${days.map(d => html`
                <div className=${"adm-bar" + (d.sum ? "" : " zero")} key=${d.key}
                  title=${d.label + " · " + taka(d.sum)}>
                  <span className="val">${d.sum ? taka(d.sum) : ""}</span>
                  <i style=${{ height: Math.max(3, Math.round(d.sum / maxDay * 88)) + "%" }}></i>
                  <small>${d.label}</small>
                </div>`)}
            </div>`}
      </section>

      <section className="adm-card">
        <h3>${a.verifyQueue}${pending.length ? " (" + pending.length + ")" : ""}</h3>
        <p className="adm-card-sub">${a.verifyQueueSub}</p>
        ${pending.length === 0
          ? html`<div className="adm-empty">${a.queueEmpty}</div>`
          : pending.slice(0, 4).map(o => html`
            <div className="adm-row" key=${o.id}>
              <div className="grow">
                <b>${o.id} · ${o.name}</b>
                <span>${t.channels[o.channel]} · ${t.trxId}: ${o.trxId}</span>
              </div>
              <span className="amt">${taka(o.amountNow)}</span>
              <button className="adm-btn small primary" onClick=${() => {
                onUpdateOrder(o.id, { paymentStatus: "verified" }); toast(a.paymentVerified);
              }}>${a.verify}</button>
            </div>`)}
        ${pending.length > 4 && html`
          <div className="adm-actions">
            <button className="adm-btn small" onClick=${() => go("orders")}>${a.seeAll} (${pending.length})</button>
          </div>`}
      </section>
    </div>

    <div className="adm-grid2">
      <section className="adm-card">
        <h3>${a.recentOrders}</h3>
        <p className="adm-card-sub">${a.sub.orders}</p>
        ${orders.length === 0
          ? html`<div className="adm-empty"><b>${a.noOrders}</b>${a.noOrdersP}</div>`
          : orders.slice(0, 5).map(o => html`
            <div className="adm-row" key=${o.id}>
              <div className="grow">
                <b>${o.id} · ${o.name}</b>
                <span>${admDate(o.createdAt, lang)} · ${o.items.map(i => i.qty + " × " + i.name).join(", ")}</span>
              </div>
              <span className=${"status-pill " + (o.paymentStatus === "verified" ? "verified"
                : o.paymentStatus === "rejected" ? "rejected" : "pending")}>
                ${o.paymentStatus === "verified" ? t.verified
                  : o.paymentStatus === "rejected" ? t.paymentRejected : t.paymentPending}</span>
              <span className="amt">${taka(o.total)}</span>
            </div>`)}
        ${orders.length > 0 && html`
          <div className="adm-actions">
            <button className="adm-btn small" onClick=${() => go("orders")}>${a.seeAll}</button>
          </div>`}
      </section>

      <div style=${{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <section className="adm-card">
          <h3>${a.saleStatus}</h3>
          <div className="adm-row" style=${{ borderBottom: 0 }}>
            <span className=${"status-pill " + (saleLive ? "verified" : "neutral")}>
              ${saleLive ? SALE.label[lang] : a.saleOff}</span>
            <div className="grow"><b>${saleLive ? a.saleOn : a.saleOff}</b>
              <span>${SALE.offers.length ? SALE.offers[0][lang] : ""}</span></div>
            <button className="adm-btn small" onClick=${() => go("sale")}>${a.manageSale}</button>
          </div>
        </section>
        <section className="adm-card">
          <h3>${a.stockAlerts}</h3>
          ${lowStock.length === 0
            ? html`<p className="adm-card-sub" style=${{ margin: "6px 0 0" }}>${a.stockOk}</p>`
            : lowStock.map(p => html`
              <div className="adm-row" key=${p.id}>
                <span className="adm-thumb"><${ProductImage} p=${p} alt="" size="sm" /></span>
                <div className="grow"><b>${p.name}</b><span>${p.brand} · ${t.cats[p.cat]}</span></div>
                <span className="adm-tag low">${p.stock} ${a.leftWord}</span>
              </div>`)}
        </section>
        ${top.length > 0 && html`
        <section className="adm-card">
          <h3>${a.topGadgets}</h3>
          ${top.map(x => html`
            <div className="adm-row" key=${x.name}>
              <div className="grow"><b>${x.name}</b></div>
              <span className="amt">${x.qty} ${a.soldWord}</span>
            </div>`)}
        </section>`}
      </div>
    </div>
  </div>`;
}

/* ---------------- orders & sales ---------------- */
function AdmOrders({ A }) {
  const { a, t, lang, orders, onUpdateOrder, onDeleteOrder, toast } = A;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState("");
  const matches = o => {
    if (filter === "pending" && o.paymentStatus !== "pending") return false;
    if (filter === "verified" && o.paymentStatus !== "verified") return false;
    if (["confirmed", "delivered", "cancelled"].includes(filter) && o.orderStatus !== filter) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return (o.id + " " + o.name + " " + o.phone + " " + o.trxId).toLowerCase().includes(needle);
  };
  const list = orders.filter(matches);
  const payLabel = s => s === "verified" ? t.verified : s === "rejected" ? t.paymentRejected : t.paymentPending;
  const ordLabel = s => s === "confirmed" ? t.confirmed : s === "delivered" ? t.delivered
    : s === "cancelled" ? t.cancelled : t.pendingVerification;
  const act = (o, patch, msg) => { onUpdateOrder(o.id, patch); toast(msg || a.orderUpdated); };

  return html`
  <div>
    <input className="adm-search" value=${q} placeholder=${a.searchOrders}
      onInput=${e => setQ(e.target.value)} aria-label=${a.searchOrders} />
    <div className="adm-filters">
      ${Object.keys(a.filters).map(k => html`
        <button key=${k} className=${filter === k ? "on" : ""}
          onClick=${() => setFilter(k)}>${a.filters[k]}</button>`)}
    </div>
    ${list.length === 0
      ? html`<section className="adm-card"><div className="adm-empty"><b>${a.noOrders}</b>${a.noOrdersP}</div></section>`
      : html`<div className="adm-list">
        ${list.map(o => {
          const open = openId === o.id;
          return html`
          <article className="adm-card" key=${o.id}>
            <button className="adm-order-head" onClick=${() => setOpenId(open ? "" : o.id)}
              aria-expanded=${open}>
              <span className="adm-order-id">${o.id}</span>
              <span className="adm-order-date">${admDate(o.createdAt, lang)}</span>
              <span className="adm-pills">
                <span className=${"status-pill " + (o.paymentStatus === "verified" ? "verified"
                  : o.paymentStatus === "rejected" ? "rejected" : "pending")}>
                  ${t.paymentStatus}: ${payLabel(o.paymentStatus)}</span>
                <span className=${"status-pill " + (o.orderStatus === "pending_verification" ? "neutral" : o.orderStatus)}>
                  ${t.orderStatus}: ${ordLabel(o.orderStatus)}</span>
              </span>
              <span className="adm-order-total">${taka(o.total)}</span>
              <span aria-hidden="true" style=${{ color: "var(--faint)" }}>${open ? "▴" : "▾"}</span>
            </button>
            <p className="adm-customer"><b>${o.name}</b> · ${o.phone}
              · <a href=${"tel:" + o.phone}>${a.callWord}</a><br/>${o.address}</p>
            ${open && html`
            <div>
              <div className="adm-items">
                ${o.items.map((i, ix) => html`
                  <div key=${ix}><span>${i.qty} × ${i.name} — ${i.finish} · ${i.variant}</span>
                    <b>${taka(i.unit * i.qty)}</b></div>`)}
                <div><span>${t.total}</span><b>${taka(o.total)}</b></div>
              </div>
              <div className="adm-details">
                <div><span>${t.paymentMethod}</span>
                  <b>${o.payType === "cod" ? t.cod : t.fullPay} · ${t.channels[o.channel]}</b></div>
                <div><span>${o.payType === "cod" ? t.advancePaid : t.fullPaid}</span><b>${taka(o.amountNow)}</b></div>
                <div><span>${t.dueAmount}</span><b>${taka(o.due)}</b></div>
                <div><span>${t.trxId}</span><b>${o.trxId}</b></div>
                ${o.sender && html`<div><span>${t.senderNumber}</span><b>${o.sender}</b></div>`}
              </div>
              <div className="adm-actions">
                ${o.paymentStatus === "pending" && html`
                  <button className="adm-btn small primary"
                    onClick=${() => act(o, { paymentStatus: "verified" }, a.paymentVerified)}>${a.verify}</button>
                  <button className="adm-btn small danger"
                    onClick=${() => act(o, { paymentStatus: "rejected" }, a.paymentRejectedMsg)}>${a.reject}</button>`}
                ${o.orderStatus === "pending_verification" && html`
                  <button className="adm-btn small"
                    onClick=${() => act(o, { orderStatus: "confirmed" })}>${a.confirmOrder}</button>`}
                ${o.orderStatus === "confirmed" && html`
                  <button className="adm-btn small primary"
                    onClick=${() => act(o, { orderStatus: "delivered", due: 0 })}>${a.markDelivered}</button>`}
                ${o.orderStatus !== "cancelled" && o.orderStatus !== "delivered" && html`
                  <button className="adm-btn small"
                    onClick=${() => act(o, { orderStatus: "cancelled" })}>${a.cancelOrder}</button>`}
                <${AdmDangerBtn} small label=${a.deleteOrder} armedLabel=${a.sureDelete}
                  onConfirm=${() => { onDeleteOrder(o.id); toast(a.orderUpdated); }} />
              </div>
            </div>`}
          </article>`;
        })}
      </div>`}
  </div>`;
}

/* ---------------- products ---------------- */
function AdmProductEditor({ A, product, onDone }) {
  const { a, t, toast, bump } = A;
  const isNew = !product;
  const [f, setF] = useState(() => product ? {
    name: product.name, brand: product.brand, cat: product.cat,
    price: String(product.price), salePrice: product.salePrice ? String(product.salePrice) : "",
    stock: String(product.stock), tag: product.tag || "", img: product.img,
    lineEn: product.line.en, lineBn: product.line.bn
  } : {
    name: "", brand: "", cat: "creative", price: "", salePrice: "", stock: "1",
    tag: "new", img: "assets/img/products/drone.webp", lineEn: "", lineBn: ""
  });
  const [error, setError] = useState("");
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));
  const preview = { img: f.img || "assets/img/products/drone.webp", fit: "contain", alt: f.name };

  const save = () => {
    const price = parseInt(f.price, 10);
    const salePrice = f.salePrice.trim() ? parseInt(f.salePrice, 10) : null;
    const stock = Math.max(0, parseInt(f.stock, 10) || 0);
    if (!f.name.trim() || !Number.isFinite(price) || price <= 0) { setError(a.needNamePrice); return; }
    if (salePrice != null && (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= price)) {
      setError(a.salePriceBad); return;
    }
    if (isNew) {
      const hues = ["#ff8a1e", "#6db9f2", "#7a5cff", "#4d7cff", "#b06cff", "#d8f34e"];
      const maxIndex = PRODUCTS.reduce((m, p) => Math.max(m, parseInt(p.index, 10) || 0), 0);
      PRODUCTS.push({
        id: f.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
          + "-" + Date.now().toString(36),
        index: String(maxIndex + 1).padStart(2, "0"),
        cat: f.cat, name: f.name.trim(), brand: f.brand.trim() || "SheikMart",
        img: preview.img, alt: f.name.trim(), fit: "contain",
        hue: hues[PRODUCTS.length % hues.length], tag: f.tag || undefined,
        bg: "linear-gradient(165deg,#ffffff,#eef0f2)",
        price, salePrice: salePrice || undefined, stock,
        chip: ["New", "Gadget"], chipBn: ["নতুন", "গ্যাজেট"],
        line: { en: f.lineEn.trim() || f.name.trim(), bn: f.lineBn.trim() || f.lineEn.trim() || f.name.trim() },
        finishes: [["Standard", "#c9c9c7"]], variants: [["Standard", 0]],
        specs: [[f.brand.trim() || "Brand", t.cats[f.cat] || f.cat]]
      });
      persistAdminCatalog(); bump(); toast(a.productAdded); onDone();
    } else {
      product.name = f.name.trim();
      product.brand = f.brand.trim() || product.brand;
      product.cat = f.cat;
      product.price = price;
      if (salePrice) product.salePrice = salePrice; else delete product.salePrice;
      product.stock = stock;
      if (f.tag) product.tag = f.tag; else delete product.tag;
      product.img = preview.img;
      product.alt = f.name.trim();
      product.line = { en: f.lineEn.trim() || product.line.en, bn: f.lineBn.trim() || product.line.bn };
      persistAdminCatalog(); bump(); toast(a.saved); onDone();
    }
  };

  return html`
  <div className="adm-editor">
    <div className="adm-editor-preview"><${ProductImage} p=${preview} alt="" size="md" /></div>
    <div className="adm-field-grid">
      <div className="field"><label>${a.fName}</label>
        <input value=${f.name} onInput=${e => set("name", e.target.value)} /></div>
      <div className="field"><label>${a.fBrand}</label>
        <input value=${f.brand} onInput=${e => set("brand", e.target.value)} /></div>
      <div className="field"><label>${a.fCat}</label>
        <select value=${f.cat} onChange=${e => set("cat", e.target.value)}>
          ${CATS.filter(c => c !== "all").map(c => html`<option key=${c} value=${c}>${t.cats[c]}</option>`)}
        </select></div>
      <div className="field"><label>${a.fTag}</label>
        <select value=${f.tag} onChange=${e => set("tag", e.target.value)}>
          <option value="">${a.tagNone}</option>
          <option value="hot">${t.hot}</option>
          <option value="best">${t.best}</option>
          <option value="new">${t.newArrival}</option>
        </select></div>
      <div className="field"><label>${a.fPrice}</label>
        <input value=${f.price} inputMode="numeric"
          onInput=${e => set("price", e.target.value.replace(/[^0-9]/g, ""))} /></div>
      <div className="field"><label>${a.fSalePrice}</label>
        <input value=${f.salePrice} inputMode="numeric"
          onInput=${e => set("salePrice", e.target.value.replace(/[^0-9]/g, ""))} /></div>
      <div className="field"><label>${a.fStock}</label>
        <input value=${f.stock} inputMode="numeric"
          onInput=${e => set("stock", e.target.value.replace(/[^0-9]/g, ""))} /></div>
      <div className="field"><label>${a.fImg}</label>
        <input value=${f.img} onInput=${e => set("img", e.target.value)} />
        <p className="field-hint">${a.fImgHint}</p></div>
      <div className="field"><label>${a.fLineEn}</label>
        <textarea value=${f.lineEn} onInput=${e => set("lineEn", e.target.value)}></textarea></div>
      <div className="field"><label>${a.fLineBn}</label>
        <textarea value=${f.lineBn} onInput=${e => set("lineBn", e.target.value)}></textarea></div>
    </div>
    ${error && html`<p className="form-error" role="alert">${error}</p>`}
    <div className="adm-actions" style=${{ marginTop: "4px" }}>
      <button className="adm-btn primary" onClick=${save}>${a.save}</button>
      <button className="adm-btn" onClick=${onDone}>${a.cancel}</button>
    </div>
  </div>`;
}

function AdmProducts({ A }) {
  const { a, t, toast, bump } = A;
  const [editing, setEditing] = useState(""); /* product id | "new" | "" */
  const visibleCount = PRODUCTS.filter(p => !p.hidden).length;
  const toggleHidden = p => {
    if (!p.hidden && visibleCount <= 1) { toast(a.lastVisible); return; }
    p.hidden = !p.hidden;
    persistAdminCatalog(); bump();
    toast(p.hidden ? a.productHidden : a.productShown);
  };
  const remove = p => {
    if (!p.hidden && visibleCount <= 1) { toast(a.lastVisible); return; }
    const ix = PRODUCTS.indexOf(p);
    if (ix >= 0) PRODUCTS.splice(ix, 1);
    persistAdminCatalog(); bump(); toast(a.productDeleted);
  };
  return html`
  <div>
    <div className="adm-sec-head">
      <div className="grow"><h3>${a.nav.products} (${PRODUCTS.length})</h3><p>${a.productsSub}</p></div>
      <button className="adm-btn primary" onClick=${() => setEditing(editing === "new" ? "" : "new")}>
        ${a.addProduct}</button>
    </div>
    ${editing === "new" && html`
      <section className="adm-card" style=${{ marginBottom: "14px" }}>
        <h3>${a.newProduct}</h3>
        <${AdmProductEditor} A=${A} product=${null} onDone=${() => setEditing("")} />
      </section>`}
    <div className="adm-list">
      ${PRODUCTS.map(p => html`
      <article className="adm-card" key=${p.id}>
        <div className="adm-prod-row">
          <span className="adm-thumb"><${ProductImage} p=${p} alt="" size="sm" /></span>
          <div className="adm-prod-meta">
            <b>${p.name}
              ${p.hidden && html`<span className="adm-tag hidden-tag">${a.hiddenTag}</span>`}
              ${p.salePrice && p.salePrice < p.price && html`<span className="adm-tag sale">${a.saleTag}</span>`}
              ${!p.hidden && p.stock <= 2 && html`<span className="adm-tag low">${a.lowTag}</span>`}
            </b>
            <span>${p.index} · ${p.brand} · ${t.cats[p.cat]} · ${a.fStock}: ${p.stock}</span>
            <span className="price">${p.salePrice && p.salePrice < p.price
              ? html`${taka(p.salePrice)}<s>${taka(p.price)}</s>` : taka(p.price)}</span>
          </div>
          <div style=${{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button className="adm-btn small"
              onClick=${() => setEditing(editing === p.id ? "" : p.id)}>${a.edit}</button>
            <button className="adm-btn small" onClick=${() => toggleHidden(p)}>
              ${p.hidden ? a.show : a.hide}</button>
            <${AdmDangerBtn} small label=${a.deleteOrder} armedLabel=${a.sureDelete}
              onConfirm=${() => remove(p)} />
          </div>
        </div>
        ${editing === p.id && html`
          <${AdmProductEditor} A=${A} product=${p} onDone=${() => setEditing("")} />`}
      </article>`)}
    </div>
  </div>`;
}

/* ---------------- sale & offers ---------------- */
function AdmSale({ A }) {
  const { a, toast, bump } = A;
  const [active, setActive] = useState(SALE.active);
  const [label, setLabel] = useState({ ...SALE.label });
  const [offers, setOffers] = useState(() => SALE.offers.map(o => ({ ...o })));
  const [endsAt, setEndsAt] = useState(() => SALE.endsAt
    ? new Date(SALE.endsAt).toISOString().slice(0, 16) : "");
  const setOffer = (i, k, v) =>
    setOffers(prev => prev.map((o, ix) => ix === i ? { ...o, [k]: v } : o));
  const save = () => {
    SALE.active = active;
    SALE.label = { en: label.en.trim() || SALE.label.en, bn: label.bn.trim() || SALE.label.bn };
    SALE.offers = offers.filter(o => o.en.trim() || o.bn.trim())
      .map(o => ({ en: o.en.trim() || o.bn.trim(), bn: o.bn.trim() || o.en.trim() }));
    SALE.endsAt = endsAt ? new Date(endsAt).toISOString() : null;
    persistAdminCatalog(); bump(); toast(a.saleSaved);
  };
  return html`
  <div>
    <section className="adm-card">
      <div className="adm-toggle-row">
        <div className="grow"><b>${a.saleToggle}</b><span>${a.saleToggleSub}</span></div>
        <button type="button" className=${"adm-switch" + (active ? " on" : "")}
          role="switch" aria-checked=${active} aria-label=${a.saleToggle}
          onClick=${() => setActive(!active)}></button>
      </div>
      <div className="adm-field-grid" style=${{ marginTop: "10px" }}>
        <div className="field"><label>${a.saleLabelEn}</label>
          <input value=${label.en} onInput=${e => setLabel({ ...label, en: e.target.value })} /></div>
        <div className="field"><label>${a.saleLabelBn}</label>
          <input value=${label.bn} onInput=${e => setLabel({ ...label, bn: e.target.value })} /></div>
        <div className="field"><label>${a.endsAt}</label>
          <input type="datetime-local" value=${endsAt}
            onInput=${e => setEndsAt(e.target.value)} />
          <p className="field-hint">${a.endsAtHint}</p></div>
        <div className="field"><label> </label>
          <button className="adm-btn small" onClick=${() => setEndsAt("")}>${a.clearEnds}</button></div>
      </div>
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <h3>${a.offersH}</h3>
      <p className="adm-card-sub">${a.offersSub}</p>
      ${offers.map((o, i) => html`
        <div className="adm-offer-row" key=${i}>
          <div className="field"><label>${a.offerEn} ${i + 1}</label>
            <input value=${o.en} onInput=${e => setOffer(i, "en", e.target.value)} /></div>
          <div className="field"><label>${a.offerBn} ${i + 1}</label>
            <input value=${o.bn} onInput=${e => setOffer(i, "bn", e.target.value)} /></div>
          <button className="adm-btn small danger"
            onClick=${() => setOffers(prev => prev.filter((_, ix) => ix !== i))}>${a.removeOffer}</button>
        </div>`)}
      <div className="adm-actions">
        <button className="adm-btn" onClick=${() => setOffers(prev => prev.concat([{ en: "", bn: "" }]))}>
          ${a.addOffer}</button>
        <button className="adm-btn primary" onClick=${save}>${a.save}</button>
      </div>
      <p className="adm-note">${a.productsSub}</p>
    </section>
  </div>`;
}

/* ---------------- users ---------------- */
function AdmUsers({ A }) {
  const { a, t, lang, accounts, orders, onDeleteUser, toast } = A;
  const [q, setQ] = useState("");
  const [openPhone, setOpenPhone] = useState("");
  const users = Object.values(accounts)
    .sort((x, y) => String(y.createdAt || "").localeCompare(String(x.createdAt || "")))
    .filter(u => {
      const needle = q.trim().toLowerCase();
      return !needle || (u.name + " " + u.phone).toLowerCase().includes(needle);
    });
  return html`
  <div>
    <input className="adm-search" value=${q} placeholder=${a.searchUsers}
      onInput=${e => setQ(e.target.value)} aria-label=${a.searchUsers}
      style=${{ marginBottom: "18px" }} />
    ${users.length === 0
      ? html`<section className="adm-card"><div className="adm-empty"><b>${a.noUsers}</b>${a.noUsersP}</div></section>`
      : html`<div className="adm-list">
        ${users.map(u => {
          const mine = orders.filter(o => o.phone === u.phone);
          const spent = mine.filter(o => o.orderStatus !== "cancelled")
            .reduce((s, o) => s + o.total, 0);
          const due = mine.filter(o => o.orderStatus !== "cancelled" && o.orderStatus !== "delivered")
            .reduce((s, o) => s + (o.due || 0), 0);
          const open = openPhone === u.phone;
          return html`
          <article className="adm-card" key=${u.phone}>
            <div className="adm-prod-row">
              <span className="adm-avatar" aria-hidden="true">${initialsOf(u.name)}</span>
              <div className="adm-prod-meta">
                <b>${u.name}</b>
                <span>${u.phone}${u.createdAt ? " · " + a.joined + " " + admDate(u.createdAt, lang) : ""}</span>
                <span>${mine.length} ${a.ordersWord} · ${a.spent}: ${taka(spent)} · ${a.dueWord}: ${taka(due)}</span>
              </div>
              <div style=${{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a className="adm-btn small" href=${"tel:" + u.phone} style=${{ textDecoration: "none" }}>
                  ${a.callWord}</a>
                ${mine.length > 0 && html`
                  <button className="adm-btn small"
                    onClick=${() => setOpenPhone(open ? "" : u.phone)}>${a.theirOrders}</button>`}
                <${AdmDangerBtn} small label=${a.deleteUser} armedLabel=${a.sureDelete}
                  onConfirm=${() => { onDeleteUser(u.phone); toast(a.userDeleted); }} />
              </div>
            </div>
            ${open && html`
            <div style=${{ marginTop: "14px" }}>
              ${mine.map(o => html`
                <div className="adm-row" key=${o.id}>
                  <div className="grow"><b>${o.id}</b>
                    <span>${admDate(o.createdAt, lang)} · ${o.items.map(i => i.qty + " × " + i.name).join(", ")}</span></div>
                  <span className=${"status-pill " + (o.paymentStatus === "verified" ? "verified"
                    : o.paymentStatus === "rejected" ? "rejected" : "pending")}>
                    ${o.paymentStatus === "verified" ? t.verified
                      : o.paymentStatus === "rejected" ? t.paymentRejected : t.paymentPending}</span>
                  <span className="amt">${taka(o.total)}</span>
                </div>`)}
            </div>`}
          </article>`;
        })}
      </div>`}
  </div>`;
}

/* ---------------- settings ---------------- */
function AdmSettings({ A }) {
  const { a, toast, bump, onResetDemo } = A;
  const [pay, setPay] = useState(() => ({
    bkash_send: PAYMENT_CONFIG.bkash_send.number,
    bkash_payment: PAYMENT_CONFIG.bkash_payment.number,
    nagad: PAYMENT_CONFIG.nagad.number,
    bank: PAYMENT_CONFIG.bank.number
  }));
  const cred = adminCred();
  const [login, setLogin] = useState({ user: cred.user, current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const savePayments = () => {
    PAYMENT_CONFIG.bkash_send.number = pay.bkash_send.trim();
    PAYMENT_CONFIG.bkash.number = pay.bkash_send.trim(); /* COD advance uses the same bKash */
    PAYMENT_CONFIG.bkash_payment.number = pay.bkash_payment.trim();
    PAYMENT_CONFIG.nagad.number = pay.nagad.trim();
    PAYMENT_CONFIG.bank.number = pay.bank.trim();
    persistAdminCatalog(); bump(); toast(a.paymentsSaved);
  };
  const saveLogin = () => {
    if (!login.user.trim()) { setError(a.userEmpty); return; }
    if (login.current !== cred.pass) { setError(a.wrongCurrent); return; }
    if (login.next.length < 4) { setError(a.passShort); return; }
    if (login.next !== login.confirm) { setError(a.passMismatch); return; }
    saveAdminCred({ user: login.user.trim(), pass: login.next });
    setAdminSession(true);
    setLogin({ user: login.user.trim(), current: "", next: "", confirm: "" });
    setError(""); toast(a.loginSaved);
  };
  return html`
  <div>
    <section className="adm-card">
      <h3>${a.payNumbers}</h3>
      <p className="adm-card-sub">${a.payNumbersSub}</p>
      <div className="adm-field-grid">
        <div className="field"><label>${a.bkashSend}</label>
          <input value=${pay.bkash_send} autoComplete="off"
            onInput=${e => setPay({ ...pay, bkash_send: e.target.value })} /></div>
        <div className="field"><label>${a.bkashPayment}</label>
          <input value=${pay.bkash_payment} autoComplete="off"
            onInput=${e => setPay({ ...pay, bkash_payment: e.target.value })} /></div>
        <div className="field"><label>${a.nagad}</label>
          <input value=${pay.nagad} autoComplete="off"
            onInput=${e => setPay({ ...pay, nagad: e.target.value })} /></div>
        <div className="field"><label>${a.bank}</label>
          <input value=${pay.bank} autoComplete="off"
            onInput=${e => setPay({ ...pay, bank: e.target.value })} /></div>
      </div>
      <button className="adm-btn primary" onClick=${savePayments}>${a.savePayments}</button>
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <h3>${a.changeLogin}</h3>
      <p className="adm-card-sub">${a.changeLoginSub}</p>
      <div className="adm-field-grid">
        <div className="field"><label>${a.username}</label>
          <input value=${login.user} autoComplete="username"
            onInput=${e => setLogin({ ...login, user: e.target.value })} /></div>
        <div className="field"><label>${a.currentPass}</label>
          <input type="password" value=${login.current} autoComplete="current-password"
            onInput=${e => setLogin({ ...login, current: e.target.value })} /></div>
        <div className="field"><label>${a.newPass}</label>
          <input type="password" value=${login.next} autoComplete="new-password"
            onInput=${e => setLogin({ ...login, next: e.target.value })} /></div>
        <div className="field"><label>${a.confirmPass}</label>
          <input type="password" value=${login.confirm} autoComplete="new-password"
            onInput=${e => setLogin({ ...login, confirm: e.target.value })} /></div>
      </div>
      ${error && html`<p className="form-error" role="alert">${error}</p>`}
      <button className="adm-btn primary" onClick=${saveLogin}>${a.saveLogin}</button>
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <h3>${a.danger}</h3>
      <p className="adm-card-sub">${a.dangerSub}</p>
      <div className="adm-actions" style=${{ marginTop: "2px" }}>
        <${AdmDangerBtn} label=${a.resetCatalog} armedLabel=${a.sureReset}
          onConfirm=${() => { clearAdminCatalog(); toast(a.resetting); setTimeout(() => window.location.reload(), 500); }} />
        <${AdmDangerBtn} label=${a.resetDemo} armedLabel=${a.sureReset}
          onConfirm=${() => { onResetDemo(); toast(a.orderUpdated); }} />
      </div>
      <p className="adm-note">${a.demoNote}</p>
    </section>
  </div>`;
}

/* ---------------- panel shell ---------------- */
const ADM_SECTIONS = ["dashboard", "orders", "products", "sale", "users", "settings"];
function AdminPanel({ t, lang, setLang, theme, toggleTheme, orders, accounts,
                      onUpdateOrder, onDeleteOrder, onDeleteUser, onResetDemo, onExit }) {
  const a = ADM_STR[lang];
  const [authed, setAuthed] = useState(() => adminLoggedIn());
  const [section, setSection] = useState("dashboard");
  const [toastMsg, setToastMsg] = useState("");
  const [, setTick] = useState(0);
  const toast = msg => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  };
  const go = next => { setSection(next); window.scrollTo(0, 0); };
  const pendingCount = orders.filter(o =>
    o.paymentStatus === "pending" && o.orderStatus !== "cancelled").length;
  const A = { a, t, lang, orders, accounts, go, toast,
              onUpdateOrder, onDeleteOrder, onDeleteUser, onResetDemo,
              bump: () => setTick(x => x + 1) };

  if (!authed) return html`
    <${AdminLogin} a=${a} lang=${lang} setLang=${setLang} theme=${theme}
      toggleTheme=${toggleTheme} onLogin=${() => setAuthed(true)} onExit=${onExit} />`;

  const navBtn = key => html`
    <button key=${key} className=${section === key ? "on" : ""} onClick=${() => go(key)}
      aria-current=${section === key ? "page" : null}>
      <${AdmIcon} name=${key} />
      <span>${a.nav[key]}</span>
      ${key === "orders" && pendingCount > 0 && html`<span className="adm-count">${pendingCount}</span>`}
    </button>`;

  return html`
  <div className="adm-shell">
    <aside className="adm-side">
      <div className="adm-brand">
        <${LogoMark} />
        <span><span className="adm-brand-word">Sheik<b>Mart</b></span>
          <span className="adm-brand-sub">${a.panel}</span></span>
      </div>
      <nav className="adm-nav" aria-label=${a.panel}>
        ${ADM_SECTIONS.map(navBtn)}
      </nav>
      <div className="adm-side-foot">
        <button onClick=${onExit}><${AdmIcon} name="store" /><span>${a.viewStore}</span></button>
        <button className="danger" onClick=${() => { setAdminSession(false); setAuthed(false); }}>
          <${AdmIcon} name="logout" /><span>${a.logout}</span></button>
      </div>
    </aside>

    <main className="adm-main">
      <div className="adm-top">
        <div>
          <h2>${a.nav[section]}</h2>
          <p>${a.sub[section]}</p>
        </div>
        <div className="adm-top-actions">
          <span className="adm-chip"><span className="acc-dot" aria-hidden="true"></span>${adminCred().user}</span>
          <button className="icon-btn theme-btn" onClick=${toggleTheme}
            aria-label=${theme === "dark" ? t.toLight : t.toDark} title=${theme === "dark" ? t.toLight : t.toDark}>
            <svg className="ic-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
            <svg className="ic-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          </button>
          <button className="icon-btn lang-btn" onClick=${() => setLang(lang === "en" ? "bn" : "en")}
            aria-label="Switch language">${lang === "en" ? "বাংলা" : "EN"}</button>
          <button className="icon-btn" onClick=${onExit} aria-label=${a.viewStore} title=${a.viewStore}>
            <${AdmIcon} name="store" size=${18} /></button>
          <button className="icon-btn" onClick=${() => { setAdminSession(false); setAuthed(false); }}
            aria-label=${a.logout} title=${a.logout}>
            <${AdmIcon} name="logout" size=${18} /></button>
        </div>
      </div>

      ${section === "dashboard" && html`<${AdmDashboard} A=${A} />`}
      ${section === "orders" && html`<${AdmOrders} A=${A} />`}
      ${section === "products" && html`<${AdmProducts} A=${A} />`}
      ${section === "sale" && html`<${AdmSale} A=${A} />`}
      ${section === "users" && html`<${AdmUsers} A=${A} />`}
      ${section === "settings" && html`<${AdmSettings} A=${A} />`}
    </main>

    <nav className="adm-tabs" aria-label=${a.panel}>
      ${ADM_SECTIONS.map(key => html`
        <button key=${key} className=${section === key ? "on" : ""} onClick=${() => go(key)}
          aria-current=${section === key ? "page" : null}>
          <${AdmIcon} name=${key} size=${20} />
          <span>${a.nav[key].split(" ")[0]}</span>
          ${key === "orders" && pendingCount > 0 && html`<span className="adm-count">${pendingCount}</span>`}
        </button>`)}
    </nav>
    ${toastMsg && html`<div className="adm-toast" role="status">✓ ${toastMsg}</div>`}
  </div>`;
}
