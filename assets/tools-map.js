(() => {
  if (!window.matchMedia('(min-width: 901px)').matches) return;
  for (const branch of document.querySelectorAll('#research-tool-map .gwt-branch')) {
    branch.open = true;
  }
})();
