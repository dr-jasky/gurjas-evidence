#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import sys
from datetime import date, datetime
from zoneinfo import ZoneInfo
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Public editorial review dates use the site’s India time zone, not the UTC runner date.
PUBLICATION_DATE = datetime.now(ZoneInfo("Asia/Kolkata")).date()
errors: list[str] = []
INDEXNOW_KEY = "127d4f6734fd4c5b8f7308201fd3d836"
EXCLUDED_TOP_LEVEL = {
    "_site",
    "node_modules",
    "tests",
}
html_files = sorted(
    path
    for path in ROOT.rglob("*.html")
    if path.relative_to(ROOT).parts[0] not in EXCLUDED_TOP_LEVEL
)

# Block actual drafting/verification markers, not legitimate section anchors such
# as id="first-hand". First-person passages are handled through owner sign-off.
forbidden = [
    "FIRST-HAND / VERIFY",
    "VERIFY WITH DR. SINGH",
    "TODO BEFORE PUBLISH",
]
privacy_regressions = [
    "each runs entirely in your browser, so your data never leaves your device",
    "All computation runs in your browser — your data never leaves your device",
]

for path in html_files:
    text = path.read_text(encoding="utf-8")
    rel = path.relative_to(ROOT)
    for phrase in forbidden:
        if phrase.lower() in text.lower():
            errors.append(f"{rel}: forbidden editorial marker: {phrase}")
    for phrase in privacy_regressions:
        if phrase in text:
            errors.append(f"{rel}: obsolete blanket privacy claim")
    if "googletagmanager.com/gtag/js" in text or "clarity.ms/tag/" in text:
        errors.append(f"{rel}: analytics must not load inline before consent")
    if " novalidate" in text:
        errors.append(f"{rel}: novalidate bypasses native form validation")
    if "gmail.com" in text.lower():
        errors.append(f"{rel}: public infrastructure must use the gurjas.org domain, not Gmail")
    if len(re.findall(r'<link\s+rel=["\']canonical["\']', text, re.I)) > 1:
        errors.append(f"{rel}: duplicate canonical link")
    for match in re.finditer(r'<script\s+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', text, re.I | re.S):
        try:
            json.loads(match.group(1))
        except json.JSONDecodeError as exc:
            errors.append(f"{rel}: malformed JSON-LD: {exc}")

script = (ROOT / "script.js").read_text(encoding="utf-8")
if "gmail.com" in script.lower():
    errors.append("script.js: public infrastructure must use the gurjas.org domain, not Gmail")
if 'https://formsubmit.co/ajax/support@gurjas.org' not in script:
    errors.append("script.js: AJAX contact delivery must target support@gurjas.org")
for required in [
    "cf.checkValidity()",
    "cf.reportValidity()",
    'panel.hidden = true',
    'panel.setAttribute("role", "dialog")',
    'panel.setAttribute("aria-modal", "true")',
    'panel.setAttribute("role", "region")',
    'panel.setAttribute("aria-describedby", "gurjas-consent-desc")',
    "gurjas.analyticsConsent.v1",
    'document.querySelector("[data-site-guide]")',
    'base.querySelector("[data-cookie-preferences]")',
    'btn.textContent = open ? "Close" : "Menu"',
    'window.matchMedia("(min-width: 961px)")',
    'document.querySelectorAll("[data-fact]")',
    'data-fact-format',
    'data-fact-format") === "number-western"',
    'document.querySelectorAll("[data-evidence-dashboard]")',
    'document.querySelectorAll("[data-engagement-pipeline]")',
    'pipeline.classList.add("is-enhanced")',
    'event.key === "ArrowDown"',
    'event.key === "ArrowRight"',
    'event.key === "ArrowLeft"',
]:
    if required not in script:
        errors.append(f"script.js: missing required integrity control: {required}")

style = (ROOT / "style.css").read_text(encoding="utf-8")
if "gcpulse" in style or ".gc-fab" in style:
    errors.append("style.css: the site guide must not use a pulsing floating launcher")
if ".gc-panel[hidden]{display:none}" not in style:
    errors.append("style.css: the hidden site-guide panel must be removed from display")
if "@keyframes home-sweep" in style or "animation:home-sweep" in style:
    errors.append("style.css: hero CTA sheen must be interaction-only, not continuously animated")
for broad_selector in [".stat span{", ".alt .stat span{", ".navy-band .stat span{"]:
    if broad_selector in style:
        errors.append(f"style.css: nested metric values must not inherit broad selector {broad_selector}")
for direct_selector in [".stat > span{", ".alt .stat > span{", ".navy-band .stat > span{"]:
    if direct_selector not in style:
        errors.append(f"style.css: missing direct-child metric label selector {direct_selector}")

tool_routes = [
    "apc-checker",
    "apc-invoice-triage",
    "disclosure-statement-builder",
    "doi-citation-formatter",
    "effect-size-converter",
    "grant-deadline-tracker",
    "htmt-discriminant-validity-checker",
    "journal-finder",
    "naac-readiness-scorecard",
    "phd-timeline-planner",
    "predatory-journal-checker",
    "prisma-flow-builder",
    "reference-integrity-checker",
    "research-grant-budget-planner",
    "research-readiness-triage",
    "reliability-validity-kit",
    "sample-size-calculator",
    "sem-sample-size-calculator",
]
for slug in tool_routes:
    tool_page = (ROOT / "tools" / slug / "index.html").read_text(encoding="utf-8")
    if '<body class="tool-page' not in tool_page:
        errors.append(f"tools/{slug}/index.html: missing the shared premium tool-page interface")
for required in [
    ".tool-page .hero{overflow:hidden;isolation:isolate;background:",
    ".tool-page .hero .lede{color:#c3d0e0",
    ".tool-page main .tool-input-surface",
    ".tool-progress span",
    ".tool-result.is-revealed",
    ".tool-page main table th",
    "@media(max-width:680px)",
]:
    if required not in style:
        errors.append(f"style.css: research-tool interface is missing {required}")
for required in [
    'document.querySelector(".tool-page")',
    'progress.className = "tool-progress"',
    'output.classList.add("tool-result")',
    'new MutationObserver',
]:
    if required not in script:
        errors.append(f"script.js: research-tool enhancement is missing {required}")

footer_template = (ROOT / "site/templates/footer.html").read_text(encoding="utf-8")
if footer_template.count("data-cookie-preferences") != 1 or footer_template.count('id="gurjas-cookie-preferences"') != 1:
    errors.append("footer template: cookie-preferences control must appear exactly once")

