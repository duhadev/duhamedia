import config from '@payload-config'
import { getPayload } from 'payload'
import React, { useId } from 'react'

import { Container, HEAD_GAP, Media, Section } from '@/components/ui'
import { cx } from '@/lib/cx'
import { fillScarcityTokens } from '@/lib/scarcity'
import type { Client, Scarcity } from '@/payload-types'

import type { ReviewWallProps } from './Component'
import { loadFallbackStudy, loadWallTestimonials } from './data'
import { EmptyNote, FallbackStudy, WallHead } from './fallback'
import { TextCard, toFeedCard, type FeedCardData, type FeedLabels } from './feed'

/**
 * ReviewWall, `wall` variant (Review Hub.dc.html §Review wall, desktop build;
 * mobile derived from the system, one column). Server component, no client code.
 * Masonry = CSS columns (3 / 2 / 1) on `lg` / `md` / base; every tile is
 * `break-inside-avoid`. Review cards are the feed's TextCard (compact), always
 * text (video testimonials show as written cards here, no study link).
 */

type Insert = NonNullable<ReviewWallProps['inserts']>[number]
type Tile =
  | { key: string; kind: 'card'; card: FeedCardData }
  | { key: string; kind: 'metric'; value: string; label: string | null; sub: string | null; accent: boolean }
  | { key: string; kind: 'client'; client: Client }
  | { key: string; kind: 'scarcity'; loud: string; label: string | null; reason: string }

const trim = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)

async function loadScarcity(): Promise<Scarcity | null> {
  try {
    const payload = await getPayload({ config })
    return await payload.findGlobal({ slug: 'scarcity', depth: 0, overrideAccess: false })
  } catch (error) {
    console.error('[ReviewWall] could not read the scarcity global; capacity tiles skipped', error)
    return null
  }
}

/** Client inserts: published only; a bare id is re-read in ONE public query (drafts drop out). */
async function loadClients(inserts: Insert[]): Promise<Map<number, Client>> {
  const out = new Map<number, Client>()
  const ids: number[] = []
  for (const i of inserts) {
    if (i.kind !== 'client' || !i.client) continue
    if (typeof i.client === 'number') ids.push(i.client)
    else if (i.client._status !== 'draft') out.set(i.client.id, i.client)
  }
  if (!ids.length) return out
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'clients',
      draft: false,
      overrideAccess: false,
      depth: 1,
      limit: ids.length,
      pagination: false,
      where: { and: [{ id: { in: ids } }, { _status: { equals: 'published' } }] },
    })
    for (const c of res.docs) out.set(c.id, c)
  } catch (error) {
    console.error('[ReviewWall] could not load client tiles; skipped', error)
  }
  return out
}

function insertTile(i: Insert, idx: number, scarcity: Scarcity | null, clients: Map<number, Client>): Tile | null {
  const key = `insert-${i.id ?? idx}`
  if (i.kind === 'metric') {
    const value = trim(i.metric?.value)
    if (!value) {
      console.error(`[ReviewWall] metric tile ${idx + 1} has no value; skipped`)
      return null
    }
    return { key, kind: 'metric', value, label: trim(i.metric?.label), sub: trim(i.metric?.sub), accent: i.metric?.accent !== false }
  }
  if (i.kind === 'client') {
    const id = i.client && typeof i.client === 'object' ? i.client.id : i.client
    const client = typeof id === 'number' ? clients.get(id) : undefined
    return client ? { key, kind: 'client', client } : null
  }
  if (i.kind === 'scarcity') {
    const k = i.statement
    if (!k || k === 'none') return null
    const row = scarcity?.statements?.find((s) => s.key === k)
    const loud = row?.statistic && scarcity ? fillScarcityTokens(row.statistic, scarcity) : null
    const reason = trim(row?.reason)
    if (!row || !loud || !reason) {
      // Loud/quiet contract (CLAUDE.md rule 2): no reason, no tile.
      console.error(`[ReviewWall] scarcity statement "${k}" is missing, unfilled or has no reason; tile skipped`)
      return null
    }
    return { key, kind: 'scarcity', loud, label: trim(row.label), reason }
  }
  return null
}

