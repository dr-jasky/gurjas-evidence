import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const failures = [];
const baseUrl = process.env.CANDIDATE_URL || "http://127.0.0.1:8000/";

function check(condition, message) {
  console.log(`${condition ? "PASS" : "FAIL"} — ${message}`);
  if (!condition) failures.push(message);
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

const home = read("index.html");
const about = read("about/index.html");
const people = read("people/index.html");
const governance = read("governance/index.html");
const advisory = read("site/fragments/advisory-main.html");
const footer = read("site/templates/footer.html");
const siteJson = read("site/data/site.json");
const builder = read("scripts/build_site.py");
const composition = read("scripts/advisory_composition.py");
const checker = read("scripts/check_build.py");

check(!/id="advisory"|Advisory Board|Sarvjeet|Gurdip|Aditya Madan/i.test(home), "homepage contains no Advisory Board section or named advisers");
check(!/about-advisory|Advisory Board|advisory\//i.test(about), "About page contains no Advisory Board block or link");
check(!/Advisory Board|Sarvjeet|Gurdip|Aditya Madan|advisory\//i.test(people), "People page contains no Advisory Board section, link or named advisers");
check(!/advisory\/|Advisors serve/i.test(footer) && !/advisory\/|Advisors serve/i.test(siteJson), "site footer and config omit Advisory Board links and adviser disclaimers");

check(/Independent governance and review boundaries/i.test(advisory), "advisory route serves as a neutral governance and review-standards note");
check(/No operational authority/i.test(advisory) && /No default client-file access/i.test(advisory), "governance note preserves operational and confidentiality boundaries");
check(/No implied institutional endorsement/i.test(advisory), "governance note preserves non-endorsement boundary");
check(!/Sarvjeet|Gurdip|Aditya Madan|Advisory Board/i.test(advisory), "governance note contains no named advisers or active-board claims");
check(/href="\.\.\/advisory\/"/.test(governance), "Governance page keeps one neutral link so /advisory/ remains reachable");

check(/build_site_core\.py/.test(builder), "the established site builder is retained unchanged behind registered composition");
check(/compose_document/.test(builder) && /composed_paths/.test(builder), "the build applies only the registered page composition");
check(/advisory-main\.html/.test(composition), "composition module owns the governance-note fragment");
check(/check_build_core/.test(checker) && /compose_document/.test(checker), "the unchanged core checker verifies the same declared composition");

async function browserChecks() {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
  try {
    const staticContext = await browser.newContext({ javaScriptEnabled: false });
    const staticHome = await staticContext.newPage();
    await staticHome.goto(baseUrl, { waitUntil: "domcontentloaded" });
    check(await staticHome.locator("#advisory").count() === 0, "no-script homepage omits the retired Advisory section");
    check(!/Sarvjeet|Gurdip|Aditya Madan/i.test(await staticHome.locator("main").innerText()), "no-script homepage contains no named advisers");
    const staticAdvisory = await staticContext.newPage();
    await staticAdvisory.goto(new URL("advisory/", baseUrl).href, { waitUntil: "domcontentloaded" });
    check(await staticAdvisory.locator("#gov-note-standards-title").isVisible(), "governance review standards are static and visible without JavaScript");
    check(!/Sarvjeet|Gurdip|Aditya Madan|Advisory Board/i.test(await staticAdvisory.locator("main").innerText()), "no-script /advisory/ page contains no named advisers or active-board claims");
    await staticContext.close();
  } finally {
    await browser.close();
  }
}

await browserChecks();

if (failures.length) {
  console.error(`\n${failures.length} advisory governance check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("\nAll advisory governance checks passed.");
}
