/* ==========================================================================
   لَبْس — shared store logic
   البيانات بتيجي من Supabase لو الإعدادات موجودة، وإلا بترجع للبيانات المحلية.
   ========================================================================== */

const WA_NUMBER = "201501084747"; // رقم واتساب المتجر (مؤقت)

const COLORS = [
  { id: "magenta", name: "ماجنتا", hex: "#b3185a", img: "img/tee-magenta.webp", thumb: "img/thumb-magenta.webp", theme: "magenta" },
  { id: "black",   name: "أسود",   hex: "#111111", img: "img/tee-black.webp",   thumb: "img/thumb-black.webp",   theme: "black" },
  { id: "brown",   name: "بني",    hex: "#5c3d29", img: "img/tee-brown.webp",   thumb: "img/thumb-brown.webp",   theme: "brown" },
  { id: "white",   name: "أبيض",   hex: "#f5f4ef", img: "img/tee-white.webp",   thumb: "img/thumb-white.webp",   theme: "white" },
  { id: "cream",   name: "كريمي",  hex: "#e9dcc1", img: "img/tee-cream.webp",   thumb: "img/thumb-cream.webp",   theme: "cream" }
];

let PRODUCTS = [
  { id: "tee-oversize", name: "تيشيرت أوفرسايز قطن تقيل", cat: "تيشيرتات", price: 490, was: 650,
    img: "img/tee-magenta.webp", colors: COLORS, sizes: ["S","M","L","XL"], badge: "الأكثر مبيعًا",
    desc: "قطن مصري ١٠٠٪ بوزن ٢٤٠ جرام، قصّة أوفرسايز واسعة الكتف، ورقبة مضلّعة بتفضل ثابتة بعد الغسيل." },
  { id: "hoodie", name: "هودي قطن ثقيل", cat: "هوديز", price: 890, was: 0,
    img: "img/p2.jpg", sizes: ["M","L","XL","2XL"], badge: "",
    desc: "هودي بقماش ٤٠٠ جرام، كابوشة مزدوجة وجيب كنغر، دافي ومريح ليل ونهار." },
  { id: "shirt-linen", name: "قميص كتان واسع", cat: "قمصان", price: 720, was: 850,
    img: "img/p3.jpg", sizes: ["S","M","L","XL"], badge: "جديد",
    desc: "كتان طبيعي بيتنفس في الحر، قصّة واسعة بقبة ناعمة وتفاصيل أزرار خشبية." },
  { id: "trousers-wide", name: "بنطلون واسع أسود", cat: "بناطيل", price: 690, was: 0,
    img: "img/p4.jpg", sizes: ["M","L","XL"], badge: "",
    desc: "بنطلون واسع بقماش كريب تقيل، كسرة قدامية وجيوب مخفية، بيقع مظبوط من غير كوي." },
  { id: "jacket-denim", name: "جاكيت دنيم", cat: "جاكيتات", price: 1150, was: 1400,
    img: "img/p5.jpg", sizes: ["S","M","L","XL"], badge: "عرض",
    desc: "دنيم ١٢ أونصة بلون نيلي غامق، قصّة بوكسي وأزرار معدنية، بيلين مع الوقت." },
  { id: "dress-linen", name: "فستان كتان ميدي", cat: "فساتين", price: 940, was: 0,
    img: "img/p6.jpg", sizes: ["S","M","L"], badge: "",
    desc: "فستان ميدي من الكتان بلون الطين، قصة A-line مريحة وجيوب جانبية." },
  { id: "cardigan", name: "كارديجان تريكو", cat: "تريكو", price: 780, was: 900,
    img: "img/p7.jpg", sizes: ["M","L","XL"], badge: "",
    desc: "تريكو ناعم بغزل سميك، أزرار قشرة جوز، دافي من غير تقل." },
  { id: "cap", name: "كاب قطن", cat: "إكسسوارات", price: 240, was: 0,
    img: "img/p8.jpg", sizes: ["مقاس واحد"], badge: "",
    desc: "كاب قطن ستة قطع بقفل معدني، ظلّة مقوّسة بتحمي من الشمس." },
  { id: "tote", name: "شنطة توت كانفاس", cat: "إكسسوارات", price: 320, was: 380,
    img: "img/p9.jpg", sizes: ["مقاس واحد"], badge: "",
    desc: "كانفاس تقيل ١٢ أونصة، تتشال على الكتف وتشيل لابتوب ١٥ بوصة." },
  { id: "bomber", name: "جاكيت بومبر زيتي", cat: "جاكيتات", price: 1290, was: 0,
    img: "img/p10.jpg", sizes: ["M","L","XL"], badge: "جديد",
    desc: "نايلون مقاوم للهوا، قصّة كروب، كمر وأكمام مضلّعة وسحّاب معدني." }
];