contact_page = (ROOT / "contact/index.html").read_text(encoding="utf-8")
if 'action="https://formsubmit.co/support@gurjas.org"' not in contact_page:
    errors.append("contact page: form delivery must target support@gurjas.org")
if "send it to support@gurjas.org" not in contact_page:
    errors.append("contact page: automated response must route follow-up material to support@gurjas.org")
if "Please do not email confidential datasets" not in contact_page:
    errors.append("contact page: automated response must not invite unqualified emailing of confidential datasets")
for required in ['id="enquiry-context"', 'id="enquiry-service"', 'name="service_interest"']:
    if required not in contact_page:
        errors.append(f"contact page: contextual service handoff is missing {required}")

header_template = (ROOT / "site/templates/header.html").read_text(encoding="utf-8")
for required in ['class="nav-btn" type="button"', 'aria-label="Open primary navigation"']:
    if required not in header_template:
        errors.append(f"header template: mobile navigation is missing state control: {required}")

consent_start = script.find("function showConsentPanel")
consent_end = script.find("function addPreferencesControl", consent_start)
if consent_start < 0 or consent_end < 0:
    errors.append("script.js: consent control functions are missing")
elif 'aria-modal' in script[consent_start:consent_end]:
    errors.append("script.js: consent notice must not claim modal behavior without a focus trap")

finder = (ROOT / "tools/journal-finder/index.html").read_text(encoding="utf-8")
if 'id="abstractConsent"' not in finder or "sent directly from your browser to OpenAlex" not in finder or "q.length>240" not in finder:
    errors.append("Journal Finder: abstract acknowledgement/disclosure missing")
for required in [
    's.type==="journal"',
    "s.issn&&s.issn.length",
    "not a submission recommendation",
    "Method version 0.3-beta",
]:
    if required not in finder:
        errors.append(f"Journal Finder: missing journal-only evidence control: {required}")

