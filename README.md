# TicTech — Bangladesh Electronics E-Commerce Platform

Full-stack Amazon-style electronics e-commerce web application targeted at Bangladesh, built as a monorepo with `/client` and `/server`.

## Tech Stack

- **Frontend (`/client`)**: React (Vite), Tailwind CSS (flat 2D mobile-first UI), React Router, Axios, Zustand, `react-hot-toast`, `react-icons`
- **Backend (`/server`)**: Node.js, Express (ES modules, async/await), `helmet`, `morgan`, `cors`, `express-rate-limit`, `nodemon`
- **Database**: MySQL via XAMPP (`localhost:3306`, user `root`, empty password) using `mysql2` connection pool
- **Security & Validation**: `zod` input validation, `bcrypt` password hashing, `jsonwebtoken` (JWT), `dotenv`

## Project Structure

```text
ticktack/
├── client/                 # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── pages/          # Route pages
│   │   ├── services/       # API request helpers (Axios instance + auth)
│   │   ├── store/          # Zustand state stores (auth, cart, wishlist)
│   │   ├── utils/          # Currency formatting (BDT ৳) & helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                 # Node.js + Express backend
│   ├── database/           # MySQL schema, migration, and seed scripts
│   ├── src/
│   │   ├── config/         # Environment & MySQL connection pool
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, Zod validation, rate limiting, error handling
│   │   ├── models/         # MySQL data access layer
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # External/mock service integrations (SMS, etc.)
│   │   ├── utils/          # BDT currency & shared utilities
│   │   ├── validators/     # Zod request validation schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── .env
│   └── package.json
├── package.json            # Monorepo helper scripts
└── README.md
```

## Stage 1 & 2 Setup Steps (Skeleton + Server Core)

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **XAMPP** with **MySQL** running on port `3306`

### 2. Database Setup (XAMPP MySQL)
1. Open XAMPP Control Panel and start **MySQL** (port `3306`).
2. Run the database migration and seed scripts from `/server` (the migration script automatically creates `electro_bd` if it does not exist):
   ```bash
   cd server
   npm run db:migrate
   npm run db:seed
   ```
   - Seeded admin account: `admin@electro.com` / `Admin@123`
   - Seeded data: 8 categories, 10 brands, 40 electronics products with specs, and 43 Bangladesh division/district/upazila locations.

