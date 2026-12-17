import React from 'react'

import type { BlockData } from '@/blocks/types'
import { SquareBullet } from '@/components/BrochureParts'
import { InlineBold, paragraphsOf } from '@/components/InlineBold'
import { CMSLink, Container, HEAD_GAP, Section, SectionHead, resolveLinkHref } from '@/components/ui'
import { cx } from '@/lib/cx'

type Props = BlockData<'serviceSheet'>
type Group = NonNullable<NonNullable<Props['included']>['groups']>[number]
type Marker = NonNullable<Group['marker']>

const has = (s: string | null | undefined): s is string => Boolean(s && s.trim())

/** Section mode: " / " in a caption starts a new line. */
function withBreaks(text: string | null | undefined, on: boolean): React.ReactNode {
  if (!text) return text
  if (!on || !text.includes(' / ')) return text
  return text.split(' / ').map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 ? <br /> : null}
      {part}
    </React.Fragment>
  ))
}

const NOTE_LINK = /\{link\}/

/*
 * Composition pass (docs/design-rules.md, 2026-12-16): small labels are `t-meta`
 * (rule 3), in-document headings and group titles are `t-sub` sub-heads in the
 * body face (rules 1, G1), containers are hairlines (rule 4), section headers go
 * through `SectionHead` (rule 2, G10).
 */

/** A whole paragraph wrapped in `**…**` is the narrative's closing line. */
const closerOf = (para: string): string | null => {
  const m = /^\*\*([\s\S]+)\*\*$/.exec(para.trim())
  return m && !m[1].includes('**') ? m[1] : null
}

/**
 * The closing line ("Your product is proven. …"): one step above the body,
 * normal weight (decision §0a, 2026-12-16), never bold. Words unchanged.
 */
const CLOSER = 'm-0 whitespace-pre-line text-[1.125rem] font-medium leading-[1.45] md:text-[1.3125rem]'

/** Narrative paragraphs; a fully bold paragraph renders as the closer. */
function Paragraphs({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((para, i) => {
        const closer = closerOf(para)
        return closer ? (
          <p key={i} className={cx(CLOSER, 'mt-1')}>
            {closer}
          </p>
        ) : (
          <p key={i} className="m-0 whitespace-pre-line [&_strong]:font-bold">
            <InlineBold text={para} />
          </p>
        )
      })}
    </>
  )
}

/** In-document heading of the `page` sheet (was the display-caps diamond title): a sub-head, tick kept. */
function SheetSubhead({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="t-sub m-0 flex items-center gap-3">
      <span aria-hidden="true" className="size-2.25 shrink-0 rotate-45 bg-ground-accent" />
      {children}
    </h2>
  )
}

/** Wine / ink / outlined square before a bullet (fit + duties). 8px, nudged to the first line's x-height. */
function Marker({ kind }: { kind: Marker }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'mt-[0.55em] size-2 shrink-0',
        kind === 'ink' && 'bg-ink',
        kind === 'outlined' && 'box-border border-2 border-ink bg-transparent',
        kind === 'wine' && 'bg-ground-accent',
      )}
    />
  )
}

type RenderedGroup = { group: Group; items: NonNullable<Group['items']> }

