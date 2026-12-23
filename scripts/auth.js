/* ثبت‌نام و ورود موقت (بدون دیتابیس): داده‌ها فقط در localStorage مرورگر نگه‌داری می‌شوند.
   کلیدها: aram-users (همه‌ی حساب‌ها) و aram-session (شماره‌ی کاربر واردشده). */
(() => {
  const USERS = "aram-users";
  const SESSION = "aram-session";

  const read = (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
  };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ارقام فارسی/عربی → لاتین؛ فقط ارقام نگه داشته می‌شود */
  const digits = (s) =>
    String(s || "")
      .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
      .replace(/\D/g, "");
  const normPhone = (s) => {
    let d = digits(s);
    if (d.startsWith("98") && d.length === 12) d = "0" + d.slice(2);
    if (d.length === 10 && d[0] === "9") d = "0" + d;
    return /^09\d{9}$/.test(d) ? d : "";
  };

  const hash = async (text) => {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return "plain:" + text; /* مرورگرهایی که crypto.subtle ندارند (مثلاً file://) */
    }
  };

  /* اگر قبلاً وارد شده، مستقیم به پنل */
  const sessionPhone = () => { try { return localStorage.getItem(SESSION); } catch { return null; } };
  if (sessionPhone() && read(USERS, {})[sessionPhone()]) {
    location.replace("dashboard.html");
    return;
  }

  /* register-hash: لینک auth.html#register تب ثبت‌نام را باز می‌کند */
  if (location.hash === "#register") {
    const r = document.getElementById("tab-register");
    if (r) r.checked = true;
  }

  const showError = (form, msg) => {
    let box = form.querySelector(".auth-error");
    if (!box) {
      box = document.createElement("p");
      box.className = "auth-error";
      box.setAttribute("role", "alert");
      box.style.cssText = "margin:1rem 0 0;color:#a3411a;font-size:1.4rem;font-weight:700;min-height:2rem";
      form.querySelector(".auth-submit").before(box);
    }
    box.textContent = msg;
  };

  const enter = (phone, flash) => {
    try { localStorage.setItem(SESSION, phone); if (flash) localStorage.setItem("aram-flash", flash); } catch {}
    location.href = "dashboard.html";
  };

  const bind = (sel, handler) => {
    const form = document.querySelector(sel);
    if (!form) return;
    /* capture + stopImmediatePropagation: هندلر عمومی «✓ ثبت شد» در animations.js اجرا نشود */
    form.addEventListener(
      "submit",
      async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        showError(form, "");
        await handler(form);
      },
      true,
    );
  };

  bind(".auth-form-register", async (form) => {
    const name = form.querySelector("#register-name").value.trim().replace(/\s+/g, " ");
    const phone = normPhone(form.querySelector("#register-phone").value);
    const pass = form.querySelector("#register-password").value;
    const again = form.querySelector("#register-password-confirm").value;
    if (name.length < 3) return showError(form, "نام و نام خانوادگی را کامل وارد کنید.");
    if (!phone) return showError(form, "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.");
    if (pass.length < 6) return showError(form, "رمز عبور حداقل ۶ نویسه باشد.");
    if (pass !== again) return showError(form, "رمز عبور و تکرارش یکی نیست.");
    const users = read(USERS, {});
    if (users[phone]) return showError(form, "با این شماره قبلاً ثبت‌نام شده است. وارد شوید.");
    users[phone] = { name, phone, pass: await hash(pass), createdAt: Date.now() };
    write(USERS, users);
    enter(phone, "register");
  });

  bind(".auth-form-login", async (form) => {
    const phone = normPhone(form.querySelector("#login-phone").value);
    const pass = form.querySelector("#login-password").value;
    const user = phone && read(USERS, {})[phone];
    if (!user || user.pass !== (await hash(pass)))
      return showError(form, "شماره یا رمز عبور درست نیست.");
    enter(phone, "login");
  });
})();
