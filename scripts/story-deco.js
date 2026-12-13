(function () {
  "use strict";

  /* دکور بخش «درباره ما / نظرات»: انیمیشن فقط وقتی بخش در دید است */
  const story = document.querySelector(".story");
  if (!story || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  new IntersectionObserver(
    ([entry]) => story.classList.toggle("is-live", entry.isIntersecting),
    { threshold: 0 },
  ).observe(story);
})();
