import React from 'react'

import type { BlockData } from '@/blocks/types'
import { AccentHeadline, ButtonLink, Container, DotMatrix, Section } from '@/components/ui'
import { cx } from '@/lib/cx'

import { glanceRows } from './HeroGlance'
import { HeroEyebrow } from './HeroEyebrow'
import { HeroMotion } from './HeroMotion'
import { LOGO_MASK } from './logoMask'
import { regimentDelay } from './regiment'
import './fullBleedSun.css'

/**
 * Hero `heroStyle: 'full-bleed-sun'` (typographic variant, default size, no form). Direction A of the
 * 2026-12-17 hero study ("Build A"): a horizon composition. The mark is screen-sized and rises out of the
 * hero's bottom edge (the hairline above the next section reads as the horizon); the copy is centred
 * above it and never sits on the wine. The hero fills the first screen at every width.
 *
 * Every word on screen comes from the block's fields, in the standard hero's order. Motion is the
 * standard hero's (HeroMotion + heroMotion.css: dot matrix, sunrise, four-band fan, pulse ring, word
 * rise, regiment), so `prefers-reduced-motion` switches it off the same way. Server component; the only
 * client island is HeroMotion.
 */

/** The composition has no column for these, so a hero that fills any of them keeps the standard style. */
export function fullBleedSunFits(props: BlockData<'hero'>): boolean {
  return (
    (props.variant ?? 'typographic') === 'typographic' &&
    props.size !== 'compact' &&
    props.geometry !== false &&
    !(props.stats ?? []).length &&
    !(props.phaseStrip ?? []).length &&
    !glanceRows(props.glance).length &&
    !(props.callouts ?? []).some((c) => c.label?.trim() && c.text?.trim()) &&
    !(props.breadcrumb ?? []).some((c) => c.label?.trim())
  )
}

export function FullBleedSunHero({
  eyebrow,
  heading,
  accentPhrase,
  accentLine,
  accentWine,
  badge,
  body,
  pricingNote,
  ctas,
  subNote,
  proofLine,
  verticalMicrocopy,
  ratingText,
}: BlockData<'hero'> & { ratingText: string }) {
  const badgeText = badge?.show !== false ? badge?.text?.trim() : ''
  const paragraph = [body?.trim(), pricingNote?.trim()].filter(Boolean).join(' ')
  const buttons = (ctas ?? []).slice(0, 2)
  const eyebrowText = [eyebrow?.trim(), ratingText].filter(Boolean).join(' · ')
  const proof = proofLine?.trim()
  const micro = verticalMicrocopy?.trim()
  const hasAccent = Boolean(accentPhrase?.trim())
  // "Accent on its own line": own line at every width. "Accent in wine, inline": inline on phones and
  // tablets, its own line from lg, where the centred two-line headline carries the screen.
  const accentBreak = hasAccent && (accentLine === true || accentWine === true)

  // Load-in regiment (heroMotion.css), same slot order as the standard hero.
  let slotIndex = 0
  const nextSlot = (): React.CSSProperties => ({ '--r': `${regimentDelay(slotIndex++)}ms` }) as React.CSSProperties
  const badgeSlot = badgeText ? nextSlot() : undefined
  const paragraphSlot = paragraph ? nextSlot() : undefined
  const buttonsSlot = buttons.length ? nextSlot() : undefined
  const microSlot = buttonsSlot ?? ({ '--r': `${regimentDelay(slotIndex)}ms` } as React.CSSProperties)
  const subNoteSlot = subNote ? nextSlot() : undefined
  const proofSlot = proof ? nextSlot() : undefined

  return (
    <HeroMotion>
      <Section tone="light" pad="none" ground="fixed" className="hfs relative flex flex-col overflow-hidden">
        <DotMatrix fade="corner" intensity="strong" className="hm-dots hfs-dots" />
        <div aria-hidden="true" className="hm-pulse pointer-events-none absolute inset-0 z-0" />
        <div aria-hidden="true" className="hm-sun hfs-sun pointer-events-none absolute left-1/2 z-0 -translate-x-1/2">
          {/* the masked mark, split into its four bands (heroMotion.css) so each can move */}
          <div className="hm-sun-core absolute inset-0">
            {([1, 2, 3, 4] as const).map((n) => (
              <span key={n} style={LOGO_MASK} className={`hm-band hm-b${n} absolute inset-0 bg-ground-accent`} />
            ))}
          </div>
        </div>
        {micro ? (
          <span
            aria-hidden="true"
            className="hm-side pointer-events-none absolute top-[38%] left-6 z-10 hidden origin-top-left whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.2em] text-gray-warm lg:block lg:[transform:rotate(-90deg)_translateX(-50%)_translateY(-100%)]"
          >
            {micro}
          </span>
        ) : null}
        <Container className="hm-copy relative z-10 pt-9 text-center md:pt-16 lg:pt-[clamp(3rem,7svh,5rem)]">
          {eyebrowText ? (
            <HeroEyebrow motion disc={false} className="flex justify-center">
              {eyebrowText}
            </HeroEyebrow>
          ) : null}
          <AccentHeadline
            text={heading}
            accent={accentPhrase}
            accentColor={accentBreak ? 'ground' : 'primary'}
            accentBreak={accentBreak}
            level={1}
            as="h1"
            words
            className={cx('hfs-h1 mx-auto mt-4 md:mt-5 md:max-w-[16ch] lg:max-w-none', accentLine !== true && 'max-lg:[&_br]:hidden')}
          />
          {badgeText ? (
            <div className="hm-enter mt-4.5 md:mt-5.5" style={badgeSlot}>
              <span className="inline-flex items-center gap-2 rounded-badge border-2 border-ink bg-ink px-4 py-2 text-label uppercase tracking-eyebrow text-cream">
                {badgeText}
              </span>
            </div>
          ) : null}
          {paragraph ? (
            <p
              style={paragraphSlot}
              className="hm-enter mx-auto mt-4 max-w-[32ch] whitespace-pre-line text-body-mobile md:mt-6 md:max-w-[44ch] md:text-body"
            >
              {paragraph}
            </p>
          ) : null}
          {micro ? (
            <span aria-hidden="true" style={microSlot} className="hm-enter mt-3 block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-warm lg:hidden">
              {micro}
            </span>
          ) : null}
          {buttons.length ? (
            <div style={buttonsSlot} className="hm-ctas mt-6 flex gap-3 md:mt-8 md:justify-center md:gap-3.5">
              {buttons.map((cta, i) => (
                <ButtonLink key={cta.id ?? i} link={cta.link} variant={i === 0 ? 'primary' : 'ghost'} size="md" className="flex-1 md:flex-none" />
              ))}
            </div>
          ) : null}
          {subNote ? (
            <p style={subNoteSlot} className="hm-enter mt-4 text-small-mobile text-gray-warm md:text-small">
              {subNote}
            </p>
          ) : null}
          {proof ? (
            <div style={proofSlot} className="hm-enter mx-auto mt-8 max-w-[60ch] border-t border-divider pt-4 md:mt-10">
              <p className="text-[15px] leading-[1.6] text-gray-warm">
                {proof.split(/\*\*(.+?)\*\*/g).map((seg, i) => (i % 2 ? <b key={i} className="font-bold text-ink">{seg}</b> : seg))}
              </p>
            </div>
          ) : null}
        </Container>
        {/* the sun's visible arc reserves this band, so copy and mark never collide */}
        <div aria-hidden="true" className="hfs-horizon flex-1" />
      </Section>
    </HeroMotion>
  )
}
