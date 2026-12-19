/**
 * Locked homepage copy for "The merge" (human, 2026-12-18; design-reference/home-merge-2026-12-18
 * Main.dc.html / LockedWhite.dc.html). Shared by the data migration that applies it to the live
 * homepage (src/migrations/*_home_merge.ts) and the /_showcase fixtures, so the two never drift.
 * Banned-word and "Chicago only" checked (CLAUDE.md Context).
 */
export const MERGE_HERO = {
  heroStyle: 'merge',
  eyebrow: 'Chicago',
  heading: 'Custom Shopify stores. Then we grow.',
  accentPhrase: 'Then we',
  body: 'We design and build your Shopify store from scratch. Then we run the marketing that brings in customers.',
} as const

/** The stacked store cards section (ProofStrip `stack`), inserted right under the 3 / 7 band. */
export const MERGE_STACK = {
  blockType: 'proofStrip',
  variant: 'stack',
  heading: "Stores we've built",
  linkLabel: 'Visit the store',
} as const
