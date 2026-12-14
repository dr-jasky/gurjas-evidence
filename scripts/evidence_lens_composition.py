"""Apply the reviewed Evidence Lens presentation over generated public routes.

The source build continues to own canonical URLs, robots, schema, forms, scripts
and the shared navigation. Each reviewed main-content edit is bound to the
pre-edition content hash: changing a source page requires reconciling its own
design delta rather than silently publishing stale data or copy.
"""
from functools import lru_cache
from hashlib import sha256
from html import escape
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "site/evidence-lens/routes.json"
MAIN = re.compile(r"<main\b[^>]*>[\s\S]*?</main>", re.I)
BODY = re.compile(r"<body\b[^>]*>", re.I)
PRIVATE = re.compile(r"chatgpt\.site|edition-guide|data-preview-only|Private design preview|contact-preview-handoff", re.I)


@lru_cache
def design_routes():
    return json.loads(MASTER.read_text(encoding="utf-8"))


def compose_lens_main(route, s):
    rec = design_routes().get(route)
    if not rec:
        return s
    found = MAIN.search(s)
    if not found or sha256(found[0].encode()).hexdigest() != rec["sourceMainSha256"]:
        raise ValueError(f"{route}: reconcile Evidence Lens against the changed source main")
    lines = found[0].splitlines(keepends=True)
    for lo, hi, text in reversed(rec["edits"]):
        lines[lo:hi] = text
    content = "".join(lines)
    if route == "tools/index.html":
        content = content.replace('<span class="eyebrow">Research Tools</span>',
                                  '<span class="eyebrow">Transparent research tools</span>', 1)
        content = content.replace('href="#tool-filter-q">Find a tool',
                                  'href="#tool-list-title">Find a tool', 1)

    if PRIVATE.search(content):
        raise ValueError(f"{route}: private review markup cannot enter production")
    return s[:found.start()] + content + s[found.end():]


def apply_lens(output):
    routes = {p.relative_to(output).as_posix() for p in output.rglob("*.html")}
    if routes != set(design_routes()):
        raise ValueError("Reconcile the Evidence Lens route list before changing production routes")
    for rel, rec in design_routes().items():
        page = output / rel
        s = compose_lens_main(rel, page.read_text(encoding="utf-8"))
        attrs = "".join(f' {k}="{escape(v, quote=True)}"' for k,v in rec["body"].items())
        s = BODY.sub(lambda _: f"<body{attrs}>", s, count=1)
        s = re.sub(r"<html\b[^>]*>", lambda m: m[0][:-1]+' data-gjs-system="1">', s, count=1, flags=re.I)
        s = s.replace("</head>", "\n".join(rec["head"])+"\n</head>",1)
        if "<script src=\"/assets/lens-edition/theme-boot.js" not in s:
            s = s.replace("</title>", '</title>\n<script src="/assets/lens-edition/theme-boot.js?v=1"></script>', 1)
        s, count = re.subn(r'</div>\s*</header>',lambda _: rec["theme"]+"\n</div>\n</header>",s,count=1)
        if count != 1:
            raise ValueError(f"{rel}: shared-header injection point not found")
        if rec["extra"]:
            s = s.replace("</body>",rec["extra"]+"\n</body>",1)
        if rel == "tools/index.html":
            s = s.replace("tools-operating-system.css?v=111","tools-operating-system.css?v=112")
        s = s.replace(">Founder-Led Experience</a>",">Earlier Research Experience</a>")
        if PRIVATE.search(s):
            raise ValueError(f"{rel}: private review markup in public artifact")
        page.write_text(s,encoding="utf-8")
    print(f"Applied Evidence Lens to {len(routes)} public pages")
