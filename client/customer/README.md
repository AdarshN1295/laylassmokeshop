# Layla's customer storefront

Run the backend with `npm run dev` in `server`, the admin with `npm run dev` in `client/admin`, and this storefront with `npm run dev` in `client/customer`.

Default ports: backend 5000, admin 5174, customer 5173. Customer Vite proxies `/api` and `/uploads` to the backend. A configured database and applied server migrations are required.

Add or edit a product in the admin Products tab, upload its images, and save with status **active**. Refresh `/collections` or the home page to see it. Draft and archived products are omitted. Product detail URLs use `/product/:handle` with a product ID fallback; admin preview links use the same route.

The catalog maps title, tagline, description, vendor, selling price, compare price, quantity, images, benefits, and how-to-use steps from the backend. Collections use the first tag as category and the second tag as product type (falling back to the first). Out-of-stock active products remain visible. No ratings are fabricated.

Set `VITE_API_URL` only when the API is hosted separately. Absolute API URLs also resolve root-relative uploaded images against the API host. Configure backend CORS for the storefront origin.

Run `npm run build` and `npm run lint` to validate. Rebuild both clients and synchronize the deployment builds with `node scripts/sync-client-build.js customer` and `node scripts/sync-client-build.js admin` from the repository root before using Express-hosted builds.

See `../../PROJECT_REVIEW.txt` for outstanding work. Cart, wishlist, and checkout currently remain previews.


Email OTP customer accounts
--------------------------
Visit /login, enter an email, then enter the four-digit code. Successful verification opens /account. New email addresses create a customer automatically. Account requires a session and restores it from an HTTP-only refresh cookie on reload; expired access tokens refresh before retrying authenticated requests. Access tokens remain in memory.

The existing account design now loads actual customer orders and saved addresses, saves the customer name and marketing preference, and signs out. The verified email is read-only; changing it requires a separate verification flow. Order notifications are informational rather than a saved preference. Address editing and saved payment methods are outside this login change.

Configure EMAIL_USER and EMAIL_PASSWORD on the backend (plus SMTP_HOST, SMTP_PORT and SMTP_SECURE when required). Keep JWT_SECRET stable and configure production HTTPS/CORS for cookie requests. No SMTP values belong in frontend environment variables. SMTP connectivity verification timed out during implementation; actual inbox delivery still needs a live acceptance check.

Run npm test here for mocked session/API tests. Run node --test server/tests/customerOtp.test.cjs from the project root for OTP expiry, incorrect-code and concurrent-consumption tests. These tests do not send emails or modify database records.


Shared shopping lists
---------------------
Home, Collections, Product, Cart, Wishlist, the shared header and the customer account use one backend-backed shopping store. Guests retain opaque list IDs in localStorage. After login, guest selections merge into the account lists; account IDs are not stored as guest IDs. Logout clears account shopping state from the page. Account lists require a valid owner access token; guest UUIDs continue to act as anonymous capabilities and should never be shared publicly.

Cart supports quantity edits, removal/undo, database prices and uploaded images. Wishlist supports save/remove/undo and adding available products to cart. Cart operations validate active products, availability, variants and base product stock. Cart additions do not reserve inventory; checkout concurrency/reservation work remains separate. Account Dashboard shows list counts and links. Existing checkout buttons remain unfinished.

npm test includes mocked persistence/queue/claim/logout tests. For the opt-in PostgreSQL API acceptance test, set RUN_SHOPPING_DB_TEST=1 and run node --test server/tests/shopping.integration.cjs from the project root. It exercises guest writes, stock rejection, account claim, owner isolation and removal using real database SQL inside an outer rollback transaction. No test records remain after completion. This test does not launch normal server startup or run migrations.


