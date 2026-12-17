import { BreadcrumbJsonLd, heroCrumbs } from '@/components/BreadcrumbJsonLd'
import { PageShell } from '@/components/chrome'
import { OrganizationJsonLd, ORGANIZATION_JSONLD_SLUGS } from '@/components/OrganizationJsonLd'
import { PageFaqJsonLd } from '@/components/PageFaqJsonLd'
import { ReadingProgress } from '@/components/ReadingProgress'
import { RenderBlocks } from '@/components/RenderBlocks'
import { absoluteUrl } from '@/lib/env'
import { pageLayout } from '@/lib/pages'
import { pagePath } from '@/lib/pagePath'
import type { Page } from '@/payload-types'

/**
 * One `pages` doc rendered in its chrome (router unit B2): header/footer
 * variants from the doc, the `layout` sections through RenderBlocks, and the
 * reading progress island when the page sets `readingProgress` (SCHEMA X6),
 * and ONE merged FAQPage JSON-LD for all its AccordionFAQ blocks. `home` and
 * `contact` also get the Organization / LocalBusiness JSON-LD (F92). A page
 * whose Hero shows a breadcrumb also gets ONE BreadcrumbList JSON-LD (F78).
 * Shared by `/` and `/[...slug]` so both routes render a page identically.
 */
export function PageView({ page }: { page: Page }) {
  const layout = pageLayout(page)
  const path = pagePath(page.slug)
  return (
    <PageShell header={page.headerVariant} footer={page.footerVariant}>
      {page.readingProgress ? <ReadingProgress /> : null}
      {/* Rule 5: layout sections alternate grounds by position (styles.css, Section `ground`). */}
      <main data-grounds="auto">
        <RenderBlocks blocks={layout} pageJsonLd />
        <PageFaqJsonLd layout={layout} />
        <BreadcrumbJsonLd crumbs={heroCrumbs(layout)} currentUrl={path ? absoluteUrl(path) : undefined} />
        {ORGANIZATION_JSONLD_SLUGS.includes(page.slug) ? <OrganizationJsonLd /> : null}
      </main>
    </PageShell>
  )
}
