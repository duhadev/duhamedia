import React from 'react'

import type { BlockData } from '@/blocks/types'
import { ButtonLink, CMSLink, Container, Media, Section, SectionHead } from '@/components/ui'
import { resolveLinkHref } from '@/components/ui/CMSLink'
import type { Media as MediaDoc, TeamMember } from '@/payload-types'

import { StoryMore } from './StoryMore'

type TeamIntroData = BlockData<'teamIntro'> & {
  /** Not a field. `reading`: sit on the 820px reading column (G1 one content edge); RenderBlocks sets it under an FAQ document. */
  column?: 'container' | 'reading'
}

type Platform = NonNullable<TeamMember['socials']>[number]['platform']

const SOCIAL: Record<Platform, { label: string; path: string }> = {
  linkedin: {
    label: 'LinkedIn',
    path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z',
  },
  x: {
    label: 'X',
    path: 'M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L1.4 2h6.8l4.7 6.2L18.9 2zm-1.2 18h1.8L6.8 3.9H4.9L17.7 20z',
  },
  github: {
    label: 'GitHub',
    path: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z',
  },
  instagram: {
    label: 'Instagram',
    path: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm5.25-3.25a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z',
  },
  youtube: {
    label: 'YouTube',
    path: 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2C.5 9.1.5 12 .5 12s0 2.9.5 4.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-4.8.5-4.8s0-2.9-.5-4.8zM9.7 15.5v-7l6 3.5-6 3.5z',
  },
  facebook: {
    label: 'Facebook',
    path: 'M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z',
  },
}

// Padding on the anchor gives the 44px target; the underline lives on the inner
// span so the look is unchanged.
const LINK_CLASS = 'inline-block py-3 text-[15px] font-bold text-ink no-underline'
const LINK_TEXT_CLASS = 'ix-rule py-1'

function IntroLink({ link, className }: { link: TeamIntroData['link']; className: string }) {
  const label = resolveLinkHref(link) ? link?.label?.trim() : ''
  if (!label) return null
  return (
    <CMSLink link={link} className={`${LINK_CLASS} ${className}`}>
      <span className={LINK_TEXT_CLASS}>{label}</span>
    </CMSLink>
  )
}

/**
 * TeamIntro (Homepage.dc.html "Founder" x2, desktop + mobile builds).
 * Server component: no interactivity.
 * - `intro`: text column + 4:5 photo (full-bleed under the text on mobile).
 *   No photo: text only, the layout stays single-column.
 * - `founder-card` (human layout, 2026-10-29): text column (headline, body,
 *   optional pull quote, the link as a primary button) and a boxed person card
 *   (DS card grammar: 2px ink border, shadow-card). Card = photo, name, role,
 *   the member's one-line bio, socials. From `lg` the card sits in a 380px right
 *   column (the `intro` variant's column grammar) with a large square photo;
 *   below `lg` it stacks after the button with the round 80px avatar beside the
 *   name. No photo: the card renders without it. No member, or a member that is
 *   not published/populated: the whole block renders nothing (console.error).
 */
const STORY_P = 'max-w-[68ch] whitespace-pre-line text-body-mobile leading-[1.7] text-[#3A3630] md:text-[1.0625rem] md:leading-[1.65]'

/**
 * Founder story with "Read more" (human, 2026-10-29): the first paragraph always shows, the rest
 * opens from a "Read more" text link directly under the visible text (StoryMore); the CTA button
 * stays below, on its own row. One paragraph only: plain text, no toggle. Paragraphs = blank-line separated.
 */
function FounderStory({ body }: { body: string }) {
  const [first, ...rest] = body.split(/\n[ \t]*\n/).map((p) => p.trim()).filter(Boolean)
  if (!rest.length) return <p className={STORY_P}>{first}</p>
  // One block-level wrapper: the toggle is part of the story, never of the CTA row below it.
  return (
    <div data-story>
      <p className={STORY_P}>{first}</p>
      <StoryMore>
        {rest.map((p, i) => (
          <p key={i} className={STORY_P}>
            {p}
          </p>
        ))}
      </StoryMore>
    </div>
  )
}

