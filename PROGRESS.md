# Lumino development progress

## Current phase

The owner approved the Phase 1 storefront. Phase 2 implements the Express and MongoDB backend and connects it to the approved Next.js UI.

## Storefront

- Home, Products, Product Details, Offers, and Cart use a shared Next.js storefront. Contact sits on Home and Products. The storefront shows published products and offers with an active discounted product.
- Normal and Christmas share the same components. Both use optimized, full-width WebP hero artwork from the supplied PNGs. On phones the artwork fades in behind the caption and buttons, and on tablets the copy and artwork share the same backdrop.
- The Christmas hero offers higher-quality WebP versions at three widths with a JPEG fallback. Its image hints account for the larger area drawn by the cover crop on narrow screens, and the Christmas-only fade keeps more of the product artwork visible.
- Christmas adds white snow along the storefront edges and through the green navigation, headings, and footer on interior pages. The home hero adds white snowflakes across its width, a curved string of twinkling bulbs, gold sparkles, and an occasional shooting star. Its centered snowflake button appears only on Home and controls motion across the storefront for the current tab. Effects respect reduced motion and pause when the page or animated section is out of view.
- Christmas effects were verified in production-mode Chrome with local MongoDB. The targeted browser checks covered motion preferences, both themes at 320, 390, 768, and 1280 px, and cached catalog access during an API outage.
- The Offers page lists products with an active offer price. The shared banner can link to all offers or one promoted product. It is gold in Normal and red in Christmas.
- Product details show editable feature pairs with values aligned at the top and labels at the bottom. The gallery has thumbnail navigation, an enlarged image view, and videos that keep their original proportions with dark bars where needed. Product images fill their frames, with the full image visible in the enlarged view. The persistent cart supports quantity edits, stock limits, removal, subtotals, and direct Buy Now checkout.
- WhatsApp checkout combines the configured introductory and closing text with products, quantities, prices, subtotal, and any customer delivery details. The contact banner exposes both Instagram and WhatsApp. The WhatsApp button uses a gold fill and dark text and opens the draft panel when no business number is configured.
- The navbar stays visible during scroll across storefront pages. The phone header uses a keyboard-accessible menu with reduced-motion support and a cart icon with the item count. Phone and tablet layouts use smaller headings and tighter hero spacing. Product card images fill their frames.
- Restored the three previous illustrative reviews in a swipeable mobile carousel and a desktop grid. The home navbar blends into the hero before scrolling.
- Fine-pointer hover states use color, borders, and shadows while keeping buttons and cards in place. Hover transitions respect reduced-motion preferences.

## Phase 2 backend and owner dashboard

- MongoDB persists products, owner accounts, sessions, and site settings. The admin uses bcrypt passwords and HTTP-only sessions. Unsafe API requests require the configured origin and a storefront request header.
- Owners can create and delete products, edit prices and feature rows, set stock, control publication and featuring, and manage media. The media editor compares the selected full photo with typical storefront crops and shows a pending status during upload. Deletion hides the product before removing its Cloudinary or local media, and the admin can retry cleanup before the MongoDB record is removed. Images are normalized to WebP, and MongoDB stores media metadata.
- The dashboard manages the shared theme, per-theme copy, offer banner, WhatsApp ordering, and contact details.
- The owner can enable custom pricing per product and enter a base price. The storefront displays a starting price and opens a product-specific WhatsApp quote, and the API excludes those products from cart checkout.
- The storefront fetches published products and settings from Express. Checkout requires a name, contact phone, and delivery address, validates current stock and prices, and asks for confirmation after changes. The note is optional. The checkout shows the draft in a text area and opens the prefilled WhatsApp chat after server validation. Customers tap **Send** in WhatsApp.
- The former purchase-request API and dashboard were removed. Any historical documents in Atlas were preserved.
- Only cart quantities use local storage. The browser tests use Express and disposable MongoDB databases for catalog, settings, media, and checkout.

## Production caching

- Home, Products, Offers, and product detail pages use one-hour ISR on connected production builds. The homepage and offer banner reuse the shared catalog instead of fetching the same products again. New product slugs generate on request.
- Express sends authenticated invalidations after committed product or settings changes. Next.js immediately expires the matching data tag and shared rendered pages. The cart route renders on demand, checkout uses live stock and prices, and the owner dashboard reads private data without shared caching.

## Verification

- All 22 production browser checks passed across both themes. Checks covered ISR hits, immediate cache updates, admin preview, theme changes, cart and checkout, SEO titles, and responsive behavior. In a separate outage check, an aged catalog page remained available after regeneration received HTTP 503 from the API. Before-and-after screenshots matched at 390 and 1280 px for Home and a product detail page.
- Local production median response times over seven warm requests improved from 13.4 to 4.7 ms for Home, 11.8 to 3.4 ms for Products, 11.9 to 3.0 ms for product details, 9.8 to 2.9 ms for Offers, and 9.8 to 7.1 ms for Cart. The four ISR routes returned cache hits, and Cart rendered on demand.
- Custom pricing passed six targeted browser checks across both themes, including the owner toggle, starting prices, quote links, and fixed-price checkout. MongoDB integration tests verified that customisable items cannot be purchased at their starting price.
- All 16 browser cases passed in both themes, covering the navbar before and after scroll, the mobile review carousel, required checkout fields, the order text, and the prefilled WhatsApp link. Lint, unit tests, the production build, and Compose configuration validation passed.
- The backend API tests passed against a local MongoDB instance, covering login, logout, unauthorized access, production cookie flags, CSRF, catalog CRUD, media validation, theme settings, changed prices and quantities, WhatsApp message generation.
- A live browser test verified the integrated Next.js admin and guest checkout at 390 px, including login, product creation, media upload and display, changed-price confirmation, theme changes visible to guests, and logout.
- The Atlas-backed mobile storefront showed the configured WhatsApp link, hid unpublished products, returned HTTP 404 for missing products, and redirected guests from the owner dashboard. Real Cloudinary image and video uploads and delivery passed using two disposable fixtures, which were deleted after verification.
- The isolated Docker Compose stack reached healthy status. The production frontend image built and served the storefront through the containerized API and MongoDB, with admin protection verified. The Windows bind-mounted development frontend timed out during its first page compile.
- The local storefront and API health check passed with the configured Atlas database `lumnio_app`. The isolated development database and the older catalog remain available for development and migration.

## Pending inputs

- WhatsApp is configured as +91 80785 29096 in Atlas `lumnio_app` and was verified on the storefront. The owner account was created in Atlas. Publish the real catalog with confirmed prices, stock, and original media before opening the storefront to customers.
- Confirm the live offer copy and add genuine reviews when they are available. Development seed products are inserted as drafts.
- The Vercel and Render rollout still needs the intended HTTPS origin, a private session secret, MongoDB credentials, and durable storage for media. Deployment requires explicit owner authorization.
