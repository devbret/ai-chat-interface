from server.routes.analyze_file import bp as analyze_file_bp
from server.routes.analyze_image import bp as analyze_image_bp
from server.routes.analyze_video import bp as analyze_video_bp
from server.routes.chat import bp as chat_bp
from server.routes.pages import bp as pages_bp
from server.routes.tool_chat import bp as tool_chat_bp

BLUEPRINTS = (
    pages_bp,
    chat_bp,
    tool_chat_bp,
    analyze_file_bp,
    analyze_image_bp,
    analyze_video_bp,
)

def register_routes(app):
    for bp in BLUEPRINTS:
        app.register_blueprint(bp)
