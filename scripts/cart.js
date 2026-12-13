/* =====================================================================
   سبد خرید کافه آرام — یک سیستم مشترک برای همه‌ی صفحات
   - داده‌ها: localStorage (مهمان: aram-cart ، کاربر واردشده: aram-cart:<شماره>)
   - بعد از ورود، سبد مهمان خودکار در سبد کاربر ادغام می‌شود
   - همگام بین تب‌ها (رویداد storage) و بین بخش‌های همین صفحه (رویداد aram:cart)
   - رابط: آیکون نوبار + سایدمنو از چپ + دکمه‌ی «افزودن» روی کارت‌های منو + صفحه‌ی cart.html
   ===================================================================== */
(() => {
  if (window.AramCart) return;

  /* ---------- ذخیره‌سازی ---------- */
  const GUEST_KEY = "aram-cart";
  const userKey = (phone) => `aram-cart:${phone}`;
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const sessionPhone = () => {
    try {
      const phone = localStorage.getItem("aram-session");
      const users = JSON.parse(localStorage.getItem("aram-users") || "{}");
      return phone && users[phone] ? phone : null;
    } catch { return null; }
  };
  const activeKey = () => { const p = sessionPhone(); return p ? userKey(p) : GUEST_KEY; };

  const parse = (raw) => {
    try {
      const list = JSON.parse(raw || "[]");
      return Array.isArray(list)
        ? list.filter((i) => i && i.id && Number(i.qty) > 0 && Number(i.price) >= 0)
        : [];
    } catch { return []; }
  };
  const load = () => parse(safeGet(activeKey()));
  let items = load();

  const persist = () => {
    safeSet(activeKey(), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("aram:cart"));
  };

  /* ادغام سبد مهمان در سبد کاربر بعد از ورود */
  const mergeGuest = () => {
    const phone = sessionPhone();
    if (!phone) return;
    const guest = parse(safeGet(GUEST_KEY));
    if (!guest.length) return;
    const mine = parse(safeGet(userKey(phone)));
    guest.forEach((g) => {
      const hit = mine.find((m) => m.id === g.id);
      if (hit) hit.qty = Math.min(99, hit.qty + g.qty);
      else mine.push(g);
    });
    safeSet(userKey(phone), JSON.stringify(mine));
    try { localStorage.removeItem(GUEST_KEY); } catch {}
    items = mine;
  };
  mergeGuest();

  /* ---------- ابزارها ---------- */
  const fa = (n) => Number(n).toLocaleString("fa-IR");
  const money = (n) => `${fa(n)} تومان`;
  const toNumber = (text) =>
    Number(
      String(text || "")
        .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/\D/g, ""),
    ) || 0;
  const slug = (s) => String(s || "").replace(/[‌\s]+/g, " ").trim();
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const ICON = {
    bag: '<path d="M5 8h14l-1 11.2a1.5 1.5 0 0 1-1.5 1.3h-9A1.5 1.5 0 0 1 6 19.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/><path d="M10 11v6M14 11v6"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.8 1 .8 1.6 0 2.6M12.5 3.5c-.8 1 .8 1.6 0 2.6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };
  const svg = (name, cls = "cart-ico") => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.8");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", cls);
    s.innerHTML = ICON[name];
    return s;
  };

  /* ---------- API عمومی ---------- */
  const api = {
    items: () => items.map((i) => ({ ...i })),
    count: () => items.reduce((s, i) => s + i.qty, 0),
    total: () => items.reduce((s, i) => s + i.qty * i.price, 0),
    qty: (id) => items.find((i) => i.id === id)?.qty || 0,
    add(p, n = 1) {
      const id = slug(p.name);
      if (!id) return;
      const hit = items.find((i) => i.id === id);
      if (hit) hit.qty = Math.min(99, hit.qty + n);
      else items.push({ id, name: id, price: Number(p.price) || 0, img: p.img || "", qty: Math.min(99, n) });
      persist();
    },
    setQty(id, q) {
      const hit = items.find((i) => i.id === id);
      if (!hit) return;
      if (q <= 0) items = items.filter((i) => i.id !== id);
      else hit.qty = Math.min(99, q);
      persist();
    },
    remove(id) {
      items = items.filter((i) => i.id !== id);
      persist();
    },
    isLoggedIn: () => !!sessionPhone(),
  };
  window.AramCart = api;

  /* همگام‌سازی با تب‌های دیگر */
  window.addEventListener("storage", (e) => {
    if (e.key && (e.key === GUEST_KEY || e.key.startsWith("aram-cart:") || e.key === "aram-session")) {
      mergeGuest();
      items = load();
      window.dispatchEvent(new CustomEvent("aram:cart"));
    }
  });

  /* ---------- ساخت ردیف محصول (مشترک بین سایدمنو و صفحه‌ی سبد) ---------- */
  const buildItem = (item) => {
    const li = el("li", "cart-item");
    li.dataset.id = item.id;

    const img = el("img", "cart-item-img");
    img.alt = "";
    img.loading = "lazy";
    if (item.img) img.src = item.img;

    const info = el("div", "cart-item-info");
    info.append(el("h3", "cart-item-name", item.name), el("p", "cart-item-unit", money(item.price)));

    const stepper = el("div", "cart-step");
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label", `تعداد ${item.name}`);
    const minus = el("button", "cart-step-btn");
    minus.type = "button";
    minus.dataset.act = "dec";
    minus.setAttribute("aria-label", `کم کردن ${item.name}`);
    minus.append(svg("minus"));
    const qty = el("output", "cart-step-qty");
    qty.setAttribute("aria-live", "polite");
    const plus = el("button", "cart-step-btn");
    plus.type = "button";
    plus.dataset.act = "inc";
    plus.setAttribute("aria-label", `اضافه کردن ${item.name}`);
    plus.append(svg("plus"));
    stepper.append(plus, qty, minus);

    const line = el("p", "cart-item-line");
    const del = el("button", "cart-item-del");
    del.type = "button";
    del.dataset.act = "del";
    del.setAttribute("aria-label", `حذف ${item.name} از سبد`);
    del.append(svg("trash"));

    const side = el("div", "cart-item-side");
    side.append(stepper, line);
    li.append(img, info, side, del);
    return li;
  };

  const updateItemNode = (li, item) => {
    const qty = li.querySelector(".cart-step-qty");
    const newQty = fa(item.qty);
    if (qty.textContent !== newQty) {
      qty.textContent = newQty;
      qty.classList.remove("is-bump");
      void qty.offsetWidth;
      qty.classList.add("is-bump");
    }
    li.querySelector(".cart-item-line").textContent = money(item.qty * item.price);
    li.querySelector('[data-act="dec"]').disabled = item.qty <= 1;
  };

  /* هماهنگ‌کردن یک <ul> با محتوای سبد (بدون ساخت مجدد ردیف‌های موجود) */
  const reconcile = (ul) => {
    const have = new Map(Array.from(ul.children).map((n) => [n.dataset.id, n]));
    const ids = new Set(items.map((i) => i.id));
    have.forEach((node, id) => {
      if (ids.has(id) || node.classList.contains("is-leaving")) return;
      node.classList.add("is-leaving");
      const done = () => node.remove();
      node.addEventListener("animationend", done, { once: true });
      setTimeout(done, 400);
    });
    items.forEach((item, idx) => {
      let node = have.get(item.id);
      if (!node || node.classList.contains("is-leaving")) {
        node = buildItem(item);
        node.style.setProperty("--i", Math.min(idx, 6));
        node.classList.add("is-new");
        ul.append(node);
      }
      updateItemNode(node, item);
    });
  };

  const listClick = (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn || btn.disabled) return;
    const id = btn.closest(".cart-item")?.dataset.id;
    if (!id) return;
    const cur = api.qty(id);
    if (btn.dataset.act === "inc") api.setQty(id, cur + 1);
    else if (btn.dataset.act === "dec") api.setQty(id, cur - 1);
    else if (btn.dataset.act === "del") api.remove(id);
  };

  /* حالت‌های خالی: مهمان بدون سبد / کاربر یا مهمان با سبد خالی */
  const fillEmpty = (box) => {
    box.textContent = "";
    const logged = api.isLoggedIn();
    const art = el("span", "cart-empty-art");
    art.append(svg(logged ? "cup" : "bag", "cart-ico cart-ico-lg"));
    const msg = el(
      "p",
      "cart-empty-text",
      logged ? "سبد خریدت خالیه، یک فکری به حالت بکن!" : "هنوز ثبت‌نام نکردی یا وارد نشدی!",
    );
    const actions = el("div", "cart-empty-actions");
    if (logged) {
      const a = el("a", "cart-btn cart-btn-primary", "مشاهده منو");
      a.href = "menu.html";
      actions.append(a);
    } else {
      const a = el("a", "cart-btn cart-btn-primary", "ورود به حساب کاربری");
      a.href = "auth.html";
      const b = el("a", "cart-btn cart-btn-ghost", "ثبت‌نام در کافه آرام");
      b.href = "auth.html#register";
      const c = el("a", "cart-empty-link", "یا فقط منو را ببین");
      c.href = "menu.html";
      actions.append(a, b);
      box.append(art, msg, actions, c);
      return;
    }
    box.append(art, msg, actions);
  };

  /* =====================================================================
     رابط: آیکون نوبار، سایدمنو، دکمه‌های افزودن
     ===================================================================== */
  const ui = {};

  const buildBadgeButton = () => {
    const btn = el("button", "cart-toggle");
    btn.type = "button";
    btn.setAttribute("aria-label", "باز کردن سبد خرید");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.append(svg("bag"));
    const badge = el("span", "cart-badge");
    badge.hidden = true;
    badge.setAttribute("aria-hidden", "true");
    btn.append(badge);
    ui.toggle = btn;
    ui.badge = badge;
    const actions = document.querySelector(".navbar-actions");
    if (!actions) return;
    const search = actions.querySelector(".nav-search");
    actions.insertBefore(btn, search ? search.nextSibling : actions.firstChild);
    btn.addEventListener("click", () => open());
  };

  const buildDrawer = () => {
    const overlay = el("div", "cart-overlay");
    overlay.setAttribute("aria-hidden", "true");

    const drawer = el("aside", "cart-drawer");
    drawer.id = "cartDrawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "cartTitle");
    drawer.inert = true;

    const head = el("header", "cart-head");
    const titles = el("div", "cart-head-text");
    const title = el("h2", "cart-title", "سبد خرید من");
    title.id = "cartTitle";
    const sub = el("p", "cart-sub");
    titles.append(title, sub);
    const close = el("button", "cart-close");
    close.type = "button";
    close.setAttribute("aria-label", "بستن سبد خرید");
    close.append(svg("close"));
    head.append(titles, close);

    const body = el("div", "cart-body");
    const list = el("ul", "cart-list");
    const empty = el("div", "cart-empty");
    body.append(list, empty);

    const foot = el("footer", "cart-foot");
    const rows = el("dl", "cart-sum");
    rows.innerHTML =
      '<div><dt>تعداد کل محصولات</dt><dd class="cart-sum-count"></dd></div><div class="cart-sum-total"><dt>جمع کل</dt><dd class="cart-sum-price"></dd></div>';
    const btns = el("div", "cart-foot-actions");
    const view = el("a", "cart-btn cart-btn-primary", "مشاهده سبد خرید");
    view.href = "cart.html";
    const cont = el("button", "cart-btn cart-btn-ghost", "ادامه خرید");
    cont.type = "button";
    btns.append(view, cont);
    foot.append(rows, btns);

    drawer.append(head, body, foot);
    document.body.append(overlay, drawer);
    Object.assign(ui, { overlay, drawer, close, list, empty, foot, sub, cont,
      count: rows.querySelector(".cart-sum-count"), price: rows.querySelector(".cart-sum-price") });

    overlay.addEventListener("click", () => close_());
    close.addEventListener("click", () => close_());
    list.addEventListener("click", listClick);
    cont.addEventListener("click", () => {
      if (/menu\.html$/.test(location.pathname)) close_();
      else location.href = "menu.html";
    });
    drawer.addEventListener("keydown", trap);
  };
  const close_ = () => close();

  let lastFocus = null;
  let isOpen = false;

  function open() {
    if (isOpen || !ui.drawer) return;
    isOpen = true;
    lastFocus = document.activeElement;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("cart-lock");
    if (sbw > 0) document.documentElement.style.setProperty("--cart-sbw", sbw + "px");
    ui.drawer.inert = false;
    ui.overlay.classList.add("is-open");
    ui.drawer.classList.add("is-open");
    ui.toggle?.setAttribute("aria-expanded", "true");
    /* ورود پله‌ای محصولات */
    Array.from(ui.list.children).forEach((n, i) => {
      n.style.setProperty("--i", Math.min(i, 6));
      n.classList.remove("is-new");
      void n.offsetWidth;
      n.classList.add("is-new");
    });
    setTimeout(() => ui.close.focus({ preventScroll: true }), 120);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    ui.overlay.classList.remove("is-open");
    ui.drawer.classList.remove("is-open");
    ui.toggle?.setAttribute("aria-expanded", "false");
    setTimeout(() => {
      if (isOpen) return;
      ui.drawer.inert = true;
      document.documentElement.classList.remove("cart-lock");
      document.documentElement.style.removeProperty("--cart-sbw");
    }, 460);
    lastFocus?.focus?.({ preventScroll: true });
  }

  function trap(e) {
    if (e.key !== "Tab") return;
    const f = Array.from(
      ui.drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
    ).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) close(); });

  /* ---------- نمایش ---------- */
  let lastCount = -1;
  const render = () => {
    const n = api.count();

    /* نشان روی آیکون */
    if (ui.badge) {
      ui.badge.hidden = n === 0;
      ui.badge.textContent = n > 99 ? "۹۹+" : fa(n);
      if (n !== lastCount && lastCount !== -1) {
        ui.badge.classList.remove("is-bump");
        void ui.badge.offsetWidth;
        ui.badge.classList.add("is-bump");
      }
      ui.toggle.setAttribute("aria-label", n ? `باز کردن سبد خرید، ${fa(n)} محصول` : "باز کردن سبد خرید");
    }
    lastCount = n;

    /* سایدمنو */
    if (ui.drawer) {
      reconcile(ui.list);
      const has = items.length > 0;
      ui.list.hidden = !has;
      ui.foot.hidden = !has;
      ui.empty.hidden = has;
      if (!has) fillEmpty(ui.empty);
      ui.sub.textContent = has ? `${fa(n)} محصول` : "";
      ui.sub.hidden = !has;
      ui.count.textContent = fa(n);
      ui.price.textContent = money(api.total());
    }

    /* صفحه‌ی cart.html */
    const page = document.getElementById("cartPage");
    if (page) renderPage(page, n);

    /* دکمه‌های افزودن روی منو */
    document.querySelectorAll(".cart-add").forEach(syncAddBtn);
  };

  /* ---------- صفحه‌ی کامل سبد ---------- */
  const renderPage = (page, n) => {
    const list = page.querySelector(".cart-list");
    const empty = page.querySelector(".cart-empty");
    const side = page.querySelector(".cartpage-summary");
    if (!list.dataset.bound) { list.addEventListener("click", listClick); list.dataset.bound = "1"; }
    reconcile(list);
    const has = items.length > 0;
    list.hidden = !has;
    side.hidden = !has;
    empty.hidden = has;
    if (!has) fillEmpty(empty);
    page.querySelector(".cartpage-count").textContent = fa(n);
    page.querySelector(".cartpage-total").textContent = money(api.total());
    const sub = page.querySelector(".cartpage-sub");
    if (sub) sub.textContent = has ? `${fa(n)} محصول در سبد توست` : "";
  };

  /* ---------- دکمه‌ی «افزودن» روی کارت‌های منو ---------- */
  const productOf = (card) => ({
    name: slug(card.querySelector("h2")?.textContent),
    price: toNumber(card.querySelector(".menu-item-price")?.textContent),
    img: card.querySelector("img")?.getAttribute("src") || "",
  });

  function syncAddBtn(btn) {
    const q = api.qty(btn.dataset.id);
    const label = btn.querySelector(".cart-add-label");
    const chip = btn.querySelector(".cart-add-chip");
    chip.hidden = q === 0;
    chip.textContent = q ? `${fa(q)} در سبد` : "";
    label.textContent = "افزودن به سبد";
    btn.setAttribute("aria-label", q ? `افزودن یکی دیگر از ${btn.dataset.id}، الان ${fa(q)} عدد در سبد است` : `افزودن ${btn.dataset.id} به سبد`);
  }

  function decorate(card) {
    if (card.querySelector(".cart-add")) return;
    const text = card.querySelector(".menu-item-text");
    const p = productOf(card);
    if (!text || !p.name || !p.price) return;
    const btn = el("button", "cart-add");
    btn.type = "button";
    btn.dataset.id = p.name;
    btn.append(svg("plus"), el("span", "cart-add-label"), el("span", "cart-add-chip"));
    btn.querySelector(".cart-add-chip").hidden = true;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      api.add(productOf(card));
      btn.classList.remove("is-added");
      void btn.offsetWidth;
      btn.classList.add("is-added");
    });
    text.append(btn);
    syncAddBtn(btn);
  }

  const decorateAll = () =>
    document.querySelectorAll(".menu-category .menu-item").forEach(decorate);

  /* ---------- راه‌اندازی ---------- */
  const init = () => {
    buildBadgeButton();
    buildDrawer();
    decorateAll();
    /* محصولات ممکن است بعد از لود از API دوباره ساخته شوند */
    const root = document.querySelector(".menu-content, .menu") || null;
    if (root && "MutationObserver" in window) {
      let t = 0;
      new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(decorateAll); })
        .observe(root, { childList: true, subtree: true });
    }
    window.addEventListener("aram:cart", render);
    render();
    if (location.hash === "#cart") open();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
