import { downloadBlob } from "./chat-export.js";
import {
  exportAllBtn,
  historyFootNote,
  historySearch,
  importBtn,
  importInput,
} from "./dom.js";
import { renderChatList } from "./history.js";
import { idbPutChat, sanitizeChat, store } from "./storage.js";

let footNoteTimer = null;

function footNote(text) {
  historyFootNote.textContent = text;
  clearTimeout(footNoteTimer);
  footNoteTimer = setTimeout(() => {
    historyFootNote.textContent = "";
  }, 4000);
}

function exportAllChats() {
  const stamp = new Date().toISOString().slice(0, 10);
  const payload = {
    app: "ai-chat-interface",
    version: 1,
    exportedAt: new Date().toISOString(),
    chats: store.chats,
  };
  downloadBlob(
    `ai-chats-${stamp}.json`,
    "application/json",
    JSON.stringify(payload, null, 2),
  );
  footNote(
    `Exported ${store.chats.length} chat${store.chats.length === 1 ? "" : "s"}`,
  );
}

async function importChats(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = Array.isArray(parsed) ? parsed : parsed?.chats;
    const cleaned = (Array.isArray(incoming) ? incoming : [])
      .map(sanitizeChat)
      .filter(Boolean);
    if (!cleaned.length) {
      footNote("Nothing to import: no valid chats in file");
      return;
    }
    const known = new Set(store.chats.map((c) => c.id));
    const added = cleaned.filter((c) => !known.has(c.id));
    for (const c of added) {
      store.chats.push(c);
      idbPutChat(c);
    }
    renderChatList(historySearch.value);
    const skipped = cleaned.length - added.length;
    footNote(
      `Imported ${added.length} chat${added.length === 1 ? "" : "s"}` +
        (skipped
          ? ` (${skipped} duplicate${skipped === 1 ? "" : "s"} skipped)`
          : ""),
    );
  } catch (e) {
    footNote("Import failed: not a valid export file");
  }
}

exportAllBtn.addEventListener("click", exportAllChats);
importBtn.addEventListener("click", () => importInput.click());
importInput.addEventListener("change", () => {
  const f = importInput.files?.[0];
  if (f) importChats(f);
  importInput.value = "";
});
