import { flashBadge, showFileBadge } from "./attachments.js";
import {
  dropOverlay,
  fileInput,
  imageInput,
  promptEl,
  sendBtn,
  videoInput,
} from "./dom.js";

const VIDEO_EXTS = [".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"];
const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp"];
const TXT_EXTS = [".txt"];

let dragHideTimer = null;

function hideDropOverlay() {
  clearTimeout(dragHideTimer);
  dragHideTimer = null;
  dropOverlay.hidden = true;
}

function dropHasFiles(e) {
  return Array.from(e.dataTransfer?.types || []).includes("Files");
}

function setInputFile(input, file) {
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
}

function hasExt(name, exts) {
  const lower = (name || "").toLowerCase();
  return exts.some((ext) => lower.endsWith(ext));
}

function acceptDroppedFile(file) {
  if (hasExt(file.name, VIDEO_EXTS)) {
    fileInput.value = "";
    imageInput.value = "";
    setInputFile(videoInput, file);
    showFileBadge(file.name);
  } else if (hasExt(file.name, IMAGE_EXTS)) {
    fileInput.value = "";
    videoInput.value = "";
    setInputFile(imageInput, file);
    showFileBadge(file.name);
  } else if (hasExt(file.name, TXT_EXTS)) {
    videoInput.value = "";
    imageInput.value = "";
    setInputFile(fileInput, file);
    showFileBadge(file.name);
  } else {
    flashBadge("Unsupported file type");
    return;
  }
  promptEl.focus();
}

window.addEventListener("dragover", (e) => {
  if (!dropHasFiles(e) || sendBtn.disabled) return;
  e.preventDefault();
  dropOverlay.hidden = false;
  clearTimeout(dragHideTimer);
  dragHideTimer = setTimeout(hideDropOverlay, 120);
});

window.addEventListener("dragleave", (e) => {
  if (e.relatedTarget === null) hideDropOverlay();
});

window.addEventListener("drop", (e) => {
  hideDropOverlay();
  if (!dropHasFiles(e)) return;
  e.preventDefault();
  if (sendBtn.disabled) return;
  const file = e.dataTransfer.files?.[0];
  if (file) acceptDroppedFile(file);
});
