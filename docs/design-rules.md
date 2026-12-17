# Design rules: site-wide composition system

How to use this doc: these rules are binding for every page and block. Read the hard constraints
first, then the rule for the thing you are touching. Use the shared primitive the rule names;
never restyle a block per page. Pilot: the homepage composition pass (2026-12-16, branch
`worktree-agent-a19b66984eabe65c8`, review in `scratch/composition/review.md`).

Why the rules exist: every block passed its own QA, but the pages stopped reading as one
composition. Too many things were set in display caps, too many tracked micro-labels and container
styles competed, section seams were messy and the rhythm was uneven. Judge a page as a whole
(design-critic pass) before per-unit QA.

---

## 0. Hard constraints (the human's, non-negotiable)

1. **Hero sun/logo and its animation stay at every viewport.** This covers the `hm-sun` mark, the
   four `hm-band`s, the `hm-pulse` ring and the dot matrix in `src/blocks/Hero/Component.tsx` and
   `heroMotion.css`. Never hide, crop away or shrink it to make room. If the hero is crowded, trim
   or rebalance the copy column; do not remove the mark.
2. **The Final CTA's sun/logo at the footer seam stays.** This is the masked logo at the bottom-left
   of `src/blocks/FinalCTA/Component.tsx`, as on live.
3. **CTA buttons keep the live style.** The primary is filled (`primary` / `dark` on light grounds,
   `wine` on the Final CTA). The secondary is **outlined** (`ghost`, or `ghost-light` on ink). The
   Mini CTA band keeps its outlined `ghost-light` button. Never turn a secondary button into a text
   link, and never recolour a button.
4. **Body copy is set at one weight.** Never make one lead paragraph bold or larger than its
   siblings. Paragraphs in a run share size, weight and colour.
5. **Never reorder.** Do not reorder sections, or the content inside a section: paragraphs,
   buttons, cards, the identity block and so on. Position changes are layout only (for example
   columns versus stacked), never a different sequence.
6. **Copy is unchanged.** Change no text, and no letter-case in the data. CSS `text-transform` is
   styling, not copy.
7. **Fonts and palette tokens are unchanged.** Use Archivo Black, DM Sans and the tokens in
   `src/app/(frontend)/styles.css`. Add no new colour tokens. The one sanctioned literal is
   `#5F5A53` for small grey text, from the Home B mockups; see rule 3.
8. **Use the least destructive fix first.** Trim, rebalance, re-space or re-weight before you remove
   anything. Removing a graphic, label or element needs the human's yes.
9. **Do not edit schema.** No `config.ts`, collection or global edits for composition work.

### 0a. Decisions on record (the human, 2026-12-16)

These were open questions in the site-wide critic pass. They are settled; do not re-ask.

| Question | Decision | Where it lands |
|---|---|---|
| Adopt the critic's rules G1–G10 | **Adopt all.** They are §11 below and are binding like rules 1–10. | every page |
| `/book-a-call` booking panel: second sun mark inside a 2px box | **Keep the second sun. Drop the 2px box**; a hairline at most. This is the one sanctioned extra mark (rule 6 exception). | `src/blocks/BookingEmbed/Component.tsx` |
| Service-page buttons in capitals ("BOOK A CALL", "BOOK YOUR CALL ↗") | **Sentence case**, to match every other button. Change only the letter case (CSS `text-transform` / the class that uppercases it); the button style, colour, size and shape stay as live (constraint 0.3). Data copy is not edited. | service hero CTA, BookingEmbed link-out button |
| ServiceSheet closing line ("Your product is proven. Your online store should be too.", `ServiceSheet/Component.tsx`, the `box.body` line) | **Larger, normal weight** (no bold). It stays one line of the narrative in the body face, set at lede size or a step above, weight 400–500. This is the sanctioned answer to the constraint 0.4 conflict. | `src/blocks/ServiceSheet/Component.tsx` |
| G9: founder card bio repeats the section intro | **Hide the card bio when the section has an intro** (`body`). Presentation only; the member's `bio` is never deleted or edited. | `src/blocks/TeamIntro/Component.tsx` (`standard`) |
| Reading-progress bar on `/about` | **Leave as is.** No decision; do not change or remove it. | — |