/** Cards with inserts spliced in after `position` cards (0 = first, past the end = last); same position keeps array order. */
function compose(cards: FeedCardData[], inserts: { position: number; tile: Tile }[]): Tile[] {
  const out: Tile[] = []
  const at = (n: number) => inserts.filter((i) => i.position === n).map((i) => i.tile)
  out.push(...at(0))
  cards.forEach((card, i) => {
    out.push({ key: `card-${card.id}`, kind: 'card', card }, ...at(i + 1))
  })
  out.push(...inserts.filter((i) => i.position > cards.length).map((i) => i.tile))
  return out
}

/* Composition pass (docs/design-rules.md rules 1/3/4, G5/G6): tiles are hairline on the
   ground, never ink. Figures stay display (rule 1c); labels are `t-meta`; the quiet line is
   the sanctioned small grey. A capacity statement that is a sentence, not a number, is a
   body-face sub-head in wine, not display caps. */
const TILE = 'border border-divider bg-cream p-5.5 md:p-6'
const FIGURE = 'block font-display text-[2.25rem] leading-none font-normal md:text-[3rem]'
const QUIET = 'block text-[0.8125rem] leading-[1.45] text-[#5F5A53] md:text-[0.875rem]'
/** `bare` (launch fallback, no tile box): the figure sits beside its label + quiet line, as the home capacity strip. */
const ROW = 'flex items-center gap-4 md:gap-5'

function MetricTile({ tile, bare = false }: { tile: Extract<Tile, { kind: 'metric' }>; bare?: boolean }) {
  return (
    <div className={bare ? ROW : cx(TILE, 'flex flex-col gap-2')}>
      <span className={cx(FIGURE, 'shrink-0', tile.accent && 'text-ground-accent')}>{tile.value}</span>
      {tile.label || tile.sub ? (
        <span className="flex min-w-0 flex-col gap-1">
          {tile.label ? <span className="t-meta text-ink!">{tile.label}</span> : null}
          {tile.sub ? <span className={QUIET}>{tile.sub}</span> : null}
        </span>
      ) : null}
    </div>
  )
}

