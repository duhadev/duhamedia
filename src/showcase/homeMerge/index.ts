import { MERGE_HERO, MERGE_STACK } from '@/lib/homeMergeCopy'
import type { Client } from '@/payload-types'

import type { ShowcaseData, ShowcaseEntry } from '../registry'

/**
 * "The merge" homepage (2026-12-18): the merge hero in both schemes (pinned with the showcase-only
 * `previewScheme`; on the real homepage the visitor's device setting picks) and the stacked store cards.
 * On the showcase the hero is not the first section, so the sun springs in place instead of flying from
 * the header logo, and the header is not fused.
 */
const mergeHero: ShowcaseData<'hero'> = {
  variant: 'typographic',
  size: 'default',
  heroStyle: MERGE_HERO.heroStyle,
  eyebrow: MERGE_HERO.eyebrow,
  heading: MERGE_HERO.heading,
  accentPhrase: MERGE_HERO.accentPhrase,
  accentWine: true,
  body: MERGE_HERO.body,
  ctas: [
    { id: 'hm-cta-1', link: { type: 'custom', url: '/book-a-call', label: 'Book a Call' } },
    { id: 'hm-cta-2', link: { type: 'custom', url: '/work', label: 'See the Work' } },
  ],
}

/** Name-only stand-ins (no screenshots): the stack's compact fallback card. Placeholder names, never real ones. */
const bareClients: Client[] = [
  { id: 9601, name: '[Client A]', website: 'https://example.com', logo: null, _status: 'published', updatedAt: '', createdAt: '' },
  { id: 9602, name: '[Client B]', website: null, logo: null, _status: 'published', updatedAt: '', createdAt: '' },
]

export const homeMergeEntries: ShowcaseEntry[] = [
  {
    block: 'hero',
    variant: 'typographic — heroStyle merge, black',
    label: 'homepage "The merge" (locked 2026-12-18), black version (pinned; the homepage shows it on dark-mode devices)',
    data: { ...mergeHero, previewScheme: 'dark' },
  },
  {
    block: 'hero',
    variant: 'typographic — heroStyle merge, white',
    label: 'white version (pinned; the homepage shows it on every other device)',
    data: { ...mergeHero, previewScheme: 'light' },
  },
  {
    block: 'hero',
    variant: 'typographic — heroStyle merge, no accent',
    label: 'edge state: no accent phrase, no paragraph, no buttons: the last word carries the sun (follows the device scheme)',
    data: { variant: 'typographic', heroStyle: 'merge', heading: '[Placeholder] Stores that grow.' },
  },
  {
    block: 'proofStrip',
    variant: 'stack',
    label: 'Stacked store cards with screenshots: reads the live clients ("Show in logo strip"), black on dark-mode devices. Scroll through it.',
    data: { variant: MERGE_STACK.variant, heading: MERGE_STACK.heading, linkLabel: MERGE_STACK.linkLabel },
  },
  {
    block: 'proofStrip',
    variant: 'stack — no screenshots',
    label: 'fallback: clients without screenshots render as compact name cards (no empty frames); a client without a website has no link',
    data: { variant: 'stack', heading: MERGE_STACK.heading, linkLabel: MERGE_STACK.linkLabel, previewClients: bareClients },
  },
]
