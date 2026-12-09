import os
from flask import Flask, jsonify
import requests

from server.config import MAX_UPLOAD_MB, MAX_VIDEO_UPLOAD_MB, int_env
from server.ollama import ollama_error_message
from server.routes import register_routes

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = max(MAX_UPLOAD_MB, MAX_VIDEO_UPLOAD_MB) * 1024 * 1024

@app.errorhandler(requests.RequestException)
def handle_upstream_error(e):
    return jsonify({"error": ollama_error_message(e)}), 502

register_routes(app)

if __name__ == "__main__":
    host  = os.getenv("HOST", "127.0.0.1")
    port  = int_env("PORT", 8000)
    debug = os.getenv("FLASK_DEBUG", "").strip().lower() in ("1", "true", "yes", "on")
    app.run(host=host, port=port, debug=debug)
