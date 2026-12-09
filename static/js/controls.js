import {
  attachBtn,
  attachImageBtn,
  attachVideoBtn,
  clearFileBtn,
  composer,
  fileInput,
  fileStreamToggle,
  framesInput,
  imageInput,
  modelEl,
  numCtxEl,
  numPredictEl,
  promptEl,
  sendBtn,
  stopBtn,
  streamToggle,
  sysEl,
  sysToggle,
  taskInput,
  tempEl,
  toolsToggle,
  videoInput,
} from "./dom.js";
import { state } from "./state.js";

function conversationStarted() {
  return state.messages.length > 0;
}

export function updateSystemPromptAvailability() {
  const started = conversationStarted();
  const lockMsg =
    "System prompt applies to a new conversation. Start a new chat to change it.";
  sysToggle.disabled = started;
  sysEl.disabled = started;
  const labelEl = sysToggle.closest("label");
  if (labelEl) labelEl.title = started ? lockMsg : "";
  sysEl.title = started ? lockMsg : "";
}

export function getGenOptions() {
  const numPredict = parseInt(numPredictEl.value, 10);
  return {
    temperature: parseFloat(tempEl.value || "0.2"),
    num_predict: Number.isNaN(numPredict) ? -1 : numPredict,
    num_ctx: parseInt(numCtxEl.value || "8192", 10),
  };
}

export function setStreamingUI(isStreaming) {
  sendBtn.disabled = isStreaming;
  stopBtn.hidden = !isStreaming;
  composer.classList.toggle("busy", isStreaming);

  promptEl.disabled = isStreaming;
  sysEl.disabled = isStreaming;
  streamToggle.disabled = isStreaming;
  toolsToggle.disabled = isStreaming;
  sysToggle.disabled = isStreaming;
  modelEl.disabled = isStreaming;
  tempEl.disabled = isStreaming;
  numPredictEl.disabled = isStreaming;
  numCtxEl.disabled = isStreaming;

  attachBtn.disabled = isStreaming;
  fileInput.disabled = isStreaming;
  attachImageBtn.disabled = isStreaming;
  imageInput.disabled = isStreaming;
  attachVideoBtn.disabled = isStreaming;
  videoInput.disabled = isStreaming;
  taskInput.disabled = isStreaming;
  framesInput.disabled = isStreaming;
  fileStreamToggle.disabled = isStreaming;
  clearFileBtn.disabled = isStreaming;

  if (!isStreaming) updateSystemPromptAvailability();
}

export function autoResizeTextarea() {
  promptEl.style.height = "auto";
  promptEl.style.height = Math.min(promptEl.scrollHeight, 240) + "px";
}

promptEl.addEventListener("input", autoResizeTextarea);
