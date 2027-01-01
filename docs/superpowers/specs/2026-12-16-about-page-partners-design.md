# About MyRideSG and partner referrals

Status: draft for approval. This spec does not add a page, publish any partner, or enable tracking.

## Goal

Give riders and prospective partners a place to learn who is behind MyRideSG, why it exists, and which workshops were there early. Make it easy to visit each workshop's chosen destination and give MyRideSG a measured count it can share with that workshop. This is not the workshop directory, a sponsorship page, or proof of new customers.

## Page outline

Create a static `/about/` page in the existing MyRideSG style. Link it from the site footer at launch; keep the homepage and primary navigation unchanged.

1. **What we do.** A short opening anchored in “Your bike, sorted.” Explain the job MyRideSG does for Singapore riders without turning the page into a list of features.
2. **Why we started.** Tell the approved story: MyRideSG started with maintenance records to make bike ownership easier. Use the monorepo's `STRATEGY.md` as the source; get the public version approved rather than inventing a founding anecdote.
3. **The team.** Use approved names, roles, and optional photos. No stock headshots or invented bios. Draft the rest of the page without placeholders if the team material is not ready.
4. **Our partners.** Thank the workshops that joined early. Start with SixthDip and Dirtwheel, subject to their approval of the public name, logo, destination, and description of the relationship. Avoid “Supported by” or “Founding partners” unless that wording is accurate and approved. Later additions can sit under the same heading without being described as early partners.
5. **Contact.** Reuse the existing contact email and link riders to `/support/`. No new form or inbox.

## Partner section

- Use two equally prominent linked logo tiles with visible partner names. Keep a responsive grid as the default; let it wrap as partners are added. Revisit a manually controlled carousel only if the larger roster makes the page unwieldy. No autoplay.
- Use ordinary direct links, accessible names and keyboard focus. The links must work with JavaScript disabled and when analytics is blocked. Use approved, self-hosted assets with reserved image space and check both themes.
- Keep the small roster in one typed list outside the vendored content layer: stable partner ID, display name, approved image, and approved destination. If no partner is approved, omit the section rather than publish placeholders.
- Confirm the exact destination with each partner. Public profiles or trade listings are leads, not approval; a partner may prefer a specific branch, landing page, or social profile over a general website.

## Measurement and reporting

**Question:** How many measured outbound link clicks did the About page generate for each partner in a reporting period?

- Propose one explicit `partner_link_clicked` event through the existing cookieless PostHog integration. Custom fields: `partner_id` and `placement` (`about`); retain the existing `platform: 'web'`. No rider details, partner URL query strings, cookies, replay, or autocapture added for this feature. Do not prevent or delay normal navigation to capture an event.
- Document the event in `docs/tracking-plan.md` before implementing it. Review whether the website privacy disclosure needs to change; don't edit the legal copy without review. Test ingestion in a permitted test environment before approving production tracking.
- Use one internal PostHog trend or table: total events by partner and reporting period, filtered to the production site and this placement. Share an aggregate per-partner summary, not project access or visitor-level data. No new dashboard application, reporting automation, or external communication in this scope.
- Label the total **recorded outbound clicks**, not visits, unique riders, bookings, or sales. Repeat clicks may count and blocked analytics can go unrecorded. This metric is not workshop billing or customer acquisition evidence.
- Optionally add agreed UTM tags to approved destinations if a partner has analytics that can report visits arriving there. That's a separate partner-side measure; don't suggest it works on a social profile, link hub, or redirect without checking.

## Build gate after approval

1. Confirm the outline, public story and team details; get approved partner assets, names and target URLs.
2. Build `/about/` and its footer link. Check the layout on mobile and desktop in light and dark mode, keyboard focus and accessible link names, and navigation with and without JavaScript. Build and run the existing checks and structured-data validation.
3. Wire the documented event after privacy review. In a test environment, verify a normal activation produces one correctly attributed event per click, unrelated links produce none, analytics failure does not block navigation, and each partner's clicks appear in the right reporting bucket. Do not publish or push without separate approval.
