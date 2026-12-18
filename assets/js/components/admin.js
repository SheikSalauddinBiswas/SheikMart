"use strict";
/* SheikMart — admin panel. Opens ONLY from the address bar:
   sheikmart.cu.ma/admin (or #admin). There is deliberately no
   button or link to it anywhere on the storefront.
   First visit asks the owner to create their admin login
   (no shipped default password). Sections: Dashboard, Orders &
   Sales, Reports (Excel downloads: date-wise sales, product
   inventory, users, admin login history with session durations),
   Products (add / edit opens its own page, with photo upload that
   is compressed before saving), Categories, Sale & Offers,
   Site Edit (every storefront text EN + বাংলা, logo, serials),
   Users, Email & OTP (every OTP/test mail from the no-reply
   address noreply@sheikmart.cu.ma recorded as sent / failed /
   blocked with the provider that carried it — Brevo for now
   while hosting mail is blocked, hosting SMTP/PHP mail after
   the config.php switch back — plus a test-mail button, so
   the owner can see whether a mail really went out),
   Admin Users (several admin logins with roles), Trash and
   Settings (payment numbers, database / PHP backend, demo data).
   An admin idle for 15 minutes is logged out automatically.
   When the PHP/MySQL backend answers (live hosting) every edit,
   login, account and order goes to the database through
   assets/js/data/api.js, so changes show on every device. With no
   backend (preview) the panel runs as a browser-only demo. */

