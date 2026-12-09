import "./theme.js";
import "./composer.js";
import "./dropzone.js";
import "./backup.js";
import "./shortcuts.js";
import { updateSystemPromptAvailability } from "./controls.js";
import { renderConversation } from "./conversation.js";
import { renderEmptyState } from "./empty-state.js";
import { loadModels } from "./models.js";
import { state } from "./state.js";
import { currentChat, initStore } from "./storage.js";

(async () => {
  try {
    await initStore();
  } catch (e) {
    console.warn("IndexedDB unavailable; chats will not persist.", e);
  }
  const activeChatOnLoad = currentChat();
  if (activeChatOnLoad) {
    state.messages = activeChatOnLoad.messages;
    renderConversation(state.messages);
  } else {
    renderEmptyState();
  }
  updateSystemPromptAvailability();
  loadModels();
})();
