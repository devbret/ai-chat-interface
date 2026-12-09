import { exportChatMarkdown } from "./chat-export.js";
import { loadChat, startNewChat } from "./conversation.js";
import {
  historyBackdrop,
  historyBtn,
  historyCloseBtn,
  historyList,
  historyPanel,
  historySearch,
} from "./dom.js";
import { formatChatDate } from "./format.js";
import { chatTitle, idbDeleteChat, idbPutChat, store } from "./storage.js";

function searchChat(chat, q) {
  let count = 0;
  let firstIndex = -1;
  chat.messages.forEach((m, i) => {
    if (m.content.toLowerCase().includes(q)) {
      count++;
      if (firstIndex === -1) firstIndex = i;
    }
  });
  return count ? { count, firstIndex } : null;
}

function buildSnippet(content, q) {
  const idx = content.toLowerCase().indexOf(q);
  const start = Math.max(0, idx - 32);
  const end = Math.min(content.length, idx + q.length + 64);

  const frag = document.createDocumentFragment();
  if (start > 0) frag.appendChild(document.createTextNode("…"));
  frag.appendChild(document.createTextNode(content.slice(start, idx)));
  const mark = document.createElement("mark");
  mark.textContent = content.slice(idx, idx + q.length);
  frag.appendChild(mark);
  frag.appendChild(document.createTextNode(content.slice(idx + q.length, end)));
  if (end < content.length) frag.appendChild(document.createTextNode("…"));
  return frag;
}

export function renderChatList(query = "") {
  historyList.innerHTML = "";
  const q = query.trim().toLowerCase();
  const chats = [...store.chats].sort((a, b) => b.updatedAt - a.updatedAt);

  const rows = [];
  for (const chat of chats) {
    if (!q) {
      rows.push({ chat, hit: null });
      continue;
    }
    const hit = searchChat(chat, q);
    if (hit) rows.push({ chat, hit });
  }

  if (!rows.length) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = q
      ? `No chats match “${query.trim()}”.`
      : "No previous chats yet.";
    historyList.appendChild(empty);
    return;
  }

  for (const { chat, hit } of rows) {
    const li = document.createElement("li");
    li.className =
      "history-item" + (chat.id === store.activeId ? " active" : "");

    const load = document.createElement("button");
    load.type = "button";
    load.className = "history-load";

    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = chatTitle(chat);

    const meta = document.createElement("span");
    meta.className = "history-meta";
    const n = chat.messages.length;
    meta.textContent = hit
      ? `${hit.count} matching message${hit.count === 1 ? "" : "s"} · ${formatChatDate(chat.updatedAt)}`
      : `${n} message${n === 1 ? "" : "s"} · ${formatChatDate(chat.updatedAt)}`;

    load.appendChild(title);
    load.appendChild(meta);

    if (hit) {
      const snippet = document.createElement("span");
      snippet.className = "history-snippet";
      snippet.appendChild(
        buildSnippet(chat.messages[hit.firstIndex].content, q),
      );
      load.appendChild(snippet);
    }

    load.addEventListener("click", () => {
      loadChat(chat.id, hit ? hit.firstIndex : null);
      closeHistory();
    });

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "history-action";
    exportBtn.textContent = "↓";
    exportBtn.title = "Export as Markdown";
    exportBtn.setAttribute("aria-label", `Export chat: ${chatTitle(chat)}`);
    exportBtn.addEventListener("click", () => exportChatMarkdown(chat));

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "history-action";
    renameBtn.textContent = "✎";
    renameBtn.title = "Rename";
    renameBtn.setAttribute("aria-label", `Rename chat: ${chatTitle(chat)}`);
    renameBtn.addEventListener("click", () => beginRename(chat, title));

    const del = document.createElement("button");
    del.type = "button";
    del.className = "history-action history-delete";
    del.textContent = "×";
    del.title = "Delete";
    del.setAttribute("aria-label", `Delete chat: ${chatTitle(chat)}`);
    del.addEventListener("click", () => deleteChat(chat.id));

    li.appendChild(load);
    li.appendChild(exportBtn);
    li.appendChild(renameBtn);
    li.appendChild(del);
    historyList.appendChild(li);
  }
}

function beginRename(chat, titleEl) {
  const input = document.createElement("input");
  input.type = "text";
  input.className = "history-rename";
  input.value = chatTitle(chat);
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  let settled = false;
  const finish = (commit) => {
    if (settled) return;
    settled = true;
    if (commit) {
      const v = input.value.replace(/\s+/g, " ").trim();
      if (v) {
        chat.title = v;
        idbPutChat(chat);
      }
    }
    renderChatList(historySearch.value);
  };

  input.addEventListener("click", (e) => e.stopPropagation());
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") finish(true);
    else if (e.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
}

function deleteChat(id) {
  const wasActive = id === store.activeId;
  store.chats = store.chats.filter((c) => c.id !== id);
  if (wasActive) store.activeId = null;
  idbDeleteChat(id);
  renderChatList(historySearch.value);
  if (wasActive) startNewChat();
}

export function openHistory() {
  historySearch.value = "";
  renderChatList();
  historyPanel.hidden = false;
  historyBackdrop.hidden = false;
  historySearch.focus();
}

export function closeHistory() {
  historyPanel.hidden = true;
  historyBackdrop.hidden = true;
}

historyBtn.addEventListener("click", () => {
  if (historyPanel.hidden) openHistory();
  else closeHistory();
});
historyCloseBtn.addEventListener("click", closeHistory);
historyBackdrop.addEventListener("click", closeHistory);

historySearch.addEventListener("input", () => {
  renderChatList(historySearch.value);
});

historySearch.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && historySearch.value) {
    e.stopPropagation();
    historySearch.value = "";
    renderChatList();
  }
});
