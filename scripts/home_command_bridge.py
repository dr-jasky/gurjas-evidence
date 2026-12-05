#!/usr/bin/env python3
"""Bridge the governed homepage composition to the structural command-centre design."""
from __future__ import annotations

import re

CAPABILITY_STYLESHEET_RE = re.compile(
    r'\s*<link rel="stylesheet" href="(?:\./)?assets/capability-metrics\.css\?v=[^"]+">',
    re.IGNORECASE,
)
COMMAND_STYLESHEET = "assets/home-command-centre-live.css?v=2"
TOOL_STRUCTURE_STYLESHEET = "assets/home-tool-card-structure.css?v=1"


def ensure_stylesheet(document: str, href: str) -> str:
    """Load one homepage stylesheet once in deterministic order."""
    if href in document:
        return document
    if "</head>" not in document:
        raise RuntimeError("Homepage has no closing head element")
    return document.replace(
        "</head>",
        f'<link rel="stylesheet" href="{href}">\n</head>',
        1,
    )


def apply_home_command_bridge(document: str) -> str:
    """Remove the superseded capability bundle and load live homepage styles."""
    document = CAPABILITY_STYLESHEET_RE.sub("", document, count=1)
    if 'class="home-main"' in document:
        return document
    document = ensure_stylesheet(document, COMMAND_STYLESHEET)
    document = ensure_stylesheet(document, TOOL_STRUCTURE_STYLESHEET)
    return document
