# Lumino

Lumino is a guest-checkout decorative lighting storefront. Next.js renders the approved storefront and admin UI. Express owns authentication, product management, site settings, and checkout validation. MongoDB stores the catalog, owner accounts, sessions, and settings.

## Run locally

Use Node.js 24, npm, and MongoDB 8. In PowerShell, use `npm.cmd` if script execution is disabled.

1. Start a local MongoDB server or configure an Atlas connection.
2. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env.local`. Adjust `MONGODB_URI` and `FRONTEND_URL` as needed.
3. In each of the two directories, run `npm ci`. From `backend/`, run `npm run seed` if you want the Starfall Mini development catalog. The seed preserves existing records.
4. In the backend shell, set `ADMIN_NAME` and `ADMIN_EMAIL`. Supply `ADMIN_PASSWORD` through a masked prompt or a secret manager, then run `npm run admin:create`. It creates an owner only if that email does not already exist. Choose at least 12 characters and no more than 72 UTF-8 bytes, then clear the password variable.
5. Run `npm run dev` in both directories. Open [the storefront](http://localhost:3000) or [admin login](http://localhost:3000/admin/login).

If a server-side fetch fails in `lib/api-server.js`, open [the local API health endpoint](http://127.0.0.1:4000/api/v1/health). A connection failure means you should check that Express is running and that `LUMINO_API_URL` points to it. Check the backend startup log for database connection or index failures. The native development example uses `mongodb://127.0.0.1:27017/lumino_phase2_local`, with no database username or password. If an older catalog prevents the slug index from building, use a fresh development database or migrate the older catalog before pointing this app at it.

PowerShell example for a local owner bootstrap:

```powershell
$env:ADMIN_NAME = Read-Host 'Owner name'
$env:ADMIN_EMAIL = Read-Host 'Owner email'
$env:ADMIN_PASSWORD = Read-Host 'Owner password' -MaskInput
try { npm.cmd run admin:create } finally { Remove-Item Env:ADMIN_PASSWORD }
```

## Docker development

From the root, run `docker compose up --build`. Compose starts Next.js, Express, and MongoDB, with separate named volumes for MongoDB and media. It exposes only Next.js on the host loopback address. Frontend and backend source changes reload in development.

- Optional seed: `docker compose exec backend npm run seed`
- Owner bootstrap: set the same three owner environment variables in your shell, then run `docker compose exec -e ADMIN_NAME -e ADMIN_EMAIL -e ADMIN_PASSWORD backend npm run admin:create`. Clear the password variable afterward.
- Set `LUMINO_PORT` to change the host port. Open the exact origin in `FRONTEND_URL`, using `localhost` unless you configured a different origin.
- Set `MONGODB_URI` to use Atlas for application data. The local MongoDB service remains internal to Compose.

## Configuration

| Setting | Purpose |
| --- | --- |
| Backend `MONGODB_URI` | MongoDB connection string. Use a dedicated database and credentials outside development. |
| Backend `FRONTEND_URL` | Exact public storefront origin. Used for CORS and write-origin validation. |
| Backend `SESSION_SECRET` | Private random secret of at least 32 characters. Required in production. A local development instance uses an ephemeral secret if none is supplied. |
| Backend `HOST`, `PORT`, `NODE_ENV`, `TRUST_PROXY` | The API binds to loopback by default. In Docker or on Render, bind to `0.0.0.0`. For production HTTPS termination use `TRUST_PROXY=1` when the platform provides one trusted proxy hop. |
| Backend `MEDIA_DIRECTORY` | Directory for temporary uploads and existing locally stored media. Attach a durable volume and back it up if you use filesystem storage. Images are normalized to WebP. |
| Backend `CLOUDINARY_URL`, `CLOUDINARY_FOLDER` | Optional Cloudinary storage for new media. Add the private URL to `backend/.env` for native development, or inject it into the backend container. The folder defaults to `lumino/products`. |
| Frontend `LUMINO_API_URL` | Express origin, for example `http://127.0.0.1:4000` locally or `http://backend:4000` in Docker. On Vercel use the Render service's HTTPS origin. Set it at frontend build and runtime. |
| `REVALIDATION_SECRET` | Set the same private secret of at least 32 characters in the frontend and backend environments. Express uses it to expire storefront caches after mutations. |
| Backend `FRONTEND_REVALIDATION_URL` | Optional Next.js origin for cache invalidation. It defaults to `FRONTEND_URL`. Compose uses its internal Next.js service address. |

Browser calls use the same-origin `/api/v1` proxy in Next.js, so the admin session cookie belongs to the storefront origin. Production requires HTTPS, a persistent session secret, and a MongoDB database with access control. Use Cloudinary for hosted media or mount durable filesystem storage. Compose in this repository is a local development setup.

### Production on Vercel and Render

