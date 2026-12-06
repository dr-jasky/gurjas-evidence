// Run after build with: node tests/visual/edition-style-contract.mjs
// The browser serves only the built files; no third-party lookup is performed.
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { webkit, devices } from 'playwright';

const root = resolve(process.env.EDITION_AUDIT_DIR || '_site');
const origin = 'http://gurjas-style.test';
const files = readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html'));
assert.ok(files.length >= 82, 'Audit the full generated site, not a subset');

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json',
};
const boxes = [
  '.card:not([style*="background"],.tool-status-badge)', '.form-card', '.reach-card',
  '.person', '.gj-tool-card', '.library-card', '.library-side-panel', '.side-panel',
  '.offer-panel', '.flow-step', '.gj-checklist-card', '.tool-evidence-loop__card',
  '.decision-tool__next-card', '.experience-pattern-card', '.experience-flow-card',
  '.tool-standard-panel__card', '.contextual-knowledge__card', '.product-front-door__card',
  '.pillar-card:not(.pillar-card--planned)', '.library-boundary', '.library-worked-example',
  '.library-direct-answer', '.spec-record.trail',
].join(',');

const browser = await webkit.launch();
try {
  for (const width of [390, 1280]) {
    const queue = [...files];
    let checked = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      const context = await browser.newContext(width < 768 ? {
        ...devices['iPhone 13'], viewport: { width, height: 844 },
        deviceScaleFactor: 1, reducedMotion: 'reduce',
      } : { viewport: { width, height: 920 }, reducedMotion: 'reduce' });
      await context.addInitScript(() => localStorage.setItem('gurjas.analyticsConsent.v1', 'denied'));
      await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        const routePath = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
        const file = resolve(root, '.' + routePath);
        if (!file.startsWith(root + '/') || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file, contentType: types[extname(file)] });
      });
      try {
        const page = await context.newPage();
        while (queue.length) {
          const file = queue.shift();
          const response = await page.goto(origin + '/' + file.replace(/index.html$/, ''), { waitUntil: 'domcontentloaded' });
          assert.equal(response.status(), 200, file);
          await page.evaluate(() => document.fonts.ready);
          const report = await page.evaluate(({ boxes, width }) => {
            const issues = [];
            const main = document.querySelector('main');
            const title = main?.querySelector('h1');
            const measure = (node, key, expected) => {
              const actual = getComputedStyle(node)[key];
              if (typeof expected === 'number' ? Math.abs(parseFloat(actual) - expected) > .05 : !actual.includes(expected)) {
                issues.push({ node: node.className || node.tagName, key, expected, actual });
              }
            };
            if (!title) issues.push('missing title');
            if (!document.querySelector('link[href*="assets/edition-consistency.css"]')) issues.push('missing edition asset');
            if (title && title.id !== 'hero-heading') {
              measure(title, 'fontFamily', 'Gurjas Fraunces');
              measure(title, 'fontSize', width === 390 ? 34.56 : 56);
              measure(title, 'fontWeight', '450');
            }
            const isRendered = el => !!el.getClientRects().length;
            for (const h of main?.querySelectorAll('h2,h3,h4') || []) {
              if (!isRendered(h)) continue;
              const cardHeading = h.closest(boxes) !== null;
              const expected = cardHeading ? (width === 390 ? 19.68 : 20.96) :
                h.tagName === 'H2' ? (width === 390 ? 27.52 : 34.4) :
                (width === 390 ? 20.96 : 21.92);
              measure(h, 'fontFamily', 'Gurjas Fraunces');
              measure(h, 'fontSize', expected);
            }
            for (const text of main?.querySelectorAll('.lede,.gj-section-lead,.hero-lead,.experience-hero-copy') || []) {
              if (!isRendered(text)) continue;
              measure(text, 'fontFamily', 'Gurjas Archivo');
              measure(text, 'fontSize', width === 390 ? 17 : 18);
            }
            for (const action of main?.querySelectorAll('.btn,.gj-btn-gold,.gj-btn-obsidian,.gj-btn-paper-outline,.gj-btn-dark-outline,.library-cta,.library-action,.offer-primary') || []) {
              if (!isRendered(action)) continue;
              measure(action, 'fontFamily', 'Gurjas Archivo');
              measure(action, 'fontSize', 14);
            }
            for (const el of main?.querySelectorAll(boxes) || []) {
              if (!el.getClientRects().length) continue;
              measure(el, 'backgroundColor', 'rgb(255, 255, 255)');
              measure(el, 'borderRadius', 6);
              measure(el, 'paddingInlineStart', width === 390 ? 18 : 24);
              measure(el, 'boxShadow', 'none');
            }
            if (document.documentElement.scrollWidth > innerWidth) issues.push('page-level horizontal overflow');
            return issues;
          }, { boxes, width });
          assert.deepEqual(report, [], `${file} at ${width}px`);
          checked++;
        }
      } finally { await context.close(); }
    }));
    assert.equal(checked, files.length);
    console.log(`${checked} routes at ${width}px passed the edition role contract`);
  }
} finally { await browser.close(); }
