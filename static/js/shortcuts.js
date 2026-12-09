import { historyPanel, statsModal } from "./dom.js";
import { closeHistory, openHistory } from "./history.js";
import { closeStats } from "./stats.js";

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!statsModal.hidden) {
      closeStats();
      return;
    }
    if (!historyPanel.hidden) closeHistory();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (historyPanel.hidden) openHistory();
    else closeHistory();
  }
});
