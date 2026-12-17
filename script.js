// Gurjas v3 — minimal, dependency-free
(function () {
  "use strict";
  var btn = document.querySelector(".nav-btn"),
      nav = document.getElementById("nav");
  function setMenuState(open, refocus) {
    if (!btn || !nav) return;
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", (open ? "Close" : "Open") + " primary navigation");
    btn.textContent = open ? "Close" : "Menu";
    if (!open) {
      Array.prototype.slice.call(nav.querySelectorAll(".has-sub.open")).forEach(function (item) {
        item.classList.remove("open");
        var subButton = item.querySelector(".sub-btn");
        if (subButton) subButton.setAttribute("aria-expanded", "false");
      });
    }
    if (refocus) btn.focus();
  }
  if (btn && nav) {
    btn.addEventListener("click", function () {
      setMenuState(!nav.classList.contains("open"), false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setMenuState(false, true);
      }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && e.target !== btn && !nav.contains(e.target)) {
        setMenuState(false, false);
      }
    });
    var desktopNav = window.matchMedia("(min-width: 961px)");
    function resetMenuAtDesktop(e) {
      if (e.matches && nav.classList.contains("open")) setMenuState(false, false);
    }
    if (desktopNav.addEventListener) desktopNav.addEventListener("change", resetMenuAtDesktop);
    else desktopNav.addListener(resetMenuAtDesktop);
  }
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = String(new Date().getFullYear());

  // "Our Work" dropdown — click/tap + keyboard; hover handled in CSS
  var subs = Array.prototype.slice.call(document.querySelectorAll(".site-nav .has-sub"));
  function closeSub(li, refocus) {
    var b = li.querySelector(".sub-btn");
    li.classList.remove("open");
    if (b) { b.setAttribute("aria-expanded", "false"); if (refocus) b.focus(); }
  }
  subs.forEach(function (li) {
    var sub = li.querySelector(".sub-btn");
    if (!sub) return;
    sub.addEventListener("click", function () {
      var open = li.classList.toggle("open");
      sub.setAttribute("aria-expanded", String(open));
    });
  });
  if (subs.length) {
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      subs.forEach(function (li) {
        if (li.classList.contains("open")) closeSub(li, li.contains(document.activeElement));
      });
    });
    document.addEventListener("click", function (e) {
      subs.forEach(function (li) {
        if (li.classList.contains("open") && !li.contains(e.target)) closeSub(li, false);
      });
    });
  }

  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (!target || el._counted) return;
    el._counted = true;
    var t0 = performance.now(), dur = 1100;
    function step(t) {
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          var counter = en.target.querySelector("[data-count]");
          if (counter) countUp(counter);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(
      ".card, .stat, .person, .flow-step, .pillar, .vignette, .cred-item, " +
      ".home-audience, .home-item, .home-step, .home-insight, .home-row"
    ).forEach(function (el) {
      el.classList.add("rv"); io.observe(el);
    });
  } else {
    document.querySelectorAll("[data-count]").forEach(countUp);
  }
})();

/* Research-tool interface enhancement. Calculators remain fully readable and
   functional without this layer; it only adds shared state and restrained motion. */
(function () {
  "use strict";
  var page = document.querySelector(".tool-page");
  if (!page) return;

  var section = page.querySelector("main section");
  if (!section) return;
  page.classList.add("tool-ui-ready");

  var outputs = Array.prototype.slice.call(section.querySelectorAll("#out, #panel, #vout, #crout, #alout"));
  outputs.forEach(function (output) {
    output.classList.add("tool-result");
    if (!output.hidden) output.classList.add("is-revealed");
  });

  var surfaces = Array.prototype.slice.call(section.querySelectorAll(".card")).filter(function (card) {
    return !outputs.some(function (output) { return output.contains(card); });
  });
  surfaces.forEach(function (card) {
    card.classList.add("tool-input-surface");
    var action = card.querySelector("button.btn-solid");
    if (!action) return;
    var progress = document.createElement("div");
    progress.className = "tool-progress";
    progress.setAttribute("aria-hidden", "true");
    progress.innerHTML = "<span></span>";
    action.insertAdjacentElement("afterend", progress);
    action.addEventListener("click", function () {
      card.classList.add("is-processing");
      window.setTimeout(function () { card.classList.remove("is-processing"); }, 760);
    });
  });

  if ("MutationObserver" in window) {
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        var output = record.target;
        if (!output.hidden) {
          output.classList.remove("is-revealed");
          window.requestAnimationFrame(function () { output.classList.add("is-revealed"); });
        }
      });
    });
    outputs.forEach(function (output) { observer.observe(output, { attributes: true, attributeFilter: ["hidden"] }); });
  }
})();

/* Enable the seamless proof ribbon only after its layout CSS is active.
   Without CSS or JavaScript, the hidden duplicate cannot leak as a second row. */
(function () {
  "use strict";
  var ticker = document.querySelector(".home-proof-ticker");
  if (!ticker || !window.getComputedStyle) return;
  var track = ticker.querySelector(".home-proof-track");
  var duplicate = ticker.querySelector('.home-proof-group[aria-hidden="true"]');
  if (!track || !duplicate) return;
  if (window.getComputedStyle(track).display !== "flex" ||
      window.getComputedStyle(ticker).overflow !== "hidden") return;
  duplicate.hidden = false;
  window.requestAnimationFrame(function () { track.classList.add("is-ready"); });
})();

/* Accessible enhancement for the published-evidence dashboard. Both panels
   remain readable when JavaScript is unavailable. */
