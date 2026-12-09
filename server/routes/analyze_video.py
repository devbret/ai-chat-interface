import json
from flask import Blueprint, request, jsonify, Response, stream_with_context, abort
import requests

from server.config import ANALYSIS_NUM_CTX, MAX_VIDEO_UPLOAD_MB
from server.ollama import ollama_chat, ollama_error_message, raise_for_status_streaming
from server.prompts import video_messages
from server.uploads import enforce_upload_limit
from server.video import extract_video_frames, resolve_frame_count

bp = Blueprint("analyze_video", __name__)

@bp.post("/api/analyze-video")
def analyze_video_sync():
    enforce_upload_limit(MAX_VIDEO_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task  = request.form.get("task", "").strip()
    model = request.form.get("model") or None
    num_frames = resolve_frame_count(request.form.get("frames"))

    frames = extract_video_frames(f, num_frames=num_frames)
    r = ollama_chat(
        video_messages(frames, task),
        stream=False,
        options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
        model=model
    )
    r.raise_for_status()
    out = r.json().get("message", {}).get("content", "").strip()
    return jsonify({"result": out, "frames": len(frames)})

@bp.post("/api/analyze-video-stream")
def analyze_video_stream():
    enforce_upload_limit(MAX_VIDEO_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task  = request.form.get("task", "").strip()
    model = request.form.get("model") or None
    num_frames = resolve_frame_count(request.form.get("frames"))

    frames = extract_video_frames(f, num_frames=num_frames)
    messages = video_messages(frames, task)

    def run():
        yield f"data: {json.dumps({'stage':'frames','frames':len(frames)})}\n\n"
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
