"""Extract Open Graph / basic metadata from the first URL found in a message.

Uses stdlib HTMLParser to avoid adding a dependency. Fails closed: any error
just returns an empty dict, so message send never blocks on preview fetch.
"""
from __future__ import annotations

import logging
import re
from html.parser import HTMLParser
from urllib.parse import urlparse, urljoin

import requests

logger = logging.getLogger(__name__)

_URL_RE = re.compile(r'https?://[^\s<>"\'\)]+', re.IGNORECASE)
_TIMEOUT = 4
_MAX_BYTES = 256 * 1024  # don't download huge pages
_UA = "SettleAU-LinkPreview/1.0 (+https://settleau.com)"


def extract_first_url(text: str) -> str:
    if not text:
        return ""
    match = _URL_RE.search(text)
    if not match:
        return ""
    url = match.group(0).rstrip('.,;:!?')
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return ""
    # Block private/internal targets to avoid SSRF
    host = parsed.hostname or ""
    # SSRF block-list (string equality check, not a network bind)
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1"):  # nosec B104
        return ""
    if host.endswith(".local") or host.endswith(".internal"):
        return ""
    return url


class _MetaParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta: dict[str, str] = {}
        self.title: str = ""
        self._in_title = False
        self._stopped = False

    def handle_starttag(self, tag, attrs):
        if self._stopped:
            return
        tag = tag.lower()
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            attrs_d = {k.lower(): (v or "") for k, v in attrs}
            key = attrs_d.get("property") or attrs_d.get("name") or ""
            key = key.lower()
            content = attrs_d.get("content", "").strip()
            if key and content and key not in self.meta:
                self.meta[key] = content
        elif tag == "body":
            # Stop parsing once <body> begins — all useful metadata is in <head>
            self._stopped = True

    def handle_endtag(self, tag):
        if tag.lower() == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title and not self.title:
            self.title = data.strip()


def fetch_preview(url: str) -> dict:
    """Returns dict with keys: url, title, description, image, site_name.
    Returns empty dict on any failure.
    """
    if not url:
        return {}
    try:
        with requests.get(
            url,
            timeout=_TIMEOUT,
            headers={"User-Agent": _UA, "Accept": "text/html,application/xhtml+xml"},
            stream=True,
            allow_redirects=True,
        ) as resp:
            ctype = resp.headers.get("Content-Type", "").lower()
            if "html" not in ctype:
                return {}
            chunks = []
            total = 0
            for chunk in resp.iter_content(chunk_size=8192, decode_unicode=False):
                if not chunk:
                    continue
                chunks.append(chunk)
                total += len(chunk)
                if total >= _MAX_BYTES:
                    break
            raw = b"".join(chunks)
            encoding = resp.encoding or "utf-8"
            try:
                html = raw.decode(encoding, errors="replace")
            except (LookupError, TypeError):
                html = raw.decode("utf-8", errors="replace")
            final_url = resp.url
    except Exception:
        return {}

    parser = _MetaParser()
    try:
        parser.feed(html)
    except Exception as exc:
        logger.debug('link preview HTML parse failed for %s: %s', url, exc)

    meta = parser.meta
    title = (
        meta.get("og:title")
        or meta.get("twitter:title")
        or parser.title
        or ""
    ).strip()[:500]
    description = (
        meta.get("og:description")
        or meta.get("twitter:description")
        or meta.get("description")
        or ""
    ).strip()[:1000]
    image = (
        meta.get("og:image")
        or meta.get("og:image:url")
        or meta.get("twitter:image")
        or meta.get("twitter:image:src")
        or ""
    ).strip()
    site_name = (meta.get("og:site_name") or "").strip()[:200]

    if image:
        # Resolve relative image URLs against the final (post-redirect) page URL
        image = urljoin(final_url, image)
        # Guard URL length so DB writes never overflow
        if len(image) > 2000:
            image = ""

    if not (title or description or image):
        return {}

    return {
        "url": final_url[:2000],
        "title": title,
        "description": description,
        "image": image,
        "site_name": site_name,
    }
