# Lumino website requirements

Maintain the approved storefront for Lumino, a Kerala-based decorative lighting business. See [README.md](README.md) for setup and [PROGRESS.md](PROGRESS.md) for implementation status.

## 1. Reference files

Use these references when changing the visual design:

- `references/Lumino-design.html` — primary UI design reference.
- `references/IMAGES/logo.png` — original Lumino logo.
- `references/IMAGES/hero/hero-default.png` — Normal theme hero source.
- `references/IMAGES/hero/hero-christmas.png` — Christmas theme hero source.
- `references/alternates/` — alternate artwork retained for design reference.

Use the supplied HTML as the design baseline and follow the current storefront requirements below.

Preserve its layout, colors, typography, spacing, page sections, navigation, product cards, buttons and overall visual appearance.

Implement the design with reusable Next.js components.

## 2. Technology stack

Frontend:
- Next.js with App Router.
- JavaScript, not TypeScript.
- Tailwind CSS.
- Lucide React icons where required.
- React Context for cart state.

Development:
- Docker.
- Docker Compose.
- npm.
- Git.

Keep the Next.js app in `frontend/` and Express in `backend/`. See [BACKEND_REQUIREMENTS.md](BACKEND_REQUIREMENTS.md) for the backend scope.

## 3. Development phases — mandatory

Phase 1: Storefront design and initial admin prototype.

Phase 2: Backend development and admin functionality.

Phase 3: Frontend-backend integration, security and final testing.

The owner approved Phase 1 and authorized Phase 2. Ask for explicit authorization before deploying.

## 4. Frontend requirements

Maintain the public pages and sections:

- Home page.
- Products listing page.
- Individual product details page.
- Offers page.
- Shopping cart page.
- Contact sections on Home and Products.
- A review section with clearly labeled illustrative content until genuine reviews are available, presented as a swipeable, keyboard-accessible carousel on phones and a grid on wider screens.

Use reusable components for the navbar, hero section, product cards, buttons, footer, quantity controls and cart.

Blend the navbar into the homepage hero initially and keep it visible when customers scroll.

Keep the original visual design as closely as possible.

## 5. Website themes

Implement two themes:

### Normal theme
Use the cream and burgundy palette of the current Normal theme.

Use `frontend/public/images/hero/hero-default.webp` as the hero image.

### Christmas theme
Use the forest-green, warm-gold and festive color palette from the Christmas design in the HTML reference.

Use `frontend/public/images/hero/hero-christmas.webp` as the hero image.

Requirements:
- Use the theme palettes from the current storefront as documented in AGENTS.md.
- Use centralized CSS variables and theme configuration.
- Reuse the same pages and components for both themes.
- Do not duplicate the entire website for each theme.
- Allow easy theme selection through a configuration file during frontend development.
- Prepare theme management for the future admin dashboard.

## 6. Hero section and images

Use the supplied hero images instead of unrelated stock images.

Keep the headline, caption, logo and CTA buttons as real HTML elements.

On desktop, position text on the left and the decorative lights image content on the right.

On phones and tablets, blend the hero artwork behind the copy while keeping text and actions readable.

Serve optimized assets from frontend/public/images/. Keep original and alternate artwork under references/.

Optimize large PNG images to WebP where appropriate. Preserve image quality and logo transparency.

Do not modify the original reference files.

## 7. Products and mock data

Lumino initially has three products.

The first product is Starfall Mini. Use supplied product information and images where available. Use clearly identified mock data for the other two products until real details are provided.

Prepare a centralized product data structure containing:

- Product ID.
- Slug.
- Name.
- Description.
- Images.
- Original price.
- Optional discounted price.
- Available stock quantity.
- Specifications.
- Featured status.
- Published status.

Keep product data access separate from UI components so it can later be replaced with backend API calls.

Do not hardcode product details separately across multiple components.

The owner dashboard can create products and edit names, descriptions, prices, stock, and feature label/value pairs. Features can be added and removed dynamically. Media can be uploaded after creation. Show published products in the public catalog and checkout. Keep product identities stable when editors update details.

## 8. Cart and purchase functionality

Customers must be able to browse products without registration or login.

Implement:
- Add to cart.
- Remove from cart.
- Increase and decrease quantity.
- Cart item count.
- Subtotal calculation.
- Cart persistence using localStorage.
- Empty cart state.
- Out-of-stock state.
- Buy now functionality.
- WhatsApp checkout preparation.

The customer completes purchases through Lumino's WhatsApp Business chat.

Prepare a WhatsApp message containing selected product names, quantities and prices.

Keep the WhatsApp Business number configurable. Do not invent a real phone number.

Validate checkout stock and pricing against MongoDB. Require customer confirmation after a change.

Show the base price of a customisable product as **From ₹…** on cards and product details. Explain on the detail page that the final price depends on the options, and use **Customise on WhatsApp** to request a quote.

If a cart item becomes unavailable, remove that item, notify the customer and allow checkout with the remaining available products.

Require name, contact phone, and delivery address. The order note is optional. Show the message in a text area and open the prefilled chat after validation. The customer taps **Send** in WhatsApp.

## 9. Performance and SEO

The website should work smoothly on low-end Android phones and slow internet connections.

- Use Server Components by default.
- Use Client Components only when interaction requires them.
- Minimize client-side JavaScript.
- Use Next.js image optimization where appropriate.
- Prioritize the main hero image.
- Lazy-load below-the-fold images.
- Optimize fonts and assets.
- Avoid unnecessary animation libraries.
- Use semantic HTML.
- Add SEO metadata.
- Ensure accessibility and responsive layouts.
- Prevent horizontal overflow.
- Avoid unnecessary dependencies and overengineering.

## 10. Backend requirements

See [BACKEND_REQUIREMENTS.md](BACKEND_REQUIREMENTS.md) for the approved Phase 2 scope.

## 11. Docker configuration

Maintain Dockerfiles and Compose for Next.js, Express, and MongoDB. Keep MongoDB on the internal network and persist database and uploaded media volumes.

## 12. Agent workflow and project documentation

Maintain the following project files:

- `AGENTS.md`: permanent project instructions, coding conventions, architecture and development phase restrictions.
- `PROGRESS.md`: completed tasks, pending tasks, important decisions and current development phase.
- `README.md`: project overview and local setup instructions.
- `.gitignore`: exclude dependencies, generated files, environment secrets and temporary files.

Follow these rules:
- Inspect existing files before modifying them.
- Preserve the original reference files.
- Make reusable and maintainable components.
- Avoid unnecessary file duplication.
- Never hardcode secrets.
- Use sensible defaults for routine technical decisions.
- Ask questions only when important business or design decisions cannot be inferred.
- Keep explanations and progress summaries concise.
- Update PROGRESS.md after major milestones.

## 13. Testing and approval

When verifying the storefront:

- Run the frontend locally.
- Verify all public pages.
- Compare the UI with the supplied HTML and screenshots using browser tools if available.
- Test desktop, tablet and mobile responsiveness.
- Test both normal and Christmas themes.
- Test product navigation.
- Test cart persistence and quantity management.
- Test server-side stock and price validation.
- Verify WhatsApp message generation.
- Run lint and production build checks.
- Fix discovered errors.
- Document any remaining limitations.

At the end of implementation, record:

1. Summary of implemented features.
2. Project structure.
3. Instructions to run the frontend.
4. Testing and build results.
5. Remaining limitations and required approvals.

