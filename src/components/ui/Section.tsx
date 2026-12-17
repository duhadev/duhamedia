import React from 'react'

import { cx } from '@/lib/cx'

export type SectionTone = 'light' | 'grey' | 'dark'
export type SectionPad = 'default' | 'tight' | 'none'
/**
 * Rule 5 ground role inside a `<main data-grounds="auto">` (PageView). See the alternation block at the end of
 * src/app/(frontend)/styles.css and docs/design-rules.md §5.
 * - `auto` (default for light/grey): the page assigns the ground by position; `tone` is only the fallback
 *   used outside such a main (showcase, case study, posts).
 * - `fixed`: keeps `tone` and takes no slot (light heroes, a panel that continues its hero, legal).
 * - `lead`: keeps `tone` but counts as the first slot (the ink service hero).
 * - `join`: same ground as the section directly above (one document); takes no slot.
 * Ink sections never alternate; they emit no role.
 */
export type SectionGround = 'auto' | 'fixed' | 'lead' | 'join'

const TONES: Record<SectionTone, string> = {
  light: 'bg-cream text-ink', // var(--cream) ground
  grey: 'bg-gray-light text-ink', // var(--gray-light) band (Proof strip, Process, Newsletter)
  dark: 'bg-ink text-cream', // ink band (Mini CTA, Final CTA)
}

const PADS: Record<SectionPad, string> = {
  default: 'py-section-mobile md:py-section', // 56px mobile build / 96px --section-pad
  tight: 'py-section-mobile md:py-section-tight', // 56px / 64px --section-pad-tight
  none: '',
}

const DIVIDERS = {
  none: '',
  top: 'border-t border-divider',
  bottom: 'border-b border-divider',
  both: 'border-y border-divider',
} as const

/**
 * One page section band (Homepage.dc.html `<section>` grammar): tone sets the
 * ground and the text colour; pad sets the vertical rhythm; divider adds the
 * hairline rules some sections carry (Proof strip both, Testimonials top).
 * Does not add a Container, because geometry layers often sit full-bleed
 * inside the section. Add `relative overflow-hidden` via className when the
 * section holds absolutely positioned geometry.
 */
export function Section({
  tone = 'light',
  pad = 'default',
  divider = 'none',
  ground,
  className,
  children,
  ...rest
}: {
  tone?: SectionTone
  pad?: SectionPad
  divider?: keyof typeof DIVIDERS
  ground?: SectionGround
  className?: string
  children: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'>) {
  return (
    <section
      data-tone={tone}
      data-ground={ground ?? (tone === 'dark' ? undefined : 'auto')}
      className={cx(TONES[tone], PADS[pad], DIVIDERS[divider], className)}
      {...rest}
    >
      {children}
    </section>
  )
}
