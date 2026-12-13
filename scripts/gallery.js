(function () {
  "use strict";

  const grid = document.querySelector(".gallery-grid");
  if (!grid) return;

  const items = Array.from(grid.querySelectorAll(".gallery-item"));
  if (!items.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const toFa = (n) => Number(n).toLocaleString("fa-IR");

  /* ── ورود هنگام اسکرول: fade + translate، سریع و بدون تأخیر طولانی ── */
  function initReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

    grid.classList.add("is-armed");

    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.style.transitionDelay = `${Math.min(order, 5) * 50}ms`;
          el.classList.add("is-visible");
          order += 1;
          observer.unobserve(el);
          el.addEventListener(
            "transitionend",
            () => (el.style.transitionDelay = ""),
            { once: true },
          );
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" },
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ── لایت‌باکس ── */
  const icons = {
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  };

  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "نمایش بزرگ تصاویر گالری");
  box.innerHTML = `
    <button type="button" class="lightbox-btn lightbox-close" aria-label="بستن" aria-describedby="lb-tip-close">${icons.close}<span class="lightbox-tip" id="lb-tip-close" role="tooltip">بستن</span></button>
    <p class="lightbox-counter" aria-live="polite"></p>
    <button type="button" class="lightbox-btn lightbox-prev" aria-label="تصویر قبلی" aria-describedby="lb-tip-prev">${icons.prev}<span class="lightbox-tip" id="lb-tip-prev" role="tooltip">تصویر قبلی</span></button>
    <figure class="lightbox-figure"><img class="lightbox-img" alt="" draggable="false" /></figure>
    <button type="button" class="lightbox-btn lightbox-next" aria-label="تصویر بعدی" aria-describedby="lb-tip-next">${icons.next}<span class="lightbox-tip" id="lb-tip-next" role="tooltip">تصویر بعدی</span></button>
  `;
  document.body.appendChild(box);

  const imgEl = box.querySelector(".lightbox-img");
  const counter = box.querySelector(".lightbox-counter");
  const btnClose = box.querySelector(".lightbox-close");
  const btnPrev = box.querySelector(".lightbox-prev");
  const btnNext = box.querySelector(".lightbox-next");

  let current = 0;
  let opener = null;
  let closeTimer = 0;

  const isOpen = () => box.classList.contains("is-open");
  const wrap = (i) => (i + items.length) % items.length;

  function show(index) {
    current = wrap(index);
    const link = items[current];
    const thumb = link.querySelector("img");
    const src = link.getAttribute("href");

    imgEl.classList.remove("is-ready");
    counter.textContent = `${toFa(current + 1)} از ${toFa(items.length)}`;

    const loader = new Image();
    loader.onload = loader.onerror = () => {
      if (!isOpen() || items[current] !== link) return;
      imgEl.src = src;
      imgEl.alt = thumb ? thumb.alt : "";
      // یک فریم بعد، تا ترنزیشن ورود اجرا شود
      requestAnimationFrame(() => imgEl.classList.add("is-ready"));
    };
    loader.src = src;

    // پیش‌بارگذاری همسایه‌ها
    [current - 1, current + 1].forEach((i) => {
      const pre = new Image();
      pre.src = items[wrap(i)].getAttribute("href");
    });
  }

  function open(index, trigger) {
    window.clearTimeout(closeTimer);
    opener = trigger || null;
    document.documentElement.classList.add("lightbox-open");
    box.classList.add("is-open");
    show(index);
    btnClose.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen()) return;
    box.classList.remove("is-open");
    imgEl.classList.remove("is-ready");
    document.documentElement.classList.remove("lightbox-open");
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
  }

  const next = () => show(current + 1);
  const prev = () => show(current - 1);

  items.forEach((link, i) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      open(i, link);
    });
  });

  btnClose.addEventListener("click", close);
  btnNext.addEventListener("click", next);
  btnPrev.addEventListener("click", prev);

  // کلیک بیرون از تصویر (روی پس‌زمینه یا قاب) = بستن
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.classList.contains("lightbox-figure")) {
      close();
    }
  });

  // کیبورد (در RTL: چپ = بعدی، راست = قبلی) + تله فوکوس
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "ArrowLeft":
        e.preventDefault();
        next();
        break;
      case "ArrowRight":
        e.preventDefault();
        prev();
        break;
      case "Tab": {
        const focusables = [btnClose, btnPrev, btnNext];
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        const step = e.shiftKey ? -1 : 1;
        focusables[
          (idx + step + focusables.length) % focusables.length
        ].focus();
        break;
      }
    }
  });

  // سوایپ لمسی: کشیدن به چپ = بعدی (جهت RTL)
  let startX = 0;
  let startY = 0;
  let tracking = false;

  box.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true },
  );

  box.addEventListener(
    "touchend",
    (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        dx < 0 ? next() : prev();
      }
    },
    { passive: true },
  );

  /* ── دکور: انیمیشن فقط وقتی گالری در دید است ── */
  function initDeco() {
    const section = document.querySelector(".gallery");
    if (!section || reduceMotion.matches || !("IntersectionObserver" in window))
      return;
    new IntersectionObserver(
      ([entry]) => section.classList.toggle("is-live", entry.isIntersecting),
      { threshold: 0 },
    ).observe(section);
  }

  initReveal();
  initDeco();
})();
