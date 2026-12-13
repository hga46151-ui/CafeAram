(function () {
  "use strict";

  const THEME_KEY = "cafe-arameh-theme";
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  /* ── Scroll reveal ── */
  function initReveal() {
    const targets = document.querySelectorAll(
      ".about, .review-card, .contact-card, .footer-credits, .menu-category, .section-title",
    );

    if (!targets.length) return;

    if (prefersReducedMotion) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    targets.forEach((el) => observer.observe(el));
  }

  /* ── Navbar shrink on scroll ── */
  function initNavbarScroll() {
    const navbar = document.getElementById("mainNavbar");
    if (!navbar) return;

    const onScroll = () => {
      navbar.classList.toggle("is-scrolled", window.scrollY > 60);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ── Mobile hamburger menu ── */
  function initMobileNav() {
    const toggle = document.querySelector(".nav-toggle");
    const overlay = document.getElementById("navOverlay");
    const navLinks = document.querySelectorAll(".div-nav .nav-item");

    if (!toggle) return;

    const closeNav = () => {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "باز کردن منو");
      if (overlay) overlay.setAttribute("aria-hidden", "true");
    };

    const openNav = () => {
      document.body.classList.add("nav-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "بستن منو");
      if (overlay) overlay.setAttribute("aria-hidden", "false");
    };

    toggle.addEventListener("click", () => {
      if (document.body.classList.contains("nav-open")) {
        closeNav();
      } else {
        openNav();
      }
    });

    if (overlay) {
      overlay.addEventListener("click", closeNav);
    }

    navLinks.forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNav();
    });

    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth > 768) closeNav();
      },
      { passive: true },
    );
  }

  /* ── Dark / light theme ── */
  function initTheme() {
    const toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;

    const applyTheme = (theme) => {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem(THEME_KEY, theme);
    };

    toggle.addEventListener("click", () => {
      const current =
        document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ── Page loader ── */
  function initLoader() {
    const loader = document.getElementById("pageLoader");
    if (!loader) return;

    const hide = () => {
      loader.classList.add("is-hidden");
      setTimeout(() => loader.remove(), 600);
    };

    const minTime = prefersReducedMotion ? 0 : 900;
    const start = Date.now();

    const tryHide = () => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, minTime - elapsed);
      setTimeout(hide, remaining);
    };

    if (document.readyState === "complete") {
      tryHide();
    } else {
      window.addEventListener("load", tryHide);
      setTimeout(hide, 4000);
    }
  }

  /* ── Float buttons (back-to-top + view menu) ── */
  function initFloatButton() {
    const floatBtns = document.querySelectorAll(".float, .float-menu");
    if (!floatBtns.length) return;

    const onScroll = () => {
      floatBtns.forEach((btn) => {
        btn.classList.toggle("is-visible", window.scrollY > 400);
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ── Hero background height sync (index page) ── */
  function initHeroSync() {
    const navbar = document.getElementById("mainNavbar");
    const hero = document.getElementById("hero");
    const heroMedia = document.getElementById("heroMedia");
    if (!navbar || !hero || !heroMedia) return;

    const sync = () => {
      const gap = parseFloat(getComputedStyle(navbar).marginTop) || 0;
      heroMedia.style.height =
        gap + navbar.offsetHeight + hero.offsetHeight + "px";
    };

    /* فقط وقتی «عرض» پنجره عوض شد دوباره حساب کن؛ resize ارتفاع‌محور
       (مثل جمع‌شدن نوار آدرس موبایل) نباید تصویر هیرو را بپراند */
    let lastW = window.innerWidth;
    sync();
    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        sync();
      },
      { passive: true },
    );
    window.addEventListener("load", sync);
  }

  /* ── Form submit feedback ── */
  function initForms() {
    document
      .querySelectorAll(".reservation-form, .auth-form")
      .forEach((form) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const btn = form.querySelector("[type='submit']");
          const originalText = btn.textContent;

          btn.textContent = "✓ ثبت شد!";
          btn.classList.add("is-success");
          btn.disabled = true;

          setTimeout(() => {
            btn.textContent = originalText;
            btn.classList.remove("is-success");
            btn.disabled = false;
            form.reset();
          }, 2500);
        });
      });
  }

  /* ── Smooth anchor offset for sticky navbar ── */
  function initAnchorScroll() {
    document.querySelectorAll('a[href*="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (!href || !href.includes("#")) return;

        const hash = href.startsWith("#") ? href : "#" + href.split("#")[1];
        if (hash === "#") return;

        const target = document.querySelector(hash);
        if (!target) return;

        if (
          href.startsWith("#") ||
          href.split("#")[0] === "" ||
          href.split("#")[0] === window.location.pathname.split("/").pop() ||
          href.split("#")[0].endsWith(window.location.pathname.split("/").pop())
        ) {
          e.preventDefault();
          document.body.classList.remove("nav-open");

          const navHeight =
            document.getElementById("mainNavbar")?.offsetHeight || 0;
          const top =
            target.getBoundingClientRect().top +
            window.scrollY -
            navHeight -
            12;

          window.scrollTo({ top, behavior: "smooth" });
        }
      });
    });
  }

  async function loadMenuProducts() {
    const menuCategories = document.querySelectorAll(".menu-category");

    // اگر این صفحه، صفحه منو نیست، کاری انجام نده
    if (!menuCategories.length) {
      return;
    }

    try {
      const response = await fetch("http://localhost:3000/api/products");

      if (!response.ok) {
        throw new Error("خطا در دریافت محصولات از سرور");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || "دریافت محصولات ناموفق بود");
      }

      console.log("Products loaded from API:", result.data);

      // ارتباط CategoryID دیتابیس با id بخش‌های menu.html
      const categoryMap = {
        1: "category-coffee",
        2: "category-cold",
        3: "category-dessert",
        4: "category-breakfast",
      };

      // نام فایل تصاویر محصولات
      const imageMap = {
        "قهوه شات": "./images/coffee-category.webp",
        اسپرسو: "./images/espresso.webp",
        آمریکانو: "./images/Amr.webp",
        کاپوچینو: "./images/cappuccino.webp",
        لاته: "./images/latte.jfif",
        ماچا: "./images/matcha.webp",

        "آیس لاته": "./images/iced-latte.webp",
        "آیس آمریکانو": "./images/IcyAmr.webp",
        موهیتو: "./images/mojito.webp",
        آبپرتغال: "./images/ab-portegal.webp",
        "آب سیب": "./images/apple-juice.webp",
        "آب طالبی": "./images/ab-ta.webp",

        "چیز کیک": "./images/cheesecake.webp",
        براونی: "./images/brownie.webp",
        کروسان: "./images/croissant.webp",
        ترامیسو: "./images/tiramisu.webp",
        ژله: "./images/jelly.webp",
        باقلوا: "./images/baklava.webp",

        "صبحانه سنتی": "./images/traditional-breakfast.webp",
        "صبحانه فرنگی": "./images/continental-breakfast.webp",
        نیمرو: "./images/fried-egg.webp",
        "نیمرو مشتی مرغی": "./images/chicken-omelette.webp",
        "املت مشتی": "./images/omelette.jfif",
        "صبحانه ایتالیایی": "./images/italian-breakfast.webp",
      };

      // فقط محصولاتی که Status آنها 1 است نمایش داده شوند
      const products = result.data.filter(
        (product) => String(product.Status) === "1",
      );

      // ابتدا اطلاعات فعلی HTML را پاک می‌کنیم
      menuCategories.forEach((category) => {
        const container = category.querySelector(".menu-items");

        if (container) {
          container.innerHTML = "";
        }
      });

      // ساخت کارت محصولات از اطلاعات دیتابیس
      products.forEach((product) => {
        const categoryId = categoryMap[product.CategoryID];

        if (!categoryId) {
          return;
        }

        const category = document.getElementById(categoryId);

        if (!category) {
          return;
        }

        const container = category.querySelector(".menu-items");

        if (!container) {
          return;
        }

        const figure = document.createElement("figure");
        figure.className = "menu-item";

        const image = document.createElement("img");
        image.src =
          product.Image ||
          imageMap[product.Name] ||
          "./images/logo-medallion (1).webp";
        image.alt = product.Name;
        image.className = "menu-item-image";

        const figcaption = document.createElement("figcaption");
        figcaption.className = "menu-item-text";

        const title = document.createElement("h2");
        title.textContent = product.Name;

        const price = document.createElement("p");
        price.className = "menu-item-price";
        price.textContent =
          Number(product.Price).toLocaleString("fa-IR") + " تومان";

        figcaption.appendChild(title);
        figcaption.appendChild(price);

        figure.appendChild(image);
        figure.appendChild(figcaption);

        container.appendChild(figure);
      });
    } catch (error) {
      console.error("Error loading menu products:", error);
    }
  }

  /* ── دکور تزئینی فوتر (موقعیت، ساعت، تلفن، ایمیل، فنجان، دانه قهوه) ── */
  function initFooterDeco() {
    const footer = document.querySelector(".contact");
    if (!footer || footer.querySelector(".footer-deco")) return;

    const NS = "http://www.w3.org/2000/svg";
    const layer = document.createElement("div");
    layer.className = "footer-deco";
    layer.setAttribute("aria-hidden", "true");

    layer.innerHTML = `
      <svg width="0" height="0" style="position:absolute" focusable="false"><defs>
        <symbol id="fd-pin" viewBox="0 0 64 64"><path d="M32 60C19 45 11 35 11 25a21 21 0 0 1 42 0c0 10-8 20-21 35z"/><circle cx="32" cy="25" r="7.5"/></symbol>
        <symbol id="fd-clock" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26"/><path d="M32 10v4M32 50v4M10 32h4M50 32h4"/><path d="M32 32V20"/><path class="minute" d="M32 32l11 7"/></symbol>
        <symbol id="fd-phone" viewBox="0 0 64 64"><path d="M14 8l9-2 6 13-6 5a34 34 0 0 0 16 16l5-6 13 6-2 9c-1 4-5 6-9 5C27 49 12 32 8 17c-1-5 2-8 6-9z"/><g class="waves"><path d="M42 10a14 14 0 0 1 12 12M40 19a7 7 0 0 1 5 5"/></g></symbol>
        <symbol id="fd-mail" viewBox="0 0 64 64"><rect x="7" y="14" width="50" height="36" rx="4"/><path d="M8 17l24 20 24-20"/></symbol>
        <symbol id="fd-cup" viewBox="0 0 64 64"><path d="M10 26h34v10a16 16 0 0 1-16 16h-2A16 16 0 0 1 10 36z"/><path d="M44 30h4a6 6 0 0 1 0 12h-5M6 58h46"/><g class="steam"><path d="M20 20c-4-5 4-7 0-13M30 20c-4-5 4-7 0-13M40 20c-4-5 4-7 0-13"/></g></symbol>
        <symbol id="fd-star" viewBox="0 0 64 64"><path d="M32 6l7.5 17 18.5 1.6-14 12.2 4.2 18.2L32 45l-16.2 10 4.2-18.2L6 24.6 24.5 23z"/></symbol>
        <symbol id="fd-bean" viewBox="0 0 48 48"><ellipse cx="24" cy="24" rx="12" ry="19" transform="rotate(35 24 24)"/><path d="M16 37c9-8 5-16 15-25"/></symbol>
      </defs></svg>`;

    /* [نماد، کلاس مکان] — مکان‌ها در CSS تعریف شده‌اند */
    const items = [
      ["pin", "a1"],
      ["clock", "a2"],
      ["bean", "a3"],
      ["star", "a4"],
      ["phone", "a5"],
      ["bean", "a6"],
      ["mail", "b1"],
      ["bean", "b2"],
      ["pin", "b3"],
      ["star", "b4"],
      ["clock", "b5"],
      ["bean", "b6"],
      ["cup", "f1 far"],
      ["bean", "f2 far"],
      ["phone", "f3 far"],
      ["star", "f4 far"],
      ["mail", "f5 far"],
      ["bean", "f6 far"],
      ["pin", "f7 far"],
      ["star", "f8 far"],
      ["bean", "g1 gap"],
      ["star", "g2 gap"],
      ["bean", "g3 gap"],
    ];

    items.forEach(([name, cls]) => {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", `fd fd-${name} ${cls}`);
      svg.setAttribute("viewBox", name === "bean" ? "0 0 48 48" : "0 0 64 64");
      const use = document.createElementNS(NS, "use");
      use.setAttribute("href", `#fd-${name}`);
      svg.appendChild(use);
      layer.appendChild(svg);
    });

    footer.prepend(layer);

    if (
      "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      new IntersectionObserver(
        ([entry]) => footer.classList.toggle("is-live", entry.isIntersecting),
        { threshold: 0 },
      ).observe(footer);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadMenuProducts();
    initReveal();
    initNavbarScroll();
    initMobileNav();
    initTheme();
    initLoader();
    initFloatButton();
    initHeroSync();
    initForms();
    initAnchorScroll();
    initFooterDeco();
  });
})();
