# Lumino — Phase 2: Backend Development and Integration

## 1. Project context

The owner approved the frontend and authorized Phase 2.

Build the backend, admin dashboard functionality and frontend-backend integration for the existing application.

Before implementation, inspect:

- [requirement.md](requirement.md)
- AGENTS.md
- PROGRESS.md
- Existing frontend directory
- Mock product data
- Frontend data services
- Cart functionality
- Theme configuration
- Product details and checkout flows

Understand the existing frontend data structures before designing database models and API responses.

The approved frontend is the source of truth for UI and functional requirements.

Do not redesign or unnecessarily rewrite the existing frontend.

## 2. Technology stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JavaScript only, no TypeScript
- npm
- Docker and Docker Compose
- Zod or another lightweight request validation library
- bcrypt for password hashing

Create a separate backend/ directory.

Do not implement the main backend using Next.js API routes.

## 3. Backend architecture

Use a clean, modular architecture with separation of responsibilities.

Organize the backend into:

- Configuration
- Models
- Controllers
- Routes
- Services
- Middleware
- Validators
- Utilities

Avoid unnecessary abstraction and overengineering. Lumino is initially a small business with low traffic and a limited product catalog, but the architecture should support future growth.

Use consistent API responses, appropriate HTTP status codes and centralized error handling.

## 4. Database configuration

Use MongoDB with Mongoose.

Support:
- Local MongoDB through Docker Compose.
- MongoDB Atlas through environment configuration.
- Proper connection error handling.
- Graceful application shutdown.
- Timestamps and appropriate indexes.

Create database models based on the actual frontend requirements.

Required models include:

### Product

- Name
- Slug
- Short description
- Detailed description
- Product images
- Original price
- Optional discounted price
- Customisable status, with the original price used as the base price and no offer price
- Stock quantity
- Specifications as editable feature label/value pairs
- Featured status
- Published status
- Created and updated timestamps

Inspect the existing frontend for additional product properties and preserve compatibility.

Validate pricing, stock quantities and required product information.

Use unique product slugs.

Derive fixed-price availability from stock quantity and published status. Published customisable products accept quote inquiries at any stock level.

### Admin

- Name
- Email
- Hashed password
- Role
- Created and updated timestamps

Only authorized owners or administrators should access management functionality.

Customers do not need accounts.

### SiteSettings

- Active website theme
- WhatsApp Business number
- Contact information
- Other configurable website settings required by the existing frontend

Support normal and Christmas themes.

Use a singleton settings document or another simple approach that prevents conflicting website configurations.


## 5. Admin authentication

Implement secure authentication exclusively for the owner/admin.

Requirements:

- Admin login.
- Logout.
- Current authenticated admin endpoint.
- Password hashing with bcrypt.
- Secure HTTP-only cookie-based authentication.
- Appropriate session or token expiration.
- Authentication middleware.
- Authorization middleware.
- Login rate limiting.
- Secure production cookie configuration.
- CSRF protection appropriate to the authentication design.

Prefer a simple server-side session implementation with MongoDB-backed session storage unless the existing architecture requires a different approach.

Do not store authentication tokens in localStorage.

Do not allow public admin registration.

Provide a secure script for creating the initial admin account using environment variables or secure interactive input.

Never hardcode default production credentials.

## Authentication and User Access — Mandatory

Lumino is a guest-based e-commerce storefront. Only the owner/admin requires authentication.

### Customers (Public Users)

- No customer login or registration.
- No customer accounts, profiles or authentication tokens.
- Customers can browse products, view product details, add items to the cart and proceed to checkout without logging in.
- Persist the shopping cart using localStorage.
- Allow customers to complete purchases directly through WhatsApp Business.
- All public storefront pages and necessary public APIs must remain accessible without authentication.

### Admin (Store Owner)

