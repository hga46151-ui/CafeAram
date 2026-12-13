(function () {
  "use strict";

  /* =====================================================================
     جستجوی نوبار — کافه آرام (همه‌ی صفحات)
     - با هر حرفی که کاربر تایپ می‌کند، فوری پیشنهاد نشان می‌دهد.
     - منبع پیشنهادها: محصولات منو، دسته‌بندی‌ها و صفحه‌ها/بخش‌های سایت.
     - در صفحه‌ی منو، محصولات از خود صفحه خوانده می‌شوند (اگر قیمت یا نام از
       API عوض شود، جستجو هم همان را نشان می‌دهد).
     - کیبورد: ↑ ↓ حرکت، Enter رفتن، Esc بستن، «/» برای رفتن به جستجو.
     ===================================================================== */

  if (window.__aramSearch) return;
  const actions = document.querySelector(".navbar-actions");
  if (!actions) return;
  window.__aramSearch = true;

  const PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const ON_MENU = PAGE === "menu.html";
  const MAX_RESULTS = 8;

  /* ---------- داده‌ها ---------- */
  const CATS = {
    "category-breakfast": { name: "صبحانه", kw: "نیمرو املت تخم مرغ عصرانه" },
    "category-dessert": { name: "دسر", kw: "شیرینی کیک شکلات" },
    "category-cold": { name: "نوشیدنی سرد", kw: "آیس آب میوه خنک شربت" },
    "category-coffee": { name: "قهوه", kw: "اسپرسو نوشیدنی گرم کافئین" },
  };

  const STATIC_PRODUCTS = [
    ["category-coffee", "قهوه شات", "۱۳۵٬۰۰۰ تومان", "./images/coffee-category.webp"],
    ["category-coffee", "اسپرسو", "۱۲۰٬۰۰۰ تومان", "./images/espresso.webp"],
    ["category-coffee", "آمریکانو", "۱۹۰٬۰۰۰ تومان", "./images/Amr.webp"],
    ["category-coffee", "کاپوچینو", "۱۶۵٬۰۰۰ تومان", "./images/cappuccino.webp"],
    ["category-coffee", "لاته", "۱۵۸٬۰۰۰ تومان", "./images/latte.jfif"],
    ["category-coffee", "ماچا", "۲۸۵٬۰۰۰ تومان", "./images/matcha.webp"],
    ["category-cold", "آیس لاته", "۲۳۰٬۰۰۰ تومان", "./images/iced-latte.webp"],
    ["category-cold", "آیس آمریکانو", "۲۵۳٬۰۰۰ تومان", "./images/IcyAmr.webp"],
    ["category-cold", "موهیتو", "۱۲۷٬۰۰۰ تومان", "./images/mojito.webp"],
    ["category-cold", "آب پرتغال", "۷۸٬۰۰۰ تومان", "./images/ab-portegal.webp"],
    ["category-cold", "آب سیب", "۴۰٬۰۰۰ تومان", "./images/apple-juice.webp"],
    ["category-cold", "آب طالبی", "۵۵٬۰۰۰ تومان", "./images/ab-ta.webp"],
    ["category-dessert", "چیزکیک", "۱۱۰٬۰۰۰ تومان", "./images/cheesecake.webp"],
    ["category-dessert", "براونی", "۲۶۷٬۰۰۰ تومان", "./images/brownie.webp"],
    ["category-dessert", "کروسان", "۱۳۵٬۰۰۰ تومان", "./images/croissant.webp"],
    ["category-dessert", "ترامیسو", "۹۵٬۰۰۰ تومان", "./images/tiramisu.webp"],
    ["category-dessert", "ژله", "۹۵٬۰۰۰ تومان", "./images/jelly.webp"],
    ["category-dessert", "باقلوا", "۲۴۵٬۰۰۰ تومان", "./images/baklava.webp"],
    ["category-breakfast", "صبحانه سنتی", "۳۴۶٬۰۰۰ تومان", "./images/traditional-breakfast.webp"],
    ["category-breakfast", "صبحانه فرنگی", "۶۸۵٬۰۰۰ تومان", "./images/continental-breakfast.webp"],
    ["category-breakfast", "نیمرو", "۳۶٬۰۰۰ تومان", "./images/fried-egg.webp"],
    ["category-breakfast", "نیمرو مشتی مرغی", "۱۳۰٬۰۰۰ تومان", "./images/chicken-omelette.webp"],
    ["category-breakfast", "املت مشتی", "۱۱۵٬۰۰۰ تومان", "./images/omelette.jfif"],
    ["category-breakfast", "صبحانه ایتالیایی", "۴۳۵٬۰۰۰ تومان", "./images/italian-breakfast.webp"],
  ];

  const PAGES = [
    { title: "خانه", sub: "صفحه‌ی اصلی", href: "index.html", kw: "اصلی شروع home" },
    { title: "منوی کافه", sub: "صفحه‌ی منو", href: "menu.html", kw: "منو غذا نوشیدنی لیست قیمت" },
    { title: "گالری", sub: "صفحه‌ی اصلی", href: "index.html#gallery", kw: "عکس تصاویر فضا" },
    { title: "درباره‌ی ما", sub: "صفحه‌ی اصلی", href: "index.html#about", kw: "داستان کافه معرفی" },
    { title: "نظرات مشتریان", sub: "صفحه‌ی اصلی", href: "index.html#reviews", kw: "نظر دیدگاه امتیاز" },
    { title: "رزرو میز", sub: "صفحه‌ی رزرو", href: "reservation.html", kw: "رزرو نوبت میز جا ثبت" },
    { title: "تماس با ما", sub: "پایین همین صفحه", href: "#footer", kw: "آدرس تلفن ساعت کار شماره نشانی" },
    { title: "ثبت‌نام / ورود", sub: "حساب کاربری", href: "auth.html", kw: "عضویت حساب کاربری login" },
  ];

  /* ---------- نرمال‌سازی متن فارسی ---------- */
  const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  function normChar(ch) {
    if (ch === "ي" || ch === "ى") return "ی";
    if (ch === "ك") return "ک";
    if (ch === "ۀ" || ch === "ة") return "ه";
    if (ch === "أ" || ch === "إ" || ch === "آ") return "ا";
    if (/[ً-ٰٟ‌‍‎‏]/.test(ch)) return "";
    const f = FA_DIGITS.indexOf(ch);
    if (f > -1) return String(f);
    const a = AR_DIGITS.indexOf(ch);
    if (a > -1) return String(a);
    return ch.toLowerCase();
  }
  const norm = (s) => Array.from(String(s || "")).map(normChar).join("").replace(/\s+/g, " ").trim();
  const squash = (s) => norm(s).replace(/\s+/g, "");

  /* ---------- فهرست جستجو ---------- */
  function readProducts() {
    const items = document.querySelectorAll(".menu-category .menu-item");
    if (ON_MENU && items.length) {
      return Array.from(items).map((el) => {
        const cat = el.closest(".menu-category");
        const img = el.querySelector("img");
        return {
          cat: cat ? cat.id : "",
          name: (el.querySelector("h2")?.textContent || "").trim(),
          price: (el.querySelector(".menu-item-price")?.textContent || "").trim(),
          img: img ? img.getAttribute("src") : "",
        };
      });
    }
    return STATIC_PRODUCTS.map(([cat, name, price, img]) => ({ cat, name, price, img }));
  }

  function buildIndex() {
    const list = [];
    readProducts().forEach((p) => {
      if (!p.name || !CATS[p.cat]) return;
      list.push({
        type: "product",
        title: p.name,
        sub: `${CATS[p.cat].name}${p.price ? " · " + p.price : ""}`,
        img: p.img,
        cat: p.cat,
        hay: [squash(p.name), squash(CATS[p.cat].name + " " + CATS[p.cat].kw)],
      });
    });
    Object.entries(CATS).forEach(([id, c]) => {
      list.push({
        type: "category",
        title: c.name,
        sub: "دسته‌بندی منو",
        cat: id,
        hay: [squash(c.name), squash(c.kw)],
      });
    });
    PAGES.forEach((p) => {
      list.push({
        type: "page",
        title: p.title,
        sub: p.sub,
        href: p.href,
        hay: [squash(p.title), squash(p.kw)],
      });
    });
    return list;
  }

  /* ---------- امتیازدهی ---------- */
  function search(query) {
    const tokens = norm(query).split(" ").filter(Boolean).map((t) => t.replace(/\s+/g, ""));
    if (!tokens.length) return [];
    const full = tokens.join("");
    const out = [];
    buildIndex().forEach((item) => {
      const [title, extra] = item.hay;
      let score = 0;
      for (const t of tokens) {
        let s = 0;
        if (title.startsWith(t)) s = 90;
        else if (title.includes(t)) s = 60;
        else if (extra.includes(t)) s = 30;
        if (!s) return; /* همه‌ی کلمه‌ها باید جایی پیدا شوند */
        score += s;
      }
      if (title === full) score += 60;
      else if (title.startsWith(full)) score += 40;
      score += { product: 3, category: 2, page: 1 }[item.type];
      out.push({ item, score });
    });
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, MAX_RESULTS).map((r) => r.item);
  }

  function suggestions() {
    const cats = ["category-breakfast", "category-dessert", "category-cold", "category-coffee"];
    const idx = buildIndex();
    const list = cats.map((id) => idx.find((i) => i.type === "category" && i.cat === id));
    list.push(idx.find((i) => i.type === "page" && i.href === "reservation.html"));
    return list.filter(Boolean);
  }

  /* ---------- برجسته‌کردن بخش مطابق ---------- */
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function highlight(title, query) {
    const chars = Array.from(title);
    let sq = "";
    const map = [];
    chars.forEach((ch, i) => {
      const n = normChar(ch);
      if (/\s/.test(ch)) return;
      for (let k = 0; k < n.length; k++) {
        sq += n[k];
        map.push(i);
      }
    });
    const marks = new Array(chars.length).fill(false);
    norm(query).split(" ").filter(Boolean).forEach((t) => {
      const at = sq.indexOf(t);
      if (at < 0) return;
      for (let k = at; k < at + t.length; k++) marks[map[k]] = true;
    });
    let html = "";
    let open = false;
    chars.forEach((ch, i) => {
      if (marks[i] && !open) {
        html += "<mark>";
        open = true;
      } else if (!marks[i] && open) {
        html += "</mark>";
        open = false;
      }
      html += esc(ch);
    });
    return html + (open ? "</mark>" : "");
  }

  /* ---------- ساخت رابط ---------- */
  const SVG = {
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    page:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/></svg>',
    category:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  };

  const root = document.createElement("div");
  root.className = "nav-search";
  root.setAttribute("role", "search");
  root.innerHTML = `
    <button type="button" class="nav-search-toggle" aria-label="جستجو" aria-expanded="false" aria-controls="navSearchPanel">${SVG.search}</button>
    <div class="nav-search-panel" id="navSearchPanel">
      <form class="nav-search-form" action="#" autocomplete="off">
        <span class="nav-search-glyph">${SVG.search}</span>
        <input type="search" class="nav-search-input" id="navSearchInput" placeholder="جستجو در منو و سایت…"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="navSearchList"
          aria-label="جستجو در منو و سایت" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" />
        <button type="button" class="nav-search-clear" aria-label="پاک کردن جستجو" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </form>
      <ul class="nav-search-list" id="navSearchList" role="listbox" aria-label="پیشنهادهای جستجو" hidden></ul>
    </div>
    <div class="nav-search-status" role="status" aria-live="polite"></div>`;
  actions.insertBefore(root, actions.firstChild);

  const toggle = root.querySelector(".nav-search-toggle");
  const form = root.querySelector(".nav-search-form");
  const input = root.querySelector(".nav-search-input");
  const clearBtn = root.querySelector(".nav-search-clear");
  const list = root.querySelector(".nav-search-list");
  const status = root.querySelector(".nav-search-status");

  let shown = []; /* آیتم‌های فعلی لیست */
  let active = -1;

  const wide = window.matchMedia("(min-width: 1100px)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function renderOption(item, i, q) {
    const thumb =
      item.type === "product" && item.img
        ? `<span class="nsr-thumb"><img src="${esc(item.img)}" alt="" loading="lazy" decoding="async" /></span>`
        : `<span class="nsr-thumb nsr-thumb-icon">${SVG[item.type] || SVG.page}</span>`;
    const title = q ? highlight(item.title, q) : esc(item.title);
    return `<li role="option" id="nsr-${i}" class="nsr" data-i="${i}" aria-selected="false">${thumb}<span class="nsr-text"><span class="nsr-title">${title}</span><span class="nsr-sub">${esc(item.sub)}</span></span></li>`;
  }

  function render() {
    const q = input.value;
    const has = norm(q).length > 0;
    clearBtn.hidden = !q;
    let html = "";
    if (!has) {
      shown = suggestions();
      html = `<li class="nsr-heading" role="presentation">پیشنهادها</li>` + shown.map((it, i) => renderOption(it, i, "")).join("");
    } else {
      shown = search(q);
      if (shown.length) {
        html = shown.map((it, i) => renderOption(it, i, q)).join("");
      } else {
        shown = suggestions();
        html =
          `<li class="nsr-empty" role="presentation">نتیجه‌ای برای «${esc(q.trim())}» پیدا نشد.<br/>این‌ها را ببینید:</li>` +
          shown.map((it, i) => renderOption(it, i, "")).join("");
      }
    }
    list.innerHTML = html;
    setActive(-1);
    status.textContent = has ? (shown.length ? `${shown.length} پیشنهاد` : "نتیجه‌ای پیدا نشد") : "";
  }

  function setActive(i) {
    const opts = list.querySelectorAll(".nsr");
    opts.forEach((o, k) => {
      const on = k === i;
      o.classList.toggle("is-active", on);
      o.setAttribute("aria-selected", on ? "true" : "false");
    });
    active = i;
    if (i >= 0 && opts[i]) {
      input.setAttribute("aria-activedescendant", opts[i].id);
      opts[i].scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function openList() {
    if (!list.hidden) return;
    render();
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }
  function closeList() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function openPanel() {
    root.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.remove("nav-open");
    input.focus();
    openList();
  }
  function closePanel(returnFocus) {
    closeList();
    if (wide.matches) return;
    root.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    if (returnFocus) toggle.focus();
  }

  /* ---------- رفتن به نتیجه ---------- */
  const behavior = () => (reduceMotion.matches ? "auto" : "smooth");

  function flash(el) {
    el.classList.remove("is-found");
    void el.offsetWidth;
    el.classList.add("is-found");
    window.setTimeout(() => el.classList.remove("is-found"), 2600);
  }

  function focusProduct(name, catId) {
    const want = squash(name);
    const items = Array.from(document.querySelectorAll(".menu-category .menu-item"));
    const el = items.find((it) => squash(it.querySelector("h2")?.textContent) === want);
    if (el) {
      el.scrollIntoView({ block: "center", behavior: behavior() });
      flash(el);
      return el;
    }
    const cat = document.getElementById(catId);
    if (cat) cat.scrollIntoView({ block: "start", behavior: behavior() });
    return null;
  }

  function scrollToHash(hash) {
    const target = document.querySelector(hash);
    if (!target) return false;
    target.scrollIntoView({ block: "start", behavior: behavior() });
    return true;
  }

  function go(item) {
    closePanel(false);
    input.blur();
    input.value = "";
    clearBtn.hidden = true;

    if (item.type === "product") {
      if (ON_MENU) focusProduct(item.title, item.cat);
      else location.href = `menu.html?find=${encodeURIComponent(item.title)}#${item.cat}`;
      return;
    }
    const href = item.type === "category" ? `menu.html#${item.cat}` : item.href;
    const [path, hash] = href.split("#");
    const samePage = !path || path.toLowerCase() === PAGE;
    if (samePage && hash && scrollToHash("#" + hash)) {
      history.replaceState(null, "", "#" + hash);
    } else if (samePage && !hash) {
      window.scrollTo({ top: 0, behavior: behavior() });
    } else {
      location.href = href;
    }
  }

  /* ---------- رویدادها ---------- */
  toggle.addEventListener("click", () => {
    if (root.classList.contains("is-open")) closePanel(true);
    else openPanel();
  });

  input.addEventListener("focus", openList);
  input.addEventListener("input", () => {
    if (list.hidden) openList();
    else render();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = shown[active >= 0 ? active : 0];
    if (target && (active >= 0 || norm(input.value))) go(target);
  });

  clearBtn.addEventListener("click", () => {
    input.value = "";
    render();
    input.focus();
  });

  input.addEventListener("keydown", (e) => {
    const n = shown.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) openList();
      if (!n) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive(active < 0 ? (step > 0 ? 0 : n - 1) : (active + step + n) % n);
    } else if (e.key === "Home" && !list.hidden && n) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && !list.hidden && n) {
      e.preventDefault();
      setActive(n - 1);
    } else if (e.key === "Escape") {
      if (!list.hidden) {
        e.preventDefault();
        closeList();
      } else if (input.value) {
        e.preventDefault();
        input.value = "";
        clearBtn.hidden = true;
      } else {
        closePanel(true);
      }
    }
  });

  /* ماوس: mousedown جلوی از دست رفتن فوکوس input را می‌گیرد */
  list.addEventListener("mousedown", (e) => e.preventDefault());
  list.addEventListener("mousemove", (e) => {
    const o = e.target.closest(".nsr");
    if (o && Number(o.dataset.i) !== active) setActive(Number(o.dataset.i));
  });
  list.addEventListener("click", (e) => {
    const o = e.target.closest(".nsr");
    if (o && shown[Number(o.dataset.i)]) go(shown[Number(o.dataset.i)]);
  });

  /* کلیک بیرون / رفتن فوکوس به بیرون */
  document.addEventListener("click", (e) => {
    if (!root.contains(e.target)) closePanel(false);
    if (e.target.closest && e.target.closest(".nav-toggle")) closePanel(false);
  });
  root.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) closePanel(false);
  });

  /* میان‌بر «/» */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    if (wide.matches) input.focus();
    else openPanel();
  });

  wide.addEventListener("change", () => {
    root.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    closeList();
  });

  /* ---------- رسیدن از صفحه‌ی دیگر با ?find=نام‌محصول ---------- */
  if (ON_MENU) {
    const find = new URLSearchParams(location.search).get("find");
    if (find) {
      const cat = location.hash.replace("#", "");
      let found = null;
      /* محصولات ممکن است بعد از لود از API دوباره ساخته شوند؛ فقط اگر کارت پیداشده از صفحه رفت، دوباره تلاش می‌کنیم */
      const run = () => {
        if (found && found.isConnected) return;
        found = focusProduct(find, cat);
      };
      const start = () => {
        window.setTimeout(run, 500);
        window.setTimeout(run, 1800);
      };
      if (document.readyState === "complete") start();
      else window.addEventListener("load", start, { once: true });
      history.replaceState(null, "", location.pathname + (cat ? "#" + cat : ""));
    }
  }
})();
