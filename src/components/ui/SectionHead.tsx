import React from 'react'

import { cx } from '@/lib/cx'

import { AccentHeadline } from './AccentHeadline'
import { Eyebrow } from './Eyebrow'

/**
 * One section header for every content section (composition pass, 2026-12-16):
 * eyebrow (the section's only tracked-caps label, wine tick) → h2 (Archivo,
 * accent in wine) → lede, stacked and left-aligned, with one spacing rhythm.
 * Content below starts `mt-10 md:mt-14` (HEAD_GAP). Ledes never sit beside the
 * heading: one reading line down the left edge, section after section.
 *
 * G10 (docs/design-rules.md, adopted 2026-12-16): every SectionHead eyebrow
 * carries the wine diamond tick and the one muted grey, whatever a block's
 * `eyebrowTick` field says. `tick` is kept in the signature so existing
 * callers compile; it no longer switches the tick off.
 */
export const HEAD_GAP = 'mt-10 md:mt-14'

export function SectionHead({
  eyebrow,
  heading,
  accent,
  lede,
  as = 'h2',
  align = 'start',
  tone = 'light',
  className,
  headingClassName,
}: {
  eyebrow?: string | null
  /** Ignored since G10: the section eyebrow always carries the tick. */
  tick?: boolean
  heading?: string | null
  accent?: string | null
  lede?: React.ReactNode
  as?: 'h2' | 'h3'
  align?: 'start' | 'center'
  tone?: 'light' | 'dark'
  className?: string
  headingClassName?: string
}) {
  const hasLede = typeof lede === 'string' ? Boolean(lede.trim()) : Boolean(lede)
  return (
    <div className={cx('max-w-[46rem]', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow?.trim() ? (
        <Eyebrow tick muted={tone === 'light'} className={cx(align === 'center' && 'justify-center', tone === 'dark' && 'text-cream/70')}>
          {eyebrow}
        </Eyebrow>
      ) : null}
      {heading?.trim() ? (
        <AccentHeadline
          text={heading}
          accent={accent}
          level="section"
          as={as}
          accentColor="ground"
          className={cx(eyebrow?.trim() && 'mt-4', 'text-balance!', headingClassName)}
        />
      ) : null}
      {hasLede ? (
        <p className={cx('mt-4 max-w-[52ch] whitespace-pre-line text-body-mobile md:mt-5 md:text-body', tone === 'dark' ? 'text-cream/80' : 'text-ink/75', align === 'center' && 'mx-auto')}>
          {lede}
        </p>
      ) : null}
    </div>
  )
}
