import json
from flask import Blueprint, request, jsonify, Response, stream_with_context, abort
import requests

from server.config import ANALYSIS_NUM_CTX, MAX_UPLOAD_MB
from server.ollama import ollama_chat, ollama_error_message, raise_for_status_streaming
from server.prompts import image_messages
from server.uploads import enforce_upload_limit, read_image_b64

bp = Blueprint("analyze_image", __name__)

@bp.post("/api/analyze-image")
def analyze_image_sync():
    enforce_upload_limit(MAX_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task  = request.form.get("task", "").strip()
    model = request.form.get("model") or None

    b64 = read_image_b64(f)
    r = ollama_chat(
        image_messages(b64, task),
        stream=False,
        options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
        model=model
    )
    r.raise_for_status()
    out = r.json().get("message", {}).get("content", "").strip()
    return jsonify({"result": out})

@bp.post("/api/analyze-image-stream")
def analyze_image_stream():
    enforce_upload_limit(MAX_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task  = request.form.get("task", "").strip()
    model = request.form.get("model") or None

    messages = image_messages(read_image_b64(f), task)

    def run():
        try:
            with ollama_chat(
                messages,
                stream=True,
                options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
                model=model
            ) as r:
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
                        yield f"data: {json.dumps({'delta': msg['content']})}\n\n"
                    if j.get("done"):
                        yield "data: {\"done\": true}\n\n"
                        return
        except requests.RequestException as e:
            yield f"data: {json.dumps({'error': ollama_error_message(e)})}\n\n"

    headers = {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive"}
    return Response(stream_with_context(run()), headers=headers)
