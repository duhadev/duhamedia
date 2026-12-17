import React from 'react'

import type { BlockData } from '@/blocks/types'
import { AccentHeadline, Container, Eyebrow, HEAD_GAP, Section, SectionHead } from '@/components/ui'
import { cx } from '@/lib/cx'

import { AccordionSteps, type TrackGroup } from './AccordionSteps'
import { ArcPhases } from './ArcPhases'
import { PhaseCells } from './PhaseCells'
import { PhaseDetail } from './PhaseDetail'
import { PhaseFlow } from './PhaseFlow'
import { PhaseGrid } from './PhaseGrid'
import { titledSteps } from './shared'
import { StepCards } from './StepCards'
import { StepRun } from './StepRun'

type PhaseTimelineProps = BlockData<'phaseTimeline'>

type Step = NonNullable<PhaseTimelineProps['steps']>[number]

/**
 * PhaseTimeline, `accordion` variant (Homepage.dc.html "Process", desktop +
 * mobile builds). Server component: filters and groups the CMS data, renders
 * the header, and hands plain props to the `AccordionSteps` client island,
 * which owns the open step, the motion and the entrance (see that file and
 * accordion.css). Server HTML = final visible state, step 01 open.
 *
 * The LAST phase always renders at full visual weight (wine label + bar);
 * there is no field to turn that off (CLAUDE.md PhaseTimeline rule).
 */
export function PhaseTimelineBlock(props: PhaseTimelineProps) {
  switch (props.variant) {
    case 'arc':
      return <ArcPhases {...props} />
    case 'steps':
      return <StepCards {...props} />
    case 'grid':
      return <PhaseGrid {...props} />
    case 'detail':
      return <PhaseDetail {...props} />
    case 'cells':
    case 'ruled':
      return <PhaseCells {...props} />
    case 'flow':
      return <PhaseFlow {...props} />
    case 'build-run':
      return <BuildRun {...props} />
    case 'engine-rollout':
      return <StepRun {...props} />
    default:
      return <Accordion {...props} />
  }
}

/** The `accordion` variant (B3; motion rework 2026-10-29). */
function Accordion({ eyebrow, eyebrowTick, heading, accentPhrase, intro, phases, steps, closingLine }: PhaseTimelineProps) {
  const phaseRows = (phases ?? []).filter((p) => p?.title?.trim())
  const stepRows = (steps ?? []).filter((s) => s?.title?.trim())
  if ((phases ?? []).length !== phaseRows.length) {
    console.error('[PhaseTimeline] a phase is missing its title and was skipped.')
  }
  if ((steps ?? []).length !== stepRows.length) {
    console.error('[PhaseTimeline] a step is missing its title and was skipped.')
  }

  // Group steps under their phase. A step pointing at a phase that does not
  // exist joins the last phase (logged), so no step ever disappears.
  const groups: { phase: (typeof phaseRows)[number] | null; steps: Step[] }[] = phaseRows.length
    ? phaseRows.map((phase) => ({ phase, steps: [] }))
    : [{ phase: null, steps: [] }]
  let orphaned = false
  for (const step of stepRows) {
    const index = Number(step.phase) - 1
    if (Number.isInteger(index) && index >= 0 && index < groups.length) {
      groups[index].steps.push(step)
    } else {
      orphaned = true
      groups[groups.length - 1].steps.push(step)
    }
  }
  if (orphaned && phaseRows.length) {
    console.error('[PhaseTimeline] a step points at a phase that does not exist; it is shown under the last phase.')
  }

  const header = (
    <>
      {eyebrow ? (
        <Eyebrow tick={eyebrowTick === true} muted>
          {eyebrow}
        </Eyebrow>
      ) : null}
      <AccentHeadline text={heading} accent={accentPhrase} level="section" className={cx(eyebrow && 'mt-3.5 md:mt-4')} />
      {intro ? (
        <p className="mt-3.5 text-[0.9375rem] leading-[1.6] whitespace-pre-line text-gray-warm md:mt-4.5 md:max-w-[64ch]">{intro}</p>
      ) : null}
    </>
  )

  // A phase with no steps has no columns to span on the desktop grid; it is
  // skipped (logged), and the last phase that has steps takes the full weight.
  const filled = groups.filter((g) => g.steps.length)
  if (filled.length !== groups.length && stepRows.length) {
    console.error('[PhaseTimeline] a phase has no steps and was skipped.')
  }
  const trackGroups: TrackGroup[] = filled.map(({ phase, steps: groupSteps }, gi) => ({
      key: phase?.id ?? String(gi),
      label: phase ? [phase.number?.trim(), phase.title.trim()].filter(Boolean).join(' — ') : '',
      isLast: phase !== null && gi === filled.length - 1,
      steps: groupSteps.map((step, si) => ({
        key: step.id ?? `${gi}-${si}`,
        number: step.number?.trim() ?? '',
        title: step.title.trim(),
        detail: step.detail?.trim() ?? '',
      })),
    }))

  return (
    <Section tone="grey" className="overflow-clip">
      <Container>
        {stepRows.length ? <AccordionSteps header={header} groups={trackGroups} /> : header}

        {closingLine ? (
          <p className="mt-8 text-small-mobile text-gray-warm md:mt-10 md:text-small">{closingLine}</p>
        ) : null}
      </Container>
    </Section>
  )
}

