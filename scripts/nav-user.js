/* وقتی کاربر وارد شده باشد، دکمه حساب کاربری به داشبورد هدایت می‌شود.
   در نوبار فقط آیکون نمایش داده می‌شود و نوشته کنار آن حذف خواهد شد. */
(() => {
  let ok = false;
  try {
    const users = JSON.parse(localStorage.getItem("aram-users") || "{}");
    ok = !!users[localStorage.getItem("aram-session")];
  } catch {}

  if (!ok) return;

  document.querySelectorAll(".nav-cta").forEach((a) => {
    a.setAttribute("href", "dashboard.html");
    a.setAttribute("aria-label", "حساب کاربری");
    a.setAttribute("title", "حساب کاربری");

    // حذف نوشته و فضای مربوط به آن؛ آیکون باقی می‌ماند.
    a.querySelector(".nav-cta-label")?.remove();
  });
})();
