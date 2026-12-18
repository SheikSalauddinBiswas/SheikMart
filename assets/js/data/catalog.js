"use strict";
/* SheikMart — catalogue + payment config (sample data).
   Strings live in strings.js, demo store helpers in store.js.
   PHP phase: PRODUCTS / orders come from the API below. */
/* ============================================================
   SheikMart — React frontend (basic structure)
   Data below is local sample data. Later this layer will be
   replaced by fetch() calls to the PHP backend API, e.g.
     GET  /api/products        -> PRODUCTS
     GET  /api/verify/:serial  -> verifySerial()
   Account / payment / dashboard (demo store in App state for now;
   each api* function in App is one PHP endpoint — swap its body for
   fetch() and the UI stays exactly the same):
     POST /api/auth/register   { name, phone, email, password }
          -> apiRegister() (account pending; OTP emailed from the
          site's mail address, apiVerifyOtp() activates it)
     POST /api/auth/login      { phone, password }    -> apiLogin()
          (a pending account is sent to the OTP step)
     POST /api/auth/logout                            -> apiLogout()
     GET  /api/me                                     -> current user
     GET  /api/orders                                 -> dashboard orders
          (session phone; each order carries payment_status)
     POST /api/orders          { name, phone, address, items,
                                 payment: { type: "cod"|"full",
                                            channel, amount_now,
                                            trx_id, sender } }
                                                       -> apiPlaceOrder()
          (server creates the order with payment_status = "pending")
     POST /api/orders/:id/payment { trx_id, sender }  -> (re)submit TrxID
     Admin verifies the TrxID against the bKash / Nagad / bank
     statement and flips payment_status "pending" -> "verified";
     the dashboard then shows Verified instead of Payment Pending.
   Components stay the same; only the data source changes.
   ============================================================ */
