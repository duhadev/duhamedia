import React from 'react'

import type { BlockData } from '@/blocks/types'
import { ButtonLink, CMSLink, Container, buttonClasses, resolveLinkHref, Section } from '@/components/ui'

const STRIP =
  'mx-auto flex w-full max-w-site items-center justify-between gap-4 px-container-mobile py-5 md:gap-8 md:px-container md:py-7'
// Composition pass: a statement in the body face (bold, lightly tracked), so it never competes with the section h2s around it.
const TEXT = 'text-[0.875rem] font-bold leading-[1.35] tracking-[0.04em] md:text-[1.0625rem]'

/**
 * MiniCTAStrip, `band` variant (Homepage.dc.html "Mini CTA", desktop + mobile).
 * Server component. The whole strip is one link; the pill is its visual
 * button. With an unresolved link the strip renders the text alone.
 */
export function MiniCTAStripBlock(props: BlockData<'miniCTAStrip'>) {
  if (props.variant === 'inline') return <MiniCTAInline {...props} />
  if (props.variant === 'button') return <MiniCTAButton {...props} />
  const { text, link } = props
  const label = link?.label?.trim()
  const linked = Boolean(resolveLinkHref(link) && label)

  return (
    <Section tone="dark" pad="none">
      {linked ? (
        <CMSLink link={link} className={`ix-group ${STRIP} min-h-target no-underline text-cream`}>
          <span className={TEXT}>{text}</span>
          {/* Same square DS button as everywhere else (ghost-light on ink); the whole strip is the link, so hover is driven by `ix-group`. */}
          <span className={buttonClasses({ variant: 'ghost-light', size: 'md', className: 'shrink-0' })}>
            {label}
            <svg aria-hidden="true" viewBox="0 0 256 256" fill="currentColor" className="ix-arrow size-4 shrink-0">
              <path d="M221.66 133.66l-72 72a8 8 0 0 1-11.32-11.32L196.69 136H40a8 8 0 0 1 0-16h156.69l-58.35-58.34a8 8 0 0 1 11.32-11.32l72 72a8 8 0 0 1 0 11.32z" />
            </svg>
          </span>
        </CMSLink>
      ) : (
        <div className={STRIP}>
          <span className={TEXT}>{text}</span>
        </div>
      )}
    </Section>
  )
}

/**
 * `inline` variant (Book a Call.dc.html, foot of "Social proof": "Have a quick
 * question first? Contact us", desktop + mobile). Quiet one-line escape, never
 * a button. The link keeps a 44px hit area via an expanded pseudo-element so
 * the underline stays tight to the text. An unresolved link renders the
 * sentence alone.
 */
function MiniCTAInline({ text, link }: BlockData<'miniCTAStrip'>) {
  const label = link?.label?.trim()
  const linked = Boolean(resolveLinkHref(link) && label)

  return (
    <Section tone="light" pad="none">
      <div className="mx-auto w-full max-w-site px-container-mobile pt-5.5 pb-11 md:px-container md:pt-8 md:pb-16">
        <p className="m-0 text-[0.9375rem] text-gray-warm">
          {text}
          {linked ? (
            <>
              {' '}
              <CMSLink
                link={link}
                className="ix-rule relative font-bold text-ink no-underline after:absolute after:inset-x-0 after:-inset-y-3 after:content-['']"
              >
                {label}
              </CMSLink>
            </>
          ) : null}
        </p>
      </div>
    </Section>
  )
}

/**
 * `button` variant (Campaign LP.dc.html in-block CTA: DS Button primary md, "Book a Call"; mobile
 * build is a full-width grid button). No design section of its own: derived from the LP's offer CTA
 * row (820 column, 20/24px gutters). One centred primary button, optional quiet lead-in line above.
 * An unresolved link renders nothing at all (a lone sentence with no action would be a dead end).
 */
function MiniCTAButton({ text, link }: BlockData<'miniCTAStrip'>) {
  if (!resolveLinkHref(link) || !link?.label?.trim()) return null
  const line = text?.trim()

  return (
    <Section tone="light" pad="none">
      <Container className="flex flex-col items-center gap-3 py-8 text-center md:max-w-205 md:py-10">
        {line ? <p className="m-0 text-balance text-small-mobile text-gray-warm md:text-small">{line}</p> : null}
        <ButtonLink link={link} variant="primary" size="md" className="w-full md:w-auto md:min-w-55" />
      </Container>
    </Section>
  )
}
