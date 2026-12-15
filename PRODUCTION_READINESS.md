# Production readiness - 3 December 2026

Implemented in this pass:
- Public catalog excludes draft/archive products; full admin catalog requires authentication.
- Product cards receive approved review counts and averages.
- Admin order APIs support bounded pagination; reporting/orders/payments load all pages.
- Security response headers, conservative proxy trust and consistent JSON API 404s.
- OTP IP attribution uses Express proxy configuration rather than raw client headers.
- Updated vulnerable runtime/frontend dependencies and aligned rich-text editor packages.
- Removed unsupported free-shipping promises and obsolete default review/inventory wording.
- Updated default policy descriptions to reflect actual COD ordering.
- Disabled purchase buttons during cart mutations; cleaned age-popup render warning.
- server/env supported as a fallback; explicit ENV_FILE selects a file when both exist.

Deployment prerequisites still require the hosting environment:
- Configure production database, strong secrets, HTTPS and exact allowed origins.
- Set TRUST_PROXY_HOPS to the real trusted proxy count (often 1 behind hosting proxy;
  0 for direct connections). Do not accept direct traffic behind a trusted proxy.
- Run migrations, persist uploads outside deployment directories and configure backups.
- Verify SMTP authentication and actual login/order email inbox delivery.
- Replace test admin credentials and confirm owner access before public launch.
- Run desktop/mobile visual and full hosted acceptance tests. No screenshot certification
  is implied by build, lint or API tests.
- Database and uploaded-file backup restore testing, uptime alerts and log retention
  must be configured on hosting; local source cannot prove those services are running.

Tax, shipping and product data are excluded from this pass at the owner's request.
Online payment activation still needs provider/account credentials and end-to-end
provider testing. Keep online payments disabled until those checks pass; COD remains.
The age popup is self-declaration, not identity verification. Existing server age
approval requirements must be configured for regulated-product sales.

Content already saved through the CMS is not overwritten by changed source defaults.
Review published content for stale wording and approve final policies before launch.

No deployment or GitHub push is performed by this hardening pass.

Verification results: 23 backend tests and 22 customer tests passed (45 total).
Both production builds passed. Customer lint is clean; admin retains existing
Fast Refresh/unused component warnings and a large-bundle warning.
Npm dependency updates reported zero known vulnerabilities in all three projects.
SheetJS uses the maintained official 0.20.3 distribution, not the outdated npm
registry release. Hosting must install dependencies from the committed lockfile.
The hosting packager now excludes node_modules and supports Windows ZIP creation.

SMTP check: server reached SMTP but authentication failed with EAUTH. Mailbox
credentials/account permissions need correction; no message was sent by that check.
Prepared deploy/hostinger-laylas-app.zip and verified it excludes local env files,
node_modules and browser profiles. This is a local artifact, not a live deployment.
Official SheetJS installation reference: https://docs.sheetjs.com/docs/getting-started/installation/nodejs/