- Only the admin requires login.
- Provide a dedicated login page at `/admin/login`.
- Protect all admin pages and management APIs.
- Use secure HTTP-only cookie-based authentication.
- Hash admin passwords using bcrypt.
- Do not provide public admin registration.
- Create the initial admin using a secure database initialization script.
- Allow the admin to manage products, images, prices, discounts, stock, featured products, and website themes.

Do not create a customer authentication system, customer account collection, registration page or customer login page.

If the existing frontend contains customer login or registration components, remove them without affecting the approved storefront design.

## 6. Public APIs

Implement REST APIs under /api/v1.

Required endpoints:

- GET /api/v1/products
- GET /api/v1/products/featured
- GET /api/v1/products/:slug
- GET /api/v1/settings
- POST /api/v1/checkout/validate
- GET /api/v1/health

Adapt endpoint identifiers and response structures to the existing frontend where necessary.

Public APIs must only expose published products and safe public settings.

Never expose admin credentials or private configuration.

Support pagination and filtering where useful without overengineering the initial MVP.

## 7. Admin APIs and dashboard

Implement protected APIs for:

### Authentication
- Login
- Logout
- Current admin information

### Product management
- List all products, including unpublished products.
- Create products.
- Edit products.
- Delete products.
- Manage images.
- Update price and discount.
- Update stock quantity.
- Set featured products.
- Publish and unpublish products.

### Website settings
- Select normal or Christmas theme.
- Update WhatsApp Business number.
- Manage necessary contact details.


## 8. Product image management

Support multiple images per product.

Use a configurable image storage service, preferably Cloudinary or a suitable object storage provider for production.

Requirements:

- Validate image MIME type, file size and actual file content.
- Restrict uploads to authenticated admins.
- Store image URLs and provider identifiers in MongoDB.
- Support image replacement and deletion.
- Optimize images for web usage.
- Avoid storing large Base64 images or binary image files directly in MongoDB.
- Avoid relying on temporary container storage for production uploads.

Preserve the existing logo and seasonal hero images in the frontend public assets unless dynamic hero management is required by the frontend.

Do not invent cloud storage credentials.

Document any external service setup that requires owner configuration.

## 9. Cart and WhatsApp checkout

Preserve the existing guest cart and localStorage functionality.

Do not introduce customer registration or login.

The cart stored on the frontend is not authoritative for stock availability or pricing.

Before checkout:

1. Send product identifiers and quantities to the backend.
2. Retrieve current product data from MongoDB.
3. Validate published status and availability.
4. Validate requested quantities against available stock.
5. Calculate current prices, discounts and totals on the server.
6. Return validated items, updated pricing and unavailable items.

If any product is unavailable:

- Remove unavailable products from the frontend cart.
- Notify the customer clearly.
- Preserve the remaining available products.
- Allow the customer to continue with the remaining products.
- Prevent checkout if no valid products remain.

If product prices or available quantities have changed, inform the customer and require confirmation before continuing.

Exclude customisable products from cart checkout. Provide a product-specific WhatsApp quote link alongside the base price.

Generate the WhatsApp checkout message using server-validated product information.

Include:

- Product names.
- Selected quantities.
- Unit prices.
- Total amount.
- Customer name, contact phone, and delivery address.
- Optional customer message.

Use the WhatsApp Business number configured in SiteSettings.

Do not implement an online payment gateway at this stage.

Opening a WhatsApp conversation does not constitute a completed order.

Do not automatically deduct stock merely because a customer clicks the WhatsApp checkout button. Stock should be adjusted when the owner confirms a sale.

Stock validation does not reserve inventory.

## 10. Frontend integration

Replace existing mock data services with real backend API calls.

Preserve:

- Existing UI design.
- Normal and Christmas themes.
- Hero artwork.
- Responsive layouts.
- Product cards.
- Cart functionality.
- Navigation.
- Typography, colors and spacing.

Implement appropriate:

- Loading states.
- Empty states.
- Error states.
- API failure handling.
- Admin authentication states.
- Form validation.
- Success and error notifications.

