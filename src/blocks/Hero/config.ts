import type { Block, Condition, Field, RowField, TextFieldSingleValidation } from 'payload'
import { text } from 'payload/shared'

import { eyebrowField, headlineFields, LINK_TARGETS, linkField, metricFields, pricingNote, validateYouTubeUrl } from '../../fields'
import { rowLabel } from '../../components/admin/rowLabel'

/**
 * Hero block (SCHEMA §8.1 item 1). Variants: `typographic` (homepage, p3 +
 * `stats`, p4 + `phaseStrip`, p7/p9-p12 compact, p16/p18 + the form slot),
 * `service` (p5/p6), `article` (p2, p8 and the p13/p14 article templates, +
 * `standfirst`) and `vsl` (p15 Campaign LP Hero A: headline + video + one CTA).
 */

/** Admin helper: show a field only for the listed variants. */
const forVariants =
  (...variants: string[]): Condition =>
  (_data, siblingData) => variants.includes((siblingData?.variant as string | undefined) ?? 'typographic')

/** The shared eyebrow row with its diamond checkbox hidden (heroes render no tick). Admin options only. */
const heroEyebrow = (row: RowField): RowField => ({
  ...row,
  fields: row.fields.map((f) =>
    'name' in f && f.name === 'eyebrowTick'
      ? ({ ...f, admin: { ...f.admin, hidden: true } } as Field)
      : 'name' in f && f.name === 'eyebrow'
        ? ({ ...f, admin: { ...f.admin, width: '100%' } } as Field)
        : f,
  ),
})

/** Breadcrumb address: a site path (/…) or an https:// address; empty is allowed. */
const validateCrumbUrl: TextFieldSingleValidation = (value, options) => {
  const base = text(value, options)
  if (base !== true) return base
  if (typeof value !== 'string' || value.trim() === '') return true
  const v = value.trim()
  if (/^\/(?!\/)/.test(v)) return true
  try {
    if (new URL(v).protocol === 'https:') return true
  } catch {
    /* falls through to the message */
  }
  return 'Use a site path starting with "/" or a full https:// address.'
}

