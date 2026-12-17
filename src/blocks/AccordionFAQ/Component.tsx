import config from '@payload-config'
import { getPayload } from 'payload'
import React, { useId } from 'react'

import type { BlockData } from '@/blocks/types'
import { RichText } from '@/components/RichText'
import { ArrowText, CMSLink, Container, Eyebrow, Section, SectionHead, type SectionTone } from '@/components/ui'
import type { Faq } from '@/payload-types'

type AccordionFAQProps = BlockData<'accordionFAQ'> & {
  /**
   * `mini` only (default true): emit this block's own FAQPage JSON-LD. The
   * `group` variant never emits one; the page router merges all FAQ blocks of
   * a page into ONE FAQPage via `loadAccordionFaqs` + `faqJsonLdItems`.
   */
  emitJsonLd?: boolean
  /** Not a field: RenderBlocks sets it on a `group` that directly follows another `group` (rule 5 join: one document). */
  groundJoin?: boolean
}
type LexicalData = Faq['answer']
/** The minimal question shape the view needs (a `Faq` doc, or a post's inline `faq` item). */
export type FaqItem = { id?: number | string | null; question: string; answer: LexicalData }

const clampLimit = (n: number | null | undefined): number => Math.min(12, Math.max(1, Math.round(n ?? 6)))

/**
 * Published questions only (CLAUDE.md rule 1 / SCHEMA §5). Picks that arrive
 * as bare ids (unpublished or unreadable: population runs through access) or
 * as a non-published object are dropped. The category source queries with
 * `draft: false`, `overrideAccess: false` and an explicit `_status` filter.
 * A failed read is logged and renders nothing.
 */
async function loadFaqs(source: AccordionFAQProps['source'], picks: AccordionFAQProps['faqs'], category: AccordionFAQProps['category'], limit: number | null): Promise<Faq[]> {
  if (source !== 'category') {
    const published = (picks ?? []).filter((f): f is Faq => typeof f === 'object' && f !== null && f._status === 'published')
    return limit === null ? published : published.slice(0, limit)
  }
  if (!category) return []
  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'faqs',
      draft: false,
      overrideAccess: false,
      depth: 1,
      ...(limit === null ? { pagination: false } : { limit }),
      sort: 'sortOrder',
      where: { and: [{ _status: { equals: 'published' } }, { category: { equals: category } }] },
    })
    return docs.filter((d) => d._status === 'published')
  } catch (error) {
    console.error('[AccordionFAQ] could not load published FAQs; rendering nothing', error)
    return []
  }
}

/**
 * Public loader for the page router: the published questions this block would
 * render. Same rules as the render path (published only, limit clamped).
 */
export const loadAccordionFaqs = (block: Pick<AccordionFAQProps, 'source' | 'faqs' | 'category' | 'limit'> & { variant?: AccordionFAQProps['variant'] }): Promise<Faq[]> =>
  loadFaqs(block.source, block.faqs, block.category, block.variant === 'group' ? null : clampLimit(block.limit))

type Node = { type?: unknown; text?: unknown; children?: unknown }

/** Plain text of a Lexical state for the FAQPage JSON-LD (paragraphs/list items separated by a space). */
function plainText(data: LexicalData | null | undefined): string {
  const out: string[] = []
  const walk = (node: Node | null | undefined) => {
    if (!node || typeof node !== 'object') return
    if (typeof node.text === 'string') out.push(node.text)
    // linebreak/tab nodes carry no text; without a separator the words around them fuse.
    if (node.type === 'linebreak' || node.type === 'tab') out.push(' ')
    if (Array.isArray(node.children)) {
      node.children.forEach((c) => walk(c as Node))
      out.push(' ')
    }
  }
  walk((data as { root?: Node } | null)?.root)
  return out.join('').replace(/\s+/g, ' ').trim()
}

/**
 * FAQPage `mainEntity` entries for a list of rendered questions. Pure. The page
 * router concatenates the result of every FAQ block on a page into one
 * `{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity }`.
 */
export const faqJsonLdItems = (faqs: FaqItem[]) =>
  faqs.map((f) => ({
    '@type': 'Question' as const,
    name: f.question,
    acceptedAnswer: { '@type': 'Answer' as const, text: plainText(f.answer) },
  }))

/**
 * One question row (shared by `mini` and `group`; markup unchanged from `mini`).
 * `name` joins the row to its list's exclusive group (native <details name>:
 * opening one closes the others, no JS). Icon: + closed, – open, via CSS only.
 */
