/* توقف انیمیشن موج‌ها وقتی از دید خارج‌اند (برای سبک ماندن سایت) */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) =>
        e.target.classList.toggle("is-offscreen", !e.isIntersecting),
      ),
    { rootMargin: "120px 0px" },
  );
  document.querySelectorAll(".gallery, .contact").forEach((el) => io.observe(el));
})();