US address book
---------------
Account > Addresses supports add/edit/remove/default selection, optional unit and label, state/territory/military-region dropdowns, ZIP and ZIP+4, and formatted US phone numbers. Server normalizes state names to codes and phones to +1 format. The response exposes zipCode while retaining pincode for existing API consumers. The ZIP database column is widened to ten characters by migration 20261024000200_us_customer_addresses.js, applied locally during implementation. Existing addresses are not rewritten. This validates format, not carrier deliverability; carrier address verification remains a separate integration.


Checkout flow (preview payment)
------------------------------
Cart checkout and Product Buy Now open /checkout, preserving delivery/pickup selection through sign-in. Delivery accepts a saved/new US address, optional address saving, coupons and an order note. Continue to payment opens /checkout/payment with a provider placeholder. No card fields, payment or order creation are presented as live. Tax and shipping in this UI are explicitly marked temporary $0 estimates, as requested; replace the preview tax override and provider placeholder for production.

Product pickup requires a successful ZIP check before Buy Now is enabled. Configure PICKUP_ZIP_CODES as comma-separated ZIPs; while unset the endpoint explicitly reports a demo using 43215. Editing the ZIP invalidates success. The quote endpoint rechecks pickup eligibility. The temporary ZIP is not a verified store service area.

Backend COD placement remains available for future integration and is covered by the rollback integration test: account/cart ownership, locked cart and retry idempotency, actual configured taxes, changed-total rejection, atomic stock decrement including unlimited stock, and private confirmation lookup. The current payment-preview UI does not invoke it. OrderConfirmation is available at /orders/:orderNumber for actual account orders. Real payment-provider integration, production tax/shipping rules and browser acceptance remain required.


Shared visual layout and policy drafts
--------------------------------------
All storefront routes now share StoreHeader's announcement bar and the single App-level StoreFooter. Page-specific footers/announcement bars were removed, including misleading unconfigured free-shipping advertising. The transparent home hero header and existing page artwork remain.

Five policy drafts are supplied as frontend/admin defaults without overwriting database content. Saved admin content takes precedence; hidden policies remain hidden. Drafts carry a visible review label. In Admin > Website > Policies, edit all text, review business details, select the approval checkbox and save to remove the draft marker. Approval is an editorial flag, not a publishing permission gate. Shipping/returns rules, contact details, privacy disclosures and provider specifics must be finalized for actual business operations. Drafts reference FDA Tobacco 21 and the FTC online-order shipping rule. They do not enable age verification or payment processing.


Content and navigation cleanup
------------------------------
Product flavor labels now use the catalog tagline; fictional bundle offers and static related-product star ratings are removed. Product cards use actual availability, cents formatting and prevent adding sold-out items. Homepage sample customer testimonials were removed. Shopping/story/category CTAs now target real pages and category filters; collections accepts ?search= from search forms. Route changes reset scroll position.

Home, About and Contact share storeDetails.js. Its default address reuses the existing homepage address; verify it before release. Set VITE_STORE_ADDRESS, VITE_STORE_PHONE, VITE_STORE_EMAIL and VITE_STORE_HOURS to approved business details. Fake phone/email/hours were removed rather than replaced with invented details. Checkout preview/pickup labels remain intentionally visible until real configuration and payment integration are supplied.


Accessibility and mobile pass (25 October 2026)
---------------------------------------------
Added a keyboard skip link, shared focus-visible styles, reduced-motion handling, forced-colors heading support, form busy indicators, bounded mobile menu/dialog scrolling, larger touch controls and 16px mobile inputs. Narrow-screen header spacing and logo sizing were reduced to fit account/cart/wishlist/search/menu actions. Home hero overlapping margins were corrected. Redundant nested main landmarks were removed.

Validation: production build and existing tests pass. A local Chrome automation attempt did not complete; no rendered viewport audit, screen-reader audit or WCAG conformance claim is made. Manually check 320/360/390/768px widths, browser zoom, Tab/Shift+Tab, Escape/focus return on menus and dialogs, OTP paste, form error announcements, cart quantity controls and checkout forms before release.
