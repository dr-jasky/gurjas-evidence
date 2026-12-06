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

check(pathways.length > 0 && html.includes('aria-labelledby="pathways-heading"'), "the generated homepage exposes labelled institutional pathways");
check((pathways.match(/class="ih-deliverable"/g) || []).length === 3, "three audiences each get a specific first deliverable");
for (const route of ["services/naac-evidence-readiness/", "services/impact-evaluation/", "services/research-methods/"]) {
  check(pathways.includes(`href="${route}"`), `the pathways section links to ${route}`);
}
check(html.indexOf('id="pathways"') < html.indexOf('id="toolkit"'), "pathways precede featured tools");
const exampleSection = html.match(/<section[^>]+aria-labelledby="examples-title"[\s\S]*?<\/section>/)?.[0] || "";
check((exampleSection.match(/<details>/g) || []).length === 3, "all three illustrative deliverables are expandable");
check(exampleSection.includes("not client case studies"), "samples are not presented as client results");

check(execution.includes('id="execution-heading"'), "the execution section retains a stable heading");
check((execution.match(/<li>/g) || []).length === 4, "the four-phase execution sequence is ordered");
check(ethics.includes('href="ethics-charter/"') && !/engagements declined/.test(html), "the ethics section links to the charter without a declined-engagement counter");
check(intake.includes('id="intake-heading"') && intake.includes('href="contact/"'), "the intake links to the unchanged contact form");
for (const idea of ["decision", "evidence gap", "deadline", "confidentiality or governance constraints"]) {
  check(intake.toLowerCase().includes(idea), `the intake preserves: ${idea}`);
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
