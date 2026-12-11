/* لوحة تحكم لَبْس — إضافة وتعديل ومسح المنتجات */

const cfg = window.LABS_CONFIG || {};
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج.م`;
const BUCKET = "labs-product-images";

let sb = null;
let rows = [];          // كل المنتجات من قاعدة البيانات
let editing = null;     // المنتج اللي بيتعدل (أو null = جديد)
let uploaded = [];      // روابط الصور المرفوعة في الفورم الحالي

/* ---------- حالة الصفحة ---------- */
function show(which) {
  ["setup", "login", "app"].forEach((id) => { $(id).hidden = id !== which; });
  $("logout").hidden = which !== "app";
}

function boot() {
  if (!cfg.url || !cfg.anonKey || !window.supabase) { show("setup"); return; }
  sb = window.supabase.createClient(cfg.url, cfg.anonKey);
  sb.auth.getSession().then(({ data }) => {
    const s = data && data.session;
    if (s) { $("who").textContent = s.user.email || ""; show("app"); load(); }
    else show("login");
  });
  sb.auth.onAuthStateChange((_e, session) => {
    if (session) { $("who").textContent = session.user.email || ""; show("app"); load(); }
    else { $("who").textContent = ""; show("login"); }
  });
}

/* ---------- تسجيل الدخول ---------- */
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginErr").hidden = true;
  $("loginBtn").disabled = true;
  const { error } = await sb.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  $("loginBtn").disabled = false;
  if (error) { $("loginErr").textContent = "الإيميل أو الباسورد مش مظبوطين."; $("loginErr").hidden = false; }
});

$("logout").addEventListener("click", async () => { await sb.auth.signOut(); });

/* ---------- قائمة المنتجات ---------- */
async function load() {
  const { data, error } = await sb.from("labs_products").select("*").order("created_at", { ascending: false });
  if (error) { $("list").innerHTML = `<p class="adm-err">مش قادر أجيب المنتجات: ${error.message}</p>`; return; }
  rows = data || [];
  renderList();
}

function renderList() {
  const list = $("list");
  list.innerHTML = "";
  $("count").textContent = rows.length;
  $("listEmpty").hidden = rows.length > 0;
  rows.forEach((p) => {
    const img = (p.colors && p.colors[0] && p.colors[0].img) || p.image_url || "../img/p1.jpg";
    const card = el("div", "adm-item");
    card.innerHTML = `
      <div class="adm-item__img"><img src="${img}" alt="" loading="lazy"></div>
      <div class="adm-item__body">
        <div class="adm-item__top">
          <h3>${p.name || "بدون اسم"}</h3>
          <span class="adm-pill ${p.active ? "is-on" : "is-off"}">${p.active ? "ظاهر" : "مخفي"}</span>
        </div>
        <p class="adm-item__meta">${p.cat || "—"} · ${money(p.price)}${p.was ? ` <s>${money(p.was)}</s>` : ""}</p>
      </div>
      <div class="adm-item__acts">
        <button class="adm-ghost adm-ghost--sm" data-edit="${p.id}">تعديل</button>
        <button class="adm-ghost adm-ghost--sm adm-danger" data-del="${p.id}">مسح</button>
      </div>`;
    list.appendChild(card);
  });
  list.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => openEditor(b.dataset.edit)));
  list.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => remove(b.dataset.del)));
}

async function remove(id) {
  const p = rows.find((r) => r.id === id);
  if (!confirm(`تأكيد مسح «${p ? p.name : "المنتج"}»؟ مش هيرجع تاني.`)) return;
  const { error } = await sb.from("labs_products").delete().eq("id", id);
  if (error) { alert("المسح مش ناجح: " + error.message); return; }
  load();
}

/* ---------- المحرر ---------- */
$("newBtn").addEventListener("click", () => openEditor(null));
$("closeEditor").addEventListener("click", closeEditor);
$("cancelEditor").addEventListener("click", closeEditor);
$("addColor").addEventListener("click", () => addColorRow());

function openEditor(id) {
  editing = id ? rows.find((r) => r.id === id) : null;
  uploaded = [];
  $("editorTitle").textContent = editing ? "تعديل منتج" : "منتج جديد";
  $("f-name").value = editing ? editing.name || "" : "";
  $("f-desc").value = editing ? editing.description || "" : "";
  $("f-cat").value = editing ? editing.cat || "" : "";
  $("f-badge").value = editing ? editing.badge || "" : "";
  $("f-price").value = editing ? editing.price || "" : "";
  $("f-was").value = editing && editing.was ? editing.was : "";
  $("f-sizes").value = editing && Array.isArray(editing.sizes) ? editing.sizes.join(", ") : "";
  $("f-active").checked = editing ? editing.active !== false : true;
  $("saveErr").hidden = true;

  const box = $("colors");
  box.innerHTML = "";
  const colors = (editing && Array.isArray(editing.colors)) ? editing.colors : [];
  colors.forEach((c) => addColorRow(c));
  if (!colors.length) addColorRow();

  uploaded = (editing && editing.image_url) ? [editing.image_url] : [];
  paintThumbs();
  $("f-images").value = "";
  $("editor").hidden = false;
  document.body.classList.add("is-locked");
}

function closeEditor() {
  $("editor").hidden = true;
  document.body.classList.remove("is-locked");
}

function addColorRow(c) {
  const row = el("div", "adm-color");
  row.innerHTML = `
    <input type="text" class="c-name" placeholder="اسم اللون" value="${c ? (c.name || "") : ""}">
    <input type="color" class="c-hex" value="${c && c.hex ? c.hex : "#b3185a"}">
    <input type="file" class="c-file" accept="image/*">
    <img class="c-prev" alt="" src="${c && c.img ? c.img : ""}" ${c && c.img ? "" : 'hidden'}>
    <button type="button" class="adm-ghost adm-ghost--sm adm-danger c-del">✕</button>`;
  $("colors").appendChild(row);
  row.querySelector(".c-del").addEventListener("click", () => row.remove());
  const file = row.querySelector(".c-file");
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    const url = await upload(f);
    if (!url) return;
    row.dataset.img = url;
    const prev = row.querySelector(".c-prev");
    prev.src = url; prev.hidden = false;
  });
  if (c && c.img) row.dataset.img = c.img;
}

function paintThumbs() {
  const box = $("thumbs");
  box.innerHTML = "";
  uploaded.forEach((url, i) => {
    const t = el("div", "adm-thumb");
    t.innerHTML = `<img src="${url}" alt=""><button type="button" class="adm-thumb__x" aria-label="شيل">✕</button>`;
    t.querySelector("button").addEventListener("click", () => { uploaded.splice(i, 1); paintThumbs(); });
    box.appendChild(t);
  });
}

$("f-images").addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  for (const f of files) {
    const url = await upload(f);
    if (url) uploaded.push(url);
  }
  paintThumbs();
  e.target.value = "";
});

async function upload(file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { cacheControl: "31536000", upsert: false });
  if (error) { alert("رفع الصورة مش ناجح: " + error.message); return null; }
  const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ---------- حفظ ---------- */
$("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("saveErr");
  err.hidden = true;
  const name = $("f-name").value.trim();
  if (!name) return;
  $("saveBtn").disabled = true;

  const colors = Array.from(document.querySelectorAll(".adm-color")).map((r, i) => ({
    id: `c${i}`,
    name: r.querySelector(".c-name").value.trim(),
    hex: r.querySelector(".c-hex").value,
    img: r.dataset.img || ""
  })).filter((c) => c.name || c.img);

  const sizes = $("f-sizes").value.split(",").map((s) => s.trim()).filter(Boolean);

  const row = {
    name,
    description: $("f-desc").value.trim(),
    cat: $("f-cat").value.trim(),
    badge: $("f-badge").value.trim(),
    price: Number($("f-price").value) || 0,
    was: Number($("f-was").value) || 0,
    sizes: sizes.length ? sizes : ["مقاس واحد"],
    colors,
    image_url: uploaded[0] || (colors[0] && colors[0].img) || "",
    images: uploaded,
    active: $("f-active").checked
  };

  let error;
  if (editing) {
    ({ error } = await sb.from("labs_products").update(row).eq("id", editing.id));
  } else {
    row.id = (crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now()}`);
    ({ error } = await sb.from("labs_products").insert(row));
  }
  $("saveBtn").disabled = false;
  if (error) { err.textContent = "الحفظ مش ناجح: " + error.message; err.hidden = false; return; }
  closeEditor();
  load();
});

boot();
