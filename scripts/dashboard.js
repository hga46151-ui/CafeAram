/* پنل کاربری: نمایش اطلاعات کاربر واردشده (localStorage) و خروج */
(() => {
  const fa = (s) => String(s).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  let user = null;
  try {
    const users = JSON.parse(localStorage.getItem("aram-users") || "{}");
    user = users[localStorage.getItem("aram-session")] || null;
  } catch {}
  if (!user) {
    location.replace("auth.html");
    return;
  }

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("dashName", user.name);
  set("dashPhone", fa(`${user.phone.slice(0, 4)} ${user.phone.slice(4, 7)} ${user.phone.slice(7)}`));
  try {
    set("dashSince", new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" }).format(user.createdAt));
  } catch {}

  document.getElementById("dashLogout")?.addEventListener("click", () => {
    try { localStorage.removeItem("aram-session"); } catch {}
  });

  /* منوهای هنوز-ساخته‌نشده نباید صفحه را به بالا بپرانند */
  document.querySelectorAll('.dash-nav a[href="#"]').forEach((a) =>
    a.addEventListener("click", (e) => e.preventDefault()),
  );
})();