(function () {
  "use strict";
  document.querySelectorAll("[data-evidence-dashboard]").forEach(function (dashboard) {
    var tabs = Array.prototype.slice.call(dashboard.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(dashboard.querySelectorAll('[role="tabpanel"]'));
    if (tabs.length < 2 || panels.length !== tabs.length) return;

    function activate(tab, focus) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.setAttribute("tabindex", selected ? "0" : "-1");
        var panel = document.getElementById(item.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    }

    dashboard.classList.add("is-enhanced");
    activate(tabs[0], false);
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () { activate(tab, false); });
      tab.addEventListener("keydown", function (event) {
        var target = null;
        if (event.key === "ArrowRight") target = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft") target = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === "Home") target = tabs[0];
        if (event.key === "End") target = tabs[tabs.length - 1];
        if (!target) return;
        event.preventDefault();
        activate(target, true);
      });
    });
  });
})();

/* Progressive enhancement for the commercial engagement pipeline. Its anchor
   links and all five stage panels remain readable when JavaScript is absent. */
(function () {
  "use strict";
  document.querySelectorAll("[data-engagement-pipeline]").forEach(function (pipeline) {
    var track = pipeline.querySelector(".engagement-track");
    var tabs = Array.prototype.slice.call(pipeline.querySelectorAll('.engagement-track a[aria-controls]'));
    var panels = Array.prototype.slice.call(pipeline.querySelectorAll("[data-engagement-panel]"));
    if (!track || tabs.length !== 5 || panels.length !== tabs.length) return;

    function activate(tab, focus) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.setAttribute("aria-current", selected ? "step" : "false");
        item.setAttribute("tabindex", selected ? "0" : "-1");
        var panel = document.getElementById(item.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    }

    track.setAttribute("role", "tablist");
    tabs.forEach(function (tab) { tab.setAttribute("role", "tab"); });
    panels.forEach(function (panel) { panel.setAttribute("role", "tabpanel"); });
    pipeline.classList.add("is-enhanced");

    var hashPanel = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (hashPanel && !pipeline.contains(hashPanel)) hashPanel = null;
    var initial = hashPanel ? tabs.find(function (tab) {
      return tab.getAttribute("aria-controls") === hashPanel.id;
    }) : null;
    activate(initial || tabs[0], false);

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function (event) {
        event.preventDefault();
        activate(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        var target = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") target = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === "Home") target = tabs[0];
        if (event.key === "End") target = tabs[tabs.length - 1];
        if (!target) return;
        event.preventDefault();
        activate(target, true);
      });
    });
  });
})();

/* ═══════════ Homepage evidence-field background (gold data-points, drifting) ═══════════ */
(function () {
  "use strict";
  var canvas = document.querySelector(".evidence-field");
  if (!canvas || !canvas.getContext) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMobile = window.matchMedia("(max-width: 820px)").matches;
  var ctx = canvas.getContext("2d");
  var w, h, dpr, pts;
  var LINK = 150;

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(Math.min(isMobile ? 60 : 150, Math.max(30, (w * h) / (isMobile ? 26000 : 14500))));
    pts = Array.from({ length: count }, function () {
      return {
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12,
        r: 0.8 + Math.random() * 1.8, tw: Math.random() * Math.PI * 2
      };
    });
  }

  function link(a, b, alphaMax) {
    var dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
    return d2 < LINK * LINK ? (1 - Math.sqrt(d2) / LINK) * alphaMax : 0;
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        var a = link(pts[i], pts[j], 0.15);
        if (a > 0) {
          ctx.strokeStyle = "rgba(217,185,104," + a.toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    pts.forEach(function (p) {
      var tw = 0.42 + 0.32 * Math.sin(t / 1400 + p.tw);
      ctx.fillStyle = "rgba(217,185,104," + tw.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
    });
  }

  var lights = [];
  function buildLights() { lights = []; }

  function drawLights(t) {
    lights.forEach(function (L) {
      L.ctx.clearRect(0, 0, L.w, L.h);
      for (var i = 0; i < L.pts.length; i++) {
        for (var j = i + 1; j < L.pts.length; j++) {
          var dx = L.pts[i].x - L.pts[j].x, dy = L.pts[i].y - L.pts[j].y;
          var d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            var a = (1 - Math.sqrt(d2) / LINK) * 0.13;
            L.ctx.strokeStyle = "rgba(6,38,78," + a.toFixed(3) + ")";
            L.ctx.lineWidth = 1;
            L.ctx.beginPath();
            L.ctx.moveTo(L.pts[i].x, L.pts[i].y);
            L.ctx.lineTo(L.pts[j].x, L.pts[j].y);
            L.ctx.stroke();
          }
        }
      }
      L.pts.forEach(function (p) {
        var tw = 0.3 + 0.22 * Math.sin(t / 1400 + p.tw);
        L.ctx.fillStyle = "rgba(6,38,78," + tw.toFixed(3) + ")";
        L.ctx.beginPath();
        L.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        L.ctx.fill();
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = L.w + 10; if (p.x > L.w + 10) p.x = -10;
        if (p.y < -10) p.y = L.h + 10; if (p.y > L.h + 10) p.y = -10;
      });
    });
  }

  build();
  buildLights();
  var raf;
  window.addEventListener("resize", function () { build(); buildLights(); });

  if (reduced) { draw(0); drawLights(0); return; }
  // Perf: start after first paint is settled; ~30fps on mobile; pause when hidden
  var FRAME = isMobile ? 33 : 16, last = 0, running = false;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (t - last < FRAME) return;
    last = t;
    draw(t); drawLights(t);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });
  if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1500 });
  else setTimeout(start, 300);
})();