function FaqRow({ f, open, name }: { f: FaqItem; open: boolean; name: string }) {
  return (
    <details name={name} open={open ? true : undefined} className="group border-t border-divider">
      <summary className="-mx-3 flex min-h-target cursor-pointer list-none items-center justify-between gap-4 px-3 py-4.5 text-left text-[1.125rem] font-bold transition-colors duration-180 ease-out hover:bg-gray-light focus-visible:bg-gray-light [&::-webkit-details-marker]:hidden">
        {f.question}
        <span aria-hidden="true" className="w-5 shrink-0 text-center font-display text-[20px] leading-none group-open:text-accent-primary">
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">–</span>
        </span>
      </summary>
      <div className="max-w-[62ch] pb-5 text-[1rem] leading-[1.6] font-medium [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <RichText data={f.answer} linkClassName="ix-rule no-underline" disableContainer />
      </div>
    </details>
  )
}

/** Page-edge spacing of a group section (FAQ.dc.html: 64/32/32/64 desktop; mobile 44/28/28/48, the design's 20 opened to 28 so the quiet G1 sub-heads still part the groups). */
const GROUP_SPACING = {
  middle: 'py-7 md:py-8',
  first: 'pt-11 pb-7 md:pt-16 md:pb-8',
  last: 'pt-7 pb-12 md:pt-8 md:pb-16',
  only: 'pt-11 pb-12 md:pt-16 md:pb-16',
} as const

/**
 * `group` variant (FAQ.dc.html category sections, desktop + mobile): h2 as an
 * in-document sub-head (G1: t-sub, body face, case as entered) over the same item list; `anchorId` becomes the section id with
 * a scroll margin clearing the sticky header (72px / 60px) and, from md, the
 * sticky category bar (~56px). Emits no JSON-LD (see `emitJsonLd`).
 */
function GroupFaq({ heading, items, openFirst, allLink, anchorId, spacing, eyebrow, groundJoin, tone = 'light' }: Pick<AccordionFAQProps, 'heading' | 'openFirst' | 'allLink' | 'anchorId' | 'spacing' | 'eyebrow' | 'groundJoin'> & { items: Faq[]; tone?: SectionTone }) {
  // One exclusive group per category section. useId is legal here: this component is synchronous.
  const groupName = useId()
  return (
    <Section id={anchorId || undefined} tone={tone} pad="none" ground={groundJoin ? 'join' : undefined} className={`scroll-mt-31 md:scroll-mt-34 ${GROUP_SPACING[spacing ?? 'middle']}`}>
      <div className="mx-auto w-full max-w-205 px-container-mobile md:px-container">
        {/* G10: the eyebrow always carries the tick. */}
        {eyebrow ? (
          <Eyebrow tick muted className="mb-3">
            {eyebrow}
          </Eyebrow>
        ) : null}
        {/* G1 sub-head at 24px on every width: the 18px bold questions below need a clear step under it. */}
        <h2 className="t-sub mb-3.5 text-[1.5rem]! md:mb-4">{heading}</h2>
        <div>
          {items.map((f, i) => (
            <FaqRow key={f.id} f={f} name={groupName} open={Boolean(openFirst) && i === 0} />
          ))}
        </div>
        <CMSLink link={allLink} className="mt-3 inline-flex min-h-target items-center text-[15px] font-bold no-underline md:mt-4">
          <span className="ix-rule">
            <ArrowText text={allLink?.label ?? ''} />
          </span>
        </CMSLink>
      </div>
    </Section>
  )
}

/**
 * AccordionFAQ, `mini` variant (Services Hub / Shopify / Marketing "FAQ mini",
 * desktop + mobile builds; item grammar from DS FAQItem). Server component:
 * native <details>/<summary> gives keyboard, crawlable answers and the open
 * state with no JS. Renders nothing (quietly; one server-side warn) when no
 * published question is available. Emits FAQPage JSON-LD for exactly the
 * rendered items.
 */
export async function AccordionFAQBlock({ variant, layout, intro, eyebrow, heading, accentPhrase, source, category, faqs, limit, openFirst, allLink, anchorId, spacing, emitJsonLd = true, groundJoin }: AccordionFAQProps) {
  const items = await loadFaqs(source, faqs, category, variant === 'group' ? null : clampLimit(limit))

  if (items.length === 0) {
    console.warn(`[AccordionFAQ] "${heading}" has no published questions; rendering nothing`)
    return null
  }

  if (variant === 'group') {
    return <GroupFaq {...{ heading, items, openFirst, allLink, anchorId, spacing, eyebrow, groundJoin }} />
  }

  return <AccordionFAQItemsView {...{ layout, intro, eyebrow, heading, accentPhrase, anchorId, items, openFirst, allLink, emitJsonLd }} />
}

