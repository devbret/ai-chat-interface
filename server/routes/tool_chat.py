import json
from flask import Blueprint, request, jsonify, Response, stream_with_context
import requests

from server.config import OLLAMA_MODEL
from server.ollama import ollama_error_message
from server.prompts import with_system_prompt
from server.tool_loop import assemble_tool_trace, tool_loop_events

bp = Blueprint("tool_chat", __name__)

@bp.post("/api/chat-tools-sync")
def chat_tools_sync():
    data = request.get_json(force=True) or {}
    messages = with_system_prompt(data.get("messages") or [])
    options  = data.get("options") or {}
    model    = data.get("model") or OLLAMA_MODEL

    content, trace, stopped = assemble_tool_trace(tool_loop_events(messages, options, model))
    out = {"role": "assistant", "content": content, "trace": trace}
    if stopped:
        out["stopped"] = stopped
    return jsonify(out)

@bp.post("/api/chat-tools-stream")
def chat_tools_stream():
    data = request.get_json(force=True) or {}
    messages = with_system_prompt(data.get("messages") or [])
    options  = data.get("options") or {}
    model    = data.get("model") or OLLAMA_MODEL

    def run():
        try:
            for ev in tool_loop_events(messages, options, model):
                yield f"data: {json.dumps(ev)}\n\n"
        except requests.RequestException as e:
            yield f"data: {json.dumps({'error': ollama_error_message(e)})}\n\n"

    headers = {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive"}
    return Response(stream_with_context(run()), headers=headers)
