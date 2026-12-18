'use client'

import { useEffect, useRef } from 'react'

/** Main.dc.html: the sun lands at take-off + 1.1s; the header logo fades back at take-off + 1.4s over .6s. */
const BACK_AT = 1400
const BACK_FOR = 600
/** too close to take-off to start a flight without a visible jump */
const MARGIN = 120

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
 * 2. Header fusion. mergeHero.css paints the header in the hero's ground whenever this hero is the first
 *    section of the page (a `:has()` rule, so it is right before hydration too); once the hero has
 *    scrolled out from under the header, `<html data-hmg-off>` hands the header back to the site style.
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
      const io = new IntersectionObserver(
        ([entry]) => root.toggleAttribute('data-hmg-off', !entry.isIntersecting),
        { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` },
      )
      io.observe(hero)
      cleanup.push(() => {
        io.disconnect()
        root.removeAttribute('data-hmg-off')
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
      const takeoff = start + delay
      if (!live || !Number.isFinite(takeoff) || !Number.isFinite(now) || now > takeoff - MARGIN) return
      const from = mark.getBoundingClientRect()
      const to = box.getBoundingClientRect()
      if (to.width <= 0 || from.width <= 0) return
      const dx = from.left + from.width / 2 - (to.left + to.width / 2)
      // the intro carries the copy column up (heroMotion.css hmCarry) and is done by take-off: measure
      // against the O's resting position, not where the carry has it right now
      const carry = hero.querySelector<HTMLElement>('.hm-copy')
      const lift = carry ? new DOMMatrixReadOnly(getComputedStyle(carry).transform).m42 : 0
      const dy = from.top + from.height / 2 - (to.top - lift + to.height / 2)
      if (Math.abs(dy) > window.innerHeight * 1.2) return
      hero.style.setProperty('--hmg-fx', `${Math.round(dx)}px`)
      hero.style.setProperty('--hmg-fy', `${Math.round(dy)}px`)
      hero.style.setProperty('--hmg-fs', (from.width / to.width).toFixed(3))
      hero.style.setProperty('--hmg-o', '1')

      // the logo is the take-off point: gone from take-off until the sun has landed, then fades back
      const total = BACK_AT + BACK_FOR
      const hide = mark.animate(
        [{ opacity: 0 }, { opacity: 0, offset: BACK_AT / total }, { opacity: 1 }],
        { duration: total, easing: 'linear' },
      )
      hide.startTime = takeoff
      // the sun passes over the header: the header drops under the hero copy for the flight only
      root.setAttribute('data-hmg-fly', '')
      const done = window.setTimeout(() => root.removeAttribute('data-hmg-fly'), takeoff + 1400 - now)
      const off = () => root.removeAttribute('data-hmg-fly')
      window.addEventListener('scroll', off, { once: true, passive: true })
      cleanup.push(() => {
        window.clearTimeout(done)
        window.removeEventListener('scroll', off)
        hide.cancel()
        off()
        for (const p of ['--hmg-fx', '--hmg-fy', '--hmg-fs', '--hmg-o']) hero.style.removeProperty(p)
      })
    })

    return () => cleanup.forEach((fn) => fn())
  }, [])

  return <span ref={ref} hidden />
}