/**
 * Mini-variant markup over an already-resolved item list (no loading, no
 * filtering: the caller passes only items that may be shown). Used by
 * `AccordionFAQBlock` and by templates that carry inline questions
 * (posts' `faq`). `heading` is optional: with only an `eyebrow` the h2 is
 * omitted (post templates). Renders nothing for an empty list.
 */
export function AccordionFAQItemsView({
  layout,
  intro,
  eyebrow,
  heading,
  accentPhrase,
  anchorId,
  items,
  openFirst,
  allLink,
  emitJsonLd = true,
  tone = 'light',
}: {
  layout?: 'stacked' | 'split' | null
  intro?: string | null
  eyebrow?: string | null
  /** Ignored since G10 (the eyebrow always carries the tick); kept so callers compile. */
  eyebrowTick?: boolean | null
  heading?: string | null
  accentPhrase?: string | null
  anchorId?: string | null
  items: FaqItem[]
  openFirst?: boolean | null
  allLink?: AccordionFAQProps['allLink']
  emitJsonLd?: boolean
  /** Not a field: the page-level ground alternation pass may set it. */
  tone?: SectionTone
}) {
  // One exclusive group per list. useId is legal here: this component is synchronous.
  const groupName = useId()
  if (items.length === 0) return null
  const jsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqJsonLdItems(items) }
  const ld = emitJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} /> : null

  if (layout === 'split') {
    const hasLink = Boolean(allLink?.label?.trim())
    // One markup: on mobile the grid orders head, questions, link; from md the head and link share the left column.
    // Rule 5: the hairline seam above is drawn only when the section above shares this ground; after a
    // ground change (a grey or ink band directly before it) the change of ground is the seam.
    return (
      <Section
        id={anchorId || undefined}
        tone={tone}
        divider="top"
        className="scroll-mt-31 md:scroll-mt-34 [[data-tone=dark]+&]:border-t-0 [[data-tone=grey]+&]:border-t-0"
      >
        <Container className="grid md:grid-cols-2 md:gap-x-14 md:[grid-template-rows:auto_1fr]">
          {/* Rule 2: the shared section header (eyebrow, section-size h2, lede below it). */}
          <SectionHead eyebrow={eyebrow} heading={heading} accent={accentPhrase} lede={intro} className="md:col-start-1 md:row-start-1" />
          <div className="mt-8 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0">
            {items.map((f, i) => (
              <FaqRow key={f.id ?? i} f={f} name={groupName} open={Boolean(openFirst) && i === 0} />
            ))}
            <div className="border-t border-divider" />
          </div>
          {hasLink ? (
            <div className="md:col-start-1 md:row-start-2 md:self-start">
              <CMSLink link={allLink} className="mt-3 inline-flex min-h-target items-center text-[15px] font-bold no-underline md:mt-5">
                <span className="ix-rule">
                  <ArrowText text={allLink?.label ?? ''} />
                </span>
              </CMSLink>
            </div>
          ) : null}
          {ld}
        </Container>
      </Section>
    )
  }

  return (
    <Section id={anchorId || undefined} tone={tone} className="scroll-mt-31 md:scroll-mt-34">
      {/* G1 one content edge: a list FAQ is a container band (left edge on the 144px content edge like its
          neighbours); only the measure is capped. The `group` variant is the reading column of a long-form page. */}
      <Container>
        <div className="max-w-205">
        {/* Rule 2: the shared section header. */}
        {eyebrow?.trim() || heading?.trim() ? <SectionHead eyebrow={eyebrow} heading={heading} accent={accentPhrase} /> : null}
        <div className={heading?.trim() ? 'mt-8 md:mt-10' : eyebrow?.trim() ? 'mt-5 md:mt-6' : undefined}>
          {items.map((f, i) => (
            <FaqRow key={f.id ?? i} f={f} name={groupName} open={Boolean(openFirst) && i === 0} />
          ))}
        </div>
        <CMSLink link={allLink} className="mt-3 inline-flex min-h-target items-center text-[15px] font-bold no-underline md:mt-4">
          <span className="ix-rule">
            <ArrowText text={allLink?.label ?? ''} />
          </span>
        </CMSLink>
        {emitJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} /> : null}
        </div>
      </Container>
    </Section>
  )
}
