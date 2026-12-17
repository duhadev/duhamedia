import config from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

import type { BlockData } from '@/blocks/types'

import { Container, HEAD_GAP, Section } from '@/components/ui'
import type { Testimonial } from '@/payload-types'

import { SORT, loadFallbackStudy, resolvePicks, sourceWhere, toQuery } from './data'
import { EmptyNote, FallbackStudy, WallHead } from './fallback'
import { FEED_LIST, FeedItems, toFeedCard, type FeedCardData, type FeedLabels } from './feed'
import { FeedLoadMore } from './LoadMore'
import { ReviewWallMasonry } from './wall'

/** Props = the generated `reviewWall` row type (src/payload-types.ts `ReviewWallBlock`). */
export type ReviewWallProps = BlockData<'reviewWall'>

const clampPageSize = (n: number | null | undefined): number => Math.min(24, Math.max(1, Math.round(n ?? 6)))
/**
 * ReviewWall, `feed` variant (Testimonials.dc.html §Testimonial feed,
 * desktop + mobile builds). Server component; the only client code is the
 * Load More island (LoadMore.tsx), mounted only when there is more to show.
 *
 * Empty state (G5, docs/design-rules.md, 2026-12-16): with no published
 * testimonial to show, the section renders in place as a grey band: its header
 * (when set), then the featured PUBLISHED case study as a `row` preview (real,
 * published data only), then the editor's optional `emptyNote`. With neither a
 * published study nor a note it renders nothing. Never "coming soon", never a
 * stand-in review.
 */
export async function ReviewWallBlock(props: ReviewWallProps) {
  if (props.variant === 'wall') return <ReviewWallMasonry {...props} />

  const pageSize = clampPageSize(props.pageSize)
  const showStudyLinks = props.showStudyLinks !== false
  let docs: Testimonial[] = []
  let query: string | null = null
  let hasNextPage = false

  if (props.source === 'manual') {
    docs = await resolvePicks(props.testimonials, showStudyLinks)
  } else {
    const where = sourceWhere(props.sourceFilter)
    try {
      const payload = await getPayload({ config })
      const res = await payload.find({
        collection: 'testimonials',
        draft: false,
        overrideAccess: false,
        depth: 2,
        limit: pageSize,
        sort: SORT,
        where,
      })
      docs = res.docs
      hasNextPage = res.hasNextPage
      query = toQuery({ where, sort: SORT.join(',') }, '', new URLSearchParams()).toString()
    } catch (error) {
      console.error('[ReviewWall] could not load published testimonials; rendering the empty state', error)
    }
  }

  const cards = docs.map((d) => toFeedCard(d, showStudyLinks)).filter((c): c is FeedCardData => c !== null)

  const labels: FeedLabels = {
    video: props.labels?.video ?? 'Video',
    googleReview: props.labels?.googleReview ?? 'Google review',
    linkedin: props.labels?.linkedin ?? 'LinkedIn',
    play: props.labels?.play ?? 'Play the video testimonial from',
    studyLink: props.studyLinkLabel ?? 'Read the full case study',
  }

  const hasHead = Boolean(props.eyebrow?.trim() || props.heading?.trim())
  const header = hasHead ? <WallHead props={props} /> : null

  if (cards.length === 0) {
    const note = props.emptyNote?.trim()
    const study = await loadFallbackStudy()
    if (!study && !note) {
      console.warn('[ReviewWall] no published testimonials and no published featured study; rendering nothing')
      return null
    }
    return (
      <Section tone="grey">
        <Container>
          {header}
          {study ? <FallbackStudy study={study} props={props} /> : null}
          {note ? <EmptyNote note={note} className={study ? 'mt-10 md:mt-14' : hasHead ? HEAD_GAP : undefined} /> : null}
        </Container>
      </Section>
    )
  }

  const more = cards.length > pageSize || (Boolean(query) && hasNextPage)

  return (
    <Section tone="light" pad="none" className="pt-2 pb-8 md:pt-6 md:pb-section">
      <Container>
        {header}
        <div className={hasHead ? HEAD_GAP : undefined}>
        {more ? (
          <FeedLoadMore
            initialCards={cards}
            query={query}
            initialHasNextPage={hasNextPage}
            pageSize={pageSize}
            showStudyLinks={showStudyLinks}
            labels={labels}
            buttonLabel={props.loadMore?.label?.trim() || 'Load more'}
            loadingLabel={props.loadMore?.loadingLabel?.trim() || 'Loading…'}
            errorLabel={props.loadMore?.errorLabel?.trim() || 'Could not load more testimonials. Try again.'}
          />
        ) : (
          <ul className={FEED_LIST}>
            <FeedItems cards={cards} labels={labels} />
          </ul>
        )}
        </div>
      </Container>
    </Section>
  )
}