const ADM_STR = {
  en: {
    panel: "Admin panel", loginH: "Welcome back", loginP: "Log in to manage SheikMart — sales, products, users, everything.",
    username: "Username", password: "Password", loginBtn: "Log in to admin", loggingIn: "Logging in…",
    wrongCred: "Wrong username or password. Please try again.",
    setupH: "Create your admin login",
    setupP: "First time here — create the main (super admin) account with your own name, username and password. You can add more admin users later inside the panel.",
    setupBtn: "Create admin account & enter",
    setupNote: "Choose a password only you know. On the live site it is stored hashed in the database; in demo mode it stays in this browser.",
    setupDone: "The admin account already exists — setup is locked. Log in with your username and password.",
    connProblem: "Could not reach the database, so the panel cannot check your login right now. Nothing was changed — check your connection and try again.",
    retryBtn: "Try again",
    demoLoginNote: "Demo preview — no database is connected here, so this login is saved only in this browser. On sheikmart.cu.ma the admin account lives in the database.",
    backStore: "← Back to the store", viewStore: "View store", logout: "Log out",
    idleLogout: "You were logged out automatically after 15 minutes without activity. Please log in again.",
    idleWarn: "Still there? You will be logged out in 1 minute without activity.",
    showPass: "Show password", hidePass: "Hide password",
    nav: { dashboard: "Dashboard", orders: "Orders & Sales", reports: "Reports", products: "Products",
           categories: "Categories", sale: "Sale & Offers", site: "Site Edit",
           users: "Users", mail: "Email & OTP", adminUsers: "Admin Users", trash: "Trash", settings: "Settings",
           productEdit: "Product", categoryEdit: "Category" },
    sub: { dashboard: "The whole shop at a glance — sales, payments waiting, stock.",
           orders: "Every order, its TrxID and payment — verify, confirm, deliver.",
           reports: "Download Excel reports — date-wise sales, inventory, users and admin logins.",
           products: "Add or edit a gadget on its own page — photo, category, price, stock.",
           categories: "Group gadgets category-wise — add, rename, reorder, hide.",
           sale: "The sale bar above the navbar and the sale page, controlled from here.",
           site: "Edit the whole site A to Z — every text in English and বাংলা, logo, contact, serials.",
           users: "Everyone who created an account or ordered — email, mobile, pending (OTP not entered) or active. A pending account shows its OTP code here, so you can give it to the customer manually.",
           mail: "Did the OTP mail really go out? Every mail from the no-reply address, sent / failed, plus a test mail.",
           adminUsers: "Who can log in to this panel — add admin users with their own name and password.",
           trash: "Deleted items wait here for at most 1 day — restore them, or they are permanently deleted (photos too).",
           settings: "Payment numbers, your login and the MySQL database.",
           productEdit: "Fill in the details and upload the photo — it is compressed automatically.",
           categoryEdit: "Category name in English and বাংলা, order and visibility." },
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
    cancelOrder: "Cancel order", deleteOrder: "Delete", sureDelete: "Tap again — move to Trash",
    orderUpdated: "Order updated", paymentVerified: "Payment verified",
    paymentRejectedMsg: "Payment rejected",
    addProduct: "＋ Add product", edit: "Edit", hide: "Hide", show: "Show",
    hiddenTag: "Hidden", saleTag: "On sale", lowTag: "Low stock",
    productsSub: "Edit the three prices, stock or hide a gadget — saved to the database, the storefront updates right away on every device.",
    fName: "Product name", fBrand: "Brand", fCat: "Category", fPrice: "Regular price (৳)",
    fDiscountPrice: "Discount price (৳, blank = none)",
    fSalePrice: "Sale price (৳, blank = no sale)", fStock: "Stock", fTag: "Badge",
    priceHint: "Customers normally pay the discount price, with the regular price struck through (e.g. regular ৳3,000 → discount ৳2,900). When you switch a sale on, the price drops to the sale price everywhere (e.g. ৳2,850) — keep it below the discount price.",
    tagNone: "No badge", fImg: "Image path / URL", fImgHint: "e.g. assets/img/products/drone.webp — new photos get the watermark overlay automatically.",
    fLineEn: "Short line (English)", fLineBn: "Short line (বাংলা)",
    save: "Save changes", cancel: "Cancel", saved: "Saved — the storefront is updated",
    productAdded: "Product added to the storefront", productDeleted: "Moved to Trash — permanently deleted after 1 day",
    productHidden: "Hidden from the storefront", productShown: "Visible on the storefront again",
    lastVisible: "At least one gadget must stay visible on the storefront.",
    needNamePrice: "Please give the product a name and a price above 0.",
    discountPriceBad: "Discount price must be lower than the regular price (or blank).",
    salePriceBad: "Sale price must be lower than the discount price — or the regular price when there is no discount (or blank).",
    newProduct: "New product",
    saleToggle: "Sale live on the site", saleToggleSub: "Shows the sale bar above the navbar, fills the sale page, and drops every product with a sale price to that price across the whole site.",
    saleLabelEn: "Sale label (English)", saleLabelBn: "Sale label (বাংলা)",
    offersH: "Offers in the sale bar", offersSub: "They rotate one by one in the bar above the navbar, and list on the sale page.",
    offerEn: "Offer (English)", offerBn: "Offer (বাংলা)", addOffer: "＋ Add offer", removeOffer: "Remove",
    endsAt: "Sale ends at (optional)", endsAtHint: "With an end time, the bar shows a countdown and the sale switches off by itself. Leave blank for no countdown.",
    clearEnds: "Clear end time", saleSaved: "Sale settings saved",
    searchUsers: "Search name, email or mobile number…",
    noUsers: "No users yet", noUsersP: "Accounts customers create (name + mobile + email, OTP-verified) will appear here.",
    pendingWord: "Pending — OTP not entered", activeWord: "Active",
    otpMailSent: "OTP mail sent successfully", otpMailFailed: "OTP mail FAILED — not sent",
    otpMailBlocked: "OTP mail blocked (send limit)", otpMailNone: "OTP mail: no send recorded yet",
    otpCodeLabel: "OTP code — give it to this customer manually",
    otpValidUntil: "Works until", otpExpiredWord: "This code has expired — make a new one below.",
    otpNoCode: "No code to show yet (it was made before this panel could display it, or no mail went out). Make a new OTP and give that code manually.",
    otpCopy: "Copy code", otpCopied: "OTP code copied", otpCopyFail: "Copy failed — read the code from the screen",
    otpNew: "New OTP", otpMaking: "Making…",
    otpMade: "New OTP made — give this code to the customer. It works for 30 minutes; the old code no longer works.",
    otpMakeFail: "Could not make a new OTP: ",
    otpManualNote: "Only admins see this code. Give it only to this customer — anyone with the code and the account password can activate the account.",
    refreshUsers: "Refresh",
    guestWord: "Guest order", emailWord: "Email",
    joined: "Joined", spent: "Total ordered", dueWord: "Due", deleteUser: "Delete user",
    userDeleted: "Moved to Trash — permanently deleted after 1 day", theirOrders: "Their orders",
    payNumbers: "Payment numbers", payNumbersSub: "Where customers send the advance / full payment. These show at checkout.",
    bkashSend: "bKash — Send Money", bkashPayment: "bKash — Payment (merchant)",
    nagad: "Nagad — Send Money", bank: "Bank account number",
    savePayments: "Save payment numbers", paymentsSaved: "Payment numbers saved",
    changeLogin: "Admin login", changeLoginSub: "Change the username / password for this panel. On the live site it is stored hashed in the database.",
    currentPass: "Current password", newPass: "New password", confirmPass: "Confirm new password",
    saveLogin: "Save login", loginSaved: "Admin login updated — use it next time you log in",
    wrongCurrent: "Current password is wrong.", passMismatch: "New passwords do not match.",
    passShort: "New password must be at least 4 characters.", userEmpty: "Username cannot be empty.",
    danger: "Demo data", dangerSub: "Reset the catalogue, sale and payment numbers back to the sample defaults, or clear demo orders and users.",
    resetCatalog: "Reset catalogue & sale to defaults", resetDemo: "Clear demo orders & users",
    sureReset: "Tap again to confirm", resetting: "Resetting…",
    backToProducts: "← Back to products", backToCategories: "← Back to categories",
    addProductPage: "Add a new product", editProductPage: "Edit product",
    basicInfo: "Basic information", priceStock: "Price & stock",
    photoH: "Product photo", photoSub: "Upload a photo — it is resized and compressed automatically before saving, so hosting storage stays small. The watermark grid is added over it on the site.",
    uploadPhoto: "Upload photo", replacePhoto: "Replace photo", removePhoto: "Remove",
    dropPhoto: "Tap to choose a photo, or drop it here",
    dropPhotoSub: "JPG, PNG or WebP — big phone photos are fine, they shrink automatically.",
    compressing: "Compressing photo…", compressed: "Compressed",
    originalWord: "Original", savedWord: "saved",
    photoTooBig: "That file is not an image. Please choose a JPG, PNG or WebP photo.",
    compressFailed: "The photo could not be compressed. Please try another photo.",
    galleryH: "More photos (optional)", gallerySub: "Up to 4 extra photos, each compressed the same way. They appear in the product window.",
    addGallery: "＋ Add photos",
    descH: "Description", specsH: "Specifications", specsSub: "Shown in the product window, e.g. Camera — 4K/100fps.",
    specKey: "Name", specVal: "Value", addRow: "＋ Add row",
    finishesH: "Finishes / colours", finishName: "Finish name",
    variantsH: "Variants", variantName: "Variant name", variantExtra: "Extra price (৳)",
    chipEn: "Hero chip (English, two short lines)", chipBn: "Hero chip (বাংলা)",
    fSku: "SKU / code (optional)", fHue: "Accent colour", fFit: "Photo fit",
    fitContain: "Whole gadget visible", fitCover: "Fill the frame",
    fHidden: "Hide from the storefront", fHiddenSub: "Hidden gadgets stay in the panel but leave the site.",
    newCategoryQuick: "＋ New category", catNameEn: "Category name (English)",
    catNameBn: "Category name (বাংলা)", createCategory: "Create category",
    categoryCreated: "Category created and selected",
    needCatName: "Please give the category an English name.",
    searchProducts: "Search product, brand or category…",
    allCats: "All categories",
    storageFull: "Browser storage is full — the edit could not be saved. Remove a large photo or reset demo data in Settings.",
    addCategory: "＋ Add category", editCategoryPage: "Edit category",
    addCategoryPage: "Add a new category",
    categoriesSub: "Products are filed category-wise. The order below is the order of the filter buttons on the site.",
    catProducts: "products", catVisible: "Visible on site", catHiddenTag: "Hidden",
    fSort: "Order (1 = first)", fCatActive: "Show on the storefront",
    fCatActiveSub: "Hidden categories keep their products but leave the filter buttons.",
    categorySaved: "Category saved", categoryDeleted: "Moved to Trash — permanently deleted after 1 day",
    catInUse: "This category still has products — move them to another category first.",
    catLastOne: "At least one category must stay.",
    noCategories: "No categories yet", noCategoriesP: "Add your first category, then file products under it.",
    siteTabs: { general: "Header & general", hero: "Hero", collection: "Collection",
                authenticity: "Authenticity", services: "Services",
                salePage: "Sale page", footer: "Footer & contact", serials: "Serials" },
    siteSave: "Save site changes", siteSaved: "Site updated — open the store to see it",
    siteReset: "Reset all site texts to defaults",
    siteNote: "Every text on the storefront lives here, in English and বাংলা side by side. Save, then View store to check. Products, categories, sale and payment numbers have their own sections.",
    enWord: "English", bnWord: "বাংলা",
    logoH: "Logo", logoSub: "Upload a new logo — it is compressed automatically and replaces the mark in the navbar, footer and panel. A transparent PNG or WebP looks best.",
    uploadLogo: "Upload logo", removeLogo: "Use built-in logo", logoSaved: "Logo updated",
    serialsH: "Serial checker", serialsSub: "Serials customers can verify in the Authenticity section. One per row: serial, then what it belongs to.",
    serialWord: "Serial", serialDevice: "Device", addSerial: "＋ Add serial",
    marqueeHint: "One item per line — they scroll in the strip under the hero.",
    addAdminUser: "＋ Add admin user", adminUsersSub: "Each person logs in with their own username and password. Editors can run orders, products, categories and sale; admins can also edit the site, settings and admin users.",
    fFullName: "Full name", fRole: "Role",
    roles: { super: "Super admin", admin: "Admin", editor: "Editor" },
    roleDesc: { super: "Everything, including admin users", admin: "Everything, including admin users",
                editor: "Orders, products, categories, sale" },
    youWord: "You", activeWord: "Active", inactiveWord: "Inactive",
    lastLogin: "Last login", neverWord: "never",
    resetPass: "Reset password", newPassFor: "New password",
    adminUserAdded: "Admin user added — they can log in now",
    adminUserSaved: "Admin user saved", adminUserDeleted: "Moved to Trash — permanently deleted after 1 day",
    needAdminFields: "Please give a name, a username and a password of at least 4 characters.",
    userTaken: "That username is already taken. Choose another one.",
    cannotDeleteSelf: "You cannot delete or deactivate your own login.",
    cannotDeleteLastSuper: "At least one active super admin must remain.",
    deactivate: "Deactivate", activate: "Activate",
    dbH: "Database & PHP backend (MySQL)",
    dbSub: "The full MySQL database and PHP API are ready in the site files. Create a database in your hosting panel, import the SQL file, put the database name / user / password into assets/backend/config.php — then the panel data lives on the server for every visitor.",
    dbDownloadSql: "Download database (SQL)", dbReadme: "Setup guide (README)",
    dbApiFile: "PHP API file", dbHealth: "Test backend connection",
    dbChecking: "Checking…",
    dbOk: "Database connected — edits, accounts and orders save to MySQL and show on every device.",
    dbLiveNote: "Live mode: this panel reads and writes the MySQL database directly. Nothing is saved in this browser — products, categories, sale, site texts, payment numbers, serials, admin logins, customers, orders and Trash all live in the database.",
    passShort8: "Password must be at least 8 characters.",
    syncFailed: "Could not save to the database: ",
    importH: "Edits found in this browser",
    importP: "This browser holds changes, accounts, orders or admin logins that never reached the database (from before the database was connected). Upload them now so every device sees them — the catalogue from this browser will replace the database catalogue. After uploading, nothing stays in this browser.",
    importBtn: "Upload to database",
    importDismiss: "Discard them",
    importing: "Uploading…",
    importDone: "Uploaded to the database",
    importFailed: "Upload failed: ",
    dbNotYet: "Backend not connected yet (this is the demo panel). Upload the site to PHP hosting and finish the setup guide, then test again.",
    dbTables: "Tables ready in the schema",
    moreWord: "More", menuWord: "Menu",
    trashSub: "Anything you delete — product, category, order, user, admin user, serial — waits here for at most 1 day. Restore it within the day, or it is permanently deleted from the database, product photos included.",
    trashEmpty: "Trash is empty", trashEmptyP: "Deleted items will appear here for 1 day before they are permanently deleted.",
    trashRestore: "Restore", trashPurge: "Delete forever", trashSurePurge: "Tap again — delete forever",
    trashEmptyAll: "Empty trash", trashSureEmpty: "Tap again — empty trash",
    trashRestored: "Restored from Trash", trashPurged: "Permanently deleted",
    trashEmptied: "Trash emptied — permanently deleted",
    trashDeletedBy: "Deleted by", trashDeletedAt: "Deleted", trashLeft: "left",
    trashTypes: { product: "Product", category: "Category", order: "Order",
                  customer: "User", admin_user: "Admin user", serial: "Serial" },
    orderDeleted: "Moved to Trash — permanently deleted after 1 day",
    rep: {
      rangeH: "Date range",
      rangeSub: "The sales, user and admin-login reports use this range. The product report is always today's inventory.",
      from: "From", to: "To",
      presets: { today: "Today", d7: "Last 7 days", d30: "Last 30 days", all: "All time" },
      download: "Download Excel", downloaded: "Report downloaded — check your downloads",
      salesH: "Sales report",
      salesSub: "Date-wise sales summary plus every order in the range, in one Excel file.",
      productH: "Product report",
      productSub: "Full inventory — every product, its three prices, stock quantity and stock value.",
      userH: "User report",
      userSub: "Customers who joined in the range, newest first, with their orders and due.",
      loginH: "Admin login report",
      loginSub: "Who logged in to the panel, when, how long each session lasted, and from which IP / device.",
      loginNote: "Login history is recorded from now on. Earlier logins show only as each admin's last-login time in the summary. An admin idle for 15 minutes is logged out automatically.",
      recentSessions: "Recent sessions",
      loading: "Loading…", loadFailed: "Could not load login history: ",
      ordersInRange: "orders in range", salesInRange: "sales in range",
      productsTotal: "products in inventory", unitsInStock: "units in stock",
      stockValue: "stock value (selling price)",
      newUsers: "new users in range", totalUsers: "users in total",
      loginsInRange: "logins in range", adminUsersCount: "admin users",
      noData: "No data in this range yet — the Excel file still downloads with its headings.",
      activeNow: "Active now", loggedOut: "Logged out",
      idleOut: "Auto logout (15 min idle)", sessionEnded: "Session ended (browser closed)",
      durH: "h", durM: "m", durS: "s", lastSession: "Last session",
      cols: {
        date: "Date", orders: "Orders", units: "Units sold",
        gross: "Gross sales (৳)", collected: "Collected — verified (৳)",
        due: "Due (৳)", cancelled: "Cancelled orders",
        orderId: "Order ID", dateTime: "Date & time", customer: "Customer",
        phone: "Mobile", items: "Items", qty: "Qty", total: "Total (৳)",
        paidNow: "Paid now (৳)", channel: "Payment channel", trx: "TrxID",
        payStatus: "Payment status", ordStatus: "Order status",
        product: "Product", brand: "Brand", category: "Category", sku: "SKU",
        regular: "Regular price (৳)", discount: "Discount price (৳)",
        sale: "Sale price (৳)", selling: "Selling price now (৳)",
        stock: "Stock qty", value: "Stock value (৳)", status: "Status",
        visible: "Visible", hidden: "Hidden",
        name: "Name", joined: "Joined", ordersCount: "Orders",
        totalOrdered: "Total ordered (৳)",
        admin: "Admin", username: "Username", role: "Role",
        loginAt: "Login time", lastActivity: "Last activity",
        logoutAt: "Logout time", duration: "Session duration",
        durationMin: "Duration (minutes)", ip: "IP address",
        device: "Device / browser", logins: "Logins in range",
        totalTime: "Total time in range", totalMin: "Total minutes",
        lastLogin: "Last login", currentStatus: "Current status",
        summaryDaily: "Daily summary", orderDetails: "Order details",
        inventory: "Inventory", usersSheet: "Users",
        loginsSheet: "Admin logins", adminSummary: "Admin summary",
        totalRow: "TOTAL"
      }
    },
    mail: {
      statusH: "Mail sending status",
      statusSub: "OTP and test mail go out from the no-reply address — customers cannot reply to them. Every attempt is recorded in the log below, so you can see whether a mail was really sent successfully.",
      fromWord: "From (no-reply)", replyWord: "Reply-To (no-reply)",
      methodWord: "Sending method", methodBrevo: "Brevo (third-party, temporary)", methodSmtp: "SMTP (mailbox login)", methodPhp: "PHP mail()",
      brevoOn: "Brevo is active — OTP mail goes through Brevo (brevo.com) from the no-reply address, because hosting outgoing mail is not sending yet. When hosting mail is fixed, set mail_provider to 'hosting' in config.php on the server to switch back; nothing else changes.",
      brevoKeyMissing: "Mail provider is set to Brevo, but brevo_api_key is still empty in config.php on the server — mail keeps using the hosting path until the key is pasted. At app.brevo.com: verify noreply@sheikmart.cu.ma as a sender (Settings → Senders, Domains & Dedicated IPs → Senders → Add a sender; Brevo emails a confirmation link to that mailbox — open it in webmail and click it, no DNS change needed), create an API key (Settings → SMTP & API → API Keys), and paste it as brevo_api_key in config.php.",
      smtpOn: "Hosting mail is active and SMTP is configured in config.php — the reliable path.",
      smtpOff: "Mail goes through PHP mail(), which many hosts block and Gmail often drops. Either set mail_provider to 'brevo' with a Brevo API key in config.php on the server, or fill the noreply mailbox's SMTP login (smtp_host / smtp_user / smtp_pass) there.",
      phpMailOff: "PHP mail() is disabled on this hosting and no other sender is configured — set up Brevo or SMTP in config.php, otherwise no OTP mail can go out.",
      sent7: "sent (last 7 days)", failed7: "failed (last 7 days)", blocked7: "blocked (last 7 days)",
      testH: "Send a test mail",
      testSub: "Send a test mail from the no-reply address to your own email through the active provider (Brevo for now) and see at once whether it was accepted. Then check that inbox — and the spam folder.",
      testTo: "Your email address", testBtn: "Send test mail", testing: "Sending…",
      testOk: to => "Test mail was accepted and sent to " + to + ". Check the inbox — and the spam folder. If it arrives, OTP mail travels the same path.",
      testFail: "The test mail was refused — the reason is below and in the log. OTP mail will fail the same way until this is fixed.",
      invalidEmail: "Please give a valid email address.",
      logH: "Mail log",
      logSub: "Newest first — every OTP and test mail attempt, and which provider carried it (Brevo / SMTP / PHP mail). “Sent successfully” means the provider accepted it; if it is still not in the inbox, check spam and the setup list below.",
      refresh: "Refresh", loading: "Loading…", loadFailed: "Could not load the mail log: ",
      noLog: "No mail sent yet", noLogP: "When a customer signs up (OTP mail) or you send a test mail, it will appear here with its sent / failed status.",
      sentWord: "Sent successfully", failedWord: "Failed — not sent", blockedWord: "Blocked — not sent",
      kindOtp: "OTP mail", kindTest: "Test mail", toWord: "To", fromShort: "From",
      helpH: "Mail not arriving? Check these",
      helpItems: [
        "While Brevo is the provider: noreply@sheikmart.cu.ma is a verified sender in Brevo (app.brevo.com → Settings → Senders, Domains & Dedicated IPs → Senders — Brevo emails a confirmation link to that mailbox; open it in webmail and click verify), and brevo_api_key in config.php on the server holds an API key from Settings → SMTP & API → API Keys. Unverified sender or wrong key = Brevo refuses, and the log shows its exact reason.",
        "Brevo's free plan sends 300 emails a day — far more than OTP mail needs. If the daily limit runs out, the log shows failed with Brevo's reason and OTP mail waits until the limit resets.",
        "Optional, for stronger inbox placement: authenticate sheikmart.cu.ma in Brevo (Settings → Senders, Domains & Dedicated IPs → Domains) by adding the DKIM/DMARC DNS records Brevo shows, existing hosting mail records untouched. The verified sender alone already sends; domain authentication just makes Gmail trust the mail more.",
        "After switching back to hosting mail (mail_provider 'hosting'): the mailbox noreply@sheikmart.cu.ma exists in the hosting panel (DirectAdmin → E-mail Accounts) and its SMTP login is filled in config.php — smtp_host mail.sheikmart.cu.ma, port 587, smtp_user noreply@sheikmart.cu.ma, and that mailbox's password.",
        "SPF and DKIM for the domain are switched on — without them Gmail often puts the mail in spam or drops it.",
        "The customer checked spam / promotions, and the email address they typed is correct.",
        "Read the log above: “Failed” shows the provider's own reason. “Sent successfully” but not in the inbox usually means spam filtering on the receiving side."
      ],
      demoNoteMail: "Demo preview — no database or mail server here, so no real mail is sent and there is no log. On sheikmart.cu.ma this section shows every OTP / test mail as sent or failed, and the test-mail button works for real."
    },
    demoNote: "Demo panel: everything is saved in this browser only, so the storefront on this device reflects your edits. With the PHP backend, the same panel will control the live site for every visitor."
  },
  bn: {
    panel: "অ্যাডমিন প্যানেল", loginH: "আবার স্বাগতম", loginP: "SheikMart পরিচালনা করতে লগইন করুন — সেলস, প্রোডাক্ট, ইউজার, সবকিছু।",
    username: "ইউজারনেম", password: "পাসওয়ার্ড", loginBtn: "অ্যাডমিনে লগইন করুন", loggingIn: "লগইন হচ্ছে…",
    wrongCred: "ইউজারনেম বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    setupH: "আপনার অ্যাডমিন লগইন তৈরি করুন",
    setupP: "প্রথমবার এসেছেন — নিজের নাম, ইউজারনেম আর পাসওয়ার্ড দিয়ে মূল (সুপার অ্যাডমিন) অ্যাকাউন্ট তৈরি করুন। পরে প্যানেলের ভেতর থেকে আরও অ্যাডমিন ইউজার যোগ করতে পারবেন।",
    setupBtn: "অ্যাডমিন অ্যাকাউন্ট তৈরি করে ঢুকুন",
    setupNote: "শুধু আপনার জানা পাসওয়ার্ড দিন। লাইভ সাইটে এটি ডেটাবেসে hash করে সংরক্ষিত হয়; ডেমো mode-এ এই ব্রাউজারেই থাকে।",
    setupDone: "অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে তৈরি আছে — setup lock করা। আপনার ইউজারনেম আর পাসওয়ার্ড দিয়ে লগইন করুন।",
    connProblem: "ডেটাবেসে পৌঁছানো যাচ্ছে না, তাই এখন লগইন যাচাই করা যাচ্ছে না। কিছুই বদলায়নি — connection দেখে আবার চেষ্টা করুন।",
    retryBtn: "আবার চেষ্টা করুন",
    demoLoginNote: "ডেমো preview — এখানে কোনো ডেটাবেস connected নেই, তাই এই লগইন শুধু এই ব্রাউজারেই save হয়। sheikmart.cu.ma-তে অ্যাডমিন অ্যাকাউন্ট ডেটাবেসে থাকে।",
    backStore: "← স্টোরে ফিরুন", viewStore: "স্টোর দেখুন", logout: "লগ আউট",
    idleLogout: "১৫ মিনিট কোনো activity না থাকায় আপনাকে automatic log out করে দেওয়া হয়েছে। আবার লগইন করুন।",
    idleWarn: "আছেন তো? আর ১ মিনিট activity না থাকলে automatic log out হয়ে যাবে।",
    showPass: "পাসওয়ার্ড দেখুন", hidePass: "পাসওয়ার্ড লুকান",
    nav: { dashboard: "ড্যাশবোর্ড", orders: "অর্ডার ও সেলস", reports: "রিপোর্ট", products: "প্রোডাক্ট",
           categories: "ক্যাটাগরি", sale: "সেল ও অফার", site: "সাইট এডিট",
           users: "ইউজার", mail: "ইমেইল ও OTP", adminUsers: "অ্যাডমিন ইউজার", trash: "ট্র্যাশ", settings: "সেটিংস",
           productEdit: "প্রোডাক্ট", categoryEdit: "ক্যাটাগরি" },
    sub: { dashboard: "পুরো দোকান এক নজরে — সেলস, যাচাই বাকি পেমেন্ট, স্টক।",
           orders: "প্রতিটি অর্ডার, তার TrxID ও পেমেন্ট — যাচাই, নিশ্চিত, ডেলিভারি।",
           reports: "Excel রিপোর্ট ডাউনলোড করুন — তারিখ অনুযায়ী সেলস, ইনভেন্টরি, ইউজার আর অ্যাডমিন লগইন।",
           products: "নতুন পেজে গ্যাজেট যোগ বা এডিট করুন — ছবি, ক্যাটাগরি, দাম, স্টক।",
           categories: "ক্যাটাগরি অনুযায়ী গ্যাজেট সাজান — যোগ, নাম বদল, ক্রম, লুকানো।",
           sale: "Navbar-এর উপরের সেল বার আর সেল পেজ — এখান থেকে নিয়ন্ত্রণ করুন।",
           site: "পুরো সাইট A থেকে Z এডিট করুন — English ও বাংলার সব লেখা, লোগো, যোগাযোগ, সিরিয়াল।",
           users: "অ্যাকাউন্ট খোলা বা অর্ডার করা সবাই — ইমেইল, মোবাইল, অ্যাকাউন্ট pending (OTP দেওয়া হয়নি) নাকি active। Pending অ্যাকাউন্টের OTP code এখানেই দেখা যাবে, customer-কে manually দিতে পারবেন।",
           mail: "OTP মেইল সত্যিই গেছে কিনা এখানে দেখুন — no-reply ঠিকানা থেকে প্রতিটি মেইল sent / failed, আর test mail পাঠানোর ব্যবস্থা।",
           adminUsers: "কারা এই প্যানেলে লগইন করতে পারবেন — নিজের নাম ও পাসওয়ার্ড দিয়ে অ্যাডমিন ইউজার যোগ করুন।",
           trash: "মুছে ফেলা জিনিস সর্বোচ্চ ১ দিন এখানে থাকে — ফিরিয়ে আনুন, নাহলে ছবিসহ permanently মুছে যাবে।",
           settings: "পেমেন্ট নম্বর, আপনার লগইন আর MySQL ডেটাবেস।",
           productEdit: "বিবরণ দিন আর ছবি আপলোড করুন — ছবি নিজে থেকেই compress হয়ে ছোট হবে।",
           categoryEdit: "English ও বাংলায় ক্যাটাগরির নাম, ক্রম আর দৃশ্যমানতা।" },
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
    cancelOrder: "অর্ডার বাতিল করুন", deleteOrder: "মুছুন", sureDelete: "আবার চাপুন — ট্র্যাশে যাবে",
    orderUpdated: "অর্ডার আপডেট হয়েছে", paymentVerified: "পেমেন্ট যাচাইকৃত",
    paymentRejectedMsg: "পেমেন্ট বাতিল করা হয়েছে",
    addProduct: "＋ প্রোডাক্ট যোগ করুন", edit: "এডিট", hide: "লুকান", show: "দেখান",
    hiddenTag: "লুকানো", saleTag: "সেলে আছে", lowTag: "স্টক কম",
    productsSub: "তিনটি দাম, স্টক বদলান বা গ্যাজেট লুকান — ডেটাবেসে save হয়ে সব ডিভাইসে স্টোরফ্রন্ট সঙ্গে সঙ্গে আপডেট হবে।",
    fName: "প্রোডাক্টের নাম", fBrand: "ব্র্যান্ড", fCat: "ক্যাটাগরি", fPrice: "রেগুলার প্রাইস (৳)",
    fDiscountPrice: "ডিসকাউন্ট প্রাইস (৳, খালি = নেই)",
    fSalePrice: "সেল প্রাইস (৳, খালি = সেল নেই)", fStock: "স্টক", fTag: "ব্যাজ",
    priceHint: "কাস্টমার সাধারণত ডিসকাউন্ট প্রাইসেই কিনবেন, পাশে রেগুলার প্রাইস কাটা দেখাবে (যেমন রেগুলার ৳৩,০০০ → ডিসকাউন্ট ৳২,৯০০)। সেল চালু করলেই সারা সাইটে দাম সেল প্রাইসে আরও কমে যাবে (যেমন ৳২,৮৫০) — সেল প্রাইস ডিসকাউন্ট প্রাইসের চেয়ে কম রাখুন।",
    tagNone: "ব্যাজ নেই", fImg: "ছবির পাথ / URL", fImgHint: "যেমন assets/img/products/drone.webp — নতুন ছবিতেও watermark overlay নিজে থেকেই আসবে।",
    fLineEn: "ছোট বিবরণ (English)", fLineBn: "ছোট বিবরণ (বাংলা)",
    save: "পরিবর্তন সংরক্ষণ করুন", cancel: "বাতিল", saved: "সংরক্ষিত — স্টোরফ্রন্ট আপডেট হয়েছে",
    productAdded: "প্রোডাক্ট স্টোরফ্রন্টে যোগ হয়েছে", productDeleted: "ট্র্যাশে গেছে — ১ দিন পর permanently মুছে যাবে",
    productHidden: "স্টোরফ্রন্ট থেকে লুকানো হয়েছে", productShown: "স্টোরফ্রন্টে আবার দেখা যাচ্ছে",
    lastVisible: "স্টোরফ্রন্টে অন্তত একটি গ্যাজেট দেখাতেই হবে।",
    needNamePrice: "প্রোডাক্টের নাম আর ০-এর বেশি দাম দিন।",
    discountPriceBad: "ডিসকাউন্ট প্রাইস রেগুলার প্রাইসের চেয়ে কম হতে হবে (অথবা খালি রাখুন)।",
    salePriceBad: "সেল প্রাইস ডিসকাউন্ট প্রাইসের চেয়ে কম হতে হবে — ডিসকাউন্ট না থাকলে রেগুলার প্রাইসের চেয়ে কম (অথবা খালি রাখুন)।",
    newProduct: "নতুন প্রোডাক্ট",
    saleToggle: "সাইটে সেল চালু", saleToggleSub: "Navbar-এর উপরে সেল বার দেখাবে, সেল পেজ ভরবে, আর সেল প্রাইস থাকা সব প্রোডাক্টের দাম সারা সাইটে সেল প্রাইসে কমিয়ে দেবে।",
    saleLabelEn: "সেলের লেবেল (English)", saleLabelBn: "সেলের লেবেল (বাংলা)",
    offersH: "সেল বারের অফার", offersSub: "Navbar-এর উপরের বারে একে একে ঘুরে দেখায়, আর সেল পেজে তালিকা আকারে থাকে।",
    offerEn: "অফার (English)", offerBn: "অফার (বাংলা)", addOffer: "＋ অফার যোগ করুন", removeOffer: "বাদ দিন",
    endsAt: "সেল শেষের সময় (ঐচ্ছিক)", endsAtHint: "শেষের সময় দিলে বারে countdown দেখাবে আর সময় শেষে সেল নিজে থেকেই বন্ধ হয়ে যাবে। Countdown না চাইলে খালি রাখুন।",
    clearEnds: "শেষের সময় মুছুন", saleSaved: "সেলের সেটিংস সংরক্ষিত হয়েছে",
    searchUsers: "নাম, ইমেইল বা মোবাইল নম্বর খুঁজুন…",
    noUsers: "এখনো কোনো ইউজার নেই", noUsersP: "কাস্টমারদের অ্যাকাউন্ট (নাম + মোবাইল + ইমেইল, OTP যাচাইকৃত) এখানে দেখা যাবে।",
    pendingWord: "পেন্ডিং — OTP দেওয়া হয়নি", activeWord: "Active",
    otpMailSent: "OTP মেইল সফলভাবে পাঠানো হয়েছে", otpMailFailed: "OTP মেইল ব্যর্থ — পাঠানো যায়নি",
    otpMailBlocked: "OTP মেইল blocked (send limit)", otpMailNone: "OTP মেইল: এখনো কোনো send record নেই",
    otpCodeLabel: "OTP code — এই customer-কে manually দিন",
    otpValidUntil: "কাজ করবে", otpExpiredWord: "এই code-এর সময় শেষ — নিচে নতুন code বানান।",
    otpNoCode: "এখনো দেখানোর মতো code নেই (code-টা এই panel-এ দেখানোর ব্যবস্থার আগে বানানো, অথবা মেইল যায়নি)। নতুন OTP বানিয়ে সেই code-টাই manually দিন।",
    otpCopy: "Code copy করুন", otpCopied: "OTP code copy হয়েছে", otpCopyFail: "Copy হয়নি — screen থেকে code-টা পড়ে নিন",
    otpNew: "নতুন OTP", otpMaking: "বানানো হচ্ছে…",
    otpMade: "নতুন OTP বানানো হয়েছে — এই code-টা customer-কে দিন। ৩০ মিনিট কাজ করবে; আগের code আর কাজ করবে না।",
    otpMakeFail: "নতুন OTP বানানো যায়নি: ",
    otpManualNote: "এই code শুধু admin-রাই দেখতে পায়। শুধু এই customer-কেই দিন — code আর অ্যাকাউন্টের password থাকলেই অ্যাকাউন্ট active করা যায়।",
    refreshUsers: "Refresh",
    guestWord: "গেস্ট অর্ডার", emailWord: "ইমেইল",
    joined: "যোগ দিয়েছেন", spent: "মোট অর্ডার", dueWord: "বকেয়া", deleteUser: "ইউজার মুছুন",
    userDeleted: "ট্র্যাশে গেছে — ১ দিন পর permanently মুছে যাবে", theirOrders: "তার অর্ডার",
    payNumbers: "পেমেন্ট নম্বর", payNumbersSub: "কাস্টমার যেখানে অগ্রিম / সম্পূর্ণ টাকা পাঠাবেন। চেকআউটে এগুলোই দেখায়।",
    bkashSend: "বিকাশ — সেন্ড মানি", bkashPayment: "বিকাশ — পেমেন্ট (মার্চেন্ট)",
    nagad: "নগদ — সেন্ড মানি", bank: "ব্যাংক অ্যাকাউন্ট নম্বর",
    savePayments: "পেমেন্ট নম্বর সংরক্ষণ করুন", paymentsSaved: "পেমেন্ট নম্বর সংরক্ষিত হয়েছে",
    changeLogin: "অ্যাডমিন লগইন", changeLoginSub: "এই প্যানেলের ইউজারনেম / পাসওয়ার্ড বদলান। লাইভ সাইটে এটি ডেটাবেসে হ্যাশ করে সংরক্ষিত হয়।",
    currentPass: "বর্তমান পাসওয়ার্ড", newPass: "নতুন পাসওয়ার্ড", confirmPass: "নতুন পাসওয়ার্ড আবার দিন",
    saveLogin: "লগইন সংরক্ষণ করুন", loginSaved: "অ্যাডমিন লগইন আপডেট হয়েছে — পরের বার এটি দিয়েই লগইন করুন",
    wrongCurrent: "বর্তমান পাসওয়ার্ড ভুল।", passMismatch: "নতুন পাসওয়ার্ড দুটি মিলছে না।",
    passShort: "নতুন পাসওয়ার্ড অন্তত ৪ অক্ষরের হতে হবে।", userEmpty: "ইউজারনেম খালি রাখা যাবে না।",
    danger: "ডেমো ডেটা", dangerSub: "ক্যাটালগ, সেল আর পেমেন্ট নম্বর নমুনা ডিফল্টে ফিরিয়ে নিন, অথবা ডেমো অর্ডার ও ইউজার মুছে ফেলুন।",
    resetCatalog: "ক্যাটালগ ও সেল ডিফল্টে ফেরান", resetDemo: "ডেমো অর্ডার ও ইউজার মুছুন",
    sureReset: "নিশ্চিত করতে আবার চাপুন", resetting: "রিসেট হচ্ছে…",
    backToProducts: "← প্রোডাক্টে ফিরুন", backToCategories: "← ক্যাটাগরিতে ফিরুন",
    addProductPage: "নতুন প্রোডাক্ট যোগ করুন", editProductPage: "প্রোডাক্ট এডিট করুন",
    basicInfo: "মূল তথ্য", priceStock: "দাম ও স্টক",
    photoH: "প্রোডাক্টের ছবি", photoSub: "ছবি আপলোড করুন — সংরক্ষণের আগে নিজে থেকেই resize ও compress হয়ে ছোট হবে, তাই হোস্টিংয়ের জায়গা কম লাগবে। সাইটে ছবির উপর watermark grid বসবে।",
    uploadPhoto: "ছবি আপলোড করুন", replacePhoto: "ছবি বদলান", removePhoto: "বাদ দিন",
    dropPhoto: "ছবি বেছে নিতে চাপুন, অথবা এখানে drop করুন",
    dropPhotoSub: "JPG, PNG বা WebP — বড় ফোনের ছবিও চলবে, নিজে থেকেই ছোট হয়ে যাবে।",
    compressing: "ছবি compress হচ্ছে…", compressed: "Compress হয়েছে",
    originalWord: "আসল", savedWord: "সাশ্রয়",
    photoTooBig: "এটি ছবির ফাইল নয়। JPG, PNG বা WebP ছবি বেছে নিন।",
    compressFailed: "ছবিটি compress করা যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।",
    galleryH: "আরও ছবি (ঐচ্ছিক)", gallerySub: "সর্বোচ্চ ৪টি বাড়তি ছবি, প্রতিটিই একইভাবে compress হবে। প্রোডাক্টের window-তে দেখা যাবে।",
    addGallery: "＋ ছবি যোগ করুন",
    descH: "বিবরণ", specsH: "স্পেসিফিকেশন", specsSub: "প্রোডাক্টের window-তে দেখায়, যেমন Camera — 4K/100fps।",
    specKey: "নাম", specVal: "মান", addRow: "＋ সারি যোগ করুন",
    finishesH: "ফিনিশ / রঙ", finishName: "ফিনিশের নাম",
    variantsH: "ভ্যারিয়েন্ট", variantName: "ভ্যারিয়েন্টের নাম", variantExtra: "বাড়তি দাম (৳)",
    chipEn: "Hero chip (English, ছোট দুটি লাইন)", chipBn: "Hero chip (বাংলা)",
    fSku: "SKU / কোড (ঐচ্ছিক)", fHue: "Accent রঙ", fFit: "ছবির fit",
    fitContain: "পুরো গ্যাজেট দেখা যাবে", fitCover: "ফ্রেম ভরে যাবে",
    fHidden: "স্টোরফ্রন্ট থেকে লুকান", fHiddenSub: "লুকানো গ্যাজেট প্যানেলে থাকবে, কিন্তু সাইটে দেখা যাবে না।",
    newCategoryQuick: "＋ নতুন ক্যাটাগরি", catNameEn: "ক্যাটাগরির নাম (English)",
    catNameBn: "ক্যাটাগরির নাম (বাংলা)", createCategory: "ক্যাটাগরি তৈরি করুন",
    categoryCreated: "ক্যাটাগরি তৈরি হয়ে বেছে নেওয়া হয়েছে",
    needCatName: "ক্যাটাগরির English নাম দিন।",
    searchProducts: "প্রোডাক্ট, ব্র্যান্ড বা ক্যাটাগরি খুঁজুন…",
    allCats: "সব ক্যাটাগরি",
    storageFull: "ব্রাউজারের জায়গা ভরে গেছে — পরিবর্তন সংরক্ষণ করা যায়নি। বড় ছবি বাদ দিন অথবা Settings থেকে ডেমো ডেটা reset করুন।",
    addCategory: "＋ ক্যাটাগরি যোগ করুন", editCategoryPage: "ক্যাটাগরি এডিট করুন",
    addCategoryPage: "নতুন ক্যাটাগরি যোগ করুন",
    categoriesSub: "প্রোডাক্ট ক্যাটাগরি অনুযায়ী সাজানো থাকে। নিচের ক্রমই সাইটের filter বাটনের ক্রম।",
    catProducts: "টি প্রোডাক্ট", catVisible: "সাইটে দেখা যাচ্ছে", catHiddenTag: "লুকানো",
    fSort: "ক্রম (১ = প্রথমে)", fCatActive: "স্টোরফ্রন্টে দেখান",
    fCatActiveSub: "লুকানো ক্যাটাগরির প্রোডাক্ট থাকবে, কিন্তু filter বাটনে আসবে না।",
    categorySaved: "ক্যাটাগরি সংরক্ষিত হয়েছে", categoryDeleted: "ট্র্যাশে গেছে — ১ দিন পর permanently মুছে যাবে",
    catInUse: "এই ক্যাটাগরিতে এখনো প্রোডাক্ট আছে — আগে সেগুলো অন্য ক্যাটাগরিতে সরান।",
    catLastOne: "অন্তত একটি ক্যাটাগরি থাকতেই হবে।",
    noCategories: "এখনো কোনো ক্যাটাগরি নেই", noCategoriesP: "প্রথম ক্যাটাগরি যোগ করুন, তারপর তার অধীনে প্রোডাক্ট রাখুন।",
    siteTabs: { general: "Header ও সাধারণ", hero: "Hero", collection: "কালেকশন",
                authenticity: "অথেনটিসিটি", services: "সার্ভিস",
                salePage: "সেল পেজ", footer: "Footer ও যোগাযোগ", serials: "সিরিয়াল" },
    siteSave: "সাইটের পরিবর্তন সংরক্ষণ করুন", siteSaved: "সাইট আপডেট হয়েছে — স্টোর খুলে দেখুন",
    siteReset: "সব সাইটের লেখা ডিফল্টে ফেরান",
    siteNote: "স্টোরফ্রন্টের প্রতিটি লেখা এখানে আছে, English ও বাংলা পাশাপাশি। সংরক্ষণ করে View store-এ দেখে নিন। প্রোডাক্ট, ক্যাটাগরি, সেল আর পেমেন্ট নম্বরের আলাদা সেকশন আছে।",
    enWord: "English", bnWord: "বাংলা",
    logoH: "লোগো", logoSub: "নতুন লোগো আপলোড করুন — নিজে থেকেই compress হবে এবং navbar, footer ও প্যানেলের লোগো বদলে যাবে। Transparent PNG বা WebP সবচেয়ে ভালো দেখায়।",
    uploadLogo: "লোগো আপলোড করুন", removeLogo: "আগের লোগো ব্যবহার করুন", logoSaved: "লোগো আপডেট হয়েছে",
    serialsH: "সিরিয়াল যাচাই", serialsSub: "অথেনটিসিটি সেকশনে কাস্টমার যেসব সিরিয়াল যাচাই করতে পারবেন। প্রতি সারিতে সিরিয়াল ও সেটি কোন ডিভাইসের।",
    serialWord: "সিরিয়াল", serialDevice: "ডিভাইস", addSerial: "＋ সিরিয়াল যোগ করুন",
    marqueeHint: "প্রতি লাইনে একটি — hero-র নিচের strip-এ ঘুরে ঘুরে দেখায়।",
    addAdminUser: "＋ অ্যাডমিন ইউজার যোগ করুন", adminUsersSub: "প্রত্যেকে নিজের ইউজারনেম ও পাসওয়ার্ড দিয়ে লগইন করবেন। Editor-রা অর্ডার, প্রোডাক্ট, ক্যাটাগরি ও সেল চালাতে পারবেন; Admin-রা সাইট এডিট, সেটিংস ও অ্যাডমিন ইউজারও পারবেন।",
    fFullName: "পুরো নাম", fRole: "ভূমিকা (Role)",
    roles: { super: "সুপার অ্যাডমিন", admin: "অ্যাডমিন", editor: "Editor" },
    roleDesc: { super: "সবকিছু, অ্যাডমিন ইউজারসহ", admin: "সবকিছু, অ্যাডমিন ইউজারসহ",
                editor: "অর্ডার, প্রোডাক্ট, ক্যাটাগরি, সেল" },
    youWord: "আপনি", activeWord: "সক্রিয়", inactiveWord: "নিষ্ক্রিয়",
    lastLogin: "শেষ লগইন", neverWord: "কখনো নয়",
    resetPass: "পাসওয়ার্ড reset করুন", newPassFor: "নতুন পাসওয়ার্ড",
    adminUserAdded: "অ্যাডমিন ইউজার যোগ হয়েছে — এখন লগইন করতে পারবেন",
    adminUserSaved: "অ্যাডমিন ইউজার সংরক্ষিত হয়েছে", adminUserDeleted: "ট্র্যাশে গেছে — ১ দিন পর permanently মুছে যাবে",
    needAdminFields: "নাম, ইউজারনেম আর অন্তত ৪ অক্ষরের পাসওয়ার্ড দিন।",
    userTaken: "এই ইউজারনেম ইতিমধ্যে আছে। অন্য একটি বেছে নিন।",
    cannotDeleteSelf: "নিজের লগইন মুছতে বা নিষ্ক্রিয় করতে পারবেন না।",
    cannotDeleteLastSuper: "অন্তত একজন সক্রিয় সুপার অ্যাডমিন থাকতেই হবে।",
    deactivate: "নিষ্ক্রিয় করুন", activate: "সক্রিয় করুন",
    dbH: "ডেটাবেস ও PHP ব্যাকএন্ড (MySQL)",
    dbSub: "সম্পূর্ণ MySQL ডেটাবেস আর PHP API সাইটের ফাইলের মধ্যেই তৈরি আছে। হোস্টিং প্যানেলে ডেটাবেস তৈরি করে SQL ফাইল import করুন, তারপর assets/backend/config.php-তে ডেটাবেসের নাম / ইউজার / পাসওয়ার্ড বসান — তাহলেই প্যানেলের ডেটা সার্ভারে থাকবে, সব ভিজিটরের জন্য।",
    dbDownloadSql: "ডেটাবেস ডাউনলোড করুন (SQL)", dbReadme: "সেটআপ গাইড (README)",
    dbApiFile: "PHP API ফাইল", dbHealth: "ব্যাকএন্ড সংযোগ পরীক্ষা করুন",
    dbChecking: "পরীক্ষা হচ্ছে…",
    dbOk: "ডেটাবেস সংযুক্ত আছে — এডিট, অ্যাকাউন্ট আর অর্ডার MySQL-এ save হয়ে সব ডিভাইসে দেখা যাবে।",
    dbLiveNote: "লাইভ mode: এই প্যানেল সরাসরি MySQL ডেটাবেসে পড়ে ও লেখে। ব্রাউজারে কিছুই save হয় না — প্রোডাক্ট, ক্যাটাগরি, সেল, সাইটের লেখা, পেমেন্ট নম্বর, সিরিয়াল, অ্যাডমিন লগইন, কাস্টমার, অর্ডার আর ট্র্যাশ সবই ডেটাবেসে থাকে।",
    passShort8: "পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে।",
    syncFailed: "ডেটাবেসে save করা যায়নি: ",
    importH: "এই ব্রাউজারে পাওয়া এডিট",
    importP: "এই ব্রাউজারে এমন পরিবর্তন, অ্যাকাউন্ট, অর্ডার বা অ্যাডমিন লগইন আছে যেগুলো ডেটাবেসে পৌঁছায়নি (ডেটাবেস যুক্ত হওয়ার আগের)। এখন upload করে দিন, তাহলে সব ডিভাইসে দেখা যাবে — এই ব্রাউজারের ক্যাটালগ ডেটাবেসের ক্যাটালগের জায়গা নেবে। Upload-এর পর ব্রাউজারে কিছুই থাকবে না।",
    importBtn: "ডেটাবেসে upload করুন",
    importDismiss: "বাদ দিন",
    importing: "Upload হচ্ছে…",
    importDone: "ডেটাবেসে upload হয়ে গেছে",
    importFailed: "Upload ব্যর্থ হয়েছে: ",
    dbNotYet: "ব্যাকএন্ড এখনো সংযুক্ত নয় (এটি ডেমো প্যানেল)। PHP হোস্টিংয়ে সাইট upload করে সেটআপ গাইড শেষ করুন, তারপর আবার পরীক্ষা করুন।",
    dbTables: "Schema-তে তৈরি table-গুলো",
    moreWord: "আরও", menuWord: "মেনু",
    trashSub: "যা-ই delete করুন — প্রোডাক্ট, ক্যাটাগরি, অর্ডার, ইউজার, অ্যাডমিন ইউজার, সিরিয়াল — সর্বোচ্চ ১ দিন এখানে থাকবে। ১ দিনের মধ্যে ফিরিয়ে আনুন, নাহলে প্রোডাক্টের ছবিসহ ডেটাবেস থেকে permanently মুছে যাবে।",
    trashEmpty: "ট্র্যাশ খালি", trashEmptyP: "মুছে ফেলা জিনিস permanently মুছে যাওয়ার আগে ১ দিন এখানে দেখা যাবে।",
    trashRestore: "ফিরিয়ে আনুন", trashPurge: "Permanently মুছুন", trashSurePurge: "আবার চাপুন — permanently মুছবে",
    trashEmptyAll: "ট্র্যাশ খালি করুন", trashSureEmpty: "আবার চাপুন — ট্র্যাশ খালি হবে",
    trashRestored: "ট্র্যাশ থেকে ফিরিয়ে আনা হয়েছে", trashPurged: "Permanently মুছে ফেলা হয়েছে",
    trashEmptied: "ট্র্যাশ খালি — permanently মুছে ফেলা হয়েছে",
    trashDeletedBy: "মুছেছেন", trashDeletedAt: "মুছে ফেলা হয়েছে", trashLeft: "বাকি",
    trashTypes: { product: "প্রোডাক্ট", category: "ক্যাটাগরি", order: "অর্ডার",
                  customer: "ইউজার", admin_user: "অ্যাডমিন ইউজার", serial: "সিরিয়াল" },
    orderDeleted: "ট্র্যাশে গেছে — ১ দিন পর permanently মুছে যাবে",
    rep: {
      rangeH: "তারিখের range",
      rangeSub: "সেলস, ইউজার আর অ্যাডমিন লগইন রিপোর্ট এই range অনুযায়ী হবে। প্রোডাক্ট রিপোর্ট সবসময় আজকের ইনভেন্টরি।",
      from: "থেকে", to: "পর্যন্ত",
      presets: { today: "আজ", d7: "শেষ ৭ দিন", d30: "শেষ ৩০ দিন", all: "সব সময়" },
      download: "Excel ডাউনলোড করুন", downloaded: "রিপোর্ট ডাউনলোড হয়েছে — downloads দেখুন",
      salesH: "সেলস রিপোর্ট",
      salesSub: "তারিখ অনুযায়ী সেলসের হিসাব আর range-এর প্রতিটি অর্ডার, একটাই Excel ফাইলে।",
      productH: "প্রোডাক্ট রিপোর্ট",
      productSub: "পুরো ইনভেন্টরি — প্রতিটি প্রোডাক্ট, তার তিনটি দাম, স্টকের পরিমাণ আর স্টকের মূল্য।",
      userH: "ইউজার রিপোর্ট",
      userSub: "Range-এর মধ্যে যোগ দেওয়া নতুন কাস্টমাররা, নতুন থেকে পুরনো — তাদের অর্ডার ও বকেয়াসহ।",
      loginH: "অ্যাডমিন লগইন রিপোর্ট",
      loginSub: "কে কখন প্যানেলে লগইন করেছেন, প্রতিটি session কতক্ষণ ছিল, আর কোন IP / ডিভাইস থেকে।",
      loginNote: "লগইনের ইতিহাস এখন থেকে record হবে। আগের লগইনগুলো summary-তে শুধু প্রত্যেকের শেষ লগইনের সময় হিসেবে দেখা যাবে। কোনো অ্যাডমিন ১৫ মিনিট inactive থাকলে automatic log out হয়ে যাবে।",
      recentSessions: "সাম্প্রতিক session",
      loading: "লোড হচ্ছে…", loadFailed: "লগইনের ইতিহাস লোড করা যায়নি: ",
      ordersInRange: "range-এ অর্ডার", salesInRange: "range-এ সেলস",
      productsTotal: "ইনভেন্টরিতে প্রোডাক্ট", unitsInStock: "স্টকে মোট পরিমাণ",
      stockValue: "স্টকের মূল্য (বিক্রয়মূল্যে)",
      newUsers: "range-এ নতুন ইউজার", totalUsers: "মোট ইউজার",
      loginsInRange: "range-এ লগইন", adminUsersCount: "অ্যাডমিন ইউজার",
      noData: "এই range-এ এখনো কোনো data নেই — Excel ফাইলটি heading-সহই ডাউনলোড হবে।",
      activeNow: "এখন সক্রিয়", loggedOut: "Log out করেছেন",
      idleOut: "Automatic log out (১৫ মিনিট inactive)", sessionEnded: "Session শেষ (ব্রাউজার বন্ধ)",
      durH: "ঘণ্টা", durM: "মিনিট", durS: "সেকেন্ড", lastSession: "শেষ session",
      cols: {
        date: "তারিখ", orders: "অর্ডার", units: "বিক্রিত পরিমাণ",
        gross: "মোট সেলস (৳)", collected: "সংগৃহীত — যাচাইকৃত (৳)",
        due: "বকেয়া (৳)", cancelled: "বাতিল অর্ডার",
        orderId: "অর্ডার আইডি", dateTime: "তারিখ ও সময়", customer: "কাস্টমার",
        phone: "মোবাইল", items: "পণ্য", qty: "পরিমাণ", total: "মোট (৳)",
        paidNow: "এখন পরিশোধিত (৳)", channel: "পেমেন্ট মাধ্যম", trx: "TrxID",
        payStatus: "পেমেন্টের অবস্থা", ordStatus: "অর্ডারের অবস্থা",
        product: "প্রোডাক্ট", brand: "ব্র্যান্ড", category: "ক্যাটাগরি", sku: "SKU",
        regular: "রেগুলার প্রাইস (৳)", discount: "ডিসকাউন্ট প্রাইস (৳)",
        sale: "সেল প্রাইস (৳)", selling: "বর্তমান বিক্রয়মূল্য (৳)",
        stock: "স্টকের পরিমাণ", value: "স্টকের মূল্য (৳)", status: "অবস্থা",
        visible: "দেখা যাচ্ছে", hidden: "লুকানো",
        name: "নাম", joined: "যোগ দিয়েছেন", ordersCount: "অর্ডার",
        totalOrdered: "মোট অর্ডার (৳)",
        admin: "অ্যাডমিন", username: "ইউজারনেম", role: "ভূমিকা",
        loginAt: "লগইনের সময়", lastActivity: "শেষ activity",
        logoutAt: "Log out-এর সময়", duration: "Session-এর সময়কাল",
        durationMin: "সময়কাল (মিনিট)", ip: "IP address",
        device: "ডিভাইস / ব্রাউজার", logins: "Range-এ লগইন",
        totalTime: "Range-এ মোট সময়", totalMin: "মোট মিনিট",
        lastLogin: "শেষ লগইন", currentStatus: "বর্তমান অবস্থা",
        summaryDaily: "তারিখ অনুযায়ী", orderDetails: "অর্ডারের বিবরণ",
        inventory: "ইনভেন্টরি", usersSheet: "ইউজার",
        loginsSheet: "অ্যাডমিন লগইন", adminSummary: "অ্যাডমিন summary",
        totalRow: "মোট"
      }
    },
    mail: {
      statusH: "মেইল পাঠানোর অবস্থা",
      statusSub: "OTP আর test mail no-reply ঠিকানা থেকে যায় — customer reply করতে পারবে না। প্রতিটি চেষ্টা নিচের log-এ record থাকে, তাই মেইল সত্যিই successfully send হয়েছে কিনা এখানেই দেখতে পারবেন।",
      fromWord: "From (no-reply)", replyWord: "Reply-To (no-reply)",
      methodWord: "পাঠানোর পদ্ধতি", methodBrevo: "Brevo (third-party, আপাতত)", methodSmtp: "SMTP (mailbox login)", methodPhp: "PHP mail()",
      brevoOn: "Brevo চালু আছে — hosting-এর outgoing mail এখনো যাচ্ছে না বলে OTP mail আপাতত Brevo (brevo.com) দিয়ে no-reply ঠিকানা থেকে যাচ্ছে। Hosting mail ঠিক হলে server-এর config.php-তে mail_provider 'hosting' করে দিলেই আবার আগের পথে ফিরে যাবে; আর কিছু বদলাতে হবে না।",
      brevoKeyMissing: "Mail provider Brevo করা আছে, কিন্তু server-এর config.php-তে brevo_api_key এখনো খালি — key না বসানো পর্যন্ত মেইল hosting পথেই যাবে। app.brevo.com-এ: noreply@sheikmart.cu.ma-কে sender হিসেবে verify করুন (Settings → Senders, Domains & Dedicated IPs → Senders → Add a sender; Brevo ওই mailbox-এ একটা confirmation link পাঠাবে — webmail-এ ঢুকে link-টায় click করুন, DNS বদলানোর দরকার নেই), API key তৈরি করুন (Settings → SMTP & API → API Keys), তারপর config.php-তে brevo_api_key হিসেবে বসান।",
      smtpOn: "Hosting mail চালু আছে আর config.php-তে SMTP configure করা — এটাই নির্ভরযোগ্য পথ।",
      smtpOff: "মেইল PHP mail() দিয়ে যাচ্ছে, যেটা অনেক hosting block করে আর Gmail প্রায়ই ফেলে দেয়। হয় server-এর config.php-তে mail_provider 'brevo' করে Brevo API key বসান, নয়তো noreply mailbox-এর SMTP login (smtp_host / smtp_user / smtp_pass) বসান।",
      phpMailOff: "এই hosting-এ PHP mail() বন্ধ আর অন্য কোনো sender-ও configure করা নেই — config.php-তে Brevo বা SMTP বসাতেই হবে, নাহলে কোনো OTP মেইলই যাবে না।",
      sent7: "send হয়েছে (শেষ ৭ দিন)", failed7: "failed (শেষ ৭ দিন)", blocked7: "blocked (শেষ ৭ দিন)",
      testH: "Test mail পাঠান",
      testSub: "No-reply ঠিকানা থেকে নিজের email-এ একটা test mail পাঠিয়ে (আপাতত Brevo দিয়ে) সঙ্গে সঙ্গে দেখুন accept হয়েছে কিনা। তারপর সেই inbox — আর spam folder — check করুন।",
      testTo: "আপনার email ঠিকানা", testBtn: "Test mail পাঠান", testing: "পাঠানো হচ্ছে…",
      testOk: to => "Test mail accept হয়েছে এবং " + to + " ঠিকানায় পাঠানো হয়েছে। Inbox দেখুন — spam folder-ও দেখুন। মেইলটি পৌঁছালে OTP mail-ও একই পথে যাবে।",
      testFail: "Test mail-টি refuse হয়েছে — কারণটা নিচে আর log-এ আছে। এটা ঠিক না করা পর্যন্ত OTP mail-ও একইভাবে fail করবে।",
      invalidEmail: "সঠিক email ঠিকানা দিন।",
      logH: "Mail log",
      logSub: "নতুন থেকে পুরনো — প্রতিটি OTP আর test mail-এর চেষ্টা, আর কোন provider দিয়ে গেছে (Brevo / SMTP / PHP mail)। “সফলভাবে পাঠানো হয়েছে” মানে provider accept করেছে; তবু inbox-এ না এলে spam আর নিচের setup list-টা check করুন।",
      refresh: "Refresh করুন", loading: "লোড হচ্ছে…", loadFailed: "Mail log লোড করা যায়নি: ",
      noLog: "এখনো কোনো মেইল পাঠানো হয়নি", noLogP: "Customer sign up করলে (OTP mail) অথবা আপনি test mail পাঠালে, সেটা sent / failed status-সহ এখানে দেখা যাবে।",
      sentWord: "সফলভাবে পাঠানো হয়েছে", failedWord: "ব্যর্থ — পাঠানো যায়নি", blockedWord: "Blocked — পাঠানো হয়নি",
      kindOtp: "OTP মেইল", kindTest: "Test mail", toWord: "To", fromShort: "From",
      helpH: "মেইল আসছে না? এগুলো check করুন",
      helpItems: [
        "Brevo provider থাকা অবস্থায়: Brevo-তে noreply@sheikmart.cu.ma verified sender হিসেবে আছে কিনা (app.brevo.com → Settings → Senders, Domains & Dedicated IPs → Senders — Brevo ওই mailbox-এ confirmation link পাঠায়; webmail-এ ঢুকে verify click করুন), আর server-এর config.php-তে brevo_api_key-তে Settings → SMTP & API → API Keys থেকে নেওয়া API key বসানো আছে কিনা। Sender verify না হলে বা key ভুল হলে Brevo refuse করবে, log-এ তার exact কারণটাই থাকবে।",
        "Brevo-র free plan-এ দিনে ৩০০টা মেইল পাঠানো যায় — OTP mail-এর জন্য যথেষ্টর বেশি। Daily limit শেষ হলে log-এ Brevo-র কারণসহ failed দেখাবে, আর limit reset না হওয়া পর্যন্ত OTP mail অপেক্ষা করবে।",
        "ইচ্ছা হলে, inbox-এ পৌঁছানো আরও নিশ্চিত করতে: Brevo-তে sheikmart.cu.ma domain authenticate করুন (Settings → Senders, Domains & Dedicated IPs → Domains) — Brevo যে DKIM/DMARC DNS record-গুলো দেখাবে সেগুলো বসান, আগের hosting mail record অক্ষত রেখে। শুধু verified sender দিয়েই মেইল যায়; domain authentication করলে Gmail মেইলটাকে আরও বেশি বিশ্বাস করে।",
        "Hosting mail-এ ফিরে যাওয়ার পর (mail_provider 'hosting'): hosting panel-এ (DirectAdmin → E-mail Accounts) noreply@sheikmart.cu.ma mailbox-টা আছে কিনা আর server-এর config.php-তে ওই mailbox-এর SMTP login বসানো আছে কিনা — smtp_host mail.sheikmart.cu.ma, port 587, smtp_user noreply@sheikmart.cu.ma, আর mailbox-এর password।",
        "Domain-এর SPF আর DKIM চালু আছে কিনা — এগুলো না থাকলে Gmail মেইল spam-এ ফেলে দেয় বা একদমই নেয় না।",
        "Customer spam / promotions folder check করেছে কিনা, আর তার দেওয়া email ঠিকানাটা ঠিক আছে কিনা।",
        "উপরের log পড়ুন: “ব্যর্থ” হলে provider-এর নিজের কারণটাই লেখা থাকে। “সফলভাবে পাঠানো হয়েছে” কিন্তু inbox-এ নেই মানে সাধারণত receiving side-এর spam filtering।"
      ],
      demoNoteMail: "ডেমো preview — এখানে কোনো database বা mail server নেই, তাই আসল মেইল যায় না, log-ও নেই। sheikmart.cu.ma-তে এই section-এ প্রতিটি OTP / test mail sent নাকি failed দেখা যাবে, আর test-mail বাটন সত্যিই কাজ করবে।"
    },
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
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
  reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 18v-3M12 18V9M16 18v-5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  categories: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  site: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  adminUsers: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'
};
function AdmIcon({ name, size }) {
  /* adm-ic-<name> lets admin.css give every icon its own click
     animation (gear spins, tag swings, layers shuffle…). */
  return html`<svg className=${"adm-ic adm-ic-" + name}
    width=${size || 19} height=${size || 19} viewBox="0 0 24 24" fill="none"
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

function AdminLogin({ a, lang, setLang, theme, toggleTheme, onLogin, onExit, idleNotice }) {
  /* First visit (no admin user yet): the owner creates their own
     super-admin login. No default username/password ships. */
  const setup = !hasAdminUsers();
  const [form, setForm] = useState({ name: "", user: "", pass: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    /* Live mode: the login is checked against the database, so the
       same admin account works on PC and phone. */
    const minPass = smIsLive() ? 8 : 4;
    if (setup) {
      if (!form.name.trim() || !form.user.trim()) { setError(a.needAdminFields); return; }
      if (form.pass.length < minPass) {
        setError(smIsLive() ? a.passShort8 : a.passShort); return;
      }
      if (form.pass !== form.confirm) { setError(a.passMismatch); return; }
      setBusy(true);
      const r = await createFirstAdmin(form.name, form.user, form.pass);
      setBusy(false);
      if (r && r.ok) { onLogin(); return; }
      /* Setup already claimed on the server: this re-render now
         shows the normal login form with the explanation. */
      setError(r && r.setupDone ? a.setupDone
        : (r && r.error) || a.needAdminFields);
      return;
    }
    setBusy(true);
    const r = await adminLogin(form.user, form.pass);
    setBusy(false);
    if (r && r.ok) {
      onLogin();
    } else {
      setError((r && r.error) || a.wrongCred);
      setShake(s => s + 1);
    }
  };
  return html`
  <div className="adm-login">
    <div key=${shake} className=${"adm-login-card" + (shake ? " adm-shake" : "")}>
      <div className="adm-login-head">
        <${LogoMark} />
        <h1>${setup ? a.setupH : html`Sheik<b>Mart</b> ${a.panel}`}</h1>
        <p>${setup ? a.setupP : a.loginP}</p>
      </div>
      ${smIsLive() && SM_API.lastSyncError && !SM_API.catalogLoaded && html`
      <p className="form-error" role="alert">${a.connProblem}</p>
      <button type="button" className="adm-btn" style=${{ width: "100%", marginBottom: "14px" }}
        onClick=${() => smRetryCatalog()}>${a.retryBtn}</button>`}
      ${smIsDemo() && html`<p className="adm-demo-hint" style=${{ margin: "0 0 14px" }}>${a.demoLoginNote}</p>`}
      <form onSubmit=${submit}>
        ${setup && html`
        <div className="field">
          <label htmlFor="adm-name">${a.fFullName}</label>
          <input id="adm-name" value=${form.name} autoComplete="name" autoFocus
            onInput=${e => setForm({ ...form, name: e.target.value })} />
        </div>`}
        <div className="field">
          <label htmlFor="adm-user">${a.username}</label>
          <input id="adm-user" value=${form.user} autoComplete="username"
            autoFocus=${!setup}
            onInput=${e => setForm({ ...form, user: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="adm-pass">${a.password}</label>
          <div className="adm-pass-wrap">
            <input id="adm-pass" type=${show ? "text" : "password"} value=${form.pass}
              autoComplete=${setup ? "new-password" : "current-password"}
              onInput=${e => setForm({ ...form, pass: e.target.value })} />
            <button type="button" className="adm-eye" onClick=${() => setShow(!show)}
              aria-label=${show ? a.hidePass : a.showPass}>
              <${AdmIcon} name=${show ? "eyeOff" : "eye"} size=${19} /></button>
          </div>
        </div>
        ${setup && html`
        <div className="field">
          <label htmlFor="adm-pass2">${a.confirmPass}</label>
          <input id="adm-pass2" type=${show ? "text" : "password"} value=${form.confirm}
            autoComplete="new-password"
            onInput=${e => setForm({ ...form, confirm: e.target.value })} />
        </div>`}
        ${idleNotice && !error &&
          html`<p className="form-error" role="alert">${a.idleLogout}</p>`}
        ${error && html`<p className="form-error" role="alert">${error}</p>`}
        <button className="btn-primary adm-login-btn" type="submit" disabled=${busy}>
          ${busy ? a.loggingIn : setup ? a.setupBtn : a.loginBtn}</button>
      </form>
      ${setup && html`<p className="adm-demo-hint">${a.setupNote}</p>`}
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
                <div className="grow"><b>${p.name}</b><span>${p.brand} · ${catLabel(t, p.cat)}</span></div>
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
                  onConfirm=${() => { onDeleteOrder(o.id); toast(a.orderDeleted); }} />
              </div>
            </div>`}
          </article>`;
        })}
      </div>`}
  </div>`;
}

/* ---------------- products ----------------
   Add / Edit opens its OWN PAGE inside the panel (never an editor
   unfolding under the list). The photo is uploaded from the
   device and compressed in the browser before saving
   (compressImageFile in store.js): resized to max 1200px and
   re-encoded as WebP until it fits ~180 KB, so a multi-MB phone
   photo does not eat the hosting storage. PHP phase: the same
   form POSTs multipart to api.php, which compresses again on the
   server with GD and stores the file under uploads/products/. */
function AdmPhotoUpload({ A, img, onPhoto, onRemove }) {
  const { a } = A;
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const handle = async file => {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setError(a.photoTooBig); return; }
    setBusy(true); setError("");
    try {
      const out = await compressImageFile(file, { maxDim: 1200, targetKB: 180 });
      setInfo(out);
      onPhoto(out.dataUrl);
    } catch (e) {
      setError(a.compressFailed);
    }
    setBusy(false);
  };
  return html`
  <div>
    <label className=${"adm-drop" + (drag ? " drag" : "") + (busy ? " busy" : "")}
      onDragOver=${e => { e.preventDefault(); setDrag(true); }}
      onDragLeave=${() => setDrag(false)}
      onDrop=${e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}>
      <input type="file" accept="image/*" className="adm-file-hidden"
        onChange=${e => { handle(e.target.files[0]); e.target.value = ""; }} />
      ${img
        ? html`<span className="adm-drop-preview">
            <${ProductImage} p=${{ img, fit: "contain", alt: "" }} alt="" size="md" /></span>`
        : html`<span className="adm-drop-ic"><${AdmIcon} name="image" size=${30} /></span>`}
      <b>${busy ? a.compressing : img ? a.replacePhoto : a.dropPhoto}</b>
      <span>${a.dropPhotoSub}</span>
    </label>
    ${info && html`
      <p className="adm-compress-info" role="status">
        ✓ ${a.compressed}: ${a.originalWord} ${formatBytes(info.originalSize)}
        (${info.origWidth}×${info.origHeight}) → <b>${formatBytes(info.compressedSize)}</b>
        (${info.width}×${info.height}) · ${info.savedPct}% ${a.savedWord}
      </p>`}
    ${error && html`<p className="form-error" role="alert">${error}</p>`}
    ${img && onRemove && html`
      <div className="adm-actions" style=${{ marginTop: "10px" }}>
        <button type="button" className="adm-btn small danger" onClick=${onRemove}>
          ${a.removePhoto}</button>
      </div>`}
  </div>`;
}