---

## 1. Display type has three jobs only

**Rule.** Archivo Black caps (`font-display`, or `AccentHeadline`) is used only for:
(a) the hero h1, (b) section h2s, (c) figures (stats, metrics, step numbers, the capacity number).
Everything else that is a heading is a **sub-head** in the body face.

**Use.**
- `t-sub`, a Tailwind `@utility` in `src/app/(frontend)/styles.css`: DM Sans 700, sentence case,
  20px on phones and 24px from `md`, letter-spacing −0.015em. Use it for every h3, card title,
  person name and preview title.
- Where an accent phrase is needed in a sub-head, split with `splitAccentPhrase`
  (`src/lib/accentPhrase.ts`) and wrap the accent in `text-ground-accent`. Example: `SubTitle` in
  `src/components/StudyPreview.tsx`.
- A band statement (Mini CTA) is body face, bold, lightly tracked: `MiniCTAStrip` `TEXT`.

**Before → after.**
- `<h3 className="font-display text-[1.5rem] uppercase lg:text-[2rem]">` → `<h3 className="t-sub">`
  (TwoTrackPanels `equal`).
- `<span className="font-display text-[1.25rem] uppercase">{person.name}</span>` →
  `<span className="t-sub text-[1.125rem]!">` (TeamIntro, `section` presentation).
- Study preview title: `AccentHeadline level={3}` → `SubTitle` (body face), for the `row` and
  `card` sizes. The `feature` size keeps the display headline, because there it *is* the section's
  headline.

**DO NOT.**
- Do not use `font-display` on a card title, name, role, button, tile label or kicker.
- Do not override `t-sub` back to uppercase.
- Do not make decorative numerals ("01"/"02") louder than the h2 or h3. On the homepage they are
  display figures in the `#5F5A53` secondary tone, at an equal strength for both.

## 2. One section header, everywhere

**Rule.** Every content section opens with the same stack: eyebrow → h2 → lede. The lede sits
**below** the heading, never beside it. Content starts one fixed gap below.

**Use.** `SectionHead` and `HEAD_GAP` from `src/components/ui/SectionHead.tsx`, exported from
`@/components/ui`:

```tsx
<SectionHead eyebrow={eyebrow} tick={eyebrowTick === true} heading={heading} accent={accentPhrase} lede={intro} />
<div className={`${HEAD_GAP} …`}>…content…</div>
```

- h2 size is `AccentHeadline level="section"`: 28px on phones, 48px from `md`. The hero h1 is
  about 34px on phones and 72px on desktop, so the step from h1 to h2 stays visible.
- The accent phrase is wine (`accentColor="ground"`). Use `tone="dark"` on ink grounds and
  `align="center"` only where the live block is centred (Final CTA style).

**Before → after.** TwoTrackPanels `equal`, SpecLedger `tools`/`grid` and the PhaseTimeline `grid`
each had a hand-built header (lede on the right at `lg`, different gaps) → `SectionHead`.

**DO NOT.**
- Do not hand-roll eyebrow/h2/lede markup in a block.
- Do not put the lede beside the heading.
- Do not use `level={2}` (32px on phones) for a section h2. That is the Final CTA's closing size.

## 3. One tracked-caps label per section

**Rule.** Each section has exactly one tracked uppercase label: its eyebrow (`Eyebrow`, through
`SectionHead`). Every other small label is **meta**. That covers column kickers, stat and fact
labels, Day 0 tags, BUILD/GROW tags, study kickers, roles and logo-strip captions.

