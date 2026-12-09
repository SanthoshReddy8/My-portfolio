"use strict";

const root = document.documentElement;

// Theme toggle (the initial theme is set by the inline script in <head>)
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function readStoredTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (e) {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  themeColor.setAttribute("content", theme === "dark" ? "#0d1321" : "#f3f6fa");
}

applyTheme(root.dataset.theme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", function () {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch (e) {}
});

systemDark.addEventListener("change", function (event) {
  if (!readStoredTheme()) applyTheme(event.matches ? "dark" : "light");
});

// Nav border once the page is scrolled
const nav = document.querySelector("[data-nav]");

function updateNav() {
  nav.classList.toggle("is-stuck", window.scrollY > 8);
}

updateNav();
window.addEventListener("scroll", updateNav, { passive: true });

// Copy email
const copyBtn = document.querySelector("[data-copy]");

if (copyBtn && navigator.clipboard) {
  const copyLabel = copyBtn.querySelector("[data-copy-label]");
  copyBtn.hidden = false;
  copyBtn.addEventListener("click", function () {
    navigator.clipboard.writeText(copyBtn.dataset.copy).then(function () {
      copyLabel.textContent = "Copied";
      setTimeout(function () {
        copyLabel.textContent = "Copy";
      }, 2000);
    });
  });
}

// Contact form: the site has no server, so hand the message to the visitor's email app
const contactForm = document.querySelector("[data-contact-form]");

if (contactForm) {
  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(contactForm);
    const field = function (name) {
      return String(data.get(name) || "").trim();
    };
    const lines = [field("body"), "", "Name: " + field("name"), "Email: " + field("email")];
    if (field("mobile")) lines.push("Mobile: " + field("mobile"));
    window.location.href =
      contactForm.getAttribute("action") +
      "?subject=" +
      encodeURIComponent(field("subject")) +
      "&body=" +
      encodeURIComponent(lines.join("\r\n"));
  });
}

if ("IntersectionObserver" in window) {
  // Highlight the nav link of the section crossing the middle of the viewport
  const navLinks = new Map();
  document.querySelectorAll('.nav__links a[href^="#"]').forEach(function (link) {
    const section = document.querySelector(link.getAttribute("href"));
    if (section) navLinks.set(section, link);
  });

  const spy = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        const link = navLinks.get(entry.target);
        if (entry.isIntersecting) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-45% 0px -55% 0px" }
  );
  navLinks.forEach(function (link, section) {
    spy.observe(section);
  });
}
