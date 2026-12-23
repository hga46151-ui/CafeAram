/* =====================================================================
   علاقه‌مندی‌ها — قلب روی کارت‌های منو + پاپ‌آپ «علاقه‌مندی‌های من»
   - ذخیره: localStorage (مهمان: aram-fav ، کاربر: aram-fav:<شماره>) و ادغام بعد از ورود
   - هم‌شناسه با سبد خرید: id = نام محصول
   - پاپ‌آپ از قلب منو، لینک «علاقه‌مندی‌ها» در پنل کاربری و آدرس #favorites باز می‌شود
   ===================================================================== */
(() => {
  if (window.AramFav) return;

  /* ---------- ذخیره‌سازی ---------- */
  const GUEST = "aram-fav";
  const userKey = (p) => `aram-fav:${p}`;
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const phone = () => {
    try {
      const p = localStorage.getItem("aram-session");
      return p && JSON.parse(localStorage.getItem("aram-users") || "{}")[p] ? p : null;
    } catch { return null; }
  };
  const key = () => { const p = phone(); return p ? userKey(p) : GUEST; };
  const parse = (raw) => {
    try {
      const l = JSON.parse(raw || "[]");
      return Array.isArray(l) ? l.filter((i) => i && i.id) : [];
    } catch { return []; }
  };
  let list = parse(get(key()));

  const mergeGuest = () => {
    const p = phone();
    if (!p) return;
    const guest = parse(get(GUEST));
    if (!guest.length) return;
    const mine = parse(get(userKey(p)));
    guest.forEach((g) => { if (!mine.some((m) => m.id === g.id)) mine.push(g); });
    set(userKey(p), JSON.stringify(mine));
    try { localStorage.removeItem(GUEST); } catch {}
    list = mine;
  };
  mergeGuest();

  const persist = () => {
    set(key(), JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("aram:fav"));
  };

  /* ---------- ابزارها ---------- */
  const slug = (s) => String(s || "").replace(/[‌\s]+/g, " ").trim();
  const fa = (n) => Number(n).toLocaleString("fa-IR");
  const toNumber = (t) =>
    Number(
      String(t || "")
        .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/\D/g, ""),
    ) || 0;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const HEART = '<path d="M12 20.4S3.8 15.5 3.8 9.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.2 2.6c0 5.9-8.2 10.8-8.2 10.8z"/>';
  const ICON = {
    heart: HEART,
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bag: '<path d="M5 8h14l-1 11.2a1.5 1.5 0 0 1-1.5 1.3h-9A1.5 1.5 0 0 1 6 19.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  };
  const svg = (name, cls = "fav-ico") => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.9");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", cls);
    s.innerHTML = ICON[name];
    return s;
  };

  /* ---------- API ---------- */
  const api = {
    list: () => list.map((i) => ({ ...i })),
    has: (id) => list.some((i) => i.id === id),
    toggle(p) {
      const id = slug(p.name);
      if (!id) return false;
      if (api.has(id)) {
        list = list.filter((i) => i.id !== id);
        persist();
        return false;
      }
      list.push({ id, name: id, price: Number(p.price) || 0, img: p.img || "" });
      persist();
      return true;
    },
    remove(id) {
      list = list.filter((i) => i.id !== id);
      persist();
    },
  };
  window.AramFav = api;

  window.addEventListener("storage", (e) => {
    if (e.key && (e.key === GUEST || e.key.startsWith("aram-fav:") || e.key === "aram-session")) {
      mergeGuest();
      list = parse(get(key()));
      window.dispatchEvent(new CustomEvent("aram:fav"));
    }
  });

  /* ---------- قلب روی کارت‌های منو ---------- */
  const productOf = (card) => ({
    name: slug(card.querySelector("h2")?.textContent),
    price: toNumber(card.querySelector(".menu-item-price")?.textContent),
    img: card.querySelector("img")?.getAttribute("src") || "",
  });

  const syncHeart = (btn) => {
    const on = api.has(btn.dataset.id);
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? `برداشتن ${btn.dataset.id} از علاقه‌مندی‌ها` : `افزودن ${btn.dataset.id} به علاقه‌مندی‌ها`);
  };

  const decorate = (card) => {
    if (card.querySelector(".fav-heart")) return;
    const p = productOf(card);
    if (!p.name) return;
    const btn = el("button", "fav-heart");
    btn.type = "button";
    btn.dataset.id = p.name;
    btn.append(svg("heart", "fav-ico fav-ico-heart"));
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const added = api.toggle(productOf(card));
      btn.classList.remove("is-pop");
      void btn.offsetWidth;
      if (added) {
        btn.classList.add("is-pop");
        openPopup(btn); /* با افزودن، پاپ‌آپ علاقه‌مندی‌ها باز می‌شود */
      }
    });
    card.append(btn);
    syncHeart(btn);
  };
  const decorateAll = () =>
    document.querySelectorAll(".menu-category .menu-item").forEach(decorate);

  /* ---------- پاپ‌آپ ---------- */
  const ui = {};
  let isOpen = false;
  let lastFocus = null;

  const build = () => {
    const overlay = el("div", "fav-overlay");
    overlay.setAttribute("aria-hidden", "true");
    const box = el("section", "fav-dialog");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "favTitle");
    box.inert = true;
    box.tabIndex = -1;

    const head = el("header", "fav-head");
    const t = el("div", "fav-head-text");
    const h = el("h2", "fav-title", "علاقه‌مندی‌های من");
    h.id = "favTitle";
    const sub = el("p", "fav-sub");
    t.append(h, sub);
    const close = el("button", "fav-close");
    close.type = "button";
    close.setAttribute("aria-label", "بستن علاقه‌مندی‌ها");
    close.append(svg("close"));
    head.append(t, close);

    const body = el("div", "fav-body");
    const ul = el("ul", "fav-list");
    const empty = el("div", "fav-empty");
    body.append(ul, empty);

    box.append(head, body);
    document.body.append(overlay, box);
    Object.assign(ui, { overlay, box, close, sub, ul, empty });

    overlay.addEventListener("click", closePopup);
    close.addEventListener("click", closePopup);
    box.addEventListener("keydown", trap);
    ul.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      const li = btn?.closest(".fav-item");
      if (!btn || !li) return;
      const item = list.find((i) => i.id === li.dataset.id);
      if (btn.dataset.act === "remove") api.remove(li.dataset.id);
      else if (btn.dataset.act === "cart" && item && window.AramCart) {
        window.AramCart.add({ name: item.name, price: item.price, img: item.img });
        btn.classList.remove("is-added");
        void btn.offsetWidth;
        btn.classList.add("is-added");
        btn.querySelector("span").textContent = "به سبد اضافه شد";
        setTimeout(() => { btn.querySelector("span").textContent = "افزودن به سبد"; }, 1500);
      }
    });
  };

  const buildItem = (item) => {
    const li = el("li", "fav-item");
    li.dataset.id = item.id;
    const img = el("img", "fav-item-img");
    img.alt = "";
    img.loading = "lazy";
    if (item.img) img.src = item.img;
    const info = el("div", "fav-item-info");
    info.append(el("h3", "fav-item-name", item.name), el("p", "fav-item-price", `${fa(item.price)} تومان`));
    const actions = el("div", "fav-item-actions");
    if (window.AramCart) {
      const add = el("button", "fav-btn fav-btn-primary");
      add.type = "button";
      add.dataset.act = "cart";
      add.append(svg("bag"), el("span", null, "افزودن به سبد"));
      actions.append(add);
    }
    const rm = el("button", "fav-item-heart");
    rm.type = "button";
    rm.dataset.act = "remove";
    rm.setAttribute("aria-label", `برداشتن ${item.name} از علاقه‌مندی‌ها`);
    rm.append(svg("heart", "fav-ico fav-ico-heart is-on"));
    actions.append(rm);
    li.append(img, info, actions);
    return li;
  };

  const renderPopup = () => {
    if (!ui.box) return;
    const have = new Map(Array.from(ui.ul.children).map((n) => [n.dataset.id, n]));
    const ids = new Set(list.map((i) => i.id));
    have.forEach((n, id) => {
      if (ids.has(id) || n.classList.contains("is-leaving")) return;
      n.classList.add("is-leaving");
      const done = () => n.remove();
      n.addEventListener("animationend", done, { once: true });
      setTimeout(done, 400);
    });
    list.forEach((item, idx) => {
      const n = have.get(item.id);
      if (n && !n.classList.contains("is-leaving")) return;
      const node = buildItem(item);
      node.style.setProperty("--i", Math.min(idx, 6));
      node.classList.add("is-new");
      ui.ul.append(node);
    });
    const has = list.length > 0;
    ui.ul.hidden = !has;
    ui.empty.hidden = has;
    ui.sub.hidden = !has;
    ui.sub.textContent = has ? `${fa(list.length)} محصول` : "";
    if (!has && !ui.empty.firstChild) {
      const art = el("span", "fav-empty-art");
      art.append(svg("heart", "fav-ico fav-ico-lg"));
      const msg = el("p", "fav-empty-text", "هنوز محصولی را علاقه‌مند نکردی");
      const hint = el("p", "fav-empty-hint", "روی قلب کارت هر محصول در منو بزن تا اینجا بماند.");
      const a = el("a", "fav-btn fav-btn-primary", "مشاهده منو");
      a.href = "menu.html";
      ui.empty.append(art, msg, hint, a);
    }
  };

  function openPopup(trigger) {
    if (isOpen) return;
    if (!ui.box) build();
    isOpen = true;
    lastFocus = trigger || document.activeElement;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("fav-lock");
    if (sbw > 0) document.documentElement.style.setProperty("--fav-sbw", sbw + "px");
    renderPopup();
    ui.box.inert = false;
    ui.overlay.classList.add("is-open");
    ui.box.classList.add("is-open");
    Array.from(ui.ul.children).forEach((n, i) => {
      n.style.setProperty("--i", Math.min(i, 6));
      n.classList.remove("is-new");
      void n.offsetWidth;
      n.classList.add("is-new");
    });
    setTimeout(() => ui.close.focus({ preventScroll: true }), 120);
  }

  function closePopup() {
    if (!isOpen) return;
    isOpen = false;
    ui.overlay.classList.remove("is-open");
    ui.box.classList.remove("is-open");
    setTimeout(() => {
      if (isOpen) return;
      ui.box.inert = true;
      document.documentElement.classList.remove("fav-lock");
      document.documentElement.style.removeProperty("--fav-sbw");
    }, 380);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus?.({ preventScroll: true });
    if (location.hash === "#favorites") history.replaceState(null, "", location.pathname + location.search);
  }

  function trap(e) {
    if (e.key !== "Tab") return;
    const f = Array.from(ui.box.querySelectorAll("a[href], button:not([disabled])")).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) closePopup(); });

  /* ---------- راه‌اندازی ---------- */
  const init = () => {
    decorateAll();
    const root = document.querySelector(".menu");
    if (root && "MutationObserver" in window) {
      let t = 0;
      new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(decorateAll); })
        .observe(root, { childList: true, subtree: true });
    }
    window.addEventListener("aram:fav", () => {
      document.querySelectorAll(".fav-heart").forEach(syncHeart);
      renderPopup();
    });
    /* هر لینک/دکمه‌ای با data-open-favorites یا href="#favorites" */
    document.addEventListener("click", (e) => {
      const a = e.target.closest('[data-open-favorites], a[href="#favorites"]');
      if (!a) return;
      e.preventDefault();
      document.body.classList.remove("nav-open");
      openPopup(a);
    });
    if (location.hash === "#favorites") openPopup(null);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
