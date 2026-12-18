import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { patchPage, report, type PatchCtx } from '../lib/contentPatch'
import { MERGE_HERO, MERGE_STACK } from '../lib/homeMergeCopy'

/**
 * "The merge" homepage, data step (human order 2026-12-18). Every field it writes comes from
 * 20261218_152035_home_merge_schema, which sorts before this file (migration order rule, 2026-11-08).
 * Copy: src/lib/homeMergeCopy.ts.
 *
 * Home, guarded on the live shape: layout[0] hero, layout[1] proofStrip `capacity` (the 3 / 7 band).
 * 1. Hero → heroStyle 'merge' + the locked eyebrow / headline / accent / paragraph. Buttons, SEO and
 *    every other field are untouched (the merge renders the existing two buttons).
 * 2. The 3 / 7 band stays directly under the hero; its client-name list is switched off (`logos.show`),
 *    because the stores now have their own section. The names stay stored, nothing is deleted.
 * 3. A ProofStrip `stack` is inserted at layout[2], right under the band, with no clients picked, so it
 *    shows every published client ticked "Show in logo strip" in their order.
 * Store screenshots are uploads; a migration cannot put files in the production media store, so the
 * cards render as compact name + link cards until the screenshots are uploaded on each client.
 * A second run (layout[2] already a stack) or any other shape is skipped and logged, never written.
 */

const CONTEXT = { disableRevalidate: true, homeMerge: true }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  req.context = { ...req.context, ...CONTEXT }
  const c: PatchCtx = { payload, req, context: CONTEXT, done: [], skipped: [] }

  await patchPage(c, {
    slug: 'home',
    expect: { 0: 'hero', 1: 'proofStrip' },
    ops: [
      [
        'fn',
        (doc) => {
          const [hero, band, next] = doc.layout as Record<string, unknown>[]
          if (band.variant !== 'capacity') throw new Error(`layout[1] proofStrip variant is ${String(band.variant)}, expected capacity`)
          if (next?.blockType === 'proofStrip' && next.variant === 'stack') throw new Error('layout[2] is already the stacked store cards (applied before)')
          if ((hero.variant ?? 'typographic') !== 'typographic') throw new Error(`layout[0] hero variant is ${String(hero.variant)}, expected typographic`)
          Object.assign(hero, { ...MERGE_HERO, size: 'default' })
          band.logos = { ...((band.logos as Record<string, unknown> | undefined) ?? {}), show: false }
        },
      ],
      ['insert', 'layout', 2, { ...MERGE_STACK, clients: [] }],
    ],
  })

  report(c, 'home merge')
}

// Never delete or roll back content; version history holds every previous version.
export async function down(_args: MigrateDownArgs): Promise<void> {}