/* ---------------- data (sample — PHP API later) ---------------- */
const PRODUCTS = [
  { id:"dji-mini-4-pro", index:"01", cat:"drone", name:"DJI Mini 4 Pro", brand:"DJI",
    img:"assets/img/products/drone.webp", alt:"DJI Mini 4 Pro drone hovering, propellers extended", fit:"contain",
    hue:"#ff8a1e", tag:"hot", bg:"linear-gradient(165deg,#ffffff,#eef0f2)", price:119999, discountPrice:111999, salePrice:104999, stock:3,
    chip:["4K / 100fps","Camera"], chipBn:["4K / 100fps","ক্যামেরা"],
    line:{en:"Under 249 grams, yet it sees in every direction. A flying cinema that folds into a jacket pocket.",
          bn:"২৪৯ গ্রামেরও কম ওজন, অথচ সবদিকে চোখ। জ্যাকেটের পকেটে ভাঁজ হয়ে যাওয়া উড়ন্ত সিনেমা।"},
    finishes:[["Arctic White","#e8eaec"]],
    variants:[["Standard",0],["Fly More Combo",35000],["Fly More + DJI RC 2",52000]],
    specs:[["Camera","4K/100fps HDR"],["Weight","< 249 g"],["Flight time","34 minutes"],["Sensing","Omnidirectional"]] },
  { id:"sony-a7c-ii", index:"02", cat:"camera", name:"Sony α7C II", brand:"Sony",
    img:"assets/img/products/camera.webp", alt:"Sony Alpha 7C II mirrorless camera with kit lens", fit:"contain",
    hue:"#ff5a2e", tag:"hot", bg:"linear-gradient(165deg,#ffffff,#eceff1)", price:289999, discountPrice:279999, stock:2,
    chip:["33.0 MP","Full-frame"], chipBn:["33.0 MP","ফুল-ফ্রেম"],
    line:{en:"A full-frame sensor in a body that disappears into your hand. AI autofocus that simply does not miss.",
          bn:"হাতে হারিয়ে যাওয়া বডিতে ফুল-ফ্রেম সেন্সর। AI অটোফোকাস — মিস করা যেন ভুলেই গেছে।"},
    finishes:[["Silver","#c9c9c7"],["Black","#26262a"]],
    variants:[["Body only",0],["28–60mm Kit",38000]],
    specs:[["Sensor","33MP full-frame"],["Video","4K 60p 10-bit"],["Stabilisation","7.0-stop IBIS"],["AF","AI subject tracking"]] },
  { id:"airpods-max", index:"03", cat:"audio", name:"AirPods Max", brand:"Apple",
    img:"assets/img/products/airpods-max.webp", alt:"AirPods Max over-ear headphones in silver", fit:"contain",
    hue:"#6db9f2", tag:"best", bg:"linear-gradient(165deg,#ffffff,#e9eef2)", price:74999, discountPrice:69999, salePrice:64999, stock:5,
    chip:["−28 dB","Silence"], chipBn:["−28 dB","নীরবতা"],
    line:{en:"Anodised aluminium, memory-foam canopy, and silence engineered to order.",
          bn:"অ্যানোডাইজড অ্যালুমিনিয়াম, মেমোরি-ফোম ক্যানোপি — নিখুঁতভাবে তৈরি নীরবতা।"},
    finishes:[["Silver","#e3e4e6"],["Space Grey","#59595c"],["Sky Blue","#a9c6de"]],
    variants:[["USB-C",0]],
    specs:[["Driver","40mm dynamic"],["ANC","Adaptive, 9 mics"],["Battery","Up to 20 hours"],["Audio","Spatial + Lossless"]] },
  { id:"watch-ultra", index:"04", cat:"wearable", name:"Apple Watch Ultra 2", brand:"Apple",
    img:"assets/img/products/watch.webp", alt:"Apple Watch Ultra with titanium case and Alpine Loop", fit:"cover",
    hue:"#7a5cff", tag:"new", bg:"#0b0b18", price:109999, discountPrice:101999, salePrice:94999, stock:4,
    chip:["3000 nits","Display"], chipBn:["3000 nits","ডিসপ্লে"],
    line:{en:"49mm of aerospace titanium. Built for the deep, the high, and everything between.",
          bn:"৪৯ মিমি অ্যারোস্পেস টাইটানিয়াম। গভীরে, উচ্চতায় — সবখানেই নির্ভরযোগ্য।"},
    finishes:[["Natural Titanium","#c9c2b4"],["Black Titanium","#2b2b2d"]],
    variants:[["Alpine Loop",0],["Ocean Band",0],["Trail Loop",0]],
    specs:[["Case","49mm Titanium"],["Display","3000-nit Retina"],["Battery","Up to 36 hours"],["Water","100m · EN13319"]] },
  { id:"macbook-air-m3", index:"05", cat:"creative", name:"MacBook Air 13″ M3", brand:"Apple",
    img:"assets/img/products/macbook.webp", alt:"MacBook Air with M3 chip open on a pedestal", fit:"cover",
    hue:"#4d7cff", tag:"best", bg:"#e9e4da", price:154999, discountPrice:147999, salePrice:139999, stock:2,
    chip:["1.24 kg","M3 chip"], chipBn:["1.24 kg","M3 চিপ"],
    line:{en:"1.24 kg of silence. M3 power for a full working day — and the evening after it.",
          bn:"মাত্র ১.২৪ কেজি নীরব শক্তি। M3 চিপে পুরো কর্মদিবস, তারপর সন্ধ্যাটাও।"},
    finishes:[["Midnight","#2e3641"],["Starlight","#e3d9c8"],["Silver","#dfe1e3"]],
    variants:[["16GB / 256GB",0],["16GB / 512GB",22000],["24GB / 512GB",42000]],
    specs:[["Chip","Apple M3 · 8-core"],["Display","13.6″ Liquid Retina"],["Battery","Up to 18 hours"],["Weight","1.24 kg"]] },
  { id:"ipad-pro-13", index:"06", cat:"creative", name:"iPad Pro 13″", brand:"Apple",
    img:"assets/img/products/ipad.webp", alt:"iPad Pro 13 inch shown from front and back", fit:"contain",
    hue:"#b06cff", tag:"new", bg:"linear-gradient(165deg,#ffffff,#eef0f4)", price:179999, discountPrice:171999, stock:2,
    chip:["5.1 mm","Thinnest ever"], chipBn:["5.1 mm","সবচেয়ে পাতলা"],
    line:{en:"5.1mm thin. An Ultra Retina XDR canvas that outshines most studio monitors.",
          bn:"মাত্র ৫.১ মিমি পাতলা। আল্ট্রা রেটিনা XDR ক্যানভাস, স্টুডিও মনিটরকেও হার মানায়।"},
    finishes:[["Space Black","#2e2e30"],["Silver","#e2e3e5"]],
    variants:[["256 GB",0],["512 GB",34000],["1 TB",78000]],
    specs:[["Display","13″ Ultra Retina XDR"],["Thickness","5.1 mm"],["Pencil","Apple Pencil Pro"],["Port","Thunderbolt / USB 4"]] },
];
/* Categories are admin-managed (Admin → Categories): add, rename
   (EN + বাংলা), reorder, hide or delete them and every product is
   filed under one category. CATEGORIES is the live list; CATS is
   the storefront filter order ("all" + active category ids) and is
   rebuilt by syncCats() in store.js whenever categories change.
   PHP/MySQL phase: rows of the `categories` table
   (assets/backend/sheikmart_database.sql). */
