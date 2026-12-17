import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import type { BlockData } from '@/blocks/types'
import { RichText, type RichTextData } from '@/components/RichText'
import { ButtonLink, HEAD_GAP, Media, resolveLinkHref, Section, SectionHead, type SectionTone } from '@/components/ui'
import { cx } from '@/lib/cx'
import type { Media as MediaDoc } from '@/payload-types'

import { RichContentBand } from './Band'
import { RichContentLegal } from './Legal'

/** Any Lexical editor state saved by a `richText` field (same shape in every collection). */
export type ArticleBodyData = RichTextData

export type RichContentProps = BlockData<'richContent'>

type UploadNode = { value?: unknown; fields?: { caption?: string | null; alt?: string | null } | null }
type HeadingNode = { tag?: string; children: never }

// G1 (docs/design-rules.md): in-document headings are sub-heads (t-sub, body face, case as entered),
// never Archivo caps. A section break inside the document is a larger gap above the heading.
const H2_BASE = 't-sub [&:not(:first-child)]:mt-5 md:[&:not(:first-child)]:mt-7'
// 01 / 02 / 03 beside the heading, on its baseline: meta weight and grey (G1: never a wine display numeral).
// Counter lives on the prose wrapper.
const H2_NUMBER =
  '[counter-increment:article-section] before:mr-3 before:t-meta before:content-[counter(article-section,decimal-leading-zero)]'

/** Article link style (passed to the shared RichText link converters). */
// Site text-link grammar (interaction system): bold, 2px rule that redraws L->R on hover. Replaces the
// former underline + wine hover, which the final page designs do not use (their links hover to ink).
const LINK_CLASS = 'ix-rule font-bold no-underline'

/**
 * Converters for the article typography (Case Study.dc.html "Article body"),
 * layered over the shared ones in src/components/RichText.tsx (which own the
 * link rules: docPath internal links, unresolved → plain text, safe URLs).
 * - h1 in content becomes h2 (the page's only h1 is the Hero); h5/h6 become h4.
 * - Uploads render through next/image (`Media`) in a 1px hairline frame, caption
 *   below. An unpopulated upload is logged and skipped.
 */
const makeConverters =
  (numbered: boolean): JSXConvertersFunction =>
  () => ({
    heading: ({ node, nodesToJSX }) => {
      const n = node as unknown as HeadingNode & { children: Parameters<typeof nodesToJSX>[0]['nodes'] }
      const children = nodesToJSX({ nodes: n.children })
      const tag = n.tag ?? 'h2'
      if (tag === 'h1' || tag === 'h2') {
        return <h2 className={numbered ? `${H2_BASE} ${H2_NUMBER}` : H2_BASE}>{children}</h2>
      }
      if (tag === 'h3') {
        return (
          <h3 className="t-sub text-[1.125rem]! [&:not(:first-child)]:mt-1.5 md:text-[1.25rem]!">
            {children}
          </h3>
        )
      }
      return <h4 className="text-[1.0625rem] font-bold leading-[1.4] [&:not(:first-child)]:mt-1">{children}</h4>
    },
    quote: ({ node, nodesToJSX }) => (
      <blockquote className="border-l-2 border-ground-accent py-1 pl-4 text-[1.25rem] font-medium leading-[1.45] md:my-1.5 md:pl-5 md:text-[1.375rem]">
        {nodesToJSX({ nodes: node.children })}
      </blockquote>
    ),
    horizontalrule: <hr className="my-2 border-0 border-t border-divider" />,
    upload: ({ node }) => {
      const n = node as unknown as UploadNode
      const doc = n.value
      if (!doc || typeof doc !== 'object') {
        console.error('[RichContent] an image in the text is not populated (deleted or unreadable); skipped')
        return null
      }
      const media = doc as MediaDoc
      if (!media.mimeType?.startsWith('image')) {
        return media.url ? (
          <a href={media.url} className="ix-rule font-bold no-underline" rel="noopener noreferrer">
            {media.filename ?? media.alt}
          </a>
        ) : null
      }
      const caption = n.fields?.caption?.trim()
      return (
        <figure className="md:mt-1.5">
          <div className="border border-divider bg-gray-light">
            <Media
              resource={media}
              alt={n.fields?.alt?.trim() || undefined}
              sizes="(min-width: 768px) 820px, 100vw"
              className="block h-auto w-full"
            />
          </div>
          {caption ? (
            <figcaption className="mt-2 text-[0.8125rem] leading-[1.5] text-gray-warm md:mt-2.5">{caption}</figcaption>
          ) : null}
        </figure>
      )
    },
  })