/** A micro-caption group title with a marked list under it. */
function MarkedGroup({ g, cols = false }: { g: RenderedGroup; cols?: boolean }) {
  return (
    <>
      <h3 className="t-meta m-0">{g.group.title}</h3>
      <ul
        className={cx(
          'm-0 mt-4 list-none p-0 text-[1rem] leading-[1.55]',
          cols ? 'grid gap-x-6 gap-y-3.5 md:grid-cols-2' : 'flex flex-col gap-3.5',
        )}
      >
        {g.items.map((it, ii) => (
          <li key={it.id ?? ii} className="flex gap-3">
            <Marker kind={g.group.marker ?? 'wine'} />
            <span>
              {has(it.lead) ? <strong className="font-bold">{it.lead.trim().replace(/[:.]$/, '')}. </strong> : null}
              {it.text}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Eyebrow + wine-accent h2 shared by the three new presentations. */
function SheetHead({ eyebrow, eyebrowTick, heading, accentPhrase }: Pick<Props, 'eyebrow' | 'eyebrowTick' | 'heading' | 'accentPhrase'>) {
  if (!has(eyebrow) && !has(heading)) return null
  return <SectionHead eyebrow={eyebrow} tick={eyebrowTick !== false} heading={heading} accent={accentPhrase} />
}

/** `box.note` with `{link}` replaced by the box link; the link goes at the end when there is no marker. */
function NoteWithLink({ note, link }: { note: string; link: NonNullable<Props['box']>['link'] }) {
  const linked = Boolean(resolveLinkHref(link) && has(link?.label))
  const anchor = linked ? (
    // Inline in a sentence: the 44px target comes from the extended hit area, not from a taller line.
    <CMSLink link={link} className="-my-2.5 inline-flex min-h-target items-center font-bold text-ink no-underline">
      <span className="ix-rule">{link?.label}</span>
    </CMSLink>
  ) : null
  if (!linked) return <>{note.replace(NOTE_LINK, '').trim()}</>
  if (!NOTE_LINK.test(note)) return <>{note} {anchor}</>
  const [before, ...rest] = note.split(NOTE_LINK)
  return (
    <>
      {before}
      {anchor}
      {rest.join('{link}')}
    </>
  )
}

/** Note under a hairline, in a grey card or panel. */
function CardNote({ box, className }: { box: Props['box']; className?: string }) {
  const note = box?.note
  if (!has(note)) return null
  return (
    <p className={cx('m-0 mt-6 border-t border-divider pt-4 text-[0.9375rem] leading-[1.55] text-gray-warm', className)}>
      <NoteWithLink note={note} link={box?.link} />
    </p>
  )
}

function Numbers({ numbers, section }: { numbers: Props['numbers']; section: boolean }) {
  const items = (numbers?.items ?? []).filter((n) => has(n?.value))
  if (!items.length) return null
  const rows = numbers?.layout === 'rows'
  return (
    <div className="bg-(--section-alt,var(--color-gray-light)) p-5 md:p-6">
      {has(numbers?.label) ? <p className="t-meta m-0">{numbers.label}</p> : null}
      {rows ? (
        <dl className={cx('flex flex-col gap-5', has(numbers?.label) && 'mt-4')}>
          {items.map((n, i) => (
            <div key={n.id ?? i} className="grid grid-cols-[5.5rem_1fr] items-baseline gap-4 md:grid-cols-[6.5rem_1fr]">
              <dt className={cx('font-display text-[1.5rem] leading-none md:text-[1.75rem]', n.accent && 'text-ground-accent')}>{n.value}</dt>
              <dd className="text-[0.9375rem] leading-[1.55]">
                {has(n.lead) ? <strong className="font-bold">{n.lead} </strong> : null}
                {withBreaks(n.text, section)}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <dl className={cx('grid grid-cols-3 gap-4', has(numbers?.label) && 'mt-4')}>
          {items.map((n, i) => (
            <div key={n.id ?? i} className="flex flex-col">
              <dt className={cx('font-display text-[1.75rem] leading-none md:text-[2.25rem]', n.accent && 'text-ground-accent')}>{n.value}</dt>
              {has(n.text) ? <dd className="mt-2.5 text-[0.8125rem] leading-[1.45] md:text-[0.875rem]">{withBreaks(n.text, section)}</dd> : null}
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function Box({ box }: { box: Props['box'] }) {
  if (!has(box?.body)) return null
  const linked = resolveLinkHref(box?.link) && has(box?.link?.label)
  return (
    <div className="border border-divider p-5 md:p-6">
      {has(box?.label) ? <p className="t-meta m-0">{box.label}</p> : null}
      <p className={cx('text-[0.9375rem] leading-[1.6] md:text-body-mobile', has(box?.label) && 'mt-2.5')}>
        {box.body}
        {linked ? (
          <>
            {' '}
            <CMSLink link={box?.link} className="-my-2.5 inline-flex min-h-target items-center font-bold text-ink no-underline">
              <span className="ix-rule">{box?.link?.label}</span>
            </CMSLink>
          </>
        ) : null}
      </p>
    </div>
  )
}

function NextStep({ next, section }: { next: Props['nextStep']; section: boolean }) {
  if (!resolveLinkHref(next?.link) || !has(next?.link?.label)) return null
  if (section) {
    return (
      <div className="-mt-4">
        <CMSLink link={next?.link} className="inline-flex min-h-target items-center font-bold text-ink no-underline">
          <span className="ix-rule">{next?.link?.label}</span>
        </CMSLink>
      </div>
    )
  }
  return (
    <div className="border-t border-divider pt-4">
      {has(next?.label) ? <p className="t-meta m-0">{next.label}</p> : null}
      <CMSLink
        link={next?.link}
        className="mt-1 inline-flex min-h-target items-center text-[1.125rem] font-bold leading-tight text-ink no-underline md:text-[1.25rem]"
      >
        <span className="ix-rule">{next?.link?.label}</span>
      </CMSLink>
    </div>
  )
}

const SHEET_SECTION = 'scroll-mt-31 md:scroll-mt-34'

/** `fit` (service pages "Who it's for"): copy left, grey card of marked lists + note right. */
function FitSheet(props: Props) {
  const { anchorId, why, box, included } = props
  const paragraphs = paragraphsOf(why?.body)
  const groups = (included?.groups ?? []).filter((g) => has(g?.title))
  const rendered: RenderedGroup[] = groups.map((g) => ({ group: g as Group, items: (g.items ?? []).filter((it) => has(it?.text)) }))
  const hasCard = rendered.length > 0 || has(box?.note) || has(box?.body)
  return (
    <Section tone="light" pad="none" id={has(anchorId) ? anchorId : undefined} className={cx('py-section-mobile md:py-section', has(anchorId) && SHEET_SECTION)}>
      <Container>
        <div className={cx('grid items-start gap-10 lg:gap-18', hasCard && 'lg:grid-cols-[7fr_5fr]')}>
          <div>
            <SheetHead {...props} />
            {paragraphs.length ? (
              <div className={cx('flex max-w-[62ch] flex-col gap-4 text-[1rem] leading-[1.65] md:text-[1.0625rem]', (has(props.eyebrow) || has(props.heading)) && HEAD_GAP)}>
                <Paragraphs paragraphs={paragraphs} />
              </div>
            ) : null}
          </div>
          {hasCard ? (
            <div className="bg-(--section-alt,var(--color-gray-light)) p-6 md:p-8">
              {rendered.map((g, gi) => (
                <div key={g.group.id ?? gi} className={cx(gi > 0 && 'mt-6 border-t border-divider pt-5')}>
                  <MarkedGroup g={g} />
                </div>
              ))}
              {has(box?.body) ? (
                <p className={cx(CLOSER, rendered.length > 0 && 'mt-6')}>{box?.body}</p>
              ) : null}
              <CardNote box={box} className={rendered.length === 0 && !has(box?.body) ? 'mt-0 border-t-0 pt-0' : undefined} />
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  )
}

/** `deliverables` (service pages "What you get"): label/line rows left, grey "You own it" panel right. */
function DeliverablesSheet(props: Props) {
  const { anchorId, box, differentiators } = props
  const rows = (differentiators?.rows ?? []).filter((r) => has(r?.label) && has(r?.line))
  const panel = has(box?.body) || has(box?.label) || has(box?.note)
  return (
    <Section
      tone="light"
      pad="none"
      id={has(anchorId) ? anchorId : undefined}
      className={cx('border-t border-divider pb-10 pt-14 md:pb-14 md:pt-24', has(anchorId) && SHEET_SECTION)}
    >
      <Container>
        <SheetHead {...props} />
        {rows.length || panel ? (
          <div className={cx(HEAD_GAP, 'grid items-start gap-8 lg:gap-12', rows.length > 0 && panel && 'lg:grid-cols-[7fr_5fr]')}>
            {rows.length ? (
              <dl className="m-0 border-t border-divider">
                {rows.map((r, i) => (
                  <div key={r.id ?? i} className="grid gap-1 border-b border-divider py-5 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-6">
                    <dt className="font-bold">{r.label}</dt>
                    <dd className="m-0 text-[1rem] leading-[1.55]">{r.line}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {panel ? (
              <div className="bg-(--section-alt,var(--color-gray-light)) p-6 md:p-7">
                {has(box?.label) ? <h3 className="t-meta m-0">{box?.label}</h3> : null}
                {has(box?.body) ? (
                  <p className={cx('m-0 text-[1.1875rem] font-bold leading-snug', has(box?.label) && 'mt-2.5')}>{box?.body}</p>
                ) : null}
                <CardNote box={box} className={!has(box?.body) && !has(box?.label) ? 'mt-0 border-t-0 pt-0' : 'mt-5'} />
              </div>
            ) : null}
          </div>
        ) : null}
      </Container>
    </Section>
  )
}

/** `duties` (service pages "Who does what"): grey band, paragraph, then marked lists in hairline-topped columns. */
function DutiesSheet(props: Props) {
  const { anchorId, why, included } = props
  const paragraphs = paragraphsOf(why?.body)
  const groups: RenderedGroup[] = (included?.groups ?? [])
    .filter((g) => has(g?.title))
    .map((g) => ({ group: g as Group, items: (g.items ?? []).filter((it) => has(it?.text)) }))
  return (
    <Section tone="grey" pad="none" id={has(anchorId) ? anchorId : undefined} className={cx('py-section-mobile md:py-section', has(anchorId) && SHEET_SECTION)}>
      <Container>
        <SheetHead {...props} />
        {paragraphs.length ? (
          <div className={cx('flex max-w-[60ch] flex-col gap-3 text-[1rem] leading-[1.65] md:text-[1.0625rem]', (has(props.eyebrow) || has(props.heading)) && HEAD_GAP)}>
            <Paragraphs paragraphs={paragraphs} />
          </div>
        ) : null}
        {groups.length ? (
          <div className={cx('mt-8 grid gap-10 md:mt-12 md:gap-14', groups.length === 2 ? 'md:grid-cols-[5fr_7fr]' : groups.length > 2 && 'md:grid-cols-2')}>
            {groups.map((g, gi) => (
              <div key={g.group.id ?? gi} className="border-t border-divider pt-5">
                <MarkedGroup g={g} cols={g.items.length > 6} />
              </div>
            ))}
          </div>
        ) : null}
      </Container>
    </Section>
  )
}

/**
 * ServiceSheet (brochure p2 / p3). Server component, no interactivity.
 * Phones/tablets: one column in brochure reading order (left column, then
 * right). From `lg`: the brochure's two columns.
 */
export function ServiceSheetBlock(props: Props) {
  if (props.presentation === 'fit') return <FitSheet {...props} />
  if (props.presentation === 'deliverables') return <DeliverablesSheet {...props} />
  if (props.presentation === 'duties') return <DutiesSheet {...props} />
  return <ClassicSheet {...props} />
}

function ClassicSheet({
  presentation,
  eyebrow,
  eyebrowTick,
  heading,
  accentPhrase,
  intro,
  numeral,
  why,
  numbers,
  box,
  nextStep,
  included,
  differentiators,
  anchorId,
}: Props) {
  const section = presentation === 'section'
  const paragraphs = paragraphsOf(why?.body)
  const groups = (included?.groups ?? []).filter((g) => has(g?.title))
  const diffRows = (differentiators?.rows ?? []).filter((r) => has(r?.label) && has(r?.line))
  const hasHead = section && (has(heading) || has(eyebrow) || has(intro) || has(numeral))

  const next = <NextStep next={nextStep} section={section} />
  // `section` stacks below `lg`: two ~330px columns of dense list at md read cramped (critic 2026-12-16, tablet).
  const cols = section ? 'grid gap-10 lg:grid-cols-2 lg:gap-12' : 'grid gap-12 lg:grid-cols-2 lg:gap-x-14'

  return (
    <Section
      tone="light"
      pad="none"
      id={has(anchorId) ? anchorId : undefined}
      className={cx(
        section ? 'border-t border-divider pb-10 pt-section-mobile md:pb-12 md:pt-section' : 'py-section-mobile md:py-section',
        has(anchorId) && SHEET_SECTION,
      )}
    >
      <Container>
        {hasHead ? (
          // One section header (rule 2): SectionHead, then content at HEAD_GAP; no 2px rule under it (rule 4).
          <div className="flex items-end justify-between gap-6">
            <SectionHead eyebrow={eyebrow} tick={eyebrowTick !== false} heading={heading} accent={accentPhrase} lede={intro} className="min-w-0" />
            {has(numeral) ? (
              // Decorative numeral: a display figure in the secondary grey, never louder than the h2 (rule 1).
              <div aria-hidden="true" className="hidden shrink-0 font-display text-h2 leading-[0.8] text-[#5F5A53] md:block">
                {numeral}
              </div>
            ) : null}
          </div>
        ) : null}
        <div className={cx(cols, hasHead && HEAD_GAP)}>
          <div className="flex flex-col gap-7">
            {has(why?.heading) || paragraphs.length ? (
              <div>
                {has(why?.heading) ? <SheetSubhead>{why.heading}</SheetSubhead> : null}
                <div className={cx('flex max-w-[38rem] flex-col gap-3.5 text-[1rem] leading-[1.65] md:text-[1.0625rem]', has(why?.heading) && 'mt-4')}>
                  <Paragraphs paragraphs={paragraphs} />
                </div>
              </div>
            ) : null}
            <Numbers numbers={numbers} section={section} />
            <Box box={box} />
            {section ? null : next}
          </div>

          <div className={cx('flex flex-col', section ? 'gap-6' : 'gap-10')}>
            {groups.length ? (
              <div>
                {has(included?.heading) ? <SheetSubhead>{included.heading}</SheetSubhead> : null}
                <div className={cx('flex flex-col gap-6', has(included?.heading) && 'mt-4')}>
                  {groups.map((g, gi) => {
                    const items = (g.items ?? []).filter((it) => has(it?.text))
                    return (
                      <div key={g.id ?? gi}>
                        {/* Group title: a sub-head in the body face (rule 1), over one hairline. */}
                        <h3 className="t-sub m-0 border-b border-divider pb-2 text-[1.0625rem]! md:text-[1.125rem]!">{g.title}</h3>
                        <ul className="mt-3 flex flex-col gap-2.5 text-[0.9375rem] leading-[1.55] md:text-[1rem]">
                          {items.map((it, ii) => (
                            <li key={it.id ?? ii} className="flex gap-3">
                              <SquareBullet />
                              <span>
                                {has(it.lead) ? (
                                  <strong className="font-bold">
                                    {it.lead.trim().replace(/[:.]$/, '')}
                                    {section ? '.' : ':'}{' '}
                                  </strong>
                                ) : null}
                                {it.text}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {diffRows.length ? (
              <div>
                {has(differentiators?.heading) ? <SheetSubhead>{differentiators.heading}</SheetSubhead> : null}
                <dl className={cx('m-0', has(differentiators?.heading) && 'mt-4')}>
                  {diffRows.map((r, i) => (
                    <div key={r.id ?? i} className={cx('py-3.5', i > 0 && 'border-t border-divider')}>
                      <dt className="t-meta">{r.label}</dt>
                      <dd className="m-0 mt-1 text-[0.9375rem] leading-[1.55] md:text-[1rem]">{r.line}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            {section ? next : null}
          </div>
        </div>
      </Container>
    </Section>
  )
}