/* ---------- helpers ---------- */
const money = (n) => `${Number(n).toLocaleString("en-US")} ج.م`;
const byId = (id) => PRODUCTS.find((p) => p.id === id);

function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add("is-on"));
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("is-on"), 2200);
}

/* ---------- data from Supabase ---------- */
function themeFor(color) {
  if (color.theme) return color.theme;
  const hit = COLORS.find((c) => c.name === color.name || c.hex === color.hex);
  return hit ? hit.theme : "magenta";
}

function normalize(row) {
  const colors = Array.isArray(row.colors) && row.colors.length
    ? row.colors.map((c, i) => ({
        id: c.id || `c${i}`,
        name: c.name || "",
        hex: c.hex || "#cccccc",
        img: c.img || "",
        thumb: c.img || "",
        theme: themeFor(c)
      }))
    : null;
  return {
    id: row.id,
    name: row.name,
    cat: row.cat || "",
    price: Number(row.price) || 0,
    was: Number(row.was) || 0,
    desc: row.description || "",
    badge: row.badge || "",
    sizes: Array.isArray(row.sizes) && row.sizes.length ? row.sizes : ["مقاس واحد"],
    colors,
    img: (colors && colors[0].img) || row.image_url || "img/p1.jpg"
  };
}

async function loadProducts() {
  const cfg = window.LABS_CONFIG || {};
  if (!cfg.url || !cfg.anonKey) return false;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/labs_products?select=*&active=eq.true&order=created_at.desc`,
      { headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` } }
    );
    if (!res.ok) return false;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return false;
    PRODUCTS = rows.map(normalize);
    return true;
  } catch (e) {
    return false;
  }
}


/* ---------- بصمة سند ديجيتال (توقيع المطوّر في الفوتر) ---------- */
function paintSanad() {
  document.querySelectorAll(".foot").forEach((foot) => {
    if (foot.querySelector(".sanad")) return;
    const a = document.createElement("a");
    a.className = "sanad";
    a.href = "https://wa.me/201501084747";
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", "سند ديجيتال لتطوير البرمجيات");
    a.innerHTML = '<span class="sanad__mark" aria-hidden="true">\u0633</span>' +
      '<span class="sanad__text"><b>\u0633\u0646\u062f \u062f\u064a\u062c\u064a\u062a\u0627\u0644</b><span>\u0644\u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0628\u0631\u0645\u062c\u064a\u0627\u062a</span></span>' +
      '<span class="sanad__num" dir="ltr">+201501084747</span>';
    foot.appendChild(a);
    if (!foot.querySelector(".foot__legal")) {
      const legal = document.createElement("div");
      legal.className = "foot__legal";
      legal.textContent = "\u00a9 2026 \u2014 \u0645\u062d\u0641\u0648\u0638 \u062d\u0642 \u0627\u0644\u0637\u0628\u0639 \u0648\u0627\u0644\u0646\u0634\u0631 \u0644\u062f\u0649 \u0633\u0646\u062f \u062f\u064a\u062c\u064a\u062a\u0627\u0644 \u0644\u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0628\u0631\u0645\u062c\u064a\u0627\u062a";
      foot.appendChild(legal);
    }
  });
}

