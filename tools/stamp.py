#!/usr/bin/env python3
"""كسر كاش GitHub Pages: يحسب بصمة من محتوى ملفات الأرشيف ويحطها ?v= في روابط archive.html.
شغّله قبل كل دفع:  python3 tools/stamp.py
"""
import hashlib, re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
assets = ["assets/archive/archive.css", "assets/archive/archive.js", "assets/archive/archive.json"]
h = hashlib.sha1()
for a in assets:
    h.update((root / a).read_bytes())
ver = h.hexdigest()[:8]

html_path = root / "archive.html"
html = html_path.read_text(encoding="utf-8")
for name in ("archive.css", "archive.js"):
    html = re.sub(r'assets/archive/' + re.escape(name) + r'(\?v=[0-9a-f]+)?',
                  'assets/archive/' + name + '?v=' + ver, html)
html_path.write_text(html, encoding="utf-8")
print("stamped", ver)
