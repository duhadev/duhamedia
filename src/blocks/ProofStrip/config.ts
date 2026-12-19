import type { Block } from 'payload'

import { metricFields, pricingNote, scarcityRef } from '../../fields'
import { rowLabel } from '../../components/admin/rowLabel'

/**
 * ProofStrip block (SCHEMA §8.2 item 5). `scarcity` (stored value; admin label "Numbers", homepage):
 * 1-4 big number + big text items typed on the block, then the logo row. `metrics` (p15 Campaign LP,
 * S6-4): up to three metrics + an optional capacity statement (from the scarcity global, with its
 * reason) + the logo row, left-aligned in the 820 column.
 */
export const ProofStrip: Block = {
  slug: 'proofStrip',
  interfaceName: 'ProofStripBlock',
  labels: { singular: 'Proof strip', plural: 'Proof strips' },
  fields: [
    {
      name: 'variant',
      type: 'select',
      required: true,
      defaultValue: 'scarcity',
      options: [
        { label: 'Numbers (big number + label, plus client logos)', value: 'scarcity' },
        { label: 'Metrics (up to three metrics + capacity + client logos, Campaign LP)', value: 'metrics' },
        { label: 'Capacity (one capacity line with its reason, beside client names; homepage)', value: 'capacity' },
        // Mini Gate S 2026-12-18 (human order): N7Stack.dc.html store cards.
        { label: 'Stacked store cards', value: 'stack' },
      ],
      admin: {
        description:
          'The strip layout. Numbers is the older homepage strip; Metrics is the compact Campaign LP strip; Capacity is the slim homepage strip (capacity line left, client names right); Stacked store cards shows one large card per client store (name, link and a screenshot of the live site) that slide up over each other as the visitor scrolls.',
      },
    },
    {
      // Stored name stays `statements` (table `pages_blocks_proof_strip_statements`); since
      // 2026-10-29 each row holds its own number + label, typed on the block (human decision,
      // overriding the loud/quiet scarcity rule for THIS strip only: no reason line).
      name: 'statements',
      type: 'array',
      minRows: 1,
      maxRows: 4,
      labels: { singular: 'Number', plural: 'Numbers' },
      admin: {
        condition: (_data, siblingData) => siblingData?.variant !== 'metrics' && siblingData?.variant !== 'capacity' && siblingData?.variant !== 'stack',
        components: { RowLabel: rowLabel(['number', 'label'], 'Number') },
        description:
          'The big numbers, side by side (two fit best; up to four). Each is a big number with its big text underneath. Add, remove or drag to reorder. The first number is shown in the accent colour.',
        initCollapsed: false,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'number',
              type: 'text',
              required: true,
              maxLength: 12,
              label: 'Number',
              admin: {
                width: '30%',
                description: 'The big number: a count or result, never a price (prices go in the Pricing note). Text, so you can write "3", "7" or "55h".',
              },
            },
            {
              name: 'label',
              type: 'text',
              required: true,
              label: 'Big text',
              admin: { width: '70%', description: 'Big text under the number, e.g. "Projects ongoing".' },
            },
          ],
        },
      ],
    },
    {
      name: 'metrics',
      type: 'array',
      maxRows: 3,
      labels: { singular: 'Metric', plural: 'Metrics' },
      admin: {
        condition: (_data, siblingData) => siblingData?.variant === 'metrics',
        components: { RowLabel: rowLabel(['value', 'label'], 'Metric') },
        description:
          'Up to three proof numbers (results or counts, never prices). Prices go in the "Pricing note" below. Leave empty to show none.',
        initCollapsed: false,
      },
      fields: metricFields({ accent: false }),
    },
    (() => {
      const f = scarcityRef({
        name: 'capacityStatement',
        label: 'Capacity statement',
        description:
          'The capacity line: a big line with its reason quietly beneath, both from "Capacity & scarcity". Edit the numbers and wording there. Metrics: optional tile beside the metrics ("None" hides it). Capacity: choose "Client spots in use (homepage strip)"; without a reason nothing is shown.',
      })
      return {
        ...f,
        admin: { ...f.admin, condition: (_data, siblingData) => siblingData?.variant === 'metrics' || siblingData?.variant === 'capacity' },
      } satisfies typeof f
    })(),
    {
      name: 'heading',
      type: 'text',
      label: 'Heading',
      admin: {
        description: 'Section heading above the cards, e.g. "Stores we\'ve built". Leave empty for none.',
        condition: (_data, siblingData) => siblingData?.variant === 'stack',
      },
    },
    {
      name: 'clients',
      type: 'relationship',
      relationTo: 'clients',
      hasMany: true,
      maxDepth: 1,
      minRows: 1,
      maxRows: 6,
      label: 'Stores',
      admin: {
        description:
          'One card per client, in this order (drag to reorder). Leave empty to show every published client ticked "Show in logo strip", in their order. Each card uses the client\'s name, website and store screenshots (set on the client). A client without a website gets a card without a link; without screenshots it shows as a compact name card.',
        condition: (_data, siblingData) => siblingData?.variant === 'stack',
      },
    },
    {
      name: 'linkLabel',
      type: 'text',
      label: 'Link text',
      defaultValue: 'Visit the store',
      admin: {
        description: 'Text of the link on every card. It opens the client\'s live store in a new tab.',
        condition: (_data, siblingData) => siblingData?.variant === 'stack',
      },
    },
    {
      ...pricingNote(),
      admin: { ...pricingNote().admin, condition: (_data, siblingData) => siblingData?.variant !== 'stack' },
    },
    {
      name: 'logos',
      type: 'group',
      label: 'Client logos',
      admin: {
        description: 'The row of client names / monochrome logos under the numbers.',
        condition: (_data, siblingData) => siblingData?.variant !== 'stack',
      },
      fields: [
        { name: 'show', type: 'checkbox', label: 'Show the logo row (client names)', defaultValue: true },
        {
          name: 'eyebrow',
          type: 'text',
          defaultValue: "Stores we've run numbers for",
          admin: {
            description: 'Small line above the logos.',
            condition: (_data, siblingData) => siblingData?.show !== false,
          },
        },
        {
          name: 'source',
          type: 'select',
          defaultValue: 'flagged',
          options: [
            { label: 'Clients marked "show in logo strip"', value: 'flagged' },
            { label: 'Pick clients by hand', value: 'manual' },
          ],
          admin: {
            description: 'Automatic uses every published client ticked "Show in logo strip" (in their order).',
            condition: (_data, siblingData) => siblingData?.show !== false,
          },
        },
        {
          name: 'clients',
          type: 'relationship',
          relationTo: 'clients',
          hasMany: true,
          maxDepth: 2,
          admin: {
            description: 'Shown in this order. Unpublished clients are skipped. If none remain, the row is hidden.',
            condition: (_data, siblingData) => siblingData?.show !== false && siblingData?.source === 'manual',
          },
        },
      ],
    },
  ],
}
