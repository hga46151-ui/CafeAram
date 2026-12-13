(function () {
  "use strict";

  /* =====================================================================
     انیمیشن دم‌آوری قهوه — کافه آرام
     قوری (بالا، راست) ← جریان پیوسته در حاشیه راست صفحه ← فنجان (پایین، قبل از فوتر)

     - فقط SVG + CSS (بدون کتابخانه)؛ جاوااسکریپت فقط موقعیت‌ها را حساب می‌کند.
     - کل صحنه position:absolute داخل #siteBody است، پس با صفحه اسکرول می‌شود.
     - هیچ حلقه‌ی requestAnimationFrame یا شنونده‌ی اسکرول وجود ندارد.
     - سیستم فقط یک بار راه‌اندازی می‌شود (نگهبان window.__aramPour).
     ===================================================================== */

  if (window.__aramPour) return;
  const host = document.getElementById("siteBody");
  if (!host) return;
  window.__aramPour = true;

  const NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- هندسه‌ی طراحی (واحد = یونیت SVG) ---------- */
  const TILT = -50; // درجه؛ منفی = چرخش پادساعتگرد (لبه‌ی ریختن به سمت راست و پایین)
  const POT = {
    w: 230,
    h: 215,
    pivot: [112, 125], // محور کج شدن
    lip: [26, 60], // نوک گردن قوی (نقطه‌ی خروج قهوه)
  };
  const CUP = {
    vbY: -40, // شروع viewBox در محور Y (جا برای بخار)
    w: 220,
    h: 210,
    artL: 16, // لبه‌ی چپ بشقابک
    artW: 192, // عرض واقعی طرح (بشقابک تا دسته)
    surface: [100, 63], // مرکز سطح قهوه = نقطه‌ی برخورد جریان
    bottom: 162, // کف بشقابک
    artH: 112, // ارتفاع طرح از لبه‌ی فنجان تا کف بشقابک
    cx: 84, // فاصله‌ی مرکز سطح قهوه از لبه‌ی چپ طرح
  };

  /* موقعیت نهایی دهانه پس از کج شدن (ریاضی؛ مستقل از DOM) */
  const tipRel = (() => {
    const a = (TILT * Math.PI) / 180;
    const vx = POT.lip[0] - POT.pivot[0];
    const vy = POT.lip[1] - POT.pivot[1];
    return [
      POT.pivot[0] + vx * Math.cos(a) - vy * Math.sin(a),
      POT.pivot[1] + vx * Math.sin(a) + vy * Math.cos(a),
    ];
  })();

  /* ---------- طرح‌های SVG (یک خانواده: کرم + کاراملی + قهوه‌ای تیره) ---------- */
  const POT_SVG = `
<svg class="pour-pot" viewBox="0 0 ${POT.w} ${POT.h}" aria-hidden="true" focusable="false">
  <!-- دسته -->
  <path d="M152 94C190 88 194 140 152 148" fill="none" stroke="#3B2114" stroke-width="12" stroke-linecap="round"/>
  <path d="M152 94C190 88 194 140 152 148" fill="none" stroke="#59351F" stroke-width="8" stroke-linecap="round"/>
  <path d="M160 92C185 90 190 110 187 126" fill="none" stroke="#D6AD75" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
  <!-- گردن قو (گوزنک) -->
  <path d="M78 146C54 146 44 128 42 108C40 88 40 72 26 60" fill="none" stroke="#3B2114" stroke-width="9.6" stroke-linecap="round"/>
  <path d="M78 146C54 146 44 128 42 108C40 88 40 72 26 60" fill="none" stroke="#B77B45" stroke-width="6" stroke-linecap="round"/>
  <path d="M76 143C57 143 48 127 46 108C44 90 43 76 30 62" fill="none" stroke="#D6AD75" stroke-width="1" stroke-linecap="round" opacity=".8"/>
  <!-- بدنه‌ی استوانه‌ای -->
  <path d="M76 82H148C150 82 152 84 152 86V152C152 157 148 160 143 160H81C76 160 72 157 72 152V86C72 84 74 82 76 82Z" fill="#B77B45" stroke="#3B2114" stroke-opacity=".6" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M130 84H148C150 84 152 86 152 88V152C152 157 148 160 143 160H128C136 130 136 100 130 84Z" fill="#59351F" opacity=".33"/>
  <path d="M80 94V148" fill="none" stroke="#D6AD75" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <!-- کمربند کرم (هم‌خانواده با فنجان) -->
  <path d="M72 110C92 116 132 116 152 110V118C132 124 92 124 72 118Z" fill="#F2E5D2" stroke="#3B2114" stroke-opacity=".4" stroke-width=".8"/>
  <path d="M72 114C92 120 132 120 152 114" fill="none" stroke="#D6AD75" stroke-width=".9" opacity=".9"/>
  <!-- درپوش -->
  <ellipse cx="112" cy="82" rx="41" ry="6.4" fill="#D6AD75" stroke="#3B2114" stroke-opacity=".6" stroke-width="1.2"/>
  <ellipse cx="112" cy="80.6" rx="34" ry="4.4" fill="#B77B45" stroke="#3B2114" stroke-opacity=".4" stroke-width=".8"/>
  <rect x="105" y="68" width="14" height="10" rx="4" fill="#59351F" stroke="#3B2114" stroke-opacity=".6" stroke-width="1"/>
  <path d="M108 71H114" stroke="#D6AD75" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>
</svg>`;

  const CUP_SVG = `
<svg class="pour-cup" viewBox="0 ${CUP.vbY} ${CUP.w} ${CUP.h}" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="pour-steam-fade" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="-26">
      <stop offset="0" stop-color="#F2E5D2" stop-opacity=".8"/>
      <stop offset=".55" stop-color="#F2E5D2" stop-opacity=".45"/>
      <stop offset="1" stop-color="#F2E5D2" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <!-- بشقابک -->
  <ellipse cx="100" cy="154" rx="84" ry="10" fill="#D6AD75" opacity=".55"/>
  <ellipse cx="100" cy="150" rx="84" ry="10.5" fill="#F2E5D2" stroke="#3B2114" stroke-opacity=".5" stroke-width="1.1"/>
  <ellipse cx="100" cy="149" rx="50" ry="5.6" fill="none" stroke="#D6AD75" stroke-width=".9"/>
  <!-- دسته -->
  <path d="M166 76C206 70 208 118 160 122" fill="none" stroke="#3B2114" stroke-width="11" stroke-linecap="round"/>
  <path d="M166 76C206 70 208 118 160 122" fill="none" stroke="#B77B45" stroke-width="7.4" stroke-linecap="round"/>
  <path d="M172 73C198 71 203 94 197 108" fill="none" stroke="#D6AD75" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
  <!-- بدنه -->
  <path d="M30 62H170C170 112 156 142 128 146H72C44 142 30 112 30 62Z" fill="#F2E5D2" stroke="#3B2114" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M138 62H170C170 112 156 142 128 146H116C140 130 146 100 138 62Z" fill="#D6AD75" opacity=".38"/>
  <path d="M40 74C42 100 50 122 64 134" fill="none" stroke="#FFF8EC" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <path d="M30.5 80C70 92 130 92 169.5 80L169 87C130 99 70 99 31 87Z" fill="#B77B45"/>
  <path d="M31 83.5C70 95.5 130 95.5 169 83.5" fill="none" stroke="#D6AD75" stroke-width=".9" opacity=".9"/>
  <path d="M30.5 80C70 92 130 92 169.5 80M31 87C70 99 130 99 169 87" fill="none" stroke="#3B2114" stroke-opacity=".4" stroke-width=".8"/>
  <path d="M78 145H122V150H78Z" fill="#D6AD75" opacity=".7"/>
  <!-- لبه و قهوه (سطح کاملاً ثابت) -->
  <ellipse cx="100" cy="62" rx="70" ry="12" fill="#F2E5D2" stroke="#3B2114" stroke-opacity=".55" stroke-width="1.2"/>
  <ellipse cx="100" cy="63" rx="64" ry="9.4" fill="#3B2114"/>
  <ellipse cx="100" cy="63.4" rx="58" ry="6.6" fill="#59351F"/>
  <path d="M58 62C78 57 122 57 142 62" fill="none" stroke="#B77B45" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
  <ellipse cx="100" cy="62" rx="70" ry="12" fill="none" stroke="#D6AD75" stroke-width=".9" opacity=".9"/>
  <!-- بخار -->
  <g class="cup-steam" fill="none" stroke="url(#pour-steam-fade)" stroke-width="2.4" stroke-linecap="round">
    <path d="M80 52C72 40 88 32 80 20C72 8 88 0 80 -12"/>
    <path d="M102 50C94 38 110 30 102 18C94 6 110 -2 102 -14"/>
    <path d="M124 52C116 40 132 32 124 20C116 8 132 0 124 -12"/>
  </g>
</svg>`;

  /* ---------- ساخت صحنه ---------- */
  const scene = document.createElement("div");
  scene.className = "pour-scene";
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `${CUP_SVG}
<svg class="pour-stream" aria-hidden="true" focusable="false">
  <path class="ps ps-rim"/>
  <path class="ps ps-body"/>
  <path class="ps ps-core"/>
  <path class="ps ps-glint ps-glint-a"/>
  <path class="ps ps-glint ps-glint-b"/>
  <ellipse class="ps-pool"/>
</svg>${POT_SVG}`;
  host.prepend(scene);

  const potEl = scene.querySelector(".pour-pot");
  const cupEl = scene.querySelector(".pour-cup");
  const streamEl = scene.querySelector(".pour-stream");
  const sPaths = {
    rim: streamEl.querySelector(".ps-rim"),
    body: streamEl.querySelector(".ps-body"),
    core: streamEl.querySelector(".ps-core"),
    ga: streamEl.querySelector(".ps-glint-a"),
    gb: streamEl.querySelector(".ps-glint-b"),
  };
  const poolEl = streamEl.querySelector(".ps-pool");

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ---------- اندازه‌گیری مسیر پایه؛ صحنه در CSS به‌صورت افقی آینه می‌شود تا در حاشیه راست دیده شود ---------- */
  const SKIP =
    ".pour-scene,.hero-media,.navbar,.page-loader,.footer-deco,.story-deco,.gallery-deco,.float,.nav-overlay,.lightbox";
  const TEXT_SEL = "h1,h2,h3,p,label";
  const BLOCK_SEL =
    ".gallery-grid,.about-img,.reviews-list,.contact-content,.footer-credits,.hero-actions .button,.menu-category,.menu-hero,form,img,li,.review-card,.contact-card";

  function collectObstacles(sceneRect) {
    const out = [];
    const push = (r) => {
      if (r.width < 2 || r.height < 2) return;
      out.push({
        t: r.top - sceneRect.top,
        b: r.bottom - sceneRect.top,
        l: r.left - sceneRect.left,
      });
    };
    const range = document.createRange();
    host.querySelectorAll(TEXT_SEL).forEach((el) => {
      if (el.closest(SKIP)) return;
      range.selectNodeContents(el);
      Array.from(range.getClientRects()).forEach(push); // فقط خطوط واقعی متن
    });
    host.querySelectorAll(BLOCK_SEL).forEach((el) => {
      if (el.closest(SKIP)) return;
      push(el.getBoundingClientRect());
    });
    return out;
  }

  /* ---------- محاسبه‌ی موقعیت‌ها و مسیر جریان ---------- */
  function build() {
    const sr = scene.getBoundingClientRect();
    const W = sr.width;
    const H = sr.height;
    if (!W || !H) return;

    const obstacles = collectObstacles(sr);
    const zoneAt = (y0, y1) => {
      let z = W;
      for (const o of obstacles) {
        if (o.b >= y0 && o.t <= y1 && o.l < z) z = o.l;
      }
      return Math.max(0, z);
    };

    const hero = host.querySelector(".hero");
    const footer = host.querySelector(".contact, footer");
    const list = host.querySelector(".reviews-list");
    const heroTop = hero ? hero.getBoundingClientRect().top - sr.top : 76;
    const footerTop = footer ? footer.getBoundingClientRect().top - sr.top : H - 300;
    const listBottom = list ? list.getBoundingClientRect().bottom - sr.top : footerTop - 60;

    /* مقیاس‌ها بر اساس عرض صفحه */
    const s = clamp(0.34 + (W - 390) * 0.000267, 0.3, 0.64); // قوری
    const sw = clamp(W / 165, 4.6, 8.2); // ضخامت جریان
    const throwX = Math.round(15 * s); // پرتاب افقی جریان از دهانه
    const margin = sw / 2 + 1.5;

    /* قوری */
    const potTop = heroTop + 8 - 40 * s;
    const tipY = potTop + tipRel[1] * s;

    /* فنجان: پایه‌ی فنجان روی لبه‌ی بالای فوتر می‌نشیند */
    const cupBottom = footerTop + 4;
    const listLeft = list ? list.getBoundingClientRect().left - sr.left : W;
    let cs = clamp(W * 0.1, 70, 124) / CUP.artW;

    /* مرکز مسیر قائم: وسط فضای آزاد، دور از محتوا */
    const laneAt = (y0, y1) => {
      const z = zoneAt(y0, y1);
      const target = clamp(z / 2, margin, 90);
      const limit = Math.max(margin, z - sw / 2 - 5);
      return Math.min(target, limit);
    };

    let laneMain = laneAt(tipY, footerTop - 40);
    let cupCx = Math.max(laneMain, 2 + CUP.cx * cs);
    let cupLeft = cupCx - CUP.cx * cs;
    /* اگر فنجان به ستون کارت‌های نظرات می‌رسد، ارتفاعش در فاصله‌ی بین آخرین کارت و فوتر جا می‌شود */
    if (cupLeft + CUP.artW * cs > listLeft - 6) {
      const avail = cupBottom - (listBottom + 8);
      cs = Math.min(cs, Math.max(avail, 30) / CUP.artH);
      cupCx = Math.max(laneMain, 2 + CUP.cx * cs);
      cupLeft = cupCx - CUP.cx * cs;
    }
    const impactY = cupBottom - (CUP.bottom - CUP.surface[1]) * cs;
    const cupTopEl = impactY - (CUP.surface[1] - CUP.vbY) * cs;

    cupEl.style.cssText = `left:${cupLeft.toFixed(1)}px;top:${cupTopEl.toFixed(1)}px;width:${(CUP.w * cs).toFixed(1)}px;height:${(CUP.h * cs).toFixed(1)}px`;

    /* نقطه‌های مسیر: هر ~۳۲۰px یک نقطه، همیشه داخل فضای آزاد */
    const x1 = laneAt(tipY, tipY + 400);
    const tipX = x1 + throwX;
    const pts = [];
    const yStart = tipY + throwX * 2 + 14;
    const yEnd = impactY - clamp((impactY - yStart) * 0.05, 70, 150);
    const n = Math.max(1, Math.round((yEnd - yStart) / 240));
    const amp = clamp(sw * 0.7, 2, 5.5);
    for (let i = 0; i <= n; i++) {
      const y = yStart + ((yEnd - yStart) * i) / n;
      const step = (yEnd - yStart) / n;
      let x = laneAt(y - step, y + step);
      if (i > 0 && i < n) x = Math.min(x + (i % 2 ? amp : -amp), Math.max(margin, zoneAt(y - step, y + step) - sw / 2 - 5));
      pts.push([Math.max(margin, x), y]);
    }
    pts.push([cupCx, impactY]);

    /* مسیر: خروج افقی از دهانه، سپس سقوط با S ملایم (مماس قائم در هر نقطه) */
    const f = (v) => v.toFixed(1);
    const top = tipY - 6;
    const ty = (y) => y - top;
    const sx = pts[0][0];
    let d = `M${f(tipX - 1)} ${f(ty(tipY))}`;
    d += ` C${f(tipX - throwX * 0.9)} ${f(ty(tipY + 1))} ${f(sx)} ${f(ty(tipY + throwX * 0.6))} ${f(sx)} ${f(ty(pts[0][1]))}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1b, y1] = pts[i];
      const k = (y1 - y0) / 2;
      d += ` C${f(x0)} ${f(ty(y0 + k))} ${f(x1b)} ${f(ty(y1 - k))} ${f(x1b)} ${f(ty(y1))}`;
    }

    const boxW = Math.min(W, Math.max(tipX, cupCx, ...pts.map((p) => p[0])) + sw * 2 + 8);
    const boxH = impactY - top + 2;
    streamEl.style.cssText = `left:0;top:${f(top)}px;width:${f(boxW)}px;height:${f(boxH)}px`;
    streamEl.setAttribute("viewBox", `0 0 ${f(boxW)} ${f(boxH)}`);
    sPaths.rim.setAttribute("d", d);
    sPaths.body.setAttribute("d", d);
    sPaths.core.setAttribute("d", d);
    sPaths.ga.setAttribute("d", d);
    sPaths.gb.setAttribute("d", d);
    /* محل برخورد جریان با سطح قهوه (ثابت؛ سطح فنجان حرکتی ندارد) */
    poolEl.setAttribute("cx", f(cupCx));
    poolEl.setAttribute("cy", f(ty(impactY)));
    poolEl.setAttribute("rx", f(sw * 1.3));
    poolEl.setAttribute("ry", f(sw * 0.42));
    streamEl.style.setProperty("--sw", `${f(sw)}px`);
    streamEl.style.setProperty("--sw-rim", `${f(sw + 2.4)}px`);
    streamEl.style.setProperty("--sw-core", `${f(sw * 0.5)}px`);
    streamEl.style.setProperty("--sw-ga", `${f(Math.max(1.2, sw * 0.17))}px`);
    streamEl.style.setProperty("--sw-gb", `${f(Math.max(0.8, sw * 0.1))}px`);
    streamEl.style.setProperty("--gx", `${f(-sw * 0.2)}px`);
    scene.style.setProperty("--fall", `${clamp(boxH / 950, 1.6, 3.4).toFixed(2)}s`);

    /* قوری: دهانه‌ی کج‌شده دقیقاً روی ابتدای جریان می‌نشیند؛ آینه‌سازی CSS آن را در سمت راست نمایش می‌دهد */
    const potLeft = tipX - tipRel[0] * s;
    potEl.style.cssText = `left:${f(potLeft)}px;top:${f(potTop)}px;width:${f(POT.w * s)}px;height:${f(POT.h * s)}px`;
    potEl.style.transformOrigin = `${((POT.pivot[0] / POT.w) * 100).toFixed(2)}% ${((POT.pivot[1] / POT.h) * 100).toFixed(2)}%`;
    scene.style.setProperty("--tilt", `${TILT}deg`);
  }

  /* ---------- زمان‌بندی: قوری فقط یک بار کج می‌شود، جریان بعد از آن شروع می‌شود ---------- */
  let started = false;
  function play() {
    if (started) return;
    started = true;
    scene.classList.add("is-ready");
    if (reduceMotion.matches) {
      scene.classList.add("is-static");
      return;
    }
    window.setTimeout(() => scene.classList.add("is-tilting"), 800);
    window.setTimeout(() => scene.classList.add("is-pouring"), 800 + 1900);
  }

  /* انیمیشن قوری و جریان قهوه فقط بعد از حذف کامل لودینگ آغاز می‌شود.
     عمداً timeout اجباری نداریم تا حتی در بارگذاری کند هم صحنه پشت لودینگ شروع نشود. */
  function whenLoaderGone(cb) {
    const loader = document.getElementById("pageLoader");
    if (!loader) {
      window.setTimeout(cb, 250);
      return;
    }

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      observer.disconnect();
      window.setTimeout(cb, 250);
    };

    const observer = new MutationObserver(() => {
      if (!document.getElementById("pageLoader")) finish();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // جلوگیری از race condition اگر لودینگ درست هنگام نصب observer حذف شود.
    if (!document.getElementById("pageLoader")) finish();
  }

  build();

  /* با تغییر ارتفاع صفحه (لود تصاویر، فونت، چرخش گوشی) فقط هندسه به‌روز می‌شود؛ انیمیشن ریست نمی‌شود */
  let timer = 0;
  new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(build, 140);
  }).observe(host);

  const boot = () => {
    build();
    whenLoaderGone(play);
  };
  if (document.readyState === "complete") boot();
  else window.addEventListener("load", boot, { once: true });

  /* تب غیرفعال: انیمیشن‌های پیوسته متوقف می‌شوند */
  document.addEventListener("visibilitychange", () =>
    scene.classList.toggle("is-paused", document.hidden),
  );
})();
