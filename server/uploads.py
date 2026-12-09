import os, base64
from flask import request, abort

from server.config import MAX_UPLOAD_MB

ALLOWED_EXTS = {".txt"}
IMAGE_EXTS   = {".png", ".jpg", ".jpeg", ".webp"}

def enforce_upload_limit(limit_mb: int):
    length = request.content_length
    if length is not None and length > limit_mb * 1024 * 1024:
        abort(413, description=f"Upload exceeds the {limit_mb} MB limit.")

def read_txt_from_upload(file_storage):
    name = (file_storage.filename or "").lower()
    if not any(name.endswith(ext) for ext in ALLOWED_EXTS):
        abort(400, description="Only .txt files are allowed.")
    data = file_storage.read()
    if len(data) > MAX_UPLOAD_MB * 1024 * 1024:
        abort(413, description=f"Text file exceeds the {MAX_UPLOAD_MB} MB limit.")
    return data.decode("utf-8", errors="replace")

def read_image_b64(file_storage):
    name = (file_storage.filename or "").lower()
    ext = os.path.splitext(name)[1]
    if ext not in IMAGE_EXTS:
        abort(400, description="Unsupported image type. Allowed: " + ", ".join(sorted(IMAGE_EXTS)))
    data = file_storage.read()
    if not data:
        abort(400, description="Empty image file.")
    return base64.b64encode(data).decode("ascii")
