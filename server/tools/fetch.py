import re
from urllib.parse import urlparse
import requests

from server.tools.html_text import TextExtractor
from server.tools.output import truncate

FETCH_MAX_BYTES = 2 * 1024 * 1024
REQUEST_HEADERS = {
    "User-Agent": ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")
}

def fetch_page_text(url, timeout=20):
    url = str(url).strip()
    if not url:
        return None, "no URL provided."
    if not urlparse(url).scheme:
        url = "https://" + url
    if urlparse(url).scheme not in ("http", "https"):
        return None, "only http and https URLs are supported."
    try:
        with requests.get(url, headers=REQUEST_HEADERS, timeout=timeout,
                          stream=True, allow_redirects=True) as r:
            r.raise_for_status()
            content_type = (r.headers.get("content-type") or "").lower()
            encoding = r.encoding
            raw = b""
            for chunk in r.iter_content(chunk_size=65536):
                raw += chunk
                if len(raw) >= FETCH_MAX_BYTES:
                    break
    except requests.RequestException as e:
        return None, f"could not fetch {url}: {e}"
    text = raw.decode(encoding or "utf-8", errors="replace")
    if "html" in content_type or re.match(r"\s*<", text):
        extractor = TextExtractor()
        try:
            extractor.feed(text)
            extractor.close()
        except Exception:
            pass
        text = extractor.text() or text
    return text.strip(), None

def fetch_url(url: str = "") -> str:
    text, err = fetch_page_text(url)
    if err:
        return f"Error: {err}"
    return truncate(text or "(empty response)")
