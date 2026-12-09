import { framesInput, modelEl } from "./dom.js";
import {
  addTypingIndicator,
  setBubbleContent,
  setBubbleState,
} from "./messages.js";
import {
  completeAssistantMessage,
  runAssistantRequest,
  showStreamError,
} from "./requests.js";
import { streamSSE } from "./sse.js";
import { appendThinking } from "./thinking.js";

function analysisForm(file, task, frames) {
  const form = new FormData();
  form.append("file", file);
  if (task) form.append("task", task);
  if (modelEl.value) form.append("model", modelEl.value);
  if (frames != null) form.append("frames", frames);
  return form;
}

export async function analyzeFileSyncToChat(file, task, assistantMsg) {
  setBubbleState(assistantMsg.bubble, "pending");
  setBubbleContent(assistantMsg.bubble, "Uploading and analyzing…", {
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "file • sync",
    {
      url: "/api/analyze-file",
      body: analysisForm(file, task),
    },
    async (res) => {
      const j = await res.json();
      completeAssistantMessage(assistantMsg, "file • sync", j.result || "");
    },
  );
}

export async function analyzeFileStreamToChat(file, task, assistantMsg) {
  let chunkText = "";
  let finalText = "";
  const partial = () => buildFileAnalysisMarkdown(chunkText, finalText);

  await runAssistantRequest(
    assistantMsg,
    "file • stream",
    {
      url: "/api/analyze-file-stream",
      body: analysisForm(file, task),
      sse: true,
      getPartial: partial,
    },
    async (res) => {
      setBubbleContent(assistantMsg.bubble, "", { markdown: true });

      await streamSSE(res, (payload) => {
        if (payload.error) {
          showStreamError(
            assistantMsg,
            "file • stream",
            payload.error,
            partial(),
          );
          return;
        }

        if (payload.done) {
          completeAssistantMessage(assistantMsg, "file • stream", partial());
          return;
        }

        if (payload.thinking) {
          appendThinking(assistantMsg, payload.thinking);
          return;
        }

        if (payload.stage === "chunk") {
          chunkText += `\n\n## Chunk ${payload.index}/${payload.of}\n\n${payload.summary || ""}`;
        } else if (payload.stage === "final") {
          if (payload.delta) {
            finalText += payload.delta;
          } else if (payload.text) {
            finalText = payload.text;
          }
        }

        setBubbleContent(assistantMsg.bubble, partial() || "Working…", {
          markdown: true,
        });
      });
    },
  );
}

export async function analyzeImageSyncToChat(file, task, assistantMsg) {
  setBubbleState(assistantMsg.bubble, "pending");
  setBubbleContent(assistantMsg.bubble, "Uploading and analyzing…", {
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "image • sync",
    {
      url: "/api/analyze-image",
      body: analysisForm(file, task),
    },
    async (res) => {
      const j = await res.json();
      completeAssistantMessage(assistantMsg, "image • sync", j.result || "");
    },
  );
}

export async function analyzeImageStreamToChat(file, task, assistantMsg) {
  let accumulated = "";

  await runAssistantRequest(
    assistantMsg,
    "image • stream",
    {
      url: "/api/analyze-image-stream",
      body: analysisForm(file, task),
      sse: true,
      getPartial: () => accumulated,
    },
    async (res) => {
      await streamSSE(res, (payload) => {
        if (payload.error) {
          showStreamError(
            assistantMsg,
            "image • stream",
            payload.error,
            accumulated,
          );
        } else if (payload.thinking) {
          appendThinking(assistantMsg, payload.thinking);
        } else if (payload.done) {
          completeAssistantMessage(assistantMsg, "image • stream", accumulated);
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

export async function analyzeVideoSyncToChat(file, task, assistantMsg) {
  setBubbleState(assistantMsg.bubble, "pending");
  setBubbleContent(assistantMsg.bubble, "Extracting frames and analyzing…", {
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "video • sync",
    {
      url: "/api/analyze-video",
      body: analysisForm(file, task, framesInput.value || "8"),
    },
    async (res) => {
      const j = await res.json();
      completeAssistantMessage(
        assistantMsg,
        `video • sync • ${j.frames || 0} frames`,
        j.result || "",
      );
    },
  );
}

export async function analyzeVideoStreamToChat(file, task, assistantMsg) {
  let accumulated = "";
  let frameCount = 0;

  setBubbleContent(assistantMsg.bubble, "Extracting frames…", {
    markdown: false,
  });

  await runAssistantRequest(
    assistantMsg,
    "video • stream",
    {
      url: "/api/analyze-video-stream",
      body: analysisForm(file, task, framesInput.value || "8"),
      sse: true,
      getPartial: () => accumulated,
    },
    async (res) => {
      await streamSSE(res, (payload) => {
        if (payload.error) {
          showStreamError(
            assistantMsg,
            "video • stream",
            payload.error,
            accumulated,
          );
        } else if (payload.done) {
          completeAssistantMessage(
            assistantMsg,
            `video • stream • ${frameCount} frames`,
            accumulated,
          );
        } else if (payload.thinking) {
          appendThinking(assistantMsg, payload.thinking);
        } else if (payload.stage === "frames") {
          frameCount = payload.frames || 0;
          addTypingIndicator(assistantMsg.bubble);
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

function buildFileAnalysisMarkdown(chunkText, finalText) {
  let out = "";

  if (chunkText.trim()) {
    out += `# Chunk summaries\n${chunkText.trim()}`;
  }

  if (finalText.trim()) {
    out += `${out ? "\n\n---\n\n" : ""}# Final synthesis\n\n${finalText.trim()}`;
  }

  return out.trim();
}
