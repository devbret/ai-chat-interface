import {
  attachBtn,
  attachImageBtn,
  attachVideoBtn,
  clearFileBtn,
  fileBadge,
  fileInput,
  imageInput,
  videoInput,
} from "./dom.js";

export function flashBadge(text) {
  fileBadge.hidden = false;
  fileBadge.textContent = text;
  fileBadge.classList.add("warn");
  clearFileBtn.hidden = true;
  setTimeout(() => {
    if (fileBadge.classList.contains("warn")) clearFileBadge();
  }, 2200);
}

attachBtn.addEventListener("click", () => fileInput.click());
attachImageBtn.addEventListener("click", () => imageInput.click());
attachVideoBtn.addEventListener("click", () => videoInput.click());

fileInput.addEventListener("change", () => {
  const f = fileInput.files?.[0];
  if (f) {
    videoInput.value = "";
    imageInput.value = "";
    showFileBadge(f.name);
  } else {
    clearFileBadge();
  }
});

imageInput.addEventListener("change", () => {
  const f = imageInput.files?.[0];
  if (f) {
    fileInput.value = "";
    videoInput.value = "";
    showFileBadge(f.name);
  } else {
    clearFileBadge();
  }
});

videoInput.addEventListener("change", () => {
  const f = videoInput.files?.[0];
  if (f) {
    fileInput.value = "";
    imageInput.value = "";
    showFileBadge(f.name);
  } else {
    clearFileBadge();
  }
});

clearFileBtn.addEventListener("click", () => {
  fileInput.value = "";
  imageInput.value = "";
  videoInput.value = "";
  clearFileBadge();
});

export function getSelectedUpload() {
  const video = videoInput.files?.[0];
  if (video) return { file: video, kind: "video" };
  const image = imageInput.files?.[0];
  if (image) return { file: image, kind: "image" };
  const txt = fileInput.files?.[0];
  if (txt) return { file: txt, kind: "txt" };
  return null;
}

export function showFileBadge(name) {
  fileBadge.hidden = false;
  fileBadge.textContent = name;
  fileBadge.classList.remove("warn");
  clearFileBtn.hidden = false;
}

export function clearFileBadge() {
  fileBadge.hidden = true;
  fileBadge.textContent = "";
  fileBadge.classList.remove("warn");
  clearFileBtn.hidden = true;
}
