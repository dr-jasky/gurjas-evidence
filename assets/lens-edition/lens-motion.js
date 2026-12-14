(() => {
  const visual = document.querySelector('.visual');
  const control = visual?.querySelector('.lens-motion');
  if (!control) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let tilted = false, raf = 0;
  function set(x = 0, y = 0, scale = 1) {
    visual.style.setProperty('--lens-x', x + 'deg');
    visual.style.setProperty('--lens-y', y + 'deg');
    visual.style.setProperty('--lens-scale', scale);
  }
  function rest() {
    cancelAnimationFrame(raf);
    visual.removeAttribute('data-tracking');
    tilted ? set(5, -14, 1.045) : set();
  }
  function preferences() {
    if (reduced.matches && document.activeElement === control) document.querySelector('#inspect')?.focus({preventScroll:true});
    visual.classList.toggle('lens-responsive', !reduced.matches);
    control.hidden = reduced.matches;
    tilted = false;
    control.setAttribute('aria-pressed', 'false');
    rest();
  }
  visual.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse' || event.target.closest('button')) return;
    cancelAnimationFrame(raf);
    const b = visual.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const x = Math.min(1, Math.max(0, (event.clientX - b.left) / b.width));
    const y = Math.min(1, Math.max(0, (event.clientY - b.top) / b.height));
    raf = requestAnimationFrame(() => {
      visual.setAttribute('data-tracking', '');
      set((.5 - y) * 13, (x - .5) * 18, 1.035);
    });
  }, {passive:true});
  visual.addEventListener('pointerleave', rest, {passive:true});
  control.addEventListener('pointerenter', rest, {passive:true});
  control.addEventListener('click', () => {
    if (reduced.matches) return;
    tilted = !tilted;
    control.setAttribute('aria-pressed', String(tilted));
    rest();
  });
  reduced.addEventListener?.('change', preferences);
  preferences();
})();
