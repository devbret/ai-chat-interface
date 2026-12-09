import os, subprocess, sys, tempfile

from server.config import TOOL_TIMEOUT_SECONDS
from server.tools.output import truncate

def run_python(code: str = "") -> str:
    if not str(code).strip():
        return "Error: no code provided."
    with tempfile.TemporaryDirectory(prefix="tool_py_") as tmpdir:
        script = os.path.join(tmpdir, "script.py")
        with open(script, "w", encoding="utf-8") as fh:
            fh.write(str(code))
        try:
            proc = subprocess.run(
                [sys.executable, "-I", script],
                capture_output=True, text=True,
                timeout=TOOL_TIMEOUT_SECONDS, cwd=tmpdir,
            )
        except subprocess.TimeoutExpired:
            return f"Error: script exceeded the {TOOL_TIMEOUT_SECONDS} second timeout."
        parts = []
        if proc.stdout:
            parts.append(proc.stdout.rstrip())
        if proc.stderr:
            parts.append("[stderr]\n" + proc.stderr.rstrip())
        if proc.returncode != 0:
            parts.append(f"[exit code {proc.returncode}]")
        out = "\n".join(parts).strip()
        return truncate(out or "(script produced no output; use print() to return results)")
