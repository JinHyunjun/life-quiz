# Free-tier stability audit: 2026-11-27 KST

## Evidence

- Cloudflare email dated 2026-11-20 reports account-wide D1 reads exceeded
  5,000,000 rows that day. The stated reset was 2026-11-21 00:00 UTC.
- Cloudflare email dated 2026-11-21 reports 100+ CPU limit failures in the
  preceding 24 hours. It does not identify the affected Worker.
- Render email dated 2026-11-01 reports 720/750 free instance hours for the
  workspace containing swimtech-api. This is historical usage, not today's usage.
- Swimmate's keep-warm workflow is already disabled on GitHub and its source
  no longer contains a recurring trigger. Preserve this change.
- Life Quiz topics and archive returned HTTP 200 during this audit. This does
  not establish that every request succeeds or that quota risk has ended.

## Life Quiz changes

Public topics, keyword results, archive, article, start, and changelog pages
reuse a five-minute Cloudflare Cache API response. A cache hit skips the page's
D1 queries and keyword analysis. Cache entries are local to a Cloudflare data
center. This does not reduce uncached traffic or the Worker request count.

Authorization headers, authentication/admin cookies, private routes, API routes,
unknown query parameters, free-text searches, and oversized filters bypass the
cache. Responses with cookies, private/no-store directives, errors, or Vary: *
are not stored. A cache failure falls back to normal rendering.

Use x-life-quiz-cache: HIT/MISS to verify behavior after deployment. New public
content or moderation changes may take up to five minutes to become visible.
E2E now starts Wrangler with --local to avoid production service bindings.

## Remaining operational verification

Wrangler authentication expired and cannot refresh in this non-interactive
session. Repository deployment secrets are absent. Run `npx wrangler login`
from C:\life-quiz, then deploy and measure actual cache hits, D1 reads, and
Worker CPU. Do not report this change as deployed before that verification.

Account telemetry must identify which database/query/Worker dominates usage
before attributing the account-wide alerts to Life Quiz or other services.
Element Quiz and Soccer have not been individually verified by this audit.
No paid upgrade, data deletion, or additional scheduled task is required.

References:
- https://developers.cloudflare.com/workers/runtime-apis/cache/
- https://developers.cloudflare.com/d1/best-practices/use-indexes/
