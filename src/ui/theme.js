import { state } from "../core/state.js";

export function bindThemeToggle(button, label, onThemeChange = () => {}) {
  if (!button || !label) return;
  label.textContent = state.theme === "light" ? "Тёмная тема" : "Светлая тема";
  button.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    label.textContent = state.theme === "light" ? "Тёмная тема" : "Светлая тема";
    try { localStorage.setItem("ktp-fbs-theme", state.theme); } catch {}
    onThemeChange();
  });
}
