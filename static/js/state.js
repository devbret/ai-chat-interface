import { formatTime } from "./format.js";
import {
  currentChat,
  genChatId,
  idbPutActiveId,
  idbPutChat,
  store,
} from "./storage.js";

export const state = {
  messages: [],
  currentAbort: null,
};

export function saveChat() {
  let chat = currentChat();
  if (!chat) {
    if (!state.messages.length) return;
    chat = {
      id: genChatId(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    store.chats.push(chat);
    store.activeId = chat.id;
    idbPutActiveId(chat.id);
  }
  chat.messages = state.messages;
  chat.updatedAt = Date.now();
  idbPutChat(chat);
}

export function pushMessage(msg) {
  const stored = { ...msg, time: formatTime(), ts: Date.now() };
  state.messages.push(stored);
  saveChat();
  return stored;
}

export function apiMessages() {
  return state.messages.map(({ role, content }) => ({ role, content }));
}
