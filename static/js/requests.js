import { addForkButton, addRegenerateButton } from "./actions.js";
import { setStreamingUI } from "./controls.js";
import { modelEl } from "./dom.js";
import {
  finalizeAssistantMessage,
  setBubbleContent,
  setBubbleState,
  setMessageTag,
} from "./messages.js";
import { safeReadError } from "./sse.js";
import { pushMessage, state } from "./state.js";
import { currentChat } from "./storage.js";
import { finishThinking } from "./thinking.js";
import { maybeAutoTitle } from "./titles.js";

export function appendAssistantMessageToHistory(content, extra = {}) {
  const stored = pushMessage({
    role: "assistant",
    content,
    model: modelEl.value,
    ...extra,
  });
  maybeAutoTitle(currentChat());
  return stored;
}

export function completeAssistantMessage(assistantMsg, tag, content) {
  const isAnalysis = /^(file|video|image)/.test(tag);
  finishThinking(assistantMsg);
  setBubbleState(assistantMsg.bubble, "done");
  setBubbleContent(assistantMsg.bubble, content, { markdown: true });
  setMessageTag(
    assistantMsg,
    modelEl.value ? `${tag} • ${modelEl.value}` : tag,
  );
  const stored = appendAssistantMessageToHistory(content, {
    kind: isAnalysis ? "analysis" : "chat",
  });
  finalizeAssistantMessage(assistantMsg, content);
  addForkButton(assistantMsg, stored);
  if (!isAnalysis) addRegenerateButton(assistantMsg);
}

export function showStreamError(assistantMsg, tagPrefix, errText, partial) {
  setBubbleState(assistantMsg.bubble, "error");
  setBubbleContent(
    assistantMsg.bubble,
    partial ? `${partial}\n\n_Error: ${errText}_` : `Error: ${errText}`,
    { markdown: !!partial },
  );
  setMessageTag(assistantMsg, `${tagPrefix} • error`);
}

export async function runAssistantRequest(
  assistantMsg,
  tagPrefix,
  req,
  handler,
) {
  setStreamingUI(true);
  state.currentAbort = new AbortController();

  try {
    const res = await fetch(req.url, {
      method: "POST",
      headers: req.json ? { "Content-Type": "application/json" } : undefined,
      body: req.json ? JSON.stringify(req.json) : req.body,
      signal: state.currentAbort.signal,
    });

    if (!res.ok || (req.sse && !res.body)) {
      const errText = await safeReadError(res);
      setBubbleState(assistantMsg.bubble, "error");
      setBubbleContent(
        assistantMsg.bubble,
        `Error ${res.status || ""}: ${errText || "Request failed"}`,
        { markdown: false },
      );
      setMessageTag(assistantMsg, `${tagPrefix} • error`);
      return;
    }

    await handler(res);
  } catch (e) {
    const partial = (req.getPartial && req.getPartial()) || "";
    if (e?.name === "AbortError") {
      setBubbleState(assistantMsg.bubble, "canceled");
      setBubbleContent(assistantMsg.bubble, partial || "Canceled.", {
        markdown: !!partial,
      });
      setMessageTag(assistantMsg, `${tagPrefix} • canceled`);
    } else {
      setBubbleState(assistantMsg.bubble, "error");
      setBubbleContent(
        assistantMsg.bubble,
        partial || `Error: ${e?.message || e}`,
        { markdown: !!partial },
      );
      setMessageTag(assistantMsg, `${tagPrefix} • error`);
    }
  } finally {
    finishThinking(assistantMsg);
    setStreamingUI(false);
    state.currentAbort = null;
  }
}
