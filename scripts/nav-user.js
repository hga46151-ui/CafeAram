/* اگر کاربر ثبت‌نام کرده/وارد شده باشد، دکمه‌ی «ثبت نام/ ورود» نوبار
   به «منوی کاربری» (لینک به پنل) تبدیل می‌شود. */
(() => {
  let ok = false;
  try {
    const users = JSON.parse(localStorage.getItem("aram-users") || "{}");
    ok = !!users[localStorage.getItem("aram-session")];
  } catch {}
  if (!ok) return;
  document.querySelectorAll(".nav-cta").forEach((a) => {
    a.setAttribute("href", "dashboard.html");
    const label = a.querySelector(".nav-cta-label");
    if (label) label.textContent = "منوی کاربری";
  });
})();
