import assert from 'node:assert/strict';
import fs from 'node:fs';

const contract = JSON.parse(fs.readFileSync('data/product-front-door.json', 'utf8'));
const proof = JSON.parse(fs.readFileSync('data/home-proof-system.json', 'utf8'));
const taxonomy = JSON.parse(fs.readFileSync('data/knowledge-taxonomy.json', 'utf8'));
const site = JSON.parse(fs.readFileSync('site/data/site.json', 'utf8'));
const html = fs.readFileSync('_site/index.html', 'utf8');
const knowledgeHtml = fs.readFileSync('_site/knowledge/index.html', 'utf8');

assert.equal(contract.version, 1, 'product front door must expose its governed version');
assert.equal(contract.status, 'pilot', 'front-door launch must remain explicitly classified as a pilot');
assert.equal(contract.tools.length, 18, 'front door must expose all eighteen governed public tools');
assert.equal(new Set(contract.tools.map((tool) => tool.id)).size, 18, 'tool IDs must be unique');
assert.equal(new Set(contract.tools.map((tool) => tool.path)).size, 18, 'tool paths must be unique');

for (const tool of contract.tools) {
  assert.ok(tool.id && tool.label && tool.category && tool.description && tool.path, `${tool.id || 'tool'} must be fully described`);
  assert.ok(Array.isArray(tool.keywords) && tool.keywords.length >= 3, `${tool.id} requires useful task-search vocabulary`);
  assert.match(tool.path, /^tools\/[a-z0-9-]+\/$/, `${tool.id} must retain its canonical task route`);
  assert.ok(fs.existsSync(`${tool.path}index.html`), `${tool.id} canonical page must exist`);
}

const activePillars = taxonomy.pillars.filter((pillar) => pillar.status === 'active');
assert.equal(activePillars.length, 2, 'knowledge taxonomy must retain two active launch pillars');
assert.equal(contract.library.path, 'knowledge/', 'Research Library must reuse the governed knowledge route');
assert.equal(contract.library.publicLabel, 'Research Library', 'knowledge system must have the approved public label');
assert.deepEqual(
  new Set(contract.library.activePillars.map((pillar) => pillar.path)),
  new Set(activePillars.map((pillar) => pillar.hub)),
  'front door must link the exact active knowledge pillars',
);

assert.ok(html.includes('<main id="main" class="home-main">'), 'generated homepage must expose the unified home-main landmark');

const heroMatch = html.match(/<section class="gj-hero"[\s\S]*?<\/section>/);
assert.ok(heroMatch, 'generated homepage must contain the opening gj-hero section');
const hero = heroMatch[0];
assert.ok(hero.includes('Policy meets <em>proof.</em>'), 'hero must preserve the policy-meets-proof proposition');
assert.ok(hero.includes('data-fact="toolCount">18<'), 'hero eyebrow must expose the governed eighteen-tool count');
assert.ok(hero.includes('id="gj-precheck-form"'), 'hero instrument card must expose the instant journal pre-check form');
assert.ok(hero.includes('https://researchid.co/jasky786'), 'hero verification strip must include ResearchID');

const toolkitMatch = html.match(/<section[^>]+id="toolkit"[\s\S]*?<\/section>/);
assert.ok(toolkitMatch, 'generated homepage must contain the #toolkit section');
const toolkit = toolkitMatch[0];
assert.ok(toolkit.includes('Eighteen governed tools. No detour.'), 'toolkit section must carry the governed heading');
assert.ok(toolkit.includes('id="gj-tool-search"'), 'toolkit must expose a progressively enhanced task search');
assert.ok(toolkit.includes('id="gj-tool-status" role="status" aria-live="polite"'), 'task-search count must be announced accessibly');
assert.equal((toolkit.match(/class="gj-tool-card"/g) || []).length, 18, 'all eighteen tool cards must be rendered in the homepage toolkit grid');

const decodeAmp = (text) => text.replaceAll('&amp;', '&').replace(/\band\b/gi, '&').toLowerCase();
for (const tool of contract.tools) {
  assert.ok(toolkit.includes(`href="${tool.path}"`), `${tool.id} must be directly actionable from the homepage toolkit`);
  assert.ok(
    decodeAmp(toolkit).includes(decodeAmp(tool.label)),
    `${tool.id} must expose its task-oriented public label`,
  );
}

for (const workflowRoute of [
  'tools/research-design-selector/',
  'tools/journal-evaluation-workflow/',
  'tools/evidence-pathway-navigator/',
]) {
  assert.ok(toolkit.includes(`href="${workflowRoute}"`), `workflows dock must link ${workflowRoute}`);
}