/* ---------- cart ---------- */
const CART_KEY = "labs_cart_v1";

function readCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
}
function writeCart(items) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) {}
  paintCartCount();
}
function addToCart({ id, color, size, qty }) {
  const p = byId(id);
  if (!p) return;
  const items = readCart();
  const key = `${id}|${color || ""}|${size || ""}`;
  const found = items.find((i) => i.key === key);
  if (found) found.qty += qty || 1;
  else items.push({ key, id, color: color || "", size: size || "", qty: qty || 1 });
  writeCart(items);
  toast("اتضاف للسلة ✓");
}
function cartCount() {
  return readCart().reduce((s, i) => s + i.qty, 0);
}
function paintCartCount() {
  const n = cartCount();
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = n;
    el.style.display = n ? "" : "none";
  });
}

/* ---------- theme ---------- */
const THEME_KEY = "labs_theme_v1";
function applyTheme(id) {
  document.body.dataset.theme = id || "magenta";
  try { localStorage.setItem(THEME_KEY, id || "magenta"); } catch (e) {}
}
function storedTheme() {
  try { return localStorage.getItem(THEME_KEY) || "magenta"; } catch (e) { return "magenta"; }
}

/* ---------- 3D tilt ---------- */
function attachTilt(el, max = 9) {
  let raf = null;
  const set = (rx, ry) => {
    el.style.setProperty("--rx", rx + "deg");
    el.style.setProperty("--ry", ry + "deg");
  };
  el.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.classList.add("is-live");
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => set((-py * max).toFixed(2), (px * max).toFixed(2)));
  });
  el.addEventListener("pointerleave", () => {
    el.classList.remove("is-live");
    set(0, 0);
  });
}

/* ---------- hero ---------- */
function initHero() {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const product = byId("tee-oversize") || PRODUCTS[0];
  const colors = product.colors || COLORS;
  const img = document.getElementById("heroTee");
  const shadow = document.querySelector(".stage__shadow");
  const swWrap = document.getElementById("heroSwatches");
  const thumbWrap = document.getElementById("heroThumbs");
  const sizeWrap = document.getElementById("heroSizes");
  let current = 0;
  let size = product.sizes[0];

  document.getElementById("heroPrice").textContent = money(product.price);
  const wasEl = document.getElementById("heroWas");
  if (product.was) {
    wasEl.textContent = money(product.was);
    const off = Math.round((1 - product.price / product.was) * 100);
    const em = document.querySelector(".price em");
    if (em) em.textContent = `خصم ${off}٪`;
  } else {
    wasEl.style.display = "none";
    const em = document.querySelector(".price em");
    if (em) em.style.display = "none";
  }

  swWrap.innerHTML = colors.map((c, i) =>
    `<button class="swatch" data-i="${i}" style="background:${c.hex}" aria-pressed="${i === 0}" aria-label="${c.name}"><span class="swatch__name">${c.name}</span></button>`
  ).join("");
  thumbWrap.innerHTML = colors.map((c, i) =>
    `<button data-i="${i}" aria-pressed="${i === 0}" aria-label="${c.name}"><img src="${c.thumb || c.img}" alt="${c.name}" loading="eager" decoding="async"></button>`
  ).join("");
  sizeWrap.innerHTML = product.sizes.map((s, i) =>
    `<button class="size" data-s="${s}" aria-pressed="${i === 0}">${s}</button>`
  ).join("");
  sizeWrap.addEventListener("click", (e) => {
    const b = e.target.closest(".size");
    if (!b) return;
    size = b.dataset.s;
    sizeWrap.querySelectorAll(".size").forEach((s) => s.setAttribute("aria-pressed", String(s === b)));
  });

  const paint = (i, animate = true) => {
    current = (i + colors.length) % colors.length;
    const c = colors[current];
    applyTheme(c.theme || "magenta");
    swWrap.querySelectorAll(".swatch").forEach((s, k) => s.setAttribute("aria-pressed", String(k === current)));
    thumbWrap.querySelectorAll("button").forEach((t, k) => t.setAttribute("aria-pressed", String(k === current)));
    if (!animate) { img.src = c.img; return; }
    img.classList.add("is-out");
    setTimeout(() => {
      img.src = c.img;
      if (img.complete) img.classList.remove("is-out");
      else img.onload = () => img.classList.remove("is-out");
    }, 170);
  };

  swWrap.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b) paint(Number(b.dataset.i));
  });
  thumbWrap.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b) paint(Number(b.dataset.i));
  });
  document.querySelectorAll("[data-color-step]").forEach((btn) => {
    btn.addEventListener("click", () => paint(current + Number(btn.dataset.colorStep)));
  });
  document.getElementById("heroAdd").addEventListener("click", () => {
    addToCart({ id: product.id, color: colors[current].id, size, qty: 1 });
  });

  const setTilt = (px, py) => {
    stage.style.setProperty("--ry", (px * 9).toFixed(2) + "deg");
    stage.style.setProperty("--rx", (-py * 7).toFixed(2) + "deg");
    if (shadow) shadow.style.setProperty("--sx", (1 + Math.abs(px) * 0.18).toFixed(3));
  };
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = stage.getBoundingClientRect();
    stage.classList.add("is-live");
    setTilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  });
  stage.addEventListener("pointerleave", () => {
    stage.classList.remove("is-live");
    setTilt(0, 0);
  });

  const stored = colors.findIndex((c) => c.theme === storedTheme());
  paint(stored >= 0 ? stored : 0, false);
  applyTheme(colors[stored >= 0 ? stored : 0].theme || "magenta");
}

