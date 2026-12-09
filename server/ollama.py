import requests

from server.config import OLLAMA_BASE_URL, OLLAMA_MODEL

def ollama_chat(messages, stream=False, options=None, model=None, tools=None):
    payload = {
        "model": model or OLLAMA_MODEL,
        "messages": messages,
        "stream": stream,
        "options": options or {}
    }
    if tools:
        payload["tools"] = tools
    return requests.post(f"{OLLAMA_BASE_URL}/api/chat", json=payload, stream=stream, timeout=600)

def raise_for_status_streaming(r):
    if r.status_code >= 400:
        try:
            r.content
        except Exception:
            pass
    r.raise_for_status()

def ollama_error_message(e: requests.RequestException) -> str:
    resp = getattr(e, "response", None)
    if resp is None:
        return f"Upstream Ollama request failed: {e}"
    detail = ""
    try:
        body = resp.json()
        if isinstance(body, dict):
            detail = str(body.get("error") or "").strip()
    except Exception:
        try:
            detail = (resp.text or "").strip()
        except Exception:
            detail = ""
    if detail:
        return f"Ollama returned HTTP {resp.status_code}: {detail[:1000]}"
    return f"Ollama returned HTTP {resp.status_code}: {resp.reason or 'error'}"
