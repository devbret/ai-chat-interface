function fenced(text, lang = "") {
  const str = String(text ?? "");
  const longest = Math.max(
    2,
    ...(str.match(/`+/g) || [""]).map((s) => s.length),
  );
  const fence = "`".repeat(longest + 1);
  return `${fence}${lang}\n${str}\n${fence}`;
}

function escapeMarkdownText(text) {
  return String(text).replace(/([\\`*_{}[\]<>()#+\-.!|~])/g, "\\$1");
}

function searchResultsMarkdown(result) {
  const entries = String(result).trim().split("\n\n");
  const items = [];
  for (const entry of entries) {
    const m = entry.match(
      /^(\d+)\. ([^\n]+)\n\s+(https?:\/\/\S+)(?:\n[ \t]+(?!Page content:)([^\n]+))?(?:\n[ \t]+Page content:\n([\s\S]+))?$/,
    );
    if (!m) return null;
    const url = m[3].replace(/\(/g, "%28").replace(/\)/g, "%29");
    let item = `${m[1]}. [${escapeMarkdownText(m[2])}](${url})`;
    if (m[4]) {
      item += `\n   ${escapeMarkdownText(m[4].replace(/\s+/g, " ").trim())}`;
    }
    if (m[5]) {
      const quoted = m[5]
        .split("\n")
        .map((ln) => ln.trim())
        .filter(Boolean)
        .map((ln) => `   > ${escapeMarkdownText(ln)}`)
        .join("\n");
      item += `\n\n${quoted}\n`;
    }
    items.push(item);
  }
  return items.length ? items.join("\n") : null;
}

function toolResultMarkdown(step) {
  if (step.name === "search_web") {
    const md = searchResultsMarkdown(step.result);
    if (md) return md;
  }
  return fenced(step.result);
}

function toolStepMarkdown(step) {
  const args = step.arguments || {};
  const argsBlock =
    step.name === "run_python" && typeof args.code === "string"
      ? fenced(args.code, "python")
      : fenced(JSON.stringify(args, null, 2), "json");
  let md = `> ⚙️ **Tool call:** \`${step.name}\`\n\n${argsBlock}`;
  if (step.result != null) {
    md += `\n\n> ✅ **Result**\n\n${toolResultMarkdown(step)}`;
  } else {
    md += `\n\n> ⏳ *Running…*`;
  }
  return md;
}

export function toolTranscriptMarkdown(trace) {
  return (trace || [])
    .map((item) => (item.type === "tool" ? toolStepMarkdown(item) : item.text))
    .filter((s) => s && s.trim())
    .join("\n\n");
}

export function toolTraceFinalText(trace) {
  return (trace || [])
    .filter((item) => item.type === "text" && item.text.trim())
    .map((item) => item.text.trim())
    .join("\n\n");
}
