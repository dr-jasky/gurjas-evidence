// Stage 1 paired evidence. This does not replace baselines or approve differences.
// Serve exact baseline/candidate builds separately. Optional FONT_FIXTURE_DIR is
// a local cache of the existing Google CSS (google.css) and its original fonts.
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const out = process.env.PILOT_OUTPUT || 'visual-review/design-system-pilot';
const roots = {before: process.env.BASELINE_URL || 'http://127.0.0.1:3001/', after: process.env.CANDIDATE_URL || 'http://127.0.0.1:3000/'};
const routes = [['home',''],['tools','tools/'],['sem','tools/sem-sample-size-calculator/']];
mkdirSync(out,{recursive:true});
const report = {head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(), roots, browser:null, fonts:process.env.FONT_FIXTURE_DIR || 'live Google Fonts', captures:[], overflow:[], behavior:{}, axe:[], keyboard:[], noJS:[]};
report.releases = {};
for (const [phase,root] of Object.entries(roots)) report.releases[phase] = await (await fetch(new URL('release.json',root))).json();
assert.equal(report.releases.before.sourceCommit, '6d347ee9ad04c6dfdc1555e3c5163bac8c347027');
assert.equal(report.releases.after.sourceCommit, report.head, 'Rebuild the candidate from the exact current HEAD before capturing');
const browser = await chromium.launch({headless:true});
report.browser = browser.version();
async function context(width, js=true) {
 const c=await browser.newContext({viewport:{width,height:width===1440?1000:844},javaScriptEnabled:js,reducedMotion:'reduce',locale:'en-IN',timezoneId:'Asia/Kolkata',colorScheme:'light'});
 await c.addInitScript(()=>{localStorage.setItem('gurjas.analyticsConsent.v1','denied'); window.__clipboard=''; Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.__clipboard=text}});window.__prints=0;window.print=()=>window.__prints++;});
 await c.route('**/*', async r=>{
  const u=new URL(r.request().url());
  if(Object.values(roots).some(root=>new URL(root).origin===u.origin)) return r.continue();
  if(process.env.FONT_FIXTURE_DIR && /fonts.googleapis.com/.test(u.hostname)) return r.fulfill({contentType:'text/css',body:readFileSync(path.join(process.env.FONT_FIXTURE_DIR,'google.css'))});
  if(process.env.FONT_FIXTURE_DIR && /fonts.gstatic.com/.test(u.hostname)) return r.fulfill({contentType:'font/ttf',body:readFileSync(path.join(process.env.FONT_FIXTURE_DIR,path.basename(u.pathname)))});
  if(!process.env.FONT_FIXTURE_DIR && /fonts\.(googleapis|gstatic).com/.test(u.hostname)) return r.continue();
  return r.abort();
 });
 return c;
}
async function visit(p,root,route,stabilize=true) {
 assert.equal((await p.goto(new URL(route,root).href,{waitUntil:'networkidle'})).status(),200);
 await p.evaluate(()=>document.fonts.ready);
 if(stabilize) await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}.rv{opacity:1!important;transform:none!important}#gurjas-consent{display:none!important}'});
}
async function shot(p,key,fullPage=true) {
 const file=key+'.png';await p.screenshot({path:path.join(out,file),fullPage}); report.captures.push(file);
}
async function overflow(p,phase,name,width,state) {
 const v=await p.evaluate(()=>({client:document.documentElement.clientWidth,scroll:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)}));
 report.overflow.push({phase,name,width,state,px:v.scroll-v.client});assert.ok(v.scroll-v.client<=1,`${phase} ${name} ${width} ${state} overflow`);
}
async function audit(p,phase,name,width,state) {
 await p.addScriptTag({content:axe});
 const a=await p.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}}));
 report.axe.push({phase,name,width,state,violations:a.violations,incomplete:a.incomplete});
 assert.equal(a.violations.filter(v=>['serious','critical'].includes(v.impact)).length,0);
}
async function result(p) {
 await p.locator('#calc').click();await p.locator('#out').waitFor({state:'visible'});
 return p.locator('#out').innerText();
}
try {
 for(const [phase,root] of Object.entries(roots)) {
  console.log('Capturing',phase);
  report.behavior[phase]={};
  for(const width of [320,390,768,1024,1440]) {
   const c=await context(width);const p=await c.newPage();
   for(const [name,route] of routes) {
    console.log(phase,name,width);
    await visit(p,root,route);await overflow(p,phase,name,width,'initial');
    if([390,1440].includes(width)) {
     await shot(p,`${name}-${width}-initial-${phase}`);
     await audit(p,phase,name,width,'initial');
    }
    if(name==='sem') {
     if([390,1440].includes(width)) {
      await p.locator('#k').fill('0');await p.locator('#j').fill('1');await p.locator('#k').focus();await p.keyboard.press('Tab');
      assert.equal(await p.locator('#k').evaluate(e=>e.validity.rangeUnderflow),true);
      await p.locator('#k').scrollIntoViewIfNeeded();await shot(p,`sem-${width}-invalid-${phase}`,false);
      await audit(p,phase,name,width,'invalid');
      const coerced=await result(p);
      report.behavior[phase][`invalid-${width}`]=coerced;
      await p.locator('#k').fill('5');await p.locator('#j').fill('20');
     }
     const text=await result(p);await overflow(p,phase,name,width,'result');
     assert.match(text,/N ≥ 85/);assert.match(text,/N ≥ 100/);assert.match(text,/N ≥ 550/);
     if([390,1440].includes(width)) {
      report.behavior[phase][`result-${width}`]=text;
      await shot(p,`sem-${width}-result-${phase}`);
      await p.locator('#out').scrollIntoViewIfNeeded();await shot(p,`sem-${width}-result-detail-${phase}`,false);
      await audit(p,phase,name,width,'result');
      await p.locator('#copy').click();assert.equal(await p.locator('#copied').innerText(),'Copied.');
      report.behavior[phase][`clipboard-${width}`]=await p.evaluate(()=>window.__clipboard);
      await p.locator('#print-sem').click();assert.equal(await p.evaluate(()=>window.__prints),1);
      await p.pdf({path:path.join(out,`sem-${width}-print-${phase}.pdf`),printBackground:true});
     }
    }
   }
   await c.close();
  }
  // Mobile keyboard navigation, actual Tab/Enter/Escape, no focus() shortcut.
  const c=await context(390);const p=await c.newPage();
  for(const [name,route] of routes) {
   await visit(p,root,route);await p.keyboard.press('Tab');
   assert.equal(await p.evaluate(()=>document.activeElement.className),'skip');
   await shot(p,`${name}-390-skip-focus-${phase}`,false);
   await p.keyboard.press('Tab');await p.keyboard.press('Tab');
   assert.equal(await p.evaluate(()=>document.activeElement.className),'nav-btn');
   await p.keyboard.press('Enter');assert.equal(await p.locator('.nav-btn').getAttribute('aria-expanded'),'true');
   await p.keyboard.press('Tab');await shot(p,`${name}-390-menu-focus-${phase}`,false);
   await p.keyboard.press('Escape');assert.equal(await p.locator('.nav-btn').getAttribute('aria-expanded'),'false');
   assert.equal(await p.evaluate(()=>document.activeElement.className),'nav-btn');
   await p.keyboard.press('Tab');
   // Continue to the first relevant page control with keyboard only.
   const target=name==='sem'?'k':name==='tools'?'tool-filter-q':'gj-hero-tool-query';
   for(let i=0;i<40 && await p.evaluate(()=>document.activeElement.id)!==target;i++) await p.keyboard.press('Tab');
   const focus=await p.evaluate(()=>({id:document.activeElement.id,outline:getComputedStyle(document.activeElement).outlineStyle}));
   assert.equal(focus.id,target);assert.equal(focus.outline,'solid');
   await shot(p,`${name}-390-control-focus-${phase}`,false);report.keyboard.push({phase,name,...focus});
   if(name==='sem') {
    for(let i=0;i<5;i++)await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'calc');
    await shot(p,`sem-390-calculate-focus-${phase}`,false);
    await p.keyboard.press('Enter');assert.equal(await p.locator('#out').getAttribute('hidden'),null);
   }
  }
  // Real filtering and privacy: URLs remain local and API requests are absent.
  await visit(p,root,'tools/');const url=p.url();await p.locator('#tool-filter-q').fill('PRISMA');
  const visible=await p.locator('.tool-group .card:visible').count();assert.equal(visible,1);assert.equal(p.url(),url);report.behavior[phase].filterCount=visible;
  await c.close();
  const n=await context(390,false);const q=await n.newPage();
  for(const [name,route] of routes) {
   await visit(q,root,route,false);
   const links=q.getByRole('navigation',{name:'Primary',exact:true}).getByRole('link');assert.equal(await links.count(),6);
   for(const l of await links.all())assert.equal(await l.isVisible(),true);
   report.noJS.push({phase,name,visiblePrimaryLinks:6});
  }
  await q.goto(new URL('tools/',root).href);await q.getByRole('link',{name:'Browse the tools'}).click();
  assert.ok(q.url().endsWith('#tool-list-title'));await q.locator('.tool-hub-privacy summary').click();
  assert.match(await q.locator('.tool-hub-privacy p').innerText(),/only when you press their action button/);await n.close();
 }
 assert.deepEqual(report.behavior.before,report.behavior.after,'Calculator results, invalid coercion, clipboard and directory filtering must match');
} finally {
 await browser.close();writeFileSync(path.join(out,'pilot-results.json'),JSON.stringify(report,null,2)+'\n');
}
const rows=report.captures.filter(f=>f.endsWith('-before.png')).map(b=>({before:b,after:b.replace(/-before.png$/,'-after.png')}));
writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><title>Gurjas Stage 1 paired review</title><style>body{font:16px system-ui;margin:24px;background:#f4f0e6;color:#06264e}section{margin-bottom:48px}div{display:grid;grid-template-columns:1fr 1fr;gap:16px}img{width:100%;border:1px solid #c8bfa9}figure{margin:0}figcaption{margin:10px 0}a{color:inherit}</style><h1>Stage 1 paired evidence</h1><p>Head: ${report.head}. Before: exact reviewed baseline build. Same Chromium ${report.browser}, fonts, reduced motion, consent denied; animation/reveals stabilized. Full-page images unless state/focus detail.</p>${rows.map(r=>`<section><h2>${r.before.replace('-before.png','')}</h2><div>${['before','after'].map(s=>`<figure><figcaption>${s}</figcaption><a href="${r[s]}"><img loading="lazy" src="${r[s]}" alt="${r[s]}"></a></figure>`).join('')}</div></section>`).join('')}</html>`);
console.log(`Pilot passed: ${report.overflow.length} overflow checks, ${report.axe.length} axe states, ${report.captures.length} paired captures; identical behavior.`);
