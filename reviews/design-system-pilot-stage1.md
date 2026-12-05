# Design system pilot — Stage 1 review contract

Scope: `/`, `/tools/`, `/tools/sem-sample-size-calculator/` only. Local branch `feat/design-system-pilot`. Remote main was checked with `git ls-remote origin refs/heads/main`: it matched the supplied reviewed baseline, `6d347ee9ad04c6dfdc1555e3c5163bac8c347027`. The clone was clean before branching. No unrelated work was present. Production, CI, thresholds, labels and recorded baselines are untouched. No deployment or push is part of this handoff.

## Audit: ownership and precedence

| Recipe | Sources and actual precedence | Assessment |
| --- | --- | --- |
| Rail | `style.css:59` `.wrap`; `.gj-container` at 1225; mobile shared gutters at 2967; calculator source hardcodes 880px and tool mobile CSS at 1173 uses 18px; Tools CSS additionally sets 20px | The 1160px outer rail and 880px working rail are intentional. The 18/20/28px viewport gutters drifted. Pilot uses 28px, then 20px through 680px, retaining the narrow work rail. |
| Surface rhythm | `style.css:478` inner-page band exceptions; `.gj-band-*` at 1232; `assets/tools-operating-system.css:123`; `assets/tool-standard-panel.css:3`; `assets/tool-evidence-loop.css:3` | Navy for orientation, paper/cream for reading and work is intentional. White inset content on navy is intentional, so focus cannot be inferred solely from an ancestor's colour. Existing section gradients remain as identity exceptions; the pilot adds none. |
| Display / editorial / UI | `style.css:129`, `:222`, `:1278`, `:1499`; calculator source `.lede` and `.prose`; Tools `.hero .lede` in `assets/tools-operating-system.css:53` | Fraunces display, Archivo UI/explanatory copy, Newsreader editorial prose and Spline Sans Mono metadata are retained. Large home hero, smaller directory hero and bounded calculator reading are editorial variants, not a reason to make every heading identical. |
| Metadata | `style.css:1280`, `:2071`; Tools `.card .num` in `assets/tools-operating-system.css:226`; shared generated tool workspace/result labels at `style.css:1105` and `:1153` | Same navigation/category/workspace role appeared at .62, .65, .67, .7 and .72rem with several tracking and weight values. Pilot converges these selected roles on .72rem with readable leading. Result numerals and compact source chips remain distinct roles. |
| Main / secondary action | `style.css:171`, `:493`, `:1128`, `:1329`; hover and focus rules have separate overrides | Drift: navy solid on paper, gold on navy, gradient gold for homepage, and differing padding/type/shadows/transform. Pilot gives main actions flat light gold with navy text on both surfaces. Secondary paper and secondary dark variants remain distinguishable. |
| Work versus content | Calculator `index.html:73–122`, `style.css:1102–1132`; `script.js:108–160` decorates all non-result `.card` nodes | Inline form styles lose to shared important rules. The editorial service CTA is incorrectly decorated as “Research workspace” by the shared enhancement. Pilot removes that generated visual label from prose, retains one genuine workspace and uses ruled result metrics/editorial CTA. No calculator logic is changed. |
| Directory cards | Homepage `.gj-tool-card` at `style.css:2017`; Tools card geometry in `assets/tools-operating-system.css:172` | Cards are useful for selectable tools. Homepage entries are intentionally denser and fully linked; directory entries retain their existing heading links. Pilot shares padding/radius and removes elevation. It does not turn other editorial blocks into cards or broaden clickable targets. |

The build matters: `scripts/build_site.py:80` applies registered tool disclosures, evidence loops and page composition after the core builder. It appends the Tools operating-system stylesheet after accessibility, interaction and compact-nav CSS. On this baseline the homepage has `class="home-main"`: `scripts/product_front_door.py:338` and `scripts/home_command_bridge.py:31` return early. The blue command-centre/front-door CSS files exist but **are not loaded by this homepage**. Treating those legacy recipes as the live reference would give the wrong audit. Source shell headers/footers are also not authoritative; `site/templates/` and `site/data/site.json` own them.

Generated pilot stylesheet order:

- Home: Google Fonts → `style.css` → accessibility → interaction polish → compact navigation.
- Tools: same shared order, plus contextual knowledge before shared overrides, then operating-system CSS last.
- SEM: shared order → tool-standard panel → tool-evidence loop.

The pilot lives at the end of `style.css`, with explicit `body.ds-pilot` selectors. Higher specificity is deliberate where a later Tools stylesheet owns the same recipe. Important declarations are limited to replacing existing important button-border, label and invalid-input rules. No root token or existing stylesheet recipe is rewritten.

## Minimum contract and implementation