### 3. Backend Setup (`/server`)
1. Review `server/.env` (created from `server/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=electro_bd
   JWT_SECRET=tictech_dev_jwt_secret_change_in_prod
   JWT_EXPIRES_IN=7d
   ```
2. Install dependencies:
   ```bash
   cd server
   npm install
   ```
3. Start the backend server (with `nodemon` auto-reload):
   ```bash
   npm run dev
   ```
   Or for production:
   ```bash
   npm start
   ```
   Verify health endpoint: `GET http://localhost:5000/api/health` (returns HTTP `200` with `database: "connected"` once `electro_bd` exists, or `503` if unreachable/missing).

### 4. Auth & Phone OTP Endpoints (Stage 4)
- `POST /api/auth/register` — Register customer (`name`, `email`, `phone` in `01XXXXXXXXX`, `password`); sets `httpOnly` `token` cookie and returns JWT.
- `POST /api/auth/login` — Login with `identifier` (email or `01XXXXXXXXX` phone) + `password`.
- `POST /api/auth/logout` — Clears `token` cookie.
- `GET /api/auth/me` — Returns current authenticated user (`authRequired`: cookie or `Bearer` token).
- `PUT /api/auth/profile` — Update `name` / `phone` (`authRequired`).
- `PUT /api/auth/change-password` — Change password (`authRequired`).
- `POST /api/auth/forgot-password` — Sends a 6-digit reset OTP via mock SMS (`console.log`).
- `POST /api/auth/reset-password` — Resets password using `phone`, `otp`, and `newPassword`.
- `POST /api/auth/otp/send` & `POST /api/auth/otp/verify` — Phone verification OTP flow (logs `[MOCK SMS]` OTP to server console).

### 5. Public Storefront & Review Endpoints (Stage 5)
- `GET /api/products` — Paginated catalog with `search`/`q`, `category`, `brand`, `minPrice`/`maxPrice`, `rating`, `inStock`, `discount`, and `sort` (`newest`, `price_asc`, `price_desc`, `popularity`, `rating`).
- `GET /api/products/:slug` — Product detail with `images`, `specs`, `variants`, `reviewsSummary`, and `relatedProducts`.
- `GET /api/categories` — Nested category tree with product counts.
- `GET /api/brands` — Active brands with product counts.
- `GET /api/search/suggestions?q=` — Autocomplete suggestions for products, categories, and brands.
- `GET /api/home` — Featured products, deals of the day, new arrivals, active banners, and best sellers per category.
- `GET /api/products/:slug/reviews` & `POST /api/products/:slug/reviews` — List and submit reviews (authenticated users, one review per product).
- Importable API collection: `server/docs/tictech.postman_collection.json` (Postman v2.1 / Thunder Client).

### 4. Frontend Setup (`/client`)
1. Install dependencies:
   ```bash
   cd client
   npm install
   ```
2. Start the Vite dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

### 6. Frontend Core & Layout (Stage 6)
- Flat 2D theme configured in `client/tailwind.config.js` (`navy: #131921`, `navy-light: #232F3E`, `accent: #FF9900`, `canvas: #F3F4F6`, `surface: #FFFFFF`).
- Responsive Amazon/Daraz-style shell: Header with category-scoped search + autocomplete, secondary category nav bar, mobile hamburger drawer, sticky mobile bottom navigation (`Home`, `Categories`, `Cart`, `Account`), and Footer.
- Auth modal (`AuthModal.jsx`) for Sign In (email or `01XXXXXXXXX` BD phone) and Registration, backed by Zustand (`authStore.js`) and Axios (`axios.js` with `withCredentials: true` + Bearer token interceptor), plus `ProtectedRoute` and `AdminRoute`.

### 7. Main Shop Index & Product Details (Stage 7)
- **Index Page (`/`)**: Hero slider, category icon strip, conditional Deals of the Day & New Arrivals rows (hidden when filters/search are active), sticky desktop filter sidebar + mobile bottom filter drawer (category tree, brand checkboxes, BDT price range + slider, rating, in-stock, discount, warranty), URL-synced query params, active filter chips, grid/list toggle, skeleton loaders, empty state, and pagination.
- **Product Details Page (`/product/:slug`)**: Image gallery with zoom, BDT price + discount, variant selector, stock & warranty badges, Add to Cart + Buy Now, Bangladesh delivery rates, technical specs table, customer reviews with 5→1 rating breakdown + review form, and related products.

### 8. Cart, Mini-Cart Drawer, Coupon & Wishlist (Stage 8)
- **Backend APIs**:
  - `/api/cart` (`GET`, `POST /items`, `PUT /items/:itemId`, `DELETE /items/:itemId`, `DELETE /`, `POST /merge`) with server-side stock validation.
  - `/api/coupons/validate` (`POST`) — seeded sample coupon: `TICTECH10` (10% off, max ৳2,000, min order ৳5,000).
  - `/api/wishlist` (`GET`, `POST /toggle`, `DELETE /:productId`).
- **Frontend**:
  - Slide-in right **Mini Cart Drawer** (`CartDrawer.jsx`) triggered on Add to Cart, plus **Mini-Cart Dropdown** in `Header.jsx`.
  - Hybrid persistence: `localStorage` for guests, MySQL DB for logged-in users, with automatic guest-cart merge on login.
  - Full **Cart Page (`/cart`)** with quantity controls, stock validation, coupon input, and BDT order summary, plus **Wishlist Page (`/wishlist`)**.

### 9. Checkout, Bangladesh Locations & Order Confirmation (Stage 9)
- **Database & Settings**: Added `settings` table (`delivery_fee_inside_dhaka = 60`, `delivery_fee_outside_dhaka = 120`) in `schema.sql` and `seed.js`.
- **Backend APIs**:
  - `GET /api/locations` — Returns `bd_locations` (Division → District → Upazila) and configurable delivery fees.
  - `/api/addresses` (`GET`, `POST`, `DELETE`) — Saved shipping addresses with `01XXXXXXXXX` BD phone validation.
  - `/api/orders` (`POST`, `GET`, `GET /:orderNumber`) — Transactional order creation (`SELECT ... FOR UPDATE` stock check, stock decrement, coupon application, order number `ORD-YYYYMMDD-XXXX`, cart clear) + mock SMS/Email confirmation logging.
- **Frontend**:
  - **Checkout Page (`/checkout`)**: Saved address selector + cascading `Division → District → Upazila` form, live Dhaka (`৳60`) vs Outside Dhaka (`৳120`) delivery fee, Cash on Delivery (COD), coupon apply, and order summary.
  - **Order Success Page (`/order-success/:orderNumber`)**: Confirmation view with order number, shipping snapshot, and itemized BDT breakdown.

### 10. SSLCommerz Payment Gateway (Sandbox + Go-Live Guide)
- **Backend (`/api/payment/sslcommerz`)**:
  - `POST /api/payment/sslcommerz/init` — Initiates an SSLCommerz session for a pending order and returns `gatewayUrl`.
  - `POST /api/payment/sslcommerz/success` — Validates `val_id` against SSLCommerz's `validationserverAPI.php` (never trusts callback payload alone), verifies amount, marks order `paid` + `confirmed`, logs order confirmation, and redirects to `/order-success/:orderNumber`.
  - `POST /api/payment/sslcommerz/fail` & `/cancel` — Marks `payment_status = 'failed'` and redirects to `/payment-failed/:orderNumber` where the user can retry payment.
  - `POST /api/payment/sslcommerz/ipn` — Server-to-server IPN listener with `validationserverAPI.php` verification.
- **How to Create an SSLCommerz Sandbox Account**:
  1. Register at [https://developer.sslcommerz.com/registration/](https://developer.sslcommerz.com/registration/).
  2. Verify your email; SSLCommerz will email your **Sandbox Store ID** and **Store Password** (plus Sandbox Merchant Panel login).
  3. Put them in `server/.env`:
     ```env
     SSLCOMMERZ_STORE_ID=your_sandbox_store_id
     SSLCOMMERZ_STORE_PASSWORD=your_sandbox_store_password
     SSLCOMMERZ_IS_LIVE=false
     SERVER_URL=http://localhost:5000
     ```
  4. Use the test bKash/Nagad/Card buttons on the SSLCommerz Sandbox checkout page to simulate `Success`, `Failed`, or `Cancelled` transactions.
- **What Changes When Going Live**:
  1. Apply for a live SSLCommerz merchant account with your Bangladesh Trade License, NID, and bank details.
  2. Replace `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD` with your live credentials and set `SSLCOMMERZ_IS_LIVE=true` (switches API base from `sandbox.sslcommerz.com` to `securepay.sslcommerz.com`).
  3. Set `SERVER_URL` and `CLIENT_URL` to your production **HTTPS** domains, and register `https://your-api-domain.com/api/payment/sslcommerz/ipn` as your IPN URL in the SSLCommerz Merchant Panel.

### 11. My Account & Order Management (Stage 11)
- **Backend APIs**:
  - `PUT /api/addresses/:id` & `PATCH /api/addresses/:id/default` — Edit saved addresses and set default delivery address.
  - `GET /api/orders/:orderNumber/invoice` — Streams a PDF invoice generated with `pdfkit`.
  - `POST /api/orders/:orderNumber/cancel` — Cancels `pending`/`confirmed` orders in a DB transaction and restores product/variant stock.
  - `POST /api/orders/:orderNumber/reorder` — Re-adds available items from a past order to the user's cart.
- **Frontend Pages** (inside `AccountLayout.jsx`):
  - `/account` — Profile edit (`name`, `phone` in `01XXXXXXXXX`) + quick links.
  - `/account/addresses` — Add, edit, delete, and set default BD addresses.
  - `/account/password` — Change password.
  - `/orders` — Order history with flat 2D status timeline (`pending → confirmed → processing → shipped → delivered`).
  - `/orders/:orderNumber` — Order details with PDF invoice download, cancel order, reorder, and SSLCommerz retry payment.

### 12. Admin Panel (`/admin`) & Image Uploads (Stage 12)
- **Backend (`/api/admin`, protected by `authRequired` + `adminOnly`)**:
  - **Image Uploads**: `POST /api/admin/upload` using `multer` saving to `server/uploads/` (served statically at `/uploads`), abstracted in `server/src/services/upload.service.js` for easy switching to Cloudinary later.
  - **Dashboard**: `GET /api/admin/dashboard` (total sales, orders today, pending orders, low stock alerts, 30-day revenue series, top-selling products).
  - **Catalog & Operations**: Full CRUD for Products (with images, specs, variants, and stock updates), Categories, Brands, Banners, and Coupons; Orders list/detail/status update/PDF invoice; Customers list & status toggle; Reviews moderation; Store & delivery settings (`GET/PUT /api/admin/settings`).
- **Frontend (`/admin`, separate `AdminLayout.jsx`)**:
  - Dashboard (`AdminDashboardPage.jsx`), Products (`AdminProductsPage.jsx`), Orders (`AdminOrdersPage.jsx`), Categories/Brands/Banners/Coupons (`AdminCatalogCrudPage.jsx`), Customers (`AdminCustomersPage.jsx`), Reviews (`AdminReviewsPage.jsx`), and Settings (`AdminSettingsPage.jsx`).

### 13. Electronics-Specific Storefront Features (Stage 13)
- **Product Comparison (`/compare`)**: Compare up to 4 products side-by-side (`GET /api/products/compare?ids=...`) with floating `CompareBar.jsx` and aligned specs rows.
- **Product Details Enhancements**: `official`/`unofficial` warranty & `new`/`used`/`refurbished` condition badges, `Pre-Order` status + release date, stock-low alerts (`Only X left!`), **Frequently Bought Together** bundle selector, and **Recently Viewed** products (`recentlyViewedStore.js`).
- **SEO-Friendly Landing Pages**: Dedicated `/category/:slug` and `/brand/:slug` pages (`CatalogLandingPage.jsx`) with dynamic document titles.

### 14. Final Polish: Security, Performance, SEO & Deployment (Stage 14)
- **Security Hardening**:
  - Parameterized `mysql2` queries across all models (SQL injection protection).
  - `sanitizeInput` middleware stripping HTML tags & trimming request body strings (XSS hardening).
  - `csrfOriginCheck` middleware verifying `Origin`/`Referer` on cookie-authenticated state-changing requests (`sameSite: 'lax'`, `httpOnly` JWT cookies).
  - `authLimiter` (15 requests / 15 min) on `/api/auth/login`, `/register`, `/forgot-password`, `/reset-password`, and `/otp/*`.
- **Performance**:
  - Route-level code splitting with `React.lazy` & `Suspense` in `client/src/App.jsx`.
  - Image lazy loading (`loading="lazy"`).
  - `cachePublic` `Cache-Control` headers on `/api/home`, `/api/categories`, and `/api/brands`.
- **SEO & Analytics**:
  - `react-helmet-async` meta tags & Open Graph tags, plus `Product` JSON-LD schema (`priceCurrency: "BDT"`) on product pages.
  - Dynamic `GET /sitemap.xml` (`sitemap.controller.js`) and `client/public/robots.txt`.
  - Google Analytics 4 (`VITE_GA_MEASUREMENT_ID`) & Facebook Pixel (`VITE_FB_PIXEL_ID`) placeholders in `client/.env.example` and `AnalyticsScripts.jsx`.
- **Static Pages**: `/about`, `/contact`, `/privacy-policy`, `/return-policy`, `/terms`, and `/faq` (`StaticPage.jsx`).

### 15. Growth, Engagement & Operations Features (Stage 15)
- **Guest Order Tracking (`/track-order`)**: `GET /api/orders/track?orderNumber=...&phone=...` with live status timeline & courier tracking info.
- **Stock & Price Drop Alerts**: `POST /api/products/:slug/notify` (`stock_alerts` table) with inline "Notify Me" form on product pages.
- **Courier Dispatch (`Steadfast` / `Pathao` / `RedX`)**: `POST /api/admin/orders/:orderNumber/courier` (`courier.service.js`) from Admin Orders modal.
- **Flash Sale Countdown Timer**: Live midnight countdown (`FlashSaleTimer.jsx`) in Deals of the Day.
- **Product Q&A**: `GET/POST /api/products/:slug/questions` on product pages + Admin Q&A moderation tab in `AdminReviewsPage.jsx`.
- **WhatsApp Live Support**: Floating `WhatsAppButton.jsx` (`VITE_WHATSAPP_NUMBER`).
- **Bulk CSV Product Import/Export**: `GET /api/admin/products/export/csv` & `POST /api/admin/products/import/csv` in `AdminProductsPage.jsx`.
- **Manual Payment Accounts**: `/admin/payment-methods` (`manual_payment_methods` table) for bKash, Nagad, Rocket, and Bank accounts shown at Checkout.

### 16. Standalone Frontend Demo Mode (No Backend / No Database Required)
For client presentations or static hosting (Vercel, Netlify, GitHub Pages) without running Node.js or MySQL:
- **Run Demo Locally**:
  ```bash
  cd client
  npm run dev:demo
  ```
- **Build Static Demo (`/demo`)**:
  ```bash
  cd client
  npm run build:demo
  ```
  This outputs the standalone static site into the root `/demo` folder. Upload `/demo` to any static host (Vercel, Netlify, GitHub Pages). All pages (Storefront, Search/Filters, Compare, Cart, Wishlist, Checkout with COD & bKash/Nagad, Order Tracking, My Account, and Admin Panel with 1-click Demo Customer & Demo Admin login) run in-browser via `demoAdapter.js` and `localStorage`.

## VPS Production Deployment Guide (Ubuntu + Nginx + PM2)

1. **Server Prerequisites**:
   - Install **Node.js 20+**, **MySQL 8 / MariaDB**, **Nginx**, and **PM2** (`npm install -g pm2`).
2. **Database**:
   - Create `electro_bd` in MySQL and run:
     ```bash
     cd /var/www/tictech/server
     npm ci --omit=dev
     cp .env.example .env   # Configure production DB, strong JWT_SECRET, SSLCOMMERZ_IS_LIVE=true, HTTPS URLs
     npm run db:migrate
     npm run db:seed
     ```
3. **Build Frontend**:
   ```bash
   cd /var/www/tictech/client
   npm ci
   # Optional: create .env with VITE_API_URL=/api, VITE_GA_MEASUREMENT_ID=..., VITE_FB_PIXEL_ID=...
   npm run build
   ```
4. **Start Backend with PM2**:
   ```bash
   cd /var/www/tictech
   pm2 start ecosystem.config.cjs --env production
   pm2 save
   pm2 startup
   ```
5. **Configure Nginx & SSL**:
   - Copy `deploy/nginx.tictech.conf.example` to `/etc/nginx/sites-available/tictech`, update `server_name`, enable the site, and run:
     ```bash
     sudo nginx -t && sudo systemctl reload nginx
     sudo certbot --nginx -d tictech.com.bd -d www.tictech.com.bd
     ```
