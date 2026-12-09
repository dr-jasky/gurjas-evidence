import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const json = (file) => JSON.parse(read(file));

const html = read("index.html");
const publicationsHtml = read("publications/index.html");
const experienceHtml = read("experience/index.html");
const evidenceHtml = read("evidence/index.html");
const facts = json("data/site-facts.json");
const ledger = json("data/proof-ledger.json");
const contracts = json("data/tool-contracts.json");
const model = json("data/home-capability-metrics.json");
const analytics = read("assets/capability-metrics.js");

let failures = 0;
function check(condition, message) {
  if (condition) {
    console.log(`PASS — ${message}`);
  } else {
    failures += 1;
    console.error(`FAIL — ${message}`);
  }
}

function valueAt(object, dottedPath) {
  return dottedPath.split(".").reduce((value, key) => (
    value && Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined
  ), object);
}

const expectedMetricIds = [
  "founder_projects",
  "field_programmes",
  "public_tools",
  "open_repositories"
];
const modelIds = model.metrics.map((metric) => metric.id);

check(
  JSON.stringify(modelIds) === JSON.stringify(expectedMetricIds),
  "the homepage capability model contains exactly the four approved primary metrics"
);

const ledgerById = new Map(ledger.entries.map((entry) => [entry.id, entry]));
for (const metric of model.metrics) {
  check(metric.factPaths.length > 0, `${metric.id} declares at least one central fact path`);
  for (const factPath of metric.factPaths) {
    check(valueAt(facts, factPath) !== undefined, `${metric.id} fact path ${factPath} exists`);
  }
  for (const evidenceId of metric.evidenceIds) {
    const entry = ledgerById.get(evidenceId);
    check(Boolean(entry), `${metric.id} references proof-ledger entry ${evidenceId}`);
    if (entry) {
      check(Boolean(entry.sourceUrl), `${evidenceId} has a source URL`);
      check(Boolean(entry.verifiedAt), `${evidenceId} has a verification date`);
      check(Boolean(entry.verificationMethod), `${evidenceId} states its verification method`);
      check(Boolean(entry.limitations), `${evidenceId} states a limitation`);
    }
  }
  check(Boolean(metric.limitation), `${metric.id} declares a public limitation in the metric model`);
}

check(
  experienceHtml.includes("Founder-led experience before Gurjas") &&
  experienceHtml.includes("not borrowed organisational history"),
  "pre-Gurjas experience is visibly classified and not presented as organisational history"
);
check(
  experienceHtml.includes(`data-fact="experience.projectsGuidedOrEvaluatedMinimum">${facts.experience.projectsGuidedOrEvaluatedMinimum}<`),
  "the experience page projects fallback equals the dated experience fact"
);
check(
  experienceHtml.includes(`data-fact="experience.primaryFieldProgrammes">${facts.experience.primaryFieldProgrammes}<`) &&
  experienceHtml.includes(`data-fact="experience.respondentsPerProgrammeMinimum">${facts.experience.respondentsPerProgrammeMinimum}<`),
  "the field-programme record preserves two distinct fact values"
);

const publicStatuses = new Set(["production", "beta", "living-resource"]);
const publicTools = contracts.tools.filter((tool) => publicStatuses.has(tool.status));
check(
  publicTools.length === contracts.tools.length,
  "every registered tool uses an approved public maturity status"
);
check(
  facts.toolCount === publicTools.length,
  `central tool count (${facts.toolCount}) equals public tool contracts (${publicTools.length})`
);
check(
  publicTools.filter((tool) => tool.status === "production").length === 16 &&
  publicTools.filter((tool) => tool.status === "beta").length === 1 &&
  publicTools.filter((tool) => tool.status === "living-resource").length === 1,
  "the public inventory preserves sixteen production, one beta and one living-resource status"
);
check(
  !/\bNine free tools\b/i.test(html) && !/data-fact="toolCount">9</.test(html),
  "the homepage contains no stale nine-tool fallback"
);
check(
  html.includes(`data-fact="toolCount">${facts.toolCount}<`),
  "the homepage tool count fallback equals the central tool count"
);
check(
  evidenceHtml.includes(`data-fact="toolCount">${facts.toolCount}<`) &&
  evidenceHtml.includes("Availability does not establish fitness for a particular decision"),
  "the proof ledger classifies the public tool inventory with its decision limitation"
);

check(
  facts.researchAssets.publicRepositoryCount === model.metrics.find((m) => m.id === "open_repositories").evidenceIds.length,
  "the repository count equals the number of named DOI-backed evidence records"
);
check(
  html.includes(`doi:${facts.researchAssets.globalFindex.doi.split(".")[2]}`) || html.includes(facts.researchAssets.globalFindex.doi),
  "the homepage proof vault links the Global Findex DOI deposit"
);
check(
  html.includes(facts.researchAssets.aucrIndia.doi),
  "the homepage proof vault links the AUCR India DOI deposit"
);

check(!model.supportingRecord.factPaths.some((factPath) => html.includes(`data-fact="${factPath}"`)),
  "personal bibliometrics do not appear on the institutional homepage");
for (const factPath of model.supportingRecord.factPaths) {
  check(valueAt(facts, factPath) !== undefined, `supporting record fact ${factPath} exists`);
}
check(publicationsHtml.includes('data-fact="metrics.hIndex"') && publicationsHtml.includes("Pro Bono Chief Consultant"),
  "academic citation metrics remain on the attributed publications page");
check(html.includes('href="evidence/"'), "the homepage retains the independently inspectable Proof Ledger");

check(
  analytics.includes('track("capability_metric_click"'),
  "capability evidence clicks use a dedicated analytics event"
);
for (const safeParam of ["metric_id", "destination_type", "source_path", "destination_path"]) {
  check(analytics.includes(safeParam), `analytics allow the safe parameter ${safeParam}`);
}
for (const forbiddenTerm of ["formData", "input.value", "textarea", "email", "organisation", "project objective"]) {
  check(!analytics.includes(forbiddenTerm), `analytics do not read ${forbiddenTerm}`);
}
check(
  analytics.includes("consentGranted()") && analytics.includes('=== "granted"'),
  "capability analytics remain gated by explicit consent"
);

const bannedClaims = [
  /70\+ years/i,
  /combined h-?index/i,
  /guaranteed acceptance/i,
  /publication success rate/i,
  /hundreds helped/i
];
for (const pattern of bannedClaims) {
  check(!pattern.test(html), `homepage excludes unsupported claim pattern ${pattern}`);
}

if (failures) {
  console.error(`\n${failures} capability metric check(s) failed.`);
  process.exit(1);
}
console.log("\nAll verified capability metric checks passed.");
