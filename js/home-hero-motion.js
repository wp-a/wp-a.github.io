(() => {
  'use strict'

  const heroSelector = '#page-header.full_page'
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const finePointer = window.matchMedia('(pointer: fine)')
  const maxShift = 6

  let hero = null
  let frameId = 0
  let nextX = 0
  let nextY = 0

  const applyPosition = () => {
    frameId = 0
    if (!hero) return

    hero.style.setProperty('--wp-hero-shift-x', `${nextX.toFixed(2)}px`)
    hero.style.setProperty('--wp-hero-shift-y', `${nextY.toFixed(2)}px`)
  }

  const schedulePosition = (x, y) => {
    nextX = x
    nextY = y
    if (!frameId) frameId = window.requestAnimationFrame(applyPosition)
  }

  const onPointerMove = event => {
    if (!hero) return

    const rect = hero.getBoundingClientRect()
    const offsetX = ((event.clientX - rect.left) / rect.width - 0.5) * maxShift * 2
    const offsetY = ((event.clientY - rect.top) / rect.height - 0.5) * maxShift * 2
    const x = Math.max(-6, Math.min(6, offsetX))
    const y = Math.max(-6, Math.min(6, offsetY))

    hero.dataset.homeHeroMotion = 'active'
    schedulePosition(x, y)
  }

  const onPointerLeave = () => {
    if (!hero) return
    hero.dataset.homeHeroMotion = 'ready'
    schedulePosition(0, 0)
  }

  const destroy = () => {
    if (hero) {
      hero.removeEventListener('pointermove', onPointerMove)
      hero.removeEventListener('pointerleave', onPointerLeave)
      hero.style.setProperty('--wp-hero-shift-x', '0px')
      hero.style.setProperty('--wp-hero-shift-y', '0px')
      delete hero.dataset.homeHeroMotion
    }

    if (frameId) window.cancelAnimationFrame(frameId)
    frameId = 0
    nextX = 0
    nextY = 0
    hero = null
  }

  const init = () => {
    destroy()
    hero = document.querySelector(heroSelector)
    if (!hero) return

    const canTrack = window.innerWidth > 768 && finePointer.matches && !reducedMotion.matches
    hero.dataset.homeHeroMotion = canTrack ? 'ready' : 'static'
    if (!canTrack) return

    hero.addEventListener('pointermove', onPointerMove, { passive: true })
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true })
  } else {
    init()
  }

  document.addEventListener('pjax:send', destroy)
  document.addEventListener('pjax:complete', init)
})()
