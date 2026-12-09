from html.parser import HTMLParser
from urllib.parse import urlparse, parse_qs
import requests

from server.tools.fetch import REQUEST_HEADERS, fetch_page_text
from server.tools.output import truncate

def _ddg_unwrap(href: str) -> str:
    if href.startswith("//"):
        href = "https:" + href
    parsed = urlparse(href)
    if parsed.netloc.endswith("duckduckgo.com") and parsed.path.startswith("/l/"):
        target = parse_qs(parsed.query).get("uddg", [""])[0]
        return target or href
    return href

class _DDGResultParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.results = []
        self._in_title = False
        self._in_snippet = False

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        a = dict(attrs)
        cls = a.get("class") or ""
        if "result__a" in cls:
            self._in_title = True
            self.results.append({"title": "", "url": _ddg_unwrap(a.get("href") or ""), "snippet": ""})
        elif "result__snippet" in cls and self.results:
            self._in_snippet = True

    def handle_endtag(self, tag):
        if tag == "a":
            self._in_title = False
            self._in_snippet = False

    def handle_data(self, data):
        if self._in_title and self.results:
            self.results[-1]["title"] += data
        elif self._in_snippet and self.results:
            self.results[-1]["snippet"] += data

TIME_RANGE_CODES = {"day": "d", "week": "w", "month": "m", "year": "y"}
DEEP_READ_COUNT = 3
DEEP_READ_CHARS = 2500

def _page_extract(url):
    text, err = fetch_page_text(url, timeout=10)
    if err:
        return f"(could not read page: {err})"
    joined = "\n".join(ln.strip() for ln in (text or "").split("\n") if ln.strip())
    if not joined:
        return "(page had no readable text)"
    if len(joined) > DEEP_READ_CHARS:
        joined = joined[:DEEP_READ_CHARS] + "…"
    return joined

def search_web(query: str = "", max_results=10, time_range=None, read_pages=False) -> str:
    query = str(query).strip()
    if not query:
        return "Error: no search query provided."
    try:
        max_results = max(1, min(10, int(max_results)))
    except (TypeError, ValueError):
        max_results = 10
    payload = {"q": query}
    key = str(time_range).strip().lower() if time_range else ""
    df = TIME_RANGE_CODES.get(key) or (key if key in TIME_RANGE_CODES.values() else None)
    if df:
        payload["df"] = df
    deep = str(read_pages).strip().lower() in ("true", "1", "yes")
    try:
        r = requests.post(
            "https://html.duckduckgo.com/html/",
            data=payload,
            headers=REQUEST_HEADERS,
            timeout=20,
        )
        r.raise_for_status()
    except requests.RequestException as e:
        return f"Error: web search failed: {e}"
    parser = _DDGResultParser()
    try:
        parser.feed(r.text)
        parser.close()
    except Exception:
        pass
    results = [
        res for res in parser.results
        if res["url"] and not urlparse(res["url"]).netloc.endswith("duckduckgo.com")
    ][:max_results]
    if not results:
        return "No results found."
    lines = []
    for i, res in enumerate(results, 1):
        title = " ".join(res["title"].split()) or "(untitled)"
        snippet = " ".join(res["snippet"].split())
        entry = f"{i}. {title}\n   {res['url']}"
        if snippet:
            entry += f"\n   {snippet}"
        if deep and i <= DEEP_READ_COUNT:
            extract = _page_extract(res["url"])
            entry += "\n   Page content:\n" + "\n".join(
                "      " + ln for ln in extract.split("\n")
            )
        lines.append(entry)
    return truncate("\n\n".join(lines))
