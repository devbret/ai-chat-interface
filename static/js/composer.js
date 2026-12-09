import { addEditButton, addForkButton } from "./actions.js";
import {
  analyzeFileStreamToChat,
  analyzeFileSyncToChat,
  analyzeImageStreamToChat,
  analyzeImageSyncToChat,
  analyzeVideoStreamToChat,
  analyzeVideoSyncToChat,
} from "./analysis.js";
import { clearFileBadge, getSelectedUpload } from "./attachments.js";
import { sendChatRequest } from "./chat.js";
import { autoResizeTextarea, getGenOptions } from "./controls.js";
import {
  composer,
  fileInput,
  fileStreamToggle,
  imageInput,
  promptEl,
  stopBtn,
  sysEl,
  sysToggle,
  taskInput,
  videoInput,
} from "./dom.js";
import {
  addTypingIndicator,
  createMessage,
  setBubbleContent,
  setBubbleState,
  setMessageTag,
} from "./messages.js";
import { apiMessages, pushMessage, state } from "./state.js";

composer.addEventListener("submit", async (e) => {
  e.preventDefault();

  const selected = getSelectedUpload();
  if (selected) {
    const { file: f, kind } = selected;
    const label =
      kind === "video" ? "video" : kind === "image" ? "image" : "file";
    const task = [promptEl.value.trim(), taskInput.value.trim()]
      .filter(Boolean)
      .join("\n\n");
    const announce = task
      ? `Analyze: ${f.name} - ${task}`
      : `Analyze: ${f.name}`;

    const announceMsg = createMessage("user", announce, {
      tag: label,
      markdown: false,
    });

    if (kind === "image") {
      const img = document.createElement("img");
      img.className = "image-preview";
      img.alt = f.name;
      img.src = URL.createObjectURL(f);
      img.addEventListener("load", () => URL.revokeObjectURL(img.src));
      announceMsg.bubble.appendChild(img);
    }

    pushMessage({
      role: "user",
      content: task
        ? `I uploaded a ${label} named "${f.name}" and asked: ${task}`
        : `I uploaded a ${label} named "${f.name}" for analysis.`,
    });

    const assistantMsg = createMessage("assistant", "", {
      tag: `${label} • ${fileStreamToggle.checked ? "stream" : "sync"}`,
      state: "pending",
      markdown: false,
    });

    addTypingIndicator(assistantMsg.bubble);

    try {
      if (kind === "video") {
        if (fileStreamToggle.checked) {
          await analyzeVideoStreamToChat(f, task, assistantMsg);
        } else {
          await analyzeVideoSyncToChat(f, task, assistantMsg);
        }
      } else if (kind === "image") {
        if (fileStreamToggle.checked) {
          await analyzeImageStreamToChat(f, task, assistantMsg);
        } else {
          await analyzeImageSyncToChat(f, task, assistantMsg);
        }
      } else if (fileStreamToggle.checked) {
        await analyzeFileStreamToChat(f, task, assistantMsg);
      } else {
        await analyzeFileSyncToChat(f, task, assistantMsg);
      }
    } catch (err) {
      setBubbleState(assistantMsg.bubble, "error");
      setBubbleContent(assistantMsg.bubble, `Error: ${err?.message || err}`, {
        markdown: false,
      });
      setMessageTag(assistantMsg, `${label} • error`);
    } finally {
      fileInput.value = "";
      imageInput.value = "";
      videoInput.value = "";
      clearFileBadge();
      taskInput.value = "";
      promptEl.value = "";
      autoResizeTextarea();
      promptEl.focus();
    }

    return;
  }

  const userText = promptEl.value.trim();
  if (!userText) return;

  const sysText = sysToggle.checked
    ? sysEl.value.trim() || "You are a concise engineering assistant."
    : null;

  if (sysText && state.messages.length === 0) {
    pushMessage({ role: "system", content: sysText });
    createMessage("system", sysText, {
      tag: "session prompt",
      markdown: true,
    });
  }

  const userMsgObj = createMessage("user", userText, {
    tag: "chat",
    markdown: false,
  });

  const storedUserMsg = pushMessage({ role: "user", content: userText });
  addEditButton(userMsgObj, storedUserMsg);
  addForkButton(userMsgObj, storedUserMsg);
  promptEl.value = "";
  autoResizeTextarea();

  const options = getGenOptions();

  try {
    await sendChatRequest(apiMessages(), options);
  } finally {
    promptEl.focus();
  }
});

promptEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    composer.requestSubmit();
  }
});

stopBtn.addEventListener("click", () => {
  if (state.currentAbort) state.currentAbort.abort();
});