/**
 * The article prose on its own (no section band): accepts any Lexical value,
 * wherever it comes from (a block field, or a case study's before / strategy /
 * results narrative). `numbered` adds 01/02/03 above each H2.
 */
export function ArticleBody({ data, numbered = true }: { data: ArticleBodyData; numbered?: boolean }) {
  return (
    <RichText
      data={data}
      converters={makeConverters(numbered)}
      linkClassName={LINK_CLASS}
      className={[
        // G1: one reading column (44rem); every node, heading or not, starts on the same left edge.
        'flex max-w-[44rem] flex-col gap-5 text-[1.0625rem] leading-[1.7] md:gap-5.5',
        '[counter-reset:article-section]',
        '[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li+li]:mt-2 [&_li]:marker:text-ground-accent',
        '[&_strong]:font-bold',
      ].join(' ')}
    />
  )
}

/**
 * The article's optional closing box (DEV-SEO / MKT-SEO Article.dc.html "Article
 * body" > "How we do it"): 1px hairline frame, meta label, short text, ghost
 * button (full width in the mobile build). Renders nothing when every part is
 * empty or the link does not resolve and there is no text.
 */
function ArticleCallout({ callout }: { callout: RichContentProps['callout'] }) {
  const eyebrow = callout?.eyebrow?.trim()
  const text = callout?.body?.trim()
  const hasLink = Boolean(resolveLinkHref(callout?.link) && callout?.link?.label?.trim())
  if (!eyebrow && !text && !hasLink) return null
  return (
    <div className="mt-7 max-w-[44rem] border border-divider p-5 text-[1.0625rem] md:mt-8 md:px-6 md:py-5.5">
      {/* Rule 3: the section's one tracked label is its eyebrow; the callout's label is meta. */}
      {eyebrow ? <p className="t-meta">{eyebrow}</p> : null}
      {text ? (
        <p className={eyebrow ? 'mt-2.5 whitespace-pre-line text-[0.9375rem] leading-[1.6]' : 'whitespace-pre-line text-[0.9375rem] leading-[1.6]'}>{text}</p>
      ) : null}
      {hasLink ? (
        <div className={eyebrow || text ? 'mt-4' : undefined}>
          <ButtonLink link={callout?.link} variant="ghost" size="md" className="w-full md:w-auto" />
        </div>
      ) : null}
    </div>
  )
}

/**
 * RichContent (SCHEMA §8.3 item 13): picks the layout by `variant`. `band` and
 * `legal` live in ./Band.tsx and ./Legal.tsx; `article` is below. Server
 * components throughout: pure rendering.
 */
export function RichContentBlock(props: RichContentProps) {
  if (props.variant === 'band') return <RichContentBand {...props} />
  if (props.variant === 'legal') return <RichContentLegal {...props} />
  return <RichContentArticle {...props} />
}

/**
 * RichContent, `article` variant (Case Study.dc.html "Article body", desktop +
 * mobile builds; same prose for About and the SEO article templates). Nothing
 * renders when the body is empty. The optional closing box (`callout`, p13)
 * follows the prose; without one the markup is exactly the pre-S6 article.
 */
function RichContentArticle({
  eyebrow,
  heading,
  accentPhrase,
  numberSections,
  body,
  callout,
  width,
  ground = 'light',
}: RichContentProps & { ground?: SectionTone }) {
  const hasBody = Array.isArray(body?.root?.children) && body.root.children.length > 0
  if (!hasBody && !heading) {
    console.warn('[RichContent] block has no text; rendering nothing')
    return null
  }
  const title = heading?.trim()
  const wide = width === 'wide'

  // `wide` (About) keeps the site container so the reading column's left edge is the hero's and the
  // next sections' left edge (G1: no left-edge jumps); `narrow` keeps its centred 820px column.
  // Rule 8: the section's default rhythm (56/96). `ground` is not a field (the data's `tone` belongs to
  // the band variant and is ignored here): the page-level ground alternation pass may set it.
  return (
    <Section tone={ground}>
      <div className={cx('mx-auto w-full px-container-mobile md:px-container', wide ? 'max-w-site' : 'max-w-205')}>
        {eyebrow?.trim() || title ? <SectionHead eyebrow={eyebrow} heading={title} accent={accentPhrase} /> : null}
        <div className={eyebrow?.trim() || title ? HEAD_GAP : undefined}>
          {hasBody ? <ArticleBody data={body} numbered={numberSections !== false} /> : null}
          <ArticleCallout callout={callout} />
        </div>
      </div>
    </Section>
  )
}
