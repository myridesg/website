# Website Principles Research

Date: 2026-12-31

Reference log capturing observed evidence, derived principles, and adopt/defer/reject decisions for the MyRideSG marketing site. For day-to-day editing, use the concise adopted checklist in `principles.md`.

## Observed evidence and decisions

### 1. Verified founder origin and partner gratitude [1]

- **Observation:** The founder's Instagram caption shares the story of starting as a new rider who logged services to understand workshop bills, and thanks partners and riders [1].
- **Principle:** Ground brand origin copy and partner appreciation in verified first-hand history rather than invented narratives, quotes, numbers, or team claims [1].
- **Decision:** **Adopt** (for the origin story on `/about/` and a brief, sincere workshop thank-you in the preview-only partner section); **Defer** (publishing partner mentions on production until partner approvals are finalized).
- **Why:** Starting the "Why we started" copy with the verified new-rider bill-logging story makes the page authentic and immediately clear without breaching claim guardrails. Keeping the workshop thank-you inside the preview-only partner block respects current production exclusions while letting reviewers see the intended tone.

### 2. Product definition vs. sales funnel structure [2]

- **Observation:** Shopify's About page defines the product first, then moves into selling steps and pricing [2].
- **Principle:** State clearly what the product does near the top of the page, while keeping page structure aligned to informational trust rather than forcing a sales funnel onto an About page [2].
- **Decision:** **Adopt** (clear upfront product definition); **Reject** (copying selling steps and pricing funnels onto `/about/`).
- **Why:** MyRideSG markets a native mobile app and uses `/about/` to explain what it does, why it started, and how to reach support. Copying an e-commerce selling/pricing funnel would add irrelevant friction and risk unverified commercial claims.

### 3. Partner benefits and specialisations [3]

- **Observation:** Stripe's Partners page explains partner benefits first and then presents partner specialisations [3].
- **Principle:** Publish specific partner benefits or workshop specialisations only after each claim is verified and explicitly approved by the partner [3].
- **Decision:** **Defer**.
- **Why:** The current partner roster contains two preview-only workshop names (`SixthDip`, `Dirtwheel`) without approved blurbs, specialisations, logos, or outbound links. Deferring benefit and specialisation claims prevents inaccurate representations and respects local partner-approval rules.

### 4. Partner directory grouping, search, and stories [4]

- **Observation:** Shopify's Partners Directory groups partners by service type and provides search and partner stories [4].
- **Principle:** Keep partner presentation proportional to roster size; do not add directory taxonomy, search controls, or story templates when only a handful of partners exist [4].
- **Decision:** **Reject** (for the current two-tile preview roster; revisit only if a large approved directory is ever planned).
- **Why:** Grouping, search UI, and partner stories are mismatched to two plain name tiles, would introduce unnecessary markup or client interactivity, and would imply depth that is not yet approved or verified.

### 5. Helpful, reliable, people-first content [5]

- **Observation:** Google's documentation emphasizes creating helpful, reliable, people-first content written for readers [5].
- **Principle:** Write plain, accurate, rider-focused copy that explains the product and story directly rather than padding pages with filler or search-engine-oriented phrasing [5].
- **Decision:** **Adopt**.
- **Why:** People-first writing aligns with MyRideSG's *Sorted* voice and strict claim guardrails, making every page useful for Singapore riders on its own merits without making any search-performance assumptions.

### 6. Descriptive anchor text in crawlable links [6]

- **Observation:** Google's crawlable-links guidance recommends descriptive anchor text inside standard `<a href>` links [6].
- **Principle:** Link related pages in context using standard `<a href>` elements with natural, descriptive anchor text [6].
- **Decision:** **Adopt**.
- **Why:** Real HTML anchors with descriptive text (such as linking to `/motorcycle-maintenance-app/` inside the `/about/` maintenance context) are accessible, resilient with zero JavaScript, and clear to both readers and crawlers. Partner tiles remain non-linked in preview per local approval rules.

### 7. Visible, accurate structured data without rich-result guarantees [7]

- **Observation:** Google's structured-data policies specify that schema must accurately reflect visible page content and note that valid structured data does not guarantee rich results [7].
- **Principle:** Emit JSON-LD only for visible, accurate page metadata (`AboutPage`, `WebPage`, `BreadcrumbList`) and never treat schema as a guarantee of rich results or search appearance [7].
- **Decision:** **Adopt**.
- **Why:** Keeping structured data aligned with rendered copy prevents drift and avoids overstated expectations; schema provides clean machine-readable context only.

### 8. Rider outcome first, followed by concrete examples [8]

- **Observation:** calimoto leads with the rider outcome and follows with concrete, rider-relevant examples such as road closures [8].
- **Principle:** Open with the practical outcome for the rider, then ground it with concrete, recognizable riding or bike-ownership specifics [8].
- **Decision:** **Adopt**.
- **Why:** Pairing the outcome ("Your bike, sorted." / keeping track of bike upkeep) with a concrete ownership problem (making sense of workshop bills by logging each service) communicates value quickly without hype or unverified claims.

## Local rules (distinct from external research)

The rules below are project-specific engineering, design, governance, and privacy decisions maintained in `AGENTS.md` and `principles.md`. They are not derived from external sources `[1]`–`[8]`:

- **Modularity:** Keep editable copy in `src/lib/*-content.ts` outside vendored `src/content/`, build UI in `.astro` components without React, and share layout/styling through `BaseLayout`, `ProseLayout`, and `src/styles/global.css`.
- **Accessible, responsive cards:** Render partner tiles as semantic list items (`<ul>` / `<li>` inside a labelled `<section>`) in a fluid responsive grid (`repeat(auto-fit, minmax(12rem, 1fr))`), adhering to design tokens and AA contrast rules.
- **Approvals and staging gates:** Restrict unapproved partner sections to `PREVIEW_ORIGIN` (`http://127.0.0.1:8080`), retain a visible `Preview only` label in preview, omit the partner section completely from production HTML, and require explicit partner or legal approval before publishing partner links, logos, descriptions, or legal changes.
- **Performance:** Keep routes statically prerendered (`output: 'static'`), process imagery through `src/assets/` with `astro:assets`, avoid client JS runtimes, and avoid unapproved third-party assets or scripts.
- **Click measurement only after privacy review:** Keep PostHog cookieless with autocapture disabled (`AGENTS.md` rule 7); never add partner link tracking, UTM parameters, or new click events without documenting the question in `docs/tracking-plan.md`, reviewing `src/pages/privacy.astro`, and obtaining explicit privacy approval.

## Sources

[1] https://www.instagram.com/p/DhmOqKSo6_J
[2] https://www.shopify.com/about
[3] https://stripe.com/partners
[4] https://www.shopify.com/partners/directory
[5] https://developers.google.com/search/docs/fundamentals/creating-helpful-content
[6] https://developers.google.com/search/docs/crawling-indexing/links-crawlable
[7] https://developers.google.com/search/docs/appearance/structured-data/sd-policies
[8] https://calimoto.com/en