/* ═══════════ Privacy consent, guided assistant + contact form (2026) ═══════════ */
(function () {
  "use strict";

  var CONSENT_KEY = "gurjas.analyticsConsent.v1";
  var GA_ID = "G-P95TY2K8F3";
  var analyticsLoaded = false;
  var deniedForDocument = false;
  var reloading = false;

  function consentChoice() {
    if (deniedForDocument) return "denied";
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function loadAnalytics() {
    if (location.origin !== "https://gurjas.org" && location.origin !== "https://www.gurjas.org") return;
    if (analyticsLoaded || consentChoice() !== "granted") return;
    analyticsLoaded = true;
    window["ga-disable-" + GA_ID] = false;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { anonymize_ip: true });

    var google = document.createElement("script");
    google.async = true;
    google.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.appendChild(google);
  }

  function stopAnalytics(allowReload) {
    window["ga-disable-" + GA_ID] = true;
    if (!analyticsLoaded || reloading || allowReload === false) return;
    reloading = true;
    location.reload();
  }

  function syncWithdrawal() {
    if (analyticsLoaded && consentChoice() !== "granted") {
      deniedForDocument = true;
      stopAnalytics();
    }
  }

  window.addEventListener("storage", function (event) {
    if (event.key === CONSENT_KEY || event.key === null) syncWithdrawal();
  });
  // A Back/Forward Cache restore can revive a document with a previously loaded tag.
  window.addEventListener("pageshow", syncWithdrawal);

  var consentOpener = null;

  function removeConsentPanel(restoreFocus) {
    var existing = document.getElementById("gurjas-consent");
    if (!existing) return;
    var focusWasInside = existing.contains(document.activeElement);
    existing.remove();
    if (restoreFocus && focusWasInside) {
      var target = consentOpener && consentOpener.isConnected ? consentOpener : document.querySelector("main");
      if (target) {
        if (target.tagName === "MAIN" && !target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus();
      }
    }
    consentOpener = null;
  }

  function showConsentPanel(force, opener) {
    if (!force && consentChoice()) return;
    var main = document.querySelector("main");
    if (!main) return;
    removeConsentPanel(false);
    consentOpener = opener || (force ? document.activeElement : null);
    var panel = document.createElement("section");
    panel.id = "gurjas-consent";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", "gurjas-consent-title");
    panel.setAttribute("aria-describedby", "gurjas-consent-desc");
    panel.style.cssText = "box-sizing:border-box;width:min(92%,70rem);margin:12px auto;background:#fff;color:#172033;border:1px solid #8996a6;border-radius:6px;padding:12px 16px;font:14px/1.5 Archivo,system-ui,sans-serif";
    var buttonStyle = "min-height:44px;border:1px solid #28516f;background:#fff;color:#102b42;border-radius:4px;padding:8px 14px;font:inherit;font-weight:650;cursor:pointer";
    panel.innerHTML = '<h2 id="gurjas-consent-title" style="font:650 16px/1.25 Archivo,system-ui,sans-serif;margin:0 0 6px;color:#06264e">Analytics preferences</h2>'
      + '<p id="gurjas-consent-desc" style="margin:0 0 8px;color:#172033">The site works without analytics. You can allow Google Analytics 4 or decline. If you withdraw after analytics has loaded, this page reloads. <a style="color:#124167;text-decoration:underline" href="/privacy/">Privacy details</a>.</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-consent="denied" style="' + buttonStyle + '">Decline</button>'
      + '<button type="button" data-consent="granted" style="' + buttonStyle + '">Accept analytics</button></div>';
    if (force && consentOpener && consentOpener.closest("footer")) {
      var footer = consentOpener.closest("footer");
      footer.parentNode.insertBefore(panel, footer);
    } else {
      main.parentNode.insertBefore(panel, main);
    }
    panel.addEventListener("click", function (event) {
      var button = event.target.closest("[data-consent]");
      if (!button) return;
      var value = button.getAttribute("data-consent");
      deniedForDocument = value === "denied";
      if (deniedForDocument) window["ga-disable-" + GA_ID] = true;
      var saved = false;
      try {
        localStorage.setItem(CONSENT_KEY, value);
        saved = localStorage.getItem(CONSENT_KEY) === value;
      } catch (e) {}
      removeConsentPanel(true);
      if (value === "granted") loadAnalytics();
      else stopAnalytics(saved);
    });
    panel.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        removeConsentPanel(true);
      }
    });
    var first = panel.querySelector("button");
    if (force && first) first.focus();
  }

  function addPreferencesControl() {
    var base = document.querySelector(".foot-base");
    if (!base) return;
    var button = base.querySelector("[data-cookie-preferences]");
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "cookie-preferences";
      button.setAttribute("data-cookie-preferences", "");
      button.textContent = "Cookie preferences";
      var p = document.createElement("p");
      p.appendChild(button);
      base.appendChild(p);
    }
    button.id = "gurjas-cookie-preferences";
    if (button.getAttribute("data-preferences-ready") === "true") return;
    button.setAttribute("data-preferences-ready", "true");
    button.addEventListener("click", function () { showConsentPanel(true, button); });
  }

  window.GurjasPrivacy = {
    getAnalyticsChoice: consentChoice,
    openPreferences: function () { showConsentPanel(true); }
  };

  if (consentChoice() === "granted") loadAnalytics();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { showConsentPanel(false); addPreferencesControl(); });
  } else {
    showConsentPanel(false); addPreferencesControl();
  }
})();

