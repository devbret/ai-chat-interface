from flask import Blueprint, render_template

from server.config import ANALYSIS_NUM_CTX, OLLAMA_MODEL

bp = Blueprint("pages", __name__)

@bp.get("/")
def home():
    return render_template("index.html", model=OLLAMA_MODEL, num_ctx_max=ANALYSIS_NUM_CTX)
