(function () {
  'use strict';

  let activeExplorer = null;

  function destroy() {
    if (!activeExplorer) return;

    const { root, search, clear, toggle, onInput, onClear, onToggle } = activeExplorer;
    search.removeEventListener('input', onInput);
    clear.removeEventListener('click', onClear);
    if (toggle) toggle.removeEventListener('click', onToggle);
    root.removeAttribute('data-enhanced');
    activeExplorer = null;
  }

  function init() {
    destroy();

    const root = document.querySelector('[data-tag-explorer]');
    if (!root) return;

    const search = root.querySelector('[data-tag-search]');
    const clear = root.querySelector('[data-tag-clear]');
    const toggle = root.querySelector('[data-tag-toggle]');
    const toggleLabel = root.querySelector('[data-tag-toggle-label]');
    const status = root.querySelector('[data-tag-status]');
    const items = Array.from(root.querySelectorAll('.tag-cloud__item'));
    const visibleLimit = Number(root.dataset.visibleLimit) || 24;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let expanded = false;

    if (!search || !clear || !status) return;

    root.dataset.enhanced = 'true';
    root.toggleAttribute('data-reduced-motion', reducedMotion);

    function render() {
      const query = search.value.trim().toLocaleLowerCase();
      let visibleCount = 0;

      items.forEach((item, index) => {
        const matches = !query || item.dataset.tagName.includes(query);
        const withinInitialSet = index < visibleLimit;
        const visible = matches && (Boolean(query) || expanded || withinInitialSet);
        item.hidden = !visible;
        item.classList.toggle('is-match', Boolean(query) && matches);
        if (visible) visibleCount += 1;
      });

      clear.hidden = !query;
      status.textContent = query
        ? `找到 ${visibleCount} 个标签`
        : `显示 ${visibleCount} / ${items.length} 个标签`;

      if (toggle) {
        toggle.hidden = Boolean(query);
        toggle.setAttribute('aria-expanded', String(expanded));
        toggleLabel.textContent = expanded ? '收起标签' : '查看全部标签';
        toggle.querySelector('i')?.classList.toggle('fa-chevron-up', expanded);
        toggle.querySelector('i')?.classList.toggle('fa-chevron-down', !expanded);
      }
    }

    const onInput = () => render();
    const onClear = () => {
      search.value = '';
      search.focus({ preventScroll: true });
      render();
    };
    const onToggle = () => {
      expanded = !expanded;
      render();
    };

    search.addEventListener('input', onInput);
    clear.addEventListener('click', onClear);
    if (toggle) toggle.addEventListener('click', onToggle);

    activeExplorer = { root, search, clear, toggle, onInput, onClear, onToggle };
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  document.addEventListener('pjax:send', destroy);
  document.addEventListener('pjax:complete', init);
})();