**Use.** `t-meta`, a `@utility` in `styles.css`: DM Sans 600, sentence case, 13px on phones and
14px from `md`, colour `#5F5A53`. That colour gives 6.83:1 on white and 6.26:1 on `gray-light`.
`gray-warm` `#747069` is only 4.51:1 on grey, so do not use it for 12–14px text. Tint with
`text-ground-accent!` where the live label was wine (for example the Day 0 tags).

**Before → after.**
- `text-[0.6875rem] font-bold uppercase tracking-eyebrow text-gray-warm` → `t-meta`.
- `text-[10px] font-bold uppercase tracking-[0.12em] text-gray-warm` (StudyPreview `SMALL_LABEL`,
  fact `dt`) → `t-meta`.
- `<Eyebrow muted>Stores we've built</Eyebrow>` used as a caption → `<p className="t-meta">`.

**DO NOT.**
- Do not add a second tracked-caps label inside a section.
- Do not set labels below 12px.
- Do not use `uppercase tracking-*` on meta text.
- Exceptions that stay as they are: the hero eyebrow (`HeroEyebrow`), footer column titles
  (chrome), and the `/_showcase` scaffolding (monospace, by rule).

## 4. Hairlines are the only content container

**Rule.** Content is framed by 1px hairlines (`border-divider`, or `border-ink/25` for a device
frame), or by the section ground. Do not use 2px ink boxes or hard offset shadows on content.
Offset shadows survive only as the **button hover cue** (`ix-lift`).

**Use.**
- `border border-divider`.
- Hairline tile grids: `gap-px bg-divider` with tiles on the ground colour.
- Phases: a coloured 3px top rule plus a bold label (`border-t-3 border-ink` / `border-ground-accent`),
  not a filled bar (`PhaseGrid.tsx`).
- The browser and phone frames in `StudyScreens` have no shadow.

**Kept on purpose.** The toolkit's "See every tool" tile stays a **filled ink tile with the boxed
arrow**, as on live. It is a navigation tile, and as a plain text link it read weaker than its
neighbours. Its label is in the body face (rule 1).

**Before → after.**
- `border-2 border-ink bg-cream p-5 shadow-card` founder card → an unboxed identity block (hairline
  above it on phones), in the same position and order (`TeamIntro` `section`).
- `shadow-[6px_6px_0_#111]` browser frame → `border border-ink/25`.
- `bg-ink` phase bar → `border-t-3 border-ink` plus label.

**DO NOT.**
- Do not add `shadow-card` or `shadow-[…_#111]` to a non-interactive element.
- Do not put a 2px ink rule under a section heading; the heading block plus `HEAD_GAP` is the
  separator.

## 5. Grounds alternate; the ground change is the seam

**Rule.** Consecutive sections alternate grounds (`light` / `grey`), with `dark` (ink) reserved
for CTA bands (G6). Where the ground changes, there is no hairline between the sections. Use a
hairline seam only when two sections share a ground on purpose because they are **one document**
(a join, below).

**Mechanism (final pass, 2026-12-16).** Grounds on `pages` are assigned by **position**, in CSS,
not by each block. Nobody edits data to get alternation, and a block that renders nothing takes
no slot.
- `PageView` renders `<main data-grounds="auto">`. Every top-level `Section` in it carries a
  ground role (`Section` prop `ground`, emitted as `data-ground`;
  `src/components/ui/Section.tsx`).
- The rules live at the end of `src/app/(frontend)/styles.css` (unlayered, so they beat the
  `bg-cream` / `bg-gray-light` utilities). Counted sections alternate **grey, white, grey…** from
  the top (`:nth-child(odd/even of …)`), so the first section under a light hero is grey and the
  ground after an ink band is the opposite of the one before it.

