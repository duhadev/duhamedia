import React from 'react'

import { Container, HEAD_GAP, Section, SectionHead } from '@/components/ui'
import { CMSLink, resolveLinkHref } from '@/components/ui/CMSLink'
import { cx } from '@/lib/cx'

import { titledSteps, type PhaseTimelineProps, type Step } from './shared'

// Static class strings (Tailwind must see them whole). Hairline top borders sit
// on every cell that is not in the first row of its breakpoint's column count.
// Composition pass: one step per row on phones (number | title + line), a ruled list, not a box grid.
const COLS_FIRST = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'
const ROWS_FIRST = 'max-md:[&>li:nth-child(n+2)]:border-t md:max-lg:[&>li:nth-child(n+3)]:border-t lg:max-xl:[&>li:nth-child(n+4)]:border-t'
const COLS_REST = 'grid-cols-1 md:grid-cols-2'
const ROWS_REST = 'max-md:[&>li:nth-child(n+2)]:border-t md:[&>li:nth-child(n+3)]:border-t'

/**
 * PhaseTimeline `grid` (services redesign A, 2026-11-09). Server component.
 *
 * Grey band, white cells. Steps with `phase: '0'` form a strip above the
 * phases (2px ink border), each with its `tag` as a small grey caps label.
 * Then one bar per phase: the first phase = ink bar, steps in 6 columns at xl /
 * 3 at lg / 2 below; every later phase = 2 columns. The LAST phase (bar +
 * numbers) is wine, per the standing PhaseTimeline rule; no field turns that
 * off. `continuedLabel` is no longer used (the bar is never split).
 */
const ROWS_REST_ROW = 'max-md:[&>li:nth-child(n+2)]:border-t md:max-xl:[&>li:nth-child(n+3)]:border-t'

