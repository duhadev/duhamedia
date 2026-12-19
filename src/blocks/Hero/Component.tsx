import config from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

import type { BlockData } from '@/blocks/types'
import { AccentHeadline, ButtonLink, Container, DotMatrix, Section } from '@/components/ui'
import { cx } from '@/lib/cx'

import { ArticleHero } from './ArticleHero'
import { Breadcrumb } from './Breadcrumb'
import { FormCardHero } from './FormCardHero'
import { FullBleedSunHero, fullBleedSunFits } from './FullBleedSunHero'
import { HeroEyebrow } from './HeroEyebrow'
import { HeroGlance, glanceRows } from './HeroGlance'
import { HeroMotion } from './HeroMotion'
import { HeroInlineForm, resolveHeroForm, type HeroFormSlot } from './HeroForm'
import { LOGO_MASK } from './logoMask'
import { MergeHero, mergeFits, type MergeScheme } from './MergeHero'
import { regimentDelay } from './regiment'
import { ServiceHero } from './ServiceHero'
import { VslHero } from './VslHero'

/**
 * Hero (SCHEMA §8.1 item 1). Picks the layout by `variant`; every variant
 * renders exactly one h1. Server component; the only client islands are the
 * shared VideoFacade (`vsl`), the shared form (`showForm`) and HeroMotion (the
 * typographic load-in wrapper: intro latch + offscreen pause of the ambient loop).
 *
 * `leadMagnetId` is not a block field: the lead-magnet template (p18) passes
 * it so the capture form's submission is tied to its asset (PayloadForm).
 *
 * `heroStyle: 'full-bleed-sun'` swaps the default-size typographic hero for the
 * horizon composition (FullBleedSunHero.tsx) when it has nothing that needs the
 * standard layout's columns (fullBleedSunFits); otherwise the standard style renders.
 * `heroStyle: 'merge'` renders the homepage lockup (MergeHero.tsx); `previewScheme` is showcase-only.
 */
export async function HeroBlock({
  leadMagnetId,
  previewScheme,
  ...props
}: BlockData<'hero'> & { leadMagnetId?: number; previewScheme?: MergeScheme }) {
  if (props.variant === 'service') return <ServiceHero {...props} />
  if (props.variant === 'article') return <ArticleHero {...props} />
  if (props.variant === 'vsl') return <VslHero {...props} />
  const rating = props.showAggregateRating ? await loadAggregateRating() : null
  const slot = props.showForm ? await resolveHeroForm(props.form, leadMagnetId) : null
  if (slot && props.formStyle !== 'inline') {
    const ratingText = rating ? `${rating.average} avg · ${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'}` : ''
    return <FormCardHero {...props} slot={slot} ratingText={ratingText} />
  }
  if (!slot && props.heroStyle === 'merge' && mergeFits(props)) return <MergeHero {...props} previewScheme={previewScheme} />
  if (!slot && props.heroStyle === 'full-bleed-sun' && fullBleedSunFits(props)) {
    return <FullBleedSunHero {...props} ratingText={rating ? ratingLine(rating) : ''} />
  }
  return <TypographicHero {...props} rating={rating} slot={slot} />
}

const ratingLine = (rating: AggregateRating) => `${rating.average} avg · ${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'}`

type AggregateRating = { average: string; count: number }

/**
 * Average star rating over PUBLISHED testimonials that carry a rating
 * (Testimonials.rating, 1-5). Computed at render, never stored. Nothing rated
 * (or a failed read) -> null, so no number is ever invented. No Review /
 * AggregateRating JSON-LD on purpose (self-serving reviews, F64/F78).
 */
async function loadAggregateRating(): Promise<AggregateRating | null> {
  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'testimonials',
      where: { _status: { equals: 'published' }, rating: { exists: true } },
      select: { rating: true },
      depth: 0,
      pagination: false,
      overrideAccess: false,
    })
    const ratings = docs.map((d) => d.rating).filter((r): r is number => typeof r === 'number' && r >= 1 && r <= 5)
    if (!ratings.length) return null
    const average = (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1)
    return { average, count: ratings.length }
  } catch (error) {
    console.error('[Hero] could not compute the aggregate rating; rating line hidden', error)
    return null
  }
}

