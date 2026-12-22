/* Silksong — small showcase page mechanics (no dependency). */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* Top bar: light shadow once the page scrolls. */
  const bar = $(".topbar");
  const onScroll = () => {
    if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 14);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Soft reveal of blocks on scroll. Without script everything stays visible:
     the `js` class is only set once observation starts. */
  const reveals = $$(".reveal");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reveals.length) {
    if (!("IntersectionObserver" in window) || calm) {
      reveals.forEach((el) => el.classList.add("in"));
    } else {
      reveals.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
      });
      document.documentElement.classList.add("js");
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        }
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
      reveals.forEach((el) => {
        if (!el.classList.contains("in")) io.observe(el);
      });
    }
  }

  /* Copy to clipboard: colour swatches and shortcuts. */
  const toast = $("#toast");
  let toastTimer = 0;

  function say(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 1900);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* try the fallback below */
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  $$("[data-copy]").forEach((el) => {
    el.addEventListener("click", async () => {
      const value = el.getAttribute("data-copy") || "";
      const ok = await copyText(value);
      say(ok ? "Copied: " + value : "Copy failed — please select the text by hand.");

      if (!ok) return;
      if (el.classList.contains("copy-line")) {
        const label = $("span", el);
        if (label) {
          if (!el.dataset.label) el.dataset.label = label.textContent;
          label.textContent = "Copied";
          el.classList.add("is-copied");
          window.setTimeout(() => {
            label.textContent = el.dataset.label;
            el.classList.remove("is-copied");
          }, 1600);
        }
      } else if (el.classList.contains("swatch")) {
        el.classList.add("is-copied");
        window.setTimeout(() => el.classList.remove("is-copied"), 900);
      }
    });
  });
})();