| Role | Who | Ground | Takes a slot |
|---|---|---|---|
| `auto` (default for every light/grey `Section`) | every content block | by position | yes |
| `fixed` | light heroes (typographic, article, form card, VSL); the BookingEmbed flow panel (continues its hero); legal (raw section, no role) | its own `tone` | no |
| `lead` | the ink service hero | ink | yes (counts as slot 1, so the next section is white) |
| `join` | a row listed in `GROUND_JOINS` (`src/components/RenderBlocks.tsx`) directly after its partner | same as the section above | no |
| (none) | Mini CTA, Final CTA (ink) | ink | no |

- **Joins** (one document, keep their hairline seam): `serviceSheet` → `specLedger:tools` (a
  service and its toolkit), `accordionFAQ:group` → `accordionFAQ:group` (the FAQ categories),
  `richContent:article` → `metricEvent:facts` (About's article and its facts). RenderBlocks passes
  the non-schema prop `groundJoin`; the block sets `ground="join"`. Add a pair there, never a
  per-page fork.
- **Seams.** An `auto` section's own top/bottom hairline is dropped (adjacent counted grounds
  always differ). Hand-composed mains (case study, posts) keep `tone`, and CSS drops a section
  hairline wherever the ground changes.
- **Inner surfaces.** Every light/grey `Section` sets `--section-ground` (its ground) and
  `--section-alt` (the other one). A tint that must contrast with its section uses
  `bg-(--section-alt,…)` (the ServiceSheet "in numbers" / "You own it" panels), never a fixed
  `bg-gray-light`.
- **Editor tone fields.** On a page, position wins: CaseStudyCards / SpecLedger / NewsletterBand
  "Background" and FormEmbed `ground` no longer change the ground of a section rendered through a
  page layout. They still apply outside one (showcase, a block rendered by a view) and still
  select spacing where the field also does that (FormEmbed). Grounds are composition, not content.
- **Case study** (`CaseStudyView`, its own main): hero → screens → story is ONE article on white
  (G1), then Results grey, newsletter white, Final CTA.
- **Not counted at all:** non-`Section` strips such as the CategoryTabs bar and the service-hero
  breadcrumb strip; they sit on top of whatever follows.

**Sequences (2026-12-16).** W white, G grey, D ink, (j) join.
- Home: W · G · W · D · G · W · G · W · D (unchanged).
- About: W · G · G(j) · W · G · D. Services: W · G · G(j) · W · W(j) · G · W · G · W · D.
- Shopify: D(crumb) · D · W · G · W · G · W · D. Marketing: D(crumb) · D · W · G · W · D.
- Work: W · G · W · D. FAQ: W · tabs · G · G(j)×3 · W · D. Contact: W · G · W.
  Book a call: W · W(fixed flow). Thank you: W · G · W. Newsletter: W · G · W. Reviews: W · G · W · D.
  Testimonials: W · G · D. Case study: W · W · W · G · W · D.

**DO NOT.**
- Do not hard-set a section's ground in a block to fix one page; add a join pair or a role.
- Do not stack three same-ground sections separated only by `border-t` (a join run is one
  document, not a stack).
- Do not put a fixed `bg-gray-light` / `bg-cream` panel inside a section that alternates; use
  `--section-alt` / `--section-ground`.

## 6. Decoration: whole marks, at the right places

**Rule.** Brand marks appear where live places them: the hero sun (every viewport, constraint 0.1)
and the Final CTA mark at the footer seam (constraint 0.2). Do not add new fragments elsewhere.
If a decoration collides with copy, rebalance the copy (trim width, adjust padding) before you
touch the mark.

## 7. Buttons and CTAs: live style (rule frozen)

