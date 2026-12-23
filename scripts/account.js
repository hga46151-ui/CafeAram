/* =====================================================================
   حساب کاربری: پاپ‌آپ «اطلاعات شخصی» + پاپ‌آپ تأیید خروج + پیام خروج در صفحه‌ی اصلی
   داده‌ها: localStorage (aram-users / aram-session) — همان سیستم ورود موقت
   ===================================================================== */
(() => {
  const USERS = "aram-users";
  const SESSION = "aram-session";
  const FLASH = "aram-flash";

  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const del = (k) => { try { localStorage.removeItem(k); } catch {} };
  const users = () => { try { return JSON.parse(get(USERS) || "{}"); } catch { return {}; } };
  const phone = () => { const p = get(SESSION); return p && users()[p] ? p : null; };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const fa = (s) => String(s).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const svgIcon = (path, cls = "acc-ico") => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.9");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", cls);
    s.innerHTML = path;
    return s;
  };
  const P = {
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.6 3.8-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/>',
    out: '<path d="M14 4.5h3.5A2 2 0 0 1 19.5 6.5v11a2 2 0 0 1-2 2H14"/><path d="M10 8l-4 4 4 4M6 12h9.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };

  const hash = async (text) => {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch { return "plain:" + text; }
  };

  /* ---------- زیرساخت پاپ‌آپ (مشترک) ---------- */
  const lockOn = () => {
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("acc-lock");
    if (sbw > 0) document.documentElement.style.setProperty("--acc-sbw", sbw + "px");
  };
  const lockOff = () => {
    document.documentElement.classList.remove("acc-lock");
    document.documentElement.style.removeProperty("--acc-sbw");
  };

  /* هر پاپ‌آپ: { overlay, box, open(trigger), close() } */
  const makeModal = ({ id, role = "dialog", closeOnOverlay = true, initialFocus }) => {
    const overlay = el("div", "acc-overlay");
    overlay.setAttribute("aria-hidden", "true");
    const box = el("section", "acc-dialog");
    box.id = id;
    box.setAttribute("role", role);
    box.setAttribute("aria-modal", "true");
    box.inert = true;
    document.body.append(overlay, box);

    const m = { overlay, box, isOpen: false, last: null, onClose: null };
    m.open = (trigger) => {
      if (m.isOpen) return;
      m.isOpen = true;
      m.last = trigger || document.activeElement;
      lockOn();
      box.inert = false;
      overlay.classList.add("is-open");
      box.classList.add("is-open");
      setTimeout(() => (initialFocus?.() || box).focus?.({ preventScroll: true }), 140);
    };
    m.close = () => {
      if (!m.isOpen) return;
      m.isOpen = false;
      overlay.classList.remove("is-open");
      box.classList.remove("is-open");
      setTimeout(() => {
        if (m.isOpen) return;
        box.inert = true;
        lockOff();
      }, 380);
      if (m.last && document.contains(m.last)) m.last.focus?.({ preventScroll: true });
      m.onClose?.();
    };
    if (closeOnOverlay) overlay.addEventListener("click", m.close);
    box.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); m.close(); return; }
      if (e.key !== "Tab") return;
      const f = Array.from(box.querySelectorAll("a[href], button:not([disabled]), input, summary")).filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    return m;
  };

  const head = (titleId, title, sub, onClose) => {
    const h = el("header", "acc-head");
    const t = el("div", "acc-head-text");
    const h2 = el("h2", "acc-title", title);
    h2.id = titleId;
    t.append(h2);
    if (sub) t.append(el("p", "acc-sub", sub));
    const c = el("button", "acc-close");
    c.type = "button";
    c.setAttribute("aria-label", "بستن");
    c.append(svgIcon(P.close));
    c.addEventListener("click", onClose);
    h.append(t, c);
    return { h, close: c };
  };

  /* فیلد با برچسب همیشه‌دیدنی + اعتبارسنجی بعد از اولین blur */
  const field = ({ id, label, type = "text", autocomplete, hint, placeholder, readOnly, value = "", validate }) => {
    const wrap = el("div", "acc-field");
    const lab = el("label", null, label);
    lab.htmlFor = id;
    const input = el("input");
    input.id = id;
    input.name = id;
    input.type = type;
    input.value = value;
    if (autocomplete) input.autocomplete = autocomplete;
    if (placeholder) input.placeholder = placeholder;
    if (readOnly) { input.readOnly = true; wrap.classList.add("is-readonly"); }
    const msg = el("p", "acc-msg");
    msg.id = id + "-msg";
    msg.hidden = !hint;
    if (hint) msg.textContent = hint;
    input.setAttribute("aria-describedby", msg.id);
    wrap.append(lab, input, msg);

    const f = { wrap, input, touched: false, hint };
    f.check = () => {
      const err = validate ? validate(input.value) : "";
      wrap.classList.toggle("has-error", !!err);
      input.toggleAttribute("aria-invalid", !!err);
      if (err) input.setAttribute("aria-invalid", "true");
      msg.textContent = err || hint || "";
      msg.hidden = !(err || hint);
      msg.setAttribute("role", err ? "alert" : "note");
      return !err;
    };
    f.clear = () => {
      wrap.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
      msg.textContent = hint || "";
      msg.hidden = !hint;
      msg.setAttribute("role", "note");
    };
    input.addEventListener("blur", () => { f.touched = true; f.check(); });
    input.addEventListener("focus", () => { if (wrap.classList.contains("has-error")) f.clear(); });
    input.addEventListener("input", () => { if (wrap.classList.contains("has-error")) f.clear(); });
    return f;
  };

  /* =====================================================================
     ۱) پاپ‌آپ «اطلاعات شخصی»
     ===================================================================== */
  let profileModal = null;

  const memberSince = (ts) => {
    try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric" }).format(ts); }
    catch { return ""; }
  };

  const buildProfile = () => {
    const user = users()[phone()];
    if (!user) return null;

    const nameF = field({
      id: "prof-name", label: "نام و نام خانوادگی", autocomplete: "name", value: user.name,
      validate: (v) => (v.trim().length < 3 ? "نام و نام خانوادگی را کامل بنویس." : ""),
    });
    const emailF = field({
      id: "prof-email", label: "ایمیل (اختیاری)", type: "email", autocomplete: "email", value: user.email || "",
      placeholder: "name@example.com", hint: "برای اطلاع‌رسانی رزروها استفاده می‌شود.",
      validate: (v) => (v.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "ایمیل را مثل name@example.com بنویس." : ""),
    });
    const phoneF = field({
      id: "prof-phone", label: "شماره موبایل", value: fa(user.phone), readOnly: true,
      hint: "شماره‌ی موبایل شناسه‌ی ورود توست و تغییر نمی‌کند.",
    });
    phoneF.input.dir = "ltr";

    const m = makeModal({ id: "profileDialog", closeOnOverlay: false, initialFocus: () => nameF.input });
    m.box.setAttribute("aria-labelledby", "profTitle");
    const { h } = head("profTitle", "اطلاعات شخصی", `عضو از ${memberSince(user.createdAt)}`, m.close);

    const body = el("div", "acc-body");
    const form = el("form", "acc-form");
    form.noValidate = true;
    const status = el("p", "acc-status");
    status.setAttribute("role", "status");
    const save = el("button", "acc-btn acc-btn-primary", "ذخیره تغییرات");
    save.type = "submit";
    const row = el("div", "acc-actions");
    row.append(save);
    form.append(nameF.wrap, phoneF.wrap, emailF.wrap, status, row);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      status.textContent = "";
      const bad = [nameF, emailF].filter((f) => { f.touched = true; return !f.check(); });
      if (bad.length) { bad[0].input.focus(); return; }
      const all = users();
      const u = all[user.phone];
      u.name = nameF.input.value.trim().replace(/\s+/g, " ");
      u.email = emailF.input.value.trim();
      set(USERS, JSON.stringify(all));
      const dn = document.getElementById("dashName");
      if (dn) dn.textContent = u.name;
      status.textContent = "تغییرات ذخیره شد.";
      status.classList.remove("is-pop"); void status.offsetWidth; status.classList.add("is-pop");
    });
    [nameF, emailF].forEach((f) => f.input.addEventListener("input", () => { status.textContent = ""; }));

    /* تغییر رمز عبور */
    const det = el("details", "acc-more");
    const sum = el("summary", null, "تغییر رمز عبور");
    const pf = el("form", "acc-form");
    pf.noValidate = true;
    const curF = field({ id: "pw-cur", label: "رمز عبور فعلی", type: "password", autocomplete: "current-password",
      validate: (v) => (!v ? "رمز عبور فعلی را وارد کن." : "") });
    const newF = field({ id: "pw-new", label: "رمز عبور جدید", type: "password", autocomplete: "new-password",
      hint: "حداقل ۶ نویسه.", validate: (v) => (v.length < 6 ? "رمز جدید حداقل ۶ نویسه باشد." : "") });
    const repF = field({ id: "pw-rep", label: "تکرار رمز عبور جدید", type: "password", autocomplete: "new-password",
      validate: (v) => (v !== newF.input.value ? "تکرار رمز با رمز جدید یکی نیست." : "") });
    const pstatus = el("p", "acc-status");
    pstatus.setAttribute("role", "status");
    const pbtn = el("button", "acc-btn acc-btn-ghost", "تغییر رمز عبور");
    pbtn.type = "submit";
    const prow = el("div", "acc-actions");
    prow.append(pbtn);
    pf.append(curF.wrap, newF.wrap, repF.wrap, pstatus, prow);
    det.append(sum, pf);

    pf.addEventListener("submit", async (e) => {
      e.preventDefault();
      pstatus.textContent = "";
      pstatus.classList.remove("is-error");
      const bad = [curF, newF, repF].filter((f) => { f.touched = true; return !f.check(); });
      if (bad.length) { bad[0].input.focus(); return; }
      const all = users();
      const u = all[user.phone];
      if (u.pass !== (await hash(curF.input.value))) {
        curF.wrap.classList.add("has-error");
        curF.input.setAttribute("aria-invalid", "true");
        const msg = curF.wrap.querySelector(".acc-msg");
        msg.textContent = "رمز عبور فعلی درست نیست.";
        msg.hidden = false;
        msg.setAttribute("role", "alert");
        curF.input.focus();
        return;
      }
      u.pass = await hash(newF.input.value);
      set(USERS, JSON.stringify(all));
      pf.reset();
      [curF, newF, repF].forEach((f) => f.clear());
      pstatus.textContent = "رمز عبور تغییر کرد.";
      pstatus.classList.remove("is-pop"); void pstatus.offsetWidth; pstatus.classList.add("is-pop");
    });

    body.append(form, det);
    m.box.append(h, body);
    m.onClose = () => { profileModal = null; setTimeout(() => { m.overlay.remove(); m.box.remove(); }, 420); };
    return m;
  };

  const openProfile = (trigger) => {
    if (profileModal?.isOpen) return;
    profileModal = buildProfile();
    if (profileModal) profileModal.open(trigger);
  };

  /* =====================================================================
     ۲) پاپ‌آپ تأیید خروج — «خیر» پررنگ‌تر از «بله» است
     ===================================================================== */
  let logoutModal = null;
  const openLogout = (trigger) => {
    if (logoutModal?.isOpen) return;
    let stay;
    const m = makeModal({ id: "logoutDialog", role: "alertdialog", initialFocus: () => stay });
    m.box.classList.add("acc-dialog-sm");
    m.box.setAttribute("aria-labelledby", "outTitle");
    m.box.setAttribute("aria-describedby", "outDesc");

    const art = el("span", "acc-confirm-art");
    art.append(svgIcon(P.out, "acc-ico acc-ico-lg"));
    const title = el("h2", "acc-title acc-title-c", "از حساب کاربری خارج می‌شوی؟");
    title.id = "outTitle";
    const desc = el("p", "acc-desc", "برای ورود دوباره باید شماره‌ی موبایل و رمز عبورت را وارد کنی. سبد خرید و علاقه‌مندی‌هایت در حسابت می‌مانند.");
    desc.id = "outDesc";

    stay = el("button", "acc-btn acc-btn-primary acc-btn-lg", "خیر، می‌مانم");
    stay.type = "button";
    const yes = el("button", "acc-btn acc-btn-quiet", "بله، خارج می‌شوم");
    yes.type = "button";
    const row = el("div", "acc-actions acc-actions-stack");
    row.append(stay, yes);

    const wrap = el("div", "acc-confirm");
    wrap.append(art, title, desc, row);
    m.box.append(wrap);

    stay.addEventListener("click", m.close);
    yes.addEventListener("click", () => {
      del(SESSION);
      set(FLASH, "logout");
      location.href = "index.html";
    });
    m.onClose = () => { logoutModal = null; setTimeout(() => { m.overlay.remove(); m.box.remove(); }, 420); };
    logoutModal = m;
    m.open(trigger);
  };

  /* =====================================================================
     ۳) پیام خروج در صفحه‌ی اصلی با نوار زمان ۵ ثانیه‌ای
     ===================================================================== */
  const SECONDS = 5;
  const showToast = (message, SECONDS) => {
    const t = el("div", "acc-toast");
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    const row = el("div", "acc-toast-row");
    const ic = el("span", "acc-toast-ico");
    ic.append(svgIcon(P.check));
    const txt = el("p", "acc-toast-text", message);
    const x = el("button", "acc-toast-close");
    x.type = "button";
    x.setAttribute("aria-label", "بستن پیام");
    x.append(svgIcon(P.close));
    row.append(ic, txt, x);
    const bar = el("span", "acc-toast-bar");
    bar.setAttribute("aria-hidden", "true");
    bar.style.setProperty("--dur", SECONDS + "s");
    t.append(row, bar);
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add("is-in"));

    let done = false;
    const hide = () => {
      if (done) return;
      done = true;
      t.classList.remove("is-in");
      t.classList.add("is-out");
      setTimeout(() => t.remove(), 450);
    };
    x.addEventListener("click", hide);
    bar.addEventListener("animationend", hide);
    setTimeout(hide, SECONDS * 1000 + 600); /* پشتیبان، اگر انیمیشن اجرا نشد */
  };

  const showLogoutToast = () =>
    showToast("از حساب خود خارج شدید، در قسمت ورود دوباره می‌توانید وارد حساب شوید", 5);
  const showLoginToast = () => showToast("تبریک! \u{1F389} با موفقیت وارد حسابت شدی", 6);

  /* =====================================================================
     ۴) پاپ‌آپ خوش‌آمد بعد از ساخت حساب (بدون زمان؛ فقط با ضربدر/Esc/پس‌زمینه بسته می‌شود)
     ===================================================================== */
  const showWelcome = () => {
    let btn;
    const m = makeModal({ id: "welcomeDialog", initialFocus: () => btn });
    m.box.classList.add("acc-dialog-sm", "acc-welcome");
    m.box.setAttribute("aria-labelledby", "welTitle");
    m.box.setAttribute("aria-describedby", "welDesc");
    btn = el("button", "acc-close acc-welcome-close");
    btn.type = "button";
    btn.setAttribute("aria-label", "بستن");
    btn.append(svgIcon(P.close));
    btn.addEventListener("click", m.close);
    const title = el("h2", "acc-title acc-title-c", "تبریک! \u{1F389}");
    title.id = "welTitle";
    const big = el("p", "acc-welcome-lead", "حالا یک حساب کاربری کافه آرام داری!");
    const desc = el("p", "acc-desc acc-welcome-desc", "می‌توانی منوی کافه را مشاهده کنی، به صورت آنلاین میز خودت را داخل کافه آرام رزرو کنی و داخل منوی کاربری، تاریخچه‌ی فعالیت‌ها و اطلاعاتت را داشته باشی!");
    desc.id = "welDesc";
    const wrap = el("div", "acc-confirm");
    wrap.append(title, big, desc);
    m.box.append(btn, wrap);
    m.onClose = () => { setTimeout(() => { m.overlay.remove(); m.box.remove(); }, 420); };
    m.open(null);
  };

  /* ---------- اتصال ---------- */
  const init = () => {
    const flash = get(FLASH);
    if ((flash === "login" || flash === "register") && phone()) {
      del(FLASH);
      if (flash === "login") showLoginToast();
      else showWelcome();
    }
    if (flash === "logout") {
      del(FLASH);
      if (!phone()) showLogoutToast();
    }

    document.addEventListener("click", (e) => {
      const p = e.target.closest('[data-open-profile], a[href="#profile"]');
      if (p) { e.preventDefault(); openProfile(p); return; }
      const o = e.target.closest("#dashLogout");
      if (o) { e.preventDefault(); openLogout(o); }
    });
    if (location.hash === "#profile" && phone()) openProfile(null);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
