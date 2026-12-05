import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const output = path.join(root, "_site", "index.html");
const site = JSON.parse(fs.readFileSync(path.join(root, "site/data/site.json"), "utf8"));
const html = fs.readFileSync(output, "utf8");

let failures = 0;
function check(condition, message) {
  if (condition) {
    console.log(`PASS — ${message}`);
  } else {
    failures += 1;
    console.error(`FAIL — ${message}`);
  }
}

function section(id) {
  const match = html.match(new RegExp(`<section[^>]+id="${id}"[\\s\\S]*?<\\/section>`, "i"));
  return match ? match[0] : "";
}

const pathways = section("pathways");
const execution = section("execution");
const ethics = section("ethics");
const intake = section("intake");

check(pathways.length > 0 && html.includes('aria-labelledby="pathways-heading"'), "the generated homepage exposes a labelled pathways section");
check((pathways.match(/class="gj-pathway-col"/g) || []).length === 3, "the pathways ledger renders three audience columns");

for (const route of [
  "services/research-integrity/",
  "services/naac-evidence-readiness/",
  "services/impact-evaluation/",
  "services/research-methods/",
  "services/",
  "knowledge/",
]) {
  check(pathways.includes(`href="${route}"`), `the pathways section links to ${route}`);
}

check(execution.length > 0 && html.includes('id="execution-heading"'), "the execution section has a stable section heading");
check(
  /<ol class="gj-rail-grid"/.test(execution) &&
  (execution.match(/class="gj-phase-dot">0[1-4]</g) || []).length === 4,
  "the four-phase execution sequence is represented as one ordered milestone rail"
);

check(ethics.length > 0 && ethics.includes('href="ethics-charter/"'), "the homepage ethics anchor links to the Ethics Charter");

check(intake.length > 0 && html.includes('id="intake-heading"'), "the intake section has a stable section heading");
check(
  /<ol class="gj-checklist"/.test(intake) &&
  (intake.match(/class="gj-check-num">0[1-4]</g) || []).length === 4,
  "the scoping checklist renders four ordered intake requirements"
);
for (const route of ["contact/", "services/"]) {
  check(intake.includes(`href="${route}"`), `the intake section links to ${route}`);
}

const requiredIdeas = [
  "decision, accreditation, or publication at stake",
  "data or institutional records already exist",
  "deadline and review audience",
  "confidentiality or governance constraints",
  "two working days",
];
for (const idea of requiredIdeas) {
  check(intake.toLowerCase().includes(idea.toLowerCase()), `the intake journey preserves: ${idea}`);
}

const engagementScope = [pathways, execution, ethics, intake].join("\n");
const prohibitedClaims = [
  /guaranteed outcome/i,
  /guaranteed publication/i,
  /guaranteed accreditation/i,
  /100% success/i,
  /best consultancy/i,
  /market leader/i,
];
for (const pattern of prohibitedClaims) {
  check(!pattern.test(engagementScope), `the engagement journey excludes unsupported claim ${pattern}`);
}

check(
  html.includes(`style.css?v=${site.assetVersion}`),
  "the generated homepage loads the unified governed stylesheet"
);

if (failures) {
  console.error(`\n${failures} homepage engagement check(s) failed.`);
  process.exit(1);
}

console.log("\nAll homepage engagement checks passed.");
