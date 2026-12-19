import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { report, type PatchCtx } from '../lib/contentPatch'

/**
 * The three live stores on production (owner, 2026-12-19: "whatever changes we had
 * locally need to be done on the admin as well"). Data only; the screenshot fields come
 * from 20261218_152035_home_merge_schema (sorts before this file).
 *
 * Mirrors the local DB the homepage was built and QA'd against:
 * - Media: 3 client logos + 6 store screenshots (committed in ./assets/store-clients,
 *   byte-identical to the local uploads), idempotent by FILENAME (prod's older case-study shot abu-oud-store-phone.webp carries the same alt as abu-oud-oud-mobile.jpg).
 * - Abu Oud (exists on prod): logo / desktop / phone screenshot set ONLY where empty.
 * - Kayra Imports, Saffron Threads: created (published, in the logo strip, order 2 / 3)
 *   when no client of that name exists; an existing one only gets empty fields filled.
 * - The "[Client B]".."[Client F]" placeholders are not touched.
 *
 * The homepage stack has no clients picked, so it shows every client with
 * showInLogoStrip in sortOrder: these three.
 *
 * Uploads: on Vercel they need BLOB_READ_WRITE_TOKEN; without it (or on an upload
 * error) the image is SKIPPED with a WARN and the client is still written without it
 * (manual fallback: Admin → Media upload, then pick it on the client).
 */

const CONTEXT = { disableRevalidate: true, storeClients: true }

type MediaKey = 'abuLogo' | 'abuDesk' | 'abuPhone' | 'kayLogo' | 'kayDesk' | 'kayPhone' | 'safLogo' | 'safDesk' | 'safPhone'

const MEDIA: Record<MediaKey, { file: string; alt: string; mimetype: string }> = {
  abuLogo: { file: 'abu-oud.png', alt: 'Abu Oud logo', mimetype: 'image/png' },
  abuDesk: { file: 'abu-oud-oud-desktop.jpg', alt: 'The Abu Oud store’s Oud collection on a desktop screen', mimetype: 'image/jpeg' },
  abuPhone: { file: 'abu-oud-oud-mobile.jpg', alt: 'The Abu Oud store’s Oud collection on a phone', mimetype: 'image/jpeg' },
  kayLogo: { file: 'kayra-imports-wordmark.png', alt: 'Kayra Imports logo', mimetype: 'image/png' },
  kayDesk: { file: 'kayra-imports-desktop.jpg', alt: 'The Kayra Imports store homepage on a desktop screen', mimetype: 'image/jpeg' },
  kayPhone: { file: 'kayra-imports-mobile.jpg', alt: 'The Kayra Imports store homepage on a phone', mimetype: 'image/jpeg' },
  safLogo: { file: 'saffron-threads.png', alt: 'Saffron Threads logo', mimetype: 'image/png' },
  safDesk: { file: 'saffron-threads-v2-desktop.jpg', alt: 'The Saffron Threads store homepage on a desktop screen', mimetype: 'image/jpeg' },
  safPhone: { file: 'saffron-threads-mobile.jpg', alt: 'The Saffron Threads store homepage on a phone', mimetype: 'image/jpeg' },
}

const CLIENTS = [
  { name: 'Abu Oud', website: 'https://www.abuoud.net', sortOrder: 1, logo: 'abuLogo', desk: 'abuDesk', phone: 'abuPhone' },
  { name: 'Kayra Imports', website: 'https://www.kayraimports.com', sortOrder: 2, logo: 'kayLogo', desk: 'kayDesk', phone: 'kayPhone' },
  { name: 'Saffron Threads', website: 'https://saffronthreads.co', sortOrder: 3, logo: 'safLogo', desk: 'safDesk', phone: 'safPhone' },
] as const

const assetPath = (file: string): string => path.resolve(process.cwd(), 'src/migrations/assets/store-clients', file)

const idOf = (v: unknown): number | null =>
  v == null ? null : typeof v === 'object' ? ((v as { id?: number }).id ?? null) : (v as number)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  req.context = { ...req.context, ...CONTEXT }
  const c: PatchCtx = { payload, req, context: CONTEXT, done: [], skipped: [] }
  const o = { depth: 0, req, overrideAccess: true, context: CONTEXT } as const

  /* 1. media */
  const canUpload = !process.env.VERCEL || Boolean(process.env.BLOB_READ_WRITE_TOKEN)
  const ids: Partial<Record<MediaKey, number>> = {}
  for (const key of Object.keys(MEDIA) as MediaKey[]) {
    const { file, alt, mimetype } = MEDIA[key]
    try {
      const found = await payload.find({ collection: 'media', where: { filename: { equals: file } }, limit: 1, ...o })
      if (found.docs[0]) {
        ids[key] = found.docs[0].id as number
        continue
      }
      if (!canUpload) {
        c.skipped.push(`media "${alt}": no BLOB_READ_WRITE_TOKEN on Vercel, upload skipped`)
        continue
      }
      const data = await readFile(assetPath(file))
      const doc = await payload.create({ collection: 'media', data: { alt }, file: { data, mimetype, name: file, size: data.length }, ...o })
      ids[key] = doc.id as number
      c.done.push(`media ${file}`)
    } catch (err) {
      c.skipped.push(`media "${alt}": upload failed (${(err as Error).message})`)
    }
  }

  /* 2. clients */
  for (const cl of CLIENTS) {
    const media = { logo: ids[cl.logo], storeShotDesktop: ids[cl.desk], storeShotMobile: ids[cl.phone] }
    const found = await payload.find({ collection: 'clients', where: { name: { equals: cl.name } }, limit: 1, draft: true, ...o })
    const doc = found.docs[0] as unknown as Record<string, unknown> | undefined
    if (!doc) {
      await payload.create({
        collection: 'clients',
        data: { name: cl.name, website: cl.website, showInLogoStrip: true, sortOrder: cl.sortOrder, ...media, _status: 'published' },
        ...o,
      })
      c.done.push(`client ${cl.name} created`)
      continue
    }
    const data: Record<string, unknown> = {}
    for (const [field, id] of Object.entries(media)) if (id && idOf(doc[field]) == null) data[field] = id
    if (!doc.website) data.website = cl.website
    if (!Object.keys(data).length) {
      c.skipped.push(`client ${cl.name}: nothing empty to fill (already done?)`)
      continue
    }
    await payload.update({ collection: 'clients', id: doc.id as number, data: { ...data, _status: 'published' }, ...o })
    c.done.push(`client ${cl.name} filled ${Object.keys(data).join(',')}`)
  }

  report(c, 'store clients')
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
