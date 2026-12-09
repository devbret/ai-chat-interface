import { chatTitle } from "./storage.js";

export function downloadBlob(name, mime, text) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function chatToMarkdown(chat) {
  const roleNames = { system: "System", user: "User", assistant: "Assistant" };
  const lines = [
    `# ${chatTitle(chat)}`,
    "",
    `Exported ${new Date().toLocaleString()} · ${chat.messages.length} messages`,
  ];
  for (const m of chat.messages) {
    lines.push(
      "",
      "---",
      "",
      `**${roleNames[m.role]}**${m.time ? ` · ${m.time}` : ""}`,
      "",
      m.content,
    );
  }
  return lines.join("\n") + "\n";
}

export function exportChatMarkdown(chat) {
  const slug =
    chatTitle(chat)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "chat";
  downloadBlob(`${slug}.md`, "text/markdown", chatToMarkdown(chat));
}
