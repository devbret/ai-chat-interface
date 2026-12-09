from typing import List

from server.config import ANALYSIS_NUM_CTX
from server.ollama import ollama_chat

def chunk_text(text: str, max_chars: int = 6000) -> List[str]:
    chunks = []
    start = 0
    n = len(text)
    while start < n:
        end = min(start + max_chars, n)
        cut = text.rfind("\n\n", start, end)
        if cut == -1 or cut <= start + int(max_chars * 0.5):
            cut = end
        chunks.append(text[start:cut].strip())
        start = cut
    return [c for c in chunks if c]

def summarize_chunk(chunk: str, extra_instruction: str = "", model=None) -> str:
    sys = "You are a precise summarizer. Extract the key ideas succinctly."
    if extra_instruction:
        sys += " " + extra_instruction.strip()
    r = ollama_chat(
        [
            {"role": "system", "content": sys},
            {"role": "user", "content": f"Summarize the following text:\n\n{chunk}"}
        ],
        stream=False,
        options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": 512},
        model=model
    )
    r.raise_for_status()
    return r.json().get("message", {}).get("content", "").strip()

def final_synthesis(summaries: List[str], user_task: str = "Provide a concise overall summary with key themes, insights, and any notable entities/dates.", model=None) -> str:
    joined = "\n\n---\n\n".join(summaries)
    r = ollama_chat(
        [
            {"role": "system", "content": "You are an expert analyst. Synthesize multiple summaries into one clear, structured brief."},
            {"role": "user", "content": f"{user_task}\n\nHere are section summaries:\n\n{joined}"}
        ],
        stream=False,
        options={"temperature": 0.2, "num_ctx": ANALYSIS_NUM_CTX, "num_predict": -1},
        model=model
    )
    r.raise_for_status()
    return r.json().get("message", {}).get("content", "").strip()
