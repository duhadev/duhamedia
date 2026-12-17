import React from 'react'

import { ArticleBody, type ArticleBodyData } from '@/blocks/RichContent/Component'
import { Container, Section } from '@/components/ui'
import type { CaseStudy } from '@/payload-types'

/**
 * The case study's story (brochure p6 content, owner 2026-11-08): Why
 * (`narrative.before`), How (`strategy`), What (`results`), What's next
 * (`next`, optional), then the pull line (`aside`, optional). Locked p2 order
 * is kept: these are still The Before → The Strategy → The Results, retitled.
 *
 * Composition pass (design-rules G1, G6, rules 3 + 4; 2026-12-16): one reading
 * column on the page's single left edge (`READING_COLUMN`, the same column as
 * the article hero and the results table), the parts in one column at every
 * width, in-document headings as `t-sub` sub-heads, a hairline (not a 2px ink
 * rule) above the story, and the pull line as an unboxed in-column quote: body
 * face, larger, normal weight, hairline above, `t-meta` caption. No ink box.
 * Server component; the prose is the article typography (RichContent).
 */

/** The case study's one reading column: the article hero's `max-w-205` column (hero copy, results table). */
export const READING_COLUMN = 'md:max-w-205'

type Narrative = CaseStudy['narrative']

/** True when the Lexical state holds at least one non-blank text node. */
const hasText = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false
  const n = node as { text?: unknown; children?: unknown; root?: unknown }
  if (typeof n.text === 'string' && n.text.trim()) return true
  if (n.root) return hasText(n.root)
  return Array.isArray(n.children) && n.children.some(hasText)
}

function Part({ title, body }: { title?: string | null; body?: unknown }) {
  if (!hasText(body)) return null
  const heading = title?.trim()
  return (
    <section className="flex flex-col gap-3 md:gap-3.5">
      {heading ? <h2 className="t-sub">{heading}</h2> : null}
      <ArticleBody data={body as ArticleBodyData} numbered={false} />
    </section>
  )
}

export function CaseStudyStory({ narrative }: { narrative: Narrative }) {
  const quote = narrative?.aside?.quote?.trim()
  const caption = narrative?.aside?.caption?.trim()
  const parts = [narrative?.before, narrative?.strategy, narrative?.results, narrative?.next]
  if (!parts.some((p) => hasText(p?.body)) && !quote) return null

  return (
    <Section tone="light" pad="none" className="pb-section-mobile md:pb-section">
      <Container className={READING_COLUMN}>
        <div className="border-t border-divider pt-9 md:pt-12">
          <div className="flex max-w-[44rem] flex-col gap-10 md:gap-12">
          <Part title={narrative?.before?.title} body={narrative?.before?.body} />
          <Part title={narrative?.strategy?.title} body={narrative?.strategy?.body} />
          <Part title={narrative?.results?.title} body={narrative?.results?.body} />
          <Part title={narrative?.next?.title} body={narrative?.next?.body} />
          {quote ? (
            <figure className="m-0 border-t border-divider pt-7 md:pt-9">
              <blockquote className="m-0 text-[1.375rem] font-normal leading-[1.4] tracking-[-0.01em] whitespace-pre-line md:text-[1.75rem] md:leading-[1.35]">
                {quote}
              </blockquote>
              {caption ? <figcaption className="t-meta mt-3.5 md:mt-4">{caption}</figcaption> : null}
            </figure>
          ) : null}
          </div>
        </div>
      </Container>
    </Section>
  )
}
