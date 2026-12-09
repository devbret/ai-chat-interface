import { modelEl, streamToggle, toolsToggle } from "./dom.js";
import {
  addTypingIndicator,
  createMessage,
  setBubbleContent,
} from "./messages.js";
import {
  completeAssistantMessage,
  runAssistantRequest,
  showStreamError,
} from "./requests.js";
import { streamSSE } from "./sse.js";
import { appendThinking } from "./thinking.js";
import { askToolsStream, askToolsSync } from "./tools-chat.js";

async function askSync(msgs, options) {
  const assistantMsg = createMessage("assistant", "Working…", {
    tag: "sync",
    state: "pending",
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "sync",
    {
      url: "/api/chat-sync",
      json: { messages: msgs, options, model: modelEl.value },
    },
    async (res) => {
      const data = await res.json();
      if (data.thinking) appendThinking(assistantMsg, data.thinking);
      completeAssistantMessage(assistantMsg, "sync", data.content || "");
    },
  );
}

async function askStream(msgs, options) {
  const assistantMsg = createMessage("assistant", "", {
    tag: "stream",
    state: "pending",
    markdown: false,
  });

  addTypingIndicator(assistantMsg.bubble);

  let accumulated = "";

  await runAssistantRequest(
    assistantMsg,
    "stream",
    {
      url: "/api/chat-stream",
      json: { messages: msgs, options, model: modelEl.value },
      sse: true,
      getPartial: () => accumulated,
    },
    async (res) => {
      await streamSSE(res, (payload) => {
        if (payload.error) {
          showStreamError(assistantMsg, "stream", payload.error, accumulated);
        } else if (payload.thinking) {
          appendThinking(assistantMsg, payload.thinking);
        } else if (payload.done) {
          completeAssistantMessage(assistantMsg, "stream", accumulated);
        } else if (payload.delta) {
          accumulated += payload.delta;
          setBubbleContent(assistantMsg.bubble, accumulated, {
            markdown: true,
          });
        }
      });
    },
  );
}

export function sendChatRequest(msgs, options) {
  if (toolsToggle.checked) {
    return streamToggle.checked
      ? askToolsStream(msgs, options)
      : askToolsSync(msgs, options);
  }
  return streamToggle.checked
    ? askStream(msgs, options)
    : askSync(msgs, options);
}
