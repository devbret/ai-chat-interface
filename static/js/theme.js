import { themeToggle } from "./dom.js";

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.setAttribute(
    "data-theme",
    isLight ? "light" : "dark",
  );

  const icon = themeToggle.querySelector(".theme-toggle-icon");
  const label = themeToggle.querySelector(".theme-toggle-label");
  if (icon) icon.textContent = isLight ? "☀️" : "🌙";
  if (label) label.textContent = isLight ? "Light" : "Dark";
  themeToggle.setAttribute("aria-pressed", String(isLight));
}

applyTheme(document.documentElement.getAttribute("data-theme") || "dark");

themeToggle.addEventListener("click", () => {
  const next =
    document.documentElement.getAttribute("data-theme") === "light"
      ? "dark"
      : "light";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch (e) {}
});
