import { sendChatRequest } from "./chat.js";
import { getGenOptions, updateSystemPromptAvailability } from "./controls.js";
import { renderConversation } from "./conversation.js";
import { chatEl, promptEl, sendBtn } from "./dom.js";
import { setBubbleContent } from "./messages.js";
import { apiMessages, pushMessage, saveChat, state } from "./state.js";
import {
  currentChat,
  genChatId,
  idbPutActiveId,
  idbPutChat,
  store,
} from "./storage.js";

export function addEditButton(messageObj, msgRef) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn edit-btn";
  btn.textContent = "Edit";
  btn.addEventListener("click", () => beginEditMessage(msgRef, messageObj));
  messageObj.meta.appendChild(btn);
}

function beginEditMessage(msgRef, messageObj) {
  if (sendBtn.disabled) return;
  if (state.messages.indexOf(msgRef) === -1) return;
  const bubble = messageObj.bubble;
  if (bubble.querySelector(".edit-area")) return;

  bubble.textContent = "";
  const area = document.createElement("div");
  area.className = "edit-area";

  const ta = document.createElement("textarea");
  ta.value = msgRef.content;
  ta.rows = Math.min(8, Math.max(2, msgRef.content.split("\n").length));

  const actions = document.createElement("div");
  actions.className = "edit-actions";

  const resend = document.createElement("button");
  resend.type = "button";
  resend.textContent = "Resend";
  resend.addEventListener("click", () => {
    const text = ta.value.trim();
    if (!text) return;
    resendEditedMessage(msgRef, text);
  });

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "link";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => {
    setBubbleContent(bubble, msgRef.content, { markdown: false });
  });

  ta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      resend.click();
    } else if (e.key === "Escape") {
      cancel.click();
    }
  });

  actions.appendChild(resend);
  actions.appendChild(cancel);
  area.appendChild(ta);
  area.appendChild(actions);
  bubble.appendChild(area);
  ta.focus();
}

async function resendEditedMessage(msgRef, text) {
  const idx = state.messages.indexOf(msgRef);
  if (idx === -1) return;
  state.messages = state.messages.slice(0, idx);
  pushMessage({ role: "user", content: text });
  renderConversation(state.messages);
  updateSystemPromptAvailability();

  const options = getGenOptions();
  try {
    await sendChatRequest(apiMessages(), options);
  } finally {
    promptEl.focus();
  }
}

export function addForkButton(messageObj, msgRef) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn fork-btn";
  btn.textContent = "Fork";
  btn.title = "Branch a new chat from here";
  btn.addEventListener("click", () => forkChatAt(msgRef));
  messageObj.meta.appendChild(btn);
}

function forkChatAt(msgRef) {
  if (sendBtn.disabled) return;
  const idx = state.messages.indexOf(msgRef);
  if (idx === -1) return;
  const source = currentChat();
  const chat = {
    id: genChatId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: state.messages.slice(0, idx + 1).map((m) => ({ ...m })),
  };
  if (source?.title) chat.title = `${source.title} (fork)`;
  store.chats.push(chat);
  store.activeId = chat.id;
  idbPutChat(chat);
  idbPutActiveId(chat.id);
  state.messages = chat.messages;
  renderConversation(state.messages);
  updateSystemPromptAvailability();
  promptEl.focus();
}

export function addRegenerateButton(messageObj) {
  chatEl.querySelectorAll(".regen-btn").forEach((b) => b.remove());
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn regen-btn";
  btn.textContent = "Regenerate";
  btn.title = "Remove this reply and generate a new one";
  btn.addEventListener("click", regenerateLast);
  messageObj.meta.appendChild(btn);
}

async function regenerateLast() {
  if (sendBtn.disabled) return;
  if (
    !state.messages.length ||
    state.messages[state.messages.length - 1].role !== "assistant"
  ) {
    return;
  }
  state.messages = state.messages.slice(0, -1);
  saveChat();
  renderConversation(state.messages);
  updateSystemPromptAvailability();

  const options = getGenOptions();
  try {
    await sendChatRequest(apiMessages(), options);
  } finally {
    promptEl.focus();
  }
}