1. Create a Render **Web Service** from the repository with Docker. Leave the root directory at the repository root so the build can read shared files from `frontend/lib/`. Set Dockerfile Path to `backend/Dockerfile`, Docker Build Context to the repository root, and Health Check Path to `/api/v1/health`. Use an always-on instance for the storefront. Render's free service can take about a minute to wake, while Lumino's server-side reads have a five-second timeout. [Render web services](https://render.com/docs/web-services), [free instance behavior](https://render.com/docs/free).
2. On Render set `NODE_ENV=production`, `HOST=0.0.0.0`, `TRUST_PROXY=1`, and `FRONTEND_URL` to the exact public storefront HTTPS origin. Use Render's assigned `PORT`. Set `SESSION_SECRET`, the Atlas `MONGODB_URI` for `lumnio_app`, and `CLOUDINARY_URL` as Render secrets. Set `CLOUDINARY_FOLDER=lumino/products` and allowlist the Render service's outbound ranges in Atlas. Use Cloudinary for hosted product media. [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses).
3. In Vercel import the repository with Root Directory `frontend`, the Next.js preset, and Node.js 24. Set `LUMINO_API_URL` to the Render Web Service HTTPS origin, without an API path. The Next.js external rewrite keeps browser API calls and the admin session on the Vercel domain. Keep Atlas and Cloudinary credentials on Render. [Vercel rewrites](https://vercel.com/docs/routing/rewrites).
4. Verify the proxied health endpoint, admin login and logout, product listing, photo and representative video uploads, and the WhatsApp checkout before pointing the live domain at the release. Set `FRONTEND_URL` to the final domain before testing writes on it. Check real catalog content, prices, stock, and checkout number. Use genuine approved reviews for launch.

### Storefront caching

Home, Products, Offers, and published product details are generated with ISR when the API is reachable during the production build. New product slugs generate on their first request. Catalog, product and public settings reads have a one-hour fallback. The cart renders per request for Buy Now links, and Express validates the live catalog at WhatsApp checkout.

Set `REVALIDATION_SECRET` on both Vercel and Render before deploying the change. Use the production storefront origin as the callback destination. Express expires tagged data and shared storefront output after a committed change. If the callback fails, Express logs the failure and returns the saved result. Cached pages have the hourly fallback, and a timed regeneration failure keeps the last successful page.

For a connected local production build, start Express before running `npm run build` in `frontend/`. The frontend Dockerfile accepts the build argument `LUMINO_SKIP_PRERENDER` and defaults it to `1` so CI can build an image with no running API. This mode caches public data at runtime and skips prebuilding the static page shells. Set the argument to `0` when the API is reachable during the image build and configure the API origin for both build and runtime.

## Owner dashboard and checkout

- **Products** manages product details, feature rows, prices, stock, publication, homepage featuring, and media. Save a product first, then upload a main image, up to three secondary images, and an optional MP4 or WebM video. The editor shows **Saving media…** until the server responds. Deletion hides the product immediately and removes its MongoDB record after its stored photos and video are removed. If media cleanup fails, use **Retry deletion** in the product editor.
- For a made-to-order item, enable **Customisable product**, enter a **Base price**, and save. Cards and the product page show **From ₹…**. Customers use **Customise on WhatsApp** to request a quote. Published customisable products can take inquiries at zero stock and are excluded from offers and cart checkout.
- **Store settings**, **Site content**, **Offer banner**, and **WhatsApp ordering** manage the shared theme, per-theme homepage copy, promotion, contact details, and WhatsApp Business number. Enter the number with country code, using digits only.
- Customers browse and check out as guests. Checkout requires a name, contact phone, and delivery address. The note is optional. Valid details show an order preview in a text area. **Continue to WhatsApp** checks current stock and prices and opens Lumino's chat with the order filled in. The customer taps **Send**. Delivery details are used to generate the message.

The guest cart uses local storage to remember quantities. The storefront and dashboard read products, media, and settings from Express. Use the development seed only where its sample catalog is appropriate.

To enable Cloudinary for native development, set `CLOUDINARY_URL` in `backend/.env`, then restart Express. For Compose, inject it from the shell or root `.env`. In **Products → Product media**, selecting a photo shows the full image alongside previews of typical storefront crops. **Save media** uploads to the configured folder. Previously uploaded local files remain available from their original URLs. To move an existing product image to Cloudinary, replace it through the media editor.

## API

Endpoints are under `/api/v1`. Browser mutations include the storefront Origin and the header `X-Lumino-Request: 1`. Management endpoints require the admin session cookie, except login.

| Endpoint | Use |
| --- | --- |
| GET `/health`, `/settings` | Check MongoDB connectivity and read public storefront settings. |
| GET `/products`, `/products/featured`, `/products/:slug` | Browse published products. |
| POST `/checkout/validate` | Validate identifiers, quantities, and expected prices. Returns current lines, totals, and changes or a validated WhatsApp message. |
| POST `/admin/login`, `/admin/logout`; GET `/admin/me` | Manage the owner session. |
| GET/POST `/admin/products`; PUT/DELETE `/admin/products/:id` | Manage the catalog, including unpublished products. |
| PATCH `/admin/products/:id/stock`; PUT `/admin/products/:id/media` | Manage stock and submit media with a multipart manifest. |
| PATCH `/admin/settings` | Update shared storefront settings. |

## Verification and references

- Backend: from `backend/`, run `npm test`. Set `TEST_MONGODB_URI` to enable the integration test, which creates and removes its own named test database.
- Frontend unit tests and build use `npm test`, `npm run lint`, and `npm run build`. Install Chromium with `npx playwright install chromium` and run `npm run test:e2e` with a local MongoDB server running. The browser suite launches Express and Next.js for each theme and uses disposable databases at `TEST_MONGODB_URI` (default `mongodb://127.0.0.1:27017`).
- Set `LUMINO_BROWSER_PRODUCTION=1` before running `npm run test:e2e` to use production builds and verify ISR and cache invalidation.
- Compose: from the root, run `docker compose config --quiet`.
- GitHub Actions runs backend integration tests with disposable MongoDB, frontend lint and unit tests, and both Docker builds on pushes and pull requests to `main`. The workflow builds images without publishing them.
- [Implementation status](PROGRESS.md), [storefront requirements](requirement.md), and [backend requirements](BACKEND_REQUIREMENTS.md).