/* ---------- shop ---------- */
function cardHTML(p) {
  return `<a class="card" href="product.html?id=${encodeURIComponent(p.id)}">
    <div class="card__inner">
      <div class="card__media">
        <img src="${p.img}" alt="${p.name}" loading="eager" decoding="async" width="600" height="750">
        ${p.badge ? `<span class="card__badge">${p.badge}</span>` : ""}
      </div>
      <div class="card__body">
        <span class="card__cat">${p.cat}</span>
        <span class="card__name">${p.name}</span>
        <div class="card__price"><b>${money(p.price)}</b>${p.was ? `<s>${money(p.was)}</s>` : ""}</div>
      </div>
    </div>
  </a>`;
}

function initShop() {
  const grid = document.getElementById("shopGrid");
  if (!grid) return;
  const cats = ["الكل", ...new Set(PRODUCTS.map((p) => p.cat).filter(Boolean))];
  const filters = document.getElementById("filters");
  const sortSel = document.getElementById("sortSel");
  const countEl = document.getElementById("shopCount");
  let active = "الكل";
  let sort = "featured";

  filters.innerHTML = cats
    .map((c, i) => `<button class="chip" data-cat="${c}" aria-pressed="${i === 0}">${c}</button>`)
    .join("");
  filters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    active = b.dataset.cat;
    filters.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
    render();
  });
  sortSel.addEventListener("change", () => { sort = sortSel.value; render(); });

  function render() {
    let list = PRODUCTS.filter((p) => active === "الكل" || p.cat === active);
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    countEl.textContent = `${list.length} قطعة`;
    grid.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : `<div class="empty" style="grid-column:1/-1">مفيش قطع في القسم ده لسه.</div>`;
    grid.querySelectorAll(".card").forEach((c) => attachTilt(c, 7));
  }
  render();
}

