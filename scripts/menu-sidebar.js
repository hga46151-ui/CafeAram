(() => {
  "use strict";

  function initMenuSidebar() {
    const sidebar = document.querySelector(".menu-sidebar");
    if (!sidebar) return;

    const links = Array.from(sidebar.querySelectorAll(".menu-sidebar-link[data-category]"));
    const sections = links
      .map((link) => document.getElementById(link.dataset.category))
      .filter(Boolean);

    if (!links.length || !sections.length) return;

    const setActive = (activeId) => {
      links.forEach((link) => {
        const isActive = link.dataset.category === activeId;
        link.classList.toggle("is-active", isActive);

        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    // Clicking a category immediately updates the selected item.
    sidebar.addEventListener("click", (event) => {
      const link = event.target.closest(".menu-sidebar-link[data-category]");
      if (!link || !sidebar.contains(link)) return;

      const target = document.getElementById(link.dataset.category);
      if (!target) return;

      setActive(target.id);
      // Keep native anchor navigation and the site's smooth-scroll behavior.
    });

    const syncActiveSection = () => {
      const activationLine = window.innerHeight * 0.34;

      const measured = sections.map((section) => {
        const rect = section.getBoundingClientRect();
        return {
          id: section.id,
          top: rect.top,
          bottom: rect.bottom,
          distance:
            rect.top > activationLine
              ? rect.top - activationLine
              : rect.bottom < activationLine
                ? activationLine - rect.bottom
                : 0,
        };
      });

      const crossing = measured.filter(
        (item) => item.top <= activationLine && item.bottom > activationLine,
      );

      const current = crossing.length
        ? crossing[crossing.length - 1]
        : measured.reduce((nearest, item) =>
            item.distance < nearest.distance ? item : nearest,
          );

      if (current) setActive(current.id);
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        () => syncActiveSection(),
        {
          root: null,
          rootMargin: "-25% 0px -60% 0px",
          threshold: 0,
        },
      );

      sections.forEach((section) => observer.observe(section));
    } else {
      let scheduled = false;
      window.addEventListener(
        "scroll",
        () => {
          if (scheduled) return;
          scheduled = true;
          window.requestAnimationFrame(() => {
            syncActiveSection();
            scheduled = false;
          });
        },
        { passive: true },
      );
    }

    window.addEventListener("resize", syncActiveSection, { passive: true });
    window.requestAnimationFrame(syncActiveSection);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMenuSidebar, { once: true });
  } else {
    initMenuSidebar();
  }
})();
