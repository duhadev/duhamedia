import React, { useId } from 'react'

import type { BlockData } from '@/blocks/types'
import { SquareBullet } from '@/components/BrochureParts'
import { InlineBold } from '@/components/InlineBold'
import { CMSLink, Container, HEAD_GAP, Section, SectionHead, buttonClasses, resolveLinkHref } from '@/components/ui'
import { cx } from '@/lib/cx'

type Props = BlockData<'pricingPlans'>

const has = (s: string | null | undefined): s is string => Boolean(s && s.trim())

/*
 * Composition pass G2 (docs/design-rules.md, 2026-12-16): hairline cards (the
 * Grow card carries the accent as a 1px wine border), `t-meta` labels and
 * column heads, `t-sub` plan names, display figures for prices only, and the
 * closing statement in the body face, bold, one colour (never a second
 * two-tone headline under the h2). `statementAccent` is kept in the schema but
 * no longer recoloured. Copy unchanged.
 */
const STATEMENT = 'm-0 max-w-[46rem] text-[1.125rem] font-bold leading-[1.45] md:text-[1.3125rem]'

const LBL = 't-meta'

/** The mobile card's re-created column label (`data-label`), in the t-meta face. */
const BEFORE_META =
  'max-md:before:text-[0.8125rem] max-md:before:leading-[1.4] max-md:before:font-semibold max-md:before:text-[#5F5A53] max-md:before:content-[attr(data-label)]'

function Figure({ value, unit }: { value: string; unit?: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-display text-[2rem] leading-none">{value}</span>
      {has(unit) ? <span className="text-[0.875rem] leading-[1.35]">{unit}</span> : null}
    </div>
  )
}

/**
 * PricingPlans (brochure p5, services redesign A 2026-11-09). Server component.
 * Layouts: `overview` (today), `build` (headline + build box with price rows), `plans` (full-width wine plans box, terms, statement).
 * Build box (2px ink) and Grow box (2px wine) side by side from `lg`.
 * Plans are ONE semantic <table>: a real table from `md`; below that the same
 * markup is restyled with CSS into one grey card per plan (4px ink top bar,
 * 16px apart), the column headers hidden and re-created from `data-label`.
 * Terms are native <details>, closed by default.
 */
