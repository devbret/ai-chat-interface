import {
  statsBackdrop,
  statsBody,
  statsBtn,
  statsCloseBtn,
  statsModal,
} from "./dom.js";
import { renderWeekChart } from "./stats-chart.js";
import { store } from "./storage.js";

function compactNumber(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K";
  return String(n);
}

function weekStart(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

function computeStats() {
  let messagesTotal = 0;
  let words = 0;
  for (const c of store.chats) {
    messagesTotal += c.messages.length;
    for (const m of c.messages) {
      words += m.content.split(/\s+/).filter(Boolean).length;
    }
  }

  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const thisWeek = weekStart(Date.now());
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    weeks.push({ start: thisWeek - i * weekMs, count: 0 });
  }
  for (const c of store.chats) {
    const w = weeks.find((x) => x.start === weekStart(c.createdAt));
    if (w) w.count++;
  }

  return {
    chats: store.chats.length,
    messages: messagesTotal,
    words,
    avg: store.chats.length
      ? Math.round((messagesTotal / store.chats.length) * 10) / 10
      : 0,
    weeks,
  };
}

function statTile(label, value) {
  const tile = document.createElement("div");
  tile.className = "stat-tile";
  const v = document.createElement("div");
  v.className = "stat-value";
  v.textContent = value;
  const l = document.createElement("div");
  l.className = "stat-label";
  l.textContent = label;
  tile.appendChild(v);
  tile.appendChild(l);
  return tile;
}

function renderStats() {
  statsBody.textContent = "";
  const s = computeStats();

  const tiles = document.createElement("div");
  tiles.className = "stats-tiles";
  tiles.appendChild(statTile("Chats", compactNumber(s.chats)));
  tiles.appendChild(statTile("Messages", compactNumber(s.messages)));
  tiles.appendChild(statTile("Words exchanged", compactNumber(s.words)));
  tiles.appendChild(statTile("Avg messages per chat", String(s.avg)));
  statsBody.appendChild(tiles);

  statsBody.appendChild(renderWeekChart(s.weeks));
}

function openStats() {
  renderStats();
  statsModal.hidden = false;
  statsBackdrop.hidden = false;
}

export function closeStats() {
  statsModal.hidden = true;
  statsBackdrop.hidden = true;
}

statsBtn.addEventListener("click", openStats);
statsCloseBtn.addEventListener("click", closeStats);
statsBackdrop.addEventListener("click", closeStats);
