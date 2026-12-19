'use client'

import { useEffect, useRef } from 'react'

/** Main.dc.html: the sun lands at take-off + 1.1s; the header logo fades back at take-off + 1.4s over .6s. */
const BACK_AT = 1400
const BACK_FOR = 600
/** too close to take-off to start a flight without a visible jump */
const MARGIN = 120
/** the header logo hides this much before the sun appears on top of it (two frames) */
const LEAD = 34

/**
 * Client island of the merge hero (MergeHero.tsx). Client only because both jobs need the live layout:
 *
 * 1. The flight. The sun starts on the header logo and flies into the O. Where that is depends on the
 *    header, the breakpoint and the fitted font size, so the offset (--hmg-fx/--hmg-fy) and start scale
 *    (--hmg-fs) are measured here. The CSS animations are the same with and without the flight (their
 *    keyframes read these properties), so nothing restarts; the take-off time comes from the running
 *    animation itself. Only while the sun is still waiting to take off and the hero is the first section,
 *    so a late hydration or a hero lower on the page never jumps. The header logo is hidden from take-off
 *    until the sun has landed (Web Animations, timed on the same document timeline).
 *    `prefers-reduced-motion`: nothing is measured, the CSS shows the settled frame.
 *    Already scrolled past the hero (before or during the wait): no flight, the logo stays.
 * 2. Header fusion. night.css paints the header in the hero's ground whenever this hero is the first
 *    section of the page (a `:has()` rule, so it is right before hydration too). Once the hero has
 *    scrolled out from under the header, `<html data-hmg-off>` hands the light header back; in dark mode
 *    the header stays black until the whole night run (hero, 3/7 band, stacked cards) has gone
 *    (`<html data-hmg-night-off>`).
 */
export function MergeFly() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const hero = ref.current?.closest<HTMLElement>('.hmg')
    if (!hero) return
    const root = document.documentElement
    const header = document.querySelector<HTMLElement>('[data-site-header]')
    const first = hero.closest('main > .hm-hero:first-child') !== null
    const cleanup: (() => void)[] = []
    let live = true
    cleanup.push(() => {
      live = false
    })

    if (first && header) {
      // the night run (night.css): this hero, then the 3/7 band and the stacked cards when they follow it
      const top = hero.parentElement
      const run: Element[] = [hero]
      let next = top?.nextElementSibling ?? null
      if (next?.matches('.pcap')) {
        run.push(next)
        next = next.nextElementSibling
      }
      if (next?.matches('.pst')) run.push(next)
      const seen = new Map<Element, boolean>()
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) seen.set(e.target, e.isIntersecting)
          // light: the header is fused into the hero only; dark: into the whole run
          root.toggleAttribute('data-hmg-off', !seen.get(hero))
          root.toggleAttribute('data-hmg-night-off', !run.some((el) => seen.get(el)))
        },
        { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` },
      )
      run.forEach((el) => io.observe(el))
      cleanup.push(() => {
        io.disconnect()
        root.removeAttribute('data-hmg-off')
        root.removeAttribute('data-hmg-night-off')
      })
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const box = hero.querySelector<HTMLElement>('.hmg-sunbox')
    const scaler = hero.querySelector<HTMLElement>('.hmg-fs')
    const mark = header?.querySelector<HTMLElement>('a[href="/"] img')
    const anim = scaler?.getAnimations()[0]
    if (reduced || !first || !box || !mark || !anim) return () => cleanup.forEach((fn) => fn())

    void anim.ready.then(() => {
      const start = Number(anim.startTime ?? NaN)
      const delay = Number(anim.effect?.getTiming().delay ?? NaN)
      const now = Number(document.timeline.currentTime ?? NaN)
      let takeoff = start + delay
      if (!live || !Number.isFinite(takeoff) || !Number.isFinite(now) || now > takeoff - MARGIN) return
      const from = mark.getBoundingClientRect()
      const to = box.getBoundingClientRect()
      if (to.width <= 0 || from.width <= 0) return
      // Measure against the O's resting position: at hydration the intro carry (heroMotion.css hmCarry)
      // and the line fade-up (hmgUp, 22px) may still be offsetting it, and both have settled by take-off.
      let restX = 0
      let restY = 0
      for (let el = box.parentElement; el && el !== hero; el = el.parentElement) {
        const t = getComputedStyle(el).transform
        if (t && t !== 'none') {
          const m = new DOMMatrixReadOnly(t)
          restX += m.m41
          restY += m.m42
        }
      }
      const dx = from.left + from.width / 2 - (to.left - restX + to.width / 2)
      const dy = from.top + from.height / 2 - (to.top - restY + to.height / 2)
      if (Math.abs(dy) > window.innerHeight * 1.2) return
      // already scrolled past the hero: no flight, the sun springs in place and the logo stays
      const gone = () => hero.getBoundingClientRect().bottom < (header?.offsetHeight ?? 0)
      if (gone()) return
      const vars = ['--hmg-fx', '--hmg-fy', '--hmg-fs', '--hmg-o']
      hero.style.setProperty('--hmg-fx', `${Math.round(dx)}px`)
      hero.style.setProperty('--hmg-fy', `${Math.round(dy)}px`)
      hero.style.setProperty('--hmg-fs', (from.width / to.width).toFixed(3))
      hero.style.setProperty('--hmg-o', '1')

      // the logo is the take-off point: gone from take-off until the sun has landed, then fades back
      // (it goes LEAD ms early, so no frame ever shows the logo and the sun together)
      const total = LEAD + BACK_AT + BACK_FOR
      const hide = mark.animate(
        [{ opacity: 0 }, { opacity: 0, offset: (LEAD + BACK_AT) / total }, { opacity: 1 }],
        { duration: total, easing: 'linear' },
      )
      hide.startTime = takeoff - LEAD
      // the sun passes over the header: the header drops under the hero copy for the flight only
      root.setAttribute('data-hmg-fly', '')
      const cancel = () => {
        hide.cancel()
        for (const p of vars) hero.style.removeProperty(p)
      }
      const onScroll = () => {
        root.removeAttribute('data-hmg-fly')
        // scrolled past the hero before take-off: drop the flight (the sun is still hidden, nothing jumps)
        if (Number(document.timeline.currentTime ?? 0) < takeoff && gone()) cancel()
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      // Keep the logo's clock on the sun's until landing: if the browser restarts the hero's CSS
      // animations (a late stylesheet re-resolving them), take-off moves and the logo must move with it,
      // or the logo shows again while the sun still sits on top of it.
      let current: Animation = anim
      let frame = 0
      const watch = () => {
        const a = scaler.getAnimations()[0]
        if (a && a !== current && a.startTime != null) {
          current = a
          takeoff = Number(a.startTime) + Number(a.effect?.getTiming().delay ?? 0)
          hide.startTime = takeoff - LEAD
        }
        if (Number(document.timeline.currentTime ?? 0) > takeoff + 1400) {
          root.removeAttribute('data-hmg-fly')
          window.removeEventListener('scroll', onScroll)
          return
        }
        frame = requestAnimationFrame(watch)
      }
      frame = requestAnimationFrame(watch)
      cleanup.push(() => {
        cancelAnimationFrame(frame)
        window.removeEventListener('scroll', onScroll)
        root.removeAttribute('data-hmg-fly')
        cancel()
      })
    })

    return () => cleanup.forEach((fn) => fn())
  }, [])

  return <span ref={ref} hidden />
}