There is one filled primary per CTA group, plus an outlined secondary, as on live (`ButtonLink`
with `variant` `primary`/`dark`/`wine` and `ghost`/`ghost-light`; `src/components/ui/Button.tsx`).
Text links (`ix-rule`) stay only where live already has them ("More about us →", "How the build
works →", "Read the study →"). The pilot's "secondary as text link" change was **rejected**; do not
re-propose it.

## 8. One vertical rhythm, readable measure

**Rule.**
- Content sections use `Section`'s default padding: `py-section-mobile md:py-section`, 56/96px.
- Bands are the exceptions (capacity strip, Mini CTA, logo strips) and keep their compact padding.
- Body measure is at most about 70 characters (`max-w-[38rem]` at 17px, `max-w-[52ch]` for ledes).
- On phones, lists of equal items become ruled one-per-row lists (number | title + line) rather
  than narrow 2-up box grids (`PhaseGrid` on phones).
- Identity groups (avatar, name, role, socials) stay grouped at a fixed width (`max-w-95`) and are
  never spread across a full-width row.

**DO NOT.**
- Do not use per-section `py-12` / `pt-10 pb-11` / `py-14 md:py-18` one-offs.
- Do not use full-width paragraphs on tablet.
- Do not spread `justify-between` across 700px.

## 9. What is shared, and where it already propagates

Changing these affects every page listed. Check each one at 390 and 1440 after any edit.

| Shared piece | File | Already uses the rules | Pages affected |
|---|---|---|---|
| `t-sub`, `t-meta` utilities | `src/app/(frontend)/styles.css` | yes | any block that adopts them |
| `SectionHead`, `HEAD_GAP` | `src/components/ui/SectionHead.tsx` | yes; since G10 the eyebrow **always** carries the tick (the `tick` prop and every block's `eyebrowTick` field no longer switch it off) | home, services (process), about + faq (founder), every CaseStudyCards / TestimonialRow study header |
| `StudyPreview` / `StudyScreens` / `StudyFacts` | `src/components/StudyPreview.tsx` | yes (meta labels, sub-head title for row/card, no frame shadows; G4: `panel` facts are a hairline figure row, no grey tiles) | home, about, work, reviews, services, services/marketing, services/shopify-theme-development (CaseStudyCards, TestimonialRow), case study page screens |
| PhaseTimeline `grid` | `src/blocks/PhaseTimeline/PhaseGrid.tsx` | yes | home (`row`), services (`stacked`) |
| TestimonialRow (study-only band) | `src/blocks/TestimonialRow/Component.tsx` | yes, whenever no cards + a study (G4). Grey band when it has an h2; label-only band stays light | home, services, newsletter |
| TwoTrackPanels `equal` | `src/blocks/TwoTrackPanels/Component.tsx` | yes | home only (other variants untouched) |
| SpecLedger `tools` + `grid` | `src/blocks/SpecLedger/Component.tsx` (`ToolsGrid`) | yes | home only (`tiles`/`catalog` untouched; services uses `tiles`) |
| ProofStrip `capacity` | `src/blocks/ProofStrip/Component.tsx` | yes | home only |
| MiniCTAStrip `band` | `src/blocks/MiniCTAStrip/Component.tsx` | yes (statement in body face; live button) | home |
| TeamIntro founder-card `section` + `standard` | `src/blocks/TeamIntro/Component.tsx` | yes (both unboxed; `standard` has a 280px portrait column centred against the text, bio hidden under an intro, G9) | home (`section`), about + faq (`standard`) |
| CaseStudyCards (all layouts + fallbacks) | `src/blocks/CaseStudyCards/Component.tsx` | yes (SectionHead headers, hairline fallbacks, t-meta labels) | about, reviews, work, services/marketing, services/shopify-theme-development |
| Hero | `src/blocks/Hero/Component.tsx` | no (live, constraint 0.1) | all heroes |
| FinalCTA | `src/blocks/FinalCTA/Component.tsx` | no (live, constraint 0.2) | all pages with a closing CTA |
| `AccentHeadline` level 3 | `src/components/ui/AccentHeadline.tsx` | **no**: still display caps | MetricEvent, NewsletterBand, RichContent, FormEmbed, StudyPreview `feature` |

**Not yet converted (page-by-page work).** Converting means `SectionHead` for headers, `t-meta`
for micro labels, `t-sub` for h3s, hairline-only containers, and alternation. The blocks to do are:
- ServiceSheet, PricingPlans, AccordionFAQ, CategoryTabs, ReviewWall, MetricEvent, RichContent,
  FormEmbed, NewsletterBand, BookingEmbed, DirectContact, LinkStack, PostList, Error404.
- The other TwoTrackPanels / PhaseTimeline / SpecLedger / ProofStrip variants.
- About 120 raw `font-display` uses (`grep -rn font-display src`).

## 10. Per-page procedure (for the agents that follow)

1. Screenshot the live page at 390, 768 and 1440 (local `duha_compose` holds live content; see
   below). Run the **design-critic** pass on the whole page first.
2. List each section's violations against rules 1–5 and 8. Fix them in the **block** through the
   shared primitives, never with a page-specific fork. Check §9 for every other page the block
   reaches.
3. Respect §0. If a fix would need to remove or reorder anything, stop and ask.
4. Re-screenshot and compare live vs proposed (labelled side-by-side pairs per section), then run
   `tsc --noEmit` and eslint on the changed files.

**Local data.** The database `duha_compose` (local Postgres container `duhamedia-postgres`, port
5433) holds every live page and its referenced docs, imported by public GET only. The import scripts
are in `scratch/composition/import/`.
- Forms are recreated from the seed contracts; the live forms are not publicly readable.
- Testimonials are not publicly readable and are all unpublished on live, so the review walls are
  set to "all published" (renders none, as on live).
- `seo-defaults` was skipped (only partly public).

---

## 11. Adopted rules G1–G10 (site-wide critic pass, adopted 2026-12-16)

Source: the site-wide design-critic report (2026-12-16). The human adopted all ten. Each is binding
like rules 1–8. Order of work and file ownership per group are in the critic's implementation
order (A shared → B/C/E/F in parallel → D → ground alternation last, one agent).

### G1. Long-form documents have one reading column and quiet in-document headings

**Rule.** A long-form page (case study story, About article, FAQ groups, legal) has one reading
column, `max-w-[44rem]`, and every band on that page aligns its left edge to it: hero copy,
screens, stats, story and results. Full-bleed media may break out symmetrically. In-document
headings (Why / How / What, FAQ categories, legal sections, "How we work" / "Values") are sub-heads,
not section h2s.

**Edge principle (QA fixes, 2026-12-16).** A page has ONE content edge, chosen by its type. A long-form
document page (/faq, articles, case studies, legal) sits on the centred 820px reading column and every band
after it joins that column (`column: 'reading'`, set by `RenderBlocks` for a `newsletterBand` or `teamIntro`
after a narrow-column block; the /faq founder band is the example). A page of container bands (home,
/services/*) sits on the 1152px container's 144px edge, so a list FAQ (`AccordionFAQ` default layout) is a
container band whose measure is capped at 820px but whose left edge is the container's. Never mix the two on
one page. The phone tab row of `CategoryTabs` (faq) fades out at the right edge while more tabs are off screen.

**Use.** `t-sub` at 24px (`t-sub` already is 24px from `md`) in the body face, letter-case as entered
(CSS case only). Numerals beside them ("01", "02") are `t-meta` weight, never wine display. The page
section's one tracked label stays its eyebrow (rule 3).

**Files.** `src/components/CaseStudyView.tsx`, `src/components/CaseStudyStory.tsx`,
`src/blocks/RichContent/Component.tsx` (`article`, `legal`), `src/blocks/AccordionFAQ/Component.tsx`
(`group`), `src/blocks/TestimonialRow/Component.tsx` (`client-voice` heading, done).

**DO NOT.**
- Do not set in-document headings in Archivo caps at 20–28px.
- Do not let one band of a long-form page jump to the 1152px container while the rest sit at 720px.
- Do not colour numerals wine.

### G2. Pricing and offer cards are hairline cards

**Rule.** Cards are `border border-divider`. One card may carry the accent as a **1px**
`border-ground-accent`. No 2px border, no shadow. The card label (Build / Grow) is `t-meta`, tinted
`text-ground-accent!` where live is wine. Plan names are `t-sub`. Prices and rates stay display
figures. Column heads ("Plan / First quarter / After that") are `t-meta`. A closing pricing
statement is body-face bold at lede size, in one colour: never a second two-tone headline under the
h2. Copy is unchanged.

**Files.** `src/blocks/PricingPlans/Component.tsx`, `src/blocks/TwoTrackPanels/Component.tsx`
(`primary-secondary`: Revision / Scratch), `src/blocks/OfferBlock/Component.tsx`.

**DO NOT.** Do not put a 2px ink or wine box around a plan; do not set plan names in display caps;
do not add an offset shadow to a card.

### G3. Forms: quiet labels, no wrapper box, no dead Turnstile gap

**Rule.**
- Field labels: DM Sans 600, 14px, letter-case sentence (CSS only), ink. Not tracked caps. They do
  not count toward the one-label-per-section rule.
- Inputs keep their current border; it is an affordance.
- The form wrapper has no box and no shadow; the section ground frames it.
- The Turnstile slot reserves only the widget's real height, or collapses when the widget is
  invisible/managed. No ~100px dead gap above the submit button.
- A form and its section header align to the page's single content edge (G1 / top-6 rule 6).

**Files.** `src/blocks/FormEmbed/Component.tsx`, `src/components/forms/*`,
`src/blocks/NewsletterBand/Component.tsx`, `src/blocks/DirectContact/Component.tsx` (its labels
become `t-meta`, its rules 1px).

**DO NOT.** Do not touch the Turnstile verification flow or token handling (DECISIONS §L); this is
layout only. Do not remove the widget.

### G4. One study treatment, everywhere

**Rule.** A study shown on any page is a section: `SectionHead` (eyebrow with tick, then the h2),
then `StudyPreview`. Its figures render one way: an inline figure row over one hairline (the home
treatment). No grey tiles, no filled strips. "A study in full" is the section's eyebrow, never a
second label inside it. On `/work` (`feature`) and the case study the figure row may be larger, but
it is still a hairline row.

**Use.**
- `StudyPreview` sizes `row` / `card` / `feature`; `StudyFacts variant="inline"` for row/card and
  `variant="panel"` (now the large hairline row) for feature and the case study.
- TestimonialRow study-only band: the study label is the eyebrow; the block's `heading` is the h2.
  With no `heading`, the block's `eyebrow` **text** takes the h2 slot (words unchanged, only its
  role); with neither, the label stands alone as the eyebrow and the study title is the h2.
- CaseStudyCards: its `eyebrow` / `heading` fields feed `SectionHead`; content starts at `HEAD_GAP`.

**DO NOT.**
- Do not add a tracked "A study in full" label inside a section that already has an eyebrow.
- Do not render facts as grey tiles or a filled strip.
- Do not invent a heading where the data has none (constraint 0.6): fill the block's `heading` /
  `eyebrow` field in the admin instead. Sections still missing one are listed in §12.

### G5. Empty and fallback states are designed, in place

**Rule.** A block that renders nothing at launch (ReviewWall `wall` / `feed`, PostList with no
issues) renders its designed fallback in place: the section's `SectionHead`, then the live study
(`StudyPreview row`) or the capacity strip, from existing published data only. Empty-message panels
are hairline, `t-sub` title, no box or shadow. No page goes hero → Final CTA. This is the CLAUDE.md
Launch-state rule made visual; never invented content, never "coming soon".

**Files.** `src/blocks/ReviewWall/Component.tsx`, `src/blocks/ReviewWall/wall.tsx`,
`src/blocks/PostList/Component.tsx`.

**DO NOT.** Do not style a demonstrative or draft study as a real result; do not render an empty
frame.

### G6. Ink grounds are for CTA bands and the service hero only

**Rule.** Ink (`tone="dark"`) is used for (a) the service-hero variant and its breadcrumb strip, as
live, (b) the Mini CTA band, (c) the Final CTA. Content sections are never ink. The PhaseTimeline
`build-run` band becomes grey with PhaseGrid's language (1px rules, `t-sub` step titles, display
step numbers) and a ruled one-per-row list on phones instead of the swipe carousel. The case-study
pull quote becomes an unboxed quote: body face, large, hairline above, no ink.

**Files.** `src/blocks/PhaseTimeline/Component.tsx` (`build-run`), `src/components/CaseStudyStory.tsx`.

**DO NOT.** Do not put a content section, quote or card on ink. Do not reuse the swipe carousel.

### G7. One filled primary per section

**Rule.** Rule 7 freezes button *style*; G7 limits *count*: at most one filled primary per section.
Extra outlined buttons are fine (404's Home / Work). Inline "Next step" text links inside
ServiceSheet stay, since they are live. Letter case: every button is sentence case (decision §0a);
change the case only, never the style.

**DO NOT.** Do not add a second filled button to a section; do not turn an outlined secondary into
a text link (rule 7).

### G8. Link-in-bio tiles are readable and one style

**Rule.** Tile labels are DM Sans 700, 18px, letter-case as entered, so social handles keep their
real case. One tile style: hairline outline. The Book a Call tile stays filled ink (dominant by
spec). Section labels ("Follow" / "On the site") become `t-meta`.

**Files.** `src/blocks/LinkStack/Component.tsx`.

**DO NOT.** Do not uppercase a handle (it misstates it); do not use grey-filled tiles beside
outlined ones.

### G9. No duplicated copy within a section (content)

**Rule.** When two pieces of a section say the same thing, the presentation hides the repeat;
data is never deleted. TeamIntro `standard`: the member card's `bio` is hidden when the section has
its own intro (`body`); it shows when there is no intro (decision §0a).

**Files.** `src/blocks/TeamIntro/Component.tsx` (done).

**DO NOT.** Do not edit or delete the bio or the intro to remove the repeat.

### G10. The eyebrow is one signature: tick + one grey

**Rule.** Every section eyebrow carries the wine diamond tick and the muted grey (`Eyebrow muted`,
`gray-warm`). It goes through `SectionHead`, which now always draws the tick: a block's
`eyebrowTick` field no longer switches it off there. Blocks that still hand-roll an eyebrow in ink,
bold or without a tick (ServiceSheet, the legal eyebrow) move to `SectionHead`.

**Files.** `src/components/ui/SectionHead.tsx` (done), then each block as its group converts it.

**DO NOT.** Do not hand-roll an eyebrow (`<span className="… uppercase tracking-…">`); do not
colour an eyebrow ink or wine; do not drop the tick.

## 12. Open content gaps (data, not design)

The composition rules cannot supply copy (constraint 0.6). These sections render without a section
h2 until an editor fills the named field in the admin:

| Page | Block | Field to fill | Today |
|---|---|---|---|
| /about | CaseStudyCards (`cards`) | `eyebrow`, `heading` | the study title stands as the h2 |
| /reviews | CaseStudyCards (`cards`) | `eyebrow`, `heading` | the study title stands as the h2 |
| /work | CaseStudyCards (`feature`) | `eyebrow` (and `heading` if wanted) | the display study title is the h2 |
| /services/marketing, /services/shopify-theme-development | CaseStudyCards (`cards`) | `eyebrow`, `heading` | the study title stands as the h2 |
| /newsletter | TestimonialRow (`row`) | `heading` | "A study in full" eyebrow, study title as h2 |
| /services | TestimonialRow (`row`) | `studyCard.centerFacts` → off | facts centred; G4 wants the left-aligned row |

