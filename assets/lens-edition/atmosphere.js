/* A single ambient pass as each panel comes into view. The rest state is static. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) if (isIntersecting) {
      target.setAttribute('data-ambient-entered','');
      observer.unobserve(target);
    }
  }, {threshold:.18});
  document.querySelectorAll('.gj-atmosphere').forEach(el=>observer.observe(el));
})();