const ADM_BG_PRESETS = [
  ["light", "linear-gradient(165deg,#ffffff,#eef0f2)"],
  ["cool", "linear-gradient(165deg,#ffffff,#e9eef2)"],
  ["sand", "#e9e4da"],
  ["dark", "#0b0b18"]
];

function AdmProductEditPage({ A, productId, onBack }) {
  const { a, t, toast, bump } = A;
  const product = productId ? PRODUCTS.find(p => p.id === productId) : null;
  const isNew = !product;
  const [f, setF] = useState(() => product ? {
    name: product.name, brand: product.brand, cat: product.cat,
    price: String(product.price),
    discountPrice: product.discountPrice ? String(product.discountPrice) : "",
    salePrice: product.salePrice ? String(product.salePrice) : "",
    stock: String(product.stock), tag: product.tag || "",
    img: product.img, sku: product.sku || "",
    lineEn: product.line.en, lineBn: product.line.bn,
    chipEn: (product.chip || ["", ""]).slice(), chipBn: (product.chipBn || ["", ""]).slice(),
    hue: product.hue || "#c9a24b", fit: product.fit || "contain",
    bg: product.bg || ADM_BG_PRESETS[0][1], hidden: !!product.hidden,
    gallery: (product.gallery || []).slice(),
    specs: (product.specs || []).map(r => r.slice()),
    finishes: (product.finishes || [["Standard", "#c9c9c7"]]).map(r => r.slice()),
    variants: (product.variants || [["Standard", 0]]).map(r => [r[0], String(r[1] || 0)])
  } : {
    name: "", brand: "", cat: (sortedCategories()[0] || {}).id || "creative",
    price: "", discountPrice: "", salePrice: "", stock: "1", tag: "new", img: "", sku: "",
    lineEn: "", lineBn: "", chipEn: ["", ""], chipBn: ["", ""],
    hue: "#c9a24b", fit: "contain", bg: ADM_BG_PRESETS[0][1], hidden: false,
    gallery: [], specs: [["", ""]], finishes: [["Standard", "#c9c9c7"]],
    variants: [["Standard", "0"]]
  });
  const [error, setError] = useState("");
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCat, setNewCat] = useState({ en: "", bn: "" });
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));
  const setRow = (k, i, j, v) => setF(prev => ({
    ...prev, [k]: prev[k].map((r, ix) => ix === i ? r.map((c, jx) => jx === j ? v : c) : r)
  }));
  const addRow = k => setF(prev => ({
    ...prev, [k]: prev[k].concat([k === "finishes" ? ["", "#c9c9c7"] : ["", k === "variants" ? "0" : ""]])
  }));
  const removeRow = (k, i) => setF(prev => ({
    ...prev, [k]: prev[k].filter((_, ix) => ix !== i)
  }));

  const createCategory = () => {
    if (!newCat.en.trim()) { setError(a.needCatName); return; }
    let id = slugify(newCat.en);
    let n = 2;
    while (CATEGORIES.some(c => c.id === id)) id = slugify(newCat.en) + "-" + (n++);
    const maxSort = CATEGORIES.reduce((m, c) => Math.max(m, c.sort || 0), 0);
    CATEGORIES.push({ id, en: newCat.en.trim(), bn: newCat.bn.trim() || newCat.en.trim(),
                      sort: maxSort + 1, active: true });
    syncCats(); persistAdminCatalog(); bump();
    set("cat", id);
    setNewCat({ en: "", bn: "" }); setNewCatOpen(false); setError("");
    toast(a.categoryCreated);
  };

  const addGallery = async files => {
    const list = Array.from(files || []).slice(0, Math.max(0, 4 - f.gallery.length));
    if (!list.length) return;
    setGalleryBusy(true);
    const added = [];
    for (const file of list) {
      try {
        const out = await compressImageFile(file, { maxDim: 1000, targetKB: 140 });
        added.push(out.dataUrl);
      } catch (e) { setError(a.compressFailed); }
    }
    if (added.length) setF(prev => ({ ...prev, gallery: prev.gallery.concat(added).slice(0, 4) }));
    setGalleryBusy(false);
  };

  const save = () => {
    const price = parseInt(f.price, 10);
    const discountPrice = f.discountPrice.trim() ? parseInt(f.discountPrice, 10) : null;
    const salePrice = f.salePrice.trim() ? parseInt(f.salePrice, 10) : null;
    const stock = Math.max(0, parseInt(f.stock, 10) || 0);
    if (!f.name.trim() || !Number.isFinite(price) || price <= 0) { setError(a.needNamePrice); return; }
    if (discountPrice != null && (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
      setError(a.discountPriceBad); return;
    }
    if (salePrice != null && (!Number.isFinite(salePrice) || salePrice <= 0 ||
        salePrice >= (discountPrice || price))) {
      setError(a.salePriceBad); return;
    }
    const clean = {
      name: f.name.trim(), brand: f.brand.trim() || "SheikMart", cat: f.cat,
      price, stock, img: f.img || "assets/img/products/drone.webp",
      alt: f.name.trim(), fit: f.fit, hue: f.hue, bg: f.bg,
      sku: f.sku.trim(), hidden: f.hidden, gallery: f.gallery,
      chip: [f.chipEn[0].trim() || f.brand.trim() || "New", f.chipEn[1].trim() || "Gadget"],
      chipBn: [f.chipBn[0].trim() || f.chipEn[0].trim() || "নতুন",
               f.chipBn[1].trim() || f.chipEn[1].trim() || "গ্যাজেট"],
      line: { en: f.lineEn.trim() || f.name.trim(),
              bn: f.lineBn.trim() || f.lineEn.trim() || f.name.trim() },
      finishes: f.finishes.filter(r => r[0].trim()).map(r => [r[0].trim(), r[1] || "#c9c9c7"]),
      variants: f.variants.filter(r => r[0].trim())
        .map(r => [r[0].trim(), Math.max(0, parseInt(r[1], 10) || 0)]),
      specs: f.specs.filter(r => r[0].trim() || r[1].trim()).map(r => [r[0].trim(), r[1].trim()])
    };
    if (!clean.finishes.length) clean.finishes = [["Standard", "#c9c9c7"]];
    if (!clean.variants.length) clean.variants = [["Standard", 0]];
    if (!clean.specs.length) clean.specs = [[clean.brand, catLabel(t, f.cat)]];
    if (isNew) {
      const maxIndex = PRODUCTS.reduce((m, p) => Math.max(m, parseInt(p.index, 10) || 0), 0);
      const created = Object.assign({
        id: slugify(f.name) + "-" + Date.now().toString(36),
        index: String(maxIndex + 1).padStart(2, "0")
      }, clean);
      if (f.tag) created.tag = f.tag;
      if (discountPrice) created.discountPrice = discountPrice;
      if (salePrice) created.salePrice = salePrice;
      PRODUCTS.push(created);
    } else {
      Object.assign(product, clean);
      if (f.tag) product.tag = f.tag; else delete product.tag;
      if (discountPrice) product.discountPrice = discountPrice; else delete product.discountPrice;
      if (salePrice) product.salePrice = salePrice; else delete product.salePrice;
    }
    if (!persistAdminCatalog()) { setError(a.storageFull); return; }
    bump(); toast(isNew ? a.productAdded : a.saved); onBack();
  };

  const preview = { img: f.img || "assets/img/products/drone.webp", fit: f.fit, alt: f.name };

  return html`
  <div className="adm-edit-page">
    <div className="adm-sec-head">
      <div className="grow">
        <button className="adm-btn small" onClick=${onBack}>${a.backToProducts}</button>
        <h3 style=${{ marginTop: "14px", fontSize: "22px" }}>
          ${isNew ? a.addProductPage : a.editProductPage + " — " + product.name}</h3>
      </div>
    </div>

    <div className="adm-edit-grid">
      <div className="adm-edit-main">
        <section className="adm-card">
          <h3>${a.photoH}</h3>
          <p className="adm-card-sub">${a.photoSub}</p>
          <${AdmPhotoUpload} A=${A} img=${f.img}
            onPhoto=${dataUrl => set("img", dataUrl)}
            onRemove=${f.img ? () => set("img", "") : null} />
          <div className="field" style=${{ marginTop: "16px" }}><label>${a.fImg}</label>
            <input value=${f.img.startsWith("data:") ? "" : f.img}
              placeholder="assets/img/products/drone.webp"
              onInput=${e => set("img", e.target.value)} />
            <p className="field-hint">${a.fImgHint}</p></div>
          <h3 style=${{ marginTop: "22px" }}>${a.galleryH}</h3>
          <p className="adm-card-sub">${a.gallerySub}</p>
          ${f.gallery.length > 0 && html`
            <div className="adm-gallery">
              ${f.gallery.map((g, i) => html`
                <span className="adm-gallery-item" key=${i}>
                  <${ProductImage} p=${{ img: g, fit: "contain", alt: "" }} alt="" size="sm" />
                  <button type="button" aria-label=${a.removePhoto}
                    onClick=${() => set("gallery", f.gallery.filter((_, ix) => ix !== i))}>✕</button>
                </span>`)}
            </div>`}
          ${f.gallery.length < 4 && html`
            <label className="adm-btn small" style=${{ cursor: "pointer" }}>
              ${galleryBusy ? a.compressing : a.addGallery}
              <input type="file" accept="image/*" multiple className="adm-file-hidden"
                onChange=${e => { addGallery(e.target.files); e.target.value = ""; }} />
            </label>`}
        </section>

        <section className="adm-card">
          <h3>${a.basicInfo}</h3>
          <div className="adm-field-grid" style=${{ marginTop: "14px" }}>
            <div className="field"><label>${a.fName} *</label>
              <input value=${f.name} onInput=${e => set("name", e.target.value)} /></div>
            <div className="field"><label>${a.fBrand}</label>
              <input value=${f.brand} onInput=${e => set("brand", e.target.value)} /></div>
            <div className="field"><label>${a.fCat} *</label>
              <select value=${f.cat} onChange=${e => set("cat", e.target.value)}>
                ${sortedCategories().map(c => html`
                  <option key=${c.id} value=${c.id}>${A.lang === "bn" ? c.bn : c.en}${c.active ? "" : " (" + a.catHiddenTag + ")"}</option>`)}
              </select>
              <button type="button" className="adm-link-btn"
                onClick=${() => setNewCatOpen(!newCatOpen)}>${a.newCategoryQuick}</button></div>
            <div className="field"><label>${a.fTag}</label>
              <select value=${f.tag} onChange=${e => set("tag", e.target.value)}>
                <option value="">${a.tagNone}</option>
                <option value="hot">${t.hot}</option>
                <option value="best">${t.best}</option>
                <option value="new">${t.newArrival}</option>
              </select></div>
            <div className="field"><label>${a.fSku}</label>
              <input value=${f.sku} onInput=${e => set("sku", e.target.value)} /></div>
            <div className="field"><label>${a.fFit}</label>
              <select value=${f.fit} onChange=${e => set("fit", e.target.value)}>
                <option value="contain">${a.fitContain}</option>
                <option value="cover">${a.fitCover}</option>
              </select></div>
          </div>
          ${newCatOpen && html`
            <div className="adm-inline-box">
              <div className="adm-field-grid">
                <div className="field"><label>${a.catNameEn} *</label>
                  <input value=${newCat.en} placeholder="e.g. Smart Home"
                    onInput=${e => setNewCat({ ...newCat, en: e.target.value })} /></div>
                <div className="field"><label>${a.catNameBn}</label>
                  <input value=${newCat.bn} placeholder="যেমন স্মার্ট হোম"
                    onInput=${e => setNewCat({ ...newCat, bn: e.target.value })} /></div>
              </div>
              <button type="button" className="adm-btn small primary" onClick=${createCategory}>
                ${a.createCategory}</button>
            </div>`}
          <div className="adm-toggle-row">
            <div className="grow"><b>${a.fHidden}</b><span>${a.fHiddenSub}</span></div>
            <button type="button" className=${"adm-switch" + (f.hidden ? " on" : "")}
              role="switch" aria-checked=${f.hidden} aria-label=${a.fHidden}
              onClick=${() => set("hidden", !f.hidden)}></button>
          </div>
        </section>

        <section className="adm-card">
          <h3>${a.priceStock}</h3>
          <p className="adm-card-sub">${a.priceHint}</p>
          <div className="adm-field-grid" style=${{ marginTop: "14px" }}>
            <div className="field"><label>${a.fPrice} *</label>
              <input value=${f.price} inputMode="numeric"
                onInput=${e => set("price", e.target.value.replace(/[^0-9]/g, ""))} /></div>
            <div className="field"><label>${a.fDiscountPrice}</label>
              <input value=${f.discountPrice} inputMode="numeric"
                onInput=${e => set("discountPrice", e.target.value.replace(/[^0-9]/g, ""))} /></div>
            <div className="field"><label>${a.fSalePrice}</label>
              <input value=${f.salePrice} inputMode="numeric"
                onInput=${e => set("salePrice", e.target.value.replace(/[^0-9]/g, ""))} /></div>
            <div className="field"><label>${a.fStock}</label>
              <input value=${f.stock} inputMode="numeric"
                onInput=${e => set("stock", e.target.value.replace(/[^0-9]/g, ""))} /></div>
            <div className="field"><label>${a.fHue}</label>
              <div className="adm-color-row">
                <input type="color" value=${/^#[0-9a-f]{6}$/i.test(f.hue) ? f.hue : "#c9a24b"}
                  onInput=${e => set("hue", e.target.value)} />
                <input value=${f.hue} onInput=${e => set("hue", e.target.value)} />
              </div></div>
          </div>
        </section>

        <section className="adm-card">
          <h3>${a.descH}</h3>
          <div className="adm-field-grid" style=${{ marginTop: "14px" }}>
            <div className="field"><label>${a.fLineEn}</label>
              <textarea value=${f.lineEn} onInput=${e => set("lineEn", e.target.value)}></textarea></div>
            <div className="field"><label>${a.fLineBn}</label>
              <textarea value=${f.lineBn} onInput=${e => set("lineBn", e.target.value)}></textarea></div>
            <div className="field"><label>${a.chipEn}</label>
              <div className="adm-two-inputs">
                <input value=${f.chipEn[0]} placeholder="4K / 100fps"
                  onInput=${e => set("chipEn", [e.target.value, f.chipEn[1]])} />
                <input value=${f.chipEn[1]} placeholder="Camera"
                  onInput=${e => set("chipEn", [f.chipEn[0], e.target.value])} />
              </div></div>
            <div className="field"><label>${a.chipBn}</label>
              <div className="adm-two-inputs">
                <input value=${f.chipBn[0]}
                  onInput=${e => set("chipBn", [e.target.value, f.chipBn[1]])} />
                <input value=${f.chipBn[1]}
                  onInput=${e => set("chipBn", [f.chipBn[0], e.target.value])} />
              </div></div>
          </div>
        </section>

        <section className="adm-card">
          <h3>${a.specsH}</h3>
          <p className="adm-card-sub">${a.specsSub}</p>
          ${f.specs.map((r, i) => html`
            <div className="adm-row-editor" key=${i}>
              <input value=${r[0]} placeholder=${a.specKey} aria-label=${a.specKey}
                onInput=${e => setRow("specs", i, 0, e.target.value)} />
              <input value=${r[1]} placeholder=${a.specVal} aria-label=${a.specVal}
                onInput=${e => setRow("specs", i, 1, e.target.value)} />
              <button type="button" className="adm-btn small danger"
                onClick=${() => removeRow("specs", i)}>${a.removeOffer}</button>
            </div>`)}
          <button type="button" className="adm-btn small" onClick=${() => addRow("specs")}>
            ${a.addRow}</button>

          <h3 style=${{ marginTop: "26px" }}>${a.finishesH}</h3>
          ${f.finishes.map((r, i) => html`
            <div className="adm-row-editor" key=${i}>
              <input value=${r[0]} placeholder=${a.finishName} aria-label=${a.finishName}
                onInput=${e => setRow("finishes", i, 0, e.target.value)} />
              <input type="color" className="adm-color-input"
                value=${/^#[0-9a-f]{6}$/i.test(r[1]) ? r[1] : "#c9c9c7"}
                aria-label=${a.finishName}
                onInput=${e => setRow("finishes", i, 1, e.target.value)} />
              <button type="button" className="adm-btn small danger"
                onClick=${() => removeRow("finishes", i)}>${a.removeOffer}</button>
            </div>`)}
          <button type="button" className="adm-btn small" onClick=${() => addRow("finishes")}>
            ${a.addRow}</button>

          <h3 style=${{ marginTop: "26px" }}>${a.variantsH}</h3>
          ${f.variants.map((r, i) => html`
            <div className="adm-row-editor" key=${i}>
              <input value=${r[0]} placeholder=${a.variantName} aria-label=${a.variantName}
                onInput=${e => setRow("variants", i, 0, e.target.value)} />
              <input value=${r[1]} inputMode="numeric" placeholder=${a.variantExtra}
                aria-label=${a.variantExtra}
                onInput=${e => setRow("variants", i, 1, e.target.value.replace(/[^0-9]/g, ""))} />
              <button type="button" className="adm-btn small danger"
                onClick=${() => removeRow("variants", i)}>${a.removeOffer}</button>
            </div>`)}
          <button type="button" className="adm-btn small" onClick=${() => addRow("variants")}>
            ${a.addRow}</button>
        </section>
      </div>

      <aside className="adm-edit-side">
        <section className="adm-card adm-preview-card">
          <div className="adm-preview-plinth" style=${{ background: f.bg }}>
            <${ProductImage} p=${preview} alt="" size="md" />
          </div>
          <span className="mono card-cat">${catLabel(t, f.cat)}</span>
          <h3 style=${{ margin: "6px 0 4px" }}>${f.name || a.newProduct}</h3>
          <p className="adm-card-sub" style=${{ margin: 0 }}>
            ${(A.lang === "bn" ? f.lineBn : f.lineEn) || f.brand}</p>
          <p className="adm-preview-price">
            ${(() => {
              const reg = parseInt(f.price, 10) || 0;
              const disc = parseInt(f.discountPrice, 10) || 0;
              const sale = parseInt(f.salePrice, 10) || 0;
              const everyday = disc > 0 && disc < reg ? disc : reg;
              return html`${taka(everyday)}${everyday < reg
                ? html`<s>${taka(reg)}</s>` : ""}${sale > 0 && sale < everyday
                ? html`<span className="adm-preview-sale">${a.saleTag}: ${taka(sale)}</span>` : ""}`;
            })()}
          </p>
          <div className="field"><label>${a.fFit} — background</label>
            <div className="adm-bg-swatches">
              ${ADM_BG_PRESETS.map(([key, value]) => html`
                <button key=${key} type="button" aria-label=${key}
                  className=${f.bg === value ? "on" : ""}
                  style=${{ background: value }}
                  onClick=${() => set("bg", value)}></button>`)}
            </div></div>
        </section>
      </aside>
    </div>

    ${error && html`<p className="form-error" role="alert">${error}</p>`}
    <div className="adm-save-bar">
      <button className="adm-btn primary" onClick=${save}>
        ${isNew ? a.addProduct : a.save}</button>
      <button className="adm-btn" onClick=${onBack}>${a.cancel}</button>
    </div>
  </div>`;
}

function AdmProducts({ A, onAdd, onEdit }) {
  const { a, t, toast, bump } = A;
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const visibleCount = PRODUCTS.filter(p => !p.hidden).length;
  const toggleHidden = p => {
    if (!p.hidden && visibleCount <= 1) { toast(a.lastVisible); return; }
    p.hidden = !p.hidden;
    persistAdminCatalog(); bump();
    toast(p.hidden ? a.productHidden : a.productShown);
  };
  const remove = p => {
    if (!p.hidden && visibleCount <= 1) { toast(a.lastVisible); return; }
    addDemoTrash("product", p.name, p); /* live: trashed in MySQL */
    const ix = PRODUCTS.indexOf(p);
    if (ix >= 0) PRODUCTS.splice(ix, 1);
    persistAdminCatalog(); bump(); toast(a.productDeleted);
  };
  const needle = q.trim().toLowerCase();
  const list = PRODUCTS.filter(p =>
    (catFilter === "all" || p.cat === catFilter) &&
    (!needle || (p.name + " " + p.brand + " " + catLabel(t, p.cat)).toLowerCase().includes(needle)));
  return html`
  <div>
    <div className="adm-sec-head">
      <div className="grow"><h3>${a.nav.products} (${PRODUCTS.length})</h3><p>${a.productsSub}</p></div>
      <button className="adm-btn primary" onClick=${onAdd}>${a.addProduct}</button>
    </div>
    <input className="adm-search" value=${q} placeholder=${a.searchProducts}
      onInput=${e => setQ(e.target.value)} aria-label=${a.searchProducts} />
    <div className="adm-filters">
      <button className=${catFilter === "all" ? "on" : ""}
        onClick=${() => setCatFilter("all")}>${a.allCats} (${PRODUCTS.length})</button>
      ${sortedCategories().map(c => html`
        <button key=${c.id} className=${catFilter === c.id ? "on" : ""}
          onClick=${() => setCatFilter(c.id)}>
          ${A.lang === "bn" ? c.bn : c.en} (${PRODUCTS.filter(p => p.cat === c.id).length})
        </button>`)}
    </div>
    ${list.length === 0
      ? html`<section className="adm-card"><div className="adm-empty">${a.noOrdersP}</div></section>`
      : html`<div className="adm-list">
      ${list.map(p => html`
      <article className="adm-card" key=${p.id}>
        <div className="adm-prod-row">
          <span className="adm-thumb"><${ProductImage} p=${p} alt="" size="sm" /></span>
          <div className="adm-prod-meta">
            <b>${p.name}
              ${p.hidden && html`<span className="adm-tag hidden-tag">${a.hiddenTag}</span>`}
              ${salePriceOf(p) && html`<span className="adm-tag sale">${a.saleTag}</span>`}
              ${!p.hidden && p.stock <= 2 && html`<span className="adm-tag low">${a.lowTag}</span>`}
            </b>
            <span>${p.index} · ${p.brand} · ${catLabel(t, p.cat)} · ${a.fStock}: ${p.stock}${p.sku ? " · " + p.sku : ""}</span>
            <span className="price">${discountPriceOf(p)
              ? html`${taka(p.discountPrice)}<s>${taka(p.price)}</s>` : taka(p.price)}${salePriceOf(p)
              ? html`<span className="adm-list-sale">${a.saleTag}: ${taka(p.salePrice)}</span>` : ""}</span>
          </div>
          <div className="adm-row-actions">
            <button className="adm-btn small" onClick=${() => onEdit(p.id)}>${a.edit}</button>
            <button className="adm-btn small" onClick=${() => toggleHidden(p)}>
              ${p.hidden ? a.show : a.hide}</button>
            <${AdmDangerBtn} small label=${a.deleteOrder} armedLabel=${a.sureDelete}
              onConfirm=${() => remove(p)} />
          </div>
        </div>
      </article>`)}
    </div>`}
  </div>`;
}

/* ---------------- categories ---------------- */
function AdmCategories({ A, onAdd, onEdit }) {
  const { a, toast, bump } = A;
  const cats = sortedCategories();
  const toggleActive = c => {
    c.active = !c.active;
    syncCats(); persistAdminCatalog(); bump();
    toast(a.categorySaved);
  };
  const remove = c => {
    if (CATEGORIES.length <= 1) { toast(a.catLastOne); return; }
    if (PRODUCTS.some(p => p.cat === c.id)) { toast(a.catInUse); return; }
    addDemoTrash("category", c.en, c); /* live: trashed in MySQL */
    const ix = CATEGORIES.indexOf(c);
    if (ix >= 0) CATEGORIES.splice(ix, 1);
    syncCats(); persistAdminCatalog(); bump(); toast(a.categoryDeleted);
  };
  return html`
  <div>
    <div className="adm-sec-head">
      <div className="grow"><h3>${a.nav.categories} (${cats.length})</h3><p>${a.categoriesSub}</p></div>
      <button className="adm-btn primary" onClick=${onAdd}>${a.addCategory}</button>
    </div>
    ${cats.length === 0
      ? html`<section className="adm-card"><div className="adm-empty">
          <b>${a.noCategories}</b>${a.noCategoriesP}</div></section>`
      : html`<div className="adm-list">
        ${cats.map(c => {
          const count = PRODUCTS.filter(p => p.cat === c.id).length;
          return html`
          <article className="adm-card" key=${c.id}>
            <div className="adm-prod-row">
              <span className="adm-avatar" aria-hidden="true">
                <${AdmIcon} name="categories" size=${20} /></span>
              <div className="adm-prod-meta">
                <b>${A.lang === "bn" ? c.bn : c.en}
                  ${c.active
                    ? html`<span className="adm-tag sale">${a.catVisible}</span>`
                    : html`<span className="adm-tag hidden-tag">${a.catHiddenTag}</span>`}
                </b>
                <span>${c.en} · ${c.bn} · ${count} ${a.catProducts} · ${a.fSort}: ${c.sort}</span>
              </div>
              <div className="adm-row-actions">
                <button type="button" className=${"adm-switch" + (c.active ? " on" : "")}
                  role="switch" aria-checked=${c.active} aria-label=${a.fCatActive}
                  onClick=${() => toggleActive(c)}></button>
                <button className="adm-btn small" onClick=${() => onEdit(c.id)}>${a.edit}</button>
                <${AdmDangerBtn} small label=${a.deleteOrder} armedLabel=${a.sureDelete}
                  onConfirm=${() => remove(c)} />
              </div>
            </div>
          </article>`;
        })}
      </div>`}
  </div>`;
}

function AdmCategoryEditPage({ A, categoryId, onBack }) {
  const { a, toast, bump } = A;
  const category = categoryId ? CATEGORIES.find(c => c.id === categoryId) : null;
  const isNew = !category;
  const [f, setF] = useState(() => category
    ? { en: category.en, bn: category.bn, sort: String(category.sort || 1), active: !!category.active }
    : { en: "", bn: "", sort: String(CATEGORIES.length + 1), active: true });
  const [error, setError] = useState("");
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));
  const save = () => {
    if (!f.en.trim()) { setError(a.needCatName); return; }
    const values = {
      en: f.en.trim(), bn: f.bn.trim() || f.en.trim(),
      sort: Math.max(1, parseInt(f.sort, 10) || 1), active: f.active
    };
    if (isNew) {
      let id = slugify(f.en);
      let n = 2;
      while (CATEGORIES.some(c => c.id === id)) id = slugify(f.en) + "-" + (n++);
      CATEGORIES.push(Object.assign({ id }, values));
    } else {
      Object.assign(category, values);
    }
    syncCats();
    if (!persistAdminCatalog()) { setError(a.storageFull); return; }
    bump(); toast(a.categorySaved); onBack();
  };
  return html`
  <div className="adm-edit-page">
    <div className="adm-sec-head">
      <div className="grow">
        <button className="adm-btn small" onClick=${onBack}>${a.backToCategories}</button>
        <h3 style=${{ marginTop: "14px", fontSize: "22px" }}>
          ${isNew ? a.addCategoryPage : a.editCategoryPage + " — " + (A.lang === "bn" ? category.bn : category.en)}</h3>
      </div>
    </div>
    <section className="adm-card" style=${{ maxWidth: "720px" }}>
      <div className="adm-field-grid">
        <div className="field"><label>${a.catNameEn} *</label>
          <input value=${f.en} placeholder="e.g. Smart Home"
            onInput=${e => set("en", e.target.value)} /></div>
        <div className="field"><label>${a.catNameBn}</label>
          <input value=${f.bn} placeholder="যেমন স্মার্ট হোম"
            onInput=${e => set("bn", e.target.value)} /></div>
        <div className="field"><label>${a.fSort}</label>
          <input value=${f.sort} inputMode="numeric"
            onInput=${e => set("sort", e.target.value.replace(/[^0-9]/g, ""))} /></div>
      </div>
      <div className="adm-toggle-row">
        <div className="grow"><b>${a.fCatActive}</b><span>${a.fCatActiveSub}</span></div>
        <button type="button" className=${"adm-switch" + (f.active ? " on" : "")}
          role="switch" aria-checked=${f.active} aria-label=${a.fCatActive}
          onClick=${() => set("active", !f.active)}></button>
      </div>
      ${error && html`<p className="form-error" role="alert">${error}</p>`}
      <div className="adm-actions">
        <button className="adm-btn primary" onClick=${save}>${a.save}</button>
        <button className="adm-btn" onClick=${onBack}>${a.cancel}</button>
      </div>
    </section>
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
  const { a, t, lang, accounts, orders, onDeleteUser, toast,
          refreshAdminData } = A;
  const [q, setQ] = useState("");
  const [openPhone, setOpenPhone] = useState("");
  /* Pending OTP, shown here so the owner can give the code to
     the customer manually while mail is unreliable (testing).
     freshOtp holds a code just made with the "New OTP" button,
     until the refreshed list carries the same code itself. */
  const [freshOtp, setFreshOtp] = useState({});
  const [makingOtp, setMakingOtp] = useState("");
  const live = smIsLive();
  const copyOtp = async code => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      toast(a.otpCopied);
    } catch (e) { toast(a.otpCopyFail); }
  };
  const makeOtp = async phone => {
    setMakingOtp(phone);
    try {
      const r = await smAdminGenerateOtp(phone);
      setFreshOtp(prev => ({ ...prev,
        [phone]: { code: r.otp, expiresAt: r.expiresAt } }));
      toast(a.otpMade);
      if (refreshAdminData) refreshAdminData();
    } catch (e) {
      toast(a.otpMakeFail + e.message);
    }
    setMakingOtp("");
  };
  const users = Object.values(accounts)
    .sort((x, y) => String(y.createdAt || "").localeCompare(String(x.createdAt || "")))
    .filter(u => {
      const needle = q.trim().toLowerCase();
      return !needle ||
        (u.name + " " + u.phone + " " + (u.email || "")).toLowerCase().includes(needle);
    });
  return html`
  <div>
    <div className="adm-users-tools">
      <input className="adm-search" value=${q} placeholder=${a.searchUsers}
        onInput=${e => setQ(e.target.value)} aria-label=${a.searchUsers} />
      ${live && refreshAdminData && html`
        <button className="adm-btn" onClick=${() => refreshAdminData()}>
          ${a.refreshUsers}</button>`}
    </div>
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
          const accStatus = u.status ||
            (u.email && !u.verified ? "pending"
             : u.pass || u.email ? "active" : "guest");
          /* A just-made code wins only until a newer one (e.g.
             the customer asked for a resend) replaces it. */
          const fresh = freshOtp[u.phone];
          const useFresh = !!(fresh && fresh.code &&
            (!u.otpExpiresAt || !fresh.expiresAt ||
             fresh.expiresAt >= u.otpExpiresAt));
          const otpCode = accStatus === "pending"
            ? ((useFresh && fresh.code) || u.otpCode || u.demoOtp || "") : "";
          const otpExpiresAt = (useFresh && fresh.expiresAt) ||
            u.otpExpiresAt || null;
          const otpExpired = !!(otpCode && otpExpiresAt &&
            new Date(otpExpiresAt).getTime() <= Date.now());
          return html`
          <article className="adm-card" key=${u.phone}>
            <div className="adm-prod-row">
              <span className="adm-avatar" aria-hidden="true">${u.avatar
                ? html`<img src=${u.avatar} alt="" />` : initialsOf(u.name)}</span>
              <div className="adm-prod-meta">
                <b>${u.name}</b>
                <span>${u.phone}${u.email ? " · " + u.email : ""}${u.createdAt ? " · " + a.joined + " " + admDate(u.createdAt, lang) : ""}</span>
                ${(u.defaultAddress || (u.addresses && u.addresses.length)) && html`
                <span>${lang === "bn" ? "ডেলিভারির ঠিকানা" : "Delivery address"}: ${u.defaultAddress ||
                  (() => { const d = u.addresses.find(x => x.isDefault) || u.addresses[0];
                    return d.name + " · " + d.phone + " · " + d.address +
                      (d.area ? ", " + d.area : ""); })()}</span>`}
                <span>${mine.length} ${a.ordersWord} · ${a.spent}: ${taka(spent)} · ${a.dueWord}: ${taka(due)}</span>
                <span style=${{ marginTop: "6px", display: "inline-block" }}>
                  <span className=${"status-pill " + (accStatus === "pending" ? "pending"
                    : accStatus === "guest" ? "neutral" : "verified")}>
                    ${accStatus === "pending" ? a.pendingWord
                      : accStatus === "guest" ? a.guestWord : a.activeWord}</span>
                </span>
                ${accStatus === "pending" && (u.lastMailStatus || u.otpSentAt) && html`
                <span style=${{ marginTop: "5px",
                    color: u.lastMailStatus === "failed" ? "#ff8a8a" : undefined }}>
                  ${u.lastMailStatus === "sent" ? a.otpMailSent
                    : u.lastMailStatus === "failed" ? a.otpMailFailed
                    : u.lastMailStatus === "blocked" ? a.otpMailBlocked
                    : a.otpMailNone}${u.lastMailAt
                      ? " · " + admDate(u.lastMailAt, lang) : ""}</span>`}
                ${accStatus === "pending" && html`
                <div className="adm-otp-box">
                  <span className="adm-otp-label">${a.otpCodeLabel}</span>
                  ${otpCode
                    ? html`<span className=${"adm-otp-code" +
                        (otpExpired ? " expired" : "")}>${otpCode}</span>
                      <span className="adm-otp-until">${otpExpired
                        ? a.otpExpiredWord
                        : otpExpiresAt
                          ? a.otpValidUntil + " " +
                            admDate(otpExpiresAt, lang)
                          : ""}</span>`
                    : html`<span className="adm-otp-until">${a.otpNoCode}</span>`}
                  <span className="adm-otp-actions">
                    ${otpCode && !otpExpired && html`
                      <button className="adm-btn small"
                        onClick=${() => copyOtp(otpCode)}>${a.otpCopy}</button>`}
                    ${live && html`
                      <button className="adm-btn small primary"
                        disabled=${makingOtp === u.phone}
                        onClick=${() => makeOtp(u.phone)}>
                        ${makingOtp === u.phone ? a.otpMaking : a.otpNew}</button>`}
                  </span>
                  <span className="adm-otp-note">${a.otpManualNote}</span>
                </div>`}
              </div>
              <div className="adm-row-actions">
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

/* ---------------- email & OTP mail log ----------------
   Admin → Email & OTP: every automated mail (customer OTP,
   admin test mail) goes out from the no-reply address
   noreply@sheikmart.cu.ma — Reply-To is the same no-reply
   address, so nobody can reply to it — through the provider
   chosen in config.php (Brevo, the temporary third-party
   sender, while hosting mail is blocked; hosting SMTP/PHP
   mail after switching mail_provider back to 'hosting').
   Every attempt is recorded server-side (mail_logs) as sent /
   failed / blocked with the provider and its own detail. This
   section shows that log, the current sending setup, and a
   test-mail button, so the owner can see whether a mail
   really went out successfully instead of guessing.
   Super/admin only, like Users. Demo preview has no mail
   server and says so. */
function AdmMail({ A }) {
  const { a, lang, toast } = A;
  const m = a.mail;
  const live = smIsLive();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(live);
  const [to, setTo] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const load = async () => {
    if (!live) return;
    setLoading(true);
    try {
      setData(await smMailLogs());
      setError("");
    } catch (e) {
      setError(m.loadFailed + e.message);
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  const sendTest = async e => {
    e.preventDefault();
    const email = to.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setResult({ sent: false, text: m.invalidEmail, detail: "" });
      return;
    }
    setSending(true);
    setResult(null);
    try {
      const r = await smMailTest(email);
      setResult({ sent: r.sent,
                  text: r.sent ? m.testOk(r.to) : m.testFail,
                  detail: r.detail });
      if (r.sent) toast(m.sentWord);
    } catch (err) {
      setResult({ sent: false, text: m.testFail, detail: err.message });
    }
    setSending(false);
    load();
  };
  const pill = status => html`
    <span className=${"status-pill " + (status === "sent" ? "verified"
      : status === "blocked" ? "pending" : "rejected")}>
      ${status === "sent" ? m.sentWord
        : status === "blocked" ? m.blockedWord : m.failedWord}</span>`;
  if (!live) return html`
  <section className="adm-card">
    <h3><${AdmIcon} name="mail" size=${18} /> ${a.nav.mail}</h3>
    <p className="adm-card-sub">${m.statusSub}</p>
    <div className="adm-details">
      <div><span>${m.fromWord}</span><b>noreply@sheikmart.cu.ma</b></div>
      <div><span>${m.replyWord}</span><b>noreply@sheikmart.cu.ma</b></div>
    </div>
    <p className="adm-note">${m.demoNoteMail}</p>
  </section>`;
  const summary = (data && data.summary7d) || { sent: 0, failed: 0, blocked: 0 };
  const methodLabel = !data ? m.loading
    : data.method === "brevo" ? m.methodBrevo
    : data.method === "smtp" ? m.methodSmtp : m.methodPhp;
  const providerNote = !data ? ""
    : data.method === "brevo" ? m.brevoOn
    : data.provider === "brevo" && !data.brevoConfigured
      ? m.brevoKeyMissing
      : data.smtpConfigured ? m.smtpOn : m.smtpOff;
  return html`
  <div>
    <section className="adm-card">
      <h3><${AdmIcon} name="mail" size=${18} /> ${m.statusH}</h3>
      <p className="adm-card-sub">${m.statusSub}</p>
      <div className="adm-details">
        <div><span>${m.fromWord}</span>
          <b>${(data && data.fromEmail) || "noreply@sheikmart.cu.ma"}</b></div>
        <div><span>${m.replyWord}</span>
          <b>${(data && data.replyTo) || "noreply@sheikmart.cu.ma"}</b></div>
        <div><span>${m.methodWord}</span>
          <b>${methodLabel}</b></div>
      </div>
      <div className="adm-report-stats" style=${{ marginTop: "18px" }}>
        <div><b>${summary.sent}</b><span>${m.sent7}</span></div>
        <div><b>${summary.failed}</b><span>${m.failed7}</span></div>
        <div><b>${summary.blocked}</b><span>${m.blocked7}</span></div>
      </div>
      ${data && !data.phpMailAvailable && data.method === "php_mail" &&
        html`<p className="form-error" role="alert">${m.phpMailOff}</p>`}
      ${providerNote && html`<p className="adm-note">${providerNote}</p>`}
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <h3>${m.testH}</h3>
      <p className="adm-card-sub">${m.testSub}</p>
      <form onSubmit=${sendTest}>
        <div className="field">
          <label htmlFor="adm-mail-test">${m.testTo}</label>
          <input id="adm-mail-test" type="email" value=${to}
            autoComplete="email" inputMode="email"
            placeholder="you@example.com"
            onInput=${e => setTo(e.target.value)} />
        </div>
        <button className="adm-btn primary" type="submit" disabled=${sending}>
          <${AdmIcon} name="mail" size=${16} />
          ${sending ? m.testing : m.testBtn}</button>
      </form>
      ${result && html`
      <div className=${"adm-mail-result " + (result.sent ? "ok" : "bad")}
        role="status">
        <b>${result.sent ? m.sentWord : m.failedWord}</b>
        <span>${result.text}</span>
        ${result.detail && html`<span className="adm-mail-detail">${result.detail}</span>`}
      </div>`}
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <div className="adm-sec-head" style=${{ marginBottom: "6px" }}>
        <div className="grow"><h3>${m.logH}</h3><p>${m.logSub}</p></div>
        <button className="adm-btn small" onClick=${load} disabled=${loading}>
          ${loading ? m.loading : m.refresh}</button>
      </div>
      ${error && html`<p className="form-error" role="alert">${error}</p>`}
      ${!error && data && data.logs.length === 0
        ? html`<div className="adm-empty"><b>${m.noLog}</b>${m.noLogP}</div>`
        : data && data.logs.map(row => html`
        <div className="adm-row adm-mail-row" key=${row.id}>
          <div className="grow">
            <b>${m.toWord}: ${row.to}</b>
            <span>${row.kind === "test" ? m.kindTest : m.kindOtp}
              · ${row.createdAt ? admDate(row.createdAt, lang) : ""}
              · ${m.fromShort}: ${row.from}
              · ${row.method === "brevo" ? "Brevo"
                : row.method === "smtp" ? "SMTP" : "PHP mail"}</span>
            ${row.detail && html`<span className="adm-mail-detail">${row.detail}</span>`}
          </div>
          ${pill(row.status)}
        </div>`)}
    </section>

    <section className="adm-card" style=${{ marginTop: "18px" }}>
      <h3>${m.helpH}</h3>
      <ol className="adm-mail-help">
        ${m.helpItems.map((item, i) => html`<li key=${i}>${item}</li>`)}
      </ol>
    </section>
  </div>`;
}

/* ---------------- reports (Excel downloads) ----------------
   Admin → Reports: four Excel (.xls) downloads — date-wise sales,
   product inventory, users, and the admin login history with
   each session's duration. The file is SpreadsheetML, which
   Excel / LibreOffice / Google Sheets open natively, generated
   in the browser from the same data the panel already shows
   (live: straight from MySQL through api.js). Editors get the
   sales + product reports; the user and admin-login reports
   stay with super/admin, like the Users / Admin Users sections. */
function admPad2(n) { return String(n).padStart(2, "0"); }
function admDayStr(d) {
  return d.getFullYear() + "-" + admPad2(d.getMonth() + 1) + "-" + admPad2(d.getDate());
}
function admStamp(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return admDayStr(d) + " " + admPad2(d.getHours()) + ":" + admPad2(d.getMinutes());
}
function admInRange(iso, from, to) {
  if (!iso) return !from && !to;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  const day = admDayStr(d);
  return (!from || day >= from) && (!to || day <= to);
}
/* One admin session: still active (activity in the last ~2.5
   minutes), logged out by hand, auto-logged-out after 15 idle
   minutes, or the browser was closed without logging out. */
function admSessionActive(log) {
  if (!log || log.logoutAt) return false;
  const last = new Date(log.lastActivityAt || log.createdAt).getTime();
  return Date.now() - last < 150000;
}
function admSessionMs(log) {
  const start = new Date(log.createdAt).getTime();
  const end = log.logoutAt ? new Date(log.logoutAt).getTime()
    : admSessionActive(log) ? Date.now()
    : new Date(log.lastActivityAt || log.createdAt).getTime();
  return Math.max(0, end - start);
}
function admSessionStatus(log, r) {
  if (log.logoutReason === "idle") return r.idleOut;
  if (log.logoutAt) return r.loggedOut;
  return admSessionActive(log) ? r.activeNow : r.sessionEnded;
}
function admDurationText(ms, r) {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h) return h + " " + r.durH + " " + m + " " + r.durM;
  if (m) return m + " " + r.durM + (sec ? " " + sec + " " + r.durS : "");
  return sec + " " + r.durS;
}
const admMoney = v => ({ v: Number(v) || 0, s: "money" });
const admTotalMoney = v => ({ v: Number(v) || 0, s: "totalMoney" });
const admTotalCell = v => ({ v: v, s: "total" });
function admXmlEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
/* sheets: [{ name, widths: [..], rows: [[cell, ..], ..] }] — the
   first row is the heading. A cell is a string/number, or
   { v, s } with a style id (money / total / totalMoney). */
function admExcelDownload(filename, sheets) {
  const cellXml = c => {
    let v = c, style = "";
    if (c && typeof c === "object") { v = c.v; style = c.s || ""; }
    const num = typeof v === "number" && isFinite(v);
    return "<Cell" + (style ? ' ss:StyleID="' + style + '"' : "") +
      '><Data ss:Type="' + (num ? "Number" : "String") + '">' +
      admXmlEsc(num ? v : (v == null ? "" : v)) + "</Data></Cell>";
  };
  const sheetXml = sheet => {
    const cols = (sheet.widths || []).map(w =>
      '<Column ss:AutoFitWidth="0" ss:Width="' + w + '"/>').join("");
    const rows = sheet.rows.map((row, ri) => "<Row>" + row.map(c =>
      cellXml(ri === 0 && !(c && typeof c === "object") ? { v: c, s: "hdr" } : c)
    ).join("") + "</Row>").join("");
    return '<Worksheet ss:Name="' + admXmlEsc(String(sheet.name).slice(0, 31)) +
      '"><Table>' + cols + rows + "</Table></Worksheet>";
  };
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<?mso-application progid="Excel.Sheet"?>\n' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ' +
    'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    "<Styles>" +
    '<Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/>' +
    '<Interior ss:Color="#3F6212" ss:Pattern="Solid"/></Style>' +
    '<Style ss:ID="money"><NumberFormat ss:Format="#,##0"/></Style>' +
    '<Style ss:ID="total"><Font ss:Bold="1"/></Style>' +
    '<Style ss:ID="totalMoney"><Font ss:Bold="1"/>' +
    '<NumberFormat ss:Format="#,##0"/></Style>' +
    "</Styles>" + sheets.map(sheetXml).join("") + "</Workbook>";
  const blob = new Blob(["\ufeff" + xml],
    { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function AdmReports({ A }) {
  const { a, t, lang, orders, accounts, toast, refreshAdminData } = A;
  const r = a.rep, c = r.cols;
  const me = currentAdmin();
  const canSensitive = !!me && (me.role === "super" || me.role === "admin");
  const today = admDayStr(new Date());
  const [preset, setPreset] = useState("d30");
  const [from, setFrom] = useState(() =>
    admDayStr(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(today);
  const [logs, setLogs] = useState(() => smIsLive() ? null : demoAdminLoginLogs());
  const [adminList, setAdminList] = useState(() => smIsLive() ? [] : adminUsers());
  const [logError, setLogError] = useState("");
  const [, setTick] = useState(0);
  /* Fresh orders/users, and a slow tick so "active now" session
     durations keep counting while the page is open. */
  useEffect(() => { if (refreshAdminData) refreshAdminData(); }, []);
  useEffect(() => {
    const id = setInterval(() => setTick(x => x + 1), 60000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!smIsLive() || !canSensitive) return;
    let dead = false;
    Promise.all([smAdminLoginLogs(),
                 smListAdminUsers().catch(() => [])])
      .then(([l, admins]) => {
        if (!dead) { setLogs(l); setAdminList(admins); }
      })
      .catch(e => {
        if (!dead) { setLogs([]); setLogError(e.message || ""); }
      });
    return () => { dead = true; };
  }, []);
  const applyPreset = p => {
    setPreset(p);
    if (p === "all") { setFrom(""); setTo(""); return; }
    const days = p === "today" ? 0 : p === "d7" ? 6 : 29;
    setFrom(admDayStr(new Date(Date.now() - days * 86400000)));
    setTo(today);
  };
  const effFrom = from && to && from > to ? to : from;
  const effTo = from && to && from > to ? from : to;
  const rangeLabel = effFrom && effTo ? effFrom + "_to_" + effTo
    : effFrom ? "from_" + effFrom : effTo ? "until_" + effTo : "all-time";

  const rangeOrders = orders.filter(o => admInRange(o.createdAt, effFrom, effTo));
  const liveOrders = rangeOrders.filter(o => o.orderStatus !== "cancelled");
  const salesTotal = liveOrders.reduce((s, o) => s + o.total, 0);
  const rangeUsers = Object.values(accounts)
    .filter(u => admInRange(u.createdAt, effFrom, effTo))
    .sort((x, y) => String(y.createdAt || "").localeCompare(String(x.createdAt || "")));
  const rangeLogs = (logs || [])
    .filter(l => admInRange(l.createdAt, effFrom, effTo));
  const stockUnits = PRODUCTS.reduce((s, p) => s + (p.stock || 0), 0);
  const stockValue = PRODUCTS.reduce((s, p) =>
    s + pricedProduct(p, saleIsLive()).price * (p.stock || 0), 0);

  const downloadSales = () => {
    const byDay = {};
    rangeOrders.forEach(o => {
      const day = admDayStr(new Date(o.createdAt));
      const d = byDay[day] || (byDay[day] =
        { orders: 0, units: 0, gross: 0, collected: 0, due: 0, cancelled: 0 });
      if (o.orderStatus === "cancelled") { d.cancelled++; return; }
      d.orders++;
      d.units += o.items.reduce((s, i) => s + i.qty, 0);
      d.gross += o.total;
      if (o.paymentStatus === "verified") d.collected += o.amountNow;
      if (o.orderStatus !== "delivered") d.due += o.due || 0;
    });
    const days = Object.keys(byDay).sort();
    const dailyRows = [[c.date, c.orders, c.units, c.gross, c.collected, c.due, c.cancelled]]
      .concat(days.map(day => {
        const d = byDay[day];
        return [day, d.orders, d.units, admMoney(d.gross),
                admMoney(d.collected), admMoney(d.due), d.cancelled];
      }))
      .concat([[admTotalCell(c.totalRow),
        admTotalCell(days.reduce((s, day) => s + byDay[day].orders, 0)),
        admTotalCell(days.reduce((s, day) => s + byDay[day].units, 0)),
        admTotalMoney(days.reduce((s, day) => s + byDay[day].gross, 0)),
        admTotalMoney(days.reduce((s, day) => s + byDay[day].collected, 0)),
        admTotalMoney(days.reduce((s, day) => s + byDay[day].due, 0)),
        admTotalCell(days.reduce((s, day) => s + byDay[day].cancelled, 0))]]);
    const payLabel = s => s === "verified" ? t.verified
      : s === "rejected" ? t.paymentRejected : t.paymentPending;
    const ordLabel = s => s === "confirmed" ? t.confirmed
      : s === "delivered" ? t.delivered
      : s === "cancelled" ? t.cancelled : t.pendingVerification;
    const detailRows = [[c.orderId, c.dateTime, c.customer, c.phone, c.items,
      c.qty, c.total, c.paidNow, c.due, c.channel, c.trx, c.payStatus, c.ordStatus]]
      .concat(rangeOrders.slice()
        .sort((x, y) => String(x.createdAt).localeCompare(String(y.createdAt)))
        .map(o => [o.id, admStamp(o.createdAt), o.name, o.phone,
          o.items.map(i => i.qty + " × " + i.name +
            (i.variant ? " (" + i.variant + ")" : "")).join("; "),
          o.items.reduce((s, i) => s + i.qty, 0),
          admMoney(o.total), admMoney(o.amountNow), admMoney(o.due || 0),
          (t.channels && t.channels[o.channel]) || o.channel || "",
          o.trxId || "", payLabel(o.paymentStatus), ordLabel(o.orderStatus)]));
    admExcelDownload("sheikmart-sales-report-" + rangeLabel + ".xls", [
      { name: c.summaryDaily, widths: [110, 70, 90, 120, 150, 100, 120], rows: dailyRows },
      { name: c.orderDetails, widths: [110, 130, 140, 110, 260, 50, 100, 110, 90, 130, 120, 130, 130], rows: detailRows }
    ]);
    toast(r.downloaded);
  };

  const downloadProducts = () => {
    const rows = [[c.product, c.brand, c.category, c.sku, c.regular,
      c.discount, c.sale, c.selling, c.stock, c.value, c.status]]
      .concat(PRODUCTS.map(p => {
        const selling = pricedProduct(p, saleIsLive()).price;
        return [p.name, p.brand, catLabel(t, p.cat), p.sku || "",
          admMoney(p.price),
          p.discountPrice ? admMoney(p.discountPrice) : "",
          p.salePrice ? admMoney(p.salePrice) : "",
          admMoney(selling), p.stock || 0,
          admMoney(selling * (p.stock || 0)),
          p.hidden ? c.hidden : c.visible];
      }))
      .concat([[admTotalCell(c.totalRow + " (" + PRODUCTS.length + ")"),
        "", "", "", "", "", "", "",
        admTotalCell(stockUnits), admTotalMoney(stockValue), ""]]);
    admExcelDownload("sheikmart-product-report-" + today + ".xls", [
      { name: c.inventory, widths: [220, 110, 120, 110, 130, 140, 120, 150, 90, 130, 100], rows }
    ]);
    toast(r.downloaded);
  };

  const downloadUsers = () => {
    const rows = [[c.name, c.phone, a.emailWord, c.status, c.joined,
        c.ordersCount, c.totalOrdered, c.due]]
      .concat(rangeUsers.map(u => {
        const mine = orders.filter(o => o.phone === u.phone);
        const live = mine.filter(o => o.orderStatus !== "cancelled");
        return [u.name, u.phone, u.email || "",
          (u.status || (u.email && !u.verified ? "pending"
             : u.pass || u.email ? "active" : "guest")) === "pending"
            ? a.pendingWord
            : (u.status || (u.pass || u.email ? "active" : "guest")) === "guest"
              ? a.guestWord : a.activeWord,
          admStamp(u.createdAt), mine.length,
          admMoney(live.reduce((s, o) => s + o.total, 0)),
          admMoney(live.filter(o => o.orderStatus !== "delivered")
            .reduce((s, o) => s + (o.due || 0), 0))];
      }));
    admExcelDownload("sheikmart-user-report-" + rangeLabel + ".xls", [
      { name: c.usersSheet,
        widths: [200, 120, 220, 170, 140, 80, 140, 100], rows }
    ]);
    toast(r.downloaded);
  };

  const downloadLogins = () => {
    const detailRows = [[c.admin, c.username, c.role, c.loginAt,
      c.lastActivity, c.logoutAt, c.duration, c.durationMin,
      c.status, c.ip, c.device]]
      .concat(rangeLogs.map(l => [l.name, l.username,
        a.roles[l.role] || l.role, admStamp(l.createdAt),
        admStamp(l.lastActivityAt), admStamp(l.logoutAt),
        admDurationText(admSessionMs(l), r),
        Math.round(admSessionMs(l) / 60000),
        admSessionStatus(l, r), l.ip || "", l.device || ""]));
    /* One summary row per admin user (plus anyone in the history
       who is no longer in the admin list). */
    const summaryFor = (name, username, role, lastLoginAt) => {
      const mine = rangeLogs.filter(l => l.username === username);
      const totalMs = mine.reduce((s, l) => s + admSessionMs(l), 0);
      const latest = (logs || []).find(l => l.username === username);
      return [name, username, a.roles[role] || role, mine.length,
        admDurationText(totalMs, r), Math.round(totalMs / 60000),
        admStamp(lastLoginAt || (latest && latest.createdAt)),
        latest ? admSessionStatus(latest, r) : "—"];
    };
    const summaryRows = [[c.admin, c.username, c.role, c.logins,
      c.totalTime, c.totalMin, c.lastLogin, c.currentStatus]]
      .concat(adminList.map(u =>
        summaryFor(u.name, u.user, u.role, u.lastLoginAt)));
    const known = {};
    adminList.forEach(u => { known[u.user] = true; });
    const extra = {};
    rangeLogs.forEach(l => { if (!known[l.username]) extra[l.username] = l; });
    Object.values(extra).forEach(l =>
      summaryRows.push(summaryFor(l.name, l.username, l.role, null)));
    admExcelDownload("sheikmart-admin-login-report-" + rangeLabel + ".xls", [
      { name: c.loginsSheet, widths: [170, 120, 110, 130, 130, 130, 130, 120, 190, 110, 300], rows: detailRows },
      { name: c.adminSummary, widths: [170, 120, 110, 110, 150, 110, 140, 190], rows: summaryRows }
    ]);
    toast(r.downloaded);
  };

  const stat = (value, label) => html`
    <div><b>${value}</b><span>${label}</span></div>`;
  const downloadBtn = (onClick, disabled) => html`
    <button className="adm-btn primary" onClick=${onClick} disabled=${!!disabled}>
      <${AdmIcon} name="download" size=${17} /> ${r.download}</button>`;

  return html`
  <div>
    <section className="adm-card adm-report-range">
      <h3>${r.rangeH}</h3>
      <p className="adm-card-sub">${r.rangeSub}</p>
      <div className="adm-filters">
        ${Object.keys(r.presets).map(p => html`
          <button key=${p} className=${preset === p ? "on" : ""}
            onClick=${() => applyPreset(p)}>${r.presets[p]}</button>`)}
      </div>
      <div className="adm-field-grid">
        <div className="field"><label>${r.from}</label>
          <input type="date" value=${from} max=${today}
            onInput=${e => { setFrom(e.target.value); setPreset("custom"); }} /></div>
        <div className="field"><label>${r.to}</label>
          <input type="date" value=${to} max=${today}
            onInput=${e => { setTo(e.target.value); setPreset("custom"); }} /></div>
      </div>
    </section>

    <div className="adm-grid2">
      <section className="adm-card">
        <h3><${AdmIcon} name="chart" size=${18} /> ${r.salesH}</h3>
        <p className="adm-card-sub">${r.salesSub}</p>
        <div className="adm-report-stats">
          ${stat(String(liveOrders.length), r.ordersInRange)}
          ${stat(taka(salesTotal), r.salesInRange)}
        </div>
        ${downloadBtn(downloadSales)}
        ${rangeOrders.length === 0 && html`<p className="adm-note">${r.noData}</p>`}
      </section>

      <section className="adm-card">
        <h3><${AdmIcon} name="products" size=${18} /> ${r.productH}</h3>
        <p className="adm-card-sub">${r.productSub}</p>
        <div className="adm-report-stats">
          ${stat(String(PRODUCTS.length), r.productsTotal)}
          ${stat(String(stockUnits), r.unitsInStock)}
          ${stat(taka(stockValue), r.stockValue)}
        </div>
        ${downloadBtn(downloadProducts)}
      </section>

      ${canSensitive && html`
      <section className="adm-card">
        <h3><${AdmIcon} name="users" size=${18} /> ${r.userH}</h3>
        <p className="adm-card-sub">${r.userSub}</p>
        <div className="adm-report-stats">
          ${stat(String(rangeUsers.length), r.newUsers)}
          ${stat(String(Object.keys(accounts).length), r.totalUsers)}
        </div>
        ${downloadBtn(downloadUsers)}
        ${rangeUsers.length === 0 && html`<p className="adm-note">${r.noData}</p>`}
      </section>`}

      ${canSensitive && html`
      <section className="adm-card">
        <h3><${AdmIcon} name="adminUsers" size=${18} /> ${r.loginH}</h3>
        <p className="adm-card-sub">${r.loginSub}</p>
        <div className="adm-report-stats">
          ${stat(logs === null ? "…" : String(rangeLogs.length), r.loginsInRange)}
          ${stat(String(adminList.length), r.adminUsersCount)}
        </div>
        ${downloadBtn(downloadLogins, logs === null)}
        ${logError && html`<p className="form-error" role="alert">${r.loadFailed}${logError}</p>`}
        ${logs !== null && rangeLogs.length === 0 &&
          html`<p className="adm-note">${r.noData}</p>`}
        <p className="adm-note">${r.loginNote}</p>
        ${logs !== null && logs.length > 0 && html`
        <div className="adm-report-sessions">
          <h4>${r.recentSessions}</h4>
          ${logs.slice(0, 8).map((l, i) => html`
            <div className="adm-row" key=${i}>
              <div className="grow">
                <b>${l.name} <span className="adm-dim">(${l.username})</span></b>
                <span>${admDate(l.createdAt, lang)} · ${admDurationText(admSessionMs(l), r)}</span>
              </div>
              <span className=${"status-pill " + (admSessionActive(l) ? "verified"
                : l.logoutReason === "idle" ? "pending" : "neutral")}>
                ${admSessionStatus(l, r)}</span>
            </div>`)}
        </div>`}
      </section>`}
    </div>
  </div>`;
}

/* ---------------- site edit ----------------
   The whole storefront A to Z: every text in English and বাংলা
   (header, hero, collection, authenticity, services, sale page,
   footer & contact), the logo and the serial checker list.
   Saved texts override strings.js on load (store.js); in the
   PHP/MySQL phase they are rows of the `site_settings` table. */
const SITE_FIELD_GROUPS = [
  { tab: "general", fields: [
    ["brandA", "Shop name — first part", "input"],
    ["brandB", "Shop name — highlighted part", "input"],
    ["top", "Top bar — left", "input"],
    ["topR", "Top bar — right", "input"],
    ["navProducts", "Navbar — Products link", "input"],
    ["navSale", "Navbar — Sale link", "input"],
    ["bag", "Navbar — Bag button", "input"],
    ["search", "Search label", "input"],
    ["searchPh", "Search placeholder", "input"],
    ["add", "Add to bag button", "input"],
    ["view", "View button", "input"],
    ["inStock", "In stock badge", "input"],
    ["hot", "Hot badge", "input"],
    ["best", "Best seller badge", "input"],
    ["newArrival", "New arrival badge", "input"],
    ["modalNote", "Product window note", "textarea"]
  ], navLabels: true },
  { tab: "hero", fields: [
    ["kicker", "Hero kicker", "input"],
    ["h1a", "Headline — line 1 start", "input"],
    ["h1b", "Headline — line 1 highlighted", "input"],
    ["h1c", "Headline — line 2 start", "input"],
    ["h1d", "Headline — line 2 highlighted", "input"],
    ["heroCopy", "Hero paragraph", "textarea"],
    ["explore", "Hero button 1", "input"],
    ["verify", "Hero button 2", "input"],
    ["featured", "Orbit label", "input"],
    ["dragHint", "Drag hint", "input"]
  ], stats: true, marquee: true },
  { tab: "collection", fields: [
    ["colKicker", "Collection kicker", "input"],
    ["colH1", "Collection heading", "input"],
    ["colH2", "Collection heading — highlighted", "input"],
    ["colSub", "Collection paragraph", "textarea"],
    ["more", "Category — More link", "input"],
    ["moreCategories", "More categories button", "input"],
    ["productsH1", "Products page heading", "input"],
    ["productsH2", "Products page heading — highlighted", "input"],
    ["productsSub", "Products page paragraph", "textarea"],
    ["noResults", "Empty category text", "input"]
  ], allCatLabel: true },
  { tab: "authenticity", fields: [
    ["authKicker", "Authenticity kicker", "input"],
    ["authH1", "Authenticity heading", "input"],
    ["authH2", "Authenticity heading — highlighted", "input"],
    ["authSub", "Authenticity paragraph", "textarea"],
    ["checkerH", "Serial checker heading", "input"],
    ["checkerP", "Serial checker paragraph", "textarea"],
    ["checkerBtn", "Verify button", "input"]
  ], steps: true },
  { tab: "services", fields: [
    ["svcKicker", "Services kicker", "input"],
    ["svcH1", "Services heading", "input"],
    ["svcH2", "Services heading — highlighted", "input"]
  ], services: true },
  { tab: "salePage", fields: [
    ["saleH1", "Sale page heading", "input"],
    ["saleH2", "Sale page heading — highlighted", "input"],
    ["saleSub", "Sale page paragraph", "textarea"],
    ["saleOffersH", "Offers heading", "input"],
    ["saleCta", "Sale bar button", "input"],
    ["saleEmpty", "No sale text", "textarea"],
    ["saleAll", "Browse collection link", "input"]
  ] },
  { tab: "footer", fields: [
    ["footTag", "Footer tagline", "textarea"],
    ["footVisit", "Address heading", "input"],
    ["footAddr", "Shop address", "textarea"],
    ["footContact", "Contact heading", "input"],
    ["footPhone", "Phone number", "input"],
    ["footEmail", "Email", "input"],
    ["footHours", "Opening hours", "input"],
    ["footLinks", "Links heading", "input"],
    ["rights", "Copyright line", "input"],
    ["madeNote", "Footer small note", "input"]
  ] }
];

function AdmSiteEdit({ A }) {
  const { a, toast, bump } = A;
  const [tab, setTab] = useState("general");
  /* form state mirrors STR (which already carries saved overrides) */
  const [form, setForm] = useState(() => {
    const copy = {};
    ["en", "bn"].forEach(lang => {
      copy[lang] = {};
      SITE_FIELD_GROUPS.forEach(g => g.fields.forEach(([key]) => {
        copy[lang][key] = STR[lang][key] || "";
      }));
      copy[lang].nav = (STR[lang].nav || []).slice();
      copy[lang].stats = (STR[lang].stats || []).map(r => r.slice());
      copy[lang].marquee = (STR[lang].marquee || []).join("\n");
      copy[lang].steps = (STR[lang].steps || []).map(r => r.slice());
      copy[lang].services = (STR[lang].services || []).map(r => r.slice());
      copy[lang].catsAll = (STR[lang].cats && STR[lang].cats.all) || "";
    });
    return copy;
  });
  const [serialRows, setSerialRows] = useState(() =>
    Object.keys(SAMPLE_SERIALS).map(k => [k, SAMPLE_SERIALS[k]]));
  const [logoBusy, setLogoBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (lang, key, value) =>
    setForm(prev => ({ ...prev, [lang]: { ...prev[lang], [key]: value } }));
  const setPair = (lang, key, i, j, value) =>
    setForm(prev => ({
      ...prev,
      [lang]: { ...prev[lang],
        [key]: prev[lang][key].map((r, ix) => ix === i
          ? (Array.isArray(r) ? r.map((c, jx) => jx === j ? value : c) : value) : r) }
    }));

  const uploadLogo = async file => {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setError(a.photoTooBig); return; }
    setLogoBusy(true); setError("");
    try {
      const out = await compressImageFile(file,
        { maxDim: 512, targetKB: 70, keepAlpha: true });
      SITE_ASSETS.logo = out.dataUrl;
      SITE_ASSETS.logoFull = out.dataUrl;
      if (!persistAdminCatalog()) setError(a.storageFull);
      bump(); toast(a.logoSaved + " · " + formatBytes(out.compressedSize));
    } catch (e) { setError(a.compressFailed); }
    setLogoBusy(false);
  };
  const removeLogo = () => {
    SITE_ASSETS.logo = ""; SITE_ASSETS.logoFull = "";
    persistAdminCatalog(); bump(); toast(a.logoSaved);
  };

  const save = () => {
    const siteTexts = { en: {}, bn: {} };
    ["en", "bn"].forEach(lang => {
      SITE_FIELD_GROUPS.forEach(g => g.fields.forEach(([key]) => {
        const value = form[lang][key].trim();
        if (value) { siteTexts[lang][key] = value; STR[lang][key] = value; }
      }));
      siteTexts[lang].nav = form[lang].nav.map(v => v.trim()).filter(Boolean);
      STR[lang].nav = siteTexts[lang].nav;
      siteTexts[lang].stats = form[lang].stats.map(r => [r[0].trim(), r[1].trim()]);
      STR[lang].stats = siteTexts[lang].stats;
      siteTexts[lang].marquee = form[lang].marquee.split("\n")
        .map(v => v.trim()).filter(Boolean);
      STR[lang].marquee = siteTexts[lang].marquee;
      siteTexts[lang].steps = form[lang].steps.map(r => [r[0].trim(), r[1].trim()]);
      STR[lang].steps = siteTexts[lang].steps;
      siteTexts[lang].services = form[lang].services.map(r => [r[0].trim(), r[1].trim()]);
      STR[lang].services = siteTexts[lang].services;
      if (form[lang].catsAll.trim()) {
        siteTexts[lang].cats = { all: form[lang].catsAll.trim() };
        STR[lang].cats.all = form[lang].catsAll.trim();
      }
    });
    const keptSerials = {};
    serialRows.forEach(([serial, device]) => {
      if (serial.trim()) keptSerials[serial.trim().toUpperCase()] = device.trim();
    });
    /* Removed serials go to the trash for a day (live: MySQL
       serials_save does the same on the server). */
    Object.keys(SAMPLE_SERIALS).forEach(serial => {
      if (!(serial in keptSerials)) {
        addDemoTrash("serial", serial + " — " + SAMPLE_SERIALS[serial],
          { serial, device: SAMPLE_SERIALS[serial] });
      }
    });
    Object.keys(SAMPLE_SERIALS).forEach(k => delete SAMPLE_SERIALS[k]);
    Object.assign(SAMPLE_SERIALS, keptSerials);
    if (!persistAdminCatalog(siteTexts)) { setError(a.storageFull); return; }
    setError(""); bump(); toast(a.siteSaved);
  };

  const pairField = (key, label, kind) => html`
    <div className="adm-site-field" key=${key}>
      <span className="adm-site-label">${label}</span>
      <div className="adm-lang-pair">
        ${["en", "bn"].map(lang => html`
          <div className="field" key=${lang}>
            <label>${lang === "en" ? a.enWord : a.bnWord}</label>
            ${kind === "textarea"
              ? html`<textarea value=${form[lang][key]}
                  onInput=${e => set(lang, key, e.target.value)}></textarea>`
              : html`<input value=${form[lang][key]}
                  onInput=${e => set(lang, key, e.target.value)} />`}
          </div>`)}
      </div>
    </div>`;

  const pairRows = (key, title, count) => html`
    <div className="adm-site-field">
      <span className="adm-site-label">${title}</span>
      ${Array.from({ length: count }).map((_, i) => html`
        <div className="adm-lang-pair" key=${i} style=${{ marginBottom: "10px" }}>
          ${["en", "bn"].map(lang => html`
            <div className="adm-pair-row" key=${lang}>
              <input value=${(form[lang][key][i] || [])[0] || ""}
                aria-label=${title + " " + (i + 1) + " " + lang}
                onInput=${e => setPair(lang, key, i, 0, e.target.value)} />
              <textarea value=${(form[lang][key][i] || [])[1] || ""}
                aria-label=${title + " " + (i + 1) + " " + lang}
                onInput=${e => setPair(lang, key, i, 1, e.target.value)}></textarea>
            </div>`)}
        </div>`)}
    </div>`;

  const group = SITE_FIELD_GROUPS.find(g => g.tab === tab);

  return html`
  <div>
    <p className="adm-note" style=${{ margin: "0 0 16px" }}>${a.siteNote}</p>
    <div className="adm-filters adm-site-tabs">
      ${Object.keys(a.siteTabs).map(k => html`
        <button key=${k} className=${tab === k ? "on" : ""}
          onClick=${() => setTab(k)}>${a.siteTabs[k]}</button>`)}
    </div>

    ${tab === "general" && html`
    <section className="adm-card" style=${{ marginBottom: "18px" }}>
      <h3>${a.logoH}</h3>
      <p className="adm-card-sub">${a.logoSub}</p>
      <div className="adm-logo-row">
        <span className="adm-logo-preview"><${LogoMark} /></span>
        <label className="adm-btn small" style=${{ cursor: "pointer" }}>
          <${AdmIcon} name="upload" size=${16} /> ${logoBusy ? a.compressing : a.uploadLogo}
          <input type="file" accept="image/*" className="adm-file-hidden"
            onChange=${e => { uploadLogo(e.target.files[0]); e.target.value = ""; }} />
        </label>
        ${SITE_ASSETS.logo && html`
          <button className="adm-btn small" onClick=${removeLogo}>${a.removeLogo}</button>`}
      </div>
    </section>`}

    ${tab !== "serials" && group && html`
    <section className="adm-card">
      <h3>${a.siteTabs[tab]}</h3>
      <div style=${{ marginTop: "16px" }}>
        ${group.fields.map(([key, label, kind]) => pairField(key, label, kind))}
        ${group.navLabels && html`
          <div className="adm-site-field">
            <span className="adm-site-label">Navbar links (3)</span>
            <div className="adm-lang-pair">
              ${["en", "bn"].map(lang => html`
                <div className="adm-three-inputs" key=${lang}>
                  ${[0, 1, 2].map(i => html`
                    <input key=${i} value=${form[lang].nav[i] || ""}
                      aria-label=${"Nav " + (i + 1) + " " + lang}
                      onInput=${e => setPair(lang, "nav", i, 0, e.target.value)} />`)}
                </div>`)}
            </div>
          </div>`}
        ${group.stats && pairRows("stats", "Hero stats (value + label)", 3)}
        ${group.marquee && html`
          <div className="adm-site-field">
            <span className="adm-site-label">Scrolling strip (marquee)</span>
            <p className="field-hint">${a.marqueeHint}</p>
            <div className="adm-lang-pair">
              ${["en", "bn"].map(lang => html`
                <div className="field" key=${lang}>
                  <label>${lang === "en" ? a.enWord : a.bnWord}</label>
                  <textarea rows="6" value=${form[lang].marquee}
                    onInput=${e => set(lang, "marquee", e.target.value)}></textarea>
                </div>`)}
            </div>
          </div>`}
        ${group.allCatLabel && html`
          <div className="adm-site-field">
            <span className="adm-site-label">“All” category button</span>
            <div className="adm-lang-pair">
              ${["en", "bn"].map(lang => html`
                <div className="field" key=${lang}>
                  <label>${lang === "en" ? a.enWord : a.bnWord}</label>
                  <input value=${form[lang].catsAll}
                    onInput=${e => set(lang, "catsAll", e.target.value)} />
                </div>`)}
            </div>
          </div>`}
        ${group.steps && pairRows("steps", "Authenticity steps (title + text)", 3)}
        ${group.services && pairRows("services", "Services (title + text)", 4)}
      </div>
    </section>`}

    ${tab === "serials" && html`
    <section className="adm-card">
      <h3>${a.serialsH}</h3>
      <p className="adm-card-sub">${a.serialsSub}</p>
      ${serialRows.map((r, i) => html`
        <div className="adm-row-editor" key=${i}>
          <input value=${r[0]} placeholder="SM-2026-001" aria-label=${a.serialWord}
            onInput=${e => setSerialRows(prev =>
              prev.map((x, ix) => ix === i ? [e.target.value, x[1]] : x))} />
          <input value=${r[1]} placeholder=${a.serialDevice} aria-label=${a.serialDevice}
            onInput=${e => setSerialRows(prev =>
              prev.map((x, ix) => ix === i ? [x[0], e.target.value] : x))} />
          <button type="button" className="adm-btn small danger"
            onClick=${() => setSerialRows(prev => prev.filter((_, ix) => ix !== i))}>
            ${a.removeOffer}</button>
        </div>`)}
      <button type="button" className="adm-btn small"
        onClick=${() => setSerialRows(prev => prev.concat([["", ""]]))}>${a.addSerial}</button>
    </section>`}

    ${error && html`<p className="form-error" role="alert">${error}</p>`}
    <div className="adm-save-bar">
      <button className="adm-btn primary" onClick=${save}>${a.siteSave}</button>
      <${AdmDangerBtn} label=${a.siteReset} armedLabel=${a.sureReset}
        onConfirm=${() => { clearAdminCatalog(); toast(a.resetting);
          setTimeout(() => window.location.reload(), 500); }} />
    </div>
  </div>`;
}

/* ---------------- admin users ----------------
   Several people, each with their own name, username, password
   and role. Live mode: rows of the `admin_users` table with hashed
   passwords — a login created here works on every device. */
function AdmAdminUsers({ A }) {
  const { a, lang, toast, bump } = A;
  const me = currentAdmin();
  const live = smIsLive();
  const [list, setList] = useState(() => live ? [] : adminUsers());
  const [loginLogs, setLoginLogs] = useState(() =>
    live ? [] : demoAdminLoginLogs());
  const [form, setForm] = useState({ name: "", user: "", pass: "", role: "admin" });
  const [error, setError] = useState("");
  const [resetFor, setResetFor] = useState("");
  const [resetPass, setResetPass] = useState("");
  const persist = next => { saveAdminUsers(next); setList(next); bump(); };
  const activeSupers = l => l.filter(u => u.role === "super" && u.active).length;
  const refresh = async () => {
    try { setList(await smListAdminUsers()); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { if (live) refresh(); }, []);
  /* Latest session per admin (login time + how long it lasted),
     the same history the Admin login report exports. */
  useEffect(() => {
    if (!live) return;
    let dead = false;
    smAdminLoginLogs()
      .then(l => { if (!dead) setLoginLogs(l); })
      .catch(() => {});
    return () => { dead = true; };
  }, []);
  const lastSessionOf = username =>
    loginLogs.find(l => l.username === username) || null;

  const add = async () => {
    const name = form.name.trim(), user = form.user.trim();
    if (!name || !user || form.pass.length < 4) { setError(a.needAdminFields); return; }
    if (list.some(u => u.user.toLowerCase() === user.toLowerCase())) {
      setError(a.userTaken); return;
    }
    if (live) {
      try {
        await smFetch("admin_user_save", { body: {
          name, username: user, password: form.pass, role: form.role, is_active: 1
        } });
        await refresh();
      } catch (e) { setError(e.message); return; }
    } else {
      persist(list.concat([{
        id: "adm-" + Date.now().toString(36), name, user, pass: form.pass,
        role: form.role, active: true,
        createdAt: new Date().toISOString(), lastLoginAt: null
      }]));
    }
    setForm({ name: "", user: "", pass: "", role: "admin" });
    setError(""); toast(a.adminUserAdded);
  };
  const patch = async (u, changes) => {
    if (me && u.id === me.id && (changes.active === false || changes.role)) {
      toast(a.cannotDeleteSelf); return;
    }
    const next = list.map(x => x.id === u.id ? { ...x, ...changes } : x);
    if (activeSupers(next) < 1) { toast(a.cannotDeleteLastSuper); return; }
    if (live) {
      const target = next.find(x => x.id === u.id);
      try {
        await smFetch("admin_user_save", { body: {
          id: u.id, name: target.name, username: target.user,
          role: target.role, is_active: target.active ? 1 : 0
        } });
        await refresh();
      } catch (e) { toast(e.message); return; }
    } else {
      persist(next);
    }
    toast(a.adminUserSaved);
  };
  const remove = async u => {
    if (me && u.id === me.id) { toast(a.cannotDeleteSelf); return; }
    const next = list.filter(x => x.id !== u.id);
    if (activeSupers(next) < 1) { toast(a.cannotDeleteLastSuper); return; }
    if (live) {
      try {
        await smFetch("admin_user_delete", { body: { id: u.id } });
        await refresh();
      } catch (e) { toast(e.message); return; }
    } else {
      addDemoTrash("admin_user", u.name + " (" + u.user + ")", u);
      persist(next);
    }
    toast(a.adminUserDeleted);
  };
  const doResetPass = async u => {
    if (resetPass.length < 4) { setError(a.passShort); return; }
    if (live) {
      try {
        await smFetch("admin_user_save", { body: {
          id: u.id, name: u.name, username: u.user, role: u.role,
          is_active: u.active ? 1 : 0, password: resetPass
        } });
        await refresh();
      } catch (e) { setError(e.message); return; }
    } else {
      persist(list.map(x => x.id === u.id ? { ...x, pass: resetPass } : x));
    }
    setResetFor(""); setResetPass(""); setError(""); toast(a.adminUserSaved);
  };

  return html`
  <div>
    <section className="adm-card">
      <h3>${a.addAdminUser}</h3>
      <p className="adm-card-sub">${a.adminUsersSub}</p>
      <div className="adm-field-grid">
        <div className="field"><label>${a.fFullName} *</label>
          <input value=${form.name} placeholder="e.g. Rahim Uddin"
            onInput=${e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="field"><label>${a.username} *</label>
          <input value=${form.user} autoComplete="off" placeholder="e.g. rahim"
            onInput=${e => setForm({ ...form, user: e.target.value })} /></div>
        <div className="field"><label>${a.password} *</label>
          <input type="password" value=${form.pass} autoComplete="new-password"
            onInput=${e => setForm({ ...form, pass: e.target.value })} /></div>
        <div className="field"><label>${a.fRole}</label>
          <select value=${form.role} onChange=${e => setForm({ ...form, role: e.target.value })}>
            <option value="super">${a.roles.super} — ${a.roleDesc.super}</option>
            <option value="admin">${a.roles.admin} — ${a.roleDesc.admin}</option>
            <option value="editor">${a.roles.editor} — ${a.roleDesc.editor}</option>
          </select></div>
      </div>
      ${error && html`<p className="form-error" role="alert">${error}</p>`}
      <button className="adm-btn primary" onClick=${add}>${a.addAdminUser}</button>
    </section>

    <div className="adm-list" style=${{ marginTop: "18px" }}>
      ${list.map(u => html`
      <article className="adm-card" key=${u.id}>
        <div className="adm-prod-row">
          <span className="adm-avatar" aria-hidden="true">${initialsOf(u.name)}</span>
          <div className="adm-prod-meta">
            <b>${u.name}
              ${me && u.id === me.id && html`<span className="adm-tag sale">${a.youWord}</span>`}
              <span className=${"adm-tag" + (u.active ? " sale" : " hidden-tag")}>
                ${u.active ? a.activeWord : a.inactiveWord}</span>
            </b>
            <span>${a.username}: <b style=${{ display: "inline" }}>${u.user}</b>
              · ${a.roles[u.role] || u.role}
              · ${a.lastLogin}: ${u.lastLoginAt ? admDate(u.lastLoginAt, lang) : a.neverWord}</span>
            ${(() => {
              const s = lastSessionOf(u.user);
              return s ? html`<span>${a.rep.lastSession}:
                ${admDate(s.createdAt, lang)} ·
                ${admDurationText(admSessionMs(s), a.rep)} ·
                ${admSessionStatus(s, a.rep)}</span>` : "";
            })()}
          </div>
          <div className="adm-row-actions">
            <select className="adm-role-select" value=${u.role} aria-label=${a.fRole}
              onChange=${e => patch(u, { role: e.target.value })}>
              <option value="super">${a.roles.super}</option>
              <option value="admin">${a.roles.admin}</option>
              <option value="editor">${a.roles.editor}</option>
            </select>
            <button className="adm-btn small"
              onClick=${() => { setResetFor(resetFor === u.id ? "" : u.id); setResetPass(""); }}>
              ${a.resetPass}</button>
            <button className="adm-btn small" onClick=${() => patch(u, { active: !u.active })}>
              ${u.active ? a.deactivate : a.activate}</button>
            <${AdmDangerBtn} small label=${a.deleteOrder} armedLabel=${a.sureDelete}
              onConfirm=${() => remove(u)} />
          </div>
        </div>
        ${resetFor === u.id && html`
          <div className="adm-inline-box">
            <div className="field" style=${{ maxWidth: "340px" }}>
              <label>${a.newPassFor} — ${u.name}</label>
              <input type="password" value=${resetPass} autoComplete="new-password"
                onInput=${e => setResetPass(e.target.value)} />
            </div>
            <div className="adm-actions" style=${{ marginTop: "2px" }}>
              <button className="adm-btn small primary" onClick=${() => doResetPass(u)}>
                ${a.saveLogin}</button>
              <button className="adm-btn small" onClick=${() => setResetFor("")}>${a.cancel}</button>
            </div>
          </div>`}
      </article>`)}
    </div>
  </div>`;
}



/* ---------------- trash (1-day recycle bin) ----------------
   Everything deleted in the panel waits here at most 24 hours.
   Live mode: the trash_items table in MySQL (photo files stay on
   the server until expiry, then are deleted with the row).
   Demo mode: the same rule in this browser. Restore brings the
   item back; Delete forever / Empty trash purge it now. */
function AdmTrash({ A }) {
  const { a, lang, toast, bump, refreshAdminData, onTrashRestoreDemo } = A;
  const live = smIsLive();
  const [items, setItems] = useState(() => live ? [] : demoTrashList());
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const refresh = async () => {
    if (!live) { setItems(demoTrashList()); return; }
    try { setItems(await smTrashList()); setError(""); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { refresh(); }, []);
  const leftText = item => {
    const expires = live
      ? new Date(String(item.expires_at).replace(" ", "T")).getTime()
      : item.expiresAt;
    const ms = Math.max(0, expires - Date.now());
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return (h > 0 ? h + "h " : "") + m + "m " + a.trashLeft;
  };
  const afterChange = async () => {
    await refresh();
    if (live) {
      /* Restored products/categories/serials rejoin the catalogue;
         orders/customers reload into the panel lists. */
      try { await smLoadAdminCatalog(); } catch (e) {}
      if (refreshAdminData) refreshAdminData();
    }
    bump();
  };
  const restore = async item => {
    setBusyId(String(item.id));
    try {
      if (live) {
        await smTrashRestore(item.id);
      } else {
        const p = item.payload || {};
        if (item.type === "product") {
          if (!PRODUCTS.some(x => x.id === p.id)) PRODUCTS.push(p);
        } else if (item.type === "category") {
          if (!CATEGORIES.some(x => x.id === p.id)) CATEGORIES.push(p);
          syncCats();
        } else if (item.type === "admin_user") {
          const list = adminUsers();
          if (!list.some(x => x.user === p.user)) saveAdminUsers(list.concat([p]));
        } else if (item.type === "serial") {
          SAMPLE_SERIALS[p.serial] = p.device;
        } else if (onTrashRestoreDemo) {
          onTrashRestoreDemo(item.type, p); /* order / customer */
        }
        removeDemoTrash(item.id);
        persistAdminCatalog();
      }
      toast(a.trashRestored);
      await afterChange();
    } catch (e) { toast(e.message); }
    setBusyId("");
  };
  const purge = async item => {
    setBusyId(String(item.id));
    try {
      if (live) await smTrashPurge(item.id);
      else removeDemoTrash(item.id);
      toast(a.trashPurged);
      await refresh(); bump();
    } catch (e) { toast(e.message); }
    setBusyId("");
  };
  const emptyAll = async () => {
    try {
      if (live) await smTrashEmpty();
      else clearDemoTrash();
      toast(a.trashEmptied);
      await refresh(); bump();
    } catch (e) { toast(e.message); }
  };
  const typeOf = item => live ? item.item_type : item.type;
  const deletedAtOf = item => live
    ? admDate(String(item.deleted_at).replace(" ", "T"), lang)
    : admDate(new Date(item.deletedAt).toISOString(), lang);
  return html`
  <div>
    <div className="adm-sec-head">
      <div className="grow"><h3>${a.nav.trash} (${items.length})</h3><p>${a.trashSub}</p></div>
      ${items.length > 0 && html`
      <${AdmDangerBtn} label=${a.trashEmptyAll} armedLabel=${a.trashSureEmpty}
        onConfirm=${emptyAll} />`}
    </div>
    ${error && html`<p className="form-error" role="alert">${error}</p>`}
    ${items.length === 0
      ? html`<section className="adm-card"><div className="adm-empty">
          <b>${a.trashEmpty}</b>${a.trashEmptyP}</div></section>`
      : html`<div className="adm-list">
      ${items.map(item => html`
      <article className="adm-card" key=${item.id}>
        <div className="adm-prod-row">
          <span className="adm-avatar" aria-hidden="true">
            <${AdmIcon} name="trash" size=${20} /></span>
          <div className="adm-prod-meta">
            <b>${item.label}
              <span className="adm-tag hidden-tag">${a.trashTypes[typeOf(item)] || typeOf(item)}</span>
            </b>
            <span>${a.trashDeletedAt}: ${deletedAtOf(item)}
              ${live && item.deleted_by ? " · " + a.trashDeletedBy + " " + item.deleted_by : ""}
              · <b style=${{ display: "inline" }}>${leftText(item)}</b></span>
          </div>
          <div className="adm-row-actions">
            <button className="adm-btn small primary" disabled=${busyId === String(item.id)}
              onClick=${() => restore(item)}>
              <${AdmIcon} name="restore" size=${15} /> ${a.trashRestore}</button>
            <${AdmDangerBtn} small label=${a.trashPurge} armedLabel=${a.trashSurePurge}
              onConfirm=${() => purge(item)} />
          </div>
        </div>
      </article>`)}
    </div>`}
  </div>`;
}

/* ---------------- database & PHP backend ----------------
   The MySQL schema + PHP API ship inside the site files
   (assets/backend/). This card shows whether the database is
   connected (live mode = every edit/account/order is in MySQL),
   offers the SQL file + setup guide, and — when this browser
   still holds edits from before the database was connected —
   uploads them into the database. */
function AdmDatabaseCard({ A }) {
  const { a, toast, bump, refreshAdminData } = A;
  const live = smIsLive();
  const [status, setStatus] = useState(live ? a.dbOk : "");
  const [checking, setChecking] = useState(false);
  const [backup, setBackup] = useState(() => SM_API.localBackup);
  const [importing, setImporting] = useState(false);
  const doImport = async () => {
    setImporting(true);
    try {
      await smImportLocalBackup();
      setBackup(null);
      bump();
      if (refreshAdminData) refreshAdminData();
      toast(a.importDone);
    } catch (e) {
      toast(a.importFailed + e.message);
    }
    setImporting(false);
  };
  const dismissBackup = () => {
    /* Discarded for good — and nothing is written back to this
       browser; the database stays the only copy. */
    smClearLocalBackupKeys();
    setBackup(null);
    bump();
  };
  const tables = ["admin_users", "categories", "products", "product_images",
    "product_specs", "product_finishes", "product_variants", "customers",
    "orders", "order_items", "site_settings", "serials", "trash_items",
    "admin_login_logs", "mail_logs", "customer_otp_sends"];
  const check = async () => {
    setChecking(true); setStatus("");
    try {
      const res = await fetch("assets/backend/api.php?action=health",
        { headers: { "Accept": "application/json" } });
      const data = await res.json().catch(() => null);
      setStatus(data && data.ok ? a.dbOk : a.dbNotYet);
    } catch (e) {
      setStatus(a.dbNotYet);
    }
    setChecking(false);
  };
  return html`
  <section className="adm-card" style=${{ marginTop: "18px" }}>
    <h3><${AdmIcon} name="database" size=${18} /> ${a.dbH}</h3>
    <p className="adm-card-sub">${a.dbSub}</p>
    <div className="adm-actions" style=${{ marginTop: "2px" }}>
      <a className="adm-btn primary" href="assets/backend/sheikmart_database.sql"
        download="sheikmart_database.sql" style=${{ textDecoration: "none" }}>
        ${a.dbDownloadSql}</a>
      <a className="adm-btn" href="assets/backend/README.md" target="_blank" rel="noreferrer"
        style=${{ textDecoration: "none" }}>${a.dbReadme}</a>
      <button className="adm-btn" onClick=${check} disabled=${checking}>
        ${checking ? a.dbChecking : a.dbHealth}</button>
    </div>
    ${status && html`<p className="adm-note" role="status">${status}</p>`}
    ${live && backup && html`
    <div className="adm-inline-box" style=${{ marginTop: "14px" }}>
      <h3 style=${{ margin: "0 0 6px" }}>${a.importH}</h3>
      <p className="adm-card-sub">${a.importP}</p>
      <div className="adm-actions">
        <button className="adm-btn primary" onClick=${doImport} disabled=${importing}>
          ${importing ? a.importing : a.importBtn}</button>
        <button className="adm-btn" onClick=${dismissBackup} disabled=${importing}>
          ${a.importDismiss}</button>
      </div>
    </div>`}
    <p className="adm-note" style=${{ marginTop: "14px" }}><b>${a.dbTables}:</b></p>
    <div className="adm-table-chips">
      ${tables.map(tname => html`<code key=${tname}>${tname}</code>`)}
    </div>
    <p className="adm-note">assets/backend/config.php · assets/backend/api.php ·
      assets/backend/uploads/products/ (compressed photos)</p>
  </section>`;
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
  const saveLogin = async () => {
    if (!login.user.trim()) { setError(a.userEmpty); return; }
    if (login.next.length < 4) { setError(a.passShort); return; }
    if (login.next !== login.confirm) { setError(a.passMismatch); return; }
    if (smIsLive()) {
      /* The current password is verified against the database. */
      try {
        const data = await smFetch("change_password", { body: {
          username: login.user.trim(),
          current_password: login.current, new_password: login.next
        } });
        if (data.user) SM_API.adminUser = data.user;
      } catch (e) { setError(e.message); return; }
    } else {
      if (login.current !== cred.pass) { setError(a.wrongCurrent); return; }
      saveAdminCred({ user: login.user.trim(), pass: login.next });
      setAdminSession(true);
    }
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

    <${AdmDatabaseCard} A=${A} />

    ${!smIsDemo() ? html`
    <p className="adm-note" style=${{ marginTop: "18px" }}>${a.dbLiveNote}</p>`
    : html`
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
    </section>`}
  </div>`;
}

