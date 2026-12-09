import { modelEl } from "./dom.js";

export async function loadModels() {
  const fallback = modelEl.dataset.default || "";
  try {
    const res = await fetch("/api/models");
    if (!res.ok) return;
    const data = await res.json();
    const names = (data.models || [])
      .map((m) => m.name || m.model)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
    if (!names.length) return;

    const selected = names.includes(fallback) ? fallback : names[0];
    modelEl.innerHTML = "";
    for (const name of names) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      if (name === selected) opt.selected = true;
      modelEl.appendChild(opt);
    }
    modelEl.title = modelEl.value;
  } catch {}
}

modelEl.addEventListener("change", () => {
  modelEl.title = modelEl.value;
});
