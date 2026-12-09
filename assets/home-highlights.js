(() => {
  const rail = document.querySelector('[data-home-highlights]');
  if (!rail) return;
  const links = [...rail.querySelectorAll('.ih-highlights-list li')];
  const controls = rail.querySelector('[data-highlight-controls]');
  const pause = rail.querySelector('[data-highlight-pause]');
  const next = rail.querySelector('[data-highlight-next]');
  const count = rail.querySelector('[data-highlight-count]');
  const status = rail.querySelector('[data-highlight-status]');
  if (links.length < 2 || !controls || !pause || !next || !count || !status) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let paused = false;
  let hovered = false;
  let timer;

  function show(index, announce = false) {
    current = index;
    links.forEach((item, i) => {
      item.toggleAttribute('data-current', i === current);
      item.setAttribute('aria-hidden', String(i !== current));
    });
    count.textContent = `· ${current + 1} / ${links.length}`;
    if (announce) status.textContent = links[current].textContent.trim();
  }
  function arm() {
    window.clearTimeout(timer);
    if (paused || reduced.matches || hovered || rail.contains(document.activeElement) || document.hidden) return;
    timer = window.setTimeout(() => {
      show((current + 1) % links.length);
      arm();
    }, 7000);
  }
  function syncMotion() {
    pause.hidden = reduced.matches;
    arm();
  }

  show(0);
  rail.setAttribute('data-rotator', '');
  controls.hidden = false;
  count.hidden = false;
  next.addEventListener('click', () => {
    show((current + 1) % links.length, true);
    arm();
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', paused ? 'Play highlights' : 'Pause highlights');
    arm();
  });
  rail.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') {
      hovered = true;
      arm();
    }
  });
  rail.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') {
      hovered = false;
      arm();
    }
  });
  rail.addEventListener('focusin', arm);
  rail.addEventListener('focusout', () => window.setTimeout(arm, 0));
  document.addEventListener('visibilitychange', arm);
  reduced.addEventListener('change', syncMotion);
  syncMotion();
})();