(function () {
  "use strict";
  var WA = "https://wa.me/919877295825";
  var TEL = "tel:+919877295825";
  var FACTS = {
    toolCount: 18,
    predatoryCheckerSignals: 13,
    metrics: {
      journalArticles: 10,
      bookChapters: 4,
      googleScholarCitations: 224,
      hIndex: 9,
      i10Index: 9,
      ssrnPublicPapers: 14,
      ssrnViews: 6886,
      ssrnDownloads: 1300,
      ssrnTopPercent: "3.2%",
      wosPeerReviewRecords: 63,
      wosManuscriptsReviewed: 56
    },
    researchAssets: {
      globalFindex: { adults: 101528, economies: 97, panel: "2021–2024", doi: "10.5281/zenodo.20932393" },
      aucrIndia: { jurisdictions: 36, analyticalSample: 34, pillars: 4, weightingSchemes: 3, robustnessRange: "0.89–0.94", doi: "10.5281/zenodo.20860992" }
    },
    contact: { responseSla: "usually within two working days" },
    pricing: { summary: "Indicative engagement ranges are published on the Services page; the exact fee is fixed in a written scope." }
  };

  function factValue(data, path) {
    return path.split(".").reduce(function (value, key) {
      return value && Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined;
    }, data);
  }

  function hydrateFacts(data) {
    document.querySelectorAll("[data-fact]").forEach(function (element) {
      var value = factValue(data, element.getAttribute("data-fact"));
      if (value === undefined || value === null || value === "") return;
      if (element.getAttribute("data-fact-format") === "number" && typeof value === "number") {
        value = value.toLocaleString("en-IN");
      }
      if (element.getAttribute("data-fact-format") === "number-western" && typeof value === "number") {
        value = value.toLocaleString("en-US");
      }
      element.textContent = String(value) + (element.getAttribute("data-fact-suffix") || "");
    });
  }

  fetch("/data/site-facts.json", { cache: "no-store" })
    .then(function (response) { return response.ok ? response.json() : Promise.reject(); })
    .then(function (data) { FACTS = data; hydrateFacts(data); })
    .catch(function () {});

  var guideButton = document.querySelector("[data-site-guide]");
  if (!guideButton) {
    var guideList = document.querySelector(".site-nav > ul");
    if (guideList) {
      var guideItem = document.createElement("li");
      guideItem.className = "nav-guide-item";
      guideItem.innerHTML = '<button class="nav-guide" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="gurjas-site-guide" data-site-guide><span aria-hidden="true"></span>Find your route<kbd class="nav-guide-kbd" aria-hidden="true">⌘K</kbd></button>';
      var contactItem = guideList.querySelector(".nav-cta");
      guideList.insertBefore(guideItem, contactItem ? contactItem.parentElement : null);
      guideButton = guideItem.querySelector("[data-site-guide]");
    }
  } else if (!guideButton.classList.contains("nav-guide--compact") && !guideButton.querySelector(".nav-guide-kbd")) {
    var kbd = document.createElement("kbd");
    kbd.className = "nav-guide-kbd";
    kbd.setAttribute("aria-hidden", "true");
    kbd.textContent = "⌘K";
    guideButton.appendChild(kbd);
  }

  var panel = document.createElement("div");
  panel.id = "gurjas-site-guide";
  panel.className = "gc-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "gcTitle");
  panel.hidden = true;
  panel.innerHTML = '<div class="gc-head"><div class="av">G</div><div><b id="gcTitle">Find your route</b>'
    + '<small>Site navigation, not live chat</small></div>'
    + '<button class="gc-x" type="button" aria-label="Close find your route">&times;</button></div>'
    + '<div class="gc-body" id="gcBody" aria-live="polite"></div>'
    + '<div class="gc-chips" id="gcChips"></div>'
    + '<form class="gc-foot" id="gcForm" autocomplete="off"><label class="sr-only" for="gcIn">Ask about services, tools or publications</label><input id="gcIn" type="text" '
    + 'placeholder="Ask about services, tools, publications…" aria-label="Ask about services, tools or publications">'
    + '<button class="gc-send" type="submit" aria-label="Send question">&#8593;</button></form>'
    + '<div class="gc-foot-note">Automated route finder · for a person, use email or WhatsApp</div>';
  document.body.appendChild(panel);

  var body = panel.querySelector("#gcBody");
  var chipWrap = panel.querySelector("#gcChips");
  var form = panel.querySelector("#gcForm");
  var input = panel.querySelector("#gcIn");
  var closeButton = panel.querySelector(".gc-x");
  var lastFocus = null;

  function bot(html) { var d = document.createElement("div"); d.className = "gc-msg gc-bot"; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; }
  function user(text) { var d = document.createElement("div"); d.className = "gc-msg gc-user"; d.textContent = text; body.appendChild(d); body.scrollTop = body.scrollHeight; }
  function chips(list) {
    chipWrap.innerHTML = "";
    list.forEach(function (choice) {
      var b = document.createElement("button"); b.className = "gc-chip"; b.type = "button"; b.textContent = choice.t;
      b.addEventListener("click", function () { user(choice.t); choice.r(); });
      chipWrap.appendChild(b);
    });
  }

  var DEFAULT_CHIPS = [
    { t: "Explore services", r: function () { answer("services"); } },
    { t: "Free research tools", r: function () { answer("tools"); } },
    { t: "Check a journal", r: function () { answer("checker"); } },
    { t: "See publications", r: function () { answer("pubs"); } },
    { t: "Pricing guidance", r: function () { answer("price"); } },
    { t: "Contact a person", r: function () { answer("contact"); } }
  ];

  function knowledge() {
    var metrics = FACTS.metrics || {};
    var contact = FACTS.contact || {};
    var pricing = FACTS.pricing || {};
    return {
      services: { k: ["service", "consult", "advisory", "evaluation", "analytics", "naac", "iqac", "doctoral", "ngo", "csr", "help with"], a: 'Gurjas provides research consulting, policy evaluation, impact analytics, institutional (NAAC/IQAC) advisory, doctoral methodology support and NGO/CSR research. See the current scope and indicative ranges on <a href="/services/">Services</a>.' },
      tools: { k: ["tool", "calculator", "sample size", "reliability", "validity", "readiness", "triage", "timeline", "grant", "sem", "htmt", "doi", "citation", "budget", "effect", "prisma", "disclosure", "credit", "coi", "free"], a: 'There are ' + (FACTS.toolCount || 18) + ' free tools. Twelve run locally in your browser or against a static register; six query named public APIs only after you submit a search (including optional OpenAlex enrichment). Open the <a href="/tools/">Tools hub</a>.' },
      checker: { k: ["predatory", "journal", "checker", "legit", "scopus", "doaj", "fake journal", "verify journal"], a: 'The <a href="/tools/predatory-journal-checker/">Journal Evidence Checker</a> reports source-labelled identity, registry, indexing-snapshot and clone-alert evidence. It does not calculate a legitimacy score or issue an automatic verdict.' },
      pubs: { k: ["publication", "paper", "research record", "citation", "scholar", "author", "jaskirat"], a: 'The published record currently lists ' + (metrics.journalArticles || 10) + ' journal articles and ' + (metrics.bookChapters || 4) + ' book chapters, with a snapshot of ' + (metrics.googleScholarCitations || 224) + ' Google Scholar citations. Verify the sources on <a href="/publications/">Publications</a>.' },
      methods: { k: ["method", "sem", "fsqca", "nca", "ardl", "garch", "econometric", "statistic", "analysis", "prisma"], a: 'Methods include SEM/PLS-SEM, fsQCA and NCA, ARDL and GARCH-family econometrics, and PRISMA-style synthesis. See <a href="/methods/">Methodology</a>.' },
      contact: { k: ["contact", "consult", "book", "call", "talk", "reach", "quote", "scope", "hire", "engage", "start"], a: 'Use the <a href="/contact/">structured contact form</a>, email <a href="mailto:support@gurjas.org">support@gurjas.org</a>, or WhatsApp <a href="' + WA + '" rel="noopener">+91 98772 95825</a>. The published response target is ' + (contact.responseSla || "usually within two working days") + '.' },
      whatsapp: { k: ["whatsapp", "wa", "message", "phone", "number", "mobile"], a: 'WhatsApp: <a href="' + WA + '" rel="noopener">+91 98772 95825</a>; telephone: <a href="' + TEL + '">the same number</a>. This assistant is automated and cannot confirm live availability.' },
      price: { k: ["price", "cost", "fee", "charge", "how much", "pricing", "budget"], a: (pricing.summary || "Indicative engagement ranges are published on the Services page; the exact fee is fixed in a written scope.") + ' See <a href="/services/">Services</a>.' },
      about: { k: ["about", "who", "gurjas", "company", "team", "people", "credible", "trust"], a: 'Gurjas Evidence &amp; Policy Analytics is an independent, women-led research practice. Its scholarly credentials are linked to external profiles, while business-delivery evidence is presented separately. See <a href="/about/">About</a> and <a href="/people/">People</a>.' }
    };
  }

  function answer(key) {
    var item = knowledge()[key];
    if (item) setTimeout(function () { bot(item.a); }, 180);
    setTimeout(function () { chips(DEFAULT_CHIPS); }, 200);
  }

  function route(text) {
    var q = text.toLowerCase(); var best = null; var score = 0; var K = knowledge();
    Object.keys(K).forEach(function (key) {
      var s = 0; K[key].k.forEach(function (word) { if (q.indexOf(word) > -1) s += 1; });
      if (s > score) { score = s; best = key; }
    });
    if (best && score > 0) answer(best);
    else setTimeout(function () { bot('I can route you to the right page. Choose a topic below, or contact a person through <a href="/contact/">the form</a> or <a href="' + WA + '" rel="noopener">WhatsApp</a>.'); chips(DEFAULT_CHIPS); }, 180);
  }

  var greeted = false;
  function greet() {
    if (greeted) return; greeted = true;
    bot("Hello. I’m an automated guide to Gurjas services, tools and published evidence—not a live person. What are you looking for?");
    chips(DEFAULT_CHIPS);
  }

  function focusable() {
    return Array.prototype.slice.call(panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (el) { return !el.hidden; });
  }

  function open() {
    lastFocus = guideButton;
    var primaryNav = document.getElementById("nav");
    var menuButton = document.querySelector(".nav-btn");
    if (primaryNav && primaryNav.classList.contains("open")) {
      if (menuButton) {
        menuButton.click();
        lastFocus = menuButton;
      } else {
        primaryNav.classList.remove("open");
      }
    }
    panel.hidden = false;
    panel.classList.add("open");
    guideButton.setAttribute("aria-expanded", "true");
    greet();
    setTimeout(function () { input.focus(); }, 60);
  }

  function close() {
    panel.classList.remove("open");
    panel.hidden = true;
    guideButton.setAttribute("aria-expanded", "false");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    else guideButton.focus();
  }

  if (guideButton) guideButton.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  document.addEventListener("keydown", function (event) {
    if (guideButton && panel.hidden && !event.altKey) {
      var active = document.activeElement;
      var inField = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.tagName === "SELECT" || active.isContentEditable);
      var isCmdK = (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "k";
      var isSlash = !inField && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.key === "/";
      if (isCmdK || isSlash) {
        event.preventDefault();
        open();
        return;
      }
    }
    if (panel.hidden) return;
    if (event.key === "Escape") { event.preventDefault(); close(); return; }
    if (event.key !== "Tab") return;
    var items = focusable(); if (!items.length) return;
    var first = items[0]; var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  form.addEventListener("submit", function (event) { event.preventDefault(); var value = input.value.trim(); if (!value) return; user(value); input.value = ""; route(value); });

  var cf = document.getElementById("gcContactForm");
  if (cf) {
    var status = cf.querySelector(".form-status");
    var serviceOptions = {
      "research-integrity": { label: "Institutional Research Integrity Diagnostic", type: "Research consulting" },
      "naac-evidence-readiness": { label: "NAAC Evidence Readiness Diagnostic", type: "Institutional / NAAC–IQAC advisory" },
      "impact-evaluation": { label: "Impact Evaluation and Analytics", type: "Impact analytics" },
      "research-methods": { label: "Advanced Research Methods", type: "Doctoral methodology support" }
    };
    var params = new URLSearchParams(location.search);
    var selectedService = serviceOptions[params.get("service")];
    if (selectedService) {
      var context = document.getElementById("enquiry-context");
      var serviceLabel = document.getElementById("enquiry-service");
      var serviceField = cf.querySelector('[name="service_interest"]');
      var subjectField = cf.querySelector('[name="_subject"]');
      var typeField = cf.querySelector('[name="type"]');
      if (serviceLabel) serviceLabel.textContent = selectedService.label;
      if (serviceField) serviceField.value = selectedService.label;
      if (subjectField) subjectField.value = "New " + selectedService.label + " enquiry — gurjas.org";
      if (typeField) typeField.value = selectedService.type;
      if (context) context.hidden = false;
    }
    if (/[?&]sent=1/.test(location.search) && status) {
      status.className = "form-status ok";
      status.textContent = "Thank you — your message has been sent. We usually respond within two working days.";
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
    }

    cf.querySelectorAll("[required]").forEach(function (field) {
      field.addEventListener("invalid", function () { field.setAttribute("aria-invalid", "true"); });
      field.addEventListener("input", function () { if (field.checkValidity()) field.removeAttribute("aria-invalid"); });
      field.addEventListener("change", function () { if (field.checkValidity()) field.removeAttribute("aria-invalid"); });
    });

    cf.addEventListener("submit", function (event) {
      var honey = cf.querySelector('[name="_honey"]');
      if (honey && honey.value) { event.preventDefault(); return; }
      if (!cf.checkValidity()) {
        event.preventDefault();
        cf.reportValidity();
        var invalid = cf.querySelector(":invalid");
        if (invalid) invalid.focus();
        if (status) { status.className = "form-status error"; status.textContent = "Please complete the required fields before sending."; }
        return;
      }

      event.preventDefault();
      var button = cf.querySelector('button[type="submit"]');
      var data = new FormData(cf);
      var old = button.textContent;
      button.disabled = true; button.textContent = "Sending…";
      if (status) { status.className = "form-status"; status.textContent = "Sending securely…"; }

      fetch("https://formsubmit.co/ajax/support@gurjas.org", {
        method: "POST", headers: { Accept: "application/json" }, body: data
      }).then(function (response) {
        if (!response.ok) throw new Error("Form service unavailable");
        return response.json();
      }).then(function (result) {
        if (!(result && (result.success === true || result.success === "true"))) throw new Error("Form service rejected request");
        if (status) { status.className = "form-status ok"; status.textContent = "Thank you — your message has been sent. We usually respond within two working days."; }
        cf.reset();
      }).catch(function () {
        if (status) {
          status.className = "form-status error";
          status.innerHTML = 'The form could not be delivered. Please email <a href="mailto:support@gurjas.org">support@gurjas.org</a> or try again shortly.';
        }
      }).finally(function () {
        button.disabled = false; button.textContent = old;
      });
    });
  }
})();

/* Mobile footer accordions. Below 580px the three footer link groups collapse
   into accessible button toggles; brand, contact and the legal base line stay
   visible. Without JavaScript the full lists remain expanded. */
(function () {
  "use strict";
  var groups = Array.prototype.slice.call(document.querySelectorAll(".site-foot .foot-grid nav"));
  if (!groups.length) return;
  var compact = window.matchMedia("(max-width: 580px)");
  var toggles = [];

  groups.forEach(function (group, index) {
    var heading = group.querySelector(".foot-h");
    var list = group.querySelector("ul");
    if (!heading || !list) return;
    if (!list.id) list.id = "foot-group-" + (index + 1);
    var button = document.createElement("button");
    button.type = "button";
    button.className = "foot-h-toggle";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-controls", list.id);
    button.textContent = heading.textContent;
    heading.textContent = "";
    heading.appendChild(button);
    button.addEventListener("click", function () {
      if (!compact.matches) return;
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      list.hidden = open;
    });
    toggles.push({ button: button, list: list });
  });

  function applyViewportState() {
    toggles.forEach(function (item) {
      item.button.setAttribute("aria-expanded", String(!compact.matches));
      item.list.hidden = compact.matches;
    });
  }
  applyViewportState();
  if (compact.addEventListener) compact.addEventListener("change", applyViewportState);
  else compact.addListener(applyViewportState);
})();

/* ═══════════ Restrained analytics event taxonomy (2026) ═══════════
   Every call below is a no-op unless the visitor has already granted
   analytics consent (window.gtag only exists after that happens — see
   the consent module above). Parameters are limited to page/tool/service
   identifiers derived from the URL or DOM structure; user-entered research
   inputs, tool results and form text are never read or sent. */
(function () {
  "use strict";

  function trackEvent(name, params) {
    if (!window.GurjasPrivacy || window.GurjasPrivacy.getAnalyticsChoice() !== "granted") return;
    if (typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  }

  function currentSlug(prefix) {
    var match = location.pathname.match(new RegExp("/" + prefix + "/([^/]+)/"));
    return match ? match[1] : null;
  }

  /* Delegated, markup-free tracking: matches existing link href patterns
     so no per-page changes are needed as new services, tools or proof
     links are added. */
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link) return;
    var href = link.getAttribute("href") || "";

    if (/^https:\/\/wa\.me\//.test(href)) {
      trackEvent("whatsapp_click", { link_url: href });
      return;
    }
    if (/^mailto:/i.test(href)) {
      trackEvent("email_click", { link_url: href });
      return;
    }
    if (/contact\/\?service=/.test(href)) {
      var match = href.match(/service=([^&]+)/);
      trackEvent("service_cta_click", { service_slug: match ? decodeURIComponent(match[1]) : null });
      return;
    }
    if (/(orcid\.org|scholar\.google\.com|webofscience\.com|doi\.org|zenodo\.org)/.test(href)) {
      trackEvent("proof_source_click", { link_url: href, referring_page: location.pathname });
    }
  });

  if (document.body.classList.contains("offer")) {
    trackEvent("service_view", { service_slug: currentSlug("services") });
  }

  var contactForm = document.getElementById("gcContactForm");
  if (contactForm) {
    var startFired = false;
    contactForm.addEventListener(
      "focusin",
      function () {
        if (startFired) return;
        startFired = true;
        trackEvent("contact_form_start", {});
      },
      { once: true },
    );
    contactForm.addEventListener("submit", function () {
      trackEvent("contact_form_submit", { service_slug: currentSlug("services") || null });
    });
  }

  if (document.body.classList.contains("tool-page")) {
    var toolSlug = currentSlug("tools");
    var main = document.getElementById("main");
    if (main) {
      var toolStarted = false;
      main.addEventListener("focusin", function (event) {
        if (toolStarted) return;
        var el = event.target;
        if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
          toolStarted = true;
          trackEvent("tool_start", { tool_slug: toolSlug });
        }
      });

      var toolCompleted = false;
      if ("MutationObserver" in window) {
        var observer = new MutationObserver(function (mutations) {
          if (toolCompleted) return;
          for (var i = 0; i < mutations.length; i += 1) {
            var target = mutations[i].target;
            if (target.hasAttribute && target.hasAttribute("data-tool-result") && !target.hidden) {
              toolCompleted = true;
              trackEvent("tool_complete", { tool_slug: toolSlug });
              observer.disconnect();
              break;
            }
          }
        });
        observer.observe(main, { attributes: true, attributeFilter: ["hidden"], subtree: true });
      }
    }
  }

  window.GurjasTrackEvent = trackEvent;
})();


