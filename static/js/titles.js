import { historyPanel, historySearch, modelEl } from "./dom.js";
import { renderChatList } from "./history.js";
import { idbPutChat } from "./storage.js";

const titlesInFlight = new Set();

function cleanTitle(raw) {
  const s = (raw || "")
    .split("\n")[0]
    .replace(/^\s*title\s*:\s*/i, "")
    .replace(/["“”'’`*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.:!,;]+$/, "");
  return s.length > 60 ? s.slice(0, 60).trim() + "…" : s;
}

export function maybeAutoTitle(chat) {
  if (!chat || chat.title || titlesInFlight.has(chat.id)) return;
  const firstUser = chat.messages.find((m) => m.role === "user");
  const firstAssistant = chat.messages.find((m) => m.role === "assistant");
  if (!firstUser || !firstAssistant) return;

  titlesInFlight.add(chat.id);
  fetch("/api/chat-sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        {
          role: "user",
          content:
            "Write a short title (3-6 words) for this conversation. Reply with only the title, no quotes.\n\n" +
            `User: ${firstUser.content.slice(0, 500)}\n\n` +
            `Assistant: ${firstAssistant.content.slice(0, 500)}`,
        },
      ],
      model: modelEl.value,
      options: { temperature: 0.2, num_predict: 30 },
    }),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      const title = cleanTitle(data?.content);
      if (!title || chat.title) return;
      chat.title = title;
      idbPutChat(chat);
      if (!historyPanel.hidden) renderChatList(historySearch.value);
    })
    .catch(() => {})
    .finally(() => titlesInFlight.delete(chat.id));
}