/*
 * `build-run` (/services/shopify-theme-development "How a build runs"),
 * composition pass G6 (docs/design-rules.md, 2026-12-16). Ink grounds are for
 * the CTA bands and the service hero only, so this content band is grey and
 * speaks PhaseGrid's language: SectionHead, white cells split by 1px hairlines,
 * display step numbers, body-face step titles. Phones get a ruled one-per-row
 * list (number | title + line), not the swipe carousel (rule 8). Every step
 * renders at the same full weight, the last included. A sign-off step's tag
 * is wine with the wine tick (the old pale-yellow diamond is retired).
 * Server component, no interactivity (the SwipeTrack island is not used).
 * `engine-rollout` keeps StepRun.
 */
const RUN_COLS = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
const RUN_ROWS = 'max-md:[&>li:nth-child(n+2)]:border-t md:max-lg:[&>li:nth-child(n+3)]:border-t lg:[&>li:nth-child(n+4)]:border-t'

function BuildRun({ eyebrow, eyebrowTick, heading, accentPhrase, intro, steps, closingLine, anchorId }: PhaseTimelineProps) {
  const rows = titledSteps(steps, 'build-run')
  return (
    <Section id={anchorId || undefined} tone="grey" className="scroll-mt-31 md:scroll-mt-34">
      <Container>
        <SectionHead eyebrow={eyebrow} tick={eyebrowTick === true} heading={heading} accent={accentPhrase} lede={intro} />
        {rows.length ? (
          <ol className={cx(HEAD_GAP, 'grid list-none border border-divider bg-cream p-0 [&>li]:border-divider', RUN_COLS, RUN_ROWS)}>
            {rows.map((step, i) => {
              const tag = step.tag?.trim()
              const detail = step.detail?.trim()
              const signOff = step.isSignOff === true && Boolean(tag)
              return (
                <li
                  key={step.id ?? i}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)] content-start gap-x-2 px-4 py-4.5 md:block md:p-6 md:max-lg:[&:nth-child(2n)]:border-l lg:[&:not(:nth-child(3n+1))]:border-l"
                >
                  {step.number?.trim() ? (
                    <span className="row-span-3 block font-display text-[1.25rem] leading-[1.2] md:text-[1.75rem] md:leading-none">{step.number.trim()}</span>
                  ) : null}
                  <h3 className="t-sub m-0 text-[1.0625rem]! md:mt-4 md:text-[1.25rem]!">{step.title.trim()}</h3>
                  {detail ? <p className="m-0 mt-1 text-[0.9375rem] leading-[1.5] md:mt-1.5">{detail}</p> : null}
                  {tag ? (
                    <p className={cx('t-meta m-0 mt-2 flex items-center gap-2', signOff && 'text-ground-accent!')}>
                      {signOff ? <span aria-hidden="true" className="size-2 shrink-0 rotate-45 bg-ground-accent" /> : null}
                      {tag}
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ol>
        ) : null}
        {closingLine?.trim() ? (
          <p className="mt-6 max-w-[62ch] text-[0.9375rem] leading-[1.55] text-ink/75 md:text-body-mobile">{closingLine.trim()}</p>
        ) : null}
      </Container>
    </Section>
  )
}