export function PricingPlansBlock({ anchorId, layout, eyebrow, eyebrowTick, heading, accentPhrase, intro, build, marketing, statement, terms }: Props) {
  const isBuild = layout === 'build'
  const isPlans = layout === 'plans'
  const bullets = (build?.bullets ?? []).filter((b) => has(b?.text))
  const buildRows = (build?.rows ?? []).filter((r) => has(r?.label) && has(r?.value))
  const plans = (marketing?.plans ?? []).filter((p) => has(p?.name))
  const termRows = (terms ?? []).filter((t) => has(t?.label) && has(t?.body))
  const firstLabel = marketing?.firstLabel?.trim() || 'First quarter'
  const afterLabel = marketing?.afterLabel?.trim() || 'After that'
  const nextOk = resolveLinkHref(build?.nextLink) && has(build?.nextLink?.label)
  const mktOk = resolveLinkHref(marketing?.nextLink) && has(marketing?.nextLink?.label)
  // One exclusive group for the Terms (native <details name>). useId is legal here: this component is synchronous.
  const termsName = useId()

  const buildBox = has(build?.price) ? (
    <div className={cx('flex min-w-0 flex-col border border-divider p-5.5', isBuild ? 'md:p-9' : 'md:p-7')}>
              {has(build?.label) ? <p className="t-meta m-0">{build.label}</p> : null}
              {has(build?.lead) ? <p className="mt-3 text-[1rem]">{build.lead}</p> : null}
              <p className={cx('mt-1 font-display leading-none', isBuild ? 'text-[4rem] md:text-[6rem]' : 'text-[3rem] md:text-[4rem]')}>{build.price}</p>
              {buildRows.length ? (
                <ul className="mt-7 border-t border-divider md:mt-7">
                  {buildRows.map((r, i) => (
                    <li key={r.id ?? i} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-divider py-3.5 last:border-b-0">
                      <span>{r.label}</span>
                      <b className="font-bold">
                        {r.value}
                        {resolveLinkHref(r.link) && has(r.link?.label) ? (
                          <>
                            {' '}
                            <CMSLink link={r.link} className="-my-2.5 inline-flex min-h-target items-center font-bold no-underline">
                              <span className="ix-rule">{r.link?.label}</span>
                            </CMSLink>
                          </>
                        ) : null}
                      </b>
                    </li>
                  ))}
                </ul>
              ) : null}
              {bullets.length ? (
                <ul className="mt-6 flex flex-col gap-2.5 text-[1rem] leading-[1.55]">
                  {bullets.map((b, i) => (
                    <li key={b.id ?? i} className="flex gap-3">
                      <SquareBullet />
                      <span>{b.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {nextOk ? (
                <div className="mt-6">
                  {has(build?.nextLabel) ? <p className="t-meta m-0 mb-2">{build.nextLabel}</p> : null}
                  <CMSLink link={build?.nextLink} className={buttonClasses({ variant: 'dark', className: 'max-md:flex max-md:w-full max-md:whitespace-normal! max-md:py-3 max-md:text-center max-md:leading-tight' })}>
                    {build?.nextLink?.label}
                  </CMSLink>
                </div>
              ) : null}
            </div>
  ) : null

  const plansBox = plans.length ? (
    <div className="min-w-0 border border-ground-accent p-5.5 md:p-7">
              {has(marketing?.label) ? <p className="t-meta m-0 text-ground-accent!">{marketing.label}</p> : null}
              {has(marketing?.intro) ? <p className="mt-3 text-[1rem]">{marketing.intro}</p> : null}
              <table role="table" className="mt-5 w-full border-collapse text-[0.9375rem] leading-[1.5] max-md:block">
                <thead role="rowgroup" className="max-md:sr-only">
                  <tr role="row" className="border-b border-divider">
                    <th role="columnheader" scope="col" className={cx(LBL, 'pr-3 pb-3 text-left')}>
                      Plan
                    </th>
                    <th role="columnheader" scope="col" className={cx(LBL, 'pr-3 pb-3 text-left')}>
                      {firstLabel}
                    </th>
                    <th role="columnheader" scope="col" className={cx(LBL, 'pb-3 text-left')}>
                      {afterLabel}
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="max-md:block">
                  {plans.map((p, i) => {
                    const figures = (p.figures ?? []).filter((f) => has(f?.value))
                    return (
                      <tr
                        role="row"
                        key={p.id ?? i}
                        className={cx(
                          'border-b border-divider',
                          // Phones: a ruled one-per-row list (rule 8), not grey cards.
                          'max-md:block max-md:border-b-0 max-md:border-t max-md:py-5 max-md:first:border-t-0 max-md:first:pt-1 max-md:last:pb-0',
                        )}
                      >
                        <th role="rowheader" scope="row" className="w-[30%] py-5 pr-3 text-left align-top max-md:block max-md:w-auto max-md:p-0">
                          <span className="t-sub block">{p.name}</span>
                          {has(p.tag) ? <span className="mt-1 block text-[0.8125rem] font-medium text-gray-warm">{p.tag}</span> : null}
                          {has(p.body) ? (
                            <span className="mt-2 block text-[0.8125rem] leading-[1.45] font-normal [&_strong]:font-bold">
                              <InlineBold text={p.body} />
                            </span>
                          ) : null}
                        </th>
                        <td
                          role="cell"
                          data-label={firstLabel}
                          className={cx('py-5 pr-3 align-top max-md:mt-3.5 max-md:block max-md:p-0 max-md:before:mb-2 max-md:before:block', BEFORE_META)}
                        >
                          {figures.length ? (
                            <div className="flex items-center gap-3.5">
                              {figures.map((f, fi) => (
                                <React.Fragment key={f.id ?? fi}>
                                  {fi > 0 ? <span className={LBL}>or</span> : null}
                                  <Figure value={f.value} unit={f.unit} />
                                </React.Fragment>
                              ))}
                            </div>
                          ) : (
                            <span className="font-bold">{p.first}</span>
                          )}
                        </td>
                        <td
                          role="cell"
                          data-label={afterLabel}
                          className={cx('py-5 align-top font-bold max-md:mt-3.5 max-md:flex max-md:items-baseline max-md:gap-3 max-md:p-0', BEFORE_META)}
                        >
                          {p.after}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {has(marketing?.threshold) ? (
                <p className="mt-4 border border-divider px-4 py-3 text-[0.9375rem] md:px-5 [&_strong]:font-bold">
                  <InlineBold text={marketing.threshold} />
                </p>
              ) : null}
              {!isPlans && mktOk ? (
                <CMSLink link={marketing?.nextLink} className={buttonClasses({ variant: 'ghost', className: 'mt-6 max-md:flex max-md:w-full max-md:whitespace-normal! max-md:py-3 max-md:text-center max-md:leading-tight' })}>
                  {marketing?.nextLink?.label}
                </CMSLink>
              ) : null}
              {!isPlans && has(marketing?.finePrint) ? (
                <p className="mt-4 whitespace-pre-line text-[0.8125rem] leading-[1.5] text-gray-warm">{marketing.finePrint}</p>
              ) : null}
            </div>
  ) : null

  const headBlock = <SectionHead eyebrow={eyebrow} tick={eyebrowTick === true} heading={heading} accent={accentPhrase} lede={intro} />
  const hasHead = has(eyebrow) || has(heading)

  const termsEl = termRows.length ? (
    <div className={isPlans ? undefined : cx(has(statement) ? 'mt-7 md:mt-8' : 'mt-12')}>
      {termRows.map((t, i) => (
        <details key={t.id ?? i} name={termsName} className="group border-t border-divider last:border-b">
          <summary className="flex min-h-target cursor-pointer list-none items-center justify-between gap-4 py-2 text-left font-bold [&::-webkit-details-marker]:hidden">
            {t.label}
            <span aria-hidden="true" className="w-5 shrink-0 text-center font-display text-[20px] leading-none group-open:text-accent-primary">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">–</span>
            </span>
          </summary>
          <p className="pt-1 pb-4 text-[0.9375rem] leading-[1.6] md:text-[1rem]">{t.body}</p>
        </details>
      ))}
    </div>
  ) : null

  const sectionClass = 'scroll-mt-31 py-section-mobile md:scroll-mt-34 md:py-section'

  if (isBuild) {
    return (
      <Section id={anchorId || undefined} tone="light" pad="none" className={sectionClass}>
        <Container className="grid grid-cols-1 items-center gap-8 md:gap-10 lg:grid-cols-2 lg:gap-14">
          {hasHead ? <div>{headBlock}</div> : null}
          {buildBox}
        </Container>
      </Section>
    )
  }

  if (isPlans) {
    return (
      <Section id={anchorId || undefined} tone="light" pad="none" className={sectionClass}>
        <Container>
          {hasHead ? <div>{headBlock}</div> : null}
          {plansBox ? <div className={cx(hasHead && HEAD_GAP)}>{plansBox}</div> : null}
          {has(marketing?.finePrint) ? (
            <p className="mt-4 max-w-[90ch] whitespace-pre-line text-[0.875rem] leading-[1.5] text-gray-warm">{marketing.finePrint}</p>
          ) : null}
          {termRows.length || has(statement) || mktOk ? (
            <div className="mt-10 grid grid-cols-1 items-start gap-8 md:gap-12 lg:grid-cols-2">
              {termsEl}
              {has(statement) || mktOk ? (
                <div>
                  {has(statement) ? (
                    <p className={STATEMENT}>{statement}</p>
                  ) : null}
                  {mktOk ? (
                    <CMSLink link={marketing?.nextLink} className={buttonClasses({ variant: 'ghost', className: cx(has(statement) && 'mt-7', 'max-md:flex max-md:w-full max-md:whitespace-normal! max-md:py-3 max-md:text-center max-md:leading-tight') })}>
                      {marketing?.nextLink?.label}
                    </CMSLink>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </Container>
      </Section>
    )
  }

  return (
    <Section id={anchorId || undefined} tone="light" pad="none" className={sectionClass}>
      <Container>
        {hasHead ? headBlock : null}

        <div className={cx('grid grid-cols-1 items-start gap-12 lg:grid-cols-2', hasHead && HEAD_GAP)}>
          {buildBox}
          {plansBox}
        </div>

        {has(statement) ? (
          <p className={cx(STATEMENT, 'mt-12 md:mt-16')}>{statement}</p>
        ) : null}

        {termsEl}
      </Container>
    </Section>
  )
}