apc_triage = (ROOT / "tools/apc-invoice-triage/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["overall score", "legitimacy score", "risk score", "verdict:"]:
    if forbidden_phrase.lower() in apc_triage.lower():
        errors.append(f"APC Invoice Triage: unsupported scoring/verdict phrase remains: {forbidden_phrase}")
for required in [
    "Method version 1.0",
    "does not determine whether the invoice is genuine",
    "No overall verdict is calculated",
    "COMMON FRAUD PATTERN",
    "GurjasExport.download",
    'id="export-triage"',
]:
    if required.lower() not in apc_triage.lower():
        errors.append(f"APC Invoice Triage: missing evidence control: {required}")

reference_checker = (ROOT / "tools/reference-integrity-checker/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["not retracted", "verdict", "legitimacy score"]:
    if forbidden_phrase.lower() in reference_checker.lower():
        errors.append(f"Reference and DOI Integrity Checker: unsupported phrase remains: {forbidden_phrase}")
for required in [
    "Method version 1.0",
    "does not certify a reference list as correct or complete",
    "none is ever auto-selected",
    "No post-publication updates recorded in Crossref",
    "GurjasExport.download",
    'id="export-refs"',
]:
    if required.lower() not in reference_checker.lower():
        errors.append(f"Reference and DOI Integrity Checker: missing evidence control: {required}")

journal_checker = (ROOT / "tools/predatory-journal-checker/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["||true", "|| true", "Evidence signal score (0–100)", "Probability-style"]:
    if forbidden_phrase.lower() in journal_checker.lower():
        errors.append(f"Journal Evidence Checker: unsupported scoring/filter phrase remains: {forbidden_phrase}")
for required in ["Method version 2.0", "not a probability or journal rating", 's.type==="journal"']:
    if required not in journal_checker:
        errors.append(f"Journal Evidence Checker: missing evidence contract: {required}")

apc_lookup = (ROOT / "tools/apc-checker/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["OpenAlex and DOAJ", "Likely a normal open-access fee", "Should I pay this APC?"]:
    if forbidden_phrase.lower() in apc_lookup.lower():
        errors.append(f"Recorded APC Lookup: unsupported claim remains: {forbidden_phrase}")
for required in ["Method version 1.1", "per-page=5", 's.type==="journal"', 'id="matches"']:
    if required not in apc_lookup:
        errors.append(f"Recorded APC Lookup: missing source or disambiguation control: {required}")

sem_explorer = (ROOT / "tools/sem-sample-size-calculator/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["citation-ready justification", "defensible choice under reviewer scrutiny", "a-priori power analysis was conducted"]:
    if forbidden_phrase.lower() in sem_explorer.lower():
        errors.append(f"SEM Planning Bounds Explorer: overclaim remains: {forbidden_phrase}")
for required in ["Method version 1.1", "not a model-specific SEM power analysis", "Largest displayed bound"]:
    if required not in sem_explorer:
        errors.append(f"SEM Planning Bounds Explorer: missing method limitation: {required}")

reliability_tool = (ROOT / "tools/reliability-validity-kit/index.html").read_text(encoding="utf-8")
for required in ["Method version 1.1", "zero or undefined variance", "does not by itself establish unidimensionality"]:
    if required not in reliability_tool:
        errors.append(f"Reliability calculator: missing data or interpretation control: {required}")

naac_diagnostic = (ROOT / "tools/naac-readiness-scorecard/index.html").read_text(encoding="utf-8")
for forbidden_phrase in ["Overall readiness:", "Score my institution", "op+\"%\""]:
    if forbidden_phrase.lower() in naac_diagnostic.lower():
        errors.append(f"Institutional Evidence Readiness: unofficial score remains: {forbidden_phrase}")
for required in ["Legacy RAF evidence structure", "does not reproduce BAF/MBGL scoring", "No accreditation percentage is calculated"]:
    if required not in naac_diagnostic:
        errors.append(f"Institutional Evidence Readiness: missing framework limitation: {required}")

readiness_triage = (ROOT / "tools/research-readiness-triage/index.html").read_text(encoding="utf-8")
for required in [
    "Method version 1.1",
    "unweighted Gurjas control inventory",
    "does not calculate readiness",
    "Nothing is uploaded",
    "No score is shown",
    "navigator.clipboard.writeText",
    "GurjasExport.download",
    'id="triage-output"',
    'id="copy-plan"',
    'id="export-plan"',
]:
    if required not in readiness_triage:
        errors.append(f"Research Readiness Triage: missing method or decision boundary: {required}")
if readiness_triage.count('class="triage-item"') != 8:
    errors.append("Research Readiness Triage: expected exactly eight unweighted evidence controls")
if "Overall readiness" in readiness_triage or "readiness percentage" in readiness_triage.lower():
    errors.append("Research Readiness Triage: unsupported composite readiness result remains")

home_page = (ROOT / "index.html").read_text(encoding="utf-8")
resources_page = (ROOT / "resources/index.html").read_text(encoding="utf-8")
publications_page = (ROOT / "publications/index.html").read_text(encoding="utf-8")
verification_article = (ROOT / "insights/verify-a-journal-2026/index.html").read_text(encoding="utf-8")
fact_bindings = {
    "homepage checker signal count": (home_page, 'data-fact="predatoryCheckerSignals"'),
    "journal-verification article signal count": (verification_article, 'data-fact="predatoryCheckerSignals"'),
    "resource-centre SSRN paper count": (resources_page, 'data-fact="metrics.ssrnPublicPapers"'),
    "resource-centre SSRN views": (resources_page, 'data-fact="metrics.ssrnViews"'),
    "resource-centre global-economy count": (resources_page, 'data-fact="researchAssets.globalFindex.economies"'),
    "publications SSRN paper count": (publications_page, 'data-fact="metrics.ssrnPublicPapers"'),
    "publications SSRN views": (publications_page, 'data-fact="metrics.ssrnViews"'),
    "publications SSRN downloads": (publications_page, 'data-fact="metrics.ssrnDownloads"'),
}
for label, (page, binding) in fact_bindings.items():
    if binding not in page:
        errors.append(f"{label}: repeated fact must use {binding}")
for stale_phrase in ["Twelve pre-publication papers", "6,700+ views", "twelve-signal red-flag"]:
    if any(stale_phrase.lower() in page.lower() for page in [home_page, resources_page, publications_page, verification_article]):
        errors.append(f"public fact drift: stale phrase remains: {stale_phrase}")
if "Metrics reviewed 15 July 2026" in publications_page:
    errors.append("publications: metric cadence must not use a hardcoded display date")

try:
    facts = json.loads((ROOT / "data/site-facts.json").read_text(encoding="utf-8"))
    if facts.get("toolCount") != 18:
        errors.append("site-facts.json: toolCount must be 18")
    if facts.get("predatoryCheckerSignals") != 13:
        errors.append("site-facts.json: predatoryCheckerSignals must match the 13-signal checker")
    metrics = facts.get("metrics", {})
    for key in [
        "googleScholarCitations",
        "hIndex",
        "i10Index",
        "ssrnPublicPapers",
        "ssrnViews",
        "ssrnDownloads",
        "ssrnAuthorRank",
        "ssrnAuthorPopulation",
        "ssrnTopPercent",
        "wosPeerReviewRecords",
        "wosManuscriptsReviewed",
    ]:
        if key not in metrics:
            errors.append(f"site-facts.json: metrics.{key} is required")
    if metrics.get("ssrnDownloads", 0) > metrics.get("ssrnViews", 0):
        errors.append("site-facts.json: SSRN downloads cannot exceed views")
    if metrics.get("wosManuscriptsReviewed", 0) > metrics.get("wosPeerReviewRecords", 0):
        errors.append("site-facts.json: Web of Science manuscripts cannot exceed review records")
    expected_percent = f'{metrics.get("ssrnAuthorRank", 0) / metrics.get("ssrnAuthorPopulation", 1) * 100:.1f}%'
    if metrics.get("ssrnTopPercent") != expected_percent:
        errors.append(f"site-facts.json: ssrnTopPercent must be computed as {expected_percent}")
    research_assets = facts.get("researchAssets", {})
    global_findex = research_assets.get("globalFindex", {})
    aucr_india = research_assets.get("aucrIndia", {})
    expected_research_assets = {
        "globalFindex.adults": (global_findex.get("adults"), 101528),
        "globalFindex.economies": (global_findex.get("economies"), 97),
        "globalFindex.panel": (global_findex.get("panel"), "2021–2024"),
        "globalFindex.doi": (global_findex.get("doi"), "10.5281/zenodo.20932393"),
        "aucrIndia.jurisdictions": (aucr_india.get("jurisdictions"), 36),
        "aucrIndia.analyticalSample": (aucr_india.get("analyticalSample"), 34),
        "aucrIndia.pillars": (aucr_india.get("pillars"), 4),
        "aucrIndia.weightingSchemes": (aucr_india.get("weightingSchemes"), 3),
        "aucrIndia.robustnessRange": (aucr_india.get("robustnessRange"), "0.89–0.94"),
        "aucrIndia.doi": (aucr_india.get("doi"), "10.5281/zenodo.20860992"),
    }
    for label, (actual, expected) in expected_research_assets.items():
        if actual != expected:
            errors.append(f"site-facts.json: researchAssets.{label} must match the public Zenodo deposit")
    evidence = facts.get("evidence", {})
    for source in ["googleScholar", "ssrn", "researchId", "webOfScience"]:
        source_evidence = evidence.get(source, {})
        if not source_evidence.get("url") or source_evidence.get("asOf") != facts.get("reviewed"):
            errors.append(f"site-facts.json: {source} evidence must have a URL and match the reviewed date")
    reviewed = date.fromisoformat(str(facts.get("reviewed", "")))
    age = (PUBLICATION_DATE - reviewed).days
    if age < 0 or age > 92:
        errors.append(f"site-facts.json: evidence snapshot is {age} days old; review at least quarterly")
except Exception as exc:
    errors.append(f"site-facts.json: invalid: {exc}")


def nested_value(record: dict, dotted_path: str):
    value = record
    for part in dotted_path.split("."):
        if not isinstance(value, dict) or part not in value:
            raise KeyError(dotted_path)
        value = value[part]
    return value


def leaf_values(value):
    if isinstance(value, dict):
        return [leaf for item in value.values() for leaf in leaf_values(item)]
    if isinstance(value, list):
        return [leaf for item in value for leaf in leaf_values(item)]
    return [value]


try:
    ledger = json.loads((ROOT / "data/proof-ledger.json").read_text(encoding="utf-8"))
    entries = ledger.get("entries", [])
    if ledger.get("schemaVersion") != "1.0" or len(entries) != 7:
        errors.append("proof-ledger.json: expected schema version 1.0 and exactly seven registered claims")
    allowed_statuses = {"external-public-record", "owner-supplied-snapshot", "site-register"}
    if set(ledger.get("statusDefinitions", {})) != allowed_statuses:
        errors.append("proof-ledger.json: every evidence status must have a definition")
    entry_ids = [entry.get("id") for entry in entries]
    if len(entry_ids) != len(set(entry_ids)):
        errors.append("proof-ledger.json: claim IDs must be unique")
    current_facts = json.loads((ROOT / "data/site-facts.json").read_text(encoding="utf-8"))
    for entry in entries:
        entry_id = str(entry.get("id", "unknown"))
        for field in ["claim", "value", "factPaths", "status", "sourceLabel", "sourceUrl", "verifiedAt", "verificationMethod", "limitations"]:
            if not entry.get(field):
                errors.append(f"proof-ledger.json: {entry_id}.{field} is required")
        if entry.get("status") not in allowed_statuses:
            errors.append(f"proof-ledger.json: {entry_id} has an unsupported evidence status")
        source_url = str(entry.get("sourceUrl", ""))
        if not (source_url.startswith("https://") or source_url.startswith("/")):
            errors.append(f"proof-ledger.json: {entry_id} source must be HTTPS or site-relative")
        verified = date.fromisoformat(str(entry.get("verifiedAt", "")))
        if (PUBLICATION_DATE - verified).days < 0 or (PUBLICATION_DATE - verified).days > 92:
            errors.append(f"proof-ledger.json: {entry_id} verification date must be current and reviewed at least quarterly")
        registered_values = leaf_values(entry.get("value"))
        for fact_path in entry.get("factPaths", []):
            resolved = nested_value(current_facts, fact_path)
            if resolved not in registered_values:
                errors.append(f"proof-ledger.json: {entry_id} value has drifted from site-facts.{fact_path}")
except Exception as exc:
    errors.append(f"proof-ledger.json: invalid: {exc}")

try:
    proof_system = json.loads((ROOT / "data/home-proof-system.json").read_text(encoding="utf-8"))
    current_facts = json.loads((ROOT / "data/site-facts.json").read_text(encoding="utf-8"))
    if proof_system.get("reviewed") != current_facts.get("reviewed"):
        errors.append("home-proof-system.json: reviewed date must match site-facts.json")
    for metric in proof_system.get("profile", {}).get("metrics", []):
        fact_path = metric.get("factPath", "")
        if str(metric.get("fallback", "")) != str(nested_value(current_facts, fact_path)):
            errors.append(f"home-proof-system.json: fallback for {fact_path} drifted from site-facts.json")
except Exception as exc:
    errors.append(f"home-proof-system.json: invalid: {exc}")

try:
    contract_data = json.loads((ROOT / "data/tool-contracts.json").read_text(encoding="utf-8"))
    contracts = contract_data.get("tools", [])
    contract_ids = [contract.get("id") for contract in contracts]
    if contract_data.get("schemaVersion") != "1.0" or len(contracts) != 18:
        errors.append("tool-contracts.json: expected schema version 1.0 and exactly eighteen contracts")
    if set(contract_ids) != set(tool_routes) or len(contract_ids) != len(set(contract_ids)):
        errors.append("tool-contracts.json: contracts must map one-to-one to production tool routes")
    for contract in contracts:
        contract_id = str(contract.get("id", "unknown"))
        for field in ["name", "url", "status", "methodVersion", "reviewed", "purpose", "processing", "sources", "outputs", "notChecked", "limitations", "decisionBoundary", "userDataStorage"]:
            if not contract.get(field):
                errors.append(f"tool-contracts.json: {contract_id}.{field} is required")
        if contract.get("url") != f"/tools/{contract_id}/":
            errors.append(f"tool-contracts.json: {contract_id} URL must match its production route")
        reviewed = date.fromisoformat(str(contract.get("reviewed", "")))
        if (PUBLICATION_DATE - reviewed).days < 0 or (PUBLICATION_DATE - reviewed).days > 92:
            errors.append(f"tool-contracts.json: {contract_id} review date must be current and reviewed at least quarterly")
        outbound = contract.get("outboundRequests", [])
        if contract.get("processing") == "direct-third-party-requests" and not outbound:
            errors.append(f"tool-contracts.json: {contract_id} must disclose its third-party requests")
        for request in outbound:
            for field in ["recipient", "data", "trigger", "url"]:
                if not request.get(field):
                    errors.append(f"tool-contracts.json: {contract_id} outbound request is missing {field}")
            if not str(request.get("url", "")).startswith("https://"):
                errors.append(f"tool-contracts.json: {contract_id} outbound request must use HTTPS")
        for source in contract.get("sources", []):
            if not all(source.get(field) for field in ["name", "url", "access"]):
                errors.append(f"tool-contracts.json: {contract_id} source entries require name, URL and access")
            if not (str(source.get("url", "")).startswith("https://") or str(source.get("url", "")).startswith("/")):
                errors.append(f"tool-contracts.json: {contract_id} source must be HTTPS or site-relative")
except Exception as exc:
    errors.append(f"tool-contracts.json: invalid: {exc}")

evidence_page = (ROOT / "evidence/index.html").read_text(encoding="utf-8")
for required in [
    'href="../data/proof-ledger.json"',
    'href="../data/tool-contracts.json"',
    'id="claims"',
    'id="contracts"',
    'data-fact="metrics.googleScholarCitations"',
    'data-fact="toolCount"',
]:
    if required not in evidence_page:
        errors.append(f"evidence page: public registry is missing {required}")

expected_offers = {
    "research-integrity",
    "naac-evidence-readiness",
    "impact-evaluation",
    "research-methods",
}
allowed_contact_types = {
    "Research consulting",
    "Institutional / NAAC–IQAC advisory",
    "Impact analytics",
    "Doctoral methodology support",
}
try:
    offer_data = json.loads((ROOT / "site/data/offers.json").read_text(encoding="utf-8"))
    offers = offer_data.get("offers", [])
    found_slugs = {offer.get("slug") for offer in offers if isinstance(offer, dict)}
    if len(offers) != 4 or found_slugs != expected_offers:
        errors.append(f"offers.json: expected exactly four approved offers, found {sorted(str(slug) for slug in found_slugs)}")
    for offer in offers:
        slug = str(offer.get("slug", "unknown"))
        for key in ["title", "metaDescription", "problem", "inaction", "cta", "subject", "contactType"]:
            if not str(offer.get(key, "")).strip():
                errors.append(f"offers.json: {slug} missing {key}")
        if offer.get("contactType") not in allowed_contact_types:
            errors.append(f"offers.json: {slug} has an unsupported contactType")
        entry = offer.get("entryOffer", {})
        for key in ["name", "scope", "timeline", "investment"]:
            if not isinstance(entry, dict) or not str(entry.get(key, "")).strip():
                errors.append(f"offers.json: {slug} missing entryOffer.{key}")
        for key in ["for", "notFor", "outcomes", "deliverables", "inputs", "method", "priceFactors", "exclusions", "proof", "faq"]:
            if not isinstance(offer.get(key), list) or not offer.get(key):
                errors.append(f"offers.json: {slug} requires non-empty {key}")
        serialized = json.dumps(offer, ensure_ascii=False).lower()
        for phrase in ["we guarantee", "guaranteed outcome", "100% success"]:
            if phrase in serialized:
                errors.append(f"offers.json: {slug} contains prohibited claim: {phrase}")
except Exception as exc:
    errors.append(f"offers.json: invalid: {exc}")

homepage = (ROOT / "index.html").read_text(encoding="utf-8")
services = (ROOT / "services/index.html").read_text(encoding="utf-8")
sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")

for required in [
    'class="evidence-dashboard-section"',
    'data-evidence-dashboard',
    'role="tablist"',
    'id="evidence-panel-global"',
    'id="evidence-panel-india"',
    'https://zenodo.org/records/20932393',
    'https://zenodo.org/records/20860992',
    'Dataset scale and analytical design are factual; no programme outcome or client result is implied.',
]:
    if required not in services:
        errors.append(f"services/index.html: published-evidence dashboard is missing {required}")
for prohibited in ["mock dashboard", "mock policy", "guaranteed impact"]:
    if prohibited in services.lower():
        errors.append(f"services/index.html: evidence dashboard must not publish {prohibited}")
for required in [".evidence-dashboard-section", ".evidence-dashboard-panel[hidden]{display:none}", ".evidence-figure svg"]:
    if required not in style:
        errors.append(f"style.css: evidence dashboard is missing responsive visual control {required}")
for required in [
    'data-engagement-pipeline',
    'class="engagement-track"',
    'id="engagement-stage-1"',
    'id="engagement-stage-5"',
    'Decision control',
    'Handover plus confidential archive or return',
]:
    if required not in services:
        errors.append(f"services/index.html: engagement pipeline is missing {required}")
for required in [
    ".engagement-track::before",
    '.engagement-track a[aria-current="step"]',
    ".engagement-pipeline.is-enhanced .engagement-stage[hidden]{display:none}",
    "@media(max-width:620px)",
]:
    if required not in style:
        errors.append(f"style.css: engagement pipeline is missing responsive visual control {required}")
pages_workflow = (ROOT / ".github/workflows/pages.yml").read_text(encoding="utf-8")
indexnow_workflow = (ROOT / ".github/workflows/indexnow.yml").read_text(encoding="utf-8")
visual_review_script = (ROOT / "scripts/capture_visual_review.mjs").read_text(encoding="utf-8")
for required in ["verifyEvidenceDashboard", "services-evidence-india.png", 'indiaTab.press("ArrowLeft")']:
    if required not in visual_review_script:
        errors.append(f"visual review: evidence dashboard interaction coverage is missing {required}")
for required in ["verifyEngagementPipeline", "services-engagement-delivery.png", 'deliveryTab.press("ArrowRight")']:
    if required not in visual_review_script:
        errors.append(f"visual review: engagement pipeline interaction coverage is missing {required}")
for required in ["verifyResearchReadinessTriage", "research-readiness-triage-result.png", 'route.name === "research-readiness-triage"']:
    if required not in visual_review_script:
        errors.append(f"visual review: research-readiness triage coverage is missing {required}")
for slug in sorted(expected_offers):
    route = f"services/{slug}/"
    if route not in homepage:
        errors.append(f"index.html: missing one-click route to {route}")
    if f'href="{slug}/"' not in services:
        errors.append(f"services/index.html: missing priority offer card for {slug}")
    if f"https://gurjas.org/{route}" not in sitemap:
        errors.append(f"sitemap.xml: missing priority offer {route}")
    if f'"/{route}"' not in pages_workflow:
        errors.append(f"pages.yml: deployment smoke test missing /{route}")

if "offers.css" in homepage or "offers.css" in services:
    errors.append("homepage/services: use the shared visual system; do not load a detached offer stylesheet")
if (ROOT / "offers.css").exists():
    errors.append("offers.css: detached offer visual systems are prohibited")
if 'class="home-main"' in homepage:
    if homepage.count('id="main"') != 1 or len(re.findall(r"<main\b", homepage, re.I)) != 1:
        errors.append("index.html: must contain exactly one <main id=\"main\"> landmark")
    if len(re.findall(r"<h1\b", homepage, re.I)) != 1:
        errors.append("index.html: must contain exactly one <h1> heading")
    home_ids = re.findall(r'\bid="([^"]+)"', homepage)
    if len(home_ids) != len(set(home_ids)):
        errors.append("index.html: duplicate element IDs are prohibited")
    for required_band in [
        'id="hero-heading"',
        'id="pathways"',
        'id="toolkit"',
        'id="proof-ledger"',
        'id="execution"',
        'id="ethics"',
        'id="intake"',
    ]:
        if homepage.count(required_band) != 1:
            errors.append(f"index.html: redesigned homepage band must appear exactly once: {required_band}")
    for removed_section in ['id="h-creds"', 'id="h-insights"', 'id="advisory"']:
        if removed_section in homepage:
            errors.append(f"index.html: retired homepage section must not return: {removed_section}")
    for obsolete_asset in ["capability-metrics.css", "capability-metrics.js"]:
        if obsolete_asset in homepage:
            errors.append(f"index.html: obsolete asset reference remains: {obsolete_asset}")
    for required_profile in [
        "https://orcid.org/0000-0003-0337-7885",
        "https://scholar.google.com/citations?user=d8Kd4ywAAAAJ",
        "https://researchid.co/jasky786",
        "https://www.webofscience.com/wos/author/record/IQW-3142-2023",
    ]:
        if required_profile not in homepage:
            errors.append(f"index.html: missing authoritative verification profile: {required_profile}")
    if "pro bono chief consultant" not in homepage.lower():
        errors.append("index.html: Pro Bono Chief Consultant framing is required")
    for forbidden_identity in [
        "0000-0002-8242-6320",
        "7iI8g4AAAAAJ",
        "K-9286-2019",
        "0000-0002-" + "1234-5678",
        "0000-0000-" + "0000-0000",
        "jaskirat@gurjas.org",
    ]:
        if forbidden_identity in homepage:
            errors.append(f"index.html: unverified or fabricated identifier remains: {forbidden_identity}")
    if "support@gurjas.org" not in homepage:
        errors.append("index.html: authoritative contact email support@gurjas.org is missing")
    for required_boundary in [
        "ethics-charter/",
        "No ghostwriting",
        "No false guarantees",
    ]:
        if required_boundary not in homepage:
            errors.append(f"index.html: missing required governance boundary: {required_boundary}")
    for forbidden_home_advisory in ["advisory/", "Sarvjeet", "Gurdip", "Aditya Madan", "Advisory Board", "Principal Consultant", "Chief Methodologist"]:
        if forbidden_home_advisory.lower() in homepage.lower():
            errors.append(f"index.html: retired advisory/staff reference must not appear: {forbidden_home_advisory}")
    for prohibited_claim in [
        "we guarantee",
        "100% success",
        "users served",
        "countries reached",
        "240,000+ journals",
        "300+ entries",
        "DOI Pre-Check",
        "Enter ISSN or DOI",
        "Guided projects (30+)",
    ]:
        if prohibited_claim.lower() in homepage.lower():
            errors.append(f"index.html: prohibited or inaccurate claim remains: {prohibited_claim}")
    if re.search(r'(?<!no\s)(?<!zero\s)\bguaranteed\s+(?:outcome|outcomes|publication|accreditation)\b', homepage, re.I):
        errors.append("index.html: positive guarantee claim is prohibited")
    home_head = homepage[:homepage.find("</head>")] if "</head>" in homepage else ""
    for block in re.findall(r'<script\s+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', home_head, re.I | re.S):
        try:
            graph_nodes = json.loads(block).get("@graph", [])
            for node in graph_nodes:
                if isinstance(node, dict) and node.get("@type") in {"Organization", "WebSite"}:
                    errors.append(f"index.html: <head> JSON-LD must not duplicate {node.get('@type')} injected by base.html")
        except Exception:
            pass
    if 'id="gj-precheck-form"' not in homepage or 'action="tools/predatory-journal-checker/"' not in homepage:
        errors.append("index.html: hero journal pre-check form must target tools/predatory-journal-checker/")
    if 'id="gj-tool-status"' not in homepage or 'aria-live="polite"' not in homepage[homepage.find('id="gj-tool-status"'):homepage.find('id="gj-tool-status"') + 120]:
        errors.append("index.html: #gj-tool-status must expose aria-live=\"polite\"")
    if 'id="gj-expand-wrap"' not in homepage or "hidden" not in homepage[homepage.find('id="gj-expand-wrap"'):homepage.find('id="gj-expand-wrap"') + 80]:
        errors.append("index.html: #gj-expand-wrap must be hidden by default for no-JS readability")
    tools_start = homepage.find('id="home-tool-grid"')
    tools_end = homepage.find('id="gj-tools-empty"', tools_start)
    tools_grid = homepage[tools_start:tools_end] if tools_start >= 0 and tools_end > tools_start else ""
    if tools_grid.count('class="gj-tool-card"') != 18:
        errors.append("index.html: #home-tool-grid must render exactly eighteen .gj-tool-card items")
    first_card_start = tools_grid.find('class="gj-tool-card"')
    first_href_start = tools_grid.rfind("<a ", 0, first_card_start) if first_card_start >= 0 else -1
    if first_href_start < 0 or 'href="tools/predatory-journal-checker/"' not in tools_grid[first_href_start:first_card_start]:
        errors.append("index.html: Predatory Journal Checker must be the first featured tool in #home-tool-grid")
    for slug in tool_routes:
        tool_path = f"tools/{slug}/"
        if tool_path not in tools_grid:
            errors.append(f"index.html: missing tool route in #home-tool-grid: {tool_path}")
    for workflow_path in [
        "tools/research-design-selector/",
        "tools/journal-evaluation-workflow/",
        "tools/evidence-pathway-navigator/",
    ]:
        if workflow_path not in homepage:
            errors.append(f"index.html: missing beta workflow route: {workflow_path}")
    for required_fact in [
        "toolCount",
        "predatoryCheckerSignals",
        "metrics.journalArticles",
        "metrics.bookChapters",
        "metrics.googleScholarCitations",
        "metrics.hIndex",
        "metrics.i10Index",
        "metrics.wosPeerReviewRecords",
    ]:
        if f'data-fact="{required_fact}"' not in homepage:
            errors.append(f"index.html: missing required data-fact binding: {required_fact}")
    if '<section class="gj-band-parchment gj-advisory-section" id="advisory"' in homepage:
        errors.append("index.html: retired #advisory section must not return")
    if "eleven governed tools" in homepage.lower():
        errors.append("index.html: stale 'Eleven governed tools' wording must not return")
    homepage_plain = " ".join(re.sub(r"<[^>]+>", " ", homepage).split())
    if "Eighteen governed tools. No detour." not in homepage_plain and "18 governed tools. No detour." not in homepage_plain:
        errors.append("index.html: Band 03 heading must reflect 18 / Eighteen governed tools. No detour.")
    people_page = (ROOT / "people/index.html").read_text(encoding="utf-8")
    if "pro bono chief consultant" not in people_page.lower():
        errors.append("people/index.html: Pro Bono Chief Consultant framing is required")
    for role_rel in [
        "about/index.html",
        "evidence/index.html",
        "publications/index.html",
        "experience/index.html",
        "insights/index.html",
        "faq/index.html",
        "humans.txt",
        "data/entity-graph.json",
        "data/home-proof-system.json",
        "data/home-capability-metrics.json",
        "data/proof-ledger.json",
    ]:
        role_text = (ROOT / role_rel).read_text(encoding="utf-8").lower()
        if "pro bono chief consultant" not in role_text:
            errors.append(f"{role_rel}: Pro Bono Chief Consultant framing is required")
    for profile_page_name, profile_page_text in [
        ("people/index.html", people_page),
        ("evidence/index.html", evidence_page),
        ("publications/index.html", publications_page),
        ("experience/index.html", (ROOT / "experience/index.html").read_text(encoding="utf-8")),
    ]:
        if "https://researchid.co/jasky786" not in profile_page_text:
            errors.append(f"{profile_page_name}: missing ResearchID verification link")
    for fact_page_name, fact_page_text in [
        ("index.html", homepage),
        ("evidence/index.html", evidence_page),
        ("people/index.html", people_page),
        ("publications/index.html", publications_page),
    ]:
        for fact_match in re.finditer(r'<span\b([^>]*\bdata-fact="([^"]+)"[^>]*)>([^<]+)</span>', fact_page_text):
            attrs, fact_path, fallback = fact_match.groups()
            if "data-fact-format" in attrs or "data-fact-suffix" in attrs:
                continue
            try:
                expected_val = str(nested_value(facts, fact_path))
                if fallback.strip() != expected_val:
                    errors.append(f"{fact_page_name}: data-fact=\"{fact_path}\" fallback {fallback!r} does not match site-facts.json ({expected_val!r})")
            except KeyError:
                errors.append(f"{fact_page_name}: unknown data-fact path: {fact_path}")
    if "15 Jul 2026" in evidence_page:
        errors.append("evidence/index.html: stale snapshot date 15 Jul 2026 remains")
    privacy_page = (ROOT / "privacy/index.html").read_text(encoding="utf-8")
    if "Three tools make a submitted lookup" in privacy_page:
        errors.append("privacy/index.html: stale tool-lookup count remains")
    tools_hub_page = (ROOT / "tools/index.html").read_text(encoding="utf-8")
    tools_section_depth = 0
    for tag_match in re.finditer(r"<(/?)section\b([^>]*)>", tools_hub_page, re.IGNORECASE):
        is_close, attrs = tag_match.groups()
        if is_close:
            tools_section_depth = max(0, tools_section_depth - 1)
        else:
            if re.search(r'class="[^"]*\btool-group\b', attrs) and tools_section_depth > 0:
                errors.append("tools/index.html: section.tool-group must be un-nested at top level inside <main>")
                break
            tools_section_depth += 1
    knowledge_hub_page = (ROOT / "knowledge/index.html").read_text(encoding="utf-8")
    if "<input" in knowledge_hub_page.lower():
        errors.append("knowledge/index.html: must not include <input> elements (use button-only pillar filters)")
    retired_patterns = [
        "principal consultant",
        "chief methodologist",
        "principal-consultant",
        "pro bono consultant",
        "methodological contributor",
        "dr. sarvjeet",
        "sarvjeet kaur chatrath",
        "dr. gurdip",
        "gurdip singh batra",
        "aditya madan",
        "advisory board",
    ]
    checked_governance_sources = [
        ROOT / "humans.txt",
        ROOT / "site/data/site.json",
        ROOT / "site/templates/footer.html",
        ROOT / "site/fragments/advisory-main.html",
        ROOT / "site/fragments/home-advisory.html",
        ROOT / "data/entity-graph.json",
        ROOT / "data/home-proof-system.json",
        ROOT / "data/home-capability-metrics.json",
        ROOT / "data/proof-ledger.json",
        ROOT / "index.html",
        ROOT / "about/index.html",
        ROOT / "people/index.html",
        ROOT / "advisory/index.html",
        ROOT / "experience/index.html",
        ROOT / "publications/index.html",
        ROOT / "evidence/index.html",
        ROOT / "contact/index.html",
        ROOT / "resources/index.html",
        ROOT / "ethics-charter/index.html",
        ROOT / "knowledge/index.html",
        ROOT / "governance/index.html",
        ROOT / "faq/index.html",
        ROOT / "insights/index.html",
        ROOT / "privacy/index.html",
        ROOT / "terms/index.html",
        ROOT / "research/index.html",
        ROOT / "methods/index.html",
        ROOT / "services/index.html",
        ROOT / "tools/index.html",
        ROOT / "404.html",
    ]
    if (ROOT / "_site").exists():
        checked_governance_sources.extend(sorted((ROOT / "_site").rglob("*.html")))
    for gov_path in checked_governance_sources:
        if not gov_path.exists():
            continue
        gov_text = gov_path.read_text(encoding="utf-8").lower()
        gov_rel = gov_path.relative_to(ROOT)
        for retired in retired_patterns:
            if retired in gov_text:
                errors.append(f"{gov_rel}: retired title or advisory reference remains: {retired}")
    for no_advisory_link_path in [
        ROOT / "index.html",
        ROOT / "about/index.html",
        ROOT / "people/index.html",
        ROOT / "site/templates/footer.html",
        ROOT / "site/data/site.json",
    ]:
        if "advisory/" in no_advisory_link_path.read_text(encoding="utf-8"):
            errors.append(f"{no_advisory_link_path.relative_to(ROOT)}: must not link to advisory/")
else:
    if homepage.count('id="h-caps"') != 1:
        errors.append("index.html: commercial pathway section must appear exactly once")
    if homepage.count('class="home-section') != 5:
        errors.append("index.html: decision-focused homepage must remain compressed to five primary sections")
    for duplicate_section in ['id="h-creds"', 'id="h-insights"']:
        if duplicate_section in homepage:
            errors.append(f"index.html: duplicated secondary homepage section must not return: {duplicate_section}")
if services.count('class="priority-offer-card"') != 4:
    errors.append("services/index.html: services hub must present exactly four priority offers")
for required in [
    'starts at ₹1,00,000',
    '₹1,00,000–₹2,50,000',
    '₹75,000–₹4,00,000',
    '₹15,000–₹1,00,000',
    'id="institutional-advisory"',
    'id="ngo-csr"',
]:
    if required not in services:
        errors.append(f"services/index.html: compressed offer grid is missing {required}")
for duplicated_section in ['id="h-lines"', 'id="h-vignettes"', "Illustrative scenarios"]:
    if duplicated_section in services:
        errors.append(f"services/index.html: duplicated or hypothetical sales section must not return: {duplicated_section}")
for route in ["research-integrity", "naac-evidence-readiness", "impact-evaluation", "research-methods"]:
    if f'https://gurjas.org/services/{route}/' not in services:
        errors.append(f"services/index.html: structured data must map to visible offer route {route}")
for stale_schema_fragment in ["#research-consulting", "#policy-evaluation", "#impact-analytics", "#doctoral-support"]:
    if stale_schema_fragment in services:
        errors.append(f"services/index.html: stale hidden service schema remains: {stale_schema_fragment}")
if 'class="home-main"' not in homepage:
    if homepage.count('class="home-proof-group"') != 2:
        errors.append("index.html: proof ribbon requires one accessible group and one seamless duplicate")
    if homepage.count('class="home-proof-group" aria-hidden="true" hidden') != 1 or homepage.count('tabindex="-1"') < 4:
        errors.append("index.html: duplicate proof-ribbon links must remain hidden from assistive technology and keyboard focus")
    if 'class="home-proofbar"' in homepage or ".home-proofbar" in style:
        errors.append("homepage: boxed proof rail must not replace the premium moving ribbon")
    for required in ["@keyframes home-proof-scroll", ".home-proof-track.is-ready", ".home-proof-ticker:hover .home-proof-track", ".home-proof-group[hidden]{display:none}", '.home-proof-group[aria-hidden="true"]{display:none}']:
        if required not in style:
            errors.append(f"style.css: proof ribbon is missing motion/accessibility control: {required}")
    for required in ['querySelector(".home-proof-ticker")', 'duplicate.hidden = false', 'track.classList.add("is-ready")']:
        if required not in script:
            errors.append(f"script.js: proof ribbon is missing progressive enhancement control: {required}")
    if homepage.count('class="home-tool-group"') != 3:
        errors.append("index.html: homepage tools must be organised into exactly three expandable groups")
    if homepage.count('class="home-tool-group" open') != 1:
        errors.append("index.html: exactly one homepage tool group must be expanded by default")
    tools_start = homepage.find('class="home-tool-groups"')
    predatory_start = homepage.find('tools/predatory-journal-checker/', tools_start)
    next_tool_start = homepage.find('class="home-row"', predatory_start + 1)
    if tools_start < 0 or predatory_start < 0 or (next_tool_start >= 0 and predatory_start > next_tool_start):
        errors.append("index.html: Predatory Journal Checker must remain the first featured tool")
else:
    for required in [
        ".gj-tools-expand-wrap[hidden]",
        ".gj-email-pill.is-copied",
        "body.home a:focus-visible",
        ".band-cream",
        ".gj-seam-gold",
        ".alt .card",
        ":where(body:not(.home)",
        ".wrap--narrow",
        ".pub-tag",
    ]:
        if required not in style:
            errors.append(f"style.css: Phase 2 homepage/inner-page styling is missing: {required}")
    for required in [
        'JOURNAL_CHECK_ROUTE + "#q="',
        "expandWrap.hidden = !showToggle",
        'getElementById("gj-copy-status")',
        'b.setAttribute("aria-pressed"',
    ]:
        if required not in script:
            errors.append(f"script.js: Phase 2 homepage is missing interaction/accessibility control: {required}")
    if '?q=" + encodeURIComponent' in script or "?q=${encodeURIComponent" in script:
        errors.append("script.js: pre-check redirect must use #q= hash expected by predatory-journal-checker")
if not (ROOT / "reviews/session3-visual-contract.md").exists():
    errors.append("session3: visual contract is missing")

indexnow_key_file = ROOT / f"{INDEXNOW_KEY}.txt"
if not indexnow_key_file.exists() or indexnow_key_file.read_text(encoding="utf-8").strip() != INDEXNOW_KEY:
    errors.append("IndexNow: ownership file is missing or does not contain the configured key")
for required in [
    'workflows: ["Deploy generated site to Pages"]',
    "github.event.workflow_run.conclusion == 'success'",
    "KEY_LOCATION",
    "SITEMAP_URL",
    'INDEXNOW_ENDPOINT="https://search.seznam.cz/indexnow"',
]:
    if required not in indexnow_workflow:
        errors.append(f"IndexNow workflow: missing deployment-order control: {required}")
for required in [
    "write_generated_sitemap(output)",
    'git", "log", "-1", "--format=%cs"',
    "Indexable canonical route missing from sitemap",
    "Unexpected noindex header",
    "Sitemap: https://gurjas.org/sitemap.xml",
]:
    if required not in (ROOT / "scripts/build_site.py").read_text(encoding="utf-8") + (ROOT / "scripts/check_build.py").read_text(encoding="utf-8") + pages_workflow:
        errors.append(f"indexing safeguards: missing {required}")

doctoral_insight_route = "insights/phd-shortcut-longest-route/"
doctoral_insight = ROOT / doctoral_insight_route / "index.html"
if not doctoral_insight.exists():
    errors.append(f"{doctoral_insight_route}: approved doctoral recovery insight is missing")
else:
    doctoral_text = doctoral_insight.read_text(encoding="utf-8")
    for required in [
        "It is not a client case study",
        "does not identify any scholar, institution, supervisor or provider",
        "We do not fabricate data",
        "services/research-methods/",
        "tools/predatory-journal-checker/",
    ]:
        if required not in doctoral_text:
            errors.append(f"{doctoral_insight_route}: missing integrity or routing statement: {required}")
    if doctoral_insight_route not in (ROOT / "insights/index.html").read_text(encoding="utf-8"):
        errors.append(f"insights/index.html: missing route to {doctoral_insight_route}")
    if f"https://gurjas.org/{doctoral_insight_route}" not in sitemap:
        errors.append(f"sitemap.xml: missing {doctoral_insight_route}")

sample_templates = [
    "methods-design-decision-memo",
    "source-to-claim-traceability-matrix",
    "impact-evaluation-indicator-matrix",
    "research-integrity-risk-register",
    "reproducibility-and-analysis-audit-pack",
]
for slug in sample_templates:
    sample_path = ROOT / "assets/samples" / f"{slug}.md"
    if not sample_path.exists():
        errors.append(f"assets/samples/{slug}.md: expected sample deliverable template is missing")
        continue
    sample_text = sample_path.read_text(encoding="utf-8")
    if "Illustrative structure. No client information. Actual scope and evidence requirements vary" not in sample_text:
        errors.append(f"assets/samples/{slug}.md: missing the mandatory illustrative-structure disclaimer")
    if f'href="../assets/samples/{slug}.md" download' not in (ROOT / "resources/index.html").read_text(encoding="utf-8"):
        errors.append(f"resources/index.html: missing download link for {slug}.md")

if errors:
    print("Quality checks failed:")
    for error in errors:
        print(" -", error)
    sys.exit(1)
print(f"Quality checks passed for {len(html_files)} HTML files and four priority offers.")
