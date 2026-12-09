import json
from flask import Blueprint, request, jsonify, Response, stream_with_context, abort
import requests

from server.config import ANALYSIS_NUM_CTX, MAX_UPLOAD_MB
from server.ollama import ollama_chat, ollama_error_message, raise_for_status_streaming
from server.summarize import chunk_text, final_synthesis, summarize_chunk
from server.uploads import enforce_upload_limit, read_txt_from_upload

bp = Blueprint("analyze_file", __name__)

@bp.post("/api/analyze-file")
def analyze_file_sync():
    enforce_upload_limit(MAX_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task = request.form.get("task", "").strip()
    model = request.form.get("model") or None

    text = read_txt_from_upload(f)
    chunks = chunk_text(text, max_chars=6000)

    if len(chunks) == 1:
        sys = "You are a precise analyst."
        prompt = f"{task or 'Summarize the main points clearly.'}\n\nText:\n{text}"
        r = ollama_chat(
            [{"role": "system", "content": sys},
             {"role": "user", "content": prompt}],
            stream=False,
            options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
            model=model
        )
        r.raise_for_status()
        out = r.json().get("message", {}).get("content", "").strip()
        return jsonify({"result": out, "chunks": 1})

    summaries = [summarize_chunk(c, extra_instruction=task, model=model) for c in chunks]
    final = final_synthesis(summaries, user_task=task or "Provide a concise overall summary with key themes, insights, and notable entities/dates.", model=model)
    return jsonify({"result": final, "chunks": len(chunks)})

@bp.post("/api/analyze-file-stream")
def analyze_file_stream():
    enforce_upload_limit(MAX_UPLOAD_MB)
    if "file" not in request.files:
        abort(400, description="Missing file.")
    f = request.files["file"]
    task = request.form.get("task", "").strip()
    model = request.form.get("model") or None
    text = read_txt_from_upload(f)
    chunks = chunk_text(text, max_chars=6000)

    def run():
        try:
            if len(chunks) == 1:
                sys = "You are a precise analyst."
                prompt = f"{task or 'Summarize the main points clearly.'}\n\nText:\n{chunks[0]}"
                with ollama_chat(
                    [{"role": "system", "content": sys},
                     {"role": "user", "content": prompt}],
                    stream=True,
                    options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
                    model=model
                ) as r:
                    raise_for_status_streaming(r)
                    assembled = []
                    for line in r.iter_lines():
                        if not line:
                            continue
                        try: j = json.loads(line.decode("utf-8"))
                        except Exception: continue
                        msg = j.get("message") or {}
                        if msg.get("thinking"):
                            yield f"data: {json.dumps({'stage':'final','thinking':msg['thinking']})}\n\n"
                        if msg.get("content"):
                            delta = msg["content"]
                            assembled.append(delta)
                            yield f"data: {json.dumps({'stage':'final','delta':delta})}\n\n"
                        if j.get("done"):
                            text_final = "".join(assembled)
                            yield f"data: {json.dumps({'stage':'final','text':text_final})}\n\n"
                            yield "data: {\"done\": true}\n\n"
                            return
                yield f"data: {json.dumps({'stage':'final','text':''.join(assembled)})}\n\n"
                yield "data: {\"done\": true}\n\n"
                return
            summaries = []
            N = len(chunks)
            for i, c in enumerate(chunks, start=1):
                s = summarize_chunk(c, extra_instruction=task, model=model)
                summaries.append(s)
                yield f"data: {json.dumps({'stage':'chunk','index':i,'of':N,'summary':s})}\n\n"
            final = final_synthesis(summaries, user_task=task or "Provide a concise overall summary with key themes, insights, and notable entities/dates.", model=model)
            yield f"data: {json.dumps({'stage':'final','text':final})}\n\n"
            yield "data: {\"done\": true}\n\n"
        except requests.RequestException as e:
            yield f"data: {json.dumps({'error': ollama_error_message(e)})}\n\n"

    headers = {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive"}
    return Response(stream_with_context(run()), headers=headers)