export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  labels: { singular: 'Hero', plural: 'Heroes' },
  fields: [
    {
      name: 'variant',
      type: 'select',
      required: true,
      defaultValue: 'typographic',
      options: [
        { label: 'Typographic (cream, dot matrix, wine logo shape)', value: 'typographic' },
        { label: 'Service (dark band with a breadcrumb bar)', value: 'service' },
        { label: 'Article (case study / article header)', value: 'article' },
        { label: 'Video (campaign landing page: headline, video, one button)', value: 'vsl' },
      ],
      admin: { description: 'The hero layout. More layouts arrive with the pages that need them.' },
    },
    {
      name: 'size',
      type: 'select',
      defaultValue: 'default',
      options: [
        { label: 'Default (large, homepage proportions)', value: 'default' },
        { label: 'Compact (shorter, narrow column, small corner logo shape)', value: 'compact' },
      ],
      admin: {
        description:
          'Compact is the shorter header used on the testimonials, book-a-call, thank-you, FAQ and contact pages: less padding, a narrow text column and a small logo shape tucked in the corner.',
        condition: forVariants('typographic'),
      },
    },
    // Mini Gate S 2026-12-17 ("Build A"): the full-bleed sun composition (Direction A). Default keeps
    // every existing hero exactly as it was. Rendered by FullBleedSunHero.tsx.
    {
      name: 'heroStyle',
      type: 'select',
      label: 'Hero style',
      // not `required`: rows saved before this field existed read as empty and render the standard style
      defaultValue: 'default',
      options: [
        { label: 'Standard (text on the left, logo shape at the side)', value: 'default' },
        { label: 'Full-bleed sun (centred text, a screen-wide logo rising from the bottom edge)', value: 'full-bleed-sun' },
        // Mini Gate S 2026-12-18 (human order): "The merge" lockup, rendered by MergeHero.tsx.
        { label: 'The merge: big GROW lockup, sun flies into the O (homepage)', value: 'merge' },
      ],
      admin: {
        description:
          'Full-bleed sun fills the first screen: the text is centred at the top and the large wine logo rises out of the bottom edge of the hero, like a sunrise. Made for the homepage. It shows the eyebrow, headline (with its accent), badge, paragraph, side microcopy, buttons, small note and proof line. If the hero also has key figures, an at-a-glance card, phase steps, two-up callouts, a breadcrumb, or the logo shape switched off, the standard style is used instead. The merge is the homepage lockup: the headline is set one word per line in very large capitals, the accent phrase is the wine line, and the LAST word of the headline is the giant word whose first letter O becomes the wine sun (e.g. headline "Custom Shopify stores. Then we grow.", accent phrase "Then we"). It shows the eyebrow, headline, accent phrase, paragraph (with the pricing note) and the two buttons; other hero fields are not shown in this style. It follows the visitor\'s device setting: black on a dark-mode device, white otherwise.',
        condition: (_data, siblingData) =>
          (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.size !== 'compact' && siblingData?.showForm !== true,
      },
    },
    {
      name: 'width',
      type: 'select',
      label: 'Text column width',
      options: [
        { label: 'Narrow (820px reading column)', value: 'narrow' },
        { label: 'Wide (full site width)', value: 'wide' },
      ],
      admin: {
        description:
          'Compact heroes only. Narrow keeps the text in a tight column; wide lets it span the full page width. Left empty, the hero picks automatically (wide when it shows figures or the average rating, otherwise narrow).',
        condition: (_data, siblingData) => siblingData?.variant === 'typographic' && siblingData?.size === 'compact',
      },
    },
    // Heroes never show the diamond (owner, 2026-11-08): the tick checkbox is hidden in the admin
    // (admin-only change; the column stays, so no migration) and the eyebrow takes the full row.
    heroEyebrow(
      eyebrowField({
        description: 'Small grey uppercase line above the headline, e.g. "Work", "About".',
      }),
    ),
    // Accent phrase only where it shows: service + article recolour it wine, and typographic does when
    // "Accent on its own line" is on. Otherwise typographic (incl. compact / form card) renders it in
    // --accent-primary = ink on ink, and the video layout has none (Campaign LP.dc.html "Hero variant A — VSL").
    ...headlineFields({
      description: 'The page headline (the only h1 on the page). Shown in capitals.',
      accent: (_data, siblingData) => {
        const variant = (siblingData?.variant as string | undefined) ?? 'typographic'
        return (
          variant === 'service' ||
          variant === 'article' ||
          (variant === 'typographic' && (siblingData?.accentLine === true || siblingData?.accentWine === true))
        )
      },
    }),
    {
      name: 'accentLine',
      type: 'checkbox',
      label: 'Accent on its own line',
      defaultValue: false,
      admin: {
        description:
          'Puts the accent phrase (below the headline) in wine on its own line at every screen width, e.g. "We build it." then "Then we grow it." Only for the typographic layout.',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'accentWine',
      type: 'checkbox',
      label: 'Accent in wine, inline',
      defaultValue: false,
      admin: {
        description:
          'Shows the accent phrase (below the headline) in wine inside the headline, without moving it to its own line, e.g. "Your custom Shopify store." with "Shopify store." in wine. Only for the typographic layout.',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'badge',
      type: 'group',
      label: 'Authority badge',
      admin: {
        description: 'Dark pill under the headline, e.g. "$X.XM client revenue tracked".',
        condition: forVariants('typographic'),
      },
      fields: [
        {
          name: 'show',
          type: 'checkbox',
          label: 'Show the badge',
          defaultValue: true,
        },
        {
          name: 'text',
          type: 'text',
          admin: { description: 'Badge text. Leave empty to hide the badge.', condition: (_data, siblingData) => siblingData?.show !== false },
        },
      ],
    },
    {
      name: 'body',
      type: 'textarea',
      admin: {
        description:
          'The supporting paragraph under the headline. In the article layout it is the left line of the thin rule under the headline (e.g. the engagement scope).',
      },
    },
    {
      name: 'standfirst',
      type: 'textarea',
      label: 'Standfirst',
      admin: {
        description:
          'Article layout: the one- or two-sentence introduction between the headline and the thin byline rule (articles fill it from the post’s Standfirst field). Leave empty to skip it.',
        condition: forVariants('article'),
      },
    },
    {
      ...pricingNote(),
      admin: { ...pricingNote().admin, condition: forVariants('typographic', 'service') },
    },
    {
      name: 'ctas',
      type: 'array',
      label: 'Buttons',
      maxRows: 2,
      labels: { singular: 'Button', plural: 'Buttons' },
      admin: {
        components: { RowLabel: rowLabel(['link.label'], 'Button') },
        description:
          'Up to two. The first is the solid main button, the second is the outlined one. The video layout shows only the first (one button, e.g. Book a Call).',
        initCollapsed: false,
        condition: forVariants('typographic', 'service', 'vsl'),
      },
      fields: [linkField({ name: 'link', label: 'Button', required: true })],
    },
    {
      name: 'callouts',
      type: 'array',
      label: 'Two-up callouts',
      maxRows: 2,
      labels: { singular: 'Callout', plural: 'Callouts' },
      admin: {
        components: { RowLabel: rowLabel(['label'], 'Callout') },
        description:
          'Short bold-label statements under the paragraph, side by side on desktop, e.g. "What it is:" / "What it isn\'t:".',
        initCollapsed: true,
        condition: forVariants('typographic'),
      },
      fields: [
        { name: 'label', type: 'text', required: true, admin: { description: 'Bold lead-in, e.g. "What it is:".' } },
        { name: 'text', type: 'textarea', required: true, admin: { description: 'The statement after the label.' } },
      ],
    },
    {
      name: 'showAggregateRating',
      type: 'checkbox',
      label: 'Show the average rating',
      defaultValue: false,
      admin: {
        description:
          'Adds the average star rating and count to the line above the headline (e.g. "Testimonials · 5.0 avg · 12 ratings"). Calculated from published testimonials that have a rating; if none do, nothing is shown.',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'proofLine',
      type: 'textarea',
      label: 'Proof line',
      admin: {
        description:
          'One plain line under the buttons, set below a thin rule, e.g. "Builds start at **$7K**. About **55 hands-on hours** per build." Wrap figures in **double asterisks** to show them in ink; the rest is grey. Leave empty to hide it.',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'subNote',
      type: 'text',
      label: 'Small note under the buttons',
      admin: {
        description: 'Optional quiet line, e.g. a minimum-term note.',
        condition: forVariants('typographic', 'service'),
      },
    },
    {
      name: 'verticalMicrocopy',
      type: 'text',
      label: 'Side microcopy',
      admin: {
        description:
          'Short uppercase line, e.g. "Build · Grow". Runs vertically down the left on desktop; sits under the paragraph on mobile.',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'geometry',
      type: 'checkbox',
      label: 'Show the wine logo shape',
      defaultValue: true,
      admin: {
        description: 'The large decorative logo silhouette behind the headline.',
        condition: forVariants('typographic', 'article', 'vsl'),
      },
    },
    {
      name: 'video',
      type: 'group',
      label: 'Video',
      admin: {
        description:
          'The video under the headline. It loads only when a visitor presses play (privacy-friendly YouTube player). If the link is missing, the video tile is left out.',
        condition: forVariants('vsl'),
      },
      fields: [
        {
          name: 'url',
          type: 'text',
          label: 'YouTube link',
          required: true,
          validate: validateYouTubeUrl,
          admin: { description: 'The YouTube link of the video (unlisted videos work), e.g. https://youtu.be/…' },
        },
        {
          name: 'poster',
          type: 'upload',
          relationTo: 'media',
          maxDepth: 1,
          required: true,
          label: 'Poster image',
          admin: { description: 'The still frame shown before the video plays (16:9 works best).' },
        },
      ],
    },
    {
      name: 'showForm',
      type: 'checkbox',
      label: 'Show a signup form in the hero',
      defaultValue: false,
      admin: {
        description:
          'Puts a form inside the hero (newsletter page: the signup card beside the headline; download pages: the email row under the paragraph).',
        condition: forVariants('typographic'),
      },
    },
    {
      name: 'form',
      type: 'relationship',
      relationTo: 'forms',
      maxDepth: 1,
      label: 'Form',
      admin: {
        description:
          'The form to show (Forms collection). Leave empty to use the newsletter form chosen in Site settings. If the form is deleted, the hero shows without it.',
        condition: (_data, siblingData) => (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true,
      },
    },
    {
      name: 'formStyle',
      type: 'select',
      label: 'Form style',
      defaultValue: 'card',
      options: [
        { label: 'Card (grey box with its own heading, beside the headline on desktop)', value: 'card' },
        { label: 'Inline (email row straight under the paragraph)', value: 'inline' },
      ],
      admin: {
        description:
          'Card is the newsletter-page layout: the box sits in a right-hand column on desktop and the key figures move under the paragraph. Inline keeps the normal hero layout and adds the form under the paragraph.',
        condition: (_data, siblingData) => (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true,
      },
    },
    {
      name: 'formHeading',
      type: 'text',
      label: 'Card heading',
      admin: {
        description: 'Heading inside the card, e.g. "Join the list". Leave empty for no heading.',
        condition: (_data, siblingData) =>
          (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true && siblingData?.formStyle !== 'inline',
      },
    },
    {
      name: 'formBody',
      type: 'textarea',
      label: 'Card text',
      admin: {
        description: 'Quiet line under the card heading, e.g. "Unsubscribe anytime. We never sell the list."',
        condition: (_data, siblingData) =>
          (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true && siblingData?.formStyle !== 'inline',
      },
    },
    {
      name: 'submitLabel',
      type: 'text',
      label: 'Button text',
      admin: {
        description: 'Text on the form\'s send button, e.g. "Join" or "Get the download". Leave empty to use the button text set on the form itself.',
        condition: (_data, siblingData) => (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true,
      },
    },
    {
      name: 'formNote',
      type: 'text',
      label: 'Note under the form',
      admin: {
        description: 'Small grey line under the form, e.g. "Email delivery. One send, plus the monthly newsletter if you opt in."',
        condition: (_data, siblingData) => (siblingData?.variant ?? 'typographic') === 'typographic' && siblingData?.showForm === true,
      },
    },
    {
      name: 'breadcrumb',
      type: 'array',
      label: 'Breadcrumb',
      maxRows: 4,
      labels: { singular: 'Crumb', plural: 'Crumbs' },
      admin: {
        components: { RowLabel: rowLabel(['label'], 'Crumb') },
        description:
          'The trail above the headline, e.g. Services / Shopify theme development. On the typographic layout it is a small grey line above the label. The LAST crumb is the current page and never links. Leave a middle crumb without a destination to show it as plain text.',
        initCollapsed: false,
        condition: forVariants('typographic', 'service', 'article'),
      },
      fields: [
        { name: 'label', type: 'text', required: true, admin: { description: 'The crumb text.' } },
        {
          type: 'row',
          fields: [
            {
              name: 'page',
              type: 'relationship',
              relationTo: [...LINK_TARGETS],
              maxDepth: 1,
              label: 'Page',
              admin: { width: '50%', description: 'Pick a page on this site, or use the address instead.' },
            },
            {
              name: 'url',
              type: 'text',
              label: 'Address (instead of a page)',
              validate: validateCrumbUrl,
              admin: { width: '50%', description: 'A site path like /work or a full https:// address.' },
            },
          ],
        },
      ],
    },
    {
      name: 'stats',
      type: 'array',
      label: 'Key figures',
      maxRows: 5,
      labels: { singular: 'Figure', plural: 'Key figures' },
      admin: {
        components: { RowLabel: rowLabel(['value', 'label'], 'Figure') },
        description:
          'Short facts shown beside the headline on desktop and as a strip under it on mobile (article: a facts strip under the intro, e.g. Based / Scope / Capacity / Read), e.g. "$3.1M" / "Client revenue added". Results or counts only, never a price.',
        initCollapsed: true,
        condition: forVariants('typographic', 'service', 'article'),
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', type: 'text', required: true, admin: { width: '40%', description: 'The figure, e.g. "$3.1M".' } },
            { name: 'label', type: 'text', required: true, admin: { width: '60%', description: 'What it measures.' } },
          ],
        },
      ],
    },
    {
      name: 'glance',
      type: 'group',
      label: 'At-a-glance card',
      admin: {
        description:
          'A card beside the headline on desktop (under the buttons on a phone), e.g. "The build at a glance": up to five label / value rows and a grey footer line. When filled it replaces the key figures. Leave the rows empty to hide the card.',
        condition: forVariants('typographic'),
      },
      fields: [
        { name: 'title', type: 'text', label: 'Card title', admin: { description: 'Small grey uppercase line at the top, also read by screen readers as the card name.' } },
        {
          name: 'rows',
          type: 'array',
          label: 'Rows',
          maxRows: 5,
          labels: { singular: 'Row', plural: 'Rows' },
          admin: {
            components: { RowLabel: rowLabel(['label', 'value'], 'Row') },
            description: 'Bold label on the left, large value on the right. Add, remove and drag to reorder.',
            initCollapsed: false,
          },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', required: true, admin: { width: '45%', description: 'e.g. "First call to launch".' } },
                { name: 'value', type: 'text', required: true, admin: { width: '35%', description: 'The large value, e.g. "~5wks".' } },
                { name: 'accent', type: 'checkbox', label: 'Wine', defaultValue: false, admin: { width: '20%', description: 'Show this value in wine.' } },
              ],
            },
          ],
        },
        { name: 'footer', type: 'text', label: 'Footer line', admin: { description: 'Quiet line on the grey band at the bottom of the card, e.g. "No templates. Yours from launch day." Leave empty to hide the band.' } },
      ],
    },
    {
      name: 'phaseStrip',
      type: 'array',
      label: 'Phase strip',
      maxRows: 3,
      labels: { singular: 'Phase', plural: 'Phases' },
      admin: {
        components: { RowLabel: rowLabel(['number', 'label'], 'Phase') },
        description:
          'A compact three-step strip under the buttons, e.g. 01 Build your store / 02 Grow your store / 03 You own it. The last step is always shown at full weight.',
        initCollapsed: true,
        condition: forVariants('typographic'),
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'number', type: 'text', required: true, admin: { width: '25%', description: 'e.g. "01".' } },
            { name: 'label', type: 'text', required: true, admin: { width: '75%', description: 'The step name, e.g. "Build your store", "Grow your store", "You own it".' } },
          ],
        },
      ],
    },
    {
      name: 'resultMetric',
      type: 'group',
      label: 'Result metric',
      admin: {
        description: 'The oversized result figure under the headline, e.g. "+212%" / "Revenue, 12 months". Results only, never a price.',
        condition: forVariants('article'),
      },
      fields: metricFields({ required: false }),
    },
    {
      name: 'metaLine',
      type: 'text',
      label: 'Meta line',
      admin: {
        description: 'Right side of the thin rule under the headline: byline, date and read time as plain text.',
        condition: forVariants('article'),
      },
    },
    {
      name: 'summary',
      type: 'group',
      label: 'Summary box',
      admin: { description: 'The grey "In short" box.', condition: forVariants('article') },
      fields: [
        { name: 'label', type: 'text', defaultValue: 'In short', admin: { description: 'Small uppercase title of the box.' } },
        { name: 'body', type: 'textarea', admin: { description: 'The summary. Leave empty to hide the whole box.' } },
      ],
    },
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      maxDepth: 1,
      label: 'Lead image',
      admin: { description: 'Image shown under the header (a screenshot of the work, for example).', condition: forVariants('article') },
    },
    {
      name: 'mediaFrame',
      type: 'select',
      label: 'Image frame',
      defaultValue: 'none',
      options: [
        { label: 'None (plain image)', value: 'none' },
        { label: 'Browser window frame', value: 'browser' },
        { label: 'Full width, edge to edge', value: 'full-bleed' },
      ],
      admin: { description: 'How the lead image is presented.', condition: forVariants('article') },
    },
  ],
}
