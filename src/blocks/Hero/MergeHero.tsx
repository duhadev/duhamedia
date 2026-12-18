import React, { useId } from 'react'

import type { BlockData } from '@/blocks/types'
import { ButtonLink, Container, Section } from '@/components/ui'
import { cx } from '@/lib/cx'

import { HeroMotion } from './HeroMotion'
import { MergeFly } from './MergeFly'
import { mergeLockup, type MergeLine } from './mergeLines'
import '@/components/night/night.css'
import './mergeHero.css'

export type MergeScheme = 'dark' | 'light'

/** `heroStyle: 'merge'` renders for the typographic layout at the default size (no form: the form heroes return earlier). */
export function mergeFits(props: BlockData<'hero'>): boolean {
  return (props.variant ?? 'typographic') === 'typographic' && props.size !== 'compact' && Boolean(props.heading?.trim())
}

/**
 * Hero `heroStyle: 'merge'` ("The merge", locked 2026-12-18; design-reference/home-merge-2026-12-18
 * Main.dc.html = black, LockedWhite.dc.html = white). The headline is a lockup: the statement one word
 * per line, the accent phrase the wine line, the last word giant with the wine sun as its O. Every line
 * is fitted to its column's width (mergeLines.ts + mergeHero.css).
 *
 * Black under `prefers-color-scheme: dark`, white otherwise: this hero only (and the site header while
 * it is fused into this hero). `previewScheme` (showcase only, not a field) pins one of the two.
 *
 * Phones: the design's single column. From md: a spread on the same lockup language, the statement on
 * the left (5/12) and THEN WE + GR(sun)W. on the right (7/12), bottoms aligned; paragraph under the left
 * block, buttons under the right one; the hero stops short of the screen so the 3/7 band shows.
 *
 * Every word comes from the block's fields. Server component; the client island is MergeFly (the sun's
 * flight from the header logo + the header fusion) inside HeroMotion (intro hand-off timing).
 */
export function MergeHero({
  eyebrow,
  heading,
  accentPhrase,
  body,
  pricingNote,
  ctas,
  previewScheme,
}: BlockData<'hero'> & { previewScheme?: MergeScheme }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const lockup = mergeLockup(heading ?? '', accentPhrase)
  const paragraph = [body?.trim(), pricingNote?.trim()].filter(Boolean).join(' ')
  const buttons = (ctas ?? []).slice(0, 2)
  const eyebrowText = eyebrow?.trim()

  // fade-up stagger (design: .05/.12/.19/.3/.38s per line, then .5 paragraph / .6 buttons)
  let n = 0
  const next = () => ({ '--hmg-d': `${50 + 70 * n++}ms` }) as React.CSSProperties
  const line = (l: MergeLine, i: number, cls: string) => (
    <span key={i} className={cx('hmg-line hmg-fade', cls)} style={{ ...next(), '--em': l.em } as React.CSSProperties}>
      {l.text}{' '}
    </span>
  )

  return (
    <HeroMotion>
      <Section tone="light" pad="none" ground="fixed" className="hmg relative overflow-x-clip" data-scheme={previewScheme}>
        <div aria-hidden="true" className="hmg-dots pointer-events-none absolute inset-0 z-0" />
        <Container className="hmg-wrap hm-copy relative z-10">
          {eyebrowText ? (
            <p className="hmg-eyebrow hmg-fade m-0 text-label uppercase tracking-eyebrow" style={{ '--hmg-d': '0ms' } as React.CSSProperties}>
              {eyebrowText}
            </p>
          ) : null}
          <div className="hmg-fit">
            <h1 className="hmg-h1 m-0 font-display font-normal uppercase">
              <span className="hmg-left">{lockup.statement.map((l, i) => line(l, i, 'hmg-s'))}</span>
              <span className="hmg-right">
                {lockup.accent.map((l, i) => line(l, i, 'hmg-a'))}
                {lockup.tail.map((l, i) => line(l, i, 'hmg-s hmg-r'))}
                {lockup.sun ? (
                  <span className="hmg-line hmg-sunline hmg-fade" style={{ ...next(), '--em': lockup.sun.em } as React.CSSProperties}>
                    {lockup.sun.before}
                    <span className={cx('hmg-o', !lockup.sun.o && 'hmg-o-extra')}>
                      {lockup.sun.o}
                      <Sun uid={uid} />
                    </span>
                    {lockup.sun.after}
                  </span>
                ) : null}
              </span>
            </h1>
          </div>
          {paragraph ? (
            <p className="hmg-body hmg-fade m-0 whitespace-pre-line text-body-mobile font-medium md:text-body" style={{ '--hmg-d': '500ms' } as React.CSSProperties}>
              {paragraph}
            </p>
          ) : null}
          {buttons.length ? (
            <div className="hmg-ctas hmg-fade flex gap-2.5 md:gap-3.5" style={{ '--hmg-d': '600ms' } as React.CSSProperties}>
              {buttons.map((cta, i) => (
                <ButtonLink
                  key={cta.id ?? i}
                  link={cta.link}
                  variant={i === 0 ? 'primary' : 'ghost'}
                  size="md"
                  className={cx('min-w-0 flex-1 md:flex-none', i === 0 ? 'hmg-cta1' : 'hmg-cta2')}
                />
              ))}
            </div>
          ) : null}
        </Container>
        <MergeFly />
      </Section>
    </HeroMotion>
  )
}

/**
 * The wine sun (the logo as geometry: a circle clip over four bands, Main.dc.html). `.hmg-sunbox` is the
 * settled box (measured by MergeFly); the three nested spans carry the flight (x, y on different eases =
 * a curved path) and the spring scale; the bands snap in from alternate sides.
 */
function Sun({ uid }: { uid: string }) {
  const clip = `hmg-clip-${uid}`
  return (
    <span aria-hidden="true" className="hmg-sunbox">
      <span className="hmg-fx">
        <span className="hmg-fy">
          <span className="hmg-fs">
            <span className="hmg-glow" />
            <svg viewBox="16 16 281 281" className="hmg-svg" focusable="false">
              <defs>
                <clipPath id={clip}>
                  <circle cx="156.5" cy="156.5" r="140.5" />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clip})`} className="hmg-bands">
                <rect className="hmg-lk" x="0" y="16" width="313" height="56" />
                <rect className="hmg-lr" x="0" y="81" width="313" height="63" />
                <rect className="hmg-lk" x="0" y="153" width="313" height="66" />
                <rect className="hmg-lr" x="0" y="228" width="313" height="69" />
              </g>
            </svg>
          </span>
        </span>
      </span>
    </span>
  )
}