/* ── Phase 2 Homepage Console, Pre-Check & Interaction Handlers ── */
(function () {
  "use strict";

  /* 1. Hero Instant Journal Pre-Check Redirect (target reads #q= hash) */
  var JOURNAL_CHECK_ROUTE = "tools/predatory-journal-checker/";
  var precheckForm = document.getElementById("gj-precheck-form");
  var precheckInput = document.getElementById("gj-issn-input");

  if (precheckForm && precheckInput) {
    precheckForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var query = precheckInput.value.trim();
      var target = query
        ? JOURNAL_CHECK_ROUTE + "#q=" + encodeURIComponent(query)
        : JOURNAL_CHECK_ROUTE;
      window.location.href = target;
    });
  }

  /* 2. Governed Tools Local Console Filter, Tab Keyboard Nav & Expand Toggle */
  var searchInput = document.getElementById("gj-tool-search");
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll(".gj-tab-btn"));
  var toolCards = Array.prototype.slice.call(document.querySelectorAll(".gj-tool-card"));
  var statusEl = document.getElementById("gj-tool-status");
  var emptyEl = document.getElementById("gj-tools-empty");
  var expandWrap = document.getElementById("gj-expand-wrap");
  var expandBtn = document.getElementById("gj-expand-tools");

  if (toolCards.length > 0) {
    var totalCount = toolCards.length;
    var featuredCount = toolCards.filter(function (card) {
      return card.dataset.featured === "true";
    }).length || totalCount;
    var activeCategory = "all";
    var isExpanded = false;

    var renderTools = function () {
      var term = (searchInput ? searchInput.value : "").trim().toLowerCase();
      var isFiltering = term.length > 0 || activeCategory !== "all";
      var matchedCount = 0;
      var visibleCount = 0;

      toolCards.forEach(function (card) {
        var cat = card.dataset.category || "";
        var featured = card.dataset.featured === "true";
        var searchable = (
          card.textContent + " " + (card.dataset.keywords || "")
        ).toLowerCase();

        var matchesCategory = activeCategory === "all" || cat === activeCategory;
        var matchesTerm = !term || searchable.indexOf(term) !== -1;
        var matches = matchesCategory && matchesTerm;

        if (matches) matchedCount += 1;

        var shouldShow = matches && (isFiltering || isExpanded || featured);
        card.classList.toggle("is-hidden", !shouldShow);
        if (shouldShow) visibleCount += 1;
      });

      if (emptyEl) {
        emptyEl.hidden = matchedCount !== 0;
        emptyEl.style.display = matchedCount === 0 ? "block" : "none";
      }

      if (expandWrap && expandBtn) {
        var showToggle = !isFiltering && matchedCount > featuredCount;
        expandWrap.hidden = !showToggle;
        expandWrap.style.display = showToggle ? "flex" : "none";
        expandBtn.setAttribute("aria-expanded", String(isExpanded));
        var labelSpan = expandBtn.querySelector("span:first-child");
        var arrowSpan = expandBtn.querySelector("span[aria-hidden]");
        if (labelSpan && arrowSpan) {
          labelSpan.textContent = isExpanded
            ? "Show featured " + featuredCount + " tools"
            : "Show all " + totalCount + " governed tools";
          arrowSpan.textContent = isExpanded ? "↑" : "↓";
        } else {
          expandBtn.textContent = isExpanded
            ? "Show featured " + featuredCount + " tools ↑"
            : "Show all " + totalCount + " governed tools ↓";
        }
      }

      if (statusEl) {
        if (!isFiltering && !isExpanded && visibleCount < totalCount) {
          statusEl.textContent =
            "Showing " + visibleCount + " featured of " + totalCount + " tools · filtering locally";
        } else {
          statusEl.textContent =
            "Showing " + visibleCount + " of " + totalCount + " tools · filtering locally";
        }
      }
    };

    var activateTab = function (btn, moveFocus) {
      activeCategory = btn.dataset.filter || "all";
      tabButtons.forEach(function (b) {
        var active = b === btn;
        b.setAttribute("aria-pressed", String(active));
        if (b.getAttribute("role") === "tab") {
          b.setAttribute("aria-selected", String(active));
          b.setAttribute("tabindex", active ? "0" : "-1");
        }
      });
      if (moveFocus) btn.focus();
      renderTools();
    };

    tabButtons.forEach(function (btn, index) {
      btn.addEventListener("click", function () {
        activateTab(btn, false);
      });
      btn.addEventListener("keydown", function (event) {
        var target = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          target = tabButtons[(index + 1) % tabButtons.length];
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          target = tabButtons[(index - 1 + tabButtons.length) % tabButtons.length];
        } else if (event.key === "Home") {
          target = tabButtons[0];
        } else if (event.key === "End") {
          target = tabButtons[tabButtons.length - 1];
        }
        if (!target) return;
        event.preventDefault();
        activateTab(target, true);
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", renderTools);
      searchInput.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && searchInput.value) {
          searchInput.value = "";
          renderTools();
        }
      });
    }

    var heroFinder = document.getElementById("gj-hero-tool-finder");
    var heroQuery = document.getElementById("gj-hero-tool-query");
    var toolkitHeading = document.getElementById("toolkit-heading");
    var allToolsTab = tabButtons.find(function (btn) { return btn.dataset.filter === "all"; });

    if (heroFinder && heroQuery && searchInput && toolkitHeading && allToolsTab) {
      heroFinder.addEventListener("submit", function (event) {
        event.preventDefault();
        // Reuse the same local matcher; a previous category must not hide results.
        searchInput.value = heroQuery.value.trim();
        activateTab(allToolsTab, false);
        toolkitHeading.focus({ preventScroll: true });
        toolkitHeading.scrollIntoView({ block: "start" });
      });
      heroFinder.hidden = false;
    }

    if (expandBtn) {
      expandBtn.addEventListener("click", function () {
        isExpanded = !isExpanded;
        renderTools();
      });
    }

    renderTools();
  }

  function copyText(text) {
    if (!text) return Promise.reject();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject();
      } catch (err) {
        reject(err);
      }
    });
  }

  /* 3. Direct Email Routing Pill Copy Handler */
  var copyStatus = document.getElementById("gj-copy-status");
  document.querySelectorAll(".gj-email-pill").forEach(function (pill) {
    var timer = null;
    pill.addEventListener("click", function () {
      var text = pill.getAttribute("data-copy");
      copyText(text).then(function () {
        pill.classList.add("is-copied");
        if (copyStatus) {
          copyStatus.textContent = "Copied " + text + " to clipboard";
        }
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          pill.classList.remove("is-copied");
        }, 2000);
      }).catch(function () {});
    });
  });

  /* 4. Long-Form Insight Enhancements (Reading Progress, Active TOC & APA 7 Citation) */
  var proseEl = document.querySelector("main .prose");
  var bylineEl = document.querySelector("main .byline");
  if (proseEl && bylineEl) {
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      var bar = document.createElement("div");
      bar.className = "gj-read-progress";
      bar.setAttribute("aria-hidden", "true");
      var barFill = document.createElement("span");
      bar.appendChild(barFill);
      document.body.appendChild(bar);

      var rafPending = false;
      var updateProgress = function () {
        rafPending = false;
        var rect = proseEl.getBoundingClientRect();
        var total = Math.max(1, proseEl.offsetHeight - window.innerHeight * 0.65);
        var passed = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.25));
        barFill.style.width = ((passed / total) * 100).toFixed(1) + "%";
      };
      window.addEventListener("scroll", function () {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(updateProgress);
      }, { passive: true });
      updateProgress();
    }

    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a[href^="#"]'));
    if (tocLinks.length && "IntersectionObserver" in window) {
      var linkMap = {};
      var targets = [];
      tocLinks.forEach(function (link) {
        var id = link.getAttribute("href").slice(1);
        var el = id ? document.getElementById(id) : null;
        if (el) {
          linkMap[id] = link;
          targets.push(el);
        }
      });
      if (targets.length) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            tocLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
            var activeLink = linkMap[entry.target.id];
            if (activeLink) activeLink.setAttribute("aria-current", "true");
          });
        }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
        targets.forEach(function (el) { io.observe(el); });
      }
    }

    if (!bylineEl.querySelector(".byline-cite-btn")) {
      var citeBtn = document.createElement("button");
      citeBtn.type = "button";
      citeBtn.className = "byline-cite-btn";
      citeBtn.textContent = "Copy APA 7 citation";
      var citeStatus = document.createElement("span");
      citeStatus.className = "byline-copy-status";
      citeStatus.setAttribute("role", "status");
      citeStatus.setAttribute("aria-live", "polite");
      bylineEl.appendChild(citeBtn);
      bylineEl.appendChild(citeStatus);

      citeBtn.addEventListener("click", function () {
        var h1 = document.querySelector("main h1");
        var title = h1 ? h1.textContent.trim().replace(/\s+/g, " ") : document.title;
        var canonEl = document.querySelector('link[rel="canonical"]');
        var url = (canonEl && canonEl.href) || window.location.href;
        var rawByline = bylineEl.textContent || "";
        var authorAnchor = bylineEl.querySelector("a");
        var authorText = authorAnchor ? authorAnchor.textContent.trim() : "Gurjas Evidence and Policy Analytics";
        var apaAuthor = /jaskirat\s+singh/i.test(authorText) ? "Singh, J." : authorText;
        var mDate = rawByline.match(/Published\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
        var apaDate = mDate ? mDate[3] + ", " + mDate[2] + " " + mDate[1] : String(new Date().getFullYear());
        var citation = apaAuthor + " (" + apaDate + "). " + title + ". Gurjas Evidence and Policy Analytics. " + url;
        copyText(citation).then(function () {
          citeStatus.textContent = "Copied APA 7 citation";
          window.setTimeout(function () { citeStatus.textContent = ""; }, 2600);
        }).catch(function () {});
      });
    }
  }
})();
