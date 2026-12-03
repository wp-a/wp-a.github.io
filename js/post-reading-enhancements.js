/**
 * Article reading progress bar + mobile active-chapter quick-jump pill.
 * PJAX-safe, rAF-throttled, respects prefers-reduced-motion.
 */
(function () {
  'use strict';

  let cleanup = null;

  function destroy() {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    const bar = document.getElementById('wp-reading-progress');
    if (bar) bar.remove();
    const pill = document.getElementById('wp-mobile-chapter-pill');
    if (pill) pill.remove();
  }

  function init() {
    destroy();

    const article = document.querySelector('#post #article-container');
    if (!article) return;

    const bar = document.createElement('div');
    bar.id = 'wp-reading-progress';
    bar.className = 'wp-reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.className = 'wp-reading-progress__fill';
    bar.appendChild(fill);
    document.body.appendChild(bar);

    const headings = Array.from(article.querySelectorAll('h2, h3')).filter(
      (h) => h.textContent && h.textContent.trim().length > 0
    );

    let pill = null;
    let pillTitle = null;
    let pillPct = null;

    if (headings.length >= 2) {
      pill = document.createElement('button');
      pill.id = 'wp-mobile-chapter-pill';
      pill.type = 'button';
      pill.className = 'wp-mobile-chapter-pill';
      pill.setAttribute('aria-label', '打开文章目录跳转章节');
      pill.innerHTML =
        '<i class="fas fa-list-ul" aria-hidden="true"></i>' +
        '<span class="wp-mobile-chapter-pill__title"></span>' +
        '<span class="wp-mobile-chapter-pill__pct">0%</span>';
      pillTitle = pill.querySelector('.wp-mobile-chapter-pill__title');
      pillPct = pill.querySelector('.wp-mobile-chapter-pill__pct');

      pill.addEventListener('click', () => {
        const tocBtn = document.getElementById('mobile-toc-button');
        if (tocBtn) {
          tocBtn.click();
          return;
        }
        const toc = document.getElementById('card-toc');
        if (toc) toc.classList.toggle('open');
      });

      document.body.appendChild(pill);
    }

    let frameId = 0;

    function update() {
      frameId = 0;
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.max(0, -rect.top + window.innerHeight * 0.2);
      const ratio = Math.max(0, Math.min(1, passed / total));
      const pct = Math.round(ratio * 100);

      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      bar.classList.toggle('is-visible', window.scrollY > 120);

      if (pill && pillTitle && pillPct) {
        const showPill = window.innerWidth <= 900 && rect.top < 120 && rect.bottom > 180;
        pill.classList.toggle('is-visible', showPill);
        if (showPill) {
          let activeHeading = headings[0];
          for (let i = 0; i < headings.length; i += 1) {
            if (headings[i].getBoundingClientRect().top <= 130) {
              activeHeading = headings[i];
            } else {
              break;
            }
          }
          pillTitle.textContent = activeHeading.textContent.trim();
          pillPct.textContent = `${pct}%`;
        }
      }
    }

    const onScroll = () => {
      if (!frameId) frameId = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  document.addEventListener('pjax:send', destroy);
  document.addEventListener('pjax:complete', init);
})();
