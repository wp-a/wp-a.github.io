(() => {
  const hero = document.querySelector('[data-creator-hero]');
  if (!hero) return;

  const title = hero.querySelector('[data-creator-title]');
  const portrait = hero.querySelector('[data-creator-portrait]');
  const action = hero.querySelector('[data-hero-action]');
  const revealTargets = [...document.querySelectorAll('[data-reveal]')];
  const projectScenes = [...document.querySelectorAll('[data-project-scene]')];
  const reelRows = [...document.querySelectorAll('[data-reel-row]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine) and (min-width: 761px)');

  const motionKeys = [
    'portraitX',
    'portraitY',
    'titleX',
    'titleY',
    'actionX',
    'actionY',
    'lightX',
    'lightY',
  ];

  const state = {
    portraitX: 0,
    portraitY: 0,
    titleX: 0,
    titleY: 0,
    actionX: 0,
    actionY: 0,
    lightX: 50,
    lightY: 38,
    targetPortraitX: 0,
    targetPortraitY: 0,
    targetTitleX: 0,
    targetTitleY: 0,
    targetActionX: 0,
    targetActionY: 0,
    targetLightX: 50,
    targetLightY: 38,
    frame: 0,
    pointerActive: false,
  };

  let revealObserver = null;
  let sceneObserver = null;
  let reelDragCleanups = [];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const renderMotion = () => {
    motionKeys.forEach((key) => {
      const targetKey = `target${key[0].toUpperCase()}${key.slice(1)}`;
      state[key] += (state[targetKey] - state[key]) * 0.12;
    });

    portrait?.style.setProperty('--portrait-x', `${state.portraitX.toFixed(2)}px`);
    portrait?.style.setProperty('--portrait-y', `${state.portraitY.toFixed(2)}px`);
    portrait?.style.setProperty('--light-x', `${state.lightX.toFixed(2)}%`);
    portrait?.style.setProperty('--light-y', `${state.lightY.toFixed(2)}%`);
    title?.style.setProperty('--title-x', `${state.titleX.toFixed(2)}px`);
    title?.style.setProperty('--title-y', `${state.titleY.toFixed(2)}px`);
    action?.style.setProperty('--action-x', `${state.actionX.toFixed(2)}px`);
    action?.style.setProperty('--action-y', `${state.actionY.toFixed(2)}px`);

    const stillMoving = motionKeys.some((key) => {
      const targetKey = `target${key[0].toUpperCase()}${key.slice(1)}`;
      return Math.abs(state[targetKey] - state[key]) > 0.04;
    });

    state.frame = stillMoving ? requestAnimationFrame(renderMotion) : 0;
  };

  const queueMotionFrame = () => {
    if (!state.frame) state.frame = requestAnimationFrame(renderMotion);
  };

  const resetHeroMotion = () => {
    state.targetPortraitX = 0;
    state.targetPortraitY = 0;
    state.targetTitleX = 0;
    state.targetTitleY = 0;
    state.targetLightX = 50;
    state.targetLightY = 38;
    queueMotionFrame();
  };

  const resetActionMotion = () => {
    state.targetActionX = 0;
    state.targetActionY = 0;
    queueMotionFrame();
  };

  const resetAllMotion = () => {
    resetHeroMotion();
    resetActionMotion();
  };

  const handleHeroPointerMove = (event) => {
    const rect = hero.getBoundingClientRect();
    const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

    state.targetPortraitX = clamp(normalizedX * 8, -8, 8);
    state.targetPortraitY = clamp(normalizedY * 6, -6, 6);
    state.targetTitleX = clamp(normalizedX * -3, -3, 3);
    state.targetTitleY = clamp(normalizedY * -2, -2, 2);
    state.targetLightX = clamp(50 + normalizedX * 12, 38, 62);
    state.targetLightY = clamp(38 + normalizedY * 8, 30, 46);
    queueMotionFrame();
  };

  const handleActionPointerMove = (event) => {
    if (!action) return;
    const rect = action.getBoundingClientRect();
    const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

    state.targetActionX = clamp(normalizedX * 7, -7, 7);
    state.targetActionY = clamp(normalizedY * 5, -5, 5);
    queueMotionFrame();
  };

  const disablePointerMotion = () => {
    if (state.pointerActive) {
      hero.removeEventListener('pointermove', handleHeroPointerMove);
      hero.removeEventListener('pointerleave', resetHeroMotion);
      action?.removeEventListener('pointermove', handleActionPointerMove);
      action?.removeEventListener('pointerleave', resetActionMotion);
      window.removeEventListener('blur', resetAllMotion);
      state.pointerActive = false;
    }
    resetAllMotion();
  };

  const syncPointerMotion = () => {
    const shouldRun = Boolean(portrait) && finePointer.matches && !reducedMotion.matches;
    if (!shouldRun) {
      disablePointerMotion();
      return;
    }

    if (state.pointerActive) return;
    hero.addEventListener('pointermove', handleHeroPointerMove, { passive: true });
    hero.addEventListener('pointerleave', resetHeroMotion);
    action?.addEventListener('pointermove', handleActionPointerMove, { passive: true });
    action?.addEventListener('pointerleave', resetActionMotion);
    window.addEventListener('blur', resetAllMotion);
    state.pointerActive = true;
  };

  const disableReelDrag = () => {
    reelDragCleanups.forEach((removeListeners) => removeListeners());
    reelDragCleanups = [];
    reelRows.forEach((row) => row.classList.remove('is-dragging'));
  };

  const setupReelDrag = () => {
    disableReelDrag();
    if (!finePointer.matches) return;

    reelDragCleanups = reelRows.map((row) => {
      let dragState = null;
      let suppressClick = false;

      const handlePointerDown = (event) => {
        if (event.button !== 0) return;
        dragState = {
          pointerId: event.pointerId,
          startX: event.clientX,
          scrollLeft: row.scrollLeft,
          moved: false,
        };
        row.setPointerCapture?.(event.pointerId);
      };

      const handlePointerMove = (event) => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        const distance = event.clientX - dragState.startX;
        if (!dragState.moved && Math.abs(distance) > 4) {
          dragState.moved = true;
          row.classList.add('is-dragging');
        }
        if (!dragState.moved) return;
        row.scrollLeft = dragState.scrollLeft - distance;
        event.preventDefault();
      };

      const finishDrag = (event) => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        suppressClick = dragState.moved;
        dragState = null;
        row.classList.remove('is-dragging');
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      };

      const handleClick = (event) => {
        if (!suppressClick) return;
        event.preventDefault();
        event.stopPropagation();
      };

      const preventNativeDrag = (event) => event.preventDefault();

      row.addEventListener('pointerdown', handlePointerDown);
      row.addEventListener('pointermove', handlePointerMove);
      row.addEventListener('pointerup', finishDrag);
      row.addEventListener('pointercancel', finishDrag);
      row.addEventListener('lostpointercapture', finishDrag);
      row.addEventListener('click', handleClick, true);
      row.addEventListener('dragstart', preventNativeDrag);

      return () => {
        row.removeEventListener('pointerdown', handlePointerDown);
        row.removeEventListener('pointermove', handlePointerMove);
        row.removeEventListener('pointerup', finishDrag);
        row.removeEventListener('pointercancel', finishDrag);
        row.removeEventListener('lostpointercapture', finishDrag);
        row.removeEventListener('click', handleClick, true);
        row.removeEventListener('dragstart', preventNativeDrag);
      };
    });
  };

  const handlePointerCapability = () => {
    syncPointerMotion();
    setupReelDrag();
  };

  const setupRevealObserver = () => {
    revealObserver?.disconnect();
    revealObserver = null;

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      revealTargets.forEach((target) => target.classList.add('is-visible'));
      return;
    }

    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver?.unobserve(entry.target);
      });
    }, {
      rootMargin: '0px 0px -10% 0px',
      threshold: 0.12,
    });

    revealTargets.forEach((target) => revealObserver.observe(target));
  };

  const setupSceneObserver = () => {
    sceneObserver?.disconnect();
    sceneObserver = null;

    if (!projectScenes.length) return;

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      projectScenes.forEach((scene) => scene.classList.add('is-active'));
      return;
    }

    projectScenes.forEach((scene, index) => {
      scene.classList.toggle('is-active', index === 0);
    });

    const visibility = new Map(projectScenes.map((scene) => [scene, 0]));
    sceneObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => visibility.set(entry.target, entry.intersectionRatio));

      let activeScene = null;
      let activeRatio = 0;
      visibility.forEach((ratio, scene) => {
        if (ratio > activeRatio) {
          activeScene = scene;
          activeRatio = ratio;
        }
      });

      if (!activeScene) return;
      projectScenes.forEach((scene) => scene.classList.toggle('is-active', scene === activeScene));
    }, {
      rootMargin: '-18% 0px -32% 0px',
      threshold: [0.25, 0.45, 0.65, 0.8],
    });

    projectScenes.forEach((scene) => sceneObserver.observe(scene));
  };

  const handleMotionPreference = () => {
    syncPointerMotion();
    setupRevealObserver();
    setupSceneObserver();
  };

  const cleanup = () => {
    disablePointerMotion();
    disableReelDrag();
    revealObserver?.disconnect();
    sceneObserver?.disconnect();
    reducedMotion.removeEventListener('change', handleMotionPreference);
    finePointer.removeEventListener('change', handlePointerCapability);
    if (state.frame) cancelAnimationFrame(state.frame);
    state.frame = 0;
  };

  document.documentElement.classList.add('motion-ready');
  requestAnimationFrame(() => hero.classList.add('is-ready'));
  setupRevealObserver();
  setupSceneObserver();
  handlePointerCapability();

  reducedMotion.addEventListener('change', handleMotionPreference);
  finePointer.addEventListener('change', handlePointerCapability);
  window.addEventListener('pagehide', cleanup, { once: true });
})();
