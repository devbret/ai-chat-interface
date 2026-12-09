import {
  addEditButton,
  addForkButton,
  addRegenerateButton,
} from "./actions.js";
import { updateSystemPromptAvailability } from "./controls.js";
import { chatEl, newChatBtn, promptEl, scrollBottomBtn } from "./dom.js";
import { renderEmptyState } from "./empty-state.js";
import { createMessage, finalizeAssistantMessage } from "./messages.js";
import { state } from "./state.js";
import { idbPutActiveId, store } from "./storage.js";
import { toolTranscriptMarkdown } from "./tool-transcript.js";

export function renderConversation(msgs) {
  chatEl.innerHTML = "";
  const last = msgs[msgs.length - 1];
  for (const m of msgs) {
    if (m.role === "system") {
      createMessage("system", m.content, {
        tag: "session prompt",
        markdown: true,
        time: m.time,
      });
    } else if (m.role === "user") {
      const msgObj = createMessage("user", m.content, {
        tag: "chat",
        time: m.time,
      });
      addEditButton(msgObj, m);
      addForkButton(msgObj, m);
    } else {
      const hasTrace = Array.isArray(m.toolTrace) && m.toolTrace.length;
      const display = hasTrace
        ? toolTranscriptMarkdown(m.toolTrace)
        : m.content;
      const msgObj = createMessage("assistant", display, {
        tag: m.model || "",
        state: "done",
        markdown: true,
        time: m.time,
      });
      finalizeAssistantMessage(msgObj, m.content);
      addForkButton(msgObj, m);
      if (m === last && m.kind !== "analysis") {
        addRegenerateButton(msgObj);
      }
    }
  }
}

export function startNewChat() {
  if (state.currentAbort) state.currentAbort.abort();
  state.messages = [];
  store.activeId = null;
  idbPutActiveId(null);
  chatEl.innerHTML = "";
  renderEmptyState();
  updateSystemPromptAvailability();
  scrollBottomBtn.hidden = true;
  promptEl.focus();
}

newChatBtn.addEventListener("click", startNewChat);

export function loadChat(id, focusIndex = null) {
  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return;
  if (state.currentAbort) state.currentAbort.abort();
  store.activeId = id;
  state.messages = chat.messages;
  renderConversation(state.messages);
  idbPutActiveId(id);
  updateSystemPromptAvailability();
  if (focusIndex != null) {
    const target = chatEl.querySelectorAll(".message")[focusIndex];
    if (target) {
      target.scrollIntoView({ block: "center" });
      target.classList.add("search-hit");
    }
  }
  promptEl.focus();
}
