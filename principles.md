# MyRideSG Website Principles

Concise, adopted checklist for editing and building pages on the MyRideSG marketing site. Read this file by default; read `docs/website-principles-research.md` only when you need source rationale, deferred/rejected context, or proposed guidance changes.

## Research-adopted principles

- [ ] **Lead with the rider outcome and concrete specifics.** State what the rider gets first, then support it with grounded, real ownership context rather than generic marketing copy.
- [ ] **Write helpful, people-first content.** Explain clearly for Singapore riders. Do not invent names, team claims, counts, ratings, testimonials, quotes, or sales-funnel steps.
- [ ] **Use crawlable, descriptive links.** Connect related pages with real `<a href="/.../">` links and natural, descriptive anchor text in surrounding context (never vague labels or script-only links).
- [ ] **Keep structured data visible and accurate.** Emit JSON-LD that reflects visible, accurate page content (`WebPage`, `AboutPage`, `BreadcrumbList`, etc.). Never assume or promise rich results.
- [ ] **Keep partner presentation proportional to roster and approval state.** Match layout to actual roster size (plain name tiles for two preview partners); do not add directory search, service filters, partner stories, or unapproved specialisation claims.

## Local project rules (distinct from external research)

- [ ] **Modularity & zero-JS default.** Keep editable page copy in `src/lib/*-content.ts` (outside vendored `src/content/`), build pages in `.astro` without React (`AGENTS.md` rules 2 & 5), and reuse shared layouts.
- [ ] **Accessible, responsive cards.** Use semantic headings/lists (`<ul>`, `<li>`, `aria-labelledby`), fluid grids (`repeat(auto-fit, minmax(..., 1fr))`), tokens from `src/styles/global.css`, and AA contrast (single brand red `--color-red` rules).
- [ ] **Approvals & staging gates.** Gate unapproved partner sections to `PREVIEW_ORIGIN`, keep a visible `Preview only` label in preview, omit preview sections completely from production HTML, allow local verified direct business and Google Maps links in preview only, and require explicit partner or legal approval before any public release of partner links, logos, descriptions, or legal edits.
- [ ] **Performance.** Prerender all routes statically (`output: 'static'`), process images through `src/assets/` with `astro:assets`, avoid client runtimes, and avoid unapproved third-party scripts.
- [ ] **Privacy-reviewed click measurement only.** Add no link/partner tracking, UTM parameters, or new PostHog events until the question is added to `docs/tracking-plan.md`, `src/pages/privacy.astro` is checked/updated, and privacy review is approved (`AGENTS.md` rule 7).

## Practical checks

- **Copy & claims:** Verify every origin detail, product description, and thank-you line against approved facts; confirm zero fabricated names, team claims, numbers, quotes, or search/ranking promises.
- **Links:** Confirm internal links use real `<a href>` with descriptive anchor text; in preview partner sections, only local verified direct business and Google Maps links are allowed (preview-only, no public release until approval), with no `<img>` or `utm_`.
- **Schema:** Confirm JSON-LD matches visible title, description, page type, and breadcrumbs with no hidden entities.
- **Staging gate:** Verify production build (`SITE_URL=https://myridesg.com`) omits preview-only partner markup and preview build (`SITE_URL=http://127.0.0.1:8080`) displays the visible `Preview only` label.
- **Responsive & a11y:** Confirm semantic structure, readable line lengths, contrast in light/dark themes, and clean wrapping across mobile and desktop viewports.
- **Automated checks:** Run `pnpm check` (0 errors) and `pnpm test` (plus `pnpm test:page` when home page code changes).

## Project implementation pointers

- **Editable page copy & preview gating:** `src/lib/about-content.ts`, `src/lib/home-content.ts`
- **Page routes & layouts:** `src/pages/about.astro`, `src/layouts/BaseLayout.astro`, `src/layouts/ProseLayout.astro`
- **Partner tile component:** `src/components/ui/PartnerCard.astro`
- **Structured data helpers:** `src/lib/seo.ts`
- **Design tokens & reading styles:** `src/styles/global.css`, `src/styles/reading.css`
- **Analytics & privacy rules:** `docs/tracking-plan.md`, `src/scripts/analytics.ts`, `src/pages/privacy.astro`
- **Verification tests:** `src/lib/about-content.test.ts`, `scripts/about-page.test.mjs`, `scripts/one-red.test.mjs`, `scripts/analytics-guard.test.mjs`
- **Repo rules & workflow:** `AGENTS.md`
