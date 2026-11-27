"use strict";

document.documentElement.classList.add("has-js");

const menuButton = document.querySelector(".nav-toggle");
const menu = document.querySelector("#primary-nav");

if (menuButton && menu) {
  const compactHeader = window.matchMedia("(max-width: 760px)");
  const menuIsOpen = () => menuButton.getAttribute("aria-expanded") === "true";

  function setMenu(open, restoreFocus = false) {
    menu.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.firstElementChild.textContent = open ? "Close" : "Menu";
    if (restoreFocus) menuButton.focus();
  }

  menuButton.addEventListener("click", () => setMenu(!menuIsOpen()));
  compactHeader.addEventListener("change", () => setMenu(false));
  menu.addEventListener("click", (event) => {
    if (menuIsOpen() && event.target.closest("a")) setMenu(false, true);
  });
  document.addEventListener("click", (event) => {
    if (menuIsOpen() && !event.target.closest(".header")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuIsOpen()) setMenu(false, true);
  });
  document.addEventListener("focusin", (event) => {
    if (menuIsOpen() && !event.target.closest(".header")) setMenu(false);
  });
}

if (location.pathname === "/case-studies.html" && /^#case-\d+$/i.test(location.hash)) {
  history.replaceState(null, "", location.pathname + location.search);
}

// Store campaign labels for this tab and attach them only to a submitted enquiry.
const campaignKeys = ["utm_source", "utm_medium", "utm_campaign"];
const campaignStorageKey = "konxis-campaign";
let campaign = {};
try {
  campaign = JSON.parse(sessionStorage.getItem(campaignStorageKey) || "{}") || {};
} catch {
  // Form submission still works when browser storage is unavailable.
}

const query = new URLSearchParams(location.search);
if (query.get("utm_source")) {
  campaign = Object.fromEntries(campaignKeys.flatMap((key) => {
    const value = query.get(key)?.trim().slice(0, 100);
    return value && /^[a-z0-9 _.-]+$/i.test(value) ? [[key, value]] : [];
  }));
  try {
    sessionStorage.setItem(campaignStorageKey, JSON.stringify(campaign));
  } catch {
    // Keep campaign labels on this page when storage is unavailable.
  }
}

const form = document.getElementById("intake-form");
if (form) {
  const status = document.getElementById("form-status");
  const submit = form.querySelector('[type="submit"]');
  const fields = form.querySelector(".enquiry-fields");
  let submissionKey;

  function checkWhitespace(field) {
    field.setCustomValidity(field.value && !field.value.trim() ? "Enter a value other than spaces." : "");
  }

  function showStatus(message, isError = false) {
    status.toggleAttribute("data-error", isError);
    status.textContent = message;
  }

  submit.disabled = false;
  form.addEventListener("input", (event) => {
    if (event.target.required) checkWhitespace(event.target);
    submissionKey = undefined;
    showStatus("");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    form.querySelectorAll("[required]").forEach(checkWhitespace);
    if (!form.reportValidity()) return;

    const data = Object.fromEntries(new FormData(form));
    submissionKey ??= globalThis.crypto?.randomUUID?.();
    submit.disabled = fields.disabled = true;
    form.setAttribute("aria-busy", "true");
    showStatus("Sending your enquiry…");
    submit.textContent = "Sending…";
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, campaign, submissionKey }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        showStatus(result?.message || "The enquiry could not be sent. Your details are still here. Please try again or email Konxis.", true);
        submit.textContent = "Send enquiry";
        return;
      }

      form.reset();
      form.querySelector(".enquiry-optional").open = false;
      submissionKey = undefined;
      showStatus(result.preview
        ? "Preview successful. This test did not send an email."
        : "Your enquiry was sent to Konxis. The team will reply by email.");
      submit.textContent = "Sent ✓";
    } catch {
      showStatus("We could not confirm delivery. Your details are still here. Please try again or email Konxis.", true);
      submit.textContent = "Send enquiry";
    } finally {
      submit.disabled = fields.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
}

// Scroll animations follow the native page position, including touch and keyboard input.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const heroPlate = document.querySelector(".field-hero__plate");

if (heroPlate && !reducedMotion.matches) {
  let plateFrame = 0;
  const updatePlate = () => {
    plateFrame = 0;
    const bounds = heroPlate.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (window.scrollY / bounds.height - .08) / .47));
    heroPlate.style.setProperty("--plate-reveal", progress.toFixed(3));
    // Subtle parallax drift on the secondary hero image: moves up ~24px as the plate reveals.
    heroPlate.style.setProperty("--plate-drift", (-24 * progress).toFixed(2));
  };
  window.addEventListener("scroll", () => {
    if (!reducedMotion.matches && !plateFrame && heroPlate.getBoundingClientRect().bottom > 0) {
      plateFrame = requestAnimationFrame(updatePlate);
    }
  }, { passive: true });
}

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("is-revealed");
      revealObserver.unobserve(target);
    }
  }, { rootMargin: "0px 0px 4% 0px" });

  document.querySelectorAll("[data-reveal]").forEach((element) => {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add("will-reveal");
    revealObserver.observe(element);
  });
}
