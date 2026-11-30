// js/nav.js
// Handles mobile menu drawer and highlights the active page link on local & GitHub Pages URLs.

document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const primaryNav = document.getElementById("primaryNav");

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.textContent = isOpen ? "Close" : "Menu";
    });
  }

  const lastSegment = window.location.pathname.split("/").pop();
  const currentFile = lastSegment && lastSegment.endsWith(".html") ? lastSegment : "index.html";

  document.querySelectorAll(".nav-links a").forEach((link) => {
    if (link.getAttribute("data-page") === currentFile) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });
});
