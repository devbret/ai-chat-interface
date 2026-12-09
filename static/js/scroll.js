import { chatEl, scrollBottomBtn } from "./dom.js";

function isNearBottom(threshold = 80) {
  return (
    chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight <= threshold
  );
}

export function scrollChatToBottom(force = false) {
  if (force || isNearBottom()) {
    chatEl.scrollTop = chatEl.scrollHeight;
  }
  updateScrollButton();
}

function updateScrollButton() {
  scrollBottomBtn.hidden = isNearBottom();
}

chatEl.addEventListener("scroll", updateScrollButton);

scrollBottomBtn.addEventListener("click", () => {
  chatEl.scrollTo({ top: chatEl.scrollHeight, behavior: "smooth" });
  scrollBottomBtn.hidden = true;
});
