import json

from server.tools.clock import get_current_datetime
from server.tools.fetch import fetch_url
from server.tools.python_runner import run_python
from server.tools.search import search_web

TOOL_HANDLERS = {
    "run_python": run_python,
    "get_current_datetime": get_current_datetime,
    "search_web": search_web,
    "fetch_url": fetch_url,
}

def execute_tool(name: str, arguments) -> str:
    handler = TOOL_HANDLERS.get(name)
    if handler is None:
        return f"Error: unknown tool '{name}'."
    if isinstance(arguments, str):
        try:
            arguments = json.loads(arguments)
        except ValueError:
            arguments = {}
    if not isinstance(arguments, dict):
        arguments = {}
    try:
        return str(handler(**arguments))
    except TypeError as e:
        return f"Error: invalid arguments for {name}: {e}"
    except Exception as e:
        return f"Error while running {name}: {e}"
