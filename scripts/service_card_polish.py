"""Lift two public illustrative templates into the service pages."""
from html import escape
from pathlib import Path
import re

SAMPLES = {
    "impact-evaluation": (
        "Impact Evaluation Indicator Matrix", "impact-evaluation-indicator-matrix",
        "See how one row connects an indicator to its definition, data source and known limitations."
    ),
    "research-methods": (
        "Methods Design Decision Memo", "methods-design-decision-memo",
        "See how the memo records the options considered, the trade-off accepted and what would change the decision."
    ),
}

DETAILS = ("impact-evaluation", "research-methods", "naac-evidence-readiness",
           "research-integrity", "institutional-research-integrity-clinic")


def apply_service_polish(root: Path) -> None:
    """Apply the reviewed shared card treatment and two public examples."""
    for page in ("", *DETAILS):
        target = root / "services" / page / "index.html"
        content = target.read_text(encoding="utf-8")
        assets = ["service-section-frames.css?v=3"]
        if not page:
            assets.append("service-diagnostic-type.css?v=1")
        for asset in assets:
            assert (root / "assets/lens-edition" / asset.partition("?")[0]).is_file()
            link = f'<link rel="stylesheet" href="/assets/lens-edition/{asset}">'
            assert content.count("</head>") == 1 and link not in content, page
            content = content.replace("</head>", link + "\n</head>", 1)
        target.write_text(content, encoding="utf-8")

    for page, (title, slug, explanation) in SAMPLES.items():
        file = root / f"services/{page}/index.html"
        assert (root / f"assets/samples/{slug}.md").is_file()
        source = file.read_text()
        if 'class="offer-sample"' in source:
            assert source.count('class="offer-sample"') == 1
            continue
        # The two service templates share this single deliverables list followed by client inputs.
        pattern = r'(aria-labelledby="deliverables-title"[^>]*>.*?<ul class="offer-list">.*?</ul>)'
        insert = (
            '<aside class="offer-sample" aria-label="Illustrative deliverable">'
            '<p><strong>Illustrative template, not client work</strong></p>'
            f'<p>{escape(explanation)}</p>'
            f'<a href="/resources/#{slug}">{escape(title)}</a>'
            '</aside>'
        )
        result, n = re.subn(pattern, lambda m: m.group(1)+insert, source, count=1, flags=re.S)
        assert n == 1, page
        file.write_text(result)
