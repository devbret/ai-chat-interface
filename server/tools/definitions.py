TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "run_python",
            "description": (
                "Execute a complete Python 3 script on the server and return its "
                "stdout and stderr. Use print() to output any values you need back. "
                "The Python standard library is available. Useful for math, dates, "
                "text and data processing, and quick simulations."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {
                        "type": "string",
                        "description": "The complete Python 3 script to execute.",
                    }
                },
                "required": ["code"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_current_datetime",
            "description": "Get the current local date and time on the server.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_web",
            "description": (
                "Search the web with DuckDuckGo and return the top results as "
                "numbered titles, URLs, and snippets. Set read_pages to true to "
                "also download the top pages and include text extracts - use that "
                "when snippets alone will not answer the question. Use time_range "
                "for recent events. Follow up with fetch_url to read any single "
                "result in full."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The search query.",
                    },
                    "time_range": {
                        "type": "string",
                        "enum": ["day", "week", "month", "year"],
                        "description": "Only return results from this recent period. Omit to search all time.",
                    },
                    "read_pages": {
                        "type": "boolean",
                        "description": "If true, also download the top 3 result pages and include a text extract of each. Slower, but returns real page content instead of just snippets.",
                    },
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fetch_url",
            "description": (
                "Download a web page over http or https and return its readable "
                "text content with HTML markup stripped. Long pages are truncated."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "The full URL of the page to fetch.",
                    }
                },
                "required": ["url"],
            },
        },
    },
]
