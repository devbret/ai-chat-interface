import re, json

from server.config import TOOL_MAX_ITERATIONS
from server.ollama import ollama_chat, raise_for_status_streaming
from server.tools import TOOL_DEFINITIONS, execute_tool

KNOWN_TOOL_NAMES = sorted(t["function"]["name"] for t in TOOL_DEFINITIONS)
_TEXT_TOOL_CALL_RE = re.compile(
    r"\s*(?:\[TOOL_CALLS\])?\s*(" + "|".join(map(re.escape, KNOWN_TOOL_NAMES)) + r")\[ARGS\]\s*"
)
_TEXT_CALL_SNIFF_CHARS = 64

def _parse_text_tool_calls(content):
    if not content:
        return None
    calls = []
    decoder = json.JSONDecoder()
    pos = 0
    while True:
        m = _TEXT_TOOL_CALL_RE.match(content, pos)
        if not m:
            break
        try:
            args, pos = decoder.raw_decode(content, m.end())
        except ValueError:
            return None
        if not isinstance(args, dict):
            return None
        calls.append({"function": {"name": m.group(1), "arguments": args}})
        while pos < len(content) and content[pos] in " \t\r\n,":
            pos += 1
    if not calls or content[pos:].strip():
        return None
    return calls

def tool_loop_events(messages, options, model):
    convo = list(messages)
    for _ in range(TOOL_MAX_ITERATIONS):
        content_parts = []
        tool_calls = []
        mode = "buffer"
        buffered = ""
        with ollama_chat(convo, stream=True, options=options, model=model, tools=TOOL_DEFINITIONS) as r:
            raise_for_status_streaming(r)
            for line in r.iter_lines():
                if not line:
                    continue
                try:
                    j = json.loads(line.decode("utf-8"))
                except Exception:
                    continue
                msg = j.get("message") or {}
                thought = msg.get("thinking") or ""
                if thought:
                    yield {"thinking": thought}
                piece = msg.get("content") or ""
                if piece:
                    content_parts.append(piece)
                    if mode == "buffer":
                        buffered += piece
                        if _TEXT_TOOL_CALL_RE.match(buffered):
                            mode = "swallow"
                        elif len(buffered) >= _TEXT_CALL_SNIFF_CHARS:
                            mode = "stream"
                            yield {"delta": buffered}
                    elif mode == "stream":
                        yield {"delta": piece}
                for tc in msg.get("tool_calls") or []:
                    tool_calls.append(tc)
                if j.get("done"):
                    break
        content = "".join(content_parts)
        if not tool_calls:
            parsed = _parse_text_tool_calls(content)
            if parsed:
                tool_calls = parsed
                content = ""
        if mode != "stream" and content:
            yield {"delta": content}
        if not tool_calls:
            yield {"done": True}
            return
        convo.append({"role": "assistant", "content": content, "tool_calls": tool_calls})
        for tc in tool_calls:
            fn = tc.get("function") or {}
            name = fn.get("name", "")
            arguments = fn.get("arguments") or {}
            yield {"tool_call": {"name": name, "arguments": arguments}}
            result = execute_tool(name, arguments)
            yield {"tool_result": {"name": name, "content": result}}
            convo.append({"role": "tool", "tool_name": name, "content": result})
    yield {"done": True, "stopped": "max_iterations"}

def assemble_tool_trace(events):
    trace = []
    stopped = None
    for ev in events:
        if "delta" in ev:
            if trace and trace[-1].get("type") == "text":
                trace[-1]["text"] += ev["delta"]
            else:
                trace.append({"type": "text", "text": ev["delta"]})
        elif "tool_call" in ev:
            trace.append({"type": "tool",
                          "name": ev["tool_call"]["name"],
                          "arguments": ev["tool_call"]["arguments"]})
        elif "tool_result" in ev:
            for item in reversed(trace):
                if item.get("type") == "tool" and "result" not in item:
                    item["result"] = ev["tool_result"]["content"]
                    break
        elif ev.get("done"):
            stopped = ev.get("stopped")
    content = "\n\n".join(
        item["text"].strip() for item in trace
        if item.get("type") == "text" and item["text"].strip()
    )
    return content, trace, stopped
