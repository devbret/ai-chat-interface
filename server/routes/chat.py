import json
from flask import Blueprint, request, jsonify, Response, stream_with_context
import requests

from server.config import OLLAMA_BASE_URL, OLLAMA_MODEL
from server.ollama import ollama_chat, ollama_error_message, raise_for_status_streaming
from server.prompts import with_system_prompt

bp = Blueprint("chat", __name__)

@bp.post("/api/chat-sync")
def chat_sync():
    data = request.get_json(force=True) or {}
    messages = with_system_prompt(data.get("messages") or [])
    options  = data.get("options") or {}
    model    = data.get("model") or OLLAMA_MODEL

    r = ollama_chat(messages, stream=False, options=options, model=model)
    r.raise_for_status()
    j = r.json()
    return jsonify({
        "role": j.get("message", {}).get("role", "assistant"),
        "content": j.get("message", {}).get("content", ""),
        "thinking": j.get("message", {}).get("thinking", ""),
        "raw": j
    })

@bp.post("/api/chat-stream")
def chat_stream():
    data = request.get_json(force=True) or {}
    messages = with_system_prompt(data.get("messages") or [])
    options  = data.get("options") or {}
    model    = data.get("model") or OLLAMA_MODEL

    def sse_from_ollama():
        try:
            with ollama_chat(messages, stream=True, options=options, model=model) as r:
                raise_for_status_streaming(r)
                for line in r.iter_lines():
                    if not line:
                        continue
                    try:
                        j = json.loads(line.decode("utf-8"))
                    except Exception:
                        continue
                    msg = j.get("message") or {}
                    if msg.get("thinking"):
                        yield f"data: {json.dumps({'thinking': msg['thinking']})}\n\n"
                    if msg.get("content"):
                        yield f"data: {json.dumps({'delta': msg['content'], 'done': False})}\n\n"
                    if j.get("done"):
                        yield "data: {\"done\": true}\n\n"
        except requests.RequestException as e:
            yield f"data: {json.dumps({'error': ollama_error_message(e)})}\n\n"

    headers = {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive"}
    return Response(stream_with_context(sse_from_ollama()), headers=headers)

@bp.get("/api/models")
def list_models():
    r = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=30)
    r.raise_for_status()
    return jsonify(r.json())