/* ---------- product ---------- */
function initProduct() {
  const root = document.getElementById("pdp");
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id") || (PRODUCTS[0] && PRODUCTS[0].id);
  const p = byId(id) || PRODUCTS[0];
  if (!p) return;
  const colors = p.colors;
  let colorIdx = 0;
  let size = p.sizes[0];
  let qty = 1;

  document.getElementById("pdpCat").textContent = p.cat;
  document.getElementById("pdpName").textContent = p.name;
  document.getElementById("pdpDesc").textContent = p.desc;
  document.getElementById("pdpPrice").innerHTML =
    `<b>${money(p.price)}</b>${p.was ? `<s>${money(p.was)}</s>` : ""}`;
  document.title = `${p.name} — لَبْس`;

  const img = document.getElementById("pdpImg");
  img.src = colors ? colors[0].img : p.img;
  img.alt = p.name;
  img.style.transition = "opacity .2s";

  const swWrap = document.getElementById("pdpSwatches");
  if (colors) {
    swWrap.innerHTML = colors.map((c, i) =>
      `<button class="swatch" style="background:${c.hex}" data-i="${i}" aria-pressed="${i === 0}" aria-label="${c.name}"><span class="swatch__name">${c.name}</span></button>`
    ).join("");
    swWrap.addEventListener("click", (e) => {
      const b = e.target.closest(".swatch");
      if (!b) return;
      colorIdx = Number(b.dataset.i);
      swWrap.querySelectorAll(".swatch").forEach((s, k) => s.setAttribute("aria-pressed", String(k === colorIdx)));
      applyTheme(colors[colorIdx].theme || "magenta");
      img.style.opacity = 0;
      setTimeout(() => { img.src = colors[colorIdx].img; img.style.opacity = 1; }, 150);
    });
  } else {
    swWrap.closest(".field").style.display = "none";
  }

  const sizeWrap = document.getElementById("pdpSizes");
  sizeWrap.innerHTML = p.sizes.map((s, i) =>
    `<button class="size" data-s="${s}" aria-pressed="${i === 0}">${s}</button>`
  ).join("");
  sizeWrap.addEventListener("click", (e) => {
    const b = e.target.closest(".size");
    if (!b) return;
    size = b.dataset.s;
    sizeWrap.querySelectorAll(".size").forEach((s) => s.setAttribute("aria-pressed", String(s === b)));
  });

  const qtyEl = document.getElementById("pdpQty");
  document.getElementById("qtyMinus").addEventListener("click", () => { qty = Math.max(1, qty - 1); qtyEl.textContent = qty; });
  document.getElementById("qtyPlus").addEventListener("click", () => { qty = Math.min(9, qty + 1); qtyEl.textContent = qty; });

  document.getElementById("addBtn").addEventListener("click", () => {
    addToCart({ id: p.id, color: colors ? colors[colorIdx].id : "", size, qty });
  });

  document.getElementById("waBtn").addEventListener("click", () => {
    const c = colors ? colors[colorIdx] : null;
    const msg =
      `مرحبا، عايز أطلب من متجر لَبْس:\n` +
      `• ${p.name}${c ? " — لون " + c.name : ""} — مقاس ${size}\n` +
      `• الكمية: ${qty}\n` +
      `• السعر: ${money(p.price * qty)}`;
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
  });

  // 360
  const viewer = document.querySelector(".viewer");
  const stage = document.querySelector(".viewer__stage");
  if (viewer && stage) {
    let dragging = false, startX = 0, startRot = 0, rot = 0;
    const apply = () => {
      stage.style.setProperty("--ry", rot.toFixed(1) + "deg");
      stage.style.setProperty("--rx", (3 + Math.sin(rot / 40) * 2).toFixed(1) + "deg");
    };
    viewer.addEventListener("pointerdown", (e) => {
      dragging = true; startX = e.clientX; startRot = rot;
      viewer.classList.add("is-live");
      if (viewer.setPointerCapture) viewer.setPointerCapture(e.pointerId);
    });
    viewer.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      rot = startRot + (e.clientX - startX) * 0.6;
      apply();
    });
    const stop = () => { dragging = false; viewer.classList.remove("is-live"); };
    viewer.addEventListener("pointerup", stop);
    viewer.addEventListener("pointercancel", stop);
    viewer.addEventListener("pointerleave", stop);
    document.querySelectorAll("[data-spin]").forEach((b) => {
      b.addEventListener("click", () => {
        const target = rot + Number(b.dataset.spin);
        const from = rot, t0 = performance.now(), dur = 900;
        const step = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          rot = from + (target - from) * (1 - Math.pow(1 - k, 3));
          apply();
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    });
  }
}

