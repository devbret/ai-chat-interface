from server.config import TOOL_OUTPUT_MAX_CHARS

def truncate(text: str) -> str:
    if len(text) > TOOL_OUTPUT_MAX_CHARS:
        omitted = len(text) - TOOL_OUTPUT_MAX_CHARS
        return text[:TOOL_OUTPUT_MAX_CHARS] + f"\n... [truncated {omitted} characters]"
    return text
