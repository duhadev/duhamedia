import React from 'react'

import { StudyPreview } from '@/components/StudyPreview'
import { HEAD_GAP, SectionHead } from '@/components/ui'
import { cx } from '@/lib/cx'
import type { CaseStudy } from '@/payload-types'

import type { ReviewWallProps } from './Component'

/**
 * Shared pieces of the ReviewWall header and its launch (empty) state, G5 in
 * docs/design-rules.md. Server-safe, no I/O: the data is loaded by the caller.
 */

/** The block's own eyebrow / heading as the one section header (rule 2), or null when both are empty. */
export function WallHead({ props }: { props: Pick<ReviewWallProps, 'eyebrow' | 'heading' | 'accentPhrase'> }) {
  if (!props.eyebrow?.trim() && !props.heading?.trim()) return null
  return <SectionHead eyebrow={props.eyebrow} heading={props.heading} accent={props.accentPhrase} />
}

/** The editor's optional `emptyNote`, one quiet line over a hairline. */
export function EmptyNote({ note, className }: { note: string; className?: string }) {
  return (
    <p className={cx('m-0 max-w-[62ch] whitespace-pre-line border-t border-divider pt-5 text-small-mobile text-[#5F5A53] md:text-small', className)}>
      {note}
    </p>
  )
}

/**
 * The featured PUBLISHED study as a `row` preview under the section header.
 * With no heading of its own, the study title is the section's h2 (§12 content gap).
 */
export function FallbackStudy({
  study,
  props,
  className,
}: {
  study: CaseStudy
  props: Pick<ReviewWallProps, 'eyebrow' | 'heading' | 'accentPhrase' | 'studyLinkLabel'>
  className?: string
}) {
  const hasHead = Boolean(props.eyebrow?.trim() || props.heading?.trim())
  return (
    <div className={cx(hasHead && HEAD_GAP, className)}>
      <StudyPreview
        study={study}
        size="row"
        linkLabel={props.studyLinkLabel?.trim() || 'Read the case study'}
        headingAs={props.heading?.trim() ? 'h3' : 'h2'}
      />
    </div>
  )
}