- Opt-in marker on exactly three source bodies; no route-based JavaScript or detached theme.
- Outer rail 1160px; work rail 880px; gutters 28/20px. Existing multi-column and mobile stacking breakpoints remain owned by each layout.
- Existing semantic colours are aliased locally: paper reading, white working, cream inset, navy orientation, dark gold emphasis/rules and light gold main action.
- Existing font families are locally named by role. Display hierarchy and prose measure stay editorial; UI controls share Archivo .8rem/1.5, metadata selected above shares .72rem/1.5.
- Spacing steps .5/1/1.5/2/3rem; cards and workspace share 1.5rem padding and the existing 6px small radius. One-pixel borders separate surfaces; gold rules provide emphasis. The pilot does not replace the full existing spacing scale.
- Buttons at least 48px, filter buttons at least 44px, search fields at least 48px. Main action gold, secondary light/dark by context; hover, focus, active and disabled recipes included. No animation system or new gradient.
- Two-tone focus: 3px navy outline with gold outer backing, so a white control inside navy remains visible. Existing header/menu focus is retained.
- Calculator labels .9rem; native invalid state retains its constraints and gets a thicker dark red border after user interaction. Results become ruled metrics. Print restores removed inline boundary/spacing presentation.

Source changes: `style.css`, the three pilot `index.html` files. Reproducible capture/behavior harness: `tests/visual/design-system-pilot.mjs`. This review note is source-only and is excluded from the public build.

## Exceptions and limits

1. **Existing invalid submission behavior is preserved.** The calculator has a type=button action, no submission validation gate and no custom error message. With k=0, j=1 the fields report native range-underflow, but calculation still coerces them to k=1, j=2. Clearing values or exceeding maxima likewise lacks a complete error workflow. Captures show actual invalid inputs; they must not be described as a blocking validation error screen. This needs a separate functional task.
2. The generic `.tool-input-surface` decoration still exists globally. The pilot only removes its false workspace label in calculator editorial prose, without changing `script.js` or other tools.
3. Existing gradients, decorative hero graphics, long-form disclosure layouts and non-pilot card recipes remain. No global CSS consolidation is attempted in Stage 1.
4. Tools heading-link targets and fully linked home cards retain their current semantics. They are not silently made equivalent hit areas.
5. Source presentation inline styles outside the selected calculator form/boundary remain. Wholesale cleanup would widen scope.
6. Automated keyboard interaction is Chromium at a 390px CSS viewport, not an actual iOS/Android keyboard or device. Native touch/soft keyboard, Safari/Firefox, VoiceOver/NVDA, text-only zoom and human cognitive/usability review require owner review outside this run. Axe incomplete findings are retained for manual assessment.
7. Visual threshold failures on the intentional pilot changes remain failures until the owner reviews the evidence. No approval label, override, threshold change or baseline update is made.

## Evidence and reproducibility

Final execution results, exact tested head, screenshots, overflow records, axe findings and command logs are in the accompanying Stage 1 evidence handoff. `pilot-results.json` records provenance, browser version, each state and viewport, calculator/clipboard parity and mobile keyboard/no-JS assertions. `index.html` is the paired screenshot index. Baseline captures come from the reviewed commit's separately built output, never live production.

Capture conditions: 390×844 and 1440×1000, light scheme, en-IN, Asia/Kolkata, reduced motion, consent denied; stable reveal/animation and caret CSS. Original Google font CSS and its original font files can be supplied as a local test-only fixture using `FONT_FIXTURE_DIR` to remove delivery variance; no font or cache is added to the product. PDFs use Chromium print media. Tests compare calculation text and clipboard references byte-for-byte. The print action is intercepted to verify invocation; PDFs exercise actual print rendering separately.

Serve only the two generated builds, on localhost ports 3000 and 3001. Example capture:

```sh
PLAYWRIGHT_BROWSERS_PATH=/workspace/.browsers \
FONT_FIXTURE_DIR=/workspace/design-system-evidence/fonts \
PILOT_OUTPUT=/workspace/design-system-evidence \
CANDIDATE_URL=http://127.0.0.1:3000/ \
BASELINE_URL=http://127.0.0.1:3001/ \
node tests/visual/design-system-pilot.mjs
```

Existing suites remain unchanged: build, `quality-check.py`, `check_build.py`, `test:html`, `test:tools`, `test:a11y`, `test:visual`. Tests run with existing pinned dependencies; no package or lockfile change. `test:visual` must be run without VISUAL_APPROVED and will retain intentional pilot differences for review.

## Rollback and owner checkpoint

Before merge, discard the isolated branch or revert its pilot commit. If later approved and merged, revert the pilot commit, rebuild and follow `operations/deployment-and-rollback.md` through the normal owner-controlled release path. The change has no data migration, dependency, route, calculation, export-content or schema change. No production rollback is needed for this local handoff.

**Verdict: NOT READY to widen scope or release.** Stage 1 is for owner review; outstanding visual approval is not bypassed by passing functional checks.

**One design decision:** adopt the same flat light-gold primary action on both paper and navy (including Calculate), with outlined contextual secondary actions? This is the pilot's deliberate cross-page identity choice. Report to dot at this checkpoint before expanding the contract to any other route.
