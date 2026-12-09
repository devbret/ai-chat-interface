from typing import List

CHAT_SYSTEM_PROMPT = (
    "You are a helpful assistant. Write all mathematical notation as LaTeX, "
    "using $...$ delimiters for inline math and $$...$$ delimiters for display "
    "math. Never copy {\\displaystyle ...} wrappers, MathML, or other raw math "
    "markup from web pages or tool results; rewrite any formula you quote as "
    "clean delimited LaTeX."
)

def with_system_prompt(messages):
    if any(isinstance(m, dict) and m.get("role") == "system" for m in messages):
        return messages
    return [{"role": "system", "content": CHAT_SYSTEM_PROMPT}] + list(messages)

def image_messages(b64: str, task: str = "") -> List[dict]:
    sys = ("You are a careful image analyst. Describe the image accurately: the setting, "
           "key objects, people, any visible text, and notable details.")
    user_text = task.strip() if task else "Describe this image."
    return [
        {"role": "system", "content": sys},
        {"role": "user", "content": user_text, "images": [b64]},
    ]

def video_messages(frames: List[str], task: str = "") -> List[dict]:
    sys = ("You are a careful video analyst. You are given a sequence of still frames "
           "sampled in chronological order from a short video. Reason about what happens "
           "across the clip - describe the setting, key objects, people, actions, any visible "
           "text, and how things change from frame to frame. Present one coherent account of "
           "the video rather than describing each frame in isolation.")
    user_text = task.strip() if task else "Describe what is happening in this video."
    user_text += (f"\n\n(The {len(frames)} attached images are frames sampled evenly "
                  "from the video, in chronological order.)")
    return [
        {"role": "system", "content": sys},
        {"role": "user", "content": user_text, "images": frames},
    ]
