import os
from dotenv import load_dotenv

load_dotenv()

def require_env(name: str) -> str:
    val = os.getenv(name)
    if not val:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return val

def int_env(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return int(raw)
    except ValueError:
        raise RuntimeError(f"Environment variable {name} must be an integer (got {raw!r}).")

OLLAMA_BASE_URL = require_env("OLLAMA_BASE_URL")
OLLAMA_MODEL    = require_env("OLLAMA_MODEL")

MAX_UPLOAD_MB        = int_env("MAX_UPLOAD_MB", 10)
MAX_VIDEO_UPLOAD_MB  = int_env("MAX_VIDEO_UPLOAD_MB", 50)
VIDEO_FRAMES         = int_env("VIDEO_FRAMES", 8)
VIDEO_FRAME_WIDTH    = int_env("VIDEO_FRAME_WIDTH", 768)
ANALYSIS_NUM_CTX     = int_env("ANALYSIS_NUM_CTX", 32768)
TOOL_MAX_ITERATIONS  = int_env("TOOL_MAX_ITERATIONS", 5)

TOOL_TIMEOUT_SECONDS  = int_env("TOOL_TIMEOUT_SECONDS", 20)
TOOL_OUTPUT_MAX_CHARS = int_env("TOOL_OUTPUT_MAX_CHARS", 8000)