export function TeamIntroBlock({
  variant,
  presentation,
  moreLink,
  eyebrow,
  heading,
  accentPhrase,
  body,
  pullQuote,
  photo,
  member,
  link,
  column,
}: TeamIntroData) {
  if (variant === 'founder-card') {
    const person = member && typeof member === 'object' ? member : null
    if (!person || (person._status && person._status !== 'published')) {
      console.error(
        '[TeamIntro] founder-card has no published team member (empty, unpopulated or draft); rendering nothing.',
      )
      return null
    }
    const socials = (person.socials ?? []).filter((s) => s.url && SOCIAL[s.platform])
    const portrait = person.photo && typeof person.photo === 'object' ? person.photo : null
    const bio = person.bio?.trim()
    const section = presentation === 'section'
    const quote = section ? undefined : pullQuote?.trim()
    const paragraphs = section && body ? body.split(/\n[ \t]*\n/).map((p) => p.trim()).filter(Boolean) : []
    const moreLabel = section && resolveLinkHref(moreLink) ? moreLink?.label?.trim() : ''

    const socialList = (compact: boolean) =>
      socials.length ? (
        <ul className={compact ? '-mb-2 flex flex-wrap justify-between gap-x-4 md:justify-start md:gap-x-7' : 'mt-3 -mb-2 flex flex-nowrap justify-between'}>
          {socials.map((s, i) => (
            <li key={s.id ?? i}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${person.name} on ${SOCIAL[s.platform].label} (opens in a new tab)`}
                className="inline-flex min-h-target items-center gap-1.5 text-[13px] font-bold text-ink no-underline"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4">
                  <path d={SOCIAL[s.platform].path} />
                </svg>
                {SOCIAL[s.platform].label}
              </a>
            </li>
          ))}
        </ul>
      ) : null

    if (section) {
      // Composition pass (2026-12-16, revised): the live homepage structure and order (text, buttons,
      // then the founder identity: right column from lg, below the buttons on phones). The only change
      // is that the identity is no longer a boxed card with an offset shadow: unboxed, a hairline at most.
      return (
        <Section tone="light">
          <Container className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-16">
            <div>
              <SectionHead eyebrow={eyebrow} heading={heading} accent={accentPhrase} />
              {paragraphs.length ? (
                <div className="mt-5 flex max-w-[38rem] flex-col gap-4 md:mt-6">
                  {paragraphs.map((p, i) => (
                    <p key={i} className={STORY_P}>
                      {p}
                    </p>
                  ))}
                </div>
              ) : null}
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 md:mt-8">
                <ButtonLink link={link} variant="dark" />
                {moreLabel ? (
                  <CMSLink
                    link={moreLink}
                    className="inline-flex min-h-target items-center border-b-2 border-ink text-[15px] font-bold text-ink no-underline"
                  >
                    {moreLabel}
                  </CMSLink>
                ) : null}
              </div>
            </div>
            {/* identity stays one group (max 380px, the live card width) below lg */}
            <div className="mt-10 max-w-95 border-t border-divider pt-6 lg:mt-0 lg:max-w-none lg:border-t-0 lg:pt-0">
              {portrait ? (
                <div className="relative mb-5 hidden aspect-square overflow-hidden bg-gray-light lg:block">
                  <Media resource={portrait} fill sizes="(min-width: 1024px) 340px, 1px" alt="" className="object-cover" />
                </div>
              ) : null}
              <div className="flex items-center gap-4">
                {portrait ? (
                  <div className="relative size-19 flex-none overflow-hidden rounded-full md:size-20 lg:hidden">
                    <Media resource={portrait} fill sizes="80px" alt="" className="object-cover" />
                  </div>
                ) : null}
                <div className="flex flex-col gap-0.5">
                  <span className="t-sub text-[1.125rem]!">{person.name}</span>
                  <span className="t-meta">{person.role}</span>
                </div>
              </div>
              <div className="mt-2 border-t border-divider pt-1">{socialList(false)}</div>
            </div>
          </Container>
        </Section>
      )
    }

    // `standard` (/about, /faq), composition pass G4/G9/G10 (2026-12-16): the same identity as the
    // home section, unboxed (rule 4), in the same order (text, button, then the identity: right
    // column from lg, below on phones). The portrait column is narrower and centred against the text
    // so a short intro no longer leaves a tall empty left column beside a 330px photo. The member's
    // bio is hidden when the section has its own intro (G9: it repeats the intro), never deleted.
    const showBio = Boolean(bio) && !body?.trim()
    return (
      <Section tone="light" divider="top">
        <Container className={column === 'reading' ? 'md:max-w-205 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center lg:gap-8' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center lg:gap-16'}>
          <div>
            <SectionHead eyebrow={eyebrow} heading={heading} accent={accentPhrase} />
            {body ? (
              <div className="mt-5 max-w-[38rem] md:mt-6">
                <FounderStory body={body} />
              </div>
            ) : null}
            {/* Pull quote: RichContent's quote grammar (4px accent rule, display caps) in the
                accent colour at the h3 size. A <p>, not <blockquote>: it is the section's own
                line, not a quotation from a source. */}
            {quote ? (
              <p className="mt-7 max-w-[34ch] border-l-4 border-ground-accent py-1 pl-4 font-display text-h3-mobile font-normal whitespace-pre-line text-ground-accent uppercase md:mt-8 md:pl-5 md:text-h3">
                {quote}
              </p>
            ) : null}
            <ButtonLink link={link} variant="wine" className="mt-7 md:mt-8" />
          </div>
          {/* identity stays one group (max 380px) below lg */}
          <div className="mt-10 max-w-95 border-t border-divider pt-6 lg:mt-0 lg:max-w-none lg:border-t-0 lg:pt-0">
            {portrait ? (
              <div className="relative mb-5 hidden aspect-square overflow-hidden bg-gray-light lg:block">
                <Media resource={portrait} fill sizes="(min-width: 1024px) 280px, 1px" alt="" className="object-cover" />
              </div>
            ) : null}
            <div className="flex items-center gap-4">
              {portrait ? (
                <div className="relative size-19 flex-none overflow-hidden rounded-full md:size-20 lg:hidden">
                  <Media resource={portrait} fill sizes="80px" alt="" className="object-cover" />
                </div>
              ) : null}
              <div className="flex flex-col gap-0.5">
                <span className="t-sub text-[1.125rem]!">{person.name}</span>
                <span className="t-meta">{person.role}</span>
              </div>
            </div>
            {showBio ? <p className="mt-3.5 whitespace-pre-line text-small-mobile text-[#3A3630] md:text-small">{bio}</p> : null}
            {socials.length ? <div className="mt-2 border-t border-divider pt-1">{socialList(false)}</div> : null}
          </div>
        </Container>
      </Section>
    )
  }

  const hasPhoto = Boolean(photo && typeof photo === 'object' && photo.url)

  return (
    <Section tone="light" pad="none" className={`pt-12 md:py-section ${hasPhoto ? '' : 'pb-12'}`}>
      <Container className={hasPhoto ? 'flex flex-col gap-7 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] md:items-center md:gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16' : ''}>
        <div>
          <SectionHead eyebrow={eyebrow} heading={heading} accent={accentPhrase} />
          {body ? <p className="mt-4 max-w-[52ch] whitespace-pre-line text-[1.0625rem] leading-[1.6] md:mt-5 md:text-body">{body}</p> : null}
          <IntroLink link={link} className="mt-1.5 md:mt-2" />
        </div>
        {hasPhoto ? (
          <div className="relative -mx-5 aspect-4/5 bg-gray-light md:mx-0">
            <Media resource={photo as MediaDoc} fill sizes="(min-width: 1024px) 380px, (min-width: 768px) 300px, 100vw" className="object-cover" />
          </div>
        ) : null}
      </Container>
    </Section>
  )
}