/** Loud number, quiet reason. Own component for `useId`; role=group named by the number, described by the reason. */
function ScarcityTile({ tile, bare = false }: { tile: Extract<Tile, { kind: 'scarcity' }>; bare?: boolean }) {
  const uid = useId()
  const big = /^\d+$/.test(tile.loud)
  return (
    <div
      role="group"
      aria-labelledby={`${uid}-n${big && tile.label ? ` ${uid}-l` : ''}`}
      aria-describedby={`${uid}-r`}
      className={bare && big ? ROW : cx(!bare && TILE, 'flex flex-col gap-2')}
    >
      {big ? (
        <span id={`${uid}-n`} className={cx(FIGURE, 'shrink-0 text-ground-accent')}>
          {tile.loud}
        </span>
      ) : (
        <span id={`${uid}-n`} className="t-sub block text-ground-accent">
          {tile.loud}
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-1">
        {big && tile.label ? (
          <span id={`${uid}-l`} className="t-meta text-ink!">
            {tile.label}
          </span>
        ) : null}
        <span id={`${uid}-r`} className={cx(QUIET, 'max-w-[44ch]')}>
          {tile.reason}
        </span>
      </span>
    </div>
  )
}

function ClientTile({ client, bare = false }: { client: Client; bare?: boolean }) {
  const logo = client.logo && typeof client.logo === 'object' ? client.logo : null
  return (
    <div className={cx(bare ? 'flex min-h-target items-center' : cx(TILE, 'flex min-h-22 items-center justify-center'))}>
      {logo ? (
        <Media resource={logo} alt={client.name} sizes="200px" className="h-7 w-auto max-w-40 object-contain opacity-55 grayscale md:h-8" />
      ) : (
        <span className="t-sub text-center text-ink/55">{client.name}</span>
      )}
    </div>
  )
}

function InsertTile({ tile, bare = false }: { tile: Exclude<Tile, { kind: 'card' }>; bare?: boolean }) {
  if (tile.kind === 'metric') return <MetricTile tile={tile} bare={bare} />
  if (tile.kind === 'scarcity') return <ScarcityTile tile={tile} bare={bare} />
  return <ClientTile client={tile.client} bare={bare} />
}

async function placeInserts(rows: Insert[]): Promise<{ position: number; tile: Tile }[]> {
  const scarcity = rows.some((r) => r.kind === 'scarcity') ? await loadScarcity() : null
  const clients = await loadClients(rows)
  return rows
    .map((r, i) => ({ position: Math.max(0, Math.round(r.position ?? 0)), tile: insertTile(r, i, scarcity, clients) }))
    .filter((r): r is { position: number; tile: Tile } => r.tile !== null)
}

export async function ReviewWallMasonry(props: ReviewWallProps) {
  const docs = await loadWallTestimonials(props)
  const cards = docs.map((d) => toFeedCard(d, false)).filter((c): c is FeedCardData => c !== null)
  // The wall shows written cards only; the stars/source tag come from the testimonial's own data.
  const wallCards = cards.map((c) => ({ ...c, videoId: null, studyHref: null, logo: null }))

  const labels: FeedLabels = {
    video: props.labels?.video ?? 'Video',
    googleReview: props.labels?.googleReview ?? 'Google review',
    linkedin: props.labels?.linkedin ?? 'LinkedIn',
    play: props.labels?.play ?? 'Play the video testimonial from',
    studyLink: '',
  }

  const hasHead = Boolean(props.eyebrow?.trim() || props.heading?.trim())
  const header = hasHead ? <WallHead props={props} /> : null
  const rows = props.inserts ?? []

  if (wallCards.length === 0) {
    // G5 launch state: no published review yet. The wall's own non-review tiles (capacity /
    // metric / client inserts, all real data the editor set) stand in place as a slim figure
    // row; with none, the featured PUBLISHED study; then the optional note. Never a stand-in review.
    const note = props.emptyNote?.trim()
    const figures = (await placeInserts(rows)).map((r) => r.tile).filter((t): t is Exclude<Tile, { kind: 'card' }> => t.kind !== 'card')
    const study = figures.length ? null : await loadFallbackStudy()
    if (!figures.length && !study && !note) {
      console.warn('[ReviewWall] wall: no published testimonials, no tiles and no featured study; rendering nothing')
      return null
    }
    return (
      <Section tone="grey" pad={figures.length && !hasHead ? 'none' : 'default'} className={figures.length && !hasHead ? 'py-8 md:py-12' : undefined}>
        <Container>
          {header}
          {figures.length ? (
            <ul className={cx('m-0 grid list-none grid-cols-1 gap-x-12 gap-y-7 p-0 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]', hasHead && HEAD_GAP)}>
              {figures.map((t) => (
                <li key={t.key} className="min-w-0">
                  <InsertTile tile={t} bare />
                </li>
              ))}
            </ul>
          ) : study ? (
            <FallbackStudy study={study} props={props} />
          ) : null}
          {note ? <EmptyNote note={note} className={figures.length || study ? 'mt-8 md:mt-10' : hasHead ? HEAD_GAP : undefined} /> : null}
        </Container>
      </Section>
    )
  }

  const tiles = compose(wallCards, await placeInserts(rows))
  const note = props.wallNote?.trim()

  return (
    <Section tone="grey">
      <Container>
        {header}
        <ul className={cx('m-0 list-none columns-1 gap-5 p-0 md:columns-2 lg:columns-3', hasHead && HEAD_GAP)}>
          {tiles.map((t) => (
            <li key={t.key} className="mb-5 break-inside-avoid">
              {t.kind === 'card' ? (
                <div className="bg-cream">
                  <TextCard card={t.card} labels={labels} compact />
                </div>
              ) : (
                <InsertTile tile={t} />
              )}
            </li>
          ))}
        </ul>
        {note ? <p className="t-meta m-0 mt-2">{note}</p> : null}
      </Container>
    </Section>
  )
}
