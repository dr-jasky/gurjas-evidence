import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.CANDIDATE_URL || "http://127.0.0.1:8000/");
const route = (path) => new URL(path, base).href;
const browser = await chromium.launch({ headless: true });

async function visit(page, path) {
  const response = await page.goto(route(path), { waitUntil: "load" });
  assert.equal(response?.status(), 200, `${path} must load`);
  await page.evaluate(() => document.fonts.ready);
}

try {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" });
  let lookups = 0;
  await context.route("**/*", (request) => {
    const host = new URL(request.request().url());
    if (host.origin === base.origin) return request.continue();
    if (host.hostname === "api.openalex.org") {
      lookups += 1;
      return request.fulfill({ json: { results: [] } });
    }
    return request.abort();
  });
  const page = await context.newPage();
  for (const path of ["advisory/", "contact/", "governance/", "people/"]) {
    await visit(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, `${path} overflows by ${overflow}px at 320px`);
  }
  // The profile uses a dark gradient that automated contrast tools may skip.
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await visit(page, "people/jaskirat-singh/");
    const title = page.getByRole("heading", { name: "Dr. Jaskirat Singh", exact: true });
    assert.ok(await title.isVisible());
    assert.equal(await title.evaluate((element) => getComputedStyle(element).color), "rgb(250, 248, 242)",
      `The profile name must use ivory on the navy hero at ${width}px`);
    const publications = page.getByRole("link", { name: "View publications", exact: true });
    assert.ok(await publications.isVisible());
    const colors = await publications.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.color, style.backgroundColor];
    });
    assert.deepEqual(colors, ["rgb(20, 38, 65)", "rgb(239, 208, 146)"],
      `The publications action must pair navy text with gold at ${width}px`);
    assert.equal(await publications.getAttribute("href"), "/publications/");
  }
  await page.setViewportSize({ width: 650, height: 300 });
  await visit(page, "");
  const decline = page.locator('[data-consent="denied"]');
  if (await decline.isVisible()) await decline.click();
  const menu = page.getByRole("button", { name: "Open primary navigation" });
  await menu.click();
  const nav = page.getByRole("navigation", { name: "Primary", exact: true });
  const menuSize = await nav.evaluate((element) => ({ bottom: element.getBoundingClientRect().bottom, height: innerHeight, overflow: getComputedStyle(element).overflowY }));
  assert.ok(menuSize.bottom <= menuSize.height + 1 && menuSize.overflow === "auto", "Short-viewport menu must be vertically scrollable and remain on-screen");
  await page.keyboard.press("Escape");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.ok(await menu.evaluate((element) => document.activeElement === element), "Escape restores focus to the menu button");

  const templates = [
    ["Criterion-wise evidence gap register", "Source-to-Claim Traceability Matrix", "source-to-claim-traceability-matrix"],
    ["Scoped evaluation blueprint", "Impact Evaluation Indicator Matrix", "impact-evaluation-indicator-matrix"],
    ["Research design and methods review", "Methods Design Decision Memo", "methods-design-decision-memo"],
  ];
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [example, title, slug] of templates) {
      await visit(page, "");
      const more = page.locator("#public-scope-details > summary");
      assert.equal(await more.evaluate((node) => node.parentElement.open), false, "The optional homepage detail stays compact by default");
      await more.focus();
      await page.keyboard.press("Enter");
      const disclosure = page.locator(".ih-example-list details").filter({ has: page.getByText(example, { exact: true }) });
      const summary = disclosure.locator("summary");
      const link = disclosure.getByRole("link", { name: title, exact: true });
      assert.equal(await summary.evaluate((node) => node.parentElement.open), false, "Examples stay collapsed by default");
      assert.equal(await link.isVisible(), false, "The template is hidden inside the closed disclosure");
      await summary.focus();
      await page.keyboard.press("Enter");
      assert.ok(await link.isVisible(), `${example} opens by keyboard at ${width}px`);
      await page.keyboard.press("Tab");
      assert.ok(await link.evaluate((node) => node === document.activeElement));
      await page.keyboard.press("Enter");
      await page.waitForURL(route(`resources/#${slug}`));
      const target = page.locator(`article[id="${slug}"]`);
      const heading = target.getByRole("heading", { level: 3, name: title, exact: true });
      await heading.waitFor({ state: "visible" });
      await page.waitForFunction(({ slug }) => {
        const heading = document.getElementById(slug)?.querySelector("h3");
        const header = document.querySelector("body > header.site-head");
        if (!heading || !header) return false;
        const { top, bottom } = heading.getBoundingClientRect();
        return top >= Math.max(0, header.getBoundingClientRect().bottom) - 1 && bottom <= innerHeight;
      }, { slug });
      const download = target.locator("a[download]");
      const file = await download.evaluate((node) => node.href);
      assert.equal(file, route(`assets/samples/${slug}.md`));
      assert.ok((await page.request.get(file)).ok(), `${title} download is present in the build`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    }
  }

  // Keep the readable category distinct from the existing form payload.
  const offers = [
    ["research-integrity", "research-integrity", "Institutional Research Integrity Diagnostic", "Research consulting"],
    ["institutional-research-integrity-clinic", "research-integrity", "Institutional Research Integrity Diagnostic", "Research consulting"],
    ["naac-evidence-readiness", "naac-evidence-readiness", "NAAC Evidence Readiness Diagnostic", "Institutional / NAAC–IQAC advisory"],
    ["impact-evaluation", "impact-evaluation", "Impact Evaluation and Analytics", "Impact analytics"],
    ["research-methods", "research-methods", "Advanced Research Methods", "Doctoral methodology support"],
  ];
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [slug, token, label, value] of offers) {
      await visit(page, `services/${slug}/`);
      await page.locator(`main a[href*="?service=${token}"]`).first().click();
      await page.waitForURL(route(`contact/?service=${token}`));
      await page.locator("#enquiry-context").waitFor({ state: "visible" });
      assert.equal(await page.locator("#enquiry-service").innerText(), label);
      const form = page.locator("#gcContactForm");
      assert.equal(await form.locator('[name="service_interest"]').inputValue(), label);
      assert.equal(await form.locator('[name="_subject"]').inputValue(), `New ${label} enquiry — gurjas.org`);
      assert.equal(await form.locator('[name="type"]').inputValue(), value);
      if (token === "research-methods") {
        assert.equal(await form.locator("#cf-type option:checked").textContent(), "Research methods support");
      }
      assert.equal(await form.evaluate((node) => node.checkValidity()), false, "Required fields remain enforced");
    }
    for (const path of ["contact/", "contact/?service=not-a-service"]) {
      await visit(page, path);
      assert.equal(await page.locator("#enquiry-context").isVisible(), false);
      assert.equal(await page.locator('[name="service_interest"]').inputValue(), "");
      assert.equal(await page.locator("#cf-type").inputValue(), "");
    }
  }

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await visit(page, "research/");
    await page.locator('main a[href="/publications/"]').first().click();
    await page.waitForURL(route("publications/"));
    for (const doi of ["10.1016/j.techfore.2025.124369", "10.1016/j.techfore.2025.124463"]) {
      assert.ok(await page.locator(`main a[href="https://doi.org/${doi}"]`).count(),
        "The original publication and its correction have separate DOI links");
    }
    await page.getByRole("link", { name: /^Full profile/ }).click();
    await page.waitForURL(route("people/jaskirat-singh/"));
    assert.ok(await page.getByRole("heading", { name: "Dr. Jaskirat Singh", exact: true }).isVisible());
    await page.getByRole("link", { name: "View publications", exact: true }).click();
    await page.waitForURL(route("publications/"));

    await visit(page, "library/");
    await page.locator('main a[href="/knowledge/library/doi-record-verification/"]').click();
    await page.waitForURL(route("knowledge/library/doi-record-verification/"));
    await page.getByRole("link", { name: "Open the checker", exact: true }).click();
    await page.waitForURL(route("tools/reference-integrity-checker/"));
    assert.ok(await page.locator("main h1").isVisible());
  }

  const checker = "tools/predatory-journal-checker/";
  for (const suffix of ["#q=Malformed%2", "#q=Journal%20Fixture"]) {
    const errors = [];
    const record = (error) => errors.push(error.message);
    page.on("pageerror", record);
    await page.goto("about:blank"); // Each shared link must be tested as a fresh visit.
    await visit(page, checker + suffix);
    assert.deepEqual(errors, [], "Shared-link parsing must not cause browser errors");
    page.off("pageerror", record);
    assert.equal(lookups, 0, "Opening a shared link must not contact OpenAlex");
  }
  assert.equal(await page.locator("#jn").inputValue(), "Journal Fixture");
  const lookup = page.waitForRequest("https://api.openalex.org/sources?**");
  await page.locator("#go").click();
  await lookup;
  assert.equal(lookups, 1, "Search is still available after explicit action");
  await context.close();

  const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
  const staticPage = await noScript.newPage();
  await visit(staticPage, "people/");
  const staticNav = staticPage.getByRole("navigation", { name: "Primary", exact: true });
  const approvedDestinations = ["Research", "Tools", "Library", "About", "Contact"];
  const primaryLinks = staticNav.getByRole("link");
  assert.deepEqual((await primaryLinks.allTextContents()).map((label) => label.trim()), approvedDestinations,
    "The five reviewed destinations remain available without JavaScript");
  for (const label of approvedDestinations) {
    assert.ok(await staticNav.getByRole("link", { name: label, exact: true }).isVisible(),
      `${label} must be visible without JavaScript`);
  }
  await staticNav.getByRole("link", { name: "Tools", exact: true }).click();
  assert.equal(staticPage.url(), route("tools/"));
  await staticPage.getByRole("link", { name: "Find a tool", exact: true }).click();
  assert.equal(staticPage.url(), route("tools/#tool-list-title"));
  await staticPage.getByRole("link", { name: "Browse the full task map", exact: true }).click();
  assert.equal(staticPage.url(), route("tools/#research-tool-map-access"));
  const mapAccess = staticPage.locator("#research-tool-map-access");
  assert.ok(await mapAccess.isVisible(), "The tool-map disclosure is reachable without JavaScript");
  // A tap in the description must hit the one real link, not a separate button.
  const toolRows = staticPage.locator(".tool-group .card[data-mode]");
  assert.equal(await toolRows.count(), 21);
  const allRowsTappable = await toolRows.evaluateAll((rows) => rows.every((row) => {
    const link = row.querySelector("h3 > a");
    const description = row.querySelector("p");
    if (!link || !description || row.querySelectorAll("a, button, [tabindex]").length !== 1) return false;
    const top = scrollY + description.getBoundingClientRect().top - 180;
    scrollTo({ top, behavior: "instant" });
    const rect = description.getBoundingClientRect();
    const arrow = getComputedStyle(row, "::after").content;
    return (arrow === "none" || arrow === "normal")
      && document.elementFromPoint(rect.left + rect.width / 2, rect.top + 12) === link;
  }));
  assert.ok(allRowsTappable, "All 21 rows open via their description, with no floating arrow or extra tab stop");
  const toolMap = staticPage.locator("#research-tool-map");
  assert.equal(await toolMap.isVisible(), false, "The map stays compact by default");
  await mapAccess.click();
  assert.ok(await toolMap.isVisible(), "The map opens using its native disclosure");
  for (const summary of await toolMap.locator("summary").all()) await summary.click();
  const toolLinks = toolMap.locator(".gwt-branch li a");
  assert.equal(await toolLinks.count(), 18, "All eighteen tool-map links are present without JavaScript");
  assert.equal(new Set(await toolLinks.evaluateAll((links) => links.map((link) => link.href))).size, 18,
    "Every map entry leads to a different tool");
  const sample = toolMap.getByRole("link", { name: /Survey Sample Size & Power Explorer/ });
  assert.ok(await sample.isVisible(), "Tool map entries become visible when their branch opens");
  const privacy = staticPage.locator(".tool-hub-privacy");
  await privacy.locator("summary").click();
  assert.match(await privacy.locator("p").innerText(), /only when you press their action button/);

  await noScript.close();
} finally {
  await browser.close();
}

console.log("Release usability passed: narrow routes, short mobile menu, no-JavaScript navigation, and explicit journal lookup.");
