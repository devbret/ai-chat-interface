import { autoResizeTextarea } from "./controls.js";
import {
  attachBtn,
  attachImageBtn,
  attachVideoBtn,
  chatEl,
  promptEl,
} from "./dom.js";

const EMPTY_STATE_HTML = `
  <div class="empty-state">
    <div class="empty-hero">
      <div class="empty-badge" aria-hidden="true">💬</div>
      <h2>How can I help?</h2>
      <p>Chat with your local model, or bring in a document or video to analyze - everything runs through your own Ollama instance. You can also drag &amp; drop a file anywhere.</p>
    </div>

    <div class="empty-cards">
      <button type="button" class="empty-card" data-action="chat">
        <span class="empty-card-icon" aria-hidden="true">💬</span>
        <span class="empty-card-title">Ask anything</span>
        <span class="empty-card-desc">Start a conversation with the model.</span>
      </button>
      <button type="button" class="empty-card" data-action="txt">
        <span class="empty-card-icon" aria-hidden="true">📄</span>
        <span class="empty-card-title">Analyze a document</span>
        <span class="empty-card-desc">Summarize or extract from a .txt file.</span>
      </button>
      <button type="button" class="empty-card" data-action="image">
        <span class="empty-card-icon" aria-hidden="true">🖼️</span>
        <span class="empty-card-title">Analyze an image</span>
        <span class="empty-card-desc">Describe or answer questions about a picture.</span>
      </button>
      <button type="button" class="empty-card" data-action="video">
        <span class="empty-card-icon" aria-hidden="true">🎬</span>
        <span class="empty-card-title">Analyze a video</span>
        <span class="empty-card-desc">Describe what happens across the frames.</span>
      </button>
    </div>

    <div class="empty-suggestions">
      <span class="empty-sug-label">Try</span>
      <button type="button" class="empty-chip" data-prompt="Explain like I'm five: ">Explain something simply</button>
      <button type="button" class="empty-chip" data-prompt="Summarize the following text: ">Summarize text</button>
      <button type="button" class="empty-chip" data-prompt="Write a short Python function that ">Write a code snippet</button>
    </div>
  </div>
`;

export function renderEmptyState() {
  if (chatEl.querySelector(".message")) return;
  chatEl.innerHTML = EMPTY_STATE_HTML;

  const es = chatEl.querySelector(".empty-state");
  if (!es) return;

  es.addEventListener("click", (e) => {
    const card = e.target.closest("[data-action]");
    if (card) {
      const action = card.dataset.action;
      if (action === "txt") attachBtn.click();
      else if (action === "image") attachImageBtn.click();
      else if (action === "video") attachVideoBtn.click();
      else promptEl.focus();
      return;
    }

    const chip = e.target.closest("[data-prompt]");
    if (chip) {
      promptEl.value = chip.dataset.prompt;
      autoResizeTextarea();
      promptEl.focus();
    }
  });
}

export function clearEmptyState() {
  const es = chatEl.querySelector(".empty-state");
  if (es) es.remove();
}