/* ---------- cart page ---------- */
function initCart() {
  const list = document.getElementById("cartLines");
  if (!list) return;
  const summary = document.getElementById("cartSummary");
  const form = document.getElementById("orderForm");

  function render() {
    const items = readCart();
    if (!items.length) {
      list.innerHTML = `<div class="empty">السلة فاضية. <a href="shop.html" style="text-decoration:underline">اتفرج على المتجر</a></div>`;
      summary.style.display = "none";
      return;
    }
    summary.style.display = "";
    list.innerHTML = items.map((i) => {
      const p = byId(i.id);
      if (!p) return "";
      const c = p.colors ? p.colors.find((c) => c.id === i.color) : null;
      return `<div class="line" data-key="${i.key}">
        <div class="line__img"><img src="${c ? c.img : p.img}" alt=""></div>
        <div>
          <div class="line__name">${p.name}</div>
          <div class="line__meta">${c ? "لون: " + c.name + " · " : ""}${i.size ? "مقاس: " + i.size : ""}</div>
          <div class="qty">
            <button data-step="-1" aria-label="أقل">−</button><span>${i.qty}</span><button data-step="1" aria-label="أكتر">+</button>
          </div>
        </div>
        <div class="line__right">
          <div class="line__price">${money(p.price * i.qty)}</div>
          <div class="line__del" data-del>شيل</div>
        </div>
      </div>`;
    }).join("");
    const subtotal = items.reduce((s, i) => s + (byId(i.id) ? byId(i.id).price : 0) * i.qty, 0);
    const shipping = subtotal >= 1500 ? 0 : 60;
    document.getElementById("subtotal").textContent = money(subtotal);
    document.getElementById("shipping").textContent = shipping ? money(shipping) : "مجاني";
    document.getElementById("total").textContent = money(subtotal + shipping);
  }

  list.addEventListener("click", (e) => {
    const row = e.target.closest(".line");
    if (!row) return;
    const items = readCart();
    const it = items.find((i) => i.key === row.dataset.key);
    if (!it) return;
    if (e.target.closest("[data-del]")) {
      writeCart(items.filter((i) => i.key !== it.key));
      render();
      return;
    }
    const stepBtn = e.target.closest("[data-step]");
    if (stepBtn) {
      it.qty = Math.max(1, Math.min(9, it.qty + Number(stepBtn.dataset.step)));
      writeCart(items);
      render();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const items = readCart();
    if (!items.length) return;
    const data = new FormData(form);
    const subtotal = items.reduce((s, i) => s + (byId(i.id) ? byId(i.id).price : 0) * i.qty, 0);
    const shipping = subtotal >= 1500 ? 0 : 60;
    const lines = items.map((i) => {
      const p = byId(i.id);
      const c = p.colors ? p.colors.find((c) => c.id === i.color) : null;
      return `• ${p.name}${c ? " — " + c.name : ""}${i.size ? " — " + i.size : ""} × ${i.qty} = ${money(p.price * i.qty)}`;
    }).join("\n");
    const msg =
      `طلب جديد من متجر لَبْس\n\n${lines}\n\n` +
      `الشحن: ${shipping ? money(shipping) : "مجاني"}\n` +
      `الإجمالي: ${money(subtotal + shipping)}\n\n` +
      `الاسم: ${data.get("name")}\n` +
      `الموبايل: ${data.get("phone")}\n` +
      `العنوان: ${data.get("address")}` +
      (data.get("note") ? `\nملاحظات: ${data.get("note")}` : "");
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
  });

  render();
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  await loadProducts();
  if (!document.body.dataset.theme) applyTheme(storedTheme());
  paintCartCount();
  paintSanad();
  initHero();
  initShop();
  initProduct();
  initCart();
  document.querySelectorAll(".card").forEach((c) => attachTilt(c, 7));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
});
