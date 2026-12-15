# House of Layla’s Server



Express API and production host for the built customer and admin clients.



## Production Setup



1. Copy `.env.example` to `.env` on the server.

2. Fill real production values. Do not commit `.env`.

3. Install dependencies with `npm ci --omit=dev`.

4. Start with `npm run start:prod`.



The server runs Knex migrations automatically before it starts listening.



## Persistent Uploads



Uploaded product, branding, and brochure files are served from `/uploads`, but

the physical folder is controlled by `UPLOAD_DIR`.



In production, set `UPLOAD_DIR` to a writable folder outside Hostinger's app

deployment folder so pushes/redeploys cannot delete uploaded files.



Example:



```bash

UPLOAD_DIR=/home/your_user/domains/your-domain.com/uploads

```



Use the real Hostinger username, not the placeholder. The key must be exactly

`UPLOAD_DIR` with no backslash.



Create the folder once in Hostinger File Manager, then move any existing files

from the old `server/uploads` folder into the same subfolders:



- `products`

- `branding`

- `brochure`



## Static Clients



The server reads the built React apps directly from the client folders:



- `../client/customer/dist` at `/`

- `../client/admin/dist` at `/admin`



So after frontend changes, just rebuild the clients. Each frontend has a

`postbuild` step that syncs its Vite output into `server/client/<app>/dist`.

No manual copy to `server/public` is needed.



```bash

cd client/admin && npm run build

cd ../customer && npm run build

cd ../../server && npm run start:prod

```



Optional overrides are available with `CLIENT_ROOT`, `ADMIN_DIST_DIR`, and

`CUSTOMER_DIST_DIR`. The server also checks `server/client/*/dist`, which is

used by the Hostinger package. If a client build is not found, the server falls

back to `server/public/admin` and `server/public/customer` for older

deployments.



## Health Checks



- `GET /healthz` for liveness

- `GET /readyz` for readiness

- `GET /api/health` for API health



## Hostinger Without Terminal/NPM



Hostinger can run the app from the root `server.js` file in this folder. The

real application still lives in `src/server.js`.



Prepare the upload package locally from the repo root:



```bash

node scripts/prepare-hostinger-deploy.js

```



This creates:



- `deploy/hostinger-app`

- a package that already includes `node_modules`

- `server/client/*/dist`, `client/*/dist`, and `server/public/*` fallback builds

- a root `server.js` bootstrap in case Hostinger is pointed at the package root



Upload the contents of `deploy/hostinger-app` to the Hostinger hosting path.

Before restarting, confirm these files exist in Hostinger File Manager:



- `server/client/customer/dist/index.html`

- `server/client/admin/dist/index.html`



Recommended Hostinger settings:



- Startup file: `server.js`

- Node.js version: `20` or newer

- Application root: `server`



If `/healthz`, `/`, and `/admin` still return `404`, Hostinger is not routing

the domain to this Node app. In that case, set Application root to the uploaded

package folder and Startup file to `server.js`, then restart the app.



Create `.env` in the Hostinger `server` folder from `server/.env.example` using

Hostinger File Manager or environment variable settings. Keep

`NODE_ENV=production`.



Set `UPLOAD_DIR` to the persistent uploads folder before restarting the app.

If uploads still do not land there, open

`/api/settings/upload-diagnostics` while signed in as admin and check the

`uploadRoot` and `writable` values.



US / USD configuration (24 October 2026)
--------------------------------------
Admin money fields, reports and dates use US formatting; existing numeric product prices are interpreted as USD without an exchange-rate conversion. New order totals use USD and cents. The inherited COD surcharge is removed. Address validation accepts US phone numbers and ZIP/ZIP+4; the existing pincode JSON/database key is retained for API compatibility, with zipCode accepted on input.

Configure store_settings section sales-tax-settings with defaultRate, pricesIncludeTax, taxOnShipping and optional stateRates. Alternatively provide US_SALES_TAX_RATE explicitly. Missing settings block quotes rather than applying the old 18% GST default. This simple rate configuration is not an automatic destination tax service; production tax setup remains required. Set STORE_SUPPORT_PHONE to the real store number for receipts. US contact examples in admin are placeholders, not verified business details.

Migration 20261024000100_us_order_currency_default.js changes only the default currency for future orders. Run npm run migrate before deployment (normal server startup also applies migrations). This change did not apply migrations or rewrite historical orders/settings. Existing Razorpay and Shiprocket integrations are retained; US payment/shipping provider integration and acceptance testing remain pending.


## Cash on delivery

COD checkout is available at `/checkout` for a signed-in customer. Set
`COD_ENABLED=true` and `ONLINE_PAYMENTS_ENABLED=false` (both defaults).
Production mode does not require Razorpay credentials when online payments
are disabled; every `/api/payment` endpoint returns 503 in that mode.
Do not enable online payments until the provider and its UI are ready.

Set an explicit sales-tax configuration via `sales-tax-settings` in store
settings, or `US_SALES_TAX_RATE` if no saved settings exist. For an intentional
zero-tax staging test use `US_SALES_TAX_RATE=0`. Quotes and placement use the
same configuration. Shipping and COD fees are currently zero. The checkout
supports home delivery to validated US addresses; store pickup is disabled.

`POST /api/orders/place-order` requires customer authentication and a body
containing `cartId`, `paymentMethod: "cod"`, `delivery: "home"`,
`shippingAddress`, and `expectedTotal` from the latest quote. Optional fields
are `couponCode` and `giftMessage`. A successful order reserves product and
variant stock, closes the cart, creates a confirmed order with pending COD
payment, and attempts confirmation email delivery. Repeating the request
for the same confirmed cart returns the existing order. Recovery is available
at `GET /api/orders/cart/:cartId`, restricted to the cart's customer.