export function PhaseGrid({
  eyebrow,
  eyebrowTick,
  heading,
  accentPhrase,
  intro,
  phases,
  steps,
  closingLine,
  cta,
  gridLayout,
  anchorId,
}: PhaseTimelineProps) {
  const row = gridLayout === 'row'
  const phaseRows = (phases ?? []).filter((p) => p?.title?.trim())
  const rows = titledSteps(steps, 'grid')

  const strip: Step[] = []
  const groups = (phaseRows.length ? phaseRows : [null]).map((phase) => ({ phase, steps: [] as Step[] }))
  for (const step of rows) {
    if (step.phase === '0') {
      strip.push(step)
      continue
    }
    const i = Number(step.phase) - 1
    groups[Number.isInteger(i) && i >= 0 && i < groups.length ? i : groups.length - 1].steps.push(step)
  }
  const filled = groups.filter((g) => g.steps.length)

  return (
    <Section id={anchorId || undefined} tone="grey" className="scroll-mt-31 md:scroll-mt-34">
      <Container>
        <SectionHead eyebrow={eyebrow} tick={eyebrowTick === true} heading={heading} accent={accentPhrase} lede={intro} />

        {strip.length ? (
          <ol className={`${HEAD_GAP} grid list-none grid-cols-1 border border-divider bg-cream p-0 md:grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))]`}>
            {strip.map((step, i) => (
              <li
                key={step.id ?? i}
                className="border-b border-divider px-4.5 py-4 last:border-b-0 md:border-b-0 md:border-r md:px-6 md:py-5 md:last:border-r-0"
              >
                {step.tag?.trim() ? (
                  <p className="t-meta text-ground-accent!">{step.tag.trim()}</p>
                ) : null}
                <h3 className="mt-1.5 text-[1rem] font-bold">{step.title.trim()}</h3>
                {step.detail?.trim() ? <p className="mt-1 text-[0.9375rem] leading-[1.5]">{step.detail.trim()}</p> : null}
              </li>
            ))}
          </ol>
        ) : null}

        {(() => {
          const total = filled.reduce((n, g) => n + g.steps.length, 0)
          const groupsEl = filled.map((g, gi) => {
            const last = gi === filled.length - 1 && g.phase !== null
            const first = gi === 0
            const name = g.phase ? [g.phase.number?.trim(), g.phase.title.trim()].filter(Boolean).join(' · ') : ''
            return (
              <div
                key={g.phase?.id ?? gi}
                className={cx(row ? (gi === 0 ? '' : 'mt-8') : gi === 0 ? (strip.length ? 'mt-8' : HEAD_GAP) : 'mt-8', row && 'xl:contents')}
              >
                {name ? (
                  <p
                    style={row ? ({ '--span': g.steps.length } as React.CSSProperties) : undefined}
                    // Phase label: a coloured 3px rule + bold label, not a filled bar (one container grammar: rules).
                    className={cx(
                      'border-t-3 pt-3 pb-3 text-[0.875rem] leading-tight font-bold',
                      last ? 'border-ground-accent text-ground-accent' : 'border-ink text-ink',
                      row && 'xl:row-start-1 xl:col-span-(--span) xl:bg-gray-light xl:px-0',
                    )}
                  >
                    {name}
                  </p>
                ) : null}
                <ol
                  role={row ? 'list' : undefined}
                  className={cx(
                    // Rule 4: unfilled on the grey band, like the home 8-beat row (which is `xl:contents`, so it
                    // never painted this fill at xl). The `row` layout keeps its phone fill (home stays as approved).
                    'grid list-none p-0',
                    row && 'bg-cream',
                    first ? COLS_FIRST : COLS_REST,
                    first ? ROWS_FIRST : row ? ROWS_REST_ROW : ROWS_REST,
                    '[&>li]:border-divider',
                    row && 'xl:contents',
                  )}
                >
                  {g.steps.map((step, si) => (
                    <li
                      key={step.id ?? si}
                      role={row ? 'listitem' : undefined}
                      className={cx(
                        'grid grid-cols-[2.75rem_minmax(0,1fr)] content-start gap-x-2 px-4 py-4 md:block md:border-l md:border-divider md:p-5',
                        row && 'xl:row-start-2 xl:px-3.5 xl:pt-4.5 xl:pb-5.5',
                        row && gi === 0 && si === 0 && 'xl:border-l-0',
                      )}
                    >
                      {step.number?.trim() ? (
                        <span className={cx('row-span-2 block font-display text-[1.25rem] leading-[1.2] md:text-[1.5rem] md:leading-none', last && 'text-ground-accent')}>{step.number.trim()}</span>
                      ) : null}
                      <h3 className={cx('mb-0.5 text-[1rem] font-bold md:mt-3 md:mb-1', row && 'xl:mt-3.5 xl:mb-1.5 xl:text-[0.9375rem]')}>{step.title.trim()}</h3>
                      {step.detail?.trim() ? (
                        <p className={cx('text-[0.875rem] leading-[1.45] md:text-[0.9375rem] md:leading-[1.5]', row && 'xl:text-[0.8125rem] xl:leading-[1.4]')}>{step.detail.trim()}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </div>
            )
          })
          return row ? (
            <div
              style={{ '--cols': total } as React.CSSProperties}
              className={cx('xl:grid xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))] xl:gap-x-0', strip.length ? 'mt-8 md:mt-10' : HEAD_GAP)}
            >
              {groupsEl}
            </div>
          ) : (
            groupsEl
          )
        })()}

        {row && (closingLine || (resolveLinkHref(cta) && cta?.label?.trim())) ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            {closingLine ? <p className="text-small-mobile text-gray-warm md:text-small">{closingLine}</p> : <span />}
            <CMSLink
              link={cta}
              className="ix-rule inline-flex min-h-target items-center text-[0.9375rem] font-bold text-ink no-underline"
            />
          </div>
        ) : null}
        {!row && closingLine ? <p className="mt-6 text-small-mobile text-gray-warm md:text-small">{closingLine}</p> : null}
      </Container>
    </Section>
  )
}