/* ---------------- panel shell ----------------
   Sidebar on desktop with every section; on phones a bottom bar
   (Dashboard, Orders, Products, Site Edit, More) and the More
   button opens a menu drawer with the full list. Product and
   category add/edit are separate pages with their own address
   (#admin/products/new, #admin/products/edit/<id>,
   #admin/categories/new, …) so Back returns to the list. */
const ADM_SECTIONS = ["dashboard", "orders", "reports", "products",
                      "categories", "sale", "site", "users", "mail",
                      "adminUsers", "trash", "settings"];
function admRouteFromHash() {
  const hash = window.location.hash || "";
  const m = hash.match(/^#admin\/(products|categories)\/(new|edit\/(.+))$/);
  if (m) {
    return m[1] === "products"
      ? { section: "productEdit", id: m[2] === "new" ? "new" : decodeURIComponent(m[3]) }
      : { section: "categoryEdit", id: m[2] === "new" ? "new" : decodeURIComponent(m[3]) };
  }
  const plain = hash.match(/^#admin\/([a-zA-Z]+)$/);
  if (plain && ADM_SECTIONS.includes(plain[1])) return { section: plain[1], id: null };
  return { section: "dashboard", id: null };
}
function admPushHash(hash) {
  try { window.history.pushState(null, "", hash); }
  catch (e) { window.location.hash = hash; }
}

function AdminPanel({ t, lang, setLang, theme, toggleTheme, orders, accounts,
                      onUpdateOrder, onDeleteOrder, onDeleteUser, onResetDemo,
                      onAdminAuthChange, onTrashRestoreDemo,
                      refreshAdminData, onExit }) {
  const a = ADM_STR[lang];
  const [authed, setAuthed] = useState(() => adminLoggedIn());
  const [idleNotice, setIdleNotice] = useState(false);
  const [route, setRoute] = useState(() => admRouteFromHash());
  const [drawer, setDrawer] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [, setTick] = useState(0);
  const toast = msg => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  };
  const section = adminCan(route.section) ? route.section : "dashboard";
  const go = next => {
    setDrawer(false);
    setRoute({ section: next, id: null });
    admPushHash(next === "dashboard" ? "#admin" : "#admin/" + next);
    window.scrollTo(0, 0);
  };
  const openProduct = id => {
    setRoute({ section: "productEdit", id });
    admPushHash(id === "new" ? "#admin/products/new"
      : "#admin/products/edit/" + encodeURIComponent(id));
    window.scrollTo(0, 0);
  };
  const openCategory = id => {
    setRoute({ section: "categoryEdit", id });
    admPushHash(id === "new" ? "#admin/categories/new"
      : "#admin/categories/edit/" + encodeURIComponent(id));
    window.scrollTo(0, 0);
  };
  /* Browser Back / Forward inside the panel. */
  useEffect(() => {
    const sync = () => {
      if (/^#admin/.test(window.location.hash) ||
          /\/admin\/?$/.test(window.location.pathname)) {
        setRoute(admRouteFromHash());
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  /* Boot may finish after the panel opens (loading cap): pick up
     a restored admin session, or the demo session, when it does. */
  useEffect(() => {
    const onBoot = () => { if (adminLoggedIn()) setAuthed(true); };
    window.addEventListener("sm-boot-updated", onBoot);
    return () => window.removeEventListener("sm-boot-updated", onBoot);
  }, []);
  /* A database save that failed must never look like it worked. */
  useEffect(() => {
    const onSyncError = e => toast(a.syncFailed + (e.detail || ""));
    window.addEventListener("sm-sync-error", onSyncError);
    return () => window.removeEventListener("sm-sync-error", onSyncError);
  }, [lang]);
  const pendingCount = orders.filter(o =>
    o.paymentStatus === "pending" && o.orderStatus !== "cancelled").length;
  const A = { a, t, lang, orders, accounts, go, toast,
              onUpdateOrder, onDeleteOrder, onDeleteUser, onResetDemo,
              onTrashRestoreDemo, refreshAdminData,
              bump: () => setTick(x => x + 1) };
  const me = currentAdmin();
  const visibleSections = ADM_SECTIONS.filter(adminCan);
  const logout = async () => {
    await setAdminSession(false);
    setDrawer(false);
    setIdleNotice(false);
    setAuthed(false);
    if (onAdminAuthChange) onAdminAuthChange();
  };
  /* Idle auto-logout: 15 minutes with no activity (mouse, keys,
     touch, scroll) ends the session — with a warning toast one
     minute before. While the admin IS active, a heartbeat about
     once a minute keeps the login-history row's last-activity
     (and the server-side idle check in api.php) truthful, so
     session durations in the Admin login report are real. */
  useEffect(() => {
    if (!authed) return;
    const IDLE_MS = 15 * 60 * 1000;
    let lastActivity = Date.now();
    let lastBeat = 0;
    let warned = false;
    let gone = false;
    const mark = () => { lastActivity = Date.now(); warned = false; };
    const events = ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"];
    events.forEach(ev =>
      window.addEventListener(ev, mark, { passive: true }));
    const idleLogout = async () => {
      if (gone) return;
      gone = true;
      await setAdminSession(false, null, "idle");
      setDrawer(false);
      setIdleNotice(true);
      setAuthed(false);
      if (onAdminAuthChange) onAdminAuthChange();
    };
    const id = setInterval(() => {
      const now = Date.now();
      const idleFor = now - lastActivity;
      if (idleFor >= IDLE_MS) { idleLogout(); return; }
      if (idleFor >= IDLE_MS - 60000 && !warned) {
        warned = true;
        toast(a.idleWarn);
      }
      if (now - lastActivity < 70000 && now - lastBeat >= 55000) {
        lastBeat = now;
        if (smIsLive()) {
          smFetch("admin_heartbeat", { body: {} }).catch(e => {
            /* Server session already expired (idle) — follow it. */
            if (e && e.status === 401) idleLogout();
          });
        } else {
          touchDemoAdminLogin();
        }
      }
    }, 15000);
    return () => {
      clearInterval(id);
      events.forEach(ev => window.removeEventListener(ev, mark));
    };
  }, [authed, lang]);

  if (!authed) return html`
    <${AdminLogin} a=${a} lang=${lang} setLang=${setLang} theme=${theme}
      toggleTheme=${toggleTheme} idleNotice=${idleNotice}
      onLogin=${() => { setIdleNotice(false); setAuthed(true);
                        if (onAdminAuthChange) onAdminAuthChange(); }}
      onExit=${onExit} />`;

  const navBtn = key => html`
    <button key=${key}
      className=${section === key || (key === "products" && section === "productEdit")
        || (key === "categories" && section === "categoryEdit") ? "on" : ""}
      onClick=${() => go(key)}
      aria-current=${section === key ? "page" : null}>
      <${AdmIcon} name=${key} />
      <span>${a.nav[key]}</span>
      ${key === "orders" && pendingCount > 0 && html`<span className="adm-count">${pendingCount}</span>`}
    </button>`;

  const title = section === "productEdit"
      ? (route.id === "new" ? a.addProductPage : a.editProductPage)
    : section === "categoryEdit"
      ? (route.id === "new" ? a.addCategoryPage : a.editCategoryPage)
    : a.nav[section];
  const mobileTabs = ["dashboard", "orders", "products",
    adminCan("site") ? "site" : "sale"].filter(adminCan);

  return html`
  <div className="adm-shell">
    <aside className="adm-side">
      <button type="button" className="adm-brand" onClick=${() => go("dashboard")}
        aria-label=${a.nav.dashboard} title=${a.nav.dashboard}>
        <${LogoMark} />
        <span><span className="adm-brand-word">${t.brandA}<b>${t.brandB}</b></span>
          <span className="adm-brand-sub">${a.panel}</span></span>
      </button>
      <nav className="adm-nav" aria-label=${a.panel}>
        ${visibleSections.map(navBtn)}
      </nav>
      <div className="adm-side-foot">
        <button onClick=${onExit}><${AdmIcon} name="store" /><span>${a.viewStore}</span></button>
        <button className="danger" onClick=${logout}>
          <${AdmIcon} name="logout" /><span>${a.logout}</span></button>
      </div>
    </aside>

    <main className="adm-main">
      <div className="adm-top">
        <button className="icon-btn adm-menu-btn" onClick=${() => setDrawer(true)}
          aria-label=${a.menuWord} title=${a.menuWord}>
          <${AdmIcon} name="menu" size=${19} /></button>
        <div className="adm-top-title"><h2>${title}</h2></div>
        <p className="adm-top-sub">${a.sub[section]}</p>
        <div className="adm-top-actions">
          <span className="adm-chip"><span className="acc-dot" aria-hidden="true"></span>
            ${me ? me.name + " · " + (a.roles[me.role] || me.role) : ""}</span>
          <button className="icon-btn theme-btn" onClick=${toggleTheme}
            aria-label=${theme === "dark" ? t.toLight : t.toDark} title=${theme === "dark" ? t.toLight : t.toDark}>
            <svg className="ic-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
            <svg className="ic-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          </button>
          <button className="icon-btn lang-btn" onClick=${() => setLang(lang === "en" ? "bn" : "en")}
            aria-label="Switch language">${lang === "en" ? "বাংলা" : "EN"}</button>
          <button className="icon-btn adm-top-store" onClick=${onExit} aria-label=${a.viewStore} title=${a.viewStore}>
            <${AdmIcon} name="store" size=${18} /></button>
          <button className="icon-btn adm-top-logout" onClick=${logout}
            aria-label=${a.logout} title=${a.logout}>
            <${AdmIcon} name="logout" size=${18} /></button>
        </div>
      </div>

      ${section === "dashboard" && html`<${AdmDashboard} A=${A} />`}
      ${section === "orders" && html`<${AdmOrders} A=${A} />`}
      ${section === "reports" && html`<${AdmReports} A=${A} />`}
      ${section === "products" && html`
        <${AdmProducts} A=${A} onAdd=${() => openProduct("new")}
          onEdit=${id => openProduct(id)} />`}
      ${section === "productEdit" && html`
        <${AdmProductEditPage} key=${route.id} A=${A}
          productId=${route.id === "new" ? null : route.id}
          onBack=${() => go("products")} />`}
      ${section === "categories" && html`
        <${AdmCategories} A=${A} onAdd=${() => openCategory("new")}
          onEdit=${id => openCategory(id)} />`}
      ${section === "categoryEdit" && html`
        <${AdmCategoryEditPage} key=${route.id} A=${A}
          categoryId=${route.id === "new" ? null : route.id}
          onBack=${() => go("categories")} />`}
      ${section === "sale" && html`<${AdmSale} A=${A} />`}
      ${section === "site" && html`<${AdmSiteEdit} A=${A} />`}
      ${section === "users" && html`<${AdmUsers} A=${A} />`}
      ${section === "mail" && html`<${AdmMail} A=${A} />`}
      ${section === "adminUsers" && html`<${AdmAdminUsers} A=${A} />`}
      ${section === "trash" && html`<${AdmTrash} A=${A} />`}
      ${section === "settings" && html`<${AdmSettings} A=${A} />`}
    </main>

    ${drawer && html`
    <div className="adm-drawer-wrap">
      <div className="adm-drawer-scrim" onClick=${() => setDrawer(false)}></div>
      <div className="adm-drawer" role="dialog" aria-label=${a.menuWord}>
        <div className="adm-brand">
          <button type="button" className="adm-brand-main" onClick=${() => go("dashboard")}
            aria-label=${a.nav.dashboard} title=${a.nav.dashboard}>
            <${LogoMark} />
            <span><span className="adm-brand-word">${t.brandA}<b>${t.brandB}</b></span>
              <span className="adm-brand-sub">${me ? me.name : a.panel}</span></span>
          </button>
          <button className="icon-btn adm-drawer-x" onClick=${() => setDrawer(false)}
            aria-label=${a.cancel}>✕</button>
        </div>
        <nav className="adm-nav" aria-label=${a.panel}>
          ${visibleSections.map(navBtn)}
        </nav>
        <div className="adm-side-foot">
          <button onClick=${() => { setDrawer(false); onExit(); }}>
            <${AdmIcon} name="store" /><span>${a.viewStore}</span></button>
          <button className="danger" onClick=${logout}>
            <${AdmIcon} name="logout" /><span>${a.logout}</span></button>
        </div>
      </div>
    </div>`}

    <nav className="adm-tabs" aria-label=${a.panel}>
      ${mobileTabs.map(key => html`
        <button key=${key}
          className=${section === key || (key === "products" && section === "productEdit") ? "on" : ""}
          onClick=${() => go(key)} aria-current=${section === key ? "page" : null}>
          <${AdmIcon} name=${key} size=${20} />
          <span>${a.nav[key].split(" ")[0]}</span>
          ${key === "orders" && pendingCount > 0 && html`<span className="adm-count">${pendingCount}</span>`}
        </button>`)}
      <button className=${drawer ? "on" : ""} onClick=${() => setDrawer(true)}>
        <${AdmIcon} name="menu" size=${20} />
        <span>${a.moreWord}</span>
      </button>
    </nav>
    ${toastMsg && html`<div className="adm-toast" role="status">✓ ${toastMsg}</div>`}
  </div>`;
}
