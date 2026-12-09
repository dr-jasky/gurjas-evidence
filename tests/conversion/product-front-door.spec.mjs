import assert from 'node:assert/strict';
import fs from 'node:fs';

const contract = JSON.parse(fs.readFileSync('data/product-front-door.json', 'utf8'));
const proof = JSON.parse(fs.readFileSync('data/home-proof-system.json', 'utf8'));
const taxonomy = JSON.parse(fs.readFileSync('data/knowledge-taxonomy.json', 'utf8'));
const site = JSON.parse(fs.readFileSync('site/data/site.json', 'utf8'));
const html = fs.readFileSync('_site/index.html', 'utf8');
const toolsHub = fs.readFileSync('_site/tools/index.html', 'utf8');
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

const hero = html.match(/<section class="ih-hero"[\s\S]*?<\/section>/)?.[0] || '';
assert.ok(hero.includes('Policy meets <em>proof.</em>'), 'hero must preserve the policy-meets-proof proposition');
assert.ok(hero.includes('href="#intake"') && hero.includes('href="tools/"'), 'hero must expose its two principal actions');
const [heroActions, evidenceNotes = ''] = hero.split('<div class="ih-highlights"');
assert.deepEqual([...heroActions.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]),
  ['#intake', 'tools/'], 'the hero retains only its two principal actions');
assert.deepEqual([...evidenceNotes.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]), [
  'insights/phd-publication-requirement-india-2026/',
  'research/field-notes/',
  'insights/verify-a-journal-2026/',
], 'Evidence Notes can link only to the three reviewed editorial destinations');
assert.ok(!html.includes('class="ih-glance"'), 'Evidence Notes replaces the previous homepage shortcut strip');
assert.ok(!/<form|researchid\.co|scholar\.google/.test(hero));

const toolkit = html.match(/<section[^>]+id="toolkit"[\s\S]*?<\/section>/)?.[0] || '';
const featured = ['predatory-journal-checker', 'naac-readiness-scorecard', 'reference-integrity-checker'];
assert.equal((toolkit.match(/<article>/g) || []).length, featured.length, 'only three tools are promoted on Home');
for (const slug of featured) {
  assert.ok(toolkit.includes(`href="tools/${slug}/"`), `featured tool ${slug} links to its canonical route`);
}
assert.ok(toolkit.includes('href="tools/"') && toolkit.includes('data-fact="toolCount">18<'), 'full hub is linked with governed count');
for (const tool of contract.tools) {
  assert.ok(toolsHub.includes(`href="/${tool.path}"`) || toolsHub.includes(`href="../${tool.path}"`), `${tool.id} remains actionable in the Tools hub`);
}
for (const slug of ['research-design-selector', 'journal-evaluation-workflow', 'evidence-pathway-navigator']) {
  assert.ok(toolsHub.includes(`href="../tools/${slug}/"`), `Tools hub retains beta workflow ${slug}`);
}
assert.ok(html.includes('href="knowledge/"'), 'homepage routes to the governed Research Library');
for (const pillar of contract.library.activePillars) {
  assert.ok(
    knowledgeHtml.includes(`href="${pillar.path.replace(/^knowledge\//, '')}"`),
    `Research Library must link active pillar ${pillar.path}`,
  );
}
assert.ok(!toolkit.includes('href="library/"'), 'homepage toolkit must not create a duplicate library architecture');
assert.ok(!html.includes('aria-labelledby="h-tools"'), 'the lower duplicate legacy tool section must remain absent');
assert.ok(html.indexOf('id="pathways"') < html.indexOf('id="proof-ledger"') && html.indexOf('id="proof-ledger"') < html.indexOf('id="toolkit"'), 'institutional pathways and open proof must precede tools');

const primaryNav = html.match(/<nav id="nav" class="site-nav" aria-label="Primary">\s*(<ul>[\s\S]*?<\/ul>)/)?.[1] || '';
assert.ok(primaryNav, 'homepage must expose one deterministic primary-navigation list');
assert.equal((primaryNav.match(/<li>/g) || []).length, 5, 'homepage navigation must contain exactly five clean top-level destinations');
for (const [path, label] of [
  ['about/', 'About'],
  ['research/', 'Research'],
  ['tools/', 'Tools'],
  ['library/', 'Library'],
  ['contact/', 'Contact'],
]) {
  assert.ok(primaryNav.includes(`href="${path}"`), `${label} must remain directly available in the homepage navigation`);
}
assert.ok(!primaryNav.includes('Our Work'), 'homepage navigation must remove the crowded Our Work dropdown');
assert.ok(!primaryNav.includes('Find your route'), 'homepage navigation list must not include the route-finder label');
assert.ok(!primaryNav.includes('Research Library'), 'homepage navigation must use the concise Library label');
assert.equal((html.match(/data-site-guide/g) || []).length, 1, 'homepage must preserve exactly one governed route helper');
assert.ok(html.includes('class="nav-guide nav-guide--compact"'), 'route helper must render as a separate compact utility');
assert.ok(html.indexOf('</ul>') < html.indexOf('nav-guide--compact'), 'compact route helper must sit outside the five-link navigation list');

assert.equal(proof.version, 1, 'homepage proof system must expose its governed version');
assert.equal(proof.status, 'pilot', 'proof-system refinement must remain explicitly classified as a pilot');
assert.equal(proof.signals.length, 4, 'compact proof band must preserve four registered signals');
assert.equal(new Set(proof.signals.map((signal) => signal.id)).size, 4, 'proof signal IDs must be unique');

const proofLedgerMatch = html.match(/<section[^>]+id="proof-ledger"[\s\S]*?<\/section>/);
assert.ok(proofLedgerMatch, 'generated homepage must contain the #proof-ledger vault');
const proofLedger = proofLedgerMatch[0];
for (const doi of ['10.5281/zenodo.20932393', '10.5281/zenodo.20860992']) {
  assert.ok(proofLedger.includes(`https://doi.org/${doi}"`) && proofLedger.includes(`: ${doi}</a>`), `${doi} has a matching full public label and link`);
}
assert.ok(proofLedger.includes('href="evidence/"'), 'homepage links to the governed Proof Ledger');
assert.ok(!/data-fact="metrics\./.test(proofLedger), 'personal academic metrics do not lead the institutional proof');

assert.ok(html.includes(`style.css?v=${site.assetVersion}`), 'homepage must load the shared versioned stylesheet');
assert.ok(html.includes('assets/site-nav-compact.css?v=1'), 'homepage must load the shared compact route-utility stylesheet');
assert.ok(html.includes(`script.js?v=${site.assetVersion}`), 'homepage must load the shared progressive enhancement script');
assert.ok(!html.includes('assets/capability-metrics.css?v=1'), 'generated homepage must not load the superseded capability-card stylesheet');

for (const claim of contract.prohibitedClaims) {
  assert.ok(!html.toLowerCase().includes(claim.toLowerCase()), `homepage must exclude unsupported claim: ${claim}`);
}
assert.ok(!/₹499|pro subscription|five uses per day|5 uses\/day|create an account/i.test(hero + toolkit), 'toolkit must not introduce unvalidated monetisation or account gates');

console.log('Homepage front-door, compact navigation, featured tools, full hub and proof ledger checks passed.');
