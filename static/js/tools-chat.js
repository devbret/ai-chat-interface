import { addForkButton, addRegenerateButton } from "./actions.js";
import { modelEl } from "./dom.js";
import {
  addTypingIndicator,
  createMessage,
  finalizeAssistantMessage,
  setBubbleContent,
  setBubbleState,
  setMessageTag,
} from "./messages.js";
import {
  appendAssistantMessageToHistory,
  runAssistantRequest,
  showStreamError,
} from "./requests.js";
import { streamSSE } from "./sse.js";
import { appendThinking } from "./thinking.js";
import {
  toolTraceFinalText,
  toolTranscriptMarkdown,
} from "./tool-transcript.js";

function completeToolsMessage(assistantMsg, tagPrefix, trace, stopped) {
  let display = toolTranscriptMarkdown(trace);
  if (stopped === "max_iterations") {
    display += `${display ? "\n\n" : ""}> ⚠️ *Stopped: tool iteration limit reached.*`;
  }
  const finalText = toolTraceFinalText(trace);
  setBubbleState(assistantMsg.bubble, "done");
  setBubbleContent(assistantMsg.bubble, display, { markdown: true });
  setMessageTag(
    assistantMsg,
    modelEl.value ? `${tagPrefix} • ${modelEl.value}` : tagPrefix,
  );
  const stored = appendAssistantMessageToHistory(finalText, {
    kind: "chat",
    toolTrace: trace,
  });
  finalizeAssistantMessage(assistantMsg, finalText);
  addForkButton(assistantMsg, stored);
  addRegenerateButton(assistantMsg);
}

export async function askToolsSync(msgs, options) {
  const assistantMsg = createMessage("assistant", "Working…", {
    tag: "tools",
    state: "pending",
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "tools",
    {
      url: "/api/chat-tools-sync",
      json: { messages: msgs, options, model: modelEl.value },
    },
    async (res) => {
      const data = await res.json();
      completeToolsMessage(
        assistantMsg,
        "tools",
        data.trace || [],
        data.stopped,
      );
    },
  );
}

export async function askToolsStream(msgs, options) {
  const assistantMsg = createMessage("assistant", "", {
    tag: "tools",
    state: "pending",
    markdown: false,
  });

  addTypingIndicator(assistantMsg.bubble);

  const trace = [];
  const renderLive = () => {
    setBubbleContent(assistantMsg.bubble, toolTranscriptMarkdown(trace), {
      markdown: true,
    });
  };

  await runAssistantRequest(
    assistantMsg,
    "tools",
    {
      url: "/api/chat-tools-stream",
      json: { messages: msgs, options, model: modelEl.value },
      sse: true,
      getPartial: () => toolTranscriptMarkdown(trace),
    },
    async (res) => {
      setBubbleContent(assistantMsg.bubble, "", { markdown: true });

      await streamSSE(res, (payload) => {
        if (payload.error) {
          showStreamError(
            assistantMsg,
            "tools",
            payload.error,
            toolTranscriptMarkdown(trace),
          );
        } else if (payload.thinking) {
          appendThinking(assistantMsg, payload.thinking);
        } else if (payload.tool_call) {
          trace.push({
            type: "tool",
            name: payload.tool_call.name,
            arguments: payload.tool_call.arguments,
          });
          renderLive();
        } else if (payload.tool_result) {
          const pending = [...trace]
            .reverse()
            .find((item) => item.type === "tool" && item.result == null);
          if (pending) pending.result = payload.tool_result.content;
          renderLive();
        } else if (payload.done) {
          completeToolsMessage(assistantMsg, "tools", trace, payload.stopped);
        } else if (payload.delta) {
          const last = trace[trace.length - 1];
          if (last && last.type === "text") {
            last.text += payload.delta;
          } else {
            trace.push({ type: "text", text: payload.delta });
          }
          renderLive();
        }
      });
    },
  );
}
