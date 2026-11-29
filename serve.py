#!/usr/bin/env python3
"""Static server with SPA fallback for the built CM ENTERTAINMENT site.

The site is a client-side router, so `dist/` only contains `index.html` plus
hashed assets. `python3 -m http.server` answers 404 for any other path, which
breaks every shared deep link (/artists, /announcements, /community, ...).

Rules:
  * an existing file is served as-is;
  * an extensionless path (a route) falls back to index.html so the router can
    resolve it;
  * a path that looks like an asset (has an extension) still 404s, so a broken
    bundle is visible instead of being masked by HTML.
"""

import os
import posixpath
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(ROOT, "index.html")


class SpaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def translate_path(self, path):
        """Map a URL path onto ROOT without allowing traversal outside it."""
        path = urllib.parse.urlsplit(path).path
        path = urllib.parse.unquote(path)
        parts = [p for p in path.split("/") if p not in ("", ".", "..")]
        resolved = os.path.abspath(os.path.join(ROOT, *parts))
        if not (resolved == ROOT or resolved.startswith(ROOT + os.sep)):
            return INDEX
        return resolved

    def send_head(self):
        target = self.translate_path(self.path)
        if not os.path.isfile(target):
            if posixpath.splitext(target)[1]:
                # Missing asset: keep a real 404 so failures stay observable.
                self.send_error(404, "File not found")
                return None
            # Client-side route: hand over index.html and let the router run.
            self.path = "/index.html"
        return super().send_head()

    def end_headers(self):
        if "/assets/" in self.path:
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args), flush=True)


def main():
    port = int(os.environ.get("PORT", "3000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), SpaHandler)
    print("CM ENTERTAINMENT site listening on 0.0.0.0:%d" % port, flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