Use Next.js Server Components for public product fetching wherever practical.

Choose caching and revalidation strategies that reflect product and theme updates without serving stale stock information during checkout.

Keep public storefront pages SEO-friendly.

Use Client Components only where interaction requires them.

Centralize API configuration and avoid hardcoded API URLs across components.

Remove production reliance on mock product data after integration.

Keep mock data only for testing or explicit development purposes.

## 11. Security

Implement:

- Helmet security middleware.
- Restricted CORS configuration.
- Request validation.
- Authentication and authorization.
- Login and sensitive endpoint rate limiting.
- CSRF protection.
- MongoDB injection prevention.
- Request body size limits.
- Secure password storage.
- Safe error responses.
- Environment variable validation.

Configure cross-origin cookies correctly if the frontend and backend use different origins.

Never expose stack traces or sensitive database errors in production.

Never commit environment secrets.

Create .env.example files containing placeholders only.

Ensure private credentials are never exposed through NEXT_PUBLIC_ variables.

## 12. Environment configuration

Provide backend environment configuration for:

- PORT
- NODE_ENV
- MONGODB_URI
- FRONTEND_URL
- SESSION_SECRET or JWT_SECRET, depending on the selected authentication implementation
- Image storage credentials
- Other necessary configuration

Provide frontend environment configuration for the backend API URL.

Clearly distinguish between server-side API URLs, Docker internal service addresses and browser-accessible URLs.

Ensure environment files are excluded from Git.

## 13. Docker

Inspect and extend the existing Docker configuration.

Configure services for:

- Frontend
- Backend
- MongoDB

Use:
- Persistent MongoDB volume.
- Docker internal networking.
- Development hot reload.
- Appropriate dependency volumes.
- Health checks where practical.
- Environment-based configuration.
- Production-compatible Dockerfiles.

Ensure the full application can run using:

docker compose up --build

Avoid exposing MongoDB publicly unless explicitly required for local development.

Support using MongoDB Atlas instead of the local MongoDB container.

## 14. Development seed data

Create a seed script using the existing frontend mock catalog.

Preserve Starfall Mini and the existing placeholder product data.

Make seed execution explicit and safe.

Do not automatically overwrite existing database records or run destructive seeding in production.

Provide a separate secure initial admin creation script.

## 15. Testing and verification

Test:

- MongoDB connectivity.
- Product API responses.
- Published and unpublished product behavior.
- Product CRUD operations.
- Admin login and logout.
- Unauthorized access rejection.
- Image upload validation.
- Price and discount validation.
- Stock validation.
- Cart checkout with unavailable items.
- Cart checkout with changed prices.
- WhatsApp message generation.
- Theme switching from the admin dashboard.
- Frontend-backend integration.
- Responsive admin interface.
- Docker services.
- Frontend lint and production build.

Do not claim tests have passed unless they were actually executed.

Fix discovered errors before completion.

## 16. Documentation and agent workflow

Read AGENTS.md and PROGRESS.md before starting.

Update these files after major implementation milestones.

Update README.md with:

- Project architecture.
- Local development instructions.
- Docker commands.
- MongoDB configuration.
- Environment variable configuration.
- Initial admin creation instructions.
- Database seeding instructions.
- API endpoint documentation.
- Image storage setup.
- WhatsApp configuration.
- Production deployment requirements.

Work autonomously within the workspace.

Avoid repeatedly reading the large original HTML bundle unless necessary.

Inspect only relevant files for each task.

Do not recreate working frontend components.

Avoid unnecessary dependencies, excessive explanations and repeated analysis.

## 17. Completion requirements

Complete the backend and frontend-backend integration.

At completion, provide a concise report containing:

- Implemented features.
- Database models.
- API endpoints.
- Admin dashboard functionality.
- Files created and modified.
- Testing and build results.
- Local run instructions.
- Required environment configuration.
- Remaining limitations or external service configuration.

Do not deploy the application or create paid external services without my explicit approval.