/**
 * Hero, `typographic` variant (Homepage.dc.html "Hero", desktop + mobile
 * builds; Work.dc.html "Work hero" + "Aggregates" for `stats`). The only h1
 * of the page. `stats` and `phaseStrip` are optional: with both empty the
 * markup is exactly the homepage hero. Load-in + ambient motion: Hero
 * Load-in.dc.html via heroMotion.css (`hm-*` classes), on every typographic hero.
 */
function TypographicHero({
  eyebrow,
  heading,
  accentPhrase,
  accentLine,
  proofLine,
  badge,
  body,
  pricingNote,
  ctas,
  subNote,
  verticalMicrocopy,
  geometry,
  stats,
  phaseStrip,
  size,
  width,
  callouts,
  rating,
  showAggregateRating,
  slot,
  submitLabel,
  formNote,
  accentWine,
  breadcrumb,
  glance,
}: BlockData<'hero'> & {
  rating?: AggregateRating | null
  slot?: HeroFormSlot | null
}) {
  const compact = size === 'compact'
  // Inline form slot (Lead Magnet.dc.html "Capture state"): compact geometry with the capture section's own padding and h1 size.
  const capture = Boolean(slot)
  const badgeText = badge?.show !== false ? badge?.text?.trim() : ''
  const paragraph = [body?.trim(), pricingNote?.trim()].filter(Boolean).join(' ')
  const buttons = (ctas ?? []).slice(0, 2)
  // At-a-glance card (service pages): fills the aside; it takes the place of the key figures.
  const glanceOn = glanceRows(glance).length > 0
  if (glanceOn && (stats ?? []).length) console.warn('[Hero] both "At-a-glance card" and "Key figures" are filled; showing the card only.')
  const figures = glanceOn ? [] : (stats ?? [])
  const crumbs = (breadcrumb ?? []).filter((c) => c.label?.trim())
  const phases = (phaseStrip ?? []).slice(0, 3)
  // Top-level hero rule (/work model): the right-hand column on desktop carries the hero's figures only.
  // The phase steps never take that column (owner, 2026-11-08: no 1-2-3 column); they stay under the copy.
  const hasAside = figures.length > 0 || glanceOn
  // Shape placement: every default hero parks the logo shape in the top-right corner (/work, /about,
  // /services), except the homepage brand hero, recognised by its side microcopy (Homepage.dc.html pairs
  // the vertical label with the large centre-right shape).
  const featureShape = !hasAside && Boolean(verticalMicrocopy?.trim())
  const pairs = (callouts ?? []).filter((c) => c.label?.trim() && c.text?.trim()).slice(0, 2)
  const ratingText = rating ? `${rating.average} avg · ${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'}` : ''
  const eyebrowText = [eyebrow?.trim(), ratingText].filter(Boolean).join(' · ')
  const proof = proofLine?.trim()
  const accentOwnLine = accentLine === true && Boolean(accentPhrase?.trim())

  // Load-in regiment (heroMotion.css): every item under the h1 takes the next
  // slot by position, so a missing badge/body/CTA closes the gap.
  let slotIndex = 0
  const nextSlot = (): React.CSSProperties => ({ '--r': `${regimentDelay(slotIndex++)}ms` }) as React.CSSProperties
  const badgeSlot = badgeText ? nextSlot() : undefined
  const paragraphSlot = paragraph ? nextSlot() : undefined
  const pairsSlot = pairs.length ? nextSlot() : undefined
  const formSlot = slot ? nextSlot() : undefined
  const buttonsSlot = buttons.length ? nextSlot() : undefined
  // the mobile-only microcopy line sits right above the CTAs and moves with them
  const microSlot = buttonsSlot ?? ({ '--r': `${regimentDelay(slotIndex)}ms` } as React.CSSProperties)
  const subNoteSlot = subNote ? nextSlot() : undefined
  const proofSlot = proof ? nextSlot() : undefined
  const phasesSlot = phases.length ? nextSlot() : undefined

  const copy = (
    <>
        {crumbs.length ? (
          <div className="hm-enter mb-5 md:mb-7 [&_a]:-my-3.5 [&_a]:inline-flex [&_a]:min-h-target [&_a]:items-center" style={{ '--r': '0ms' } as React.CSSProperties}>
            <Breadcrumb items={crumbs} tone="light" />
          </div>
        ) : null}
        {eyebrowText ? (
          // Hero eyebrows: grey caps, no diamond (owner, 2026-11-08), the TeamIntro "Work with us" label style.
          // Since the subpage logo standard (owner, 2026-11-09) the label is led by the 28px logo disc on every
          // subpage hero; the homepage (featureShape) is excluded. `eyebrowTick` is kept in the schema but no longer read.
          <HeroEyebrow motion disc={!featureShape} className={featureShape ? undefined : "max-md:pr-20"}>
            {ratingText ? eyebrowText : eyebrow}
          </HeroEyebrow>
        ) : null}
        <AccentHeadline
          text={capture ? slashBreaks(heading) : heading}
          accent={capture && accentPhrase ? slashBreaks(accentPhrase) : accentPhrase}
          accentColor={accentOwnLine || accentWine === true ? 'ground' : 'primary'}
          accentBreak={accentOwnLine}
          level={1}
          as="h1"
          words
          className={
            compact
              ? capture
                ? 'mt-4 md:mt-5 max-md:!text-[2rem] max-md:!leading-[1.05]'
                : // Testimonials/Book/Thank You/FAQ/Contact.dc.html: 2.25rem on mobile, no width cap
                  'mt-4 md:mt-5 max-md:!text-[2.25rem]'
              : 'mt-4.5 md:mt-5.5 md:max-w-[20ch] md:max-lg:!text-h1-mobile'
          }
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
            className={
              'hm-enter ' +
              (compact
                ? 'mt-4 max-w-[52ch] whitespace-pre-line text-body-mobile md:mt-6 md:text-body'
                : 'mt-4.5 max-w-[34ch] whitespace-pre-line text-body-mobile md:mt-6 md:max-w-[52ch] md:text-body')
            }
          >
            {paragraph}
          </p>
        ) : null}
        {pairs.length ? (
          <div style={pairsSlot} className="hm-enter mt-6 flex flex-col gap-4.5 text-body-mobile md:mt-8 md:grid md:grid-cols-2 md:gap-6">
            {pairs.map((c, i) => (
              <div key={c.id ?? i} className="border-t-2 border-ink pt-3 md:pt-3.5">
                <span className="font-bold">{c.label}</span> {c.text}
              </div>
            ))}
          </div>
        ) : null}
        {slot ? (
          <div className="hm-enter" style={formSlot}>
            <HeroInlineForm slot={slot} submitLabel={submitLabel} formNote={formNote} />
          </div>
        ) : null}
        {verticalMicrocopy ? (
          <span aria-hidden="true" style={microSlot} className="hm-enter mt-3 block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-warm lg:hidden">
            {verticalMicrocopy}
          </span>
        ) : null}
        {buttons.length ? (
          <div style={buttonsSlot} className="hm-ctas mt-7 flex gap-3 md:mt-8 md:flex-wrap md:gap-3.5">
            {buttons.map((cta, i) => (
              <ButtonLink
                key={cta.id ?? i}
                link={cta.link}
                variant={i === 0 ? 'primary' : 'ghost'}
                size="md"
                className="flex-1 md:flex-none"
              />
            ))}
          </div>
        ) : null}
        {subNote ? <p style={subNoteSlot} className="hm-enter mt-4 text-small-mobile text-gray-warm md:text-small">{subNote}</p> : null}
        {proof ? (
          <div style={proofSlot} className="hm-enter mt-8 border-t border-divider pt-4 md:mt-10">
            <p className="max-w-[60ch] text-[15px] leading-[1.6] text-gray-warm">
              {proof.split(/\*\*(.+?)\*\*/g).map((seg, i) => (i % 2 ? <b key={i} className="font-bold text-ink">{seg}</b> : seg))}
            </p>
          </div>
        ) : null}
      {glanceOn ? (
        // Below lg the card stacks after the buttons / copy; from lg it moves to the aside column.
        <HeroGlance glance={glance} style={{ '--r': `${regimentDelay(slotIndex)}ms` } as React.CSSProperties} className="hm-enter mt-10 lg:hidden" />
      ) : null}
      {phases.length ? (
        <ol style={phasesSlot} className="hm-enter mt-8 grid grid-cols-3 gap-3 md:mt-10 md:gap-6 lg:max-w-190">
          {phases.map((phase, i) => {
            const last = i === phases.length - 1
            return (
              <li key={phase.id ?? i} className={cx('border-t-4 pt-3 md:pt-4', last ? 'border-ink' : 'border-divider')}>
                <span className={cx('block font-display text-[1.75rem] leading-none', last ? 'text-ground-accent' : 'text-ink')}>
                  {phase.number}
                </span>
                <span className="mt-1.5 block text-[12px] font-bold uppercase leading-snug md:text-small">
                  {phase.label}
                  {last ? <span aria-hidden="true"> →</span> : null}
                </span>
              </li>
            )
          })}
        </ol>
      ) : null}
    </>
  )

  const section = (
    <Section tone="light" pad="none" ground="fixed" className="relative overflow-hidden">
      <DotMatrix fade="corner" intensity="strong" className="hm-dots" />
      {/* ambient pulse: the same dot grid in the silhouette colour, a ring radiating from the logo core (heroMotion.css) */}
      {geometry !== false ? <div aria-hidden="true" className="hm-pulse pointer-events-none absolute inset-0 z-0" /> : null}
      {geometry !== false ? (
        <div
          aria-hidden="true"
          className={cx(
            'hm-sun',
            // Below lg the copy runs the full column width, so the shape is confined to the hero's top padding
            // band: cropped off the top and right edges, only its lower-left arc shows, ~12-20px clear of the
            // eyebrow (default pt 56 / md 104; compact pt 48 / md 80). Wider, the geometry is the design's.
            compact
              ? // Testimonials.dc.html at 1440: 340px, right -160 top -80. Between lg and 1440 the 1200px feed column
                // (p7, p19) reaches the corner, so compact heroes keep the top-band cap until 1440 (90rem: a px value would
                // sort before the rem breakpoints and lose to md:). Capture (p18) shares it.
                'pointer-events-none absolute -right-30 -top-51 z-0 size-60 md:-right-30 md:-top-54 md:size-70 min-[90rem]:-right-40 min-[90rem]:-top-20 min-[90rem]:size-85'
              : featureShape
              ? 'pointer-events-none absolute -right-30 -top-49 z-0 size-60 md:-right-35 md:-top-54 md:size-75 lg:right-[8%] lg:top-[46%] lg:size-115 lg:-translate-y-1/2'
              : // top-level heroes at lg+: park the shape in the corner (Work.dc.html: 300px, right -140, top -60)
                'pointer-events-none absolute -right-15 top-3 z-0 size-35 md:-right-20 md:top-8 md:size-60 lg:-right-20 lg:top-8 lg:size-60',
          )}
        >
          {/* the masked mark, split into its four bands (heroMotion.css) so each can move */}
          <div className="hm-sun-core absolute inset-0">
            {([1, 2, 3, 4] as const).map((n) => (
              <span key={n} style={LOGO_MASK} className={`hm-band hm-b${n} absolute inset-0 bg-ground-accent`} />
            ))}
          </div>
        </div>
      ) : null}
      {verticalMicrocopy ? (
        <span
          aria-hidden="true"
          className="hm-side pointer-events-none absolute top-[38%] left-6 z-0 hidden origin-top-left whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.2em] text-gray-warm lg:block lg:[transform:rotate(-90deg)_translateX(-50%)_translateY(-100%)]"
        >
          {verticalMicrocopy}
        </span>
      ) : null}
      {/* p7 Testimonials.dc.html: hero shares the feed's full container (1200px). It is the only compact hero with the rating flag; p9-p12 stay on the 820px column. */}
      <Wrap compact={compact} capture={capture} narrow={compact && (width ? width === 'narrow' : !figures.length && !showAggregateRating)}>
        {hasAside ? (
          <div className={glanceOn ? 'lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start lg:gap-14' : 'lg:grid lg:grid-cols-[1fr_320px] lg:items-end lg:gap-14'}>
            <div>{copy}</div>
            {glanceOn ? (
              <HeroGlance glance={glance} style={{ '--r': '480ms' } as React.CSSProperties} className="hm-enter hidden lg:mt-35 lg:block" />
            ) : figures.length ? (
            <ul style={{ '--r': '480ms' } as React.CSSProperties} className="hm-enter hidden border-l-2 border-ink pl-6 lg:flex lg:flex-col lg:gap-5">
              {figures.map((fig, i) => (
                <li key={fig.id ?? i}>
                  <span className="block font-display text-h1-mobile">{fig.value}</span>
                  <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-gray-warm">{fig.label}</span>
                </li>
              ))}
            </ul>
            ) : null}
          </div>
        ) : (
          copy
        )}
      </Wrap>
    </Section>
  )

  if (!figures.length) return <HeroMotion>{section}</HeroMotion>

  // Mobile "Aggregates" strip (Work.dc.html): under the hero, below lg.
  const cols = figures.length <= 3 ? figures.length : 2
  // Word figures ("Chicago, Illinois", About) do not fit three-up on a phone: stack them below md.
  const wordy = cols > 1 && figures.some((fig) => (fig.value ?? '').trim().length > 6)
  return (
    <>
      <HeroMotion>{section}</HeroMotion>
      <div className="border-b-2 border-ink lg:hidden">
        <ul
          className={cx(
            'grid gap-px bg-divider',
            cols === 1 ? 'grid-cols-1' : cols === 2 ? 'grid-cols-2' : 'grid-cols-3',
            wordy && 'max-md:grid-cols-1',
          )}
        >
          {figures.map((fig, i) => (
            <li
              key={fig.id ?? i}
              className={cx(
                'bg-cream px-container-mobile py-4 md:px-container',
                cols === 2 && figures.length % 2 === 1 && i === figures.length - 1 && 'col-span-2 max-md:col-span-1',
              )}
            >
              <span className="block font-display text-[1.75rem] leading-none">{fig.value}</span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-gray-warm">{fig.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** Lets a long "A/B" token wrap at the slash (zero-width space) without ever splitting a word mid-letter. */
function slashBreaks(text: string): string {
  return text.replace(/\//g, '/\u200B')
}

/** Hero content column. Default = the site Container; compact (80/56 desktop, 48/36 mobile) is the 820px column of the sub-page heroes. */
function Wrap({ compact, capture, narrow, children }: { compact: boolean; capture: boolean; narrow: boolean; children: React.ReactNode }) {
  if (!compact) return <Container className="hm-copy relative z-10 pt-14 pb-12 md:pt-26 md:pb-24">{children}</Container>
  return (
    <div
      className={cx(
        'hm-copy',
        capture
          ? // Lead Magnet.dc.html capture section: 48px / 80px top and bottom
            'relative z-10 mx-auto w-full px-container-mobile pt-12 pb-12 md:px-container md:pt-20 md:pb-20'
          : 'relative z-10 mx-auto w-full px-container-mobile pt-12 pb-9 md:px-container md:pt-20 md:pb-14',
        narrow ? 'max-w-205' : 'max-w-site',
      )}
    >
      {children}
    </div>
  )
}