assert.ok(html.includes('href="knowledge/"'), 'homepage must route to the existing Research Library');
for (const pillar of contract.library.activePillars) {
  assert.ok(
    knowledgeHtml.includes(`href="${pillar.path.replace(/^knowledge\//, '')}"`),
    `Research Library must link active pillar ${pillar.path}`,
  );
}
assert.ok(!toolkit.includes('href="library/"'), 'homepage toolkit must not create a duplicate library architecture');
assert.ok(!html.includes('aria-labelledby="h-tools"'), 'the lower duplicate legacy tool section must remain absent');
assert.ok(html.indexOf('id="toolkit"') < html.indexOf('id="proof-ledger"'), 'tools must appear before personal academic proof records');

const primaryNav = html.match(/<nav id="nav" class="site-nav" aria-label="Primary">\s*(<ul>[\s\S]*?<\/ul>)/)?.[1] || '';
assert.ok(primaryNav, 'homepage must expose one deterministic primary-navigation list');
assert.equal((primaryNav.match(/<li>/g) || []).length, 6, 'homepage navigation must contain exactly six clean top-level destinations');
for (const [path, label] of [
  ['about/', 'About'],
  ['services/', 'Services'],
  ['tools/', 'Tools'],
  ['knowledge/', 'Library'],
  ['insights/', 'Insights'],
  ['contact/', 'Contact'],
]) {
  assert.ok(primaryNav.includes(`href="${path}"`), `${label} must remain directly available in the homepage navigation`);
}
assert.ok(!primaryNav.includes('Our Work'), 'homepage navigation must remove the crowded Our Work dropdown');
assert.ok(!primaryNav.includes('Find your route'), 'homepage navigation list must not include the route-finder label');
assert.ok(!primaryNav.includes('Research Library'), 'homepage navigation must use the concise Library label');
assert.equal((html.match(/data-site-guide/g) || []).length, 1, 'homepage must preserve exactly one governed route helper');
assert.ok(html.includes('class="nav-guide nav-guide--compact"'), 'route helper must render as a separate compact utility');
assert.ok(html.indexOf('</ul>') < html.indexOf('nav-guide--compact'), 'compact route helper must sit outside the six-link navigation list');

assert.equal(proof.version, 1, 'homepage proof system must expose its governed version');
assert.equal(proof.status, 'pilot', 'proof-system refinement must remain explicitly classified as a pilot');
assert.equal(proof.signals.length, 4, 'compact proof band must preserve four registered signals');
assert.equal(new Set(proof.signals.map((signal) => signal.id)).size, 4, 'proof signal IDs must be unique');

const proofLedgerMatch = html.match(/<section[^>]+id="proof-ledger"[\s\S]*?<\/section>/);
assert.ok(proofLedgerMatch, 'generated homepage must contain the #proof-ledger vault');
const proofLedger = proofLedgerMatch[0];
assert.ok((proofLedger.match(/class="gj-kpi-cell"/g) || []).length === 6, 'proof ledger must display six verified academic KPI cells');
assert.ok(proofLedger.includes('https://doi.org/10.5281/zenodo.20932393'), 'proof ledger must link Global Findex DOI deposit');
assert.ok(proofLedger.includes('https://doi.org/10.5281/zenodo.20860992'), 'proof ledger must link AUCR India DOI deposit');
assert.ok(proofLedger.includes('<details class="gj-audit-drawer">'), 'attribution boundary disclosure must use a native expandable drawer');
assert.ok(!proofLedger.includes('<details class="gj-audit-drawer" open'), 'attribution drawer must remain collapsed by default');
assert.ok(proofLedger.includes('Pro Bono Chief Consultant'), 'proof attribution must state Pro Bono Chief Consultant');
assert.ok(proofLedger.includes('href="people/#jaskirat-singh"'), 'proof attribution must link to Dr. Jaskirat Singh profile');
assert.ok(proofLedger.includes('href="evidence/#claims"'), 'proof attribution must link to Proof Ledger claims');
assert.ok(proofLedger.includes('not Gurjas organisational client volume or performance metrics'), 'expanded attribution must separate personal metrics from Gurjas performance');

assert.ok(html.includes(`style.css?v=${site.assetVersion}`), 'homepage must load the shared versioned stylesheet');
assert.ok(html.includes('assets/site-nav-compact.css?v=1'), 'homepage must load the shared compact route-utility stylesheet');
assert.ok(html.includes(`script.js?v=${site.assetVersion}`), 'homepage must load the shared progressive enhancement script');
assert.ok(!html.includes('assets/capability-metrics.css?v=1'), 'generated homepage must not load the superseded capability-card stylesheet');

for (const claim of contract.prohibitedClaims) {
  assert.ok(!html.toLowerCase().includes(claim.toLowerCase()), `homepage must exclude unsupported claim: ${claim}`);
}
assert.ok(!/₹499|pro subscription|five uses per day|5 uses\/day|create an account/i.test(hero + toolkit), 'toolkit must not introduce unvalidated monetisation or account gates');

console.log('Homepage front-door, compact navigation, eighteen-tool console and proof ledger checks passed.');
