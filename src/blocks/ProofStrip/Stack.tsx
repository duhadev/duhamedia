import config from '@payload-config'
import { getImageProps } from 'next/image'
import { getPayload } from 'payload'
import React from 'react'

import type { BlockData } from '@/blocks/types'
import { Container, HEAD_GAP, Section, SectionHead } from '@/components/ui'
import { cx } from '@/lib/cx'
import type { Client, Media as MediaDoc } from '@/payload-types'

import '@/components/night/night.css'
import './stack.css'

/**
 * ProofStrip, `stack` variant ("Stacked cards", design-reference/home-merge-2026-12-18 N7Stack.dc.html,
 * cards 2-4; approved for build 2026-12-18 as a homepage section under the merge hero). One card per
 * client store: number + domain, the store name, a link to the live store (new tab, followed: decision
 * 2026-12-18) and a flat, frameless screenshot of the live homepage (phone shot below md, desktop shot
 * from md). The cards are `position: sticky`, so each slides up over the last with the earlier cards'
 * top edges peeking; where the browser has scroll-driven animations (`animation-timeline`, inside
 * `@supports`) the card behind also shrinks and dims. Elsewhere they stack the same, without the dim.
 * After the last card the page scrolls on.
 *
 * Grounds: like the merge hero above it, black under `prefers-color-scheme: dark` (N7's own palette),
 * the page's alternating ground otherwise (stack.css).
 *
 * Fallback (no screenshot on a client): a compact name card, never an empty frame. No clients → nothing.
 * No metrics, ever: names, links and screenshots only. Server component (no client JS).
 */
export async function ProofStack({
  heading,
  clients,
  linkLabel,
  previewClients,
}: BlockData<'proofStrip'> & { previewClients?: Client[] }) {
  const stores = previewClients ?? (await resolveStores(clients))
  if (!stores.length) return null
  const total = stores.length
  const label = linkLabel?.trim()

  return (
    <Section tone="light" pad="none" className="pst">
      <div className="pst-ground py-section-mobile md:py-section">
        <Container>
          {heading?.trim() ? <SectionHead heading={heading} className="pst-head" /> : null}
          <ol className={cx('pst-list m-0 list-none p-0', heading?.trim() && HEAD_GAP)} aria-label={heading?.trim() || 'Stores'}>
            {stores.map((client, i) => (
              <StoreCard key={client.id} client={client} index={i} total={total} linkLabel={label} />
            ))}
          </ol>
        </Container>
      </div>
    </Section>
  )
}

const shotOf = (m: Client['storeShotDesktop']) => (m && typeof m === 'object' && m.url ? m : null)

/** Payload's upload URLs are absolute (serverURL); next/image's localPatterns want the path (as in Media.tsx). */
const localPath = (url: string): string => {
  if (url.startsWith('/')) return url
  try {
    const u = new URL(url)
    return `${u.pathname}${u.search}`
  } catch {
    return url
  }
}

/**
 * The screenshot, art-directed (next/image getImageProps + <picture>, the Next docs' "Art Direction"
 * pattern): the phone shot below md, the desktop shot from md, ONE <img>, so a browser downloads only
 * the one it shows. Either stands in for the other when it is missing. The first card's is eager: at
 * several widths it is the page's LCP image (QA 2026-12-18); every other card stays lazy.
 */
function Shot({ desktop, mobile, eager }: { desktop: MediaDoc | null; mobile: MediaDoc | null; eager: boolean }) {
  const wide = desktop ?? mobile
  const narrow = mobile ?? desktop
  if (!wide || !narrow || !wide.url || !narrow.url) return null
  const loading = eager ? 'eager' : 'lazy'
  const alt = wide.alt ?? ''
  const {
    props: { srcSet: wideSet, sizes: wideSizes },
  } = getImageProps({
    src: localPath(wide.url),
    alt,
    width: wide.width ?? 1440,
    height: wide.height ?? 900,
    sizes: '(min-width: 1200px) 760px, 66vw',
    loading,
  })
  const {
    props: { srcSet: narrowSet, ...img },
  } = getImageProps({
    src: localPath(narrow.url),
    alt,
    width: narrow.width ?? 780,
    height: narrow.height ?? 1688,
    sizes: '100vw',
    loading,
    fetchPriority: eager ? 'high' : undefined,
  })
  return (
    <picture>
      <source media="(min-width: 48rem)" srcSet={wideSet} sizes={wideSizes} />
      <source srcSet={narrowSet} sizes={img.sizes} />
      {/* alt comes from the media doc (required on upload) */}
      <img {...img} alt={alt} className="pst-img" />
    </picture>
  )
}

function StoreCard({ client, index, total, linkLabel }: { client: Client; index: number; total: number; linkLabel?: string }) {
  const href = client.website?.trim()
  const url = href && /^https:\/\//i.test(href) ? href : null
  const domain = url ? new URL(url).hostname.replace(/^www\./, '').toLowerCase() : null
  const desktop = shotOf(client.storeShotDesktop)
  const mobile = shotOf(client.storeShotMobile)
  const hasShot = Boolean(desktop || mobile)
  const num = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`

  return (
    <li className={cx('pst-card', !hasShot && 'pst-card-bare')} style={{ '--i': index } as React.CSSProperties}>
      <article className="pst-in" aria-label={client.name}>
        <div className="pst-meta">
          <p className="pst-kicker t-meta m-0">
            {num}
            {domain ? <span> · {domain}</span> : null}
          </p>
          <div className="pst-foot">
            <h3 className="pst-name m-0 font-display font-normal uppercase">{client.name}</h3>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" className="pst-link">
                <span>{linkLabel || domain}</span>
                <span className="sr-only"> ({client.name}, opens in a new tab)</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="pst-arrow ix-arrow-ne">
                  <path d="M7 17 17 7M8 7h9v9" />
                </svg>
              </a>
            ) : null}
          </div>
        </div>
        {hasShot ? (
          <div className="pst-shot">
            <Shot desktop={desktop} mobile={mobile} eager={index === 0} />
          </div>
        ) : null}
      </article>
    </li>
  )
}

/** Picked clients in their order, else every published client ticked "Show in logo strip" (sortOrder). Published only. */
async function resolveStores(picked: BlockData<'proofStrip'>['clients']): Promise<Client[]> {
  try {
    const payload = await getPayload({ config })
    const ids = (picked ?? []).map((c) => (typeof c === 'number' ? c : c?.id)).filter((id): id is number => typeof id === 'number')
    if (ids.length) {
      const { docs } = await payload.find({
        collection: 'clients',
        where: { id: { in: ids }, _status: { equals: 'published' } },
        depth: 1,
        limit: ids.length,
        pagination: false,
        overrideAccess: false,
      })
      return ids.map((id) => docs.find((d) => d.id === id)).filter((c): c is Client => Boolean(c))
    }
    const { docs } = await payload.find({
      collection: 'clients',
      where: { showInLogoStrip: { equals: true }, _status: { equals: 'published' } },
      sort: 'sortOrder',
      depth: 1,
      limit: 6,
      pagination: false,
      overrideAccess: false,
    })
    return docs
  } catch (error) {
    console.error('[ProofStrip] could not load the stores for the stacked cards; section hidden', error)
    return []
  }
}