const CATEGORIES = [
  { id:"drone",    en:"Drone",     bn:"ড্রোন",     sort:1, active:true },
  { id:"camera",   en:"Camera",    bn:"ক্যামেরা",  sort:2, active:true },
  { id:"audio",    en:"Audio",     bn:"অডিও",     sort:3, active:true },
  { id:"wearable", en:"Wearables", bn:"ওয়্যারেবল", sort:4, active:true },
  { id:"creative", en:"Creative",  bn:"ক্রিয়েটিভ", sort:5, active:true },
];
const CATS = ["all","drone","camera","audio","wearable","creative"];

/* ---------------- sale: bar + its own page ----------------
   Prices come in three tiers (see pricedProduct in store.js):
   `price` is the regular price, `discountPrice` is what visitors
   normally pay (regular shown struck through), and `salePrice`
   is the extra drop that applies across the whole site while a
   sale is live. While a sale is running, the slim bar ABOVE the navbar
   replaces the normal top bar and cycles through `offers`;
   tapping it opens the SALE PAGE (#sale — a separate page, not a
   section of the home page), which lists the offers and every
   product carrying a `salePrice`. When no sale is running the
   normal top bar ("Authentic · Sealed · …") comes back, so there
   is never an empty strip, and the sale page shows its empty
   state.
   To run a sale: set active:true, write the offers (EN + বাংলা) and
   put a salePrice (below the discountPrice) on each product that
   is on sale (remove it to take a product off the sale). To end
   it: set active:false — or set
   endsAt to an ISO date-time (e.g. "2026-12-31T23:59:59+06:00") and
   the bar + sale page show a countdown and switch off automatically
   once that moment passes.
   PHP phase: this object + salePrice come from GET /api/sale.
   The offers and salePrices below are sample data — replace with the
   real sale before launch. */
const SALE = {
  active: true,
  label: { en: "Sale live", bn: "সেল চলছে" },
  offers: [
    { en: "Special sale prices on selected premium gadgets",
      bn: "নির্বাচিত প্রিমিয়াম গ্যাজেটে সেলের বিশেষ দাম" },
    { en: "Cash on Delivery — only ৳200–৳500 advance",
      bn: "ক্যাশ অন ডেলিভারি — মাত্র ৳২০০–৳৫০০ অগ্রিম" },
    { en: "Hand delivery across Chattogram · EMI available",
      bn: "চট্টগ্রামজুড়ে হ্যান্ড ডেলিভারি · EMI সুবিধা আছে" },
  ],
  endsAt: null,          /* ISO date-time, or null for no countdown */
  href: "#sale",         /* the sale page — tapping the bar opens it */
};
function saleIsLive(now) {
  if (!SALE.active || !SALE.offers.length) return false;
  if (SALE.endsAt && new Date(SALE.endsAt).getTime() <= (now || Date.now())) return false;
  return true;
}
const SAMPLE_SERIALS = { "SM-2026-001":"DJI Mini 4 Pro · Fly More Combo",
                         "SM-2026-002":"Sony α7C II · 28–60mm Kit",
                         "SM-2026-003":"Apple Watch Ultra 2 · 49mm" };

/* Payment destinations — PLACEHOLDERS for the demo.
   Replace every number below with the real SheikMart bKash / Nagad /
   bank details before launch (in the PHP phase these come from the
   backend config, never hard-coded in the page). */
const PAYMENT_CONFIG = {
  bkash:         { number:"01XXXXXXXXX", color:"#e2136e",
                   sub:{ en:"bKash Personal · Send Money", bn:"বিকাশ পার্সোনাল · সেন্ড মানি" } },
  bkash_send:    { number:"01XXXXXXXXX", color:"#e2136e",
                   sub:{ en:"bKash Personal · Send Money", bn:"বিকাশ পার্সোনাল · সেন্ড মানি" } },
  bkash_payment: { number:"01XXXXXXXXX", color:"#e2136e",
                   sub:{ en:"bKash Merchant · Payment", bn:"বিকাশ মার্চেন্ট · পেমেন্ট" } },
  nagad:         { number:"01XXXXXXXXX", color:"#f6921e",
                   sub:{ en:"Nagad Personal · Send Money", bn:"নগদ পার্সোনাল · সেন্ড মানি" } },
  bank:          { number:"XXXX XXXX XXXX XXXX", color:"#c9a24b",
                   sub:{ en:"Bank name · Chattogram branch (to be added)",
                         bn:"ব্যাংকের নাম · চট্টগ্রাম শাখা (পরে বসানো হবে)" } },
};