In admin order details, confirm receipt of cash and click **Mark COD payment
collected**. `POST /api/orders/:id/collect-cod` requires admin authentication
and `{ "confirmed": true }`. It records the collector/time and marks a
confirmed COD order paid without changing stock or fulfillment status.

Checks: `node --test tests/codConfig.test.cjs tests/usLocalization.test.cjs`.
For the database-backed rollback test, set `RUN_SHOPPING_DB_TEST=1` and run
`node --test tests/shopping.integration.cjs` against a configured test DB.
The integration test stubs mail delivery and rolls back its records.
See `../stagready.txt` for hosting and live acceptance checks.


## Newsletter and published articles

Public newsletter forms POST `{ email }` to `/api/newsletter/subscribe`.
Addresses are normalized and saved once, with duplicate/race-safe insertion.
No subscription email or bulk campaign is sent by this endpoint.
Admin Newsletter uses authenticated GET `/api/newsletter/subscribers` with
`q`, `page` and `limit` (maximum 100), plus DELETE `/subscribers/:uuid`.

Admin Blogs stores native PostgreSQL tag arrays (the existing migration sets
that column to text[]); the MySQL adapter serializes arrays for its JSON column.
Draft and archived posts stay private. Published or scheduled posts are public
when their publication date is today or earlier, using the database date.
Published posts without a date receive today's date. Scheduling is date-based.
`/api/blog/public/list` and `/api/blog/public/:slug` enforce the same visibility.
Customers can read full articles at `/blogs/:slug`; the listing remains `/blogs`.

For rollback-only database coverage, set `RUN_SHOPPING_DB_TEST=1` and run
`node --test tests/newsletterBlogs.integration.cjs` against a test database.


## Contact queries: inbox and email

`POST /api/contact` accepts `name`, `email`, `subject`, `message`, `consent: true`,
and an optional UUID `submissionId`. It validates and saves the query first,
then attempts the store email notification. Repeating the same submission ID
and content does not create another record or resend an already-sent email.
Public responses contain an acknowledgment, not query contents.

Set `CONTACT_QUERY_EMAIL` to the store's notification mailbox. It falls back
to `ADMIN_ORDER_EMAIL`, then `EMAIL_USER`. SMTP uses the existing SMTP_HOST,
SMTP_PORT, SMTP_SECURE, EMAIL_USER and EMAIL_PASSWORD configuration. Messages
are sent from the configured mailbox, with the visitor as Reply-To. Only the
store receives this notification; no automatic email goes to the visitor.

Admin > Queries (`/admin/queries`) supports search, pagination, view/unread
state, reply using the owner's mail app, confirmed deletion and retrying failed
notifications. The admin APIs are GET `/api/contact`, GET/DELETE
`/api/contact/:id`, and POST `/api/contact/:id/retry-email`. A failed or skipped
email leaves the message in the database. Stale in-flight notifications can be
retried after 60 seconds. Successful SMTP acceptance is recorded as `sent`;
it does not prove inbox delivery.

Run migrations before deploying the new `contact_queries` table. Existing
server startup also runs them automatically. Tests mock the mailer and roll
back database records: set `RUN_SHOPPING_DB_TEST=1`, then run
`node --test tests/contactQueries.test.cjs`. Real SMTP delivery must be checked
with the configured hosting mailbox.


### COD cancellation

Customers can cancel their own confirmed, unpaid COD orders from Account > Orders > View or the order confirmation page. Admins can cancel from the order detail panel. A reason (3-500 characters) and explicit confirmation are required.

Cancellation is blocked after shipping starts, when courier identifiers exist, or when payment was collected. Shipping errors require store review before cancellation. Paid orders require a separate refund process; automatic refunds are not implemented.

The cancellation transaction locks the order, restores base and variant stock once (unlimited stock remains unlimited), adjusts customer purchase totals, and saves the reason, time, actor type and actor ID. Cancelled orders remain in history and cannot be shipped or collected. Repeating a request returns the existing cancellation without another inventory adjustment. Customers must create a new cart/order to reorder.

POST /api/orders/:id/cancel uses customer authentication and ownership checks. POST /api/orders/:id/admin-cancel requires admin authentication. Both accept {"reason":"Customer requested cancellation"}. The public order response includes can_cancel and cancellation details. Cancellation emails are attempted after commit to the customer and ADMIN_ORDER_EMAIL; SMTP failures do not undo cancellation and real delivery requires configured SMTP. Notifications are best effort rather than a durable email queue.


### Email login verification setup
Set EMAIL_USER to the sender mailbox and EMAIL_APP_PASSWORD to its SMTP app
password in server/.env. EMAIL_PASSWORD is supported as a legacy fallback;
EMAIL_APP_PASSWORD takes priority when nonempty. Restart the server after edits.
The existing request-OTP/verify-OTP flow sends a real email and checks the code
before creating a customer session. If SMTP sending fails it does not report
that an OTP was sent successfully. Run npm run email:check from server to verify
SMTP connectivity/authentication, then request a sign-in code to verify inbox
delivery. No credentials belong in frontend environment files.


## Proxy and environment configuration
TRUST_PROXY_HOPS defaults to 0 (direct connections). Behind the hosting reverse
proxy set the actual trusted hop count, usually 1, and prevent direct public access
to the application port. This controls client-IP rate limiting and secure cookies.
Use ENV_FILE with an absolute path to select server/env explicitly if .env also
exists. Existing process variables take priority; server/env is a fallback only.

Admin order listing supports page and limit (maximum 200); total and totalPages
are returned. Public product listing excludes draft/archive items. Admin clients
use the authenticated /api/product/admin/data endpoint for the complete catalog.
